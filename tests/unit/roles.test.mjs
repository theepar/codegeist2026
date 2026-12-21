import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

const module = source => 'data:text/javascript,' + encodeURIComponent(source);
const stubs = {
  '@forge/llm': module('export const chat = () => {}'),
  '@forge/api': module(`
    export const jira = { admin: true, status: 200 };
    export const route = (parts, ...values) => String.raw({ raw: parts }, ...values);
    const requestJira = async () => Response.json({ permissions: { ADMINISTER: { havePermission: jira.admin } } }, { status: jira.status });
    export default { asUser: () => ({ requestJira }) };
  `),
  '@forge/kvs': module(`
    export const store = new Map();
    const query = (prefix = '', size = 10, start = 0) => ({
      where: (field, value) => query(value, size, start),
      limit: value => query(prefix, value, start),
      cursor: value => query(prefix, size, Number(value)),
      getMany: async () => {
        const keys = [...store.keys()].filter(key => key.startsWith(prefix)).sort();
        const end = start + size;
        return {
          results: keys.slice(start, end).map(key => ({ key, value: store.get(key) })),
          ...(end < keys.length && { nextCursor: String(end) }),
        };
      },
    });
    export const kvs = {
      get: async key => structuredClone(store.get(key)),
      set: async (key, value) => { store.set(key, structuredClone(value)); },
      query: () => query(),
    };
    export const WhereConditions = { beginsWith: value => value };
  `),
  '@forge/bridge': module(`
    export let requestJira;
    export let invoke;
    export const respondWith = (request, call) => { requestJira = request; invoke = call; };
  `),
};
registerHooks({
  resolve: (name, context, next) => (stubs[name] ? { url: stubs[name], shortCircuit: true } : next(name, context)),
});

const { store } = await import(stubs['@forge/kvs']);
const { jira } = await import(stubs['@forge/api']);
const { respondWith } = await import(stubs['@forge/bridge']);
const { chooseRole, createRole, defaultRoles, deleteRole, getRoles, listMembers, MAX_ROLES } = await import('../../src/roles.js');
const { describePeople, groupByRole, loadPeople } = await import('../../static/nexus/src/lib/roles.js');
const { canManageRoles } = await import('../../static/nexus/src/lib/jira.js');

const as = (accountId, payload) => ({ payload, context: { accountId } });

beforeEach(() => {
  store.clear();
  Object.assign(jira, { admin: true, status: 200 });
});

test('a new user starts without a role and sees the default roles', async () => {
  assert.deepEqual(await getRoles(as('ana')), { roles: defaultRoles, mine: null, removed: false });
});

test('each user keeps their own role and can change it', async () => {
  await chooseRole(as('ana', { role: 'tester' }));
  await chooseRole(as('budi', { role: 'developer' }));
  assert.equal((await getRoles(as('ana'))).mine, 'tester');
  assert.equal((await chooseRole(as('ana', { role: 'reviewer' }))).mine, 'reviewer');
  assert.equal((await getRoles(as('budi'))).mine, 'developer');
});

test('a role must come from the saved list', async () => {
  for (const role of ['unknown', '', undefined, { id: 'tester' }]) {
    await assert.rejects(chooseRole(as('ana', { role })), /no longer exists/);
  }
  assert.equal(store.size, 0);
});

test('requests without a signed-in account are refused', async () => {
  for (const action of [getRoles, chooseRole, listMembers, createRole, deleteRole]) {
    await assert.rejects(action({ payload: { role: 'tester', name: 'Lead' }, context: {} }), /Sign in/);
  }
});

test('only a Jira admin can add or delete roles', async () => {
  jira.admin = false;
  await assert.rejects(createRole(as('ana', { name: 'Lead' })), /Only a Jira admin/);
  await assert.rejects(deleteRole(as('ana', { role: 'tester' })), /Only a Jira admin/);
  Object.assign(jira, { admin: true, status: 500 });
  await assert.rejects(createRole(as('ana', { name: 'Lead' })), /Could not check/);
  assert.equal(store.size, 0);
});

test('new roles are trimmed, unique by name and limited in number', async () => {
  const { roles } = await createRole(as('ana', { name: '  Security   reviewer ', note: 'x'.repeat(300) }));
  const added = roles.at(-1);
  assert.equal(added.name, 'Security reviewer');
  assert.equal(added.note.length, 100);
  await assert.rejects(createRole(as('ana', { name: 'security REVIEWER' })), /already exists/);
  await assert.rejects(createRole(as('ana', { name: '   ' })), /name/);
  for (let index = roles.length; index < MAX_ROLES; index += 1) await createRole(as('ana', { name: 'Role ' + index }));
  await assert.rejects(createRole(as('ana', { name: 'One too many' })), /up to 20 roles/);
});

test('deleting a role sends its members back to choosing', async () => {
  await chooseRole(as('ana', { role: 'tester' }));
  await chooseRole(as('budi', { role: 'developer' }));
  await deleteRole(as('budi', { role: 'tester' }));
  const state = await getRoles(as('ana'));
  assert.equal(state.mine, null);
  assert.equal(state.removed, true);
  assert.equal((await getRoles(as('budi'))).mine, 'developer');
  assert.equal((await chooseRole(as('ana', { role: 'reviewer' }))).removed, false);
});

test('the last role cannot be deleted', async () => {
  for (const role of defaultRoles.slice(1)) await deleteRole(as('ana', { role: role.id }));
  await assert.rejects(deleteRole(as('ana', { role: defaultRoles[0].id })), /at least one role/);
  assert.equal((await getRoles(as('ana'))).roles.length, 1);
});

test('every member is listed across storage pages', async () => {
  for (let index = 0; index < 230; index += 1) await chooseRole(as('712020:user-' + index, { role: 'tester' }));
  const { members } = await listMembers(as('ana'));
  assert.equal(new Set(members.map(member => member.accountId)).size, 230);
  assert.ok(members.every(member => member.role === 'tester' && member.accountId.startsWith('712020:')));
});

test('the signed-in user is grouped by their current role even when the list is stale', () => {
  const groups = groupByRole([{ accountId: 'ana', role: 'tester' }, { accountId: 'budi', role: 'reviewer' }], { accountId: 'ana', role: 'reviewer' });
  assert.deepEqual(Object.fromEntries(groups), { reviewer: ['ana', 'budi'] });
});

test('people are named up to a limit and the rest are counted', () => {
  const ids = Array.from({ length: 11 }, (_, index) => 'u' + index);
  const names = new Map(ids.map(id => [id, 'Name ' + id]));
  assert.equal(describePeople([], names), 'No one yet');
  assert.equal(describePeople(['u1', 'u2'], names), 'Name u1, Name u2');
  assert.match(describePeople(ids, names), /Name u7 and 3 more$/);
  assert.equal(describePeople(['gone'], new Map()), '1 person');
});

test('names are read in batches and admin access comes from Jira', async () => {
  const members = Array.from({ length: 70 }, (_, index) => ({ accountId: 'u' + index, role: 'role-' + (index % 10) }));
  const sizes = [];
  respondWith(async path => {
    if (path.includes('mypermissions')) return Response.json({ permissions: { ADMINISTER: { havePermission: true } } });
    const ids = new URL(path, 'https://jira.test').searchParams.getAll('accountId');
    sizes.push(ids.length);
    return Response.json({ values: ids.map(accountId => ({ accountId, displayName: 'Name ' + accountId })) });
  }, async () => ({ members }));
  const { names } = await loadPeople('me');
  assert.deepEqual(sizes, [50, 21]);
  assert.equal(names.get('u69'), 'Name u69');
  assert.equal(await canManageRoles(), true);
});

test('members are still listed when Jira does not return names', async () => {
  const members = [{ accountId: 'ana', role: 'tester' }];
  respondWith(async () => Response.json({}, { status: 500 }), async () => ({ members }));
  const people = await loadPeople('me');
  assert.deepEqual(people.members, members);
  assert.equal(people.names.size, 0);
});
