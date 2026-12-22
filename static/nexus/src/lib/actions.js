import { outcomes, validKey } from './trace.js';

const VIEWS = { overview: 'Open the release overview', requirements: 'Open requirements', assistant: 'Open the assistant' };
const MAX_CRITERIA = 10;
const MAX_LABEL = 60;

const text = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');

const texts = list => (Array.isArray(list) ? list : []).map(item => text(item, 240)).filter(Boolean).slice(0, MAX_CRITERIA);

const isPosition = value => Number.isInteger(value) && value >= 1 && value <= MAX_CRITERIA;

const kinds = {
  open: (action, known) => known.requirement(action.key) && { key: action.key, label: 'Open ' + action.key },
  open_task: (action, known) => known.issue(action.key) && { key: action.key, label: 'Show ' + action.key },
  open_in_jira: (action, known) => known.issue(action.key) && { key: action.key, label: 'Open ' + action.key + ' in Jira' },
  check_evidence: (action, known) => known.requirement(action.key) && { key: action.key, label: 'Check the evidence of ' + action.key },
  go: action => Object.hasOwn(VIEWS, String(action.view)) && { view: action.view, label: VIEWS[action.view] },
  suggest_criteria: (action, known) => known.requirement(action.key) && texts(action.criteria).length > 0 &&
    { key: action.key, criteria: texts(action.criteria), label: 'Review criteria' },
  create_requirement: action => text(action.summary, 240) &&
    { summary: text(action.summary, 240), criteria: texts(action.criteria), label: 'Create requirement' },
  add_evidence: (action, known) => known.requirement(action.key) && isPosition(action.criterion) && {
    key: action.key, criterion: action.criterion, note: text(action.note, 400),
    ...(known.issue(action.task) && { task: action.task }), label: 'Add evidence to ' + action.key,
  },
  record_decision: (action, known) => known.requirement(action.key) && Object.hasOwn(outcomes, String(action.decision)) &&
    { key: action.key, decision: action.decision, reason: text(action.reason, 400), label: 'Record a decision for ' + action.key },
  change_status: (action, known) => known.issue(action.key) && { key: action.key, label: 'Change status of ' + action.key },
  link_work: (action, known) => known.requirement(action.key) &&
    { key: action.key, ...(validKey(action.work) && { work: action.work }), label: 'Link work to ' + action.key },
  create_task: (action, known) => known.requirement(action.key) && text(action.summary, 240) &&
    { key: action.key, summary: text(action.summary, 240), label: 'Create a task for ' + action.key },
  track_issue: action => validKey(action.key) && { key: action.key, label: 'Track ' + action.key },
  choose_role: () => ({ label: 'Choose a role' }),
};

const anyKey = { requirement: validKey, issue: validKey };

export function cleanAction(action, known = anyKey) {
  const fields = Object.hasOwn(kinds, String(action?.type)) && kinds[action.type](action, known);
  return fields ? { type: action.type, ...fields, label: text(action.label, MAX_LABEL) || fields.label } : null;
}
