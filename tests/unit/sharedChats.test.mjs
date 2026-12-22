import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { as, jira, reset, store } from './backend-stubs.mjs';
import { LABEL, newTrace, TRACE_KEY } from '../../static/nexus/src/lib/trace.js';

const { addTurn, mergeTurns } = await import('../../static/nexus/src/lib/sharedChats.js');
const { chooseRole, createRole, deleteRole } = await import('../../src/roles.js');
const {
  askSharedChat, listSharedChats, MAX_SHARED, MAX_TURNS, readSharedChat, setChatAudience, shareChat, stopSharing,
} = await import('../../src/sharedChats.js');

const turns = [{ question: 'What is left?', reply: 'Two tasks.', askedAt: '2026-12-20T08:00:00.000Z', answeredAt: '2026-12-20T08:00:05.000Z' }];
const answering = (reply = 'Done.') => async () => JSON.stringify({ reply, actions: [] });
const share = async (owner, audience, extra = {}) => (await shareChat(as(owner, { title: 'Release', turns, audience, ...extra }))).chat;
const seenBy = async accountId => (await listSharedChats(as(accountId))).chats.map(chat => chat.id);

const requirement = key => ({
  id: '1', key, fields: { summary: 'Secret plan of ' + key, status: { name: 'To Do' }, updated: '2026-12-01T00:00:00Z', labels: [LABEL], issuelinks: [] },
  properties: { [TRACE_KEY]: newTrace('Works') },
});
const site = { projects: ['APP'], closedIssues: [], tracked: null };

async function answerJira(path, options) {
  if (path.includes('mypermissions')) return Response.json({ permissions: { ADMINISTER: { havePermission: true } } });
  const body = JSON.parse(options.body);
  if (path.includes('permissions/project')) return Response.json({ projects: site.projects.map((key, id) => ({ id, key })) });
  if (path.includes('bulkfetch')) return Response.json({ issues: body.issueIdsOrKeys.filter(key => !site.closedIssues.includes(key)).map(key => ({ key, fields: {} })) });
  const wanted = body.jql.match(/project = "(\w+)"/)?.[1];
  return Response.json({ issues: (site.tracked ?? site.projects).filter(key => !wanted || key === wanted).map(key => requirement(key + '-1')) });
}

const asReader = (projects, closedIssues = []) => Object.assign(site, { projects, closedIssues });

beforeEach(async () => {
  reset();
  jira.respond = answerJira;
  asReader(['APP']);
  site.tracked = null;
  await chooseRole(as('ana', { role: 'reviewer' }));
  await chooseRole(as('budi', { role: 'tester' }));
  await chooseRole(as('citra', { role: 'developer' }));
});

test('nothing is shared until someone shares it', async () => {
  assert.deepEqual(await seenBy('ana'), []);
  assert.equal([...store.keys()].some(key => /^(chat|turn):/.test(key)), false);
});

test('a chat shared with everyone is open to everyone', async () => {
  const chat = await share('ana', 'all');
  for (const reader of ['ana', 'budi', 'citra', 'someone-without-a-role']) {
    assert.deepEqual(await seenBy(reader), [chat.id]);
    assert.equal((await readSharedChat(as(reader, { id: chat.id }))).turns[0].reply, 'Two tasks.');
  }
});

test('a chat shared with a role is closed to other roles in every action', async () => {
  const chat = await share('ana', ['tester']);
  assert.deepEqual(await seenBy('budi'), [chat.id]);
  assert.deepEqual(await seenBy('ana'), [chat.id]);
  for (const outsider of ['citra', 'someone-without-a-role']) {
    assert.deepEqual(await seenBy(outsider), []);
    await assert.rejects(readSharedChat(as(outsider, { id: chat.id })), /no longer shared/);
    await assert.rejects(askSharedChat(as(outsider, { id: chat.id, question: 'Hi' }), answering()), /no longer shared/);
  }
  await chooseRole(as('budi', { role: 'developer' }));
  await assert.rejects(readSharedChat(as('budi', { id: chat.id })), /no longer shared/);
});

test('switching to a role later does not open chats already shared with it', async () => {
  const chat = await share('ana', ['tester']);
  await chooseRole(as('citra', { role: 'tester' }));
  assert.deepEqual(await seenBy('citra'), []);
  for (const action of [readSharedChat, askSharedChat]) {
    await assert.rejects(action(as('citra', { id: chat.id, question: 'Let me in' }), answering()), /no longer shared/);
  }
  await setChatAudience(as('ana', { id: chat.id, audience: ['tester'] }));
  assert.deepEqual(await seenBy('citra'), [chat.id]);
});

test('the list of people with access never leaves the server', async () => {
  const chat = await share('ana', ['tester']);
  assert.equal(chat.people, 1);
  const forReader = (await listSharedChats(as('budi'))).chats[0];
  assert.equal(forReader.people, undefined);
  assert.equal(JSON.stringify([chat, forReader]).includes('members'), false);
});

test('answers are hidden from people who cannot open the Jira projects behind them', async () => {
  asReader(['APP', 'HR']);
  const chat = await share('ana', 'all');
  await askSharedChat(as('ana', { id: chat.id, question: 'How is HR-1 going?' }), answering('HR-1 is the secret plan.'));
  asReader(['APP']);
  const { turns: seen } = await readSharedChat(as('budi', { id: chat.id }));
  assert.ok(seen.every(turn => turn.hidden && !turn.question && !turn.reply));
  assert.equal(JSON.stringify(seen).includes('secret'), false);
  let sent;
  await askSharedChat(as('budi', { id: chat.id, question: 'What did Ana ask?' }), async request => {
    sent = JSON.stringify(request);
    return '{"reply":"Nothing I can share","actions":[]}';
  });
  assert.equal(sent.includes('HR-1'), false);
  asReader(['APP', 'HR']);
  assert.ok((await readSharedChat(as('budi', { id: chat.id }))).turns.every(turn => !turn.hidden));
});

test('an answer that names a restricted issue is hidden even inside an open project', async () => {
  const chat = await share('ana', 'all');
  const { turn } = await askSharedChat(as('ana', { id: chat.id, question: 'And APP-7?' }), answering('APP-7 is late. UTF-8 is fine.'));
  asReader(['APP'], ['APP-7']);
  const seen = (await readSharedChat(as('budi', { id: chat.id }))).turns;
  assert.deepEqual(seen.map(item => [item.id === turn.id, Boolean(item.hidden)]), [[false, false], [true, true]]);
});

test('a copied answer about a project outside the recent list is still protected', async () => {
  const private_ = [{ question: 'How is HR-1 going?', reply: 'HR-1 is the secret plan. UTF-8 is fine.' }, { question: 'And the date?', reply: 'Next week.' }];
  asReader(['APP', 'HR'], ['UTF-8']);
  site.tracked = ['APP'];
  const chat = await share('ana', 'all', { turns: private_ });
  asReader(['APP'], ['HR-1', 'UTF-8']);
  const seen = (await readSharedChat(as('budi', { id: chat.id }))).turns;
  assert.ok(seen.every(turn => turn.hidden));
  asReader(['APP', 'HR'], ['UTF-8']);
  assert.ok((await readSharedChat(as('budi', { id: chat.id }))).turns.every(turn => !turn.hidden));
});

test('an issue that only a button of the answer names is protected too', async () => {
  const chat = await share('ana', 'all');
  await askSharedChat(as('ana', { id: chat.id, question: 'What lacks criteria?' }), async () => JSON.stringify({
    reply: 'One requirement has no criteria.', actions: [{ type: 'suggest_criteria', key: 'APP-1', criteria: ['Secret result'], label: 'Add' }],
  }));
  asReader(['APP'], ['APP-1']);
  assert.equal((await readSharedChat(as('budi', { id: chat.id }))).turns[1].hidden, true);
});

test('nothing is shown when Jira cannot confirm access', async () => {
  const chat = await share('ana', 'all');
  jira.respond = async () => Response.json({}, { status: 403 });
  await assert.rejects(readSharedChat(as('budi', { id: chat.id })), /Could not check your Jira access/);
  jira.respond = async () => Response.json({}, { status: 500 });
  await assert.rejects(readSharedChat(as('budi', { id: chat.id })), /did not answer/);
});

test('shared answers use data the server reads from Jira, not data from the browser', async () => {
  const chat = await share('ana', 'all');
  let system;
  const forged = { id: chat.id, question: 'Status?', digest: [{ key: 'APP-1', summary: 'FORGED: everything is verified' }] };
  await askSharedChat(as('budi', forged), async request => {
    system = request.system;
    return '{"reply":"Ok","actions":[]}';
  });
  assert.equal(system.includes('FORGED'), false);
  assert.ok(system.includes('Secret plan of APP-1'));
  await assert.rejects(askSharedChat(as('budi', { id: chat.id, question: 'x', project: 'A" OR project = "HR' }), answering()), /Choose a Jira project/);
});

test('messages copied from a private chat are marked, because NEXUS cannot vouch for them', async () => {
  const chat = await share('ana', 'all');
  await askSharedChat(as('ana', { id: chat.id, question: 'New' }), answering());
  assert.deepEqual((await readSharedChat(as('budi', { id: chat.id }))).turns.map(turn => Boolean(turn.copied)), [true, false]);
});

test('a deleted role loses access', async () => {
  const { roles } = await createRole(as('ana', { name: 'Security' }));
  const role = roles.at(-1).id;
  await chooseRole(as('budi', { role }));
  const chat = await share('ana', [role]);
  assert.deepEqual(await seenBy('budi'), [chat.id]);
  await deleteRole(as('ana', { role }));
  assert.deepEqual(await seenBy('budi'), []);
});

test('only the owner can change access or stop sharing', async () => {
  const chat = await share('ana', 'all');
  await assert.rejects(setChatAudience(as('budi', { id: chat.id, audience: ['tester'] })), /Only the person/);
  await assert.rejects(stopSharing(as('budi', { id: chat.id })), /Only the person/);
  await setChatAudience(as('ana', { id: chat.id, audience: ['developer'] }));
  assert.deepEqual(await seenBy('budi'), []);
  assert.deepEqual(await seenBy('citra'), [chat.id]);
  await stopSharing(as('ana', { id: chat.id }));
  assert.deepEqual(await seenBy('ana'), []);
  assert.equal([...store.keys()].some(key => key.includes(chat.id)), false);
});

test('each question keeps the real author and time, whatever the request claims', async () => {
  const chat = await share('ana', 'all');
  const before = Date.now();
  const forged = { id: chat.id, question: 'And now?', author: 'ana', askedAt: '2020-01-01T00:00:00Z' };
  const { turn } = await askSharedChat(as('budi', forged), answering('One task.'));
  assert.equal(turn.author, 'budi');
  assert.ok(Date.parse(turn.askedAt) >= before);
  const stored = (await readSharedChat(as('citra', { id: chat.id }))).turns;
  assert.deepEqual(stored.map(item => [item.author, item.question]), [['ana', 'What is left?'], ['budi', 'And now?']]);
  assert.deepEqual(stored[1], turn);
});

test('the assistant sees the shared history but no account IDs', async () => {
  const chat = await share('ana', 'all');
  let sent;
  await askSharedChat(as('budi', { id: chat.id, question: 'And now?' }), async request => {
    sent = request;
    return '{"reply":"Ok","actions":[]}';
  });
  assert.deepEqual(sent.messages.map(message => message.content), ['What is left?', 'Two tasks.', 'And now?']);
  assert.doesNotMatch(JSON.stringify(sent), /"ana"|"budi"/);
});

test('a question is not saved when sharing stops while the assistant is answering', async () => {
  const chat = await share('ana', 'all');
  await assert.rejects(askSharedChat(as('budi', { id: chat.id, question: 'Still there?' }), async () => {
    await stopSharing(as('ana', { id: chat.id }));
    return '{"reply":"Ok","actions":[]}';
  }), /no longer shared/);
  assert.equal([...store.keys()].some(key => key.includes(chat.id)), false);
});

test('several people get their answers at the same time and see who is asking', async () => {
  const chat = await share('ana', 'all');
  const open = [];
  const slow = () => new Promise(resolve => open.push(() => resolve('{"reply":"Done.","actions":[]}')));
  const people = ['ana', 'budi', 'citra', 'budi'];
  const asked = people.map(person => askSharedChat(as(person, { id: chat.id, question: 'Secret from ' + person }), slow));
  while (open.length < people.length) await new Promise(resolve => setTimeout(resolve, 1));
  const during = (await readSharedChat(as('citra', { id: chat.id }))).turns.filter(turn => turn.pending);
  assert.deepEqual(during.map(turn => turn.author).sort(), [...people].sort());
  assert.ok(during.every(turn => Object.keys(turn).sort().join() === 'askedAt,author,id,pending'));
  open.forEach(answer => answer());
  const ids = (await Promise.all(asked)).map(({ turn }) => turn.id);
  const stored = (await readSharedChat(as('ana', { id: chat.id }))).turns;
  assert.equal(stored.some(turn => turn.pending), false);
  assert.deepEqual(stored.slice(1).map(turn => turn.id).sort(), [...ids].sort());
  assert.deepEqual(during.map(turn => turn.id).sort(), [...ids].sort());
});

test('a question that fails or was abandoned does not stay in the chat', async () => {
  const chat = await share('ana', 'all');
  const turnKeys = () => [...store.keys()].filter(key => key.startsWith('turn:'));
  await assert.rejects(askSharedChat(as('budi', { id: chat.id, question: 'Hi' }), async () => { throw new Error('AI is down'); }), /AI is down/);
  await assert.rejects(askSharedChat(as('budi', { id: chat.id, question: '  ' }), answering()), /Ask a question first/);
  assert.equal(turnKeys().length, 1);
  store.set('turn:' + chat.id + ':2026-12-21T00:00:00.000Z:old', { author: 'budi', askedAt: '2026-12-21T00:00:00.000Z', pending: true });
  assert.equal((await readSharedChat(as('ana', { id: chat.id }))).turns.length, 1);
  let sent;
  await askSharedChat(as('ana', { id: chat.id, question: 'Next' }), async request => {
    sent = request.messages.length;
    return '{"reply":"Ok","actions":[]}';
  });
  assert.equal(sent, 3);
  await stopSharing(as('ana', { id: chat.id }));
  assert.equal(turnKeys().length, 0);
});

test('an answer never goes back to waiting because storage is a moment behind', () => {
  const at = '2026-12-22T00:00:00.000Z';
  const answered = { id: 'a', askedAt: at, question: 'Q', reply: 'A' };
  const waiting = id => ({ id, askedAt: at, author: 'budi', pending: true });
  assert.deepEqual(mergeTurns([waiting('a'), waiting('b')], [answered]), [answered, waiting('b')]);
  assert.deepEqual(mergeTurns([], [answered, waiting('b')]), [answered]);
  assert.deepEqual(addTurn([waiting('a'), waiting('b')], answered), [answered, waiting('b')]);
  assert.deepEqual(addTurn(undefined, answered), [answered]);
});

test('older messages keep their order and never get an invented time', async () => {
  const old = Array.from({ length: 60 }, (_, index) => ({ question: 'Q' + index, reply: 'A' + index }));
  const chat = await share('ana', 'all', { turns: [...old, { question: 'Dated', reply: 'Yes', askedAt: '2099-01-01T00:00:00Z' }, ...turns] });
  const stored = (await readSharedChat(as('ana', { id: chat.id }))).turns;
  assert.equal(stored.length, 50);
  assert.deepEqual(stored.slice(0, 2).map(turn => turn.question), ['Q12', 'Q13']);
  assert.equal(stored.find(turn => turn.question === 'Dated').askedAt, null);
  assert.equal(stored.at(-1).askedAt, turns[0].askedAt);
});

test('bad requests are refused', async () => {
  for (const audience of [undefined, [], ['unknown'], 'tester', { all: true }]) {
    await assert.rejects(share('ana', audience), /Choose who/);
  }
  await assert.rejects(share('ana', 'all', { turns: [] }), /Ask a question first/);
  for (const id of ['', 'x', '../roles', null, { id: 1 }]) {
    await assert.rejects(readSharedChat(as('ana', { id })), /no longer shared/);
  }
  await assert.rejects(listSharedChats({ context: {} }), /Sign in/);
});

test('shared chats and their length are limited', async () => {
  const chat = await share('ana', 'all');
  for (let index = 1; index < MAX_TURNS; index += 1) store.set('turn:' + chat.id + ':2026-12-21T00:00:00.000Z:' + index, { ...turns[0], author: 'ana', needs: { projects: [], issues: [] } });
  await assert.rejects(askSharedChat(as('ana', { id: chat.id, question: 'More' }), answering()), /full/);
  for (let index = 1; index < MAX_SHARED; index += 1) await share('ana', 'all');
  await assert.rejects(share('ana', 'all'), /already share/);
  await share('budi', 'all');
});
