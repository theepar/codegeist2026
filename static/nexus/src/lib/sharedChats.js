import { callBackend } from './backend.js';

const call = (name, payload) => callBackend(name, payload, 'Shared chats are not available right now. Try again in a moment.');

export const ACCESS_LOST = 'This chat is no longer shared with you.';

export function turnsFrom(messages) {
  return messages.flatMap((message, index) => {
    const answer = messages[index + 1];
    if (message.role !== 'user' || answer?.role !== 'assistant' || answer.error) return [];
    return [{ question: message.text, reply: answer.text, flags: answer.flags ?? [], askedAt: message.at, answeredAt: answer.at }];
  });
}

const inOrder = (a, b) => (a.askedAt ?? '').localeCompare(b.askedAt ?? '') || a.id.localeCompare(b.id);

export const addTurn = (turns = [], turn) => [...turns.filter(item => item.id !== turn.id), turn].sort(inOrder);

export function mergeTurns(stored, local = []) {
  const answered = new Map(local.filter(turn => !turn.pending).map(turn => [turn.id, turn]));
  const current = stored.map(turn => (turn.pending ? answered.get(turn.id) ?? turn : turn));
  const known = new Set(current.map(turn => turn.id));
  return [...current, ...[...answered.values()].filter(turn => !known.has(turn.id))].sort(inOrder);
}

export function audienceLabel(audience, roles) {
  if (audience === 'all') return 'Everyone';
  return roles.filter(role => audience.includes(role.id)).map(role => role.name).join(', ') || 'No one else';
}

export const listShared = async () => (await call('listSharedChats')).chats;
export const readShared = id => call('readSharedChat', { id });
export const shareChat = (title, messages, audience) => call('shareChat', { title, audience, turns: turnsFrom(messages) });
export const askShared = async (id, question, project) => (await call('askSharedChat', { id, question, project })).turn;
export const setAudience = async (id, audience) => (await call('setChatAudience', { id, audience })).chat;
export const stopSharing = id => call('stopSharing', { id });
