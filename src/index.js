import { makeResolver } from '@forge/resolver';
import { ask } from './assistant.js';
import { checkEvidence } from './evidenceCheck.js';
import { chooseRole, createRole, deleteRole, getRoles, listMembers } from './roles.js';
import { askSharedChat, listSharedChats, readSharedChat, setChatAudience, shareChat, stopSharing } from './sharedChats.js';
import { reviewTasks } from './taskReview.js';
import { limited } from './usage.js';

export { checkRequirement, listRequirements } from './agent.js';

export const handler = makeResolver({
  assistant: limited(({ payload }) => ask(payload)),
  checkEvidence: limited(({ payload }) => checkEvidence(payload)),
  reviewTasks: limited(({ payload }) => reviewTasks(payload)),
  getRoles,
  chooseRole,
  listMembers,
  createRole,
  deleteRole,
  listSharedChats,
  readSharedChat,
  shareChat,
  setChatAudience,
  stopSharing,
  askSharedChat: limited(request => askSharedChat(request)),
});
