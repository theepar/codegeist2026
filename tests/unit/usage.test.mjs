import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { reset, store } from './backend-stubs.mjs';

const { CALLS_PER_HOUR, countAiCall, limited, SITE_CALLS_PER_DAY } = await import('../../src/usage.js');

const ana = { accountId: '712020:ana' };
const at = time => new Date('2026-12-22T' + time + ':00Z');

beforeEach(reset);

test('one person cannot use up the AI budget of everyone', async () => {
  for (let index = 0; index < CALLS_PER_HOUR; index += 1) await countAiCall(ana, at('08:10'));
  await assert.rejects(countAiCall(ana, at('08:59')), /AI requests this hour/);
  await countAiCall({ accountId: '712020:budi' }, at('08:59'));
  await countAiCall(ana, at('09:00'));
});

test('many requests at the same moment cannot pass the limit', async () => {
  const results = await Promise.allSettled(Array.from({ length: CALLS_PER_HOUR * 3 }, () => countAiCall(ana, at('08:10'))));
  assert.equal(results.filter(result => result.status === 'fulfilled').length, CALLS_PER_HOUR);
  assert.equal([...store.keys()].filter(key => key.startsWith('usage:')).length, CALLS_PER_HOUR);
});

test('one site cannot run up the bill in a day', async () => {
  const people = Array.from({ length: SITE_CALLS_PER_DAY + 40 }, (_, index) => ({ accountId: '712020:person-' + (index % 10) }));
  const results = await Promise.allSettled(people.map(person => countAiCall(person, at('08:10'))));
  assert.equal(results.filter(result => result.status === 'fulfilled').length, SITE_CALLS_PER_DAY);
  await assert.rejects(countAiCall({ accountId: '712020:new' }, at('23:59')), /This site used its 150 AI requests for today/);
  await countAiCall({ accountId: '712020:new' }, new Date('2026-12-23T00:00:00Z'));
});

test('a refused request never reaches the AI', async () => {
  let runs = 0;
  const run = limited(async () => { runs += 1; });
  await assert.rejects(run({ payload: {}, context: {} }), /Sign in/);
  await run({ payload: {}, context: ana });
  assert.equal(runs, 1);
  assert.equal(store.size, 2);
});
