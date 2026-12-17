import React from 'react';
import { router } from '@forge/bridge';
import { ArrowUpRight, ArrowsClockwise, Compass, ListChecks, PaperPlaneTilt, Plus, SquaresFour } from '@phosphor-icons/react';
import { initials } from './lib/format.js';

export function Ext({ href, children, className = 'link' }) {
  const open = event => {
    event.preventDefault();
    router.open(href).catch(() => {});
  };
  return <a href={href} className={className} onClick={open}>{children}</a>;
}

export function toneFor(row) {
  if (row.verified) return 'ok';
  if (row.stage === 'Ready for review') return 'info';
  if (['Needs follow-up', 'Recheck evidence', 'Check access', 'Check saved data'].includes(row.stage)) return 'warn';
  return 'neutral';
}

export function Pill({ tone = 'neutral', children }) {
  return <span className={'pill pill-' + tone}>{children}</span>;
}

export function Num({ main, rest, unit }) {
  return <span className="num"><b>{main}</b>{rest && <i>{rest}</i>}{unit && <small>{unit}</small>}</span>;
}

export function steps(row) {
  const workLoaded = row.keys.length > 0 && row.keys.length === row.work.length;
  return [
    { name: 'Criteria', state: row.criteria.length ? 'done' : 'todo' },
    { name: 'Work', state: !workLoaded ? 'todo' : row.openWork.length ? 'doing' : 'done' },
    { name: 'Evidence', state: row.stale ? 'warn' : row.criteria.length && row.covered === row.criteria.length ? 'done' : row.covered ? 'doing' : 'todo' },
    { name: 'Review', state: row.verified ? 'done' : row.complete && row.stage === 'Ready for review' ? 'doing' : 'todo' },
  ];
}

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

export function Gauge({ percent, label, tone = 'light' }) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <svg className={'gauge gauge-' + tone} viewBox="0 0 200 108" role="img" aria-label={label}>
      <path d="M 12 100 A 88 88 0 0 1 188 100" pathLength="100" className="gauge-track" />
      {safe > 0 && (
        <path d="M 12 100 A 88 88 0 0 1 188 100" pathLength="100" className="gauge-fill"
          strokeDasharray={safe + ' 100'} />
      )}
    </svg>
  );
}

export function Coverage({ items, onPick }) {
  return (
    <div className="coverage-list">
      <ul>
        {items.map(item => (
          <li key={item.key}>
            <button type="button" onClick={() => onPick(item.key)} aria-label={item.key + ': ' + item.caption}>
              <span className="cov-key">{item.key}</span>
              <span className="cov-title">{item.title}</span>
              <svg className="cov-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                <rect width="100" height="8" rx="4" className="cov-track" />
                {item.value > 0 && <rect width={Math.max(item.value * 100, 6)} height="8" rx="4" className="cov-fill" />}
              </svg>
              <span className="cov-value">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
      <table className="sr">
        <caption>Criteria with current evidence per requirement</caption>
        <thead><tr><th>Requirement</th><th>Evidence</th></tr></thead>
        <tbody>{items.map(item => <tr key={item.key}><td>{item.key}</td><td>{item.caption}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function Avatar({ name, large = false }) {
  return <span className={'avatar' + (large ? ' avatar-lg' : '')} title={name} role="img" aria-label={name}>{initials(name)}</span>;
}

const icons = {
  grid: SquaresFour, list: ListChecks, compass: Compass, arrow: ArrowUpRight,
  plus: Plus, refresh: ArrowsClockwise, send: PaperPlaneTilt,
};

export function Icon({ name, size = 20, weight = 'duotone' }) {
  const Glyph = icons[name];
  return <Glyph className={'icon icon-' + name} size={size} weight={weight} aria-hidden="true" />;
}

export const Logo = () => (
  <svg className="logo" viewBox="0 0 48 48" aria-hidden="true">
    <path d="M10 38V12m0 0 28 26V12" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="12" r="4.5" fill="#00d9f5" /><circle cx="24" cy="25" r="4.5" fill="#00d9f5" />
    <circle cx="38" cy="38" r="4.5" fill="#00d9f5" /><circle cx="38" cy="12" r="3.5" fill="#ffa50f" />
  </svg>
);

export const plural = (count, one, many) => count + ' ' + (count === 1 ? one : many);

export function Segments({ done, total }) {
  if (!total) return null;
  return (
    <div className="segments" role="img" aria-label={done + ' of ' + total + ' criteria covered'}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? 'seg seg-on' : 'seg'} />)}
    </div>
  );
}
