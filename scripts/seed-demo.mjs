import { parseArgs } from 'node:util';
import { attachProof, decide, inspect, LABEL, newTrace, TRACE_KEY } from '../static/nexus/src/lib/trace.js';
import { DEMO_LABEL, samples } from './sample-data.mjs';

const { values: options } = parseArgs({
  options: {
    site: { type: 'string', default: process.env.JIRA_SITE },
    project: { type: 'string', default: process.env.JIRA_PROJECT },
    clean: { type: 'boolean', default: false },
    plan: { type: 'boolean', default: false },
  },
});

const email = process.env.FORGE_EMAIL;
const token = process.env.ATLASSIAN_API_KEY;
const parallel = 4;

if (!options.site || !options.project || !email || !token) {
  console.error('Set FORGE_EMAIL and ATLASSIAN_API_KEY, then pass --site <name>.atlassian.net --project <KEY>.');
  process.exit(1);
}
if (!/^[a-z0-9-]+\.atlassian\.net$/i.test(options.site)) {
  console.error('The site must look like name.atlassian.net, because your API token is sent there.');
  process.exit(1);
}
if (!/^[A-Z][A-Z0-9_]*$/.test(options.project)) {
  console.error('The project key looks wrong: ' + options.project);
  process.exit(1);
}

const wait = ms => new Promise(resolve => { setTimeout(resolve, ms); });

async function jira(path, method = 'GET', body, attempt = 0) {
  const response = await fetch('https://' + options.site + '/rest/api/3/' + path, {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: 'Basic ' + Buffer.from(email + ':' + token).toString('base64'),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  if (response.status === 429 && attempt < 5) {
    await wait((Number(response.headers.get('Retry-After')) || 2) * 1000);
    return jira(path, method, body, attempt + 1);
  }
  const text = await response.text();
  if (!response.ok) throw new Error(method + ' ' + path + ' failed with ' + response.status + ': ' + text.slice(0, 300));
  return text ? JSON.parse(text) : null;
}

const paragraph = text => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const document = (...lines) => ({ type: 'doc', version: 1, content: lines.map(paragraph) });

async function inBatches(items, work) {
  const results = [];
  for (let start = 0; start < items.length; start += parallel) {
    results.push(...await Promise.all(items.slice(start, start + parallel).map(work)));
  }
  return results;
}

async function demoIssues() {
  const found = [];
  let nextPageToken;
  do {
    const page = await jira('search/jql', 'POST', {
      jql: 'project = "' + options.project + '" AND labels = "' + DEMO_LABEL + '" AND creator = currentUser()',
      fields: ['summary'],
      maxResults: 100,
      ...(nextPageToken && { nextPageToken }),
    });
    found.push(...page.issues);
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return found;
}

async function createIssue({ type, summary, description, labels, priority, assignee, properties }) {
  const fields = {
    project: { key: options.project },
    issuetype: { id: type },
    summary,
    description,
    labels,
    ...(priority && { priority: { name: priority } }),
    ...(assignee && { assignee: { accountId: assignee } }),
  };
  const created = await jira('issue', 'POST', { fields, ...(properties && { properties }) });
  return created.key;
}

async function moveTo(key, status) {
  if (status === 'To Do') return;
  const { transitions } = await jira('issue/' + key + '/transitions');
  const target = transitions.find(item => item.to.name === status) ??
    transitions.find(item => status === 'Done' && item.to.statusCategory.key === 'done');
  if (!target) throw new Error('No transition to ' + status + ' for ' + key);
  await jira('issue/' + key + '/transitions', 'POST', { transition: { id: target.id } });
}

const comment = (key, text) => jira('issue/' + key + '/comment', 'POST', { body: document(text) });

async function loadRow(key, taskKeys) {
  const [issue, ...work] = await Promise.all([
    jira('issue/' + key + '?fields=summary,status,updated,issuelinks,project,description,labels,assignee,priority&properties=' + TRACE_KEY),
    ...taskKeys.map(taskKey => jira('issue/' + taskKey + '?fields=summary,status,updated,labels,creator,assignee')),
  ]);
  return inspect(issue, new Map(work.map(task => [task.key, task])));
}

const saveTrace = (key, trace) => jira('issue/' + key + '/properties/' + TRACE_KEY, 'PUT', trace);

async function seed(sample, { types, me }) {
  const assignee = sample.owner === 0 ? me.accountId : undefined;
  const key = await createIssue({
    type: types.requirement,
    summary: sample.summary,
    description: document('Sample data for the NEXUS demo.', 'Result expected by customers: ' + sample.summary + '.'),
    labels: [LABEL, DEMO_LABEL],
    priority: sample.priority,
    assignee,
    ...(sample.criteria.length > 0 && { properties: [{ key: TRACE_KEY, value: newTrace(sample.criteria.join('\n')) }] }),
  });

  const taskKeys = [];
  for (const task of sample.tasks) {
    const taskKey = await createIssue({
      type: types.task,
      summary: task.summary,
      description: document(task.description),
      labels: [DEMO_LABEL],
      assignee: me.accountId,
    });
    await jira('issueLink', 'POST', { type: { name: 'Relates' }, outwardIssue: { key }, inwardIssue: { key: taskKey } });
    for (const text of task.comments) await comment(taskKey, text);
    await moveTo(taskKey, task.status);
    taskKeys.push(taskKey);
  }

  for (const { criterion, task, note } of sample.evidence) {
    const row = await loadRow(key, taskKeys);
    await saveTrace(key, attachProof(row, criterion, taskKeys[task], note, ''));
  }
  if (sample.decision) {
    const row = await loadRow(key, taskKeys);
    const actor = { accountId: me.accountId, displayName: me.displayName };
    await saveTrace(key, decide(row, sample.decision.kind, sample.decision.reason, actor));
  }
  if (sample.changeAfter) await comment(taskKeys[sample.changeAfter.task], sample.changeAfter.comment);

  const row = await loadRow(key, taskKeys);
  return { key, tasks: taskKeys.length, stage: row.stage, summary: sample.summary };
}

async function clean() {
  const issues = await demoIssues();
  await inBatches(issues, issue => jira('issue/' + issue.key, 'DELETE'));
  console.log('Deleted ' + issues.length + ' issues labeled ' + DEMO_LABEL + ' in ' + options.project + '.');
}

async function run() {
  const taskCount = samples.reduce((total, sample) => total + sample.tasks.length, 0);
  if (options.plan) {
    console.log(samples.length + ' requirements and ' + taskCount + ' tasks would be created in ' + options.project + '.');
    return;
  }
  if (options.clean) {
    await clean();
    return;
  }
  const existing = await demoIssues();
  if (existing.length) {
    console.error(existing.length + ' demo issues already exist in ' + options.project + '. Run again with --clean first.');
    process.exitCode = 1;
    return;
  }
  const [me, meta] = await Promise.all([
    jira('myself'),
    jira('issue/createmeta/' + options.project + '/issuetypes?maxResults=100'),
  ]);
  const issueTypes = meta.issueTypes ?? meta.values;
  const task = issueTypes.find(type => type.name === 'Task') ?? issueTypes.find(type => !type.subtask);
  const story = issueTypes.find(type => type.name === 'Story') ?? task;
  const created = await inBatches([...samples].reverse(), sample => seed(sample, { me, types: { requirement: story.id, task: task.id } }));
  for (const item of created) console.log([item.key, item.stage, item.tasks + ' tasks', item.summary].join(' | '));
}

run().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
