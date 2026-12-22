import React, { useState } from 'react';
import { ExportDialog } from './ExportDialog.jsx';
import { Pager, usePaging } from './Pager.jsx';
import { ProgressBadge } from './ProgressRing.jsx';
import { everything, ListHead, RequirementRow } from './RequirementList.jsx';
import { TraceGraph } from './TraceGraph.jsx';
import { Avatar, Icon, Pill, toneFor, TraceMini } from './ui.jsx';
import { ago, person, plural } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { byUrgency, nextAction } from './lib/progress.js';
import { defaultQueues, notDone, queueRows } from './lib/queues.js';
import { useCode } from './lib/useCode.js';

const guideSteps = [
  { tone: 'sky', name: 'Define', text: 'Create a requirement or track an existing Jira issue, one criterion per line.' },
  { tone: 'plain', name: 'Deliver', text: 'Link the delivery issues and move finished work to Done.' },
  { tone: 'yellow', name: 'Prove', text: 'Record what you observed for every criterion. The AI reads it and flags weak evidence.' },
  { tone: 'navy', name: 'Decide', text: 'Sign off. Later Jira changes send the evidence back for a recheck.' },
];

const MODE_KEY = 'nexus.requirements-view';
const modes = [
  { id: 'cards', label: 'Cards', icon: 'grid' },
  { id: 'list', label: 'List', icon: 'rows' },
  { id: 'map', label: 'Map', icon: 'map' },
];
const MAP_SIZE = 6;

function useViewMode() {
  const [mode, setMode] = useState(() => {
    try {
      return modes.find(item => item.id === localStorage.getItem(MODE_KEY))?.id ?? 'cards';
    } catch {
      return 'cards';
    }
  });
  const change = next => {
    smoothly('list', () => setMode(next));
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch (error) {
      console.warn('The view choice is kept for this visit only.', error);
    }
  };
  return [mode, change];
}

function ViewSwitch({ mode, change }) {
  return (
    <div className="view-switch" role="group" aria-label="View">
      {modes.map(item => (
        <button
          key={item.id}
          type="button"
          className={'btn btn-sm' + (item.id === mode ? ' view-on' : ' btn-subtle')}
          aria-pressed={item.id === mode}
          onClick={() => change(item.id)}
        >
          <Icon name={item.icon} size={14} />
          {item.label}
        </button>
      ))}
    </div>
  );
}

function matchesQuery(row, raw) {
  const query = raw.trim().toLowerCase();
  if (!query) return true;
  return [row.issue.key, row.issue.fields.summary, row.stage, person(row.issue)?.name, ...row.keys]
    .filter(Boolean)
    .some(text => text.toLowerCase().includes(query));
}

function QueueCards({ queues, active, rows, accountId, pick }) {
  return (
    <div className="queue-cards" role="group" aria-label="Filter requirements">
      {queues.map(queue => {
        const count = queueRows(queue, rows, accountId).length;
        const on = queue === active;
        return (
          <button
            key={queue.id}
            type="button"
            className={'queue-card' + (on ? ' queue-card-on' : '')}
            aria-pressed={on}
            onClick={() => pick(queue.id)}
          >
            <span className="queue-card-name">{queue.name}</span>
            <strong>{count}</strong>
            <span className="queue-card-bar" aria-hidden="true">
              <span className={'dot-' + (queue.color ?? 'blue')} style={{ transform: 'scaleX(' + count / rows.length + ')' }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

function RequirementCard({ row, select, openFor }) {
  const { issue } = row;
  const owner = person(issue);
  const next = nextAction(row);
  return (
    <li className="req-card" style={{ '--row-name': 'req-' + issue.key }}>
      <div className="req-card-head">
        <ProgressBadge row={row} />
        <div className="req-card-tags">
          <span className="mono">{issue.key}</span>
          <Pill tone={toneFor(row)}>{row.stage}</Pill>
        </div>
      </div>
      <div>
        <button type="button" className="row-btn" onClick={() => select(issue.key)}>{issue.fields.summary}</button>
        <p className="req-card-next">{next.text}</p>
        {row.changed && <p className="ledger-note text-warn">Edited after its work</p>}
      </div>
      <TraceMini row={row} />
      <div className="req-card-foot">
        <span className="req-owner">
          {owner && <Avatar name={owner.name} size="sm" />}
          <span>{owner ? owner.short : 'Unassigned'}, {ago(issue.fields.updated)}</span>
        </span>
        {next.action && !row.verified
          ? <button type="button" className="btn btn-sm" onClick={() => openFor(issue.key, next.action)}>{next.label}</button>
          : <button type="button" className="btn btn-sm" onClick={() => select(issue.key)}>Open trace</button>}
      </div>
    </li>
  );
}

function Guide() {
  return (
    <ol className="guide" aria-label="How a requirement moves">
      {guideSteps.map(step => (
        <li key={step.name} className={'stat-' + step.tone}>
          <strong>{step.name}</strong>
          <span>{step.text}</span>
        </li>
      ))}
    </ol>
  );
}

function NoTracked({ open }) {
  return (
    <div className="empty-state">
      <h2>No requirements tracked here yet</h2>
      <p>Jira issues with the <code>nexus-requirement</code> label appear in this list.</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => open({ kind: 'new' })}>Create requirement</button>
        <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track existing issue</button>
      </div>
    </div>
  );
}

function RequirementMap({ rows, accountId, select }) {
  const paging = usePaging(rows, MAP_SIZE);
  const code = useCode(paging.shown, Boolean(accountId));
  return (
    <section className="card" aria-label="Requirement map">
      <header className="section-head">
        <p className="section-note">Follow a requirement to its criteria, tasks and pull requests. Point at a box to see what it reaches.</p>
        <Pager label="the map" paging={paging} />
      </header>
      <TraceGraph rows={paging.shown} code={code} select={select} />
    </section>
  );
}

export function Requirements({ rows, more, select, open, openFor, queues, accountId, filter, setFilter, query, setQuery, editQueues }) {
  const [guide, setGuide] = useState(() => rows.length > 0 && rows.every(row => !row.criteria.length));

  const [mode, setMode] = useViewMode();
  const [exporting, setExporting] = useState(false);

  if (!rows.length) return <NoTracked open={open} />;

  const saved = [everything, ...queues];
  const active = saved.find(queue => queue.id === filter) ?? [...defaultQueues, notDone].find(queue => queue.id === filter) ?? everything;
  const cards = saved.includes(active) ? saved : [...saved, active];
  const visible = byUrgency(queueRows(active, rows, accountId).filter(row => matchesQuery(row, query)));

  const clear = () => {
    setQuery('');
    setFilter('all');
  };

  return (
    <div className="page-stack">
      <QueueCards queues={cards} active={active} rows={rows} accountId={accountId} pick={setFilter} />

      <div>
        <div className="board-head">
          <p className="section-note">
            {plural(visible.length, 'requirement', 'requirements')}{query.trim() && ' matching "' + query.trim() + '"'}
          </p>
          <div className="row">
            <ViewSwitch mode={mode} change={setMode} />
            <button type="button" className="btn btn-sm btn-subtle" onClick={() => setGuide(shown => !shown)} aria-expanded={guide}>
              {guide ? 'Hide guide' : 'How it works'}
            </button>
            <button type="button" className="btn btn-sm" disabled={!accountId} onClick={editQueues}>
              <Icon name="sliders" size={14} />
              Customize queues
            </button>
            <button type="button" className="btn btn-sm" disabled={!visible.length} onClick={() => setExporting(true)}>
              Export CSV
            </button>
          </div>
        </div>
        <div className={'reveal' + (guide ? ' reveal-open' : '')} aria-hidden={!guide}>
          <div><Guide /></div>
        </div>
      </div>

      {visible.length > 0 && mode === 'list' && (
        <section className="card" aria-label="Requirement list">
          <ListHead />
          <ul className="req-list">
            {visible.map(row => <RequirementRow key={row.issue.key} row={row} select={select} />)}
          </ul>
        </section>
      )}
      {visible.length > 0 && mode === 'cards' && (
        <ul className="board">
          {visible.map(row => <RequirementCard key={row.issue.key} row={row} select={select} openFor={openFor} />)}
        </ul>
      )}
      {visible.length > 0 && mode === 'map' && <RequirementMap rows={visible} accountId={accountId} select={select} />}
      {!visible.length && (
        <div className="empty-inline">
          <h2>No matching requirements</h2>
          <p>Nothing in this scope matches the current filter and search.</p>
          <button type="button" className="btn" onClick={clear}>Clear filter and search</button>
        </div>
      )}
      {more && <p className="list-foot">Showing the 50 most recently updated. Pick a Jira project to narrow the scope.</p>}
      {exporting && <ExportDialog rows={visible} more={more} close={() => setExporting(false)} />}
    </div>
  );
}
