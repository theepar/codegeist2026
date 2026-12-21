import { requestJira } from '@forge/bridge';
import { adfText } from './format.js';
import { packQueues, QUEUES_KEY, readQueues } from './queues.js';
import { LABEL, LEGACY_KEY, TRACE_KEY, inspect, linkedKeys, newTrace, validKey } from './trace.js';

const fields = ['summary', 'status', 'updated', 'issuelinks', 'project', 'description', 'labels', 'assignee', 'priority'];
const properties = [TRACE_KEY, LEGACY_KEY];
const workFields = ['summary', 'status', 'updated', 'labels', 'creator', 'assignee'];

async function jira(path, method = 'GET', data) {
  const response = await requestJira('/rest/api/3/' + path, {
    method,
    headers: { Accept: 'application/json', ...(data && { 'Content-Type': 'application/json' }) },
    ...(data && { body: JSON.stringify(data) }),
  });
  if (!response.ok) {
    const details = await response.json().catch(() => null);
    const reasons = [...(details?.errorMessages ?? []), ...Object.values(details?.errors ?? {})];
    const hint = {
      403: 'Check your Jira project permissions.',
      404: 'Check the issue key and your access to this project.',
      429: 'Wait a moment and refresh.',
    }[response.status];
    const message = 'Jira ' + response.status + '. ' + (reasons.join(' ').slice(0, 400) || hint || 'Try again in Jira.');
    throw Object.assign(new Error(message), { status: response.status });
  }
  if (method === 'PUT' || response.status === 204 || path === 'issueLink') return;
  return response.json();
}

export function issueKey(input) {
  const key = input.trim().toUpperCase();
  if (!validKey(key)) throw new Error('Enter a Jira issue key such as APP-42.');
  return key;
}

export async function projects() {
  const choices = [];
  for (let start = 0; ; start = choices.length) {
    const result = await jira('project/search?maxResults=100&startAt=' + start);
    choices.push(...result.values.map(p => ({ label: p.name + ' (' + p.key + ')', value: p.key })));
    if (result.isLast || !result.values.length || choices.length >= result.total) return choices;
  }
}

export async function currentUser() {
  const user = await jira('myself');
  if (!user.accountId || !user.displayName) throw new Error('Could not identify the signed-in Jira user.');
  return { accountId: user.accountId, displayName: user.displayName };
}

export async function issueTypes(project) {
  const meta = await jira('issue/createmeta/' + encodeURIComponent(project) + '/issuetypes?maxResults=100');
  const types = (meta.issueTypes ?? meta.values ?? []).filter(t => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
  if (!types.length) throw new Error('No standard issue types are available. Check Create Issues permission.');
  return types.map(t => ({ label: t.name, value: t.id }));
}

async function enrich(issues, consistent = false) {
  const keys = [...new Set(issues.flatMap(linkedKeys))];
  const byKey = new Map();
  for (let i = 0; i < keys.length; i += 50) {
    const batch = keys.slice(i, i + 50);
    const ids = new Set(issues.flatMap(issue => (issue.fields.issuelinks ?? [])
      .flatMap(l => [l.inwardIssue, l.outwardIssue])
      .filter(link => link && batch.includes(link.key)).map(link => Number(link.id)).filter(Number.isSafeInteger)));
    const result = await jira('search/jql', 'POST', {
      jql: 'key in (' + batch.map(key => '"' + key + '"').join(',') + ')',
      maxResults: 50, fields: workFields,
      ...(consistent && ids.size && { reconcileIssues: [...ids] }),
    });
    for (const work of result.issues) byKey.set(work.key, work);
  }
  return issues.map(issue => inspect(issue, byKey));
}

export async function dashboard(project) {
  const filter = project ? 'project = "' + project + '" AND ' : '';
  if (project && !/^[A-Z][A-Z0-9_]*$/.test(project)) throw new Error('Choose a Jira project.');
  const result = await jira('search/jql', 'POST', {
    jql: filter + 'labels = "' + LABEL + '" ORDER BY updated DESC',
    fields, properties, maxResults: 50,
  });
  return { rows: await enrich(result.issues), more: Boolean(result.nextPageToken) };
}

const fetchIssue = key => jira('issue/' + issueKey(key) + '?fields=' + fields.join(',') +
  '&properties=' + properties.join(','));

export async function detail(key) {
  const issue = await fetchIssue(key);
  if (!issue.fields.labels?.includes(LABEL)) throw new Error('This issue is no longer tracked by NEXUS.');
  const [row] = await enrich([issue], true);
  return row;
}

export async function track(key) {
  const issue = await fetchIssue(key);
  if (!issue.fields.labels?.includes(LABEL)) {
    await jira('issue/' + issue.key, 'PUT', { update: { labels: [{ add: LABEL }] } });
  }
  return issue.key;
}

export async function create({ project, type, summary, criteria }) {
  if (!project || !type || !summary.trim() || summary.trim().length > 240) {
    throw new Error('Choose a project, an issue type and a short summary.');
  }
  const result = await jira('issue', 'POST', {
    fields: {
      project: { key: project }, issuetype: { id: type }, summary: summary.trim(),
      ...(criteria !== undefined && { labels: [LABEL] }),
    },
    ...(criteria !== undefined && { properties: [{ key: TRACE_KEY, value: newTrace(criteria) }] }),
  });
  return result.key;
}

export async function linkTypes() {
  const result = await jira('issueLinkType');
  if (!result.issueLinkTypes?.length) throw new Error('Ask the Jira administrator to enable issue linking.');
  return result.issueLinkTypes.map(t => ({ label: t.name, value: t.name }));
}

export async function linkWork(row, key, type) {
  const work = issueKey(key);
  if (!type) throw new Error('Choose a relationship.');
  if (work === row.issue.key || row.keys.includes(work)) throw new Error('Choose a different, unlinked issue.');
  await jira('issueLink', 'POST', {
    type: { name: type }, outwardIssue: { key: row.issue.key }, inwardIssue: { key: work },
  });
}

export async function transitions(issue) {
  const result = await jira('issue/' + issueKey(issue.key) + '/transitions?expand=transitions.fields');
  return result.transitions.filter(t => !t.hasScreen && t.to?.id !== issue.fields.status?.id &&
    !Object.values(t.fields ?? {}).some(f => f.required && !f.hasDefaultValue))
    .map(t => ({ label: t.name + ' (' + t.to.name + ')', value: t.id }));
}

export async function transition(row, issue, id) {
  if (!id) throw new Error('Choose a Jira transition.');
  const latest = await confirmCurrent(row);
  if (issue.key === latest.issue.key) {
    if (!latest.verified) throw new Error('Verify this requirement first.');
  } else {
    const target = latest.work.find(item => item.key === issue.key);
    if (!target || !Array.isArray(target.fields.labels) || target.fields.labels.includes(LABEL)) {
      throw new Error('Open the linked issue separately to check its requirements before changing status.');
    }
  }
  await jira('issue/' + issueKey(issue.key) + '/transitions', 'POST', { transition: { id } });
}

export async function confirmCurrent(row) {
  const latest = await detail(row.issue.key);
  if (latest.revision !== row.revision) {
    throw new Error('The requirement or linked work changed. Close this dialog and refresh before saving.');
  }
  return latest;
}

export async function save(row, change) {
  const fresh = await confirmCurrent(row);
  if (fresh.invalid) throw new Error('Saved data has an unsupported format. It was left intact.');
  const trace = change(fresh);
  if (encodeURIComponent(JSON.stringify(trace)).replace(/%[0-9A-F]{2}/g, '.').length > 32000) {
    throw new Error('This record is too large for Jira. Shorten the notes or links.');
  }
  await jira('issue/' + issueKey(row.issue.key) + '/properties/' + TRACE_KEY, 'PUT', trace);
}

async function latestComments(key) {
  try {
    const result = await jira('issue/' + issueKey(key) + '/comment?orderBy=-created&maxResults=3');
    return result.comments.map(item => ({ date: item.created.slice(0, 10), text: adfText(item.body) }));
  } catch (error) {
    console.warn('Could not read comments of ' + key, error);
    return null;
  }
}

export async function taskContext(keys) {
  return Promise.all(keys.map(async key => {
    const [issue, comments] = await Promise.all([
      jira('issue/' + issueKey(key) + '?fields=summary,status,description'),
      latestComments(key),
    ]);
    return {
      key: issue.key,
      summary: issue.fields.summary,
      status: issue.fields.status.name,
      description: adfText(issue.fields.description),
      comments,
    };
  }));
}

const userPropertyPath = (accountId, key) =>
  'user/properties/' + encodeURIComponent(key) + '?accountId=' + encodeURIComponent(accountId);

export async function readUserProperty(accountId, key) {
  try {
    return (await jira(userPropertyPath(accountId, key))).value;
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}

export async function writeUserProperty(accountId, key, value) {
  try {
    await jira(userPropertyPath(accountId, key), 'PUT', value);
  } catch (error) {
    if (error.status !== 403) throw error;
    throw new Error('Jira did not let NEXUS save this to your account. Ask your Jira admin to check app access.');
  }
}

export async function removeUserProperty(accountId, key) {
  try {
    await jira(userPropertyPath(accountId, key), 'DELETE');
  } catch (error) {
    if (error.status !== 404) throw error;
  }
}

export const loadQueues = async accountId => readQueues(await readUserProperty(accountId, QUEUES_KEY));

export async function saveQueues(accountId, queues) {
  const value = packQueues(queues);
  await writeUserProperty(accountId, QUEUES_KEY, value);
  return value.queues;
}
