import { callBackend } from './backend.js';
import { cleanFlags } from './chatData.js';

const FALLBACK = 'The AI service did not answer. Try again in a moment.';
export const callAi = (name, payload) => callBackend(name, payload, FALLBACK);

export async function askAssistant(question, history, project, openKey) {
  const result = await callAi('assistant', { question, history, project, openKey });
  return { reply: result.reply, actions: result.actions ?? [], flags: cleanFlags(result.flags) };
}
