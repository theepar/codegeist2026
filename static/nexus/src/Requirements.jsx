import React, { useState } from 'react';
import { Avatar, Ext, Pill, Tracker, plural, toneFor } from './ui.jsx';
import { ago, person } from './lib/format.js';
import { outcomes } from './lib/trace.js';

function Row({ row, select }) {
  const owner = person(row.issue);
  const priority = row.issue.fields.priority?.name;
  const progress = row.criteria.length ? row.covered + '/' + row.criteria.length + ' covered' : 'Criteria needed';
  return (
    <li className="tile req">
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
        <span className="req-owner">
          {owner ? <><Avatar name={owner.name} />{owner.name}</> : 'Unassigned'}
          {priority && <span className="muted"> · {priority}</span>}
          <span className="muted"> · updated {ago(row.issue.fields.updated)}</span>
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

export function Requirements({ rows, more, select, open }) {
  const [filter, setFilter] = useState('All');
  const [guide, setGuide] = useState(() => rows.every(row => !row.criteria.length));
  const groups = {
    All: rows,
    'Needs attention': rows.filter(row => !row.verified && row.stage !== 'Ready for review'),
    'Ready for review': rows.filter(row => row.stage === 'Ready for review'),
    Verified: rows.filter(row => row.verified),
  };
  return (
    <div className="stack">
      <div className="row row-between">
        <div className="tabs" role="group" aria-label="Filter requirements">
          {Object.entries(groups).map(([name, values]) => (
            <button key={name} type="button" className={'tab' + (name === filter ? ' tab-on' : '')}
              aria-pressed={name === filter} onClick={() => setFilter(name)}>
              {name}<span className="count">{values.length}</span>
            </button>
          ))}
        </div>
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={() => setGuide(!guide)} aria-expanded={guide}>
            {guide ? 'Hide guide' : 'How it works'}
          </button>
          <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track existing issue</button>
        </div>
      </div>
      <p className="muted small">{more ? 'Showing the latest 50. Pick a project to narrow the list.' :
        'Issues labelled nexus-requirement, most recently updated first.'}</p>
      {guide && (
        <ol className="guide">
          {guideSteps.map(([name, text], index) => (
            <li key={name} className="tile"><span className="guide-n">{index + 1}</span><strong>{name}</strong><span>{text}</span></li>
          ))}
        </ol>
      )}
      {!rows.length ? (
        <div className="empty tile"><h2>No requirement is tracked in this scope</h2>
          <p>Only issues with the nexus-requirement label appear here. Create one or track an issue you already have.</p>
          <div className="row row-center">
            <button type="button" className="btn btn-blue" onClick={() => open({ kind: 'new' })}>Create a requirement</button>
            <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track an existing issue</button>
          </div></div>
      ) : groups[filter].length ? (
        <ul className="list">{groups[filter].map(row => <Row key={row.issue.key} row={row} select={select} />)}</ul>
      ) : <div className="empty tile"><p>No requirements match this filter.</p></div>}
    </div>
  );
}
