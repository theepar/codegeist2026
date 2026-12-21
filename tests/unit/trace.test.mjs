import assert from 'node:assert/strict';
import { test } from 'node:test';
import { samples } from '../../scripts/sample-data.mjs';
import { adfText } from '../../static/nexus/src/lib/format.js';
import { nextAction, progress, stations } from '../../static/nexus/src/lib/progress.js';
import { defaultQueues, newQueue, notDone, packQueues, queueRows, readQueues, stageNames } from '../../static/nexus/src/lib/queues.js';
import { buildIssues } from '../ui/sample-issues.js';

const rows = buildIssues(samples).rows;
const byStage = stage => rows.filter(row => row.stage === stage);

test('sample data covers every step', () => {
  assert.deepEqual(stageNames.filter(stage => !byStage(stage).length), []);
});

test('every row has a next action and four stations', () => {
  for (const row of rows) {
    assert.ok(nextAction(row).text, row.issue.key);
    assert.equal(stations(row).length, 4);
    assert.equal(stations(row).filter(station => station.position === 'current').length, row.verified ? 0 : 1);
  }
});

test('progress reaches 100 only when a requirement is verified', () => {
  for (const row of rows) {
    const { percent } = progress(row);
    assert.equal(percent === 100, row.verified, row.issue.key);
    assert.ok(percent >= 0 && percent <= 100);
  }
});

test('default queues split all requirements without overlap', () => {
  const counts = defaultQueues.map(queue => queueRows(queue, rows).length);
  assert.equal(counts.reduce((total, count) => total + count, 0), rows.length);
  assert.equal(queueRows(notDone, rows).length, rows.length - byStage('Verified').length);
});

test('custom queues filter by step, status and owner', () => {
  const queue = change => ({ ...newQueue(0), name: 'q', ...change });
  assert.equal(queueRows(queue({}), rows).length, rows.length);
  assert.equal(queueRows(queue({ owner: 'me' }), rows, undefined).length, 0);
  assert.ok(queueRows(queue({ owner: 'none' }), rows).every(row => !row.issue.fields.assignee));
  assert.ok(queueRows(queue({ stages: ['Verified'], statuses: ['Nope'] }), rows).length === 0);
});

test('stored queues are cleaned and size limited', () => {
  assert.equal(readQueues({ queues: 'x' }), null);
  const [queue, ...rest] = readQueues({ queues: [{ id: 'a', name: 'A', color: 'url(x)', stages: ['bad', 'Verified'], owner: 'zz' }, { id: 'a', name: 'dup' }, null] });
  assert.equal(rest.length, 0);
  assert.deepEqual([queue.color, queue.stages, queue.owner], ['gray', ['Verified'], 'any']);
  const many = count => Array.from({ length: count }, () => ({ ...newQueue(0), name: 'n' }));
  assert.equal(packQueues(many(100)).queues.length, 100);
  assert.throws(() => packQueues(many(900)), /too large/);
});

test('Jira rich text becomes plain text', () => {
  const item = text => ({ type: 'listItem', content: [{ type: 'paragraph', content: [text] }] });
  const doc = { type: 'doc', content: [{ type: 'bulletList', content: [item({ type: 'text', text: 'a' }), item({ type: 'mention', attrs: { text: '@b' } })] }] };
  assert.equal(adfText(doc), 'a\n@b\n');
});
