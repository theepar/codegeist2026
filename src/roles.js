import api, { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { clip, textOf } from './llm.js';
import { readAll } from './storage.js';

const ROLES_KEY = 'roles';
const MEMBER_PREFIX = 'member:';
export const MAX_ROLES = 20;
const MAX_NAME = 40;
const MAX_NOTE = 100;

export const defaultRoles = [
  { id: 'product-owner', name: 'Product owner', note: 'Writes requirements and acceptance criteria' },
  { id: 'developer', name: 'Developer', note: 'Links and finishes the delivery work' },
  { id: 'tester', name: 'Tester', note: 'Records evidence for each criterion' },
  { id: 'reviewer', name: 'Reviewer', note: 'Verifies requirements or asks for follow-up' },
];

const memberKey = accountId => MEMBER_PREFIX + accountId;

const readRoles = async () => (await kvs.get(ROLES_KEY)) ?? defaultRoles;

export function requireAccount(context) {
  if (!context?.accountId) throw new Error('Sign in to Jira to use NEXUS.');
  return context.accountId;
}

async function requireJiraAdmin() {
  const response = await api.asUser().requestJira(route`/rest/api/3/mypermissions?permissions=ADMINISTER`);
  if (!response.ok) throw new Error('Could not check your Jira permissions. Try again in a moment.');
  const { permissions } = await response.json();
  if (permissions?.ADMINISTER?.havePermission !== true) throw new Error('Only a Jira admin can add or delete roles.');
}

function describe(roles, chosen) {
  const mine = roles.some(role => role.id === chosen) ? chosen : null;
  return { roles, mine, removed: Boolean(chosen) && !mine };
}

export async function getRoles({ context }) {
  const accountId = requireAccount(context);
  const [roles, chosen] = await Promise.all([readRoles(), kvs.get(memberKey(accountId))]);
  return describe(roles, chosen);
}

export async function chooseRole({ payload, context }) {
  const accountId = requireAccount(context);
  const id = textOf(payload?.role);
  const roles = await readRoles();
  if (!roles.some(role => role.id === id)) throw new Error('That role no longer exists. Choose another one.');
  await kvs.set(memberKey(accountId), id);
  return describe(roles, id);
}

export async function listMembers({ context }) {
  requireAccount(context);
  const entries = await readAll(MEMBER_PREFIX);
  return { members: entries.map(({ id, value }) => ({ accountId: id, role: value })) };
}

export async function createRole({ payload, context }) {
  const accountId = requireAccount(context);
  await requireJiraAdmin();
  const name = clip(payload?.name, MAX_NAME);
  if (!name) throw new Error('Give the role a name.');
  const [roles, chosen] = await Promise.all([readRoles(), kvs.get(memberKey(accountId))]);
  if (roles.length >= MAX_ROLES) throw new Error('NEXUS keeps up to ' + MAX_ROLES + ' roles. Delete one first.');
  if (roles.some(role => role.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A role with that name already exists.');
  }
  const next = [...roles, { id: crypto.randomUUID(), name, note: clip(payload?.note, MAX_NOTE) }];
  await kvs.set(ROLES_KEY, next);
  return describe(next, chosen);
}

export async function deleteRole({ payload, context }) {
  const accountId = requireAccount(context);
  await requireJiraAdmin();
  const id = textOf(payload?.role);
  const [roles, chosen] = await Promise.all([readRoles(), kvs.get(memberKey(accountId))]);
  const next = roles.filter(role => role.id !== id);
  if (!next.length) throw new Error('Keep at least one role, so everyone can choose one.');
  if (next.length < roles.length) await kvs.set(ROLES_KEY, next);
  return describe(next, chosen);
}
