import { cleanFlags, emptyStats, titleFrom } from './chatData.js';
import { browserDevice, fixedDevice } from './chatDevice.js';
import { createChatSync } from './chatSync.js';
import { splitThread, threadOf, without } from './chatThread.js';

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

export function createChatStore({ ask, onCommand = () => {}, now = () => new Date().toISOString(), newId = () => crypto.randomUUID(), deviceId }) {
  let state = emptyState;
  let queue = [];
  const listeners = new Set();

  const set = patch => {
    state = { ...state, ...patch };
    listeners.forEach(listener => listener());
  };

  const sync = createChatSync({
    getState: () => state,
    set,
    now,
    device: deviceId ? fixedDevice(deviceId) : browserDevice(),
    release: id => dequeue(id),
  });

  const knows = id => state.chats.some(chat => chat.id === id);
  const occupied = id => state.busy.includes(id) || state.waiting.includes(id);
  const setThread = (id, messages) => set({ threads: { ...state.threads, [id]: messages } });

  function dequeue(id) {
    const job = queue.find(item => item.id === id);
    if (!job) return null;
    queue = queue.filter(item => item !== job);
    set({ waiting: state.waiting.filter(item => item !== id) });
    job.settle();
    return job;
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

  async function reply({ question, history, project }) {
    try {
      const result = await ask(question, history, project);
      const flags = cleanFlags(result.flags);
      return { id: newId(), role: 'assistant', text: result.reply, at: now(), actions: result.actions, ...(flags.length && { flags }) };
    } catch (error) {
      return { id: newId(), role: 'assistant', error: true, question, text: error.message };
    }
  }

  async function answer(job) {
    const { id } = job;
    set({ busy: [...state.busy, id] });
    const message = await reply(job);
    const thread = threadOf(state, id);
    if (knows(id) && thread) setThread(id, [...thread, message]);
    set({ busy: state.busy.filter(item => item !== id) });
    startNext();
    if (message.error) return;
    sync.count(message.flags ?? []);
    const [command] = message.actions ?? [];
    if (command?.auto && state.activeId === id) onCommand(command);
    if (knows(id)) await sync.saveTurns(id);
    await sync.flush();
  }

  function wait(job) {
    set({ waiting: [...state.waiting, job.id] });
    sync.count(['waited']);
    sync.flush();
    return new Promise(resolve => {
      queue = [...queue, { ...job, settle: resolve }];
    });
  }

  async function send(question, project, { fresh = false } = {}) {
    const current = fresh ? null : state.activeId;
    if (current && occupied(current)) return;
    const id = current ?? newId();
    if (!current) {
      sync.track(id);
      set({ chats: [{ id, title: titleFrom(question), updatedAt: now() }, ...state.chats] });
    }
    const thread = threadOf(state, id) ?? [];
    const before = thread.at(-1)?.error ? splitThread(thread).done : thread;
    const asked = { id: newId(), role: 'user', text: question, at: now() };
    set({ activeId: id, message: '', threads: { ...state.threads, [id]: [...before, asked] } });
    const job = { id, question, project, asked, history: before.map(({ role, text }) => ({ role, text })) };
    await (state.busy.length < MAX_ANSWERING ? answer(job) : wait(job));
  }

  function cancel(id) {
    const job = dequeue(id);
    if (!job) return;
    const thread = (threadOf(state, id) ?? []).filter(message => message !== job.asked);
    if (thread.length || sync.isKnown(id)) {
      setThread(id, thread);
      return;
    }
    sync.untrack(id);
    set({ chats: state.chats.filter(chat => chat.id !== id), threads: without(state.threads, [id]), ...(state.activeId === id && { activeId: null }) });
  }

  return {
    getState: () => state,
    subscribe: listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    connect: sync.connect,
    refresh: sync.refresh,
    open: sync.open,
    remove: sync.remove,
    saveAll: sync.saveAll,
    start, send, cancel,
  };
}
