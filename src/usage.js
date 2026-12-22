import { kvs } from '@forge/kvs';
import { requireAccount } from './roles.js';
import { readAll } from './storage.js';

export const CALLS_PER_HOUR = 60;
const CLAIM = { ttl: { unit: 'HOURS', value: 2 }, keyPolicy: 'FAIL_IF_EXISTS' };

async function claim(key) {
  try {
    await kvs.set(key, 1, CLAIM);
    return true;
  } catch (error) {
    if (await kvs.get(key) === undefined) throw error;
    return false;
  }
}

export async function countAiCall(context, now = new Date()) {
  const prefix = 'usage:' + requireAccount(context) + ':' + now.toISOString().slice(0, 13) + ':';
  for (let slot = (await readAll(prefix)).length; slot < CALLS_PER_HOUR; slot += 1) {
    if (await claim(prefix + slot)) return;
  }
  throw new Error('You reached ' + CALLS_PER_HOUR + ' AI requests this hour. Try again in the next hour.');
}

export const limited = run => async request => {
  await countAiCall(request.context);
  return run(request);
};
