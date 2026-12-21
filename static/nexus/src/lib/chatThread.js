export const threadOf = (state, id) => (Object.hasOwn(state.threads, id) ? state.threads[id] : undefined);

export const without = (threads, ids) => Object.fromEntries(Object.entries(threads).filter(([id]) => !ids.includes(id)));

function tailSize(thread) {
  const last = thread.at(-1);
  if (last?.error) return thread.at(-2)?.role === 'user' ? 2 : 1;
  return last?.role === 'user' ? 1 : 0;
}

export function splitThread(thread) {
  const end = thread.length - tailSize(thread);
  return { done: thread.slice(0, end), tail: thread.slice(end) };
}

export function mergeMessages(remote, local) {
  const stored = new Set(remote.map(message => message.id));
  return [...remote, ...local.slice(local.findLastIndex(message => stored.has(message.id)) + 1)];
}
