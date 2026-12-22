import { isDone } from './trace.js';

export const NODE_HEIGHT = 44;
export const STEP = 54;
const BAND_GAP = 22;
export const columns = ['Requirement', 'Criteria', 'Delivery tasks', 'Pull requests'];

const evidenceTone = { Current: 'ok', Recheck: 'warn', 'Missing evidence': 'none' };
const evidenceNote = { Current: 'Evidence is current', Recheck: 'Check again', 'Missing evidence': 'No evidence yet' };
const pullRequestTone = { merged: 'ok', open: 'info', draft: 'none', declined: 'warn', unknown: 'none' };
const pullRequestNote = { merged: 'Merged', open: 'Open', draft: 'Draft', declined: 'Declined', unknown: 'Unknown status' };

const requirementTone = row => {
  if (row.verified) return 'ok';
  if (row.stage === 'Ready for review') return 'info';
  return ['Recheck evidence', 'Needs follow-up', 'Check access', 'Check saved data'].includes(row.stage) ? 'warn' : 'none';
};

const missing = (id, column, text) => ({ id, column, text, note: '', tone: 'none', missing: true });

function requirementNode(row) {
  const { key, fields } = row.issue;
  return { id: 'r:' + key, column: 0, kind: 'requirement', key, text: fields.summary, note: row.stage, tone: requirementTone(row) };
}

const criterionNode = (row, item, index) => ({
  id: 'c:' + row.issue.key + ':' + index, column: 1, kind: 'criterion', key: row.issue.key, position: index + 1,
  text: item.text, note: evidenceNote[item.status], tone: evidenceTone[item.status],
});

function taskNode(row, key) {
  const work = row.work.find(item => item.key === key);
  if (!work) return { id: 't:' + key, column: 2, kind: 'hidden', key, text: 'You cannot open this task', note: 'No access', tone: 'warn' };
  return { id: 't:' + key, column: 2, kind: 'task', key, text: work.fields.summary, note: work.fields.status?.name ?? '', tone: isDone(work) ? 'ok' : 'info' };
}

const pullRequestNode = (task, item, index) => ({
  id: 'p:' + task + ':' + index, column: 3, kind: 'pull-request', key: item.number ? '#' + item.number : '', url: item.url,
  text: item.title, note: pullRequestNote[item.status], tone: pullRequestTone[item.status],
});

function taskOrder(row) {
  const proven = row.criteria.map(item => item.proof?.work).filter(key => row.keys.includes(key));
  return [...new Set([...proven, ...row.keys])];
}

function bandFor(row, code, placed) {
  const requirement = requirementNode(row);
  const criteria = row.criteria.map((item, index) => criterionNode(row, item, index));
  const keys = taskOrder(row);
  const tasks = keys.filter(key => !placed.has('t:' + key)).map(key => taskNode(row, key));
  const pulls = tasks.flatMap(task => (code[task.key] ?? []).map((item, index) => ({ ...pullRequestNode(task.key, item, index), task: task.id })));
  const proven = new Set(row.criteria.map(item => item.proof?.work));
  const edges = [
    ...criteria.map(node => ({ from: requirement.id, to: node.id, tone: node.tone })),
    ...row.criteria.flatMap((item, index) => (keys.includes(item.proof?.work)
      ? [{ from: criteria[index].id, to: 't:' + item.proof.work, tone: criteria[index].tone }] : [])),
    ...keys.filter(key => !proven.has(key)).map(key => ({ from: requirement.id, to: 't:' + key, tone: 'none' })),
    ...pulls.map(node => ({ from: node.task, to: node.id, tone: node.tone })),
  ];
  const gaps = [
    ...(criteria.length ? [] : [missing(requirement.id + ':no-criteria', 1, row.invalid ? 'Saved data cannot be read' : 'No criteria yet')]),
    ...(keys.length ? [] : [missing(requirement.id + ':no-task', 2, 'No task linked')]),
  ];
  return { nodes: [requirement, ...criteria, ...tasks, ...pulls.map(({ task, ...node }) => node), ...gaps], edges };
}

function placeBand(nodes, top) {
  const byColumn = columns.map((_, column) => nodes.filter(node => node.column === column));
  const slots = Math.max(...byColumn.map(list => list.length));
  const height = slots * STEP - (STEP - NODE_HEIGHT);
  const placed = byColumn.flatMap(list => {
    const used = list.length * STEP - (STEP - NODE_HEIGHT);
    return list.map((node, index) => ({ ...node, y: top + (height - used) / 2 + index * STEP }));
  });
  return { placed, bottom: top + height };
}

export function traceGraph(rows, code = {}) {
  const seen = new Set();
  const nodes = [];
  const edges = [];
  let top = 0;
  for (const row of rows) {
    const band = bandFor(row, code, seen);
    const { placed, bottom } = placeBand(band.nodes, top);
    placed.forEach(node => seen.add(node.id));
    nodes.push(...placed);
    edges.push(...band.edges);
    top = bottom + BAND_GAP;
  }
  return { nodes, edges, height: Math.max(0, top - BAND_GAP) };
}

export function pathThrough(id, edges) {
  const walk = (start, from, to) => {
    const found = new Set([start]);
    const queue = [start];
    while (queue.length) {
      const current = queue.pop();
      for (const edge of edges) {
        if (edge[from] !== current || found.has(edge[to])) continue;
        found.add(edge[to]);
        queue.push(edge[to]);
      }
    }
    return found;
  };
  return new Set([...walk(id, 'from', 'to'), ...walk(id, 'to', 'from')]);
}

export function sharedTasks(rows) {
  const uses = new Map();
  rows.forEach(row => row.work.forEach(work => uses.set(work.key, [...(uses.get(work.key) ?? []), row.issue.key])));
  return [...uses].filter(([, requirements]) => requirements.length > 1).map(([key, requirements]) => ({ key, requirements }));
}
