import { useEffect, useRef, useState } from 'react';
import { userNames } from './jira.js';
import { ACCESS_LOST, addTurn, askShared, listShared, mergeTurns, readShared, setAudience, shareChat, stopSharing } from './sharedChats.js';

const LIST_MS = 20000;
const CHAT_MS = 10000;
const ANSWERING_MS = 4000;

function useWhileVisible(run, delay, scope) {
  const latest = useRef(run);
  latest.current = run;

  useEffect(() => {
    if (!scope) return undefined;
    let active = true;
    const update = () => {
      if (document.visibilityState === 'visible') latest.current(() => active);
    };
    const timer = setInterval(update, delay);
    update();
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [delay, scope]);
}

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
  const [questions, setQuestions] = useState([]);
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
    } catch (error) {
      console.warn('Could not refresh the shared chats.', error);
    }
  };

  const answering = Boolean(turns[openId]?.some(turn => turn.pending));
  useWhileVisible(refresh, LIST_MS, accountId && accountId + ':' + role);
  useWhileVisible(() => load(openId), answering ? ANSWERING_MS : CHAT_MS, openId);

  const open = id => {
    setNotice('');
    setOpenId(id);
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
    const chatId = openId;
    const item = { key: crypto.randomUUID(), chatId, question, askedAt: new Date().toISOString() };
    setQuestions(list => [...list.filter(old => old.chatId !== chatId || !old.error), item]);
    try {
      const turn = await askShared(chatId, question, project);
      setTurns(old => ({ ...old, [chatId]: addTurn(old[chatId], turn) }));
      setQuestions(list => list.filter(old => old.key !== item.key));
    } catch (error) {
      setQuestions(list => list.map(old => (old.key === item.key ? { ...old, error: error.message } : old)));
    }
  };

  const people = [...new Set([...chats.map(chat => chat.owner), ...(turns[openId] ?? []).map(turn => turn.author)])];
  const names = useNames(people);

  return {
    chats, openId, notice, names,
    chat: chats.find(chat => chat.id === openId),
    turns: turns[openId],
    questions: questions.filter(item => item.chatId === openId),
    open, close, share, changeAudience, stop, ask,
  };
}
