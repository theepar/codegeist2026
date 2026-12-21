import { callBackend } from './backend.js';
import { cleanFlags } from './chatData.js';
import { digest } from './digest.js';

const FALLBACK = 'The AI service did not answer. Try again in a moment.';
export const callAi = (name, payload) => callBackend(name, payload, FALLBACK);

export async function askAssistant(question, history, rows) {
  const result = await callAi('assistant', { question, history, digest: digest(rows) });
  return { reply: result.reply, actions: result.actions ?? [], flags: cleanFlags(result.flags) };
}
