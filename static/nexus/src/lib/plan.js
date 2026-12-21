import { callBackend } from './backend.js';
import { create, linkWork } from './jira.js';

const MAX_CRITERIA = 10;
const MAX_LINE = 240;

export const breakDown = (notes, project) =>
  callBackend('breakDown', { notes, project }, 'The notes could not be broken down. Try again in a moment.');

const linesOf = text => [...new Set(text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))];

export const editable = draft => ({
  ...draft,
  id: crypto.randomUUID(),
  included: !draft.duplicateOf,
  criteria: draft.criteria.join('\n'),
  tasks: draft.tasks.join('\n'),
});

export function problemWith(draft) {
  const criteria = linesOf(draft.criteria);
  if (!draft.summary.trim() || draft.summary.trim().length > MAX_LINE) return 'Give it a summary of up to 240 characters.';
  if (!criteria.length || criteria.length > MAX_CRITERIA) return 'Write 1 to 10 criteria, one per line.';
  if ([...criteria, ...linesOf(draft.tasks)].some(line => line.length > MAX_LINE)) return 'Keep each line under 240 characters.';
  return '';
}

export async function createDraft(draft, { project, requirementType, taskType, relation }, done) {
  if (!done.key) {
    done.key = await create({ project, type: requirementType, summary: draft.summary, criteria: linesOf(draft.criteria).join('\n') });
  }
  for (const summary of linesOf(draft.tasks)) {
    if (done.linked.has(summary)) continue;
    if (!done.tasks.has(summary)) done.tasks.set(summary, await create({ project, type: taskType, summary }));
    await linkWork({ issue: { key: done.key }, keys: [] }, done.tasks.get(summary), relation);
    done.linked.add(summary);
  }
  return done.key;
}

export const newProgress = () => ({ key: '', tasks: new Map(), linked: new Set() });
