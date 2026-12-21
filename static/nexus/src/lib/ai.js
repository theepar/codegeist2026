import { callBackend } from './backend.js';
import { cleanFlags } from './chatData.js';

const FALLBACK = 'The AI service did not answer. Try again in a moment.';
export const callAi = (name, payload) => callBackend(name, payload, FALLBACK);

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
