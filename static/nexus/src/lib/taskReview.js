import { callAi } from './ai.js';
import { adfText } from './format.js';
import { taskContext } from './jira.js';
import { fingerprint } from './trace.js';

const STORE_PREFIX = 'nexus.task-review.v1.';
const BATCH_SIZE = 4;
export const MAX_REVIEWED = 12;

const knownVerdicts = new Set(['aligned', 'needs-check', 'missing-coverage']);
const running = new Map();

const usable = review => knownVerdicts.has(review?.verdict) && Array.isArray(review.gaps);

export function reviewSignature(row) {
  return fingerprint([
    row.issue.fields.summary,
    row.issue.fields.description ?? null,
    row.criteria.map(item => item.text),
    row.work.map(work => [work.key, work.fields.updated, work.fields.status?.id]),
  ]);
}

const storeKey = (row, accountId) => STORE_PREFIX + accountId + '.' + row.issue.id;

function readStored(row, accountId, signature) {
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey(row, accountId)));
    return stored?.signature === signature && Array.isArray(stored.reviews) && stored.reviews.every(usable) ? stored : null;
  } catch {
    return null;
  }
}

function writeStored(row, accountId, result) {
  try {
    localStorage.setItem(storeKey(row, accountId), JSON.stringify(result));
  } catch (error) {
    console.warn('Task review kept for this visit only.', error);
  }
}

const batches = list => Array.from(
  { length: Math.ceil(list.length / BATCH_SIZE) },
  (_, index) => list.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
);

async function requestReview(row, signature) {
  const tasks = await taskContext(row.work.slice(0, MAX_REVIEWED).map(work => work.key));
  const requirement = {
    key: row.issue.key,
    summary: row.issue.fields.summary,
    description: adfText(row.issue.fields.description),
    criteria: row.criteria.map(item => item.text),
  };
  const results = await Promise.all(batches(tasks).map(batch => callAi('reviewTasks', { ...requirement, tasks: batch })));
  return { signature, at: new Date().toISOString(), reviews: results.flatMap(result => result.reviews ?? []) };
}

export async function loadTaskReview(row, accountId, force = false) {
  const signature = reviewSignature(row);
  const stored = force ? null : readStored(row, accountId, signature);
  if (stored) return stored;
  const id = storeKey(row, accountId) + signature;
  if (!running.has(id)) {
    const request = requestReview(row, signature)
      .then(result => {
        writeStored(row, accountId, result);
        return result;
      })
      .finally(() => running.delete(id));
    running.set(id, request);
  }
  return running.get(id);
}
