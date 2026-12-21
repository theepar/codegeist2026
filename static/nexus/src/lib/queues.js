import { plural } from './format.js';

export const QUEUES_KEY = 'com.codegeist.nexus.queues';
export const MAX_NAME = 40;
const MAX_STORED = 32000;

export const stageNames = [
  'Set criteria', 'Link work', 'Finish work', 'Add evidence', 'Recheck evidence',
  'Ready for review', 'Needs follow-up', 'Verified', 'Check access', 'Check saved data',
];

export const colors = ['blue', 'green', 'yellow', 'orange', 'red', 'purple', 'teal', 'gray'];

export const owners = [
  { value: 'any', label: 'Anyone' },
  { value: 'me', label: 'Assigned to me' },
  { value: 'none', label: 'Unassigned' },
];

export const defaultQueues = [
  {
    id: 'attention', name: 'Needs attention', color: 'orange', statuses: [], owner: 'any',
    stages: stageNames.filter(name => name !== 'Ready for review' && name !== 'Verified'),
  },
  { id: 'ready', name: 'Ready for review', color: 'yellow', stages: ['Ready for review'], statuses: [], owner: 'any' },
  { id: 'verified', name: 'Verified', color: 'blue', stages: ['Verified'], statuses: [], owner: 'any' },
];

export const notDone = {
  id: 'open', name: 'Not done', color: 'orange', statuses: [], owner: 'any',
  stages: stageNames.filter(name => name !== 'Verified'),
};

export const newQueue = index => ({
  id: 'q-' + crypto.randomUUID(), name: '', color: colors[index % colors.length], stages: [], statuses: [], owner: 'any',
});

export function matchesQueue(queue, row, accountId) {
  const { status, assignee } = row.issue.fields;
  if (queue.stages.length && !queue.stages.includes(row.stage)) return false;
  if (queue.statuses.length && !queue.statuses.includes(status.name)) return false;
  if (queue.owner === 'me') return Boolean(accountId) && assignee?.accountId === accountId;
  return queue.owner !== 'none' || !assignee;
}

export const queueRows = (queue, rows, accountId) => rows.filter(row => matchesQueue(queue, row, accountId));

const textList = value => (Array.isArray(value) ? value.filter(item => typeof item === 'string') : []);

export function readQueues(value) {
  if (!Array.isArray(value?.queues)) return null;
  const seen = new Set();
  return value.queues.flatMap(item => {
    const name = String(item?.name ?? '').trim().slice(0, MAX_NAME);
    if (!name || typeof item.id !== 'string' || seen.has(item.id)) return [];
    seen.add(item.id);
    return [{
      id: item.id,
      name,
      color: colors.includes(item.color) ? item.color : 'gray',
      stages: textList(item.stages).filter(stage => stageNames.includes(stage)),
      statuses: textList(item.statuses),
      owner: owners.some(owner => owner.value === item.owner) ? item.owner : 'any',
    }];
  });
}

export function packQueues(queues) {
  const value = { version: 1, queues: queues.map(queue => ({ ...queue, name: queue.name.trim() })) };
  if (new TextEncoder().encode(JSON.stringify(value)).length > MAX_STORED) {
    throw new Error('These queues are too large for one Jira user property. Remove a few and save again.');
  }
  return value;
}

export function describeQueue(queue) {
  const parts = [];
  if (queue.stages.length > 3) parts.push(plural(queue.stages.length, 'step', 'steps'));
  else if (queue.stages.length) parts.push(queue.stages.join(', '));
  if (queue.statuses.length) parts.push(queue.statuses.join(', '));
  if (queue.owner !== 'any') parts.push(owners.find(owner => owner.value === queue.owner).label);
  return parts.join(' · ') || 'Every requirement';
}
