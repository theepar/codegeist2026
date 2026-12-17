import { makeResolver } from '@forge/resolver';
import { ask } from './copilot.js';

// The Custom UI calls this with invoke('copilot', {...}).
// The resolver only reads the digest the browser sends. It never calls Jira,
// so the AI cannot read or change anything the signed-in user did not already load.
// makeResolver is a named export, which avoids default-import problems in an ES module project.
export const handler = makeResolver({
  copilot: ({ payload }) => ask(payload),
});
