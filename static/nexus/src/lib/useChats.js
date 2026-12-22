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

export function useChats(accountId, watching, onCommand) {
  const respond = useRef(onCommand);
  respond.current = onCommand;
  const [store] = useState(() => createChatStore({ ask: askAssistant, onCommand: (command, aloud) => respond.current(command, aloud) }));
  const state = useSyncExternalStore(store.subscribe, store.getState);

  useEffect(() => {
    if (!accountId) return undefined;
    const channel = openChannel(accountId);
    if (channel) channel.onmessage = () => store.refresh();
    store.connect(chatStorage(accountId), () => channel?.postMessage('changed'));
    return () => channel?.close();
  }, [store, accountId]);

  useEffect(() => {
    if (!accountId || !watching) return undefined;
    const refresh = () => {
      if (document.visibilityState === 'visible') store.refresh();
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
  }, [store, accountId, watching]);

  return [state, store];
}
