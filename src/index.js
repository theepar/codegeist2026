import Resolver from '@forge/resolver';
import { ask } from './copilot.js';

// The Custom UI calls this with invoke('copilot', {...}).
// The resolver only reads the digest the browser sends. It never calls Jira,
// so the AI cannot read or change anything the signed-in user did not already load.
const resolver = new Resolver();
resolver.define('copilot', ({ payload }) => ask(payload));

export const handler = resolver.getDefinitions();
