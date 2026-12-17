import { makeResolver } from '@forge/resolver';
import { ask } from './copilot.js';

export const handler = makeResolver({
  copilot: ({ payload }) => ask(payload),
});
