import React from 'react';
import { router } from '@forge/bridge';
import { ArrowUpRight, ArrowsClockwise, ListChecks, PaperPlaneTilt, Plus, Sparkle, SquaresFour } from '@phosphor-icons/react';

// Opens a Jira page or an external HTTPS address in a new browser tab.
// A plain <a href> does not work inside the Forge iframe, so we use the bridge router.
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

// Two-tone numeral: the main figure is dark and the unit or total is grey.
export function Num({ main, rest }) {
  return <span className="num"><b>{main}</b>{rest && <i>{rest}</i>}</span>;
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

// Half-circle gauge. pathLength=100 lets us draw any percentage with one dash value,
// and SVG attributes (not inline styles) stay compatible with Forge's CSP.
export function Gauge({ percent, label, tone = 'light' }) {
  const safe = Math.max(0, Math.min(100, percent));
  return (
    <svg className={'gauge gauge-' + tone} viewBox="0 0 200 108" role="img" aria-label={label}>
      <path d="M 12 100 A 88 88 0 0 1 188 100" pathLength="100" className="gauge-track" />
      <path d="M 12 100 A 88 88 0 0 1 188 100" pathLength="100" className="gauge-fill"
        strokeDasharray={safe + ' 100'} />
    </svg>
  );
}

// Bars drawn as SVG rects so heights come from attributes. A grey track shows the full
// target and the blue fill shows how much of it has current evidence.
export function Bars({ items, onPick }) {
  const width = 100 / Math.max(items.length, 1);
  return (
    <div className="bars-wrap">
      <svg className="bars" viewBox="0 0 100 60" preserveAspectRatio="none" role="img" aria-label="Evidence coverage by requirement">
        {items.map((item, i) => {
          const x = i * width + width * 0.14;
          const fill = item.value * 56;
          return (
            <g key={item.key} className="bar-group" onClick={() => onPick(item.key)}>
              <rect x={x} y={2} width={width * 0.72} height={56} rx="1.4" className="bar-track" />
              {fill > 0 && <rect x={x} y={58 - fill} width={width * 0.72} height={fill} rx="1.4" className="bar" />}
              <title>{item.key} · {item.caption}</title>
            </g>
          );
        })}
      </svg>
      <ol className="bar-labels">
        {items.map(item => <li key={item.key}><button type="button" onClick={() => onPick(item.key)}>{item.key.split('-')[1]}</button></li>)}
      </ol>
    </div>
  );
}

// Phosphor duotone icons (MIT, bundled, no CDN). Each name maps to one icon component.
const icons = {
  grid: SquaresFour, list: ListChecks, spark: Sparkle, arrow: ArrowUpRight,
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

// Row of small blocks showing covered criteria without needing inline width styles.
export function Segments({ done, total }) {
  if (!total) return null;
  return (
    <div className="segments" role="img" aria-label={done + ' of ' + total + ' criteria covered'}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? 'seg seg-on' : 'seg'} />)}
    </div>
  );
}
