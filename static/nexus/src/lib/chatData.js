export const CHATS_KEY = 'com.codegeist.nexus.chats';
export const CHAT_PREFIX = 'com.codegeist.nexus.chat.';
export const STORAGE_VERSION = 2;
export const MAX_CHATS = 100;
export const MAX_DELETED = 200;
export const MAX_DEVICES = 20;
export const MAX_COUNT = 1000000;
const MAX_BYTES = 30000;
const MAX_TITLE = 60;
const MAX_CRITERION = 240;
const keyPattern = /^[A-Z][A-Z0-9_]*-\d+$/;
const idPattern = /^(?=.{3,64}$)[a-z0-9]+(?:-[a-z0-9]+)+$/i;

export const FLAGS = ['prompt-injection', 'suspicious-data', 'off-topic'];
export const STAT_KINDS = [...FLAGS, 'waited'];

export const validId = value => typeof value === 'string' && idPattern.test(value);

const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value);

const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

const byNewest = key => (a, b) => Date.parse(b[key]) - Date.parse(a[key]);

export const cleanFlags = list => (Array.isArray(list) ? FLAGS.filter(flag => list.includes(flag)) : []);

export const newestFirst = chats => [...chats].sort(byNewest('updatedAt'));

export function titleFrom(question) {
  const line = question.replace(/\s+/g, ' ').trim();
  return line.length <= MAX_TITLE ? line : line.slice(0, MAX_TITLE - 1).replace(/\s+\S*$/, '') + '…';
}

const texts = (list, max) => (Array.isArray(list) ? list : [])
  .filter(item => typeof item === 'string' && item.trim())
  .slice(0, max)
  .map(item => item.slice(0, MAX_CRITERION));

const validKey = key => typeof key === 'string' && keyPattern.test(key);

function cleanAction(action) {
  const label = typeof action?.label === 'string' ? action.label.slice(0, 60) : '';
  if (!label) return [];
  if (action.type === 'open' && validKey(action.key)) return [{ type: 'open', key: action.key, label }];
  const criteria = texts(action.criteria, 10);
  if (action.type === 'suggest_criteria' && validKey(action.key) && criteria.length) {
    return [{ type: 'suggest_criteria', key: action.key, criteria, label }];
  }
  if (action.type === 'create_requirement' && typeof action.summary === 'string') {
    return [{ type: 'create_requirement', summary: action.summary.slice(0, 240), criteria, label }];
  }
  return [];
}

function cleanMessage(message, id) {
  const actions = (Array.isArray(message.actions) ? message.actions : []).slice(0, 4).flatMap(cleanAction);
  const flags = message.role === 'assistant' ? cleanFlags(message.flags) : [];
  return {
    id, role: message.role, text: message.text.slice(0, 4000),
    ...(validDate(message.at) && { at: message.at }),
    ...(actions.length && { actions }),
    ...(flags.length && { flags }),
  };
}

export function cleanMessages(messages) {
  const seen = new Set();
  return (Array.isArray(messages) ? messages : []).flatMap((message, index) => {
    if (!['user', 'assistant'].includes(message?.role) || typeof message.text !== 'string') return [];
    const id = validId(message.id) ? message.id : 'legacy-' + index;
    if (seen.has(id)) return [];
    seen.add(id);
    return [cleanMessage(message, id)];
  });
}

export function cleanIndex(value) {
  const seen = new Set();
  return newestFirst((Array.isArray(value?.chats) ? value.chats : []).flatMap(chat => {
    if (!validId(chat?.id) || seen.has(chat.id) || !validDate(chat.updatedAt)) return [];
    seen.add(chat.id);
    return [{ id: chat.id, title: titleFrom(String(chat.title ?? '')) || 'Untitled chat', updatedAt: chat.updatedAt }];
  }));
}

export function cleanDeleted(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : []).flatMap(item => {
    if (!validId(item?.id) || seen.has(item.id) || !validDate(item.at)) return [];
    seen.add(item.id);
    return [{ id: item.id, at: item.at }];
  }).sort(byNewest('at')).slice(0, MAX_DELETED);
}

const countValue = value => (Number.isSafeInteger(value) && value >= 0 ? Math.min(value, MAX_COUNT) : 0);

export const cleanStats = value => Object.fromEntries(STAT_KINDS.map(kind => [kind, countValue(isRecord(value) ? value[kind] : undefined)]));

export const emptyStats = () => cleanStats(null);

export const addCounts = (a, b) => Object.fromEntries(STAT_KINDS.map(kind => [kind, Math.min(MAX_COUNT, a[kind] + b[kind])]));

export function foldDevices({ base, devices }) {
  const ranked = Object.entries(devices).sort(([, a], [, b]) => Date.parse(b.at) - Date.parse(a.at));
  return {
    base: ranked.slice(MAX_DEVICES).reduce((sum, [, entry]) => addCounts(sum, entry.counts), base),
    devices: Object.fromEntries(ranked.slice(0, MAX_DEVICES)),
  };
}

const cleanDevices = value => Object.fromEntries(Object.entries(isRecord(value) ? value : {}).flatMap(([id, entry]) => (
  validId(id) && isRecord(entry) && validDate(entry.at) ? [[id, { counts: cleanStats(entry.counts), at: entry.at }]] : []
)));

export function cleanTotals(value) {
  if (!isRecord(value) || !(Object.hasOwn(value, 'base') || Object.hasOwn(value, 'devices'))) {
    return { base: cleanStats(value), devices: {} };
  }
  return foldDevices({ base: cleanStats(value.base), devices: cleanDevices(value.devices) });
}

export const totalStats = ({ base, devices }) => Object.values(devices).reduce((sum, entry) => addCounts(sum, entry.counts), base);

export function parseIndex(value) {
  const deleted = cleanDeleted(value?.deleted);
  const gone = new Set(deleted.map(item => item.id));
  return { chats: cleanIndex(value).filter(chat => !gone.has(chat.id)), deleted, stats: cleanTotals(value?.stats) };
}

export const indexRecord = ({ chats, deleted, stats }) => ({ version: STORAGE_VERSION, chats, deleted, stats });

export const chatRecord = chat => ({ version: STORAGE_VERSION, ...chat });

export function trimChats(list, keep) {
  const sorted = newestFirst(list);
  const room = Math.max(0, MAX_CHATS - sorted.filter(chat => keep(chat.id)).length);
  const dropped = sorted.filter(chat => !keep(chat.id)).slice(room).map(chat => chat.id);
  return { chats: sorted.filter(chat => !dropped.includes(chat.id)), dropped };
}

export const addTombstones = (deleted, ids, at) => (ids.length
  ? [...ids.map(id => ({ id, at })), ...deleted.filter(item => !ids.includes(item.id))].slice(0, MAX_DELETED)
  : deleted);

const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;

export function fitMessages(messages) {
  let kept = messages;
  while (kept.length > 2 && bytes(kept) > MAX_BYTES) kept = kept.slice(2);
  return kept;
}

export function fitIndex(index) {
  let { deleted } = index;
  while (deleted.length && bytes(indexRecord({ ...index, deleted })) > MAX_BYTES) deleted = deleted.slice(0, -10);
  return { ...index, deleted };
}
