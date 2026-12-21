import { attachProof, decide, inspect, LABEL, newTrace, TRACE_KEY } from '../../static/nexus/src/lib/trace.js';

export const people = [
  { accountId: 'me', displayName: 'Amira Hassan' },
  { accountId: 'jonas', displayName: 'Jonas Lindqvist' },
];

const HOUR = 3600000;
const base = Math.floor(Date.now() / 86400000) * 86400000;
const hoursAgo = hours => new Date(base - hours * HOUR).toISOString();
const categories = { Done: 'done', 'To Do': 'new' };
const statusOf = name => ({ id: name, name, statusCategory: { key: categories[name] ?? 'indeterminate' } });
const text = value => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }] });

const broken = [
  { summary: 'Usage limits send a warning email', criteria: ['A warning arrives at 80 percent usage'], hidden: true },
  { summary: 'Coupons apply to the first invoice', criteria: ['A coupon lowers the first invoice only'], unreadable: true },
];

export function buildIssues(samples) {
  const tasks = new Map();
  const requirements = [...samples, ...broken].map((sample, index) => {
    const key = 'PAY-' + (101 + index);
    const taskKeys = (sample.tasks ?? []).map((task, position) => {
      const taskKey = 'PAY-' + (201 + index * 5 + position);
      tasks.set(taskKey, {
        id: taskKey,
        key: taskKey,
        comments: task.comments,
        fields: {
          summary: task.summary, description: text(task.description), status: statusOf(task.status), updated: hoursAgo(30),
          labels: [], creator: people[0], assignee: people[position % 2],
        },
      });
      return taskKey;
    });
    if (sample.hidden) taskKeys.push('SECRET-1');
    const issue = {
      id: String(10000 + index),
      key,
      fields: {
        summary: sample.summary, description: null, status: statusOf(sample.decision?.kind === 'verified' ? 'Done' : 'In Progress'),
        updated: hoursAgo(31 + index), project: { key: 'PAY' }, labels: [LABEL],
        assignee: people[sample.owner] ?? null, priority: { name: sample.priority ?? 'Medium' },
        issuelinks: taskKeys.map(taskKey => ({ outwardIssue: { key: taskKey, id: '1' } })),
      },
      properties: sample.criteria.length ? { [TRACE_KEY]: sample.unreadable ? { version: 9 } : newTrace(sample.criteria.join('\n')) } : {},
    };
    for (const { criterion, task, note } of sample.evidence ?? []) {
      issue.properties[TRACE_KEY] = attachProof(inspect(issue, tasks), criterion, taskKeys[task], note, '');
    }
    if (sample.decision) {
      issue.properties[TRACE_KEY] = decide(inspect(issue, tasks), sample.decision.kind, sample.decision.reason, people[index % 2]);
    }
    if (sample.changeAfter) {
      const task = tasks.get(taskKeys[sample.changeAfter.task]);
      task.comments = [...task.comments, sample.changeAfter.comment];
      task.fields.updated = hoursAgo(2);
    }
    return issue;
  });
  return { requirements, tasks, rows: requirements.map(issue => inspect(issue, tasks)) };
}
