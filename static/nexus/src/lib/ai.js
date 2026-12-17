import { invoke } from '@forge/bridge';

// Reduces each requirement to the few facts the AI needs. Descriptions and evidence notes
// are not sent, which keeps the prompt small and limits what leaves the browser.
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

// Calls the Forge resolver in src/index.js, which talks to Claude through Forge LLMs.
export async function askCopilot(question, history, rows) {
  const result = await invoke('copilot', { question, history, digest: digest(rows) });
  return { reply: result.reply, actions: result.actions ?? [] };
}
