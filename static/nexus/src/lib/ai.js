import { invoke } from '@forge/bridge';
import { cleanFlags } from './chatData.js';

const FALLBACK = 'The AI service did not answer. Try again in a moment.';
const wrapper = /^(?:There was an error invoking the function\s*-?\s*|Error:\s*)+/i;

export async function callAi(name, payload) {
  let result;
  try {
    result = await invoke(name, payload);
  } catch (error) {
    console.error('AI call failed: ' + name, error);
    const message = String(error?.message ?? '').replace(wrapper, '').trim();
    throw new Error(message && message.length <= 200 && !/timed? ?out/i.test(message) ? message : FALLBACK);
  }
  if (!result || typeof result !== 'object') throw new Error(FALLBACK);
  return result;
}

export function digest(rows) {
  return rows.slice(0, 40).map(row => ({
    key: row.issue.key,
    summary: row.issue.fields.summary,
    stage: row.stage,
    covered: row.covered,
    criteria: row.criteria.map(c => ({ text: c.text, status: c.status })),
    work: row.work.map(w => ({ key: w.key, summary: w.fields.summary, status: w.fields.status.name })),
    latestDecision: row.latest?.decision ?? null,
  }));
}

export async function askAssistant(question, history, rows) {
  const result = await callAi('assistant', { question, history, digest: digest(rows) });
  return { reply: result.reply, actions: result.actions ?? [], flags: cleanFlags(result.flags) };
}
