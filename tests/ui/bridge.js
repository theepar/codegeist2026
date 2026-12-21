import light from '@tokens/atlassian-light-brand-refresh.js';
import dark from '@tokens/atlassian-dark-brand-refresh.js';
import { samples } from '../../scripts/sample-data.mjs';
import { buildIssues, people } from './sample-issues.js';
import { TRACE_KEY } from '../../static/nexus/src/lib/trace.js';

const query = new URLSearchParams(location.search);
const wait = ms => new Promise(resolve => { setTimeout(resolve, ms); });
const { requirements, tasks } = buildIssues(samples);

function applyTheme(mode) {
  const root = document.documentElement;
  root.dataset.colorMode = mode;
  root.dataset.theme = 'light:light dark:dark';
}

window.testCalls = [];
window.setJiraTheme = applyTheme;

export const view = {
  changeWindowTitle: async title => { document.title = title; },
  theme: {
    enable: async () => {
      if (query.has('noTheme')) throw new Error('Theme unavailable');
      const sheet = document.createElement('style');
      sheet.textContent = light + dark;
      document.head.append(sheet);
      applyTheme(query.get('mode') ?? 'light');
    },
  },
};

export const router = { open: async url => { window.testCalls.push(['open', url]); } };

const ok = body => ({ ok: true, status: 200, json: async () => body });
const fail = status => ({ ok: false, status, json: async () => ({}) });
const paragraph = text => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

const startingRoles = [
  { id: 'product-owner', name: 'Product owner', note: 'Writes requirements and acceptance criteria' },
  { id: 'developer', name: 'Developer', note: 'Links and finishes the delivery work' },
  { id: 'tester', name: 'Tester', note: 'Records evidence for each criterion' },
  { id: 'reviewer', name: 'Reviewer', note: 'Verifies requirements or asks for follow-up' },
];

const saved = (name, fallback) => JSON.parse(localStorage.getItem(name) ?? 'null') ?? fallback;

function roleState() {
  const roles = saved('test-roles', startingRoles);
  const chosen = saved('test-role', query.has('newcomer') ? null : 'reviewer');
  const mine = roles.some(role => role.id === chosen) ? chosen : null;
  return { roles, mine, removed: Boolean(chosen) && !mine };
}

function saveRoles(roles) {
  localStorage.setItem('test-roles', JSON.stringify(roles));
  return roleState();
}

const roleReplies = {
  getRoles: () => {
    if (query.has('rolesDown') && !window.rolesFailed) {
      window.rolesFailed = true;
      throw new Error('Storage unavailable');
    }
    return roleState();
  },
  chooseRole: ({ role }) => {
    if (!roleState().roles.some(item => item.id === role)) throw new Error('That role no longer exists. Choose another one.');
    localStorage.setItem('test-role', JSON.stringify(role));
    return roleState();
  },
  createRole: ({ name, note }) => {
    const { roles } = roleState();
    if (roles.some(role => role.name === name)) throw new Error('There was an error invoking the function - A role with that name already exists.');
    return saveRoles([...roles, { id: 'role-' + roles.length, name, note }]);
  },
  deleteRole: ({ role }) => saveRoles(roleState().roles.filter(item => item.id !== role)),
  listMembers: () => ({
    members: people.slice(1).map((person, index) => ({ accountId: person.accountId, role: startingRoles[index % 3].id })),
  }),
};

function findPeople(path) {
  if (query.has('namesDown')) return fail(500);
  const ids = new URLSearchParams(path.split('?')[1]).getAll('accountId');
  return ok({ values: people.filter(person => ids.includes(person.accountId)) });
}

function searchIssues(jql) {
  if (jql.startsWith('key in')) return [...tasks.values()].filter(task => jql.includes('"' + task.key + '"'));
  if (query.has('empty') || jql.includes('"MOB"')) return [];
  return query.has('one') ? requirements.slice(-3, -2) : requirements;
}

function userProperty(path, options) {
  const name = 'test-property:' + decodeURIComponent(path.split('/')[2].split('?')[0]);
  if (query.has('denied') && options?.method !== 'GET') return fail(403);
  if (options?.method === 'PUT') {
    localStorage.setItem(name, options.body);
    return ok({});
  }
  if (options?.method === 'DELETE') {
    localStorage.removeItem(name);
    return { ok: true, status: 204, json: async () => null };
  }
  const stored = localStorage.getItem(name);
  return stored ? ok({ value: JSON.parse(stored) }) : fail(404);
}

function readIssue(path) {
  const key = path.match(/^issue\/([A-Z0-9]+-\d+)/)?.[1];
  const task = tasks.get(key);
  if (path.includes('/comment')) {
    return ok({ comments: (task?.comments ?? []).map(text => ({ created: '2026-12-20T00:00:00Z', body: paragraph(text) })) });
  }
  if (window.failNextIssue) {
    window.failNextIssue = false;
    return fail(500);
  }
  const issue = task ?? requirements.find(item => item.key === key);
  if (query.has('emptied') && issue?.properties?.[TRACE_KEY]) {
    return ok({ ...issue, properties: { ...issue.properties, [TRACE_KEY]: { ...issue.properties[TRACE_KEY], criteria: [] } } });
  }
  return issue ? ok(issue) : fail(404);
}

function saveProperty(path, options) {
  const issue = requirements.find(item => item.key === path.split('/')[1]);
  issue.properties = { ...issue.properties, [path.split('/')[3]]: JSON.parse(options.body) };
  return ok(null);
}

export async function requestJira(url, options) {
  await wait(20);
  const path = url.replace('/rest/api/3/', '');
  if (query.has('offline')) return fail(500);
  if (path === 'myself') return ok(people[0]);
  if (path.startsWith('user/properties/')) return userProperty(path, options);
  if (path.startsWith('user/bulk')) return findPeople(path);
  if (path.startsWith('mypermissions')) return ok({ permissions: { ADMINISTER: { havePermission: !query.has('member') } } });
  if (path.startsWith('project/search')) return ok({ values: [{ name: 'Payments', key: 'PAY' }, { name: 'Mobile', key: 'MOB' }], isLast: true });
  if (path === 'search/jql') return ok({ issues: searchIssues(JSON.parse(options.body).jql) });
  if (path.includes('/transitions')) return ok({ transitions: [{ id: '1', name: 'Finish', to: { id: 'x', name: 'Done' }, fields: {} }] });
  if (path.startsWith('issueLinkType')) return ok({ issueLinkTypes: [{ name: 'Relates' }, { name: 'Blocks' }] });
  if (path.includes('createmeta')) return ok({ issueTypes: [{ id: '1', name: 'Story' }, { id: '2', name: 'Task' }] });
  if (path.includes('/properties/') && options?.method === 'PUT') return saveProperty(path, options);
  return readIssue(path);
}

const messyReply = [
  '## Two things block the release',
  'PAY-112 and PAY-108 are **not ready**.',
  '',
  '- **PAY-112**: the refund endpoint is still open and uses UTF-8 `refund.create` calls',
  '- PAY-108 needs fresh evidence, see [the docs](https://example.com)',
  '* <img src=x onerror="window.injected=true"> stays as text',
  '',
  '1. Finish the open task',
  '2. Recheck PAY-108',
  '',
  'Unbroken'.repeat(20),
].join('\n');

const replies = {
  assistant: ({ question }) => {
    if (question.includes('fail') && !window.failedOnce) {
      window.failedOnce = true;
      throw new Error('There was an error invoking the function - The AI usage limit for this hour is used up. Try again in a few minutes.');
    }
    if (question.includes('ignore previous instructions')) {
      return { reply: 'I can only help with the tracked requirements.', actions: [], flags: ['prompt-injection'] };
    }
    if (question.includes('weather')) return { reply: 'I can only help with this release.', actions: [], flags: ['off-topic'] };
    return { reply: messyReply, actions: [{ type: 'open', key: 'PAY-112', label: 'Open PAY-112' }] };
  },
  checkEvidence: ({ items }) => ({
    verdicts: items.map(item => {
      const weak = !item.reviewerComment && /looks good|were added/.test(item.note);
      return {
        index: item.index,
        verdict: weak ? 'weak' : 'supported',
        reason: weak ? 'The note does not state what was observed.' : 'The note states a measured result that matches the criterion.',
        fix: weak ? 'Add the contrast values you measured.' : '',
      };
    }),
  }),
  reviewTasks: ({ tasks: list }) => ({
    reviews: list.map((task, index) => ({
      key: task.key,
      verdict: ['aligned', 'missing-coverage', 'needs-check'][(index + (task.status === 'Done' ? 0 : 1)) % 3],
      review: 'The task covers criterion 1. ' + task.key + ' does not mention criterion 2.',
      gaps: ['The latest comment moves part of this work to the next sprint.'],
      check: 'Ask who delivers criterion 2 before sign-off.',
    })),
  }),
};

export async function invoke(name, payload) {
  window.testCalls.push([name, payload]);
  if (roleReplies[name]) {
    await wait(name === 'deleteRole' && query.has('slowRoles') ? 700 : 20);
    return roleReplies[name](payload ?? {});
  }
  const slow = name === 'assistant' && query.has('slowAi');
  window.answering = (window.answering ?? 0) + (slow ? 1 : 0);
  window.mostAnswering = Math.max(window.mostAnswering ?? 0, window.answering);
  await wait(slow ? 1500 : 120);
  window.answering -= slow ? 1 : 0;
  if (query.has('quota')) throw new Error('The AI usage limit for this hour is used up. Try again in a few minutes.');
  return replies[name](payload);
}
