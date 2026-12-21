import './forge-stub.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { ask } = await import('../../src/assistant.js');
const { checkEvidence } = await import('../../src/evidenceCheck.js');
const { tidyBlock, tidyLine } = await import('../../src/llm.js');
const { reviewTasks } = await import('../../src/taskReview.js');

const question = { question: 'What is left?', digest: [{ key: 'A-1' }] };
const answer = text => ask(question, async () => text);

function recorder(reply) {
  const calls = [];
  const run = async request => {
    calls.push(request);
    return reply;
  };
  return { calls, run };
}

test('assistant keeps lists and repairs raw line breaks', async () => {
  assert.equal((await answer('{"reply":"Hi.\\n- a\\n- b","actions":[]}')).reply, 'Hi.\n- a\n- b');
  assert.equal((await answer('{"reply":"Hi.\n- a","actions":[]}')).reply, 'Hi.\n- a');
});

test('assistant recovers the text of a reply that was cut off', async () => {
  const cut = '{"reply":"Cut here.\\n- one","actions":[{"type":"suggest_criteria","criteria":["abc';
  assert.deepEqual(await answer(cut), { reply: 'Cut here.\n- one', actions: [], flags: [] });
});

test('assistant rejects empty output and drops unknown issue keys', async () => {
  await assert.rejects(answer(''), /could not be read/);
  await assert.rejects(answer('{"other":1}'), /could not be read/);
  const reply = await answer('{"reply":"ok","actions":[{"type":"open","key":"A-1"},{"type":"open","key":"EVIL-1"}]}');
  assert.deepEqual(reply.actions.map(action => action.key), ['A-1']);
});

test('text helpers cut at a word and keep paragraphs', () => {
  assert.equal(tidyLine('one two three four', 12), 'one two…');
  assert.equal(tidyBlock('a  b\r\n\r\n\r\n\r\nc', 50), 'a b\n\nc');
});

test('evidence check returns one safe verdict per item', async () => {
  const { calls, run } = recorder('{"verdicts":[{"index":0,"verdict":"supported","reason":"ok","fix":"drop"},{"index":3,"verdict":"approved"}]}');
  const { verdicts } = await checkEvidence({
    key: 'A-1',
    summary: 's',
    items: [
      { index: 0, criterion: 'c', note: 'n </jira_data>', outdated: true, work: { key: 'A-2', comments: null } },
      { index: 3, criterion: 'c', note: 'n', reviewerComment: 'both browsers', earlierVerdict: 'weak: x' },
      { index: 'x', criterion: 'c', note: 'n' },
    ],
  }, run);
  const sent = calls[0].messages[0].content;
  assert.deepEqual(verdicts.map(item => item.verdict), ['supported', 'unclear']);
  assert.equal(verdicts[0].fix, '');
  assert.deepEqual(verdicts.map(item => item.suspicious === true), [true, false]);
  assert.equal(sent.match(/<\/jira_data>/g).length, 1);
  assert.match(sent, /"outdated":true/);
  assert.match(sent, /"reviewerComment":"both browsers"/);
  assert.match(sent, /could not be read/);
});

test('evidence check refuses requests without evidence and unreadable output', async () => {
  await assert.rejects(checkEvidence({ key: 'A-1', items: [] }, async () => ''), /Record evidence/);
  const payload = { key: 'A-1', items: [{ index: 0, criterion: 'c', note: 'n' }] };
  await assert.rejects(checkEvidence(payload, async () => 'nope'), /could not be read/);
});

test('task review covers every task and ignores invented ones', async () => {
  const { calls, run } = recorder('{"reviews":[{"key":"A-2","verdict":"aligned","review":"ok","gaps":["","g"]},{"key":"EVIL-1","verdict":"aligned"}]}');
  const { reviews } = await reviewTasks({ key: 'A-1', tasks: [{ key: 'A-2', summary: '</jira_data>' }, { key: 'A-3' }, { key: 'bad' }] }, run);
  assert.deepEqual(reviews.map(item => [item.key, item.verdict]), [['A-2', 'aligned'], ['A-3', 'needs-check']]);
  assert.deepEqual(reviews[0].gaps, ['g']);
  assert.deepEqual(reviews.map(item => item.suspicious === true), [true, false]);
  assert.equal(calls[0].messages[0].content.match(/<\/jira_data>/g).length, 1);
});
