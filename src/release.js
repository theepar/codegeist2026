import { digest } from '../static/nexus/src/lib/digest.js';
import { outcomes } from '../static/nexus/src/lib/trace.js';
import { ask } from './assistant.js';
import { pullRequestsFor } from './graph.js';
import { route } from '@forge/api';
import { issueTexts, jiraAsUser, projectOf, trackedRows } from './jiraUser.js';
import { clip, textOf } from './llm.js';
import { getRoles, listMembers } from './roles.js';

const MAX_DETAILED = 5;
const MAX_TEAM = 30;
const MAX_TASKS = 6;
const MIN_WORD = 4;
const MIN_MATCH = 0.5;
const KEY_PATTERN = /\b[A-Z][A-Z0-9_]*-\d+\b/g;

const unique = list => [...new Set(list)];
export const keysIn = text => textOf(text).toUpperCase().match(KEY_PATTERN) ?? [];
const wordsIn = text => unique(textOf(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(word => word.length >= MIN_WORD);
const keysOf = row => [row.issue.key, ...row.work.map(work => work.key)];

export async function readRelease(project) {
  const tracked = await trackedRows(project);
  if (!tracked) throw new Error('Jira did not return the tracked requirements. Check your project access.');
  return tracked.rows;
}

export const projectsIn = rows => unique(rows.flatMap(keysOf).map(projectOf));

export function relevantRows(rows, texts) {
  const named = new Set(texts.flatMap(keysIn));
  const words = wordsIn(texts.join(' '));
  const vocabularies = rows.map(row => new Set(wordsIn([row.issue.fields.summary, ...row.criteria.map(item => item.text)].join(' '))));
  const weight = new Map(words.map(word => [word, 1 / Math.max(1, vocabularies.filter(vocabulary => vocabulary.has(word)).length)]));
  return rows
    .map((row, index) => ({
      row,
      named: keysOf(row).some(key => named.has(key)),
      score: words.reduce((sum, word) => sum + (vocabularies[index].has(word) ? weight.get(word) : 0), 0),
    }))
    .filter(item => item.named || item.score >= MIN_MATCH)
    .sort((a, b) => b.named - a.named || b.score - a.score)
    .slice(0, MAX_DETAILED)
    .map(item => item.row);
}

const describeCriterion = ({ text, status, proof }) => ({
  criterion: text,
  evidence: status,
  ...(proof && { observed: proof.note, task: proof.work, recordedOn: proof.at.slice(0, 10) }),
});

const describeDecision = ({ latest, current }) => (latest ? {
  decision: outcomes[latest.decision],
  reason: latest.reason,
  by: latest.actor?.displayName ?? 'Unknown reviewer',
  on: latest.at.slice(0, 10),
  stillApplies: current,
} : null);

export async function describeRows(rows, code = new Map()) {
  const taskList = row => row.work.slice(0, MAX_TASKS);
  const texts = await issueTexts(unique(rows.flatMap(row => [row.issue.key, ...taskList(row).map(work => work.key)])));
  return rows.map(row => ({
    key: row.issue.key,
    summary: clip(row.issue.fields.summary, 240),
    ...texts.get(row.issue.key),
    criteria: row.criteria.map(describeCriterion),
    tasks: taskList(row).map(work => ({
      key: work.key, summary: clip(work.fields.summary, 240), status: clip(work.fields.status?.name, 60),
      done: !row.openWork.includes(work), ...texts.get(work.key),
      ...(code.has(work.key) && { pullRequests: code.get(work.key) }),
    })),
    hiddenTasks: row.keys.length - row.work.length,
    latestDecision: describeDecision(row),
  }));
}

export async function codeFor(cloudId, rows) {
  const keys = rows.flatMap(row => row.work.slice(0, MAX_TASKS).map(work => work.key));
  try {
    return (await pullRequestsFor(cloudId, keys)).tasks;
  } catch (error) {
    console.warn('Pull requests were left out.', error?.message);
    return new Map();
  }
}

const countBy = list => list.reduce((counts, name) => ({ ...counts, [name]: (counts[name] ?? 0) + 1 }), {});

export function describeProgress(rows) {
  const sum = pick => rows.reduce((total, row) => total + pick(row), 0);
  const signedOff = rows.filter(row => row.verified).length;
  return {
    requirements: { total: rows.length, done: signedOff, notDone: rows.length - signedOff },
    byStage: countBy(rows.map(row => row.stage)),
    deliveryTasks: { total: sum(row => row.work.length), open: sum(row => row.openWork.length) },
    criteria: { total: sum(row => row.criteria.length), proven: sum(row => row.covered) },
  };
}

const describeRecord = row => ({
  key: row.issue.key,
  assignee: clip(row.issue.fields.assignee?.displayName, 80) || 'Unassigned',
  updated: clip(row.issue.fields.updated, 10),
  evidence: row.criteria.filter(item => item.proof).map(item => ({ criterion: clip(item.text, 80), observed: clip(item.proof.note, 160) })),
  ...(row.latest && { decision: { ...describeDecision(row), reason: clip(row.latest.reason, 160) } }),
});

export async function teamFor(context) {
  try {
    const [{ members }, { roles }] = await Promise.all([listMembers({ context }), getRoles({ context })]);
    const known = members.slice(0, MAX_TEAM);
    if (!known.length) return [];
    const query = new URLSearchParams([...known.map(member => ['accountId', member.accountId]), ['maxResults', String(MAX_TEAM)]]);
    const found = await jiraAsUser(route`/rest/api/3/user/bulk?${query}`);
    const names = new Map((found?.values ?? []).map(user => [user.accountId, clip(user.displayName, 80)]));
    return known.flatMap(member => (names.has(member.accountId)
      ? [{ name: names.get(member.accountId), role: roles.find(role => role.id === member.role)?.name ?? 'No role' }]
      : []));
  } catch (error) {
    console.warn('The assistant was not told who is on the team.', error?.message);
    return [];
  }
}

export async function askerFor(context) {
  try {
    const [me, { roles, mine }] = await Promise.all([jiraAsUser(route`/rest/api/3/myself`), getRoles({ context })]);
    return { name: clip(me?.displayName, 80), role: roles.find(role => role.id === mine)?.name ?? 'No role chosen' };
  } catch (error) {
    console.warn('The assistant was not told who is asking.', error?.message);
    return null;
  }
}

export async function askRelease({ question, history = [], project, cloudId, asker, openKey, team }, run) {
  const rows = await readRelease(textOf(project));
  const asked = history.filter(message => message?.role === 'user').slice(-2).map(message => textOf(message.text));
  const open = rows.flatMap(keysOf).find(key => key === openKey);
  const relevant = relevantRows(rows, [textOf(question), ...asked, ...(open ? [open] : [])]);
  const details = await describeRows(relevant, cloudId ? await codeFor(cloudId, relevant) : new Map());
  const about = asker && {
    ...asker, today: new Date().toISOString().slice(0, 10), project: textOf(project) || 'All projects', ...(open && { openIssue: open }),
  };
  const answer = await ask({
    question, history, digest: digest(rows), details, about, team,
    progress: describeProgress(rows), records: rows.map(describeRecord),
  }, run);
  return { answer, projects: projectsIn(rows), issues: unique(relevant.flatMap(keysOf)) };
}

export const answerPrivately = async ({ payload, context }, run) => (await askRelease({
  cloudId: context?.cloudId,
  question: payload?.question,
  history: Array.isArray(payload?.history) ? payload.history : [],
  project: payload?.project,
  openKey: payload?.openKey,
  asker: await askerFor(context),
  team: await teamFor(context),
}, run)).answer;
