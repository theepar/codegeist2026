import { useEffect, useRef, useState } from 'react';
import { userNames } from './jira.js';
import { ACCESS_LOST, askShared, listShared, mergeTurns, readShared, setAudience, shareChat, stopSharing } from './sharedChats.js';

const POLL_MS = 20000;

function useNames(accountIds) {
  const [names, setNames] = useState(new Map());
  const requested = useRef(new Set());

  useEffect(() => {
    const missing = accountIds.filter(id => !requested.current.has(id));
    if (!missing.length) return;
    missing.forEach(id => requested.current.add(id));
    userNames(missing).then(found => setNames(old => new Map([...old, ...found]))).catch(error => {
      missing.forEach(id => requested.current.delete(id));
      console.warn('Jira did not return the names in shared chats.', error);
    });
  }, [accountIds.join()]);
  return names;
}

export function useSharedChats(accountId, role) {
  const [chats, setChats] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [turns, setTurns] = useState({});
  const [asking, setAsking] = useState(null);
  const [failure, setFailure] = useState(null);
  const [notice, setNotice] = useState('');
  const current = useRef(null);
  current.current = openId;

  const store = (id, list) => setTurns(old => ({ ...old, [id]: mergeTurns(list, old[id]) }));

  const close = (message = '') => {
    setOpenId(null);
    setNotice(message);
  };

  const load = async id => {
    try {
      const result = await readShared(id);
      store(id, result.turns);
      setChats(list => (list.some(chat => chat.id === id)
        ? list.map(chat => (chat.id === id ? result.chat : chat))
        : [result.chat, ...list]));
    } catch (error) {
      if (error.message !== ACCESS_LOST) {
        console.warn('Could not load the shared chat.', error);
        return;
      }
      setChats(list => list.filter(chat => chat.id !== id));
      if (current.current === id) close(error.message);
    }
  };

  const refresh = async isActive => {
    try {
      const list = await listShared();
      if (!isActive()) return;
      const id = current.current;
      setChats(old => [...old.filter(chat => chat.id === id && !list.some(item => item.id === id)), ...list]);
      if (id) await load(id);
    } catch (error) {
      console.warn('Could not refresh the shared chats.', error);
    }
  };

  useEffect(() => {
    if (!accountId) return undefined;
    let active = true;
    const update = () => {
      if (document.visibilityState === 'visible') refresh(() => active);
    };
    const timer = setInterval(update, POLL_MS);
    update();
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [accountId, role]);

  const open = id => {
    setNotice('');
    setOpenId(id);
    load(id);
  };

  const share = async (title, messages, audience) => {
    const { chat, turns: copied } = await shareChat(title, messages, audience);
    store(chat.id, copied);
    setChats(list => [chat, ...list]);
    setNotice('');
    setOpenId(chat.id);
  };

  const changeAudience = async audience => {
    const updated = await setAudience(openId, audience);
    setChats(list => list.map(chat => (chat.id === updated.id ? updated : chat)));
  };

  const stop = async () => {
    const { id } = await stopSharing(openId);
    setChats(list => list.filter(chat => chat.id !== id));
    close();
  };

  const ask = async (question, project) => {
    const id = openId;
    const askedAt = new Date().toISOString();
    setFailure(null);
    setAsking({ id, question, askedAt });
    try {
      store(id, [await askShared(id, question, project)]);
    } catch (error) {
      setFailure({ id, question, askedAt, text: error.message });
    }
    setAsking(null);
  };

  const people = [...new Set([...chats.map(chat => chat.owner), ...(turns[openId] ?? []).map(turn => turn.author)])];
  const names = useNames(people);

  return {
    chats, openId, notice, names, asking,
    chat: chats.find(chat => chat.id === openId),
    turns: turns[openId],
    failure: failure?.id === openId ? failure : null,
    open, close, share, changeAudience, stop, ask,
  };
}
