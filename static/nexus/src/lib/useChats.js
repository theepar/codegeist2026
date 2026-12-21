import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { askAssistant } from './ai.js';
import { createChatStore } from './chatStore.js';
import { chatStorage } from './chatStorage.js';

const POLL_MS = 20000;

function openChannel(accountId) {
  try {
    return new BroadcastChannel('nexus-chats-' + accountId);
  } catch {
    return null;
  }
}

export function useChats(accountId, watching) {
  const [store] = useState(() => createChatStore({ ask: askAssistant }));
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [started, setStarted] = useState(watching);
  const connectedAt = useRef(0);

  useEffect(() => {
    if (watching) setStarted(true);
  }, [watching]);

  useEffect(() => {
    if (!accountId || !started) return undefined;
    connectedAt.current = Date.now();
    const channel = openChannel(accountId);
    if (channel) channel.onmessage = () => store.refresh();
    store.connect(chatStorage(accountId), () => channel?.postMessage('changed'));
    return () => channel?.close();
  }, [store, accountId, started]);

  useEffect(() => {
    if (!accountId || !watching || !started) return undefined;
    const refresh = () => {
      if (document.visibilityState !== 'visible' || Date.now() - connectedAt.current < 1000) return;
      connectedAt.current = Date.now();
      store.refresh();
    };
    const timer = setInterval(refresh, POLL_MS);
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [store, accountId, watching, started]);

  return [state, store];
}
