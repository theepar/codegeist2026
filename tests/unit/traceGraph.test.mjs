import assert from 'node:assert/strict';
import { test } from 'node:test';
import { samples } from '../../scripts/sample-data.mjs';
import { NODE_HEIGHT, pathThrough, sharedTasks, traceGraph } from '../../static/nexus/src/lib/traceGraph.js';
import { buildIssues } from '../ui/sample-issues.js';

const { rows } = buildIssues(samples);
const first = rows[0];
const [task] = first.work;
const code = { [task.key]: [{ number: '42', title: 'Add rates', status: 'open', url: 'https://example.com/42' }] };

test('every requirement leads through its criteria and tasks to pull requests', () => {
  const { nodes, edges } = traceGraph([first], code);
  const path = pathThrough('r:' + first.issue.key, edges);
  assert.equal(path.size, nodes.length);
  assert.equal(nodes.filter(node => node.kind === 'criterion').length, first.criteria.length);
  assert.ok(edges.some(edge => edge.from === 't:' + task.key && edge.to.startsWith('p:')));
  first.criteria.forEach((item, index) => {
    assert.ok(edges.some(edge => edge.from === 'c:' + first.issue.key + ':' + index && edge.to === 't:' + item.proof.work));
  });
});

test('every line connects two boxes and no boxes overlap', () => {
  const { nodes, edges, height } = traceGraph(rows, code);
  const ids = new Set(nodes.map(node => node.id));
  assert.equal(ids.size, nodes.length);
  assert.ok(edges.every(edge => ids.has(edge.from) && ids.has(edge.to)));
  for (const column of [0, 1, 2, 3]) {
    const tops = nodes.filter(node => node.column === column).map(node => node.y).sort((a, b) => a - b);
    assert.ok(tops.every((y, index) => index === 0 || y - tops[index - 1] >= NODE_HEIGHT), 'column ' + column);
    assert.ok(tops.every(y => y >= 0 && y + NODE_HEIGHT <= height));
  }
});

test('a task shared by two requirements appears once and shows what a change reaches', () => {
  const other = { ...rows[1], keys: [task.key], work: [task], criteria: [{ text: 'Also uses it', status: 'Recheck', proof: { work: task.key } }] };
  const { nodes, edges } = traceGraph([first, other], code);
  assert.equal(nodes.filter(node => node.id === 't:' + task.key).length, 1);
  const reached = pathThrough('t:' + task.key, edges);
  assert.ok(reached.has('r:' + first.issue.key) && reached.has('r:' + other.issue.key));
  assert.equal(reached.has('t:' + first.work[1].key), false);
  assert.deepEqual(sharedTasks([first, other]), [{ key: task.key, requirements: [first.issue.key, other.issue.key] }]);
  assert.equal(edges.find(edge => edge.from.startsWith('c:' + other.issue.key)).tone, 'warn');
});

test('gaps are shown instead of hidden', () => {
  const empty = { ...first, criteria: [], keys: [], work: [] };
  assert.deepEqual(traceGraph([empty]).nodes.filter(node => node.missing).map(node => node.text), ['No criteria yet', 'No task linked']);
  const hidden = { ...first, keys: [...first.keys, 'SECRET-1'] };
  const node = traceGraph([hidden]).nodes.find(item => item.key === 'SECRET-1');
  assert.deepEqual([node.kind, node.tone], ['hidden', 'warn']);
  assert.deepEqual(traceGraph([]), { nodes: [], edges: [], height: 0 });
});
