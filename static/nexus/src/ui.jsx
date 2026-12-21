import React from 'react';
import { router } from '@forge/bridge';
import { ArrowLeft } from '@phosphor-icons/react/ArrowLeft';
import { ArrowUpRight } from '@phosphor-icons/react/ArrowUpRight';
import { ArrowsClockwise } from '@phosphor-icons/react/ArrowsClockwise';
import { CaretDown } from '@phosphor-icons/react/CaretDown';
import { CaretRight } from '@phosphor-icons/react/CaretRight';
import { CaretUp } from '@phosphor-icons/react/CaretUp';
import { Check } from '@phosphor-icons/react/Check';
import { CheckCircle } from '@phosphor-icons/react/CheckCircle';
import { Clock } from '@phosphor-icons/react/Clock';
import { Compass } from '@phosphor-icons/react/Compass';
import { ExclamationMark } from '@phosphor-icons/react/ExclamationMark';
import { LinkSimple } from '@phosphor-icons/react/LinkSimple';
import { ListChecks } from '@phosphor-icons/react/ListChecks';
import { MagnifyingGlass } from '@phosphor-icons/react/MagnifyingGlass';
import { PaperPlaneTilt } from '@phosphor-icons/react/PaperPlaneTilt';
import { Plus } from '@phosphor-icons/react/Plus';
import { Rows } from '@phosphor-icons/react/Rows';
import { ShieldCheck } from '@phosphor-icons/react/ShieldCheck';
import { SidebarSimple } from '@phosphor-icons/react/SidebarSimple';
import { SlidersHorizontal } from '@phosphor-icons/react/SlidersHorizontal';
import { SquaresFour } from '@phosphor-icons/react/SquaresFour';
import { Trash } from '@phosphor-icons/react/Trash';
import { WarningCircle } from '@phosphor-icons/react/WarningCircle';
import { X } from '@phosphor-icons/react/X';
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
  <svg className="brand-mark" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M0 42L13 41.5L26 42H31.25V97H12A12 12 0 0 1 0 85ZM68.75 3H88A12 12 0 0 1 100 15V57.3L87 57.8L74 57.3H68.75Z" fill="#4598b6" />
    <path d="M0 15H27V42H0ZM73 57.3H100V85H73Z" fill="#0c4e5e" />
    <path d="M0 15A12 12 0 0 1 12 3H23.2A11 11 0 0 1 31.06 6.31L100 76.8V85A12 12 0 0 1 88 97H79.5A11 11 0 0 1 71.48 93.53L0 17.4Z" fill="#8eceea" />
  </svg>
);
