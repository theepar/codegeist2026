import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { LABEL, LEGACY_KEY, TRACE_KEY, newTrace } from '../../static/nexus/src/lib/trace.js';

const bridge = 'data:text/javascript,export let requestJira; export function respondWith(fn) { requestJira = fn }';
const hook = registerHooks({
  resolve(name, context, next) {
    return name === '@forge/bridge' ? { url: bridge, shortCircuit: true } : next(name, context);
  },
});
const { respondWith } = await import(bridge);
const { dashboard, detail, confirmCurrent, projects, create, taskContext, loadQueues, saveQueues } =
  await import('../../static/nexus/src/lib/jira.js');
hook.deregister();

function requirement(summary, count = 0) {
  const issuelinks = Array.from({ length: count }, (_, i) => ({
    [i % 2 ? 'inwardIssue' : 'outwardIssue']: { key: 'TASK-' + (i + 1), id: String(i + 1) },
  }));
  return { key: 'APP-1', fields: { labels: [LABEL], summary, issuelinks } };
}

test('parallel dashboard loads share work only for the same project while pending', async () => {
  const queries = [];
  respondWith(async (path, options) => {
    queries.push(JSON.parse(options.body).jql);
    return Response.json({ issues: [] });
  });
  await Promise.all([dashboard('APP'), dashboard('APP'), dashboard('OTHER')]);
  assert.equal(queries.length, 2);
  assert.match(queries[1], /"OTHER"/);
  await dashboard('APP');
  assert.equal(queries.length, 3);
});

test('a failed shared read can be retried', async () => {
  let calls = 0;
  respondWith(async () => {
    calls++;
    if (calls === 1) return Response.json({}, { status: 429 });
    return Response.json({ values: [{ name: 'App', key: 'APP' }], isLast: true });
  });
  await assert.rejects(Promise.all([projects(), projects()]), /Jira 429/);
  assert.equal(calls, 1);
  assert.deepEqual(await projects(), [{ label: 'App (APP)', value: 'APP' }]);
});

test('dashboard payloads preserve preview fields, detail revision and verification inputs', async () => {
  const issue = requirement('Sign in', 1);
  issue.fields.description = 'Use a security key';
  issue.properties = { [TRACE_KEY]: newTrace('Accept the key'), [LEGACY_KEY]: { history: [] } };
  const work = { key: 'TASK-1', fields: { summary: 'Add support', status: { id: '7' }, updated: '2026-12-01' } };
  respondWith(async (path, options) => {
    if (options.method === 'GET') return Response.json(issue);
    const { fields, properties, jql, reconcileIssues } = JSON.parse(options.body);
    if (jql.includes('labels =')) {
      assert.deepEqual(properties, [TRACE_KEY, LEGACY_KEY]);
      for (const field of ['status', 'project', 'labels', 'priority', 'assignee']) assert.ok(fields.includes(field));
      const selected = Object.fromEntries(fields.map(name => [name, issue.fields[name]]));
      return Response.json({ issues: [{ ...issue, fields: selected }] });
    }
    if (!reconcileIssues) assert.deepEqual(fields, ['summary', 'status', 'updated', 'labels', 'creator', 'assignee']);
    return Response.json({ issues: [work] });
  });
  const [board, full] = await Promise.all([dashboard('APP'), detail('APP-1')]);
  assert.equal(board.rows[0].revision, full.revision);
  assert.equal(board.rows[0].stage, full.stage);
});

test('overlapping task reviews share pending context and cap requests across reviews', async () => {
  let active = 0;
  let peak = 0;
  const paths = [];
  respondWith(async path => {
    paths.push(path);
    peak = Math.max(peak, ++active);
    await setImmediate();
    active--;
    const key = path.match(/TASK-\d+/)[0];
    if (path.includes('/comment?')) return Response.json({ comments: [] });
    return Response.json({ key, fields: { summary: key, status: { name: 'Done' } } });
  });
  const keys = Array.from({ length: 12 }, (_, index) => 'TASK-' + (index + 1));
  const [review, checks] = await Promise.all([taskContext(keys), taskContext(keys.slice(4))]);
  assert.deepEqual(review.map(task => task.key), keys);
  assert.deepEqual(checks, review.slice(4));
  assert.equal(paths.length, 24);
  assert.equal(peak, 6);
});

test('restricted and internal comments never reach the AI checks', async () => {
  const comment = (text, extra = {}) => ({ created: '2026-12-20T00:00:00Z', body: text, ...extra });
  respondWith(async path => (path.includes('/comment?')
    ? Response.json({ comments: [
      comment('salary data', { visibility: { type: 'role', value: 'Administrators' } }), comment('internal note', { jsdPublic: false }),
      comment('one', { jsdPublic: true }), comment('two'), comment('three'), comment('four'),
    ] })
    : Response.json({ key: 'SAFE-1', fields: { summary: 's', status: { name: 'Done' } } })));
  const [task] = await taskContext(['SAFE-1']);
  assert.deepEqual(task.comments.map(item => item.text), ['one', 'two', 'three']);
});

test('queue reads are scoped to each account and invalidated after saving', async () => {
  const stale = Promise.withResolvers();
  let reads = 0;
  respondWith(async (path, options) => {
    if (options.method === 'PUT') return new Response(null, { status: 204 });
    if (++reads === 1) return stale.promise;
    const id = new URLSearchParams(path.split('?')[1]).get('accountId');
    return Response.json({ value: { queues: [{ id, name: 'Review' }] } });
  });
  const initial = loadQueues('first');
  const duplicate = loadQueues('first');
  assert.equal((await loadQueues('second'))[0].id, 'second');
  await saveQueues('first', [{ id: 'first', name: 'Review' }]);
  const refreshed = loadQueues('first');
  stale.resolve(Response.json({ value: { queues: [] } }));
  assert.deepEqual(await initial, []);
  assert.deepEqual(await duplicate, []);
  assert.equal((await refreshed)[0].id, 'first');
  assert.equal(reads, 3);
});

test('linked searches run at most three batches at once and reconcile detail IDs', async () => {
  const issue = requirement('Large requirement', 157);
  issue.fields.issuelinks.push(issue.fields.issuelinks[0]);
  let active = 0;
  let peak = 0;
  const batches = [];
  respondWith(async (path, options) => {
    if (options.method === 'GET') return Response.json(issue);
    const { jql, reconcileIssues, fields } = JSON.parse(options.body);
    const keys = jql.match(/TASK-\d+/g);
    assert.deepEqual(reconcileIssues, keys.map(key => Number(key.slice(5))));
    assert.ok(fields.includes('labels'));
    batches.push(keys.length);
    peak = Math.max(peak, ++active);
    await setImmediate();
    active--;
    return Response.json({ issues: keys.map(key => ({ key, fields: {} })) });
  });
  const [row] = await Promise.all([detail('APP-1'), detail('app-1')]);
  assert.equal(peak, 3);
  assert.deepEqual(batches, [50, 50, 50, 7]);
  assert.equal(row.work.length, 157);
});

test('revision checks never reuse an older pending detail read', async () => {
  respondWith(async () => Response.json(requirement('Original')));
  const row = await detail('APP-1');
  const slow = Promise.withResolvers();
  respondWith(() => slow.promise);
  const pending = detail('APP-1');
  respondWith(async () => Response.json(requirement('Changed')));
  await assert.rejects(confirmCurrent(row), /linked work changed/);
  slow.resolve(Response.json(requirement('Original')));
  await pending;
});

test('writes are independent and retire pending reads without losing newer requests', async () => {
  const stale = Promise.withResolvers();
  const fresh = Promise.withResolvers();
  let reads = 0;
  let writes = 0;
  respondWith(async (path, options) => {
    if (options.method === 'GET') return ++reads === 1 ? stale.promise : fresh.promise;
    return Response.json({ key: 'APP-' + ++writes });
  });
  const previous = detail('APP-1');
  const input = { project: 'APP', type: '1', summary: 'Work' };
  assert.deepEqual(await Promise.all([create(input), create(input)]), ['APP-1', 'APP-2']);
  const next = detail('APP-1');
  stale.resolve(Response.json(requirement('Old')));
  await previous;
  const duplicate = detail('APP-1');
  fresh.resolve(Response.json(requirement('New')));
  assert.equal((await next).issue.fields.summary, 'New');
  assert.equal((await duplicate).issue.fields.summary, 'New');
  assert.equal(reads, 2);
});
