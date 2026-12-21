import React from 'react';
import { router } from '@forge/bridge';
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowsClockwise,
  CaretDown,
  CaretRight,
  CaretUp,
  Check,
  CheckCircle,
  Clock,
  Compass,
  ExclamationMark,
  LinkSimple,
  ListChecks,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plus,
  Rows,
  ShieldCheck,
  SidebarSimple,
  SlidersHorizontal,
  SquaresFour,
  Trash,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { initials } from './lib/format.js';
import { detailedStations, stations } from './lib/progress.js';

export function Ext({ href, children, className = 'link', title }) {
  const handleClick = event => {
    event.preventDefault();
    router.open(href).catch(() => {});
  };
  return <a href={href} className={className} title={title} onClick={handleClick}>{children}</a>;
}

export function toneFor(row) {
  if (row.verified) return 'ok';
  if (row.stage === 'Ready for review') return 'info';
  if (['Needs follow-up', 'Recheck evidence', 'Check access', 'Check saved data'].includes(row.stage)) return 'warn';
  return 'neutral';
}

export const decisionTone = decision =>
  ({ verified: 'ok', 'needs-follow-up': 'warn' })[decision] ?? 'neutral';

export function Pill({ tone = 'neutral', subtle = false, children }) {
  return (
    <span className={'lozenge lozenge-' + tone + (subtle ? ' lozenge-subtle' : '')}>
      {children}
    </span>
  );
}

const nodeGlyphs = { done: 'tick', warn: 'bang' };

export function Node({ state, small = false }) {
  return (
    <span className={'node node-' + state + (small ? ' node-small' : '')} aria-hidden="true">
      {!small && nodeGlyphs[state] && <Icon name={nodeGlyphs[state]} size={14} weight="bold" />}
    </span>
  );
}

export function TraceLine({ row }) {
  return (
    <ol className="trace-line" aria-label="Trace progress">
      {detailedStations(row).map(station => (
        <li
          key={station.name}
          className={'station station-' + station.position + (station.minor ? ' step-minor' : '')}
        >
          <Node state={station.state} small={station.minor} />
          <span className="step-text">
            <span className="station-name">{station.name}</span>
            <span className="station-note">{station.note}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function TraceMini({ row }) {
  const list = stations(row);
  const label = list.map(station => station.name + ': ' + station.note).join(', ');
  return (
    <span className="trace-mini" role="img" aria-label={label} title={label}>
      {list.map(station => (
        <span key={station.name} className={'mini-stop station-' + station.position}>
          <Node state={station.state} small />
        </span>
      ))}
    </span>
  );
}

const avatarTones = ['av-blue', 'av-teal', 'av-green', 'av-purple', 'av-amber'];

function hashTone(name) {
  let sum = 0;
  const text = String(name ?? '');
  for (let i = 0; i < text.length; i += 1) sum = (sum * 31 + text.charCodeAt(i)) >>> 0;
  return avatarTones[sum % avatarTones.length];
}

export function Avatar({ name, size = 'md' }) {
  return (
    <span className={'avatar avatar-' + size + ' ' + hashTone(name)} title={name} role="img" aria-label={name}>
      {initials(name)}
    </span>
  );
}

const icons = {
  grid: SquaresFour,
  list: ListChecks,
  compass: Compass,
  arrow: ArrowUpRight,
  plus: Plus,
  refresh: ArrowsClockwise,
  send: PaperPlaneTilt,
  check: CheckCircle,
  warn: WarningCircle,
  clock: Clock,
  search: MagnifyingGlass,
  sidebar: SidebarSimple,
  caret: CaretRight,
  up: CaretUp,
  down: CaretDown,
  tick: Check,
  bang: ExclamationMark,
  back: ArrowLeft,
  link: LinkSimple,
  shield: ShieldCheck,
  close: X,
  sliders: SlidersHorizontal,
  trash: Trash,
  rows: Rows,
};

export function Icon({ name, size = 16, weight = 'regular' }) {
  const Glyph = icons[name] || SquaresFour;
  return <Glyph className={'icon icon-' + name} size={size} weight={weight} aria-hidden="true" />;
}

export const Logo = () => (
  <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="6" className="brand-bg" />
    <path d="M9.5 22.5V9.5L22.5 22.5V9.5" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="9.5" cy="9.5" r="2.1" fill="#ffffff" />
    <circle cx="22.5" cy="22.5" r="2.1" fill="#ffffff" />
    <circle cx="22.5" cy="9.5" r="2.1" fill="#edb943" />
  </svg>
);
