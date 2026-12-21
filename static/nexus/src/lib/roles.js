import { callBackend } from './backend.js';
import { userNames } from './jira.js';
import { plural } from './format.js';

export const MAX_ROLE_NAME = 40;
export const MAX_ROLE_NOTE = 100;
const NAMES_SHOWN = 8;

const call = (name, payload) => callBackend(name, payload, 'NEXUS could not reach the saved roles. Try again in a moment.');

export const loadRoles = () => call('getRoles');
export const chooseRole = role => call('chooseRole', { role });
export const createRole = (name, note) => call('createRole', { name, note });
export const deleteRole = role => call('deleteRole', { role });

export function groupByRole(members, self) {
  const groups = new Map();
  const others = members.filter(member => member.accountId !== self.accountId);
  for (const member of self.role ? [self, ...others] : others) {
    groups.set(member.role, [...(groups.get(member.role) ?? []), member.accountId]);
  }
  return groups;
}

export function describePeople(accountIds, names) {
  if (!accountIds.length) return 'No one yet';
  const shown = accountIds.slice(0, NAMES_SHOWN).map(id => names.get(id)).filter(Boolean);
  const hidden = accountIds.length - shown.length;
  if (!shown.length) return plural(hidden, 'person', 'people');
  return shown.join(', ') + (hidden ? ' and ' + hidden + ' more' : '');
}

export async function loadPeople(accountId) {
  const { members } = await call('listMembers');
  const groups = groupByRole(members, { accountId });
  const visible = [...groups.values()].flatMap(ids => ids.slice(0, NAMES_SHOWN));
  const names = await userNames([...new Set([accountId, ...visible])]).catch(error => {
    console.warn('Jira did not return the names of these people.', error);
    return new Map();
  });
  return { members, names };
}
