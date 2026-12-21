import { makeResolver } from '@forge/resolver';
import { ask } from './assistant.js';
import { checkEvidence } from './evidenceCheck.js';
import { reviewTasks } from './taskReview.js';

export const handler = makeResolver({
  assistant: ({ payload }) => ask(payload),
  checkEvidence: ({ payload }) => checkEvidence(payload),
  reviewTasks: ({ payload }) => reviewTasks(payload),
});
