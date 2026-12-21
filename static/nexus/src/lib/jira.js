import { requestJira } from '@forge/bridge';
import { adfText } from './format.js';
import { packQueues, QUEUES_KEY, readQueues } from './queues.js';
import { LABEL, LEGACY_KEY, TRACE_KEY, inspect, linkedKeys, newTrace, validKey } from './trace.js';

const fields = ['summary', 'status', 'updated', 'issuelinks', 'project', 'description', 'labels', 'assignee', 'priority'];
const properties = [TRACE_KEY, LEGACY_KEY];
const workFields = ['summary', 'status', 'updated', 'labels', 'creator', 'assignee'];

const batchSize = 50;
const parallelBatches = 3;
const pending = new Map();

function read(key, load) {
  if (pending.has(key)) return pending.get(key);
  const result = load().finally(() => {
    if (pending.get(key) === result) pending.delete(key);
  });
  pending.set(key, result);
  return result;
}

const metadata = path => read(path, () => jira(path));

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
  if (method !== 'GET' && path !== 'search/jql') {
    if (path.startsWith('user/properties/')) pending.delete(path);
    else pending.clear();
  }
  if (method === 'PUT' || response.status === 204 || path === 'issueLink') return;
  return response.json();
}

export function issueKey(input) {
  const key = input.trim().toUpperCase();
  if (!validKey(key)) throw new Error('Enter a Jira issue key such as APP-42.');
  return key;
}

export const projects = () => read('projects', loadProjects);

async function loadProjects() {
  const choices = [];
  for (let start = 0; ; start = choices.length) {
    const result = await jira('project/search?maxResults=100&startAt=' + start);
    choices.push(...result.values.map(p => ({ label: p.name + ' (' + p.key + ')', value: p.key })));
    if (result.isLast || !result.values.length || choices.length >= result.total) return choices;
  }
}

export async function currentUser() {
  const user = await metadata('myself');
  if (!user.accountId || !user.displayName) throw new Error('Could not identify the signed-in Jira user.');
  return { accountId: user.accountId, displayName: user.displayName };
}

export async function canManageRoles() {
  const { permissions } = await metadata('mypermissions?permissions=ADMINISTER');
  return permissions?.ADMINISTER?.havePermission === true;
}

export async function userNames(accountIds) {
  const requests = [];
  for (let start = 0; start < accountIds.length; start += batchSize) {
    const ids = accountIds.slice(start, start + batchSize).map(id => 'accountId=' + encodeURIComponent(id));
    requests.push(jira('user/bulk?maxResults=' + batchSize + '&' + ids.join('&')));
  }
  const pages = await Promise.all(requests);
  return new Map(pages.flatMap(page => page.values).map(user => [user.accountId, user.displayName]));
}

export async function issueTypes(project) {
  const meta = await metadata('issue/createmeta/' + encodeURIComponent(project) + '/issuetypes?maxResults=100');
  const types = (meta.issueTypes ?? meta.values ?? []).filter(t => !t.subtask && (t.hierarchyLevel ?? 0) === 0);
  if (!types.length) throw new Error('No standard issue types are available. Check Create Issues permission.');
  return types.map(t => ({ label: t.name, value: t.id }));
}

function linkedIds(issues) {
  const ids = new Map();
  for (const issue of issues) {
    for (const link of issue.fields.issuelinks ?? []) {
      for (const work of [link.inwardIssue, link.outwardIssue]) {
        const id = Number(work?.id);
        if (validKey(work?.key) && Number.isSafeInteger(id) && id > 0) ids.set(work.key, id);
      }
    }
  }
  return ids;
}

function fetchWork(batch, ids) {
  const reconcileIssues = ids && batch.map(key => ids.get(key)).filter(Boolean);
  return jira('search/jql', 'POST', {
    jql: 'key in (' + batch.map(key => '"' + key + '"').join(',') + ')',
    maxResults: batchSize, fields: workFields,
    ...(reconcileIssues?.length && { reconcileIssues }),
  });
}

async function enrich(issues, consistent = false) {
  const keys = [...new Set(issues.flatMap(linkedKeys))];
  const ids = consistent ? linkedIds(issues) : null;
  const byKey = new Map();
  for (let start = 0; start < keys.length; start += batchSize * parallelBatches) {
    const requests = [];
    const end = Math.min(keys.length, start + batchSize * parallelBatches);
    for (let i = start; i < end; i += batchSize) {
      requests.push(fetchWork(keys.slice(i, i + batchSize), ids));
    }
    const results = await Promise.all(requests);
    for (const result of results) {
      for (const work of result.issues) byKey.set(work.key, work);
    }
  }
  return issues.map(issue => inspect(issue, byKey));
}

export const dashboard = project => read('dashboard:' + project, () => loadDashboard(project));

async function loadDashboard(project) {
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
  const normalized = issueKey(key);
  return read('detail:' + normalized, () => loadDetail(normalized));
}

async function loadDetail(key) {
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
  const result = await metadata('issueLinkType');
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
  const result = await metadata('issue/' + issueKey(issue.key) + '/transitions?expand=transitions.fields');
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
  const latest = await loadDetail(row.issue.key);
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

const waitingForContext = [];
let availableReads = 6;

function contextRead(path) {
  return read(path, async () => {
    if (availableReads > 0) availableReads--;
    else await new Promise(resolve => waitingForContext.push(resolve));
    try {
      return await jira(path);
    } finally {
      const next = waitingForContext.shift();
      if (next) next();
      else availableReads++;
    }
  });
}

async function latestComments(key) {
  try {
    const result = await contextRead('issue/' + issueKey(key) + '/comment?orderBy=-created&maxResults=3');
    return result.comments.map(item => ({ date: item.created.slice(0, 10), text: adfText(item.body) }));
  } catch (error) {
    console.warn('Could not read comments of ' + key, error);
    return null;
  }
}

export async function taskContext(keys) {
  return Promise.all(keys.map(async key => {
    const [issue, comments] = await Promise.all([
      contextRead('issue/' + issueKey(key) + '?fields=summary,status,description'),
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

export const loadQueues = accountId => read(userPropertyPath(accountId, QUEUES_KEY),
  async () => readQueues(await readUserProperty(accountId, QUEUES_KEY)));

export async function saveQueues(accountId, queues) {
  const value = packQueues(queues);
  await writeUserProperty(accountId, QUEUES_KEY, value);
  return value.queues;
}
