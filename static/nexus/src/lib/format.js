export function initials(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts.at(-1)[0] : '')).toUpperCase();
}

export function ago(value, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - Date.parse(value)) / 60000));
  if (!Number.isFinite(minutes)) return '';
  if (minutes < 1) return 'just now';
  if (minutes < 60) return minutes + ' min ago';
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + ' h ago';
  const days = Math.round(hours / 24);
  if (days < 30) return days + ' d ago';
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function person(issue) {
  const user = issue.fields.assignee;
  return user ? { name: user.displayName, short: user.displayName.split(' ')[0] } : null;
}

export const plural = (count, one, many) => count + ' ' + (count === 1 ? one : many);

const blockNodes = new Set(['paragraph', 'heading', 'codeBlock', 'tableRow', 'taskItem']);

export function adfText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'hardBreak') return '\n';
  if (node.attrs?.text) return node.attrs.text;
  const text = (node.content ?? []).map(adfText).join('');
  return blockNodes.has(node.type) ? text + '\n' : text;
}

export const isOpenComment = comment => !comment.visibility && comment.jsdPublic !== false;

export function stamp(value, now = Date.now()) {
  const date = new Date(value);
  if (date.toDateString() !== new Date(now).toDateString()) return when(value);
  return 'Today, ' + date.toLocaleTimeString(undefined, { timeStyle: 'short' });
}

export const when = value => new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
