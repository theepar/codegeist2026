import { makeResolver } from '@forge/resolver';
import { ask } from './copilot.js';
import { audit } from './audit.js';

export const handler = makeResolver({
  copilot: ({ payload }) => ask(payload),
  audit: ({ payload }) => audit(payload),
});
