import { addTombstones, cleanMessages, fitIndex, fitMessages, newestFirst, trimChats } from './chatData.js';
import { createTally } from './chatStats.js';
import { mergeMessages, splitThread, threadOf, without } from './chatThread.js';

const SAVE_ATTEMPTS = 3;
const GONE_MESSAGE = 'That chat was deleted on another device.';

export function createChatSync({ getState, set, now, device, release }) {
  let storage = null;
  let scope = null;
  let announce = () => {};
  let tail = Promise.resolve();
  const unsaved = new Set();
  const known = new Set();
  const removed = new Set();
  const repairs = new Set();
  const revived = new Set();
  const orphans = new Set();
  const synced = new Map();
  const tally = createTally(device.id);

  const thread = id => threadOf(getState(), id);
  const entryOf = id => getState().chats.find(chat => chat.id === id);
  const knows = id => Boolean(entryOf(id));
  const occupied = id => getState().busy.includes(id) || getState().waiting.includes(id);
  const completed = id => splitThread(thread(id) ?? []).done;
  const waitsForSave = id => !occupied(id) && (completed(id).length > 0 || known.has(id));
  const status = () => ([...unsaved].some(waitsForSave) || tally.failed() ? 'error' : 'saved');
  const isCurrent = id => Boolean(thread(id)) && entryOf(id)?.updatedAt === synced.get(id);
  const keeps = id => id === getState().activeId || occupied(id) || unsaved.has(id);
  const listed = (index, id) => index.chats.some(chat => chat.id === id);
  const tombstoned = (index, id) => index.deleted.some(item => item.id === id);
  const setThread = (id, messages) => set({ threads: { ...getState().threads, [id]: messages } });
  const markRepair = id => { unsaved.add(id); repairs.add(id); };

  function locked(job) {
    const locks = globalThis.navigator?.locks;
    return scope && locks ? locks.request('nexus-chats-' + scope, () => job()) : job();
  }

  function inOrder(job) {
    const result = tail.then(() => locked(job));
    tail = result.catch(() => {});
    return result;
  }

  function forget(ids) {
    if (!ids.length) return;
    ids.forEach(id => { unsaved.delete(id); known.delete(id); synced.delete(id); });
    const { chats, threads, activeId } = getState();
    set({
      chats: chats.filter(chat => !ids.includes(chat.id)),
      threads: without(threads, ids),
      ...(ids.includes(activeId) && { activeId: null, message: GONE_MESSAGE }),
    });
    ids.forEach(release);
  }

  function applyIndex(index) {
    const before = getState().chats;
    const kept = before.filter(chat => !listed(index, chat.id) && !tombstoned(index, chat.id) && !removed.has(chat.id));
    kept.filter(chat => known.has(chat.id)).forEach(chat => markRepair(chat.id));
    index.chats.forEach(chat => (removed.has(chat.id) ? revived.add(chat.id) : known.add(chat.id)));
    const chats = newestFirst([...index.chats.filter(chat => !removed.has(chat.id)), ...kept]);
    set({ chats });
    forget(before.filter(chat => !removed.has(chat.id) && !chats.some(item => item.id === chat.id)).map(chat => chat.id));
  }

  async function load(id) {
    const chat = await storage.readChat(id);
    if (!chat) return false;
    if (!knows(id)) return true;
    const remote = cleanMessages(chat.messages);
    const local = thread(id) ?? [];
    if (mergeMessages(remote, splitThread(local).done).length > remote.length) markRepair(id);
    synced.set(id, entryOf(id).updatedAt);
    setThread(id, mergeMessages(remote, local));
    return true;
  }

  async function syncThreads(index) {
    const stale = index.chats.filter(chat => thread(chat.id) && synced.get(chat.id) !== chat.updatedAt);
    for (const { id } of stale) {
      if (!await load(id) && id === getState().activeId) forget([id]);
    }
  }

  async function readAll() {
    if (!storage) return false;
    try {
      const index = await storage.readIndex();
      tally.seen(index.stats);
      applyIndex(index);
      await syncThreads(index);
      set({ loaded: true, stats: tally.total(), sync: status() });
      return true;
    } catch (error) {
      console.warn('Chats could not be loaded.', error);
      set({ loaded: true, sync: 'error' });
      return false;
    }
  }

  async function writeIndex(index, change, gone = []) {
    const at = now();
    const { chats, dropped } = trimChats(change(index.chats).filter(chat => !gone.includes(chat.id)), keeps);
    const record = fitIndex({
      chats,
      deleted: addTombstones(index.deleted, [...gone, ...dropped], at),
      stats: tally.stamp(index.stats, at),
    });
    await storage.writeIndex(record);
    tally.written(record.stats);
    return { record, dropped };
  }

  async function removeStored(ids) {
    const results = await Promise.allSettled(ids.map(id => storage.removeChat(id)));
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        orphans.delete(ids[index]);
        return;
      }
      orphans.add(ids[index]);
      console.warn('A deleted chat could not be removed from storage.', result.reason);
    });
  }

  async function storedIds(id, written) {
    try {
      const [index, chat] = await Promise.all([storage.readIndex(), storage.readChat(id)]);
      tally.seen(index.stats);
      applyIndex(index);
      const stored = new Set(cleanMessages(chat?.messages).map(message => message.id));
      return listed(index, id) && [...written].every(messageId => stored.has(messageId)) ? stored : null;
    } catch (error) {
      console.warn('A saved chat could not be checked.', error);
      return written;
    }
  }

  async function verify(id, messages) {
    const stored = await storedIds(id, new Set(messages.map(message => message.id)));
    if (!stored) return true;
    if (completed(id).every(message => stored.has(message.id))) unsaved.delete(id);
    return false;
  }

  function settleEmpty(id, index) {
    unsaved.delete(id);
    if (known.has(id) && !listed(index, id)) forget([id]);
    return false;
  }

  function keepThread(id, messages) {
    const local = thread(id);
    if (local) setThread(id, mergeMessages(messages, local));
  }

  async function writeTurns(id, title) {
    const index = await storage.readIndex();
    tally.seen(index.stats);
    if (tombstoned(index, id)) {
      applyIndex(index);
      return false;
    }
    const chat = await storage.readChat(id);
    const messages = fitMessages(mergeMessages(cleanMessages(chat?.messages), completed(id)));
    if (!messages.length) return settleEmpty(id, index);
    const entry = { id, title, updatedAt: now() };
    await storage.writeChat({ ...entry, messages });
    keepThread(id, messages);
    const { record, dropped } = await writeIndex(index, chats => [entry, ...chats.filter(item => item.id !== id)]);
    known.add(id);
    synced.set(id, entry.updatedAt);
    applyIndex(record);
    await removeStored(dropped);
    announce();
    return verify(id, messages);
  }

  async function persist(id) {
    if (!storage || !knows(id) || removed.has(id) || !unsaved.has(id)) return false;
    if (!completed(id).length && !known.has(id)) return false;
    set({ sync: 'saving' });
    try {
      return await writeTurns(id, entryOf(id).title);
    } catch (error) {
      console.warn('A chat could not be saved.', error);
      tally.fail();
      return false;
    } finally {
      set({ stats: tally.total(), sync: status() });
    }
  }

  const save = (id, attempt = 1) => inOrder(() => persist(id))
    .then(again => (again && attempt < SAVE_ATTEMPTS ? save(id, attempt + 1) : undefined));

  const flush = () => inOrder(async () => {
    if (!storage || !tally.behind()) return;
    try {
      const index = await storage.readIndex();
      tally.seen(index.stats);
      if (tally.behind()) {
        applyIndex((await writeIndex(index, chats => chats)).record);
        announce();
      }
    } catch (error) {
      console.warn('Safety counts could not be saved.', error);
      tally.fail();
    }
    set({ stats: tally.total(), sync: status() });
  });

  const purge = (id, undo = () => {}) => inOrder(async () => {
    try {
      const index = await storage.readIndex();
      tally.seen(index.stats);
      if (!tombstoned(index, id)) applyIndex((await writeIndex(index, chats => chats, [id])).record);
    } catch (error) {
      console.warn('A chat could not be deleted.', error);
      tally.fail();
      undo();
      return;
    }
    synced.delete(id);
    await removeStored([id]);
    announce();
  });

  const clearOrphans = () => (storage && orphans.size ? inOrder(() => removeStored([...orphans])) : Promise.resolve());

  function followUp() {
    const ids = [...repairs];
    const gone = [...revived];
    repairs.clear();
    revived.clear();
    return Promise.all([...ids.map(id => save(id)), ...gone.map(id => purge(id)), flush(), clearOrphans()]);
  }

  async function refresh() {
    if (await inOrder(readAll)) await followUp();
  }

  const saveAll = () => Promise.all([...[...unsaved].map(id => save(id)), flush(), clearOrphans()]);

  async function connect(nextStorage, nextAnnounce = () => {}) {
    storage = nextStorage;
    scope = nextStorage.scope ?? null;
    announce = nextAnnounce;
    tally.share(device.totals(scope ?? 'default'));
    await refresh();
    await saveAll();
  }

  function open(id) {
    if (!knows(id)) return Promise.resolve();
    set({ activeId: id, message: '' });
    if (!storage || !known.has(id) || isCurrent(id)) return Promise.resolve();
    return inOrder(async () => {
      if (!knows(id) || isCurrent(id)) return;
      try {
        if (!await load(id)) forget([id]);
      } catch (error) {
        console.warn('A chat could not be opened.', error);
        if (getState().activeId === id) set({ activeId: null, message: 'That chat could not be opened. Try again.' });
      }
    });
  }

  function restore(chat, local, wasUnsaved) {
    removed.delete(chat.id);
    if (wasUnsaved) unsaved.add(chat.id);
    const { chats, threads } = getState();
    set({
      chats: newestFirst([chat, ...chats]),
      threads: local ? { ...threads, [chat.id]: local } : threads,
      message: 'The chat could not be deleted. Try again.',
      ...(tally.failed() && { sync: 'error' }),
    });
  }

  function remove(id) {
    const chat = entryOf(id);
    if (!chat) return Promise.resolve();
    const job = release(id);
    const local = thread(id)?.filter(message => message !== job?.asked);
    const wasUnsaved = unsaved.delete(id);
    removed.add(id);
    const { chats, threads, activeId } = getState();
    set({ chats: chats.filter(item => item.id !== id), threads: without(threads, [id]), message: '', ...(activeId === id && { activeId: null }) });
    if (!storage) return Promise.resolve();
    return purge(id, () => restore(chat, local, wasUnsaved));
  }

  function count(kinds) {
    if (!kinds.length) return;
    tally.add(kinds);
    set({ stats: tally.total() });
  }

  return {
    connect, refresh, open, remove, saveAll, flush, count,
    saveTurns: id => {
      unsaved.add(id);
      return save(id);
    },
    track: id => { unsaved.add(id); },
    untrack: id => { unsaved.delete(id); },
    isKnown: id => known.has(id),
  };
}
