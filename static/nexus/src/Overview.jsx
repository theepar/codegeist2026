import React from 'react';
import { Bars, Gauge, Icon, Num, plural } from './ui.jsx';

const prompts = [
  'What should I do next?',
  'Which requirements are most at risk?',
  'Draft acceptance criteria for a password reset flow',
];

// Bento overview. Each tile answers one question a reviewer asks first.
export function Overview({ rows, more, select, goto, ask }) {
  const verified = rows.filter(r => r.verified).length;
  const ready = rows.filter(r => r.stage === 'Ready for review');
  const total = rows.reduce((n, r) => n + r.criteria.length, 0);
  const covered = rows.reduce((n, r) => n + r.covered, 0);
  const stale = rows.reduce((n, r) => n + r.stale, 0);
  const blocked = rows.filter(r => !r.verified && r.stage !== 'Ready for review').length;
  const percent = rows.length ? Math.round((verified / rows.length) * 100) : 0;

  // One bar per requirement: blue is the share of criteria that have current evidence.
  const chart = rows.slice(0, 14).map(r => ({
    key: r.issue.key, value: r.criteria.length ? r.covered / r.criteria.length : 0,
    caption: r.criteria.length ? r.covered + '/' + r.criteria.length + ' criteria covered' : 'no criteria yet',
  }));

  const stages = Object.entries(rows.reduce((acc, r) => ({ ...acc, [r.stage]: (acc[r.stage] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="bento">
      <section className="tile tile-blue t-hero">
        <button type="button" className="tile-arrow" onClick={() => goto('requirements')} aria-label="Open requirements"><Icon name="arrow" /></button>
        <h2 className="display">Verification <span>overview</span></h2>
        <p className="tile-sub">Which requirements have proof you can open and a decision someone signed.</p>
        <dl className="trio">
          <div><dt><i className="led led-white" />Verified</dt><dd>{verified}</dd></div>
          <div><dt><i className="led led-soft" />Ready</dt><dd>{ready.length}</dd></div>
          <div><dt><i className="led led-dim" />Open</dt><dd>{blocked}</dd></div>
        </dl>
        <div className="gauge-wrap">
          <Gauge percent={percent} tone="dark" label={percent + ' percent of requirements verified'} />
          <div className="gauge-label"><small>{verified} of {rows.length} requirements</small><strong>{percent}%</strong><small>verified</small></div>
        </div>
      </section>

      <section className="tile t-k1"><h3>Criteria covered</h3><Num main={covered} rest={'/' + total} /></section>
      <section className="tile t-k2"><h3>Ready for review</h3><Num main={ready.length} rest={ready.length === 1 ? ' item' : ' items'} /></section>
      <section className="tile t-k3"><h3>Need a recheck</h3><Num main={stale} rest={stale === 1 ? ' result' : ' results'} /></section>

      <section className="tile t-chart">
        <header className="tile-head"><h3>Evidence coverage by requirement</h3>
          <span className="muted small">{more ? 'Latest 50' : plural(rows.length, 'requirement', 'requirements')} · issue number below each bar</span></header>
        <Bars items={chart} onPick={select} />
      </section>

      <section className="tile tile-blue t-feed">
        <button type="button" className="tile-arrow" onClick={() => goto('requirements')} aria-label="Open all requirements"><Icon name="arrow" /></button>
        <h3 className="display-s">Live <span>requirement feed</span></h3>
        <ul className="feed">
          {rows.slice(0, 4).map(r => (
            <li key={r.issue.key}>
              <button type="button" onClick={() => select(r.issue.key)}>
                <span className="feed-key">{r.issue.key}</span>
                <span className="feed-text"><b>{r.issue.fields.summary}</b><small>{r.stage}</small></span>
                <Icon name="arrow" size={16} />
              </button>
            </li>
          ))}
          {!rows.length && <li className="feed-empty">Nothing tracked yet.</li>}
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
                <rect width={Math.max((count / rows.length) * 100, 4)} height="6" rx="3" className="mix-fill" />
              </svg>
              <b>{count}</b>
            </li>
          ))}
        </ul>
      </section>

      <section className="tile t-ai">
        <button type="button" className="tile-arrow tile-arrow-light" onClick={() => goto('copilot')} aria-label="Open Copilot"><Icon name="arrow" /></button>
        <h3><Icon name="spark" size={16} /> Ask NEXUS Copilot</h3>
        <ul className="prompts">
          {prompts.map(p => <li key={p}><button type="button" onClick={() => ask(p)}>{p}</button></li>)}
        </ul>
      </section>
    </div>
  );
}
