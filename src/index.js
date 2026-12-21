import { makeResolver } from '@forge/resolver';
import { ask } from './assistant.js';
import { checkEvidence } from './evidenceCheck.js';
import { chooseRole, createRole, deleteRole, getRoles, listMembers } from './roles.js';
import { reviewTasks } from './taskReview.js';

export { checkRequirement, listRequirements } from './agent.js';

export const handler = makeResolver({
  assistant: ({ payload }) => ask(payload),
  checkEvidence: ({ payload }) => checkEvidence(payload),
  reviewTasks: ({ payload }) => reviewTasks(payload),
  getRoles,
  chooseRole,
  listMembers,
  createRole,
  deleteRole,
});
