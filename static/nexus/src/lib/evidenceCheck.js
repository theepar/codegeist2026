import { callAi } from './ai.js';
import { taskContext } from './jira.js';
import { fingerprint } from './trace.js';

const STORE_PREFIX = 'nexus.evidence-check.v1.';

const knownVerdicts = new Set(['supported', 'weak', 'unclear']);
const running = new Map();

export function evidenceItems(row) {
  return row.criteria.flatMap((item, index) => {
    if (!item.proof) return [];
    const work = row.work.find(issue => issue.key === item.proof.work);
    const signature = fingerprint([
      item.text, item.proof.note, item.proof.url, item.proof.work, item.status,
      work?.fields.updated ?? null, work?.fields.status?.id ?? null,
    ]);
    return [{ index, item, signature }];
  });
}

const storeKey = (row, accountId) => STORE_PREFIX + accountId + '.' + row.issue.id;

export function readChecks(row, accountId) {
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey(row, accountId)));
    const known = new Set(evidenceItems(row).map(entry => entry.signature));
    return Object.fromEntries(Object.entries(stored ?? {}).filter(([signature, check]) => known.has(signature) && knownVerdicts.has(check?.verdict)));
  } catch {
    return {};
  }
}

function keepChecks(row, accountId, checks) {
  try {
    localStorage.setItem(storeKey(row, accountId), JSON.stringify({ ...readChecks(row, accountId), ...checks }));
  } catch (error) {
    console.warn('Evidence check kept for this visit only.', error);
  }
}

async function request(row, targets, dispute) {
  const readable = new Set(row.work.map(issue => issue.key));
  const keys = [...new Set(targets.map(({ item }) => item.proof.work))].filter(key => readable.has(key));
  const tasks = new Map((await taskContext(keys)).map(task => [task.key, task]));
  const result = await callAi('checkEvidence', {
    key: row.issue.key,
    summary: row.issue.fields.summary,
    items: targets.map(({ index, item }) => ({
      index,
      criterion: item.text,
      note: item.proof.note,
      recorded: item.proof.at,
      outdated: item.status === 'Recheck',
      linkHost: item.proof.url ? item.proof.url.split('/')[2] : null,
      work: tasks.get(item.proof.work) ?? null,
      ...dispute,
    })),
  });
  const verdicts = new Map((result.verdicts ?? []).map(entry => [entry.index, entry]));
  const at = new Date().toISOString();
  return Object.fromEntries(targets.flatMap(({ index, signature }) => {
    const verdict = verdicts.get(index);
    return verdict ? [[signature, { ...verdict, at, comment: dispute?.reviewerComment ?? '' }]] : [];
  }));
}

export async function runChecks(row, accountId, targets, dispute) {
  const id = storeKey(row, accountId) + JSON.stringify([targets.map(entry => entry.signature), dispute]);
  if (!running.has(id)) {
    const task = request(row, targets, dispute)
      .then(checks => {
        keepChecks(row, accountId, checks);
        return checks;
      })
      .finally(() => running.delete(id));
    running.set(id, task);
  }
  return running.get(id);
}
