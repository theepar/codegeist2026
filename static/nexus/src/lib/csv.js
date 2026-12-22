import { outcomes } from './trace.js';

const columns = [
  'Requirement', 'Summary', 'Trace step', 'Linked work', 'Criterion no', 'Criterion', 'Evidence status',
  'Evidence task', 'Task summary', 'Task status', 'Evidence note', 'Evidence link', 'Evidence recorded at',
  'Latest decision', 'Decision still current', 'Decision reason', 'Reviewer', 'Decided at',
];

const formulaStart = /^(\s*[=+\-@]|[\t\r])/;
const formulaAfterSeparator = /([;,\t\r\n]\s*)(?=[=+\-@])/g;

export function csvCell(value) {
  const text = String(value ?? '').replace(formulaAfterSeparator, "$1'");
  const safe = formulaStart.test(text) ? "'" + text : text;
  return /[",;\r\n]/.test(safe) ? '"' + safe.replaceAll('"', '""') + '"' : safe;
}

function linkedWork(row) {
  const byKey = new Map(row.work.map(item => [item.key, item]));
  return row.keys.map(key => {
    const status = byKey.get(key)?.fields.status?.name ?? 'no access';
    return key + ' (' + status + ')';
  }).join('; ');
}

function decisionCells(row) {
  const { latest } = row;
  if (!latest) return ['', '', '', '', ''];
  return [outcomes[latest.decision], row.current ? 'Yes' : 'No', latest.reason, latest.actor?.displayName, latest.at];
}

function criterionCells(row, criterion, index) {
  if (!criterion) return ['', '', '', '', '', '', '', '', ''];
  const { proof } = criterion;
  const task = row.work.find(item => item.key === proof?.work);
  return [
    index + 1, criterion.text, criterion.status, proof?.work, task?.fields.summary,
    task?.fields.status?.name, proof?.note, proof?.url, proof?.at,
  ];
}

function requirementLines(row) {
  const start = [row.issue.key, row.issue.fields.summary, row.stage, linkedWork(row)];
  const criteria = row.criteria.length ? row.criteria : [null];
  return criteria.map((criterion, index) => [...start, ...criterionCells(row, criterion, index), ...decisionCells(row)]);
}

export const defaultSeparator = (locale) => (1.1).toLocaleString(locale).includes(',') ? ';' : ',';

export function traceCsv(rows, separator = ',') {
  return [columns, ...rows.flatMap(requirementLines)].map(line => line.map(csvCell).join(separator)).join('\r\n');
}

export const csvFileName = (date = new Date()) => 'nexus-traceability-' + date.toISOString().slice(0, 10) + '.csv';
