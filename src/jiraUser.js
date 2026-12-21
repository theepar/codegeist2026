import api, { route } from '@forge/api';
import { adfText } from '../static/nexus/src/lib/format.js';
import { inspect, issueFields, LABEL, linkedKeys, traceProperties, workFields } from '../static/nexus/src/lib/trace.js';
import { clip } from './llm.js';

const MAX_TRACKED = 50;
const WORK_BATCH = 50;
const FETCH_BATCH = 100;
const RECENT_COMMENTS = 3;
const PROJECT_PATTERN = /^[A-Z][A-Z0-9_]{1,50}$/;
const NOT_AVAILABLE = new Set([400, 403, 404]);

export const validProject = value => typeof value === 'string' && PROJECT_PATTERN.test(value);
export const projectOf = key => key.slice(0, key.lastIndexOf('-'));

export async function jiraAsUser(path, body) {
  const response = await api.asUser().requestJira(path, {
    method: body ? 'POST' : 'GET',
    headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
    ...(body && { body: JSON.stringify(body) }),
  });
  if (response.ok) return response.json();
  if (NOT_AVAILABLE.has(response.status)) return null;
  throw new Error('Jira did not answer (' + response.status + '). Try again in a moment.');
}

function batchesOf(list, size) {
  const batches = [];
  for (let start = 0; start < list.length; start += size) batches.push(list.slice(start, start + size));
  return batches;
}

const search = body => jiraAsUser(route`/rest/api/3/search/jql`, body);

export async function withWork(issues) {
  const keys = [...new Set(issues.flatMap(linkedKeys))];
  const pages = await Promise.all(batchesOf(keys, WORK_BATCH).map(batch => search({
    jql: 'key in (' + batch.map(key => '"' + key + '"').join(',') + ')', maxResults: WORK_BATCH, fields: workFields,
  })));
  const work = new Map(pages.flatMap(page => page?.issues ?? []).map(issue => [issue.key, issue]));
  return issues.map(issue => inspect(issue, work));
}

export async function trackedRows(project = '') {
  if (project && !validProject(project)) throw new Error('Choose a Jira project.');
  const result = await search({
    jql: (project ? 'project = "' + project + '" AND ' : '') + 'labels = "' + LABEL + '" ORDER BY updated DESC',
    fields: issueFields, properties: traceProperties, maxResults: MAX_TRACKED,
  });
  return result && { rows: await withWork(result.issues), more: Boolean(result.nextPageToken) };
}

export async function browsableProjects() {
  const result = await jiraAsUser(route`/rest/api/3/permissions/project`, { permissions: ['BROWSE_PROJECTS'] });
  if (!Array.isArray(result?.projects)) throw new Error('Could not check your Jira access. Try again in a moment.');
  return new Set(result.projects.map(project => project.key));
}

async function fetchIssues(keys, fields) {
  const pages = await Promise.all(batchesOf(keys, FETCH_BATCH).map(batch =>
    jiraAsUser(route`/rest/api/3/issue/bulkfetch`, { issueIdsOrKeys: batch, fields })));
  return pages.flatMap(page => page?.issues ?? []);
}

export const openableIssues = async keys => new Set((await fetchIssues(keys, ['summary'])).map(issue => issue.key));

const isOpenComment = comment => !comment.visibility && comment.jsdPublic !== false;

const recentComments = field => (field?.comments ?? []).filter(isOpenComment)
  .sort((a, b) => b.created.localeCompare(a.created))
  .slice(0, RECENT_COMMENTS)
  .map(comment => ({ on: comment.created.slice(0, 10), text: clip(adfText(comment.body), 300) }));

export async function issueTexts(keys) {
  const issues = await fetchIssues(keys, ['description', 'comment']);
  return new Map(issues.map(({ key, fields }) => [key, {
    description: clip(adfText(fields?.description), 800),
    recentComments: recentComments(fields?.comment),
  }]));
}
