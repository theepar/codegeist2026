import React, { memo, useMemo, useState } from 'react';
import { ProgressBadge } from './ProgressRing.jsx';
import { ListHead, RequirementRow, useQueueGroups } from './RequirementList.jsx';
import { Avatar, Icon, Pill, toneFor, TraceMini } from './ui.jsx';
import { ago, person, plural } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { nextAction } from './lib/progress.js';
import { defaultQueues, notDone } from './lib/queues.js';

const guideSteps = [
  { tone: 'sky', name: 'Define', text: 'Create a requirement or track an existing Jira issue, one criterion per line.' },
  { tone: 'plain', name: 'Deliver', text: 'Link the delivery issues and move finished work to Done.' },
  { tone: 'yellow', name: 'Prove', text: 'Record what you observed for every criterion. The AI reads it and flags weak evidence.' },
  { tone: 'navy', name: 'Decide', text: 'Sign off. Later Jira changes send the evidence back for a recheck.' },
];

const MODE_KEY = 'nexus.requirements-view';
const fallbackQueues = [...defaultQueues, notDone];
const modes = [
  { id: 'cards', label: 'Cards', icon: 'grid' },
  { id: 'list', label: 'List', icon: 'rows' },
];

function useViewMode() {
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(MODE_KEY) === 'list' ? 'list' : 'cards';
    } catch {
      return 'cards';
    }
  });
  const change = next => {
    if (next === mode) return;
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

function useFilteredRows(rows, query) {
  const index = useMemo(() => rows.map(row => ({
    row,
    fields: [row.issue.key, row.issue.fields.summary, row.stage, row.issue.fields.assignee?.displayName, ...row.keys]
      .filter(Boolean).map(field => field.toLowerCase()),
  })), [rows]);
  const term = query.trim().toLowerCase();
  return useMemo(() => term
    ? index.filter(({ fields }) => fields.some(field => field.includes(term))).map(({ row }) => row)
    : rows, [index, term, rows]);
}

function QueueCards({ groups, active, total, pick }) {
  return (
    <div className="queue-cards" role="group" aria-label="Filter requirements">
      {groups.map(({ queue, items }) => {
        const count = items.length;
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
              <span className={'dot-' + (queue.color ?? 'blue')} style={{ transform: 'scaleX(' + count / total + ')' }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

const RequirementCard = memo(function RequirementCard({ row, select, openFor }) {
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
});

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

export function Requirements({ rows, more, select, open, openFor, queues, accountId, filter, setFilter, query, setQuery, editQueues }) {
  const [guide, setGuide] = useState(() => rows.length > 0 && rows.every(row => !row.criteria.length));

  const [mode, setMode] = useViewMode();
  const fallback = queues.some(queue => queue.id === filter) ? null : fallbackQueues.find(queue => queue.id === filter);
  const choices = useMemo(() => fallback ? [...queues, fallback] : queues, [queues, fallback]);
  const groups = useQueueGroups(rows, choices, accountId);
  const active = groups.find(group => group.queue.id === filter) ?? groups[0];
  const visible = useFilteredRows(active.items, query);

  if (!rows.length) return <NoTracked open={open} />;

  const clear = () => {
    setQuery('');
    setFilter('all');
  };

  return (
    <div className="page-stack">
      <QueueCards groups={groups} active={active.queue} total={rows.length} pick={setFilter} />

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
      {!visible.length && (
        <div className="empty-inline">
          <h2>No matching requirements</h2>
          <p>Nothing in this scope matches the current filter and search.</p>
          <button type="button" className="btn" onClick={clear}>Clear filter and search</button>
        </div>
      )}
      {more && <p className="list-foot">Showing the 50 most recently updated. Pick a Jira project to narrow the scope.</p>}
    </div>
  );
}
