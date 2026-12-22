import api, { route } from '@forge/api';
import { validKey } from '../static/nexus/src/lib/trace.js';
import { jiraAsUser } from './jiraUser.js';
import { clip, textOf } from './llm.js';
import { requireAccount } from './roles.js';

const MAX_TASKS = 12;
const MAX_PULL_REQUESTS = 10;
const STATUSES = new Set(['OPEN', 'DRAFT', 'MERGED', 'DECLINED']);
const CLOUD_PATTERN = /^[0-9a-f-]{36}$/;

const QUERY = `query nexus_taskPullRequests($id: ID!) {
  jiraWorkItemLinkedExternalPullRequests(id: $id, first: ${MAX_PULL_REQUESTS}) {
    edges {
      node {
        ... on ExternalPullRequest {
          id
          title
          displayId
          status
          url
          lastUpdatedAt
        }
      }
    }
  }
}`;

const pullRequest = node => ({
  title: clip(node.title, 200) || 'Pull request',
  number: clip(node.displayId, 20),
  status: STATUSES.has(node.status) ? node.status.toLowerCase() : 'unknown',
  url: /^https:\/\/[^\s"<>]+$/.test(textOf(node.url)) ? node.url : '',
  updated: clip(node.lastUpdatedAt, 10),
});

async function linkedPullRequests(cloudId, issueId) {
  const response = await api.asUser().requestTeamworkGraph(QUERY, { id: 'ari:cloud:jira:' + cloudId + ':issue/' + issueId });
  if (!response.ok) return null;
  const { data, errors } = await response.json();
  if (errors?.length) {
    console.warn('Teamwork Graph returned errors', errors.map(error => error.message));
    return null;
  }
  return (data?.jiraWorkItemLinkedExternalPullRequests?.edges ?? []).map(edge => edge?.node).filter(node => node?.id).map(pullRequest);
}

export async function pullRequestsFor(cloudId, keys) {
  const wanted = [...new Set((Array.isArray(keys) ? keys : []).filter(validKey))].slice(0, MAX_TASKS);
  if (!CLOUD_PATTERN.test(textOf(cloudId)) || !wanted.length) return { available: false, tasks: new Map() };
  const found = await jiraAsUser(route`/rest/api/3/issue/bulkfetch`, { issueIdsOrKeys: wanted, fields: ['summary'] });
  const issues = found?.issues ?? [];
  const results = await Promise.all(issues.map(issue => linkedPullRequests(cloudId, issue.id).catch(error => {
    console.warn('Teamwork Graph did not answer', error?.message);
    return null;
  })));
  const tasks = new Map(issues.flatMap((issue, index) => (results[index] ? [[issue.key, results[index]]] : [])));
  return { available: issues.length > 0 && tasks.size > 0, tasks };
}

export async function codeActivity({ payload, context }) {
  requireAccount(context);
  const { available, tasks } = await pullRequestsFor(context.cloudId, payload?.keys);
  return { available, tasks: Object.fromEntries(tasks) };
}
