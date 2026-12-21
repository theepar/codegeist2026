import { kvs } from '@forge/kvs';
import { requireAccount } from './roles.js';
import { readAll } from './storage.js';

export const CALLS_PER_HOUR = 60;
const KEEP = { ttl: { unit: 'HOURS', value: 2 } };

export async function countAiCall(context, now = new Date()) {
  const prefix = 'usage:' + requireAccount(context) + ':' + now.toISOString().slice(0, 13) + ':';
  if ((await readAll(prefix)).length >= CALLS_PER_HOUR) {
    throw new Error('You reached ' + CALLS_PER_HOUR + ' AI requests this hour. Try again in the next hour.');
  }
  await kvs.set(prefix + crypto.randomUUID(), 1, KEEP);
}

export const limited = run => async request => {
  await countAiCall(request.context);
  return run(request);
};
