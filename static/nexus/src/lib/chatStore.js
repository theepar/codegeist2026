import { cleanFlags, emptyStats, titleFrom } from './chatData.js';
import { browserDevice, fixedDevice } from './chatDevice.js';
import { createChatSync } from './chatSync.js';
import { splitThread, threadOf } from './chatThread.js';

const emptyState = {
  chats: [],
  threads: {},
  activeId: null,
  busy: [],
  stats: emptyStats(),
  loaded: false,
  sync: 'loading',
  message: '',
};

export function createChatStore({ ask, onCommand = () => {}, now = () => new Date().toISOString(), newId = () => crypto.randomUUID(), deviceId }) {
  let state = emptyState;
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
  });

  const knows = id => state.chats.some(chat => chat.id === id);
  const setThread = (id, messages) => set({ threads: { ...state.threads, [id]: messages } });

  const start = () => set({ activeId: null, message: '' });

  async function reply({ question, history, project, openKey }) {
    try {
      const result = await ask(question, history, project, openKey);
      const flags = cleanFlags(result.flags);
      return { id: newId(), role: 'assistant', text: result.reply, at: now(), actions: result.actions, ...(flags.length && { flags }) };
    } catch (error) {
      return { id: newId(), role: 'assistant', error: true, question, text: error.message };
    }
  }

  async function answer({ replied, ...job }) {
    const { id } = job;
    set({ busy: [...state.busy, id] });
    const message = await reply(job);
    const thread = threadOf(state, id);
    if (knows(id) && thread) setThread(id, [...thread, message]);
    set({ busy: state.busy.filter(item => item !== id) });
    replied?.(message);
    if (message.error) return;
    sync.count(message.flags ?? []);
    const [command] = message.actions ?? [];
    if (command?.auto && state.activeId === id) onCommand(command, Boolean(replied));
    if (knows(id)) await sync.saveTurns(id);
    await sync.flush();
  }

  async function send(question, project, { fresh = false, replied, openKey } = {}) {
    const answering = state.busy.includes(state.activeId);
    if (answering && !fresh && !replied) return;
    const current = fresh || answering ? null : state.activeId;
    const id = current ?? newId();
    if (!current) {
      sync.track(id);
      set({ chats: [{ id, title: titleFrom(question), updatedAt: now() }, ...state.chats] });
    }
    const thread = threadOf(state, id) ?? [];
    const before = thread.at(-1)?.error ? splitThread(thread).done : thread;
    const asked = { id: newId(), role: 'user', text: question, at: now() };
    set({ activeId: id, message: '', threads: { ...state.threads, [id]: [...before, asked] } });
    await answer({ id, question, project, openKey, replied, history: before.map(({ role, text }) => ({ role, text })) });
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
    start, send,
  };
}
