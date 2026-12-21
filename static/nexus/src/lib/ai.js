import { invoke } from '@forge/bridge';
import { adfText } from './jira.js';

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

export async function askCopilot(question, history, rows) {
  const result = await invoke('copilot', { question, history, digest: digest(rows) });
  return { reply: result.reply, actions: result.actions ?? [] };
}

export function auditPayload(row) {
  return {
    key: row.issue.key,
    summary: row.issue.fields.summary,
    items: row.criteria.flatMap((criterion, index) => {
      if (!criterion.proof) return [];
      const work = row.work.find(item => item.key === criterion.proof.work);
      return [{
        index,
        criterion: criterion.text,
        note: criterion.proof.note,
        linkHost: criterion.proof.url ? criterion.proof.url.split('/')[2] : null,
        work: work ? { key: work.key, summary: work.fields.summary, status: work.fields.status.name } : null,
      }];
    }),
  };
}

export async function auditEvidence(row) {
  const result = await invoke('audit', auditPayload(row));
  return result.verdicts ?? [];
}

export function taskReviewPayload(row, detailsByKey) {
  return {
    key: row.issue.key,
    summary: row.issue.fields.summary,
    description: adfText(row.issue.fields.description).replace(/\s+/g, ' ').trim().slice(0, 800),
    criteria: row.criteria.map(c => c.text),
    tasks: row.work.slice(0, 10).map(w => {
      const extra = detailsByKey?.get(w.key);
      return {
        key: w.key,
        summary: extra?.summary ?? w.fields.summary,
        status: extra?.status ?? w.fields.status.name,
        description: extra?.description ?? '',
        comments: extra?.comments ?? [],
      };
    }),
  };
}

export async function reviewDeliveryTasks(row, detailsByKey) {
  const result = await invoke('reviewTasks', taskReviewPayload(row, detailsByKey));
  return result.reviews ?? [];
}
