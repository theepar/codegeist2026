import React, { useState } from 'react';
import { Ext, Pill, Ring, Tracker, plural, toneFor } from './ui.jsx';
import { outcomes } from './lib/trace.js';

// Navy overview panel: verified ring plus the three numbers a reviewer cares about.
function Hero({ rows }) {
  const verified = rows.filter(row => row.verified).length;
  const total = rows.reduce((sum, row) => sum + row.criteria.length, 0);
  const covered = rows.reduce((sum, row) => sum + row.covered, 0);
  const stale = rows.reduce((sum, row) => sum + row.stale, 0);
  const unlinked = rows.filter(row => !row.keys.length).length;
  const ready = rows.filter(row => row.stage === 'Ready for review').length;
  const stats = [
    { value: covered + '/' + total, label: 'criteria with current evidence', tone: 'cyan' },
    { value: ready, label: 'ready for your review', tone: 'cyan' },
    { value: stale, label: (stale === 1 ? 'result' : 'results') + ' to recheck', tone: stale ? 'amber' : 'cyan' },
    { value: unlinked, label: 'without linked work', tone: unlinked ? 'amber' : 'cyan' },
  ];
  return (
    <section className="hero" aria-label="Review progress">
      <Ring value={verified} total={rows.length} label={verified + ' of ' + rows.length + ' requirements verified'} />
      <div className="hero-copy">
        <h2>{verified} of {rows.length} requirements verified</h2>
        <p>Every pass is backed by evidence you can open and a decision someone signed.</p>
      </div>
      <dl className="stats">
        {stats.map(stat => (
          <div key={stat.label} className={'stat stat-' + stat.tone}>
            <dt>{stat.label}</dt><dd>{stat.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Requirement({ row, select }) {
  const progress = row.criteria.length ? row.covered + '/' + row.criteria.length + ' covered' : 'Criteria needed';
  return (
    <li className="card req">
      <button type="button" className="req-main" onClick={() => select(row.issue.key)}>
        <span className="req-head">
          <span className="key">{row.issue.key}</span>
          <Pill tone={toneFor(row)}>{row.stage}</Pill>
          {row.changed && <Pill tone="warn">Updated after work</Pill>}
        </span>
        <span className="req-title">{row.issue.fields.summary}</span>
        <span className="req-meta">
          {plural(row.work.length, 'linked issue', 'linked issues')} · {progress}
          {row.latest && ' · ' + (row.current ? 'Latest' : 'Earlier') + ': ' + outcomes[row.latest.decision]}
        </span>
      </button>
      <div className="req-side">
        <Tracker row={row} />
        <div className="chips">
          {row.work.slice(0, 2).map(w => (
            <Ext key={w.key} href={'/browse/' + w.key} className="chip">{w.key} · {w.fields.status.name}</Ext>
          ))}
          {!row.keys.length && <span className="chip chip-warn">No work linked</span>}
        </div>
      </div>
    </li>
  );
}

const guideSteps = [
  ['Define', 'Create a requirement or track an existing Jira issue. Add one acceptance criterion per line.'],
  ['Deliver', 'Link a delivery task. Finish the work and move the task to Done.'],
  ['Prove', 'Record what you observed for every criterion, with a link if you have one.'],
  ['Decide', 'Verify the requirement. Later changes reopen the review automatically.'],
];

export function Dashboard({ data, projects, project, changeProject, open, select, refresh }) {
  const [filter, setFilter] = useState('All');
  const { rows, more } = data;
  const [guide, setGuide] = useState(() => rows.every(row => !row.criteria.length));
  const groups = {
    All: rows,
    'Needs attention': rows.filter(row => !row.verified && row.stage !== 'Ready for review'),
    'Ready for review': rows.filter(row => row.stage === 'Ready for review'),
    Verified: rows.filter(row => row.verified),
  };
  return (
    <div className="stack">
      <div className="titlebar">
        <div>
          <h1>Requirements</h1>
          <p className="muted">{more ? 'Showing the latest 50. Pick a project to narrow the list.' :
            'Issues labelled nexus-requirement, most recently updated first.'}</p>
        </div>
        <div className="row">
          <label className="select-wrap">
            <span className="sr">Jira project</span>
            <select value={project} onChange={event => changeProject(event.target.value)}>
              <option value="">All projects</option>
              {projects.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-ghost" onClick={() => setGuide(!guide)} aria-expanded={guide}>
            {guide ? 'Hide guide' : 'How it works'}
          </button>
          <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track existing issue</button>
          <button type="button" className="btn btn-primary" onClick={() => open({ kind: 'new' })}>New requirement</button>
        </div>
      </div>

      {guide && (
        <ol className="guide">
          {guideSteps.map(([name, text], index) => (
            <li key={name}><span className="guide-n">{index + 1}</span><strong>{name}</strong><span>{text}</span></li>
          ))}
        </ol>
      )}

      {rows.length > 0 && <Hero rows={rows} />}

      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter requirements">
          {Object.entries(groups).map(([name, values]) => (
            <button key={name} type="button" className={'tab' + (name === filter ? ' tab-on' : '')}
              aria-pressed={name === filter} onClick={() => setFilter(name)}>
              {name}<span className="count">{values.length}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost" onClick={refresh}>Refresh</button>
      </div>

      {!rows.length ? (
        <div className="empty">
          <h2>No tracked requirements yet</h2>
          <p>Create one or track an existing Jira issue to begin collecting evidence.</p>
        </div>
      ) : groups[filter].length ? (
        <ul className="list">{groups[filter].map(row => <Requirement key={row.issue.key} row={row} select={select} />)}</ul>
      ) : <div className="empty"><p>No requirements match this filter.</p></div>}
    </div>
  );
}
