import React from 'react';
import { router } from '@forge/bridge';

// Opens a Jira page or an external HTTPS address in a new browser tab.
// A plain <a href> does not work inside the Forge iframe, so we use the bridge router.
export function Ext({ href, children, className = 'link' }) {
  const open = event => {
    event.preventDefault();
    router.open(href).catch(() => {});
  };
  return <a href={href} className={className} onClick={open}>{children}</a>;
}

// Maps a requirement stage (see trace.js) to a colour tone used by the pill styles.
export function toneFor(row) {
  if (row.verified) return 'ok';
  if (row.stage === 'Ready for review') return 'info';
  if (['Needs follow-up', 'Recheck evidence', 'Check access', 'Check saved data'].includes(row.stage)) return 'warn';
  return 'neutral';
}

export function Pill({ tone = 'neutral', children }) {
  return <span className={'pill pill-' + tone}>{children}</span>;
}

// The four checkpoints every requirement must pass: criteria -> work -> evidence -> review.
export function steps(row) {
  const workLoaded = row.keys.length > 0 && row.keys.length === row.work.length;
  return [
    { name: 'Criteria', state: row.criteria.length ? 'done' : 'todo' },
    { name: 'Work', state: !workLoaded ? 'todo' : row.openWork.length ? 'doing' : 'done' },
    { name: 'Evidence', state: row.stale ? 'warn' : row.criteria.length && row.covered === row.criteria.length ? 'done' : row.covered ? 'doing' : 'todo' },
    { name: 'Review', state: row.verified ? 'done' : row.complete && row.stage === 'Ready for review' ? 'doing' : 'todo' },
  ];
}

// Compact or full-size progress tracker drawn as connected nodes (mirrors the NEXUS logo).
export function Tracker({ row, large = false }) {
  return (
    <ol className={'tracker' + (large ? ' tracker-large' : '')} aria-label="Requirement progress">
      {steps(row).map(step => (
        <li key={step.name} className={'node node-' + step.state}>
          <span className="dot" aria-hidden="true" />
          <span className="node-name">{step.name}<span className="sr"> – {step.state}</span></span>
        </li>
      ))}
    </ol>
  );
}

// Circular progress ring. SVG attributes (not inline styles) keep this safe under Forge's CSP.
export function Ring({ value, total, label }) {
  const radius = 52;
  const length = 2 * Math.PI * radius;
  const share = total ? value / total : 0;
  return (
    <svg className="ring" viewBox="0 0 120 120" role="img" aria-label={label}>
      <circle cx="60" cy="60" r={radius} className="ring-track" />
      <circle cx="60" cy="60" r={radius} className="ring-fill" strokeDasharray={length}
        strokeDashoffset={length * (1 - share)} transform="rotate(-90 60 60)" />
      <text x="60" y="58" className="ring-value">{Math.round(share * 100)}%</text>
      <text x="60" y="78" className="ring-caption">verified</text>
    </svg>
  );
}

// Row of small blocks showing covered criteria without needing inline width styles.
export function Segments({ done, total }) {
  if (!total) return null;
  return (
    <div className="segments" role="img" aria-label={done + ' of ' + total + ' criteria covered'}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? 'seg seg-on' : 'seg'} />)}
    </div>
  );
}

export const Logo = () => (
  <svg className="logo" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M10 38V12m0 0 28 26V12" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="12" r="4.5" fill="#00d9f5" /><circle cx="24" cy="25" r="4.5" fill="#00d9f5" />
    <circle cx="38" cy="38" r="4.5" fill="#00d9f5" /><circle cx="38" cy="12" r="3.5" fill="#ffa50f" />
  </svg>
);

export const plural = (count, one, many) => count + ' ' + (count === 1 ? one : many);
