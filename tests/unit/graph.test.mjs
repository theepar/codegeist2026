import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { as, jira, reset } from './backend-stubs.mjs';

const { codeActivity, pullRequestsFor } = await import('../../src/graph.js');
const { reviewTasks } = await import('../../src/taskReview.js');

const cloudId = '11111111-2222-3333-4444-555555555555';
const visible = { 'APP-7': '10007', 'APP-8': '10008' };
let asked;

const node = (status, extra = {}) => ({ id: 'pr-' + status, title: 'Add export ' + status, displayId: '12', status, url: 'https://github.com/acme/app/pull/12', lastUpdatedAt: '2026-12-20T10:00:00Z', ...extra });

beforeEach(() => {
  reset();
  asked = [];
  jira.respond = async (path, options) => {
    const keys = JSON.parse(options.body).issueIdsOrKeys;
    return Response.json({ issues: keys.filter(key => visible[key]).map(key => ({ key, id: visible[key] })) });
  };
  jira.graph = async (query, variables) => {
    asked.push(variables.id);
    const nodes = variables.id.endsWith('/10007')
      ? [node('MERGED'), node('OPEN', { url: 'javascript:alert(1)' }), node('WEIRD'), {}]
      : [];
    return Response.json({ data: { jiraWorkItemLinkedExternalPullRequests: { edges: nodes.map(item => ({ node: item })) } } });
  };
});

test('pull requests come from Teamwork Graph for issues the user can open', async () => {
  const { available, tasks } = await pullRequestsFor(cloudId, ['APP-7', 'APP-8', 'APP-9', 'not a key', 'APP-7']);
  assert.equal(available, true);
  assert.deepEqual(asked, ['ari:cloud:jira:' + cloudId + ':issue/10007', 'ari:cloud:jira:' + cloudId + ':issue/10008']);
  assert.deepEqual(tasks.get('APP-7').map(item => [item.status, item.url]), [
    ['merged', 'https://github.com/acme/app/pull/12'], ['open', ''], ['unknown', 'https://github.com/acme/app/pull/12'],
  ]);
  assert.deepEqual(tasks.get('APP-8'), []);
  assert.equal(tasks.has('APP-9'), false);
});

test('missing access, errors and bad input leave pull requests out', async () => {
  assert.equal((await pullRequestsFor('not-a-cloud', ['APP-7'])).available, false);
  assert.equal((await pullRequestsFor(cloudId, [])).available, false);
  jira.graph = async () => Response.json({ errors: [{ message: 'Scope not granted' }] });
  assert.equal((await pullRequestsFor(cloudId, ['APP-7'])).available, false);
  jira.graph = async () => { throw new Error('down'); };
  assert.equal((await pullRequestsFor(cloudId, ['APP-7'])).available, false);
  await assert.rejects(codeActivity({ payload: { keys: ['APP-7'] }, context: { cloudId } }), /Sign in/);
  assert.deepEqual(Object.keys((await codeActivity({ ...as('ana', { keys: ['APP-7'] }), context: { accountId: 'ana', cloudId } })).tasks), []);
});

test('the AI task review sees the pull requests of each task', async () => {
  const { tasks } = await pullRequestsFor(cloudId, ['APP-7']);
  let sent;
  await reviewTasks({ key: 'APP-1', summary: 'Export', criteria: ['Works'], tasks: [{ key: 'APP-7', summary: 'Build', status: 'Done', pullRequests: [{ title: 'forged' }] }] }, async request => {
    sent = request.messages[0].content;
    return '{"reviews":[]}';
  }, tasks);
  assert.match(sent, /Add export OPEN/);
  assert.doesNotMatch(sent, /forged/);
});
