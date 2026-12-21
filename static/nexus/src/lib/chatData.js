export const CHATS_KEY = 'com.codegeist.nexus.chats';
export const CHAT_PREFIX = 'com.codegeist.nexus.chat.';
export const MAX_CHATS = 100;
const MAX_BYTES = 30000;
const MAX_TITLE = 60;
const keyPattern = /^[A-Z][A-Z0-9_]*-\d+$/;
const idPattern = /^[a-z0-9-]{1,64}$/i;

export const FLAGS = ['prompt-injection', 'suspicious-data', 'off-topic'];
export const STAT_KINDS = [...FLAGS, 'waited'];

export const cleanFlags = list => (Array.isArray(list) ? FLAGS.filter(flag => list.includes(flag)) : []);

export const newestFirst = chats => [...chats].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

export function titleFrom(question) {
  const line = question.replace(/\s+/g, ' ').trim();
  return line.length <= MAX_TITLE ? line : line.slice(0, MAX_TITLE - 1).replace(/\s+\S*$/, '') + '…';
}

const texts = (list, max) => (Array.isArray(list) ? list : []).filter(item => typeof item === 'string' && item.trim()).slice(0, max);

function cleanAction(action) {
  const label = typeof action?.label === 'string' ? action.label.slice(0, 60) : '';
  if (!label) return [];
  if (action.type === 'open' && keyPattern.test(action.key)) return [{ type: 'open', key: action.key, label }];
  const criteria = texts(action.criteria, 10);
  if (action.type === 'suggest_criteria' && keyPattern.test(action.key) && criteria.length) {
    return [{ type: 'suggest_criteria', key: action.key, criteria, label }];
  }
  if (action.type === 'create_requirement' && typeof action.summary === 'string') {
    return [{ type: 'create_requirement', summary: action.summary.slice(0, 240), criteria, label }];
  }
  return [];
}

export function cleanMessages(messages) {
  return (Array.isArray(messages) ? messages : []).flatMap(message => {
    if (!['user', 'assistant'].includes(message?.role) || typeof message.text !== 'string') return [];
    const actions = (Array.isArray(message.actions) ? message.actions : []).slice(0, 4).flatMap(cleanAction);
    const flags = message.role === 'assistant' ? cleanFlags(message.flags) : [];
    return [{ role: message.role, text: message.text.slice(0, 4000), ...(actions.length && { actions }), ...(flags.length && { flags }) }];
  });
}

const validDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));

export function cleanIndex(value) {
  const seen = new Set();
  return newestFirst((Array.isArray(value?.chats) ? value.chats : []).flatMap(chat => {
    if (typeof chat?.id !== 'string' || !idPattern.test(chat.id) || seen.has(chat.id) || !validDate(chat.updatedAt)) return [];
    seen.add(chat.id);
    return [{ id: chat.id, title: titleFrom(String(chat.title ?? '')) || 'Untitled chat', updatedAt: chat.updatedAt }];
  }));
}

const tallyValue = value => (Number.isSafeInteger(value) && value >= 0 ? value : 0);

export const cleanStats = value => Object.fromEntries(STAT_KINDS.map(kind => [kind, tallyValue(value?.[kind])]));

export const emptyStats = () => cleanStats(null);

export const parseIndex = value => ({ chats: cleanIndex(value), stats: cleanStats(value?.stats) });

export const indexRecord = ({ chats, stats }) => ({ version: 1, chats, stats: cleanStats(stats) });

const bytes = value => new TextEncoder().encode(JSON.stringify(value)).length;

export function fitMessages(messages) {
  let kept = messages;
  while (kept.length > 2 && bytes(kept) > MAX_BYTES) kept = kept.slice(2);
  return kept;
}
