import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanIndex, cleanMessages, fitMessages, indexRecord, MAX_CHATS, parseIndex, titleFrom } from '../../static/nexus/src/lib/chatData.js';
import { createChatStore } from '../../static/nexus/src/lib/chatStore.js';

console.warn = () => {};

function account() {
  const chats = new Map();
  let index = null;
  let broken = false;
  const step = value => new Promise((resolve, reject) => {
    setTimeout(() => (broken ? reject(new Error('Jira is down')) : resolve(structuredClone(value()))), 1);
  });
  return {
    chats,
    index: () => parseIndex(index).chats,
    breakStorage: value => { broken = value; },
    storage: {
      readIndex: () => step(() => parseIndex(index)),
      writeIndex: next => step(() => { index = indexRecord(next); }),
      readChat: id => step(() => chats.get(id) ?? null),
      writeChat: chat => step(() => { chats.set(chat.id, chat); }),
      removeChat: id => step(() => { chats.delete(id); }),
    },
  };
}

let clock = Date.parse('2026-12-22T00:00:00Z');
let counter = 0;

async function device(shared, ask = async question => ({ reply: 'Re: ' + question, actions: [] })) {
  const store = createChatStore({
    ask,
    now: () => new Date(clock += 1000).toISOString(),
    newId: () => 'chat-' + (counter += 1),
  });
  if (shared) await store.connect(shared.storage);
  return store;
}

const texts = store => store.getState().threads[store.getState().activeId]?.map(message => message.text);

test('each new chat gets its own history', async () => {
  const shared = account();
  const store = await device(shared);
  await store.send('First topic', []);
  await store.send('More on it', []);
  store.start();
  await store.send('Second topic', []);
  assert.deepEqual(store.getState().chats.map(chat => chat.title), ['Second topic', 'First topic']);
  assert.deepEqual(texts(store), ['Second topic', 'Re: Second topic']);
  await store.open(store.getState().chats[1].id);
  assert.equal(texts(store).length, 4);
  assert.equal(shared.chats.size, 2);
});

test('the assistant only sees the history of the open chat', async () => {
  const seen = [];
  const store = await device(account(), async (question, history) => {
    seen.push(history.map(message => message.text));
    return { reply: 'ok', actions: [] };
  });
  await store.send('A1', []);
  await store.send('A2', []);
  await store.send('B1', [], { fresh: true });
  assert.deepEqual(seen, [[], ['A1', 'ok'], []]);
});

test('a second device sees new chats, new messages and deletions', async () => {
  const shared = account();
  const laptop = await device(shared);
  const phone = await device(shared);
  await laptop.send('Shared question', []);
  await phone.refresh();
  const { id } = phone.getState().chats[0];
  await phone.open(id);
  await laptop.send('Follow-up', []);
  await phone.refresh();
  assert.equal(texts(phone).length, 4);
  await laptop.remove(id);
  await phone.refresh();
  assert.equal(phone.getState().activeId, null);
  assert.equal(phone.getState().chats.length, 0);
  assert.match(phone.getState().message, /deleted on another device/);
  assert.equal(shared.chats.size, 0);
});

test('two devices writing in the same chat keep both sides', async () => {
  const shared = account();
  const laptop = await device(shared);
  await laptop.send('Start', []);
  const phone = await device(shared);
  const { id } = phone.getState().chats[0];
  await phone.open(id);
  await laptop.send('From laptop', []);
  await phone.send('From phone', []);
  const saved = shared.chats.get(id).messages.map(message => message.text);
  assert.deepEqual(saved, ['Start', 'Re: Start', 'From laptop', 'Re: From laptop', 'From phone', 'Re: From phone']);
  assert.deepEqual(texts(phone), saved);
});

test('a background load never removes a message that was just sent', async () => {
  const shared = account();
  const laptop = await device(shared);
  await laptop.send('Start', []);
  const phone = await device(shared);
  const { id } = phone.getState().chats[0];
  await phone.open(id);
  await laptop.send('Changed elsewhere', []);
  const refreshing = phone.refresh();
  await new Promise(resolve => { setTimeout(resolve, 2); });
  const sending = phone.send('Typed while loading', []);
  await Promise.all([refreshing, sending]);
  assert.ok(texts(phone).includes('Typed while loading'));
  assert.deepEqual(shared.chats.get(id).messages.map(message => message.text), [
    'Start', 'Re: Start', 'Changed elsewhere', 'Re: Changed elsewhere', 'Typed while loading', 'Re: Typed while loading',
  ]);
});

test('an answer lands in the chat that asked, even after switching', async () => {
  let release;
  const store = await device(account(), question => (question === 'Slow'
    ? new Promise(resolve => { release = () => resolve({ reply: 'Slow answer', actions: [] }); })
    : Promise.resolve({ reply: 'Fast answer', actions: [] })));
  const slow = store.send('Slow', []);
  const slowId = store.getState().activeId;
  store.start();
  await store.send('Fast', []);
  release();
  await slow;
  assert.deepEqual(texts(store), ['Fast', 'Fast answer']);
  assert.deepEqual(store.getState().threads[slowId].map(message => message.text), ['Slow', 'Slow answer']);
});

test('deleting a chat while it is answering does not bring it back', async () => {
  let release;
  const shared = account();
  const store = await device(shared, () => new Promise(resolve => { release = () => resolve({ reply: 'late', actions: [] }); }));
  const pending = store.send('Question', []);
  await store.remove(store.getState().activeId);
  release();
  await pending;
  assert.equal(store.getState().chats.length, 0);
  assert.equal(shared.chats.size, 0);
  assert.equal(shared.index().length, 0);
});

test('a failed answer can be retried and is never saved', async () => {
  let fail = true;
  const shared = account();
  const store = await device(shared, async () => {
    if (fail) throw new Error('Limit reached');
    return { reply: 'Works now', actions: [] };
  });
  await store.send('Question', []);
  assert.equal(store.getState().threads[store.getState().activeId].at(-1).error, true);
  assert.equal(shared.chats.size, 0);
  fail = false;
  await store.send('Question', []);
  assert.deepEqual(texts(store), ['Question', 'Works now']);
  assert.equal(shared.chats.size, 1);
});

test('chats survive a storage outage and are saved later', async () => {
  const shared = account();
  const store = await device(shared);
  shared.breakStorage(true);
  await store.send('Offline question', []);
  assert.equal(store.getState().sync, 'error');
  await store.refresh();
  assert.equal(store.getState().chats.length, 1);
  shared.breakStorage(false);
  await store.saveAll();
  assert.equal(store.getState().sync, 'saved');
  assert.equal(shared.index().length, 1);
});

test('a failed delete puts the chat back', async () => {
  const shared = account();
  const store = await device(shared);
  await store.send('Keep me', []);
  shared.breakStorage(true);
  await store.remove(store.getState().chats[0].id);
  assert.equal(store.getState().chats.length, 1);
  assert.match(store.getState().message, /could not be deleted/);
});

test('questions asked before the profile loads are saved once it does', async () => {
  const shared = account();
  const store = await device(null);
  await store.send('Early question', []);
  await store.connect(shared.storage);
  assert.equal(shared.index().length, 1);
  assert.equal(store.getState().activeId, shared.index()[0].id);
});

test('the oldest chat makes room when the list is full', async () => {
  const shared = account();
  const old = Array.from({ length: MAX_CHATS }, (_, index) => ({ id: 'old-' + index, title: 't', updatedAt: new Date(1000 * index).toISOString() }));
  await shared.storage.writeIndex({ chats: old });
  old.forEach(chat => shared.chats.set(chat.id, { ...chat, messages: [] }));
  const store = await device(shared);
  await store.send('One more', []);
  assert.equal(shared.index().length, MAX_CHATS);
  assert.equal(shared.chats.has('old-0'), false);
});

test('stored chats are cleaned before use', () => {
  assert.deepEqual(cleanIndex({ chats: [{ id: '../x', title: 'a', updatedAt: '2026-01-01' }, { id: 'ok', updatedAt: 'never' }, null] }), []);
  const messages = cleanMessages([
    { role: 'system', text: 'no' },
    { role: 'assistant', text: 'hi', actions: [{ type: 'open', key: 'A-1', label: 'Open' }, { type: 'open', key: 'x', label: 'Bad' }, { type: 'run', label: 'Bad' }] },
  ]);
  assert.deepEqual(messages, [{ role: 'assistant', text: 'hi', actions: [{ type: 'open', key: 'A-1', label: 'Open' }] }]);
  assert.equal(titleFrom('word '.repeat(40)).length <= 60, true);
});

test('long chats drop the oldest messages to fit one Jira property', () => {
  const long = Array.from({ length: 80 }, (_, index) => ({ role: index % 2 ? 'assistant' : 'user', text: index + ' ' + 'é'.repeat(500) }));
  const kept = fitMessages(long);
  assert.ok(new TextEncoder().encode(JSON.stringify(kept)).length <= 30000);
  assert.equal(kept.at(-1), long.at(-1));
  assert.equal(kept[0].role, 'user');
});
