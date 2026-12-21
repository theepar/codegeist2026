import { kvs, WhereConditions } from '@forge/kvs';

const PAGE_SIZE = 100;
const BATCH_SIZE = 25;

export async function readAll(prefix) {
  const query = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(PAGE_SIZE);
  const entries = [];
  let cursor;
  do {
    const page = await (cursor ? query.cursor(cursor) : query).getMany();
    entries.push(...page.results.map(({ key, value }) => ({ id: key.slice(prefix.length), value })));
    cursor = page.nextCursor;
  } while (cursor);
  return entries;
}

async function inBatches(items, run) {
  const batches = [];
  for (let start = 0; start < items.length; start += BATCH_SIZE) batches.push(items.slice(start, start + BATCH_SIZE));
  const results = await Promise.all(batches.map(run));
  if (results.some(result => result.failedKeys.length)) throw new Error('Not everything could be saved. Try again in a moment.');
}

export const writeAll = items => inBatches(items, batch => kvs.batchSet(batch));

export const removeAll = keys => inBatches(keys.map(key => ({ key })), batch => kvs.batchDelete(batch));
