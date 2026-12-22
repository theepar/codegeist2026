import { kvs } from '@forge/kvs';
import { requireAccount } from './roles.js';
import { readAll } from './storage.js';

export const CALLS_PER_HOUR = 60;
export const SITE_CALLS_PER_DAY = 150;

async function claim(key, hours) {
  try {
    await kvs.set(key, 1, { ttl: { unit: 'HOURS', value: hours }, keyPolicy: 'FAIL_IF_EXISTS' });
    return true;
  } catch (error) {
    if (await kvs.get(key) === undefined) throw error;
    return false;
  }
}

async function take({ prefix, limit, hours, message }) {
  for (let slot = (await readAll(prefix)).length; slot < limit; slot += 1) {
    if (await claim(prefix + slot, hours)) return;
  }
  throw new Error(message);
}

export async function countAiCall(context, now = new Date()) {
  const accountId = requireAccount(context);
  const time = now.toISOString();
  await take({
    prefix: 'usage:' + accountId + ':' + time.slice(0, 13) + ':', limit: CALLS_PER_HOUR, hours: 2,
    message: 'You reached ' + CALLS_PER_HOUR + ' AI requests this hour. Try again in the next hour.',
  });
  await take({
    prefix: 'site-usage:' + time.slice(0, 10) + ':', limit: SITE_CALLS_PER_DAY, hours: 48,
    message: 'This site used its ' + SITE_CALLS_PER_DAY + ' AI requests for today. AI is back tomorrow. Everything else still works.',
  });
}

export const limited = run => async request => {
  await countAiCall(request.context);
  return run(request);
};
