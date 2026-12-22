import { makeResolver } from '@forge/resolver';
import { breakDown } from './breakdown.js';
import { checkEvidence } from './evidenceCheck.js';
import { codeActivity, pullRequestsFor } from './graph.js';
import { answerPrivately } from './release.js';
import { chooseRole, createRole, deleteRole, getRoles, listMembers } from './roles.js';
import { askSharedChat, listSharedChats, readSharedChat, setChatAudience, shareChat, stopSharing } from './sharedChats.js';
import { reviewTasks } from './taskReview.js';
import { limited } from './usage.js';
import { voiceCommand } from './voiceCommand.js';

export { checkRequirement, listRequirements } from './agent.js';

export const handler = makeResolver({
  assistant: limited(request => answerPrivately(request)),
  voiceCommand: limited(({ payload }) => voiceCommand(payload)),
  breakDown: limited(request => breakDown(request)),
  checkEvidence: limited(({ payload }) => checkEvidence(payload)),
  reviewTasks: limited(async ({ payload, context }) => {
    const keys = Array.isArray(payload?.tasks) ? payload.tasks.map(task => task?.key) : [];
    const code = await pullRequestsFor(context.cloudId, keys).catch(error => {
      console.warn('Pull requests were left out of the task review.', error?.message);
      return { tasks: new Map() };
    });
    return reviewTasks(payload, undefined, code.tasks);
  }),
  codeActivity,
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
