import React from 'react';
import { Ext } from './ui.jsx';

const inlinePattern = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|\b[A-Z][A-Z0-9_]*-\d+\b)/g;
const bullet = /^\s*[-*•]\s+/;
const numbered = /^\s*\d+[.)]\s+/;
const heading = /^\s*#{1,6}\s+/;

export function Inline({ text, tracked, issues, select }) {
  return String(text ?? '').split(inlinePattern).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index}><Inline text={part.slice(2, -2)} tracked={tracked} issues={issues} select={select} /></strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={index}>{part.slice(1, -1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(/);
    if (link) return link[1];
    if (tracked?.has(part)) {
      return <button key={index} type="button" className="key-btn" onClick={() => select(part)}>{part}</button>;
    }
    if (issues?.has(part)) return <Ext key={index} href={'/browse/' + part} className="key-link" title="Open in Jira">{part}</Ext>;
    return part;
  });
}

const kindOf = line => (bullet.test(line) ? 'ul' : numbered.test(line) ? 'ol' : heading.test(line) ? 'heading' : 'p');

function toBlocks(text) {
  const blocks = [];
  let open = false;
  for (const line of String(text ?? '').split('\n')) {
    if (!line.trim()) {
      open = false;
      continue;
    }
    const kind = kindOf(line);
    const content = line.replace({ ul: bullet, ol: numbered, heading }[kind] ?? /^\s+/, '').trim();
    const last = blocks.at(-1);
    const joins = kind !== 'heading' && last?.kind === kind && (open || kind !== 'p');
    if (joins) last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
    open = true;
  }
  return blocks;
}

export function RichText({ text, ...links }) {
  return (
    <div className="rich">
      {toBlocks(text).map(({ kind, lines }, index) => {
        if (kind === 'p') return <p key={index}><Inline text={lines.join(' ')} {...links} /></p>;
        if (kind === 'heading') return <p key={index}><strong><Inline text={lines[0]} {...links} /></strong></p>;
        const List = kind;
        return <List key={index}>{lines.map((line, item) => <li key={item}><Inline text={line} {...links} /></li>)}</List>;
      })}
    </div>
  );
}
