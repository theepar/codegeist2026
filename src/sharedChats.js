import { kvs } from '@forge/kvs';
import { browsableProjects, openableIssues, projectOf } from './jiraUser.js';
import { clip, textOf, tidyBlock } from './llm.js';
import { askRelease, keysIn, projectsIn, readRelease } from './release.js';
import { getRoles, listMembers, requireAccount } from './roles.js';
import { readAll, removeAll, writeAll } from './storage.js';

const CHAT_PREFIX = 'chat:';
const TURN_PREFIX = 'turn:';
const HISTORY_TURNS = 3;
const MAX_QUESTION = 800;
const MAX_REPLY = 4000;
const MAX_TITLE = 60;
const MAX_IMPORTED = 50;
const PENDING_MS = 60000;
export const MAX_TURNS = 200;
export const MAX_SHARED = 50;
export const MAX_PEOPLE = 2000;
const FLAGS = ['prompt-injection', 'suspicious-data', 'off-topic'];
const ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const NO_ACCESS = 'This chat is no longer shared with you.';

const chatKey = id => CHAT_PREFIX + id;
const turnPrefix = id => TURN_PREFIX + id + ':';
const unique = list => [...new Set(list)];
const newest = (a, b) => b.createdAt.localeCompare(a.createdAt);
const inOrder = (a, b) => (a.askedAt ?? '').localeCompare(b.askedAt ?? '') || a.id.localeCompare(b.id);

const isOpenTo = (chat, accountId, role) => chat.owner === accountId || chat.audience === 'all' ||
  (chat.audience.includes(role) && chat.members.includes(accountId));

const present = ({ members, ...chat }, accountId) => ({
  ...chat, mine: chat.owner === accountId, ...(chat.owner === accountId && { people: members.length }),
});

const readTurns = async id => (await readAll(turnPrefix(id))).map(entry => ({ id: entry.id, ...entry.value })).sort(inOrder);

const needsOf = (projects, texts, issues = []) => ({
  projects,
  issues: unique([...issues, ...texts.flatMap(keysIn).filter(key => projects.includes(projectOf(key)))]),
});

async function readableCheck(turns) {
  const projects = unique(turns.flatMap(turn => turn.needs.projects));
  const issues = unique(turns.flatMap(turn => turn.needs.issues));
  if (!projects.length) return () => true;
  const [open, found] = await Promise.all([browsableProjects(), openableIssues(issues)]);
  return turn => turn.needs.projects.every(project => open.has(project)) && turn.needs.issues.every(key => found.has(key));
}

const isAsking = turn => Date.now() - Date.parse(turn.askedAt) < PENDING_MS;
const visibleTurn = ({ needs, ...turn }) => turn;
const hiddenTurn = ({ id, author, askedAt, answeredAt }) => ({ id, author, askedAt, answeredAt, hidden: true });

async function openChat(value, accountId) {
  const id = textOf(value);
  const [chat, { mine }] = await Promise.all([
    ID_PATTERN.test(id) ? kvs.get(chatKey(id)) : undefined,
    getRoles({ context: { accountId } }),
  ]);
  if (!chat || !isOpenTo(chat, accountId, mine)) throw new Error(NO_ACCESS);
  return chat;
}

async function openOwnChat(id, accountId) {
  const chat = await openChat(id, accountId);
  if (chat.owner !== accountId) throw new Error('Only the person who shared this chat can change it.');
  return chat;
}

async function accessFor(value, context) {
  if (value === 'all') return { audience: 'all', members: [] };
  const [{ roles }, { members }] = await Promise.all([getRoles({ context }), listMembers({ context })]);
  const audience = roles.map(role => role.id).filter(id => Array.isArray(value) && value.includes(id));
  if (!audience.length) throw new Error('Choose who can see this chat.');
  const people = members.filter(member => audience.includes(member.role)).map(member => member.accountId);
  if (people.length > MAX_PEOPLE) throw new Error('Too many people have these roles. Choose fewer roles.');
  return { audience, members: people };
}

function pastDate(value, latest) {
  const time = Date.parse(textOf(value));
  return Number.isFinite(time) && time <= Date.parse(latest) ? new Date(time).toISOString() : null;
}

function importTurns(list, { author, sharedAt }) {
  return (Array.isArray(list) ? list : []).slice(-MAX_IMPORTED).flatMap(turn => {
    const question = clip(turn?.question, MAX_QUESTION);
    const reply = tidyBlock(turn?.reply, MAX_REPLY);
    if (!question || !reply) return [];
    return [{
      author, question, reply, copied: true, actions: [],
      flags: FLAGS.filter(flag => Array.isArray(turn.flags) && turn.flags.includes(flag)),
      askedAt: pastDate(turn.askedAt, sharedAt), answeredAt: pastDate(turn.answeredAt, sharedAt),
    }];
  });
}

async function withNeeds(turns, tracked) {
  const named = turns.map(turn => unique([turn.question, turn.reply].flatMap(keysIn)));
  const real = await openableIssues(unique(named.flat()));
  const projects = unique([...tracked, ...[...real].map(projectOf)]);
  return turns.map((turn, index) => ({
    ...turn,
    needs: { projects, issues: unique(named.slice(Math.max(0, index - HISTORY_TURNS), index + 1).flat()).filter(key => real.has(key)) },
  }));
}

export async function listSharedChats({ context }) {
  const accountId = requireAccount(context);
  const [entries, { mine }] = await Promise.all([readAll(CHAT_PREFIX), getRoles({ context })]);
  const chats = entries.map(entry => entry.value).filter(chat => isOpenTo(chat, accountId, mine)).sort(newest);
  return { chats: chats.map(chat => present(chat, accountId)) };
}

export async function readSharedChat({ payload, context }) {
  const accountId = requireAccount(context);
  const chat = await openChat(payload?.id, accountId);
  const turns = await readTurns(chat.id);
  const readable = await readableCheck(turns.filter(turn => !turn.pending));
  const show = turn => (turn.pending || readable(turn) ? visibleTurn(turn) : hiddenTurn(turn));
  return { chat: present(chat, accountId), turns: turns.filter(turn => !turn.pending || isAsking(turn)).map(show) };
}

export async function shareChat({ payload, context }) {
  const accountId = requireAccount(context);
  const access = await accessFor(payload?.audience, context);
  const sharedAt = new Date().toISOString();
  const copied = importTurns(payload?.turns, { author: accountId, sharedAt });
  if (!copied.length) throw new Error('Ask a question first, then share the chat.');
  const shared = (await readAll(CHAT_PREFIX)).filter(entry => entry.value.owner === accountId);
  if (shared.length >= MAX_SHARED) throw new Error('You already share ' + MAX_SHARED + ' chats. Stop sharing one first.');
  const turns = await withNeeds(copied, projectsIn(await readRelease()));
  const chat = { id: crypto.randomUUID(), title: clip(payload?.title, MAX_TITLE) || 'Shared chat', owner: accountId, ...access, createdAt: sharedAt };
  const entries = turns.map((turn, index) => ({ id: (turn.askedAt ?? '0') + ':' + String(index).padStart(3, '0'), value: turn }));
  await writeAll(entries.map(({ id, value }) => ({ key: turnPrefix(chat.id) + id, value })));
  await kvs.set(chatKey(chat.id), chat);
  return { chat: present(chat, accountId), turns: entries.map(({ id, value }) => visibleTurn({ id, ...value })) };
}

async function answerIn(chat, { question, project }, run) {
  const turns = (await readTurns(chat.id)).filter(turn => !turn.pending);
  if (turns.length >= MAX_TURNS) throw new Error('This chat is full. Share a new one to continue.');
  const recent = turns.slice(-HISTORY_TURNS);
  const known = recent.filter(await readableCheck(recent));
  const history = known.flatMap(turn => [{ role: 'user', text: turn.question }, { role: 'assistant', text: turn.reply }]);
  const { answer, projects, issues } = await askRelease({ question, history, project }, run);
  const sources = unique([...projects, ...known.flatMap(turn => turn.needs.projects)]);
  return {
    question, ...answer, answeredAt: new Date().toISOString(),
    needs: needsOf(sources, [question, answer.reply, JSON.stringify(answer.actions)], [...issues, ...known.flatMap(turn => turn.needs.issues)]),
  };
}

export async function askSharedChat({ payload, context }, run) {
  const accountId = requireAccount(context);
  const chat = await openChat(payload?.id, accountId);
  const question = clip(payload?.question, MAX_QUESTION);
  if (!question) throw new Error('Ask a question first.');
  const asked = { author: accountId, askedAt: new Date().toISOString() };
  const id = asked.askedAt + ':' + crypto.randomUUID();
  const key = turnPrefix(chat.id) + id;
  await kvs.set(key, { ...asked, pending: true });
  try {
    const turn = { ...asked, ...(await answerIn(chat, { question, project: payload?.project }, run)) };
    await openChat(chat.id, accountId);
    await kvs.set(key, turn);
    return { turn: visibleTurn({ id, ...turn }) };
  } catch (error) {
    await kvs.delete(key).catch(failure => console.warn('An unanswered question could not be cleared.', failure?.message));
    throw error;
  }
}

export async function setChatAudience({ payload, context }) {
  const accountId = requireAccount(context);
  const chat = await openOwnChat(payload?.id, accountId);
  const updated = { ...chat, ...(await accessFor(payload?.audience, context)) };
  await kvs.set(chatKey(chat.id), updated);
  return { chat: present(updated, accountId) };
}

export async function stopSharing({ payload, context }) {
  const chat = await openOwnChat(payload?.id, requireAccount(context));
  await kvs.delete(chatKey(chat.id));
  await removeAll((await readTurns(chat.id)).map(turn => turnPrefix(chat.id) + turn.id));
  return { id: chat.id };
}
