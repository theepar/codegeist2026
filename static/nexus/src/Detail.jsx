import React, { useState } from 'react';
import { AskAgent } from './AskAgent.jsx';
import { DeliveryWork } from './DeliveryWork.jsx';
import { Ledger } from './Ledger.jsx';
import { ProgressPanel } from './ProgressRing.jsx';
import { TraceGraph } from './TraceGraph.jsx';
import { Avatar, decisionTone, Ext, Icon, Pill, toneFor, TraceLine } from './ui.jsx';
import { ago, person, when } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { nextAction, stations } from './lib/progress.js';
import { legacyReviews, outcomes } from './lib/trace.js';
import { useCode } from './lib/useCode.js';

const reviewsOf = row => [...legacyReviews(row.issue), ...row.trace.reviews].reverse().slice(0, 20);

function Fact({ label, children }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Profile({ row, open, ask }) {
  const question = 'Is ' + row.issue.key + ' ready for sign-off? If not, what blocks it?';
  const { issue, latest } = row;
  const owner = person(issue);
  return (
    <section className="profile" aria-label="Requirement profile">
      <div className="hero-tags">
        <span className="hero-tag hero-tag-solid">{issue.key}</span>
        <span className="hero-tag">{issue.fields.status.name}</span>
      </div>
      <h2 className="profile-title">{issue.fields.summary}</h2>
      <ProgressPanel row={row} />
      <dl>
        <Fact label="Owner">
          {owner && <Avatar name={owner.name} size="xs" />}
          {owner ? owner.name : 'Unassigned'}
        </Fact>
        {issue.fields.priority?.name && <Fact label="Priority">{issue.fields.priority.name}</Fact>}
        <Fact label="Tasks done">{row.work.length - row.openWork.length} of {row.keys.length}</Fact>
        <Fact label="Current evidence">{row.covered} of {row.criteria.length}</Fact>
        <Fact label="Last decision">{latest ? outcomes[latest.decision] + (row.current ? '' : ' (earlier version)') : 'None yet'}</Fact>
        <Fact label="Updated">{ago(issue.fields.updated)}</Fact>
      </dl>
      <div className="hero-actions">
        {!row.invalid && (
          <button type="button" className="btn btn-ink" onClick={() => open({ kind: 'review' })}>Record decision</button>
        )}
        <button type="button" className="btn btn-glass" onClick={() => ask(question)}>Ask the assistant</button>
      </div>
      <p className="profile-links">
        <Ext href={'/browse/' + issue.key} className="profile-link">Open in Jira</Ext>
        <AskAgent className="profile-link" prompt={question} />
      </p>
    </section>
  );
}

function NextStep({ row, open }) {
  const next = nextAction(row);
  return (
    <aside className="stat stat-navy next-step" aria-label="Next step">
      <span className="stat-label">Next step</span>
      <span className="next-text">{next.text}</span>
      {row.changed && <span className="stat-sub">Edited after its delivery work. Compare both first.</span>}
      {next.action && (
        <button type="button" className="btn btn-yellow" onClick={() => open(next.action)}>{next.label}</button>
      )}
    </aside>
  );
}

function Trace({ row }) {
  const now = stations(row).find(station => station.position === 'current');
  return (
    <section className="card" aria-labelledby="trace-title">
      <header className="section-head">
        <div className="row">
          <h2 id="trace-title" className="section-title">Trace</h2>
          <Pill tone={toneFor(row)}>{row.stage}</Pill>
        </div>
        <p className="section-note">{now ? 'Now at: ' + now.name.toLowerCase() : 'Every step is done'}</p>
      </header>
      <TraceLine row={row} />
    </section>
  );
}

function HistoryItem({ item, outdated }) {
  const reviewer = item.actor?.displayName ?? 'Recorded reviewer';
  return (
    <li className="log-item">
      <Avatar name={reviewer} size="md" />
      <div className="log-body">
        <p className="log-head">
          <strong>{reviewer}</strong>
          <Pill tone={outdated ? 'neutral' : decisionTone(item.decision)}>{outcomes[item.decision]}</Pill>
        </p>
        <p className="log-reason">{item.reason}</p>
        <p className="log-foot">{when(item.at)}, {item.coverage}{outdated && ', earlier version'}</p>
      </div>
    </li>
  );
}

function History({ row, history, open }) {
  return (
    <section aria-label="Sign-off history">
      <header className="section-head">
        <p className="section-note">Every decision saved on this Jira issue.</p>
        <button type="button" className="btn" onClick={() => open({ kind: 'review' })}>Record decision</button>
      </header>
      {!history.length && <p className="empty-inline">No decisions yet. Follow-ups and accepted risks are recorded here too.</p>}
      <ul className="log">
        {history.map((item, index) => (
          <HistoryItem key={index} item={item} outdated={item.decision === 'verified' && !(index === 0 && row.verified)} />
        ))}
      </ul>
    </section>
  );
}

function RecordTabs({ row, code, fresh, accountId, open }) {
  const [tab, setTab] = useState('criteria');
  const history = reviewsOf(row);
  const tabs = [
    { id: 'criteria', name: 'Criteria and evidence', count: row.criteria.length },
    { id: 'history', name: 'Sign-off history', count: history.length },
    { id: 'map', name: 'Map' },
  ];
  return (
    <section className="card" aria-label="Requirement record">
      <div className="tabs" role="group" aria-label="Requirement record">
        {tabs.map(item => (
          <button
            key={item.id}
            type="button"
            className={'tab' + (item.id === tab ? ' tab-on' : '')}
            aria-pressed={item.id === tab}
            onClick={() => smoothly('list', () => setTab(item.id))}
          >
            <span>{item.name}</span>
            {item.count !== undefined && <span className="tab-count">{item.count}</span>}
          </button>
        ))}
      </div>
      {tab === 'criteria' && <Ledger row={row} fresh={fresh} accountId={accountId} open={open} />}
      {tab === 'history' && <History row={row} history={history} open={open} />}
      {tab === 'map' && <TraceGraph rows={[row]} code={code} />}
    </section>
  );
}

export function Detail({ row, fresh, accountId, open, select, ask }) {
  const code = useCode([row], fresh && Boolean(accountId));
  return (
    <div className="detail">
      <div className="detail-rail">
        <Profile row={row} open={open} ask={ask} />
        {!row.invalid && <NextStep row={row} open={open} />}
      </div>
      {row.invalid ? (
        <section className="card" aria-labelledby="unreadable-title">
          <h2 id="unreadable-title" className="section-title">This trace cannot be read</h2>
          <p className="lede">
            The data saved on this Jira issue uses a format NEXUS does not know. Nothing was changed.
            Open the issue in Jira, or ask your Jira admin to check the property com.codegeist.nexus.trace.
          </p>
        </section>
      ) : (
        <div className="page-stack">
          <Trace row={row} />
          <div className="detail-main">
            <RecordTabs row={row} code={code} fresh={fresh} accountId={accountId} open={open} />
            <DeliveryWork row={row} code={code} fresh={fresh} accountId={accountId} open={open} select={select} />
          </div>
        </div>
      )}
    </div>
  );
}
