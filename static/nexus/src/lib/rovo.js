import { rovo } from '@forge/bridge';

const agent = { type: 'forge', agentKey: 'nexus-agent', agentName: 'NEXUS Release Reviewer' };

export const agentAvailable = () => rovo.isEnabled().catch(error => {
  console.warn('Rovo is not available on this site.', error);
  return false;
});

export const askAgent = prompt => rovo.open({ ...agent, prompt });
