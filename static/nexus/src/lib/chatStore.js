import { cleanFlags, cleanMessages, emptyStats, fitMessages, MAX_CHATS, newestFirst, titleFrom } from './chatData.js';
import { createTally } from './chatStats.js';

export const MAX_ANSWERING = 2;

const emptyState = {
  chats: [],
  threads: {},
  activeId: null,
  busy: [],
  waiting: [],
  stats: emptyStats(),
  loaded: false,
  sync: 'loading',
  message: '',
};

export function createChatStore({ ask, now = () => new Date().toISOString(), newId = () => crypto.randomUUID() }) {
  let state = emptyState;
  let storage = null;
  let announce = () => {};
  let tail = Promise.resolve();
  let queue = [];
  const listeners = new Set();
  const unsaved = new Set();
  const synced = new Map();
  const tally = createTally();

  const set = patch => {
    state = { ...state, ...patch };
    listeners.forEach(listener => listener());
  };

  const inOrder = job => {
    const result = tail.then(job);
    tail = result.catch(() => {});
    return result;
  };

  const setThread = (id, messages) => set({ threads: { ...state.threads, [id]: messages } });
  const knows = id => state.chats.some(chat => chat.id === id);
  const occupied = id => state.busy.includes(id) || state.waiting.includes(id);
  const syncStatus = () => (unsaved.size || tally.failed() ? 'error' : 'saved');
  const isCurrent = id => Boolean(state.threads[id]) &&
    state.chats.find(chat => chat.id === id)?.updatedAt === synced.get(id)?.updatedAt;

  function count(kinds) {
    if (!kinds.length) return;
    tally.add(kinds);
    set({ stats: tally.total() });
  }

  function dequeue(id) {
    const job = queue.find(item => item.id === id);
    if (!job) return null;
    queue = queue.filter(item => item !== job);
    set({ waiting: state.waiting.filter(item => item !== id) });
    job.settle();
    return job;
  }

  function applyIndex(remote) {
    const local = state.chats.filter(chat => unsaved.has(chat.id) && !remote.some(entry => entry.id === chat.id));
    const chats = newestFirst([...remote, ...local]);
    const kept = new Set(chats.map(chat => chat.id));
    set({ chats, threads: Object.fromEntries(Object.entries(state.threads).filter(([id]) => kept.has(id))) });
    queue.filter(job => !kept.has(job.id)).forEach(job => dequeue(job.id));
  }

  async function load(id) {
    const chat = await storage.readChat(id);
    if (!chat) return false;
    if (occupied(id) || unsaved.has(id)) return true;
    const messages = cleanMessages(chat.messages);
    synced.set(id, { updatedAt: chat.updatedAt, count: messages.length });
    setThread(id, messages);
    return true;
  }

  function leaveMissing(id) {
    set({
      chats: state.chats.filter(chat => chat.id !== id),
      ...(state.activeId === id && { activeId: null, message: 'That chat was deleted on another device.' }),
    });
  }

  async function rewriteIndex(change) {
    const { chats: previous, stats } = await storage.readIndex();
    const batch = tally.prepare(stats);
    const chats = change(previous);
    await storage.writeIndex({ chats, stats: batch.total });
    tally.commit(batch);
    set({ stats: tally.total() });
    const kept = new Set(chats.map(chat => chat.id));
    return { chats, dropped: previous.filter(chat => !kept.has(chat.id)) };
  }

  async function syncActive(remote) {
    const id = state.activeId;
    if (!id) return;
    if (!knows(id)) {
      leaveMissing(id);
      return;
    }
    if (unsaved.has(id) || occupied(id)) return;
    const entry = remote.find(chat => chat.id === id);
    if (entry.updatedAt !== synced.get(id)?.updatedAt && !await load(id)) leaveMissing(id);
  }

  const refresh = () => inOrder(async () => {
    if (!storage) return;
    try {
      const { chats: remote, stats } = await storage.readIndex();
      tally.seen(stats);
      applyIndex(remote);
      set({ stats: tally.total() });
      await syncActive(remote);
      set({ loaded: true, sync: syncStatus() });
    } catch (error) {
      console.warn('Chats could not be loaded.', error);
      set({ loaded: true, sync: 'error' });
    }
  });

  async function mergedMessages(id) {
    const mine = state.threads[id].filter(message => !message.error);
    const base = synced.get(id);
    const remote = await storage.readChat(id);
    if (!remote || remote.updatedAt === base?.updatedAt) return mine;
    return [...cleanMessages(remote.messages), ...mine.slice(base?.count ?? 0)];
  }

  const save = id => inOrder(async () => {
    if (!storage || !knows(id) || !state.threads[id]?.some(message => !message.error)) return;
    set({ sync: 'saving' });
    try {
      const { title } = state.chats.find(chat => chat.id === id);
      const messages = fitMessages(await mergedMessages(id));
      const entry = { id, title, updatedAt: now() };
      await storage.writeChat({ ...entry, messages });
      const { chats, dropped } = await rewriteIndex(list =>
        newestFirst([entry, ...list.filter(chat => chat.id !== id)]).slice(0, MAX_CHATS));
      await Promise.all(dropped.map(chat => storage.removeChat(chat.id)));
      unsaved.delete(id);
      synced.set(id, { updatedAt: entry.updatedAt, count: messages.length });
      if (!occupied(id)) setThread(id, messages);
      applyIndex(chats);
      set({ sync: syncStatus() });
      announce();
    } catch (error) {
      console.warn('A chat could not be saved.', error);
      unsaved.add(id);
      tally.fail();
      set({ sync: 'error' });
    }
  });

  const flush = () => inOrder(async () => {
    if (!storage || !tally.hasPending()) return;
    try {
      await rewriteIndex(chats => chats);
      set({ sync: syncStatus() });
      announce();
    } catch (error) {
      console.warn('Safety counts could not be saved.', error);
      tally.fail();
      set({ sync: 'error' });
    }
  });

  const saveAll = () => Promise.all([...[...unsaved].map(save), flush()]);

  async function connect(nextStorage, nextAnnounce = () => {}) {
    storage = nextStorage;
    announce = nextAnnounce;
    await refresh();
    await saveAll();
  }

  function open(id) {
    set({ activeId: id, message: '' });
    if (unsaved.has(id) || !storage || isCurrent(id)) return Promise.resolve();
    return inOrder(async () => {
      if (isCurrent(id)) return;
      try {
        if (!await load(id)) leaveMissing(id);
      } catch (error) {
        console.warn('A chat could not be opened.', error);
        if (state.activeId === id) set({ activeId: null, message: 'That chat could not be opened. Try again.' });
      }
    });
  }

  const start = () => set({ activeId: null, message: '' });

  function startNext() {
    while (queue.length && state.busy.length < MAX_ANSWERING) {
      const [job, ...rest] = queue;
      queue = rest;
      set({ waiting: state.waiting.filter(item => item !== job.id) });
      if (knows(job.id)) answer(job).then(job.settle);
      else job.settle();
    }
  }

  async function reply({ question, history, rows }) {
    try {
      const answer = await ask(question, history, rows);
      const flags = cleanFlags(answer.flags);
      return { role: 'assistant', text: answer.reply, actions: answer.actions, ...(flags.length && { flags }) };
    } catch (error) {
      return { role: 'assistant', error: true, question, text: error.message };
    }
  }

  async function answer(job) {
    const { id } = job;
    set({ busy: [...state.busy, id] });
    const message = await reply(job);
    if (knows(id)) setThread(id, [...state.threads[id], message]);
    set({ busy: state.busy.filter(item => item !== id) });
    startNext();
    if (message.error) return;
    count(message.flags ?? []);
    if (knows(id)) {
      unsaved.add(id);
      await save(id);
    }
    await flush();
  }

  function wait(job) {
    set({ waiting: [...state.waiting, job.id] });
    count(['waited']);
    flush();
    return new Promise(resolve => {
      queue = [...queue, { ...job, settle: resolve }];
    });
  }

  async function send(question, rows, { fresh = false } = {}) {
    const current = fresh ? null : state.activeId;
    if (current && occupied(current)) return;
    const id = current ?? newId();
    if (!current) {
      unsaved.add(id);
      set({ chats: [{ id, title: titleFrom(question), updatedAt: now() }, ...state.chats] });
    }
    const thread = state.threads[id] ?? [];
    const before = thread.at(-1)?.error ? thread.slice(0, -2) : thread;
    const asked = { role: 'user', text: question };
    set({ activeId: id, message: '', threads: { ...state.threads, [id]: [...before, asked] } });
    const job = { id, question, rows, asked, history: before.map(({ role, text }) => ({ role, text })) };
    await (state.busy.length < MAX_ANSWERING ? answer(job) : wait(job));
  }

  function cancel(id) {
    const job = dequeue(id);
    if (!job) return;
    const thread = (state.threads[id] ?? []).filter(message => message !== job.asked);
    if (thread.length || synced.has(id)) {
      setThread(id, thread);
      return;
    }
    unsaved.delete(id);
    const { [id]: dropped, ...threads } = state.threads;
    set({ chats: state.chats.filter(chat => chat.id !== id), threads, ...(state.activeId === id && { activeId: null }) });
  }

  function remove(id) {
    const removed = state.chats.find(chat => chat.id === id);
    if (!removed) return Promise.resolve();
    const job = dequeue(id);
    const thread = state.threads[id]?.filter(message => message !== job?.asked);
    const wasUnsaved = unsaved.delete(id);
    const { [id]: dropped, ...threads } = state.threads;
    set({ chats: state.chats.filter(chat => chat.id !== id), threads, message: '', ...(state.activeId === id && { activeId: null }) });
    if (!storage) return Promise.resolve();
    return inOrder(async () => {
      try {
        await rewriteIndex(chats => chats.filter(chat => chat.id !== id));
        await storage.removeChat(id);
        synced.delete(id);
        announce();
      } catch (error) {
        console.warn('A chat could not be deleted.', error);
        tally.fail();
        if (wasUnsaved) unsaved.add(id);
        set({
          chats: newestFirst([removed, ...state.chats]),
          threads: thread ? { ...state.threads, [id]: thread } : state.threads,
          message: 'The chat could not be deleted. Try again.',
          sync: syncStatus(),
        });
      }
    });
  }

  return {
    getState: () => state,
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    connect, refresh, open, start, send, cancel, remove, saveAll,
  };
}
