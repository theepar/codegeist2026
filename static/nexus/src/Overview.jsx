import React from 'react';
import { Avatar, Coverage, Gauge, Icon, Num } from './ui.jsx';
import { ago, person } from './lib/format.js';

const prompts = [
  'What should I do next?',
  'Which requirements are most at risk?',
  'Which criteria still need evidence?',
];

function EmptyBoard({ open, goto }) {
  return (
    <section className="tile empty-board">
      <h2>No requirement is tracked in this scope</h2>
      <p>NEXUS lists Jira issues that carry the <code>nexus-requirement</code> label. Create a requirement, track an issue you already have, or let Copilot draft the first one.</p>
      <div className="row">
        <button type="button" className="btn btn-blue" onClick={() => open({ kind: 'new' })}>Create a requirement</button>
        <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track an existing issue</button>
        <button type="button" className="btn btn-ghost" onClick={() => goto('copilot')}>Ask Copilot to draft one</button>
      </div>
    </section>
  );
}

export function Overview({ rows, more, select, goto, ask, open }) {
  if (!rows.length) return <EmptyBoard open={open} goto={goto} />;

  const verified = rows.filter(r => r.verified).length;
  const ready = rows.filter(r => r.stage === 'Ready for review').length;
  const total = rows.reduce((n, r) => n + r.criteria.length, 0);
  const covered = rows.reduce((n, r) => n + r.covered, 0);
  const stale = rows.reduce((n, r) => n + r.stale, 0);
  const open_ = rows.length - verified - ready;
  const percent = Math.round((verified / rows.length) * 100);

  const chart = rows.slice(0, 7).map(r => ({
    key: r.issue.key,
    title: r.issue.fields.summary,
    value: r.criteria.length ? r.covered / r.criteria.length : 0,
    label: r.criteria.length ? r.covered + ' of ' + r.criteria.length : 'no criteria',
    caption: r.criteria.length ? r.covered + ' of ' + r.criteria.length + ' criteria have current evidence' : 'no acceptance criteria yet',
  }));

  const stages = Object.entries(rows.reduce((acc, r) => ({ ...acc, [r.stage]: (acc[r.stage] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
  const peak = Math.max(...stages.map(([, count]) => count));

  return (
    <div className="bento">
      <section className="tile tile-blue t-hero">
        <h2 className="display">Verification <span>overview</span></h2>
        <p className="tile-sub">Requirements with evidence you can open and a decision someone signed.</p>
        <dl className="trio">
          <div><dt>Verified</dt><dd>{verified}</dd></div>
          <div><dt>Ready</dt><dd>{ready}</dd></div>
          <div><dt>Open</dt><dd>{open_}</dd></div>
        </dl>
        <div className="gauge-wrap">
          <Gauge percent={percent} tone="dark" label={percent + ' percent of requirements verified'} />
          <div className="gauge-label"><small>{verified} of {rows.length} requirements</small><strong>{percent}%</strong><small>verified</small></div>
        </div>
      </section>

      <section className="tile t-k1"><h3>Criteria with evidence</h3><Num main={covered} rest={'/' + total} /></section>
      <section className="tile t-k2"><h3>Waiting for your review</h3><Num main={ready} unit={ready === 1 ? 'requirement' : 'requirements'} /></section>
      <section className="tile t-k3"><h3>Evidence to recheck</h3><Num main={stale} unit={stale === 1 ? 'result' : 'results'} /></section>

      <section className="tile t-chart">
        <header className="tile-head">
          <h3>Criteria with current evidence, per requirement</h3>
          <span className="muted small">{rows.length > 7 ? 'Latest 7 of ' + rows.length : rows.length + (rows.length === 1 ? ' requirement' : ' requirements')}</span>
        </header>
        <Coverage items={chart} onPick={select} />
      </section>

      <section className="tile tile-blue t-feed">
        <button type="button" className="tile-arrow" onClick={() => goto('requirements')} aria-label="Open all requirements"><Icon name="arrow" /></button>
        <h3 className="display-s">Recently <span>updated</span></h3>
        <ul className="feed">
          {rows.slice(0, 4).map(r => {
            const owner = person(r.issue);
            return (
              <li key={r.issue.key}>
                <button type="button" onClick={() => select(r.issue.key)}>
                  {owner ? <Avatar name={owner.name} /> : <span className="avatar avatar-empty" aria-label="Unassigned" />}
                  <span className="feed-text">
                    <b>{r.issue.fields.summary}</b>
                    <small>{r.issue.key} · {r.stage} · {ago(r.issue.fields.updated)}</small>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="tile t-mix">
        <header className="tile-head"><h3>Where requirements stand</h3></header>
        <ul className="mix">
          {stages.map(([name, count]) => (
            <li key={name}>
              <span>{name}</span>
              <svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
                <rect width="100" height="6" rx="3" className="mix-track" />
                <rect width={(count / peak) * 100} height="6" rx="3" className="mix-fill" />
              </svg>
              <b>{count}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="tile t-ai">
        <button type="button" className="tile-arrow tile-arrow-light" onClick={() => goto('copilot')} aria-label="Open Copilot"><Icon name="arrow" /></button>
        <h3><Icon name="compass" size={18} /> Ask NEXUS Copilot</h3>
        <ul className="prompts">
          {prompts.map(p => <li key={p}><button type="button" onClick={() => ask(p)}>{p}</button></li>)}
        </ul>
      </section>
    </div>
  );
}
