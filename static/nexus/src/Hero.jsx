import React from 'react';
import { Icon } from './ui.jsx';
import { ReleaseRing } from './ProgressRing.jsx';

function DoneBar({ label, done, total }) {
  const left = total - done;
  return (
    <div className="done-row">
      <span className="done-label">{label}</span>
      <span className="done-bar" aria-hidden="true">
        {done > 0 && <span className="done-part" style={{ flexGrow: done }} />}
        {left > 0 && <span className="left-part" style={{ flexGrow: left }} />}
        {!total && <span className="left-part" style={{ flexGrow: 1 }} />}
      </span>
      <span className="done-count">
        {total ? <><strong>{done}</strong> done, <strong>{left}</strong> not done</> : 'None yet'}
      </span>
    </div>
  );
}

export function ReleaseHero({ requirements, tasks, criteria, showLeft }) {
  const left = requirements.total - requirements.done;
  return (
    <section className="hero" aria-labelledby="release-title">
      <ReleaseRing done={requirements.done} total={requirements.total} />
      <div className="hero-body">
        <h2 id="release-title" className="hero-title">
          {left ? requirements.done + ' done, ' + left + ' not done' : 'Everything is done'}
        </h2>
        <p className="hero-meta">A requirement is done once a reviewer signs it off with current evidence.</p>
        <div className="done-rows">
          <DoneBar label="Requirements" {...requirements} />
          <DoneBar label="Delivery tasks" {...tasks} />
          <DoneBar label="Criteria proven" {...criteria} />
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-ink" onClick={showLeft}>{left ? 'Show what is left' : 'Show requirements'}</button>
        </div>
      </div>
    </section>
  );
}

export function StatCard({ label, value, of, icon, tone = 'plain', onClick, children }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={'stat stat-' + tone} {...(onClick && { type: 'button', onClick })}>
      <span className="stat-label">
        {label}
        <span className="stat-icon"><Icon name={icon} size={16} /></span>
      </span>
      <span className="stat-value">{value}{of !== undefined && <small> / {of}</small>}</span>
      <span className="stat-sub">{children}</span>
    </Tag>
  );
}
