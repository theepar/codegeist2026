import { plural } from './format.js';
import { isDone, LABEL } from './trace.js';

function criteriaStation(row) {
  if (row.invalid) return { state: 'warn', note: 'Unreadable' };
  if (!row.criteria.length) return { state: 'todo', note: 'Not written' };
  return { state: 'done', note: row.criteria.length + ' written' };
}

function workStation(row) {
  const linked = row.keys.length;
  const readable = row.work.length;
  if (!linked) return { state: 'todo', note: 'None linked' };
  if (linked !== readable) return { state: 'warn', note: linked - readable + ' not visible' };
  const finished = readable - row.openWork.length;
  return { state: row.openWork.length ? 'doing' : 'done', note: finished + ' of ' + linked + ' done' };
}

function evidenceStation(row) {
  const total = row.criteria.length;
  if (row.stale) return { state: 'warn', note: row.stale + ' to recheck' };
  if (!total) return { state: 'todo', note: 'Nothing yet' };
  const note = row.covered + ' of ' + total + ' current';
  if (row.covered === total) return { state: 'done', note };
  return { state: row.covered ? 'doing' : 'todo', note };
}

function signOffStation(row) {
  if (row.verified) return { state: 'done', note: 'Verified' };
  if (row.stage === 'Needs follow-up') return { state: 'warn', note: 'Follow-up' };
  if (row.stage === 'Ready for review') return { state: 'doing', note: 'Ready' };
  return { state: 'todo', note: 'Waiting' };
}

function linkedStation(row) {
  return row.keys.length
    ? { state: 'done', note: plural(row.keys.length, 'task', 'tasks') }
    : { state: 'todo', note: 'None linked' };
}

const startedCategories = new Set(['indeterminate', 'done']);

function startedStation(row) {
  const started = row.work.filter(work => startedCategories.has(work.fields.status?.statusCategory?.key)).length;
  if (!started) return { state: 'todo', note: 'Not started' };
  return { state: started === row.keys.length ? 'done' : 'doing', note: started + ' of ' + row.keys.length + ' started' };
}

function recordedStation(row) {
  const total = row.criteria.length;
  const recorded = row.criteria.filter(item => item.proof).length;
  if (!recorded) return { state: 'todo', note: 'Nothing yet' };
  return { state: recorded === total ? 'done' : 'doing', note: recorded + ' of ' + total + ' recorded' };
}

const steps = [
  { name: 'Criteria written', read: criteriaStation },
  { name: 'Work linked', read: linkedStation, minor: true },
  { name: 'Work started', read: startedStation, minor: true },
  { name: 'Work done', read: workStation },
  { name: 'Evidence recorded', read: recordedStation, minor: true },
  { name: 'Evidence current', read: evidenceStation },
  { name: 'Signed off', read: signOffStation },
];

export const mainSteps = steps.filter(step => !step.minor);

function place(list) {
  const stop = list.findIndex(station => station.state !== 'done');
  return list.map((station, index) => ({
    ...station,
    position: stop === -1 || index < stop ? 'passed' : index === stop ? 'current' : 'ahead',
  }));
}

export const stations = row => place(mainSteps.map(({ name, read }) => ({ name, ...read(row) })));

export function detailedStations(row) {
  const main = new Map(stations(row).map(station => [station.name, station]));
  return place(steps.map(({ name, read, minor = false }) => ({ name, minor, ...read(row) })))
    .map(station => (station.minor ? station : { ...station, position: main.get(station.name).position }));
}

export function releaseSteps(rows) {
  const lists = rows.map(row => steps.map(step => step.read(row).state === 'done'));
  return steps.map(({ name, minor = false }, index) => ({
    name,
    minor,
    through: lists.filter(list => list.slice(0, index + 1).every(Boolean)).length,
  }));
}

function openWorkText(row) {
  const [first, ...rest] = row.openWork;
  const more = rest.length ? ', plus ' + rest.length + ' more open' : '';
  return first.key + ' is ' + first.fields.status.name + more;
}

export function nextAction(row) {
  if (row.invalid) return { text: 'Saved trace data cannot be read' };
  if (!row.criteria.length) {
    return { text: 'Write the acceptance criteria', label: 'Set criteria', action: { kind: 'criteria' } };
  }
  if (!row.keys.length) {
    return { text: 'Link the Jira work that delivers this', label: 'Link work', action: { kind: 'work' } };
  }
  if (row.keys.length !== row.work.length) {
    return { text: plural(row.keys.length - row.work.length, 'linked issue is', 'linked issues are') + ' not visible to you' };
  }
  if (row.openWork.length) {
    const [issue] = row.openWork;
    const isRequirement = issue.fields.labels?.includes(LABEL);
    return {
      text: openWorkText(row),
      ...(!isRequirement && { label: 'Update ' + issue.key, action: { kind: 'transition', issue } }),
    };
  }
  if (row.stale) {
    return {
      text: plural(row.stale, 'criterion needs', 'criteria need') + ' fresh evidence after a Jira change',
      label: 'Replace evidence',
      action: { kind: 'proof', index: row.criteria.findIndex(item => item.status === 'Recheck') },
    };
  }
  if (!row.complete) {
    return {
      text: plural(row.criteria.length - row.covered, 'criterion has', 'criteria have') + ' no evidence',
      label: 'Add evidence',
      action: { kind: 'proof', index: row.criteria.findIndex(item => item.status === 'Missing evidence') },
    };
  }
  if (row.verified) {
    const reviewer = row.latest.actor?.displayName;
    const text = 'Verified' + (reviewer ? ' by ' + reviewer : '');
    return isDone(row.issue)
      ? { text }
      : { text, label: 'Move to Done in Jira', action: { kind: 'transition', issue: row.issue } };
  }
  const text = row.stage === 'Needs follow-up'
    ? 'A reviewer asked for follow-up'
    : 'Evidence is current, ready for a reviewer';
  return { text, label: 'Record decision', action: { kind: 'review' } };
}

export function urgency(row) {
  if (row.stage === 'Ready for review') return 0;
  if (row.stale > 0 || row.changed || row.invalid || row.stage === 'Needs follow-up') return 1;
  return row.verified ? 3 : 2;
}

export const byUrgency = rows => [...rows].sort((a, b) => urgency(a) - urgency(b));

export function progress(row) {
  const linked = row.keys.length;
  const total = row.criteria.length;
  const shares = [
    total ? 1 : 0,
    linked ? (row.work.length - row.openWork.length) / linked : 0,
    total ? row.covered / total : 0,
    row.verified ? 1 : 0,
  ];
  return {
    shares,
    percent: Math.round(shares.reduce((sum, share) => sum + share, 0) * 25),
    done: shares.filter(share => share === 1).length,
  };
}
