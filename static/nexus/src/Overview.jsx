import React, { useMemo, useState } from 'react';
import { ReleaseHero, StatCard } from './Hero.jsx';
import { Pager, usePaging } from './Pager.jsx';
import { ListHead, QueueTabs, RequirementRow, useQueueGroups } from './RequirementList.jsx';
import { Avatar, decisionTone, Icon, Pill } from './ui.jsx';
import { ago, plural } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { byUrgency, nextAction, releaseSteps } from './lib/progress.js';
import { defaultQueues, queueRows } from './lib/queues.js';
import { isDone, legacyReviews, outcomes } from './lib/trace.js';

const LIST_PAGE = 7;
const DECISION_PAGE = 3;
const stepIcons = { 'Criteria written': 'list', 'Work done': 'link', 'Evidence current': 'shield', 'Signed off': 'check' };

const prompts = ['What blocks release readiness right now?', 'Which requirements are most at risk?'];

const sum = (rows, read) => rows.reduce((total, row) => total + read(row), 0);

function EmptyBoard({ open, goto }) {
  return (
    <section className="empty-state">
      <h2>No requirements tracked here yet</h2>
      <p>
        NEXUS follows Jira issues labeled <code>nexus-requirement</code> from acceptance criteria to delivery
        work, observed evidence and reviewer sign-off.
      </p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={() => open({ kind: 'new' })}>Create requirement</button>
        <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>Track existing issue</button>
        <button type="button" className="btn btn-subtle" onClick={() => goto('assistant')}>Draft with the assistant</button>
      </div>
    </section>
  );
}

function releaseTotals(rows) {
  const tasks = new Map(rows.flatMap(row => row.work.map(work => [work.key, work])));
  return {
    requirements: { done: rows.filter(row => row.verified).length, total: rows.length },
    tasks: { done: [...tasks.values()].filter(isDone).length, total: tasks.size },
    criteria: { done: sum(rows, row => row.covered), total: sum(rows, row => row.criteria.length) },
  };
}

function NextUp({ row, select, openFor }) {
  const next = nextAction(row);
  return (
    <div className="stat stat-plain">
      <span className="stat-label">
        Next up
        <span className="mono">{row.issue.key}</span>
      </span>
      <button type="button" className="row-btn next-title" onClick={() => select(row.issue.key)}>{row.issue.fields.summary}</button>
      <span className="stat-sub">{next.text}</span>
      {next.action && !row.verified && (
        <button type="button" className="btn btn-sm" onClick={() => openFor(row.issue.key, next.action)}>{next.label}</button>
      )}
    </div>
  );
}

function Stats({ rows, tasks, goto, select, openFor }) {
  const [attention, ready] = defaultQueues.map(queue => queueRows(queue, rows));
  const stale = sum(rows, row => row.stale);
  const openTasks = tasks.total - tasks.done;
  return (
    <div className="stats">
      <NextUp row={byUrgency(rows)[0]} select={select} openFor={openFor} />
      <StatCard label="Open delivery tasks" value={openTasks} of={tasks.total} icon="link">
        {tasks.total ? (openTasks ? 'Linked Jira tasks not in a Done status' : 'Every linked Jira task is done') : 'No tasks linked yet'}
      </StatCard>
      <StatCard label="Ready for review" value={ready.length} icon="clock" tone="yellow" onClick={() => goto('requirements', 'ready')}>
        {ready.length ? 'All evidence is current, a reviewer can decide' : 'Nothing is waiting for a reviewer'}
      </StatCard>
      <StatCard label="Needs attention" value={attention.length} icon="warn" tone="navy" onClick={() => goto('requirements', 'attention')}>
        {stale ? plural(stale, 'criterion needs', 'criteria need') + ' fresh evidence' : 'Missing criteria, work or evidence'}
      </StatCard>
    </div>
  );
}

function ReleaseJourney({ rows }) {
  const steps = useMemo(() => releaseSteps(rows), [rows]);
  const stop = steps.find(step => !step.minor && step.through < rows.length);
  return (
    <section className="card" aria-labelledby="journey-title">
      <header className="section-head">
        <h2 id="journey-title" className="section-title">Release journey</h2>
        <p className="section-note">
          {stop ? 'First gap: ' + stop.name.toLowerCase() : 'Every requirement has passed every step'}
        </p>
      </header>
      <ol className="journey">
        {steps.map(step => {
          const share = step.through / rows.length;
          const ring = (share === 1 ? ' journey-full' : '') + (step === stop ? ' journey-current' : '');
          return (
            <li key={step.name} className={'journey-stop' + (step.minor ? ' step-minor' : '')} style={{ '--share': share }}>
              <span className={'journey-ring' + ring}>
                {!step.minor && <Icon name={stepIcons[step.name]} size={18} weight="bold" />}
              </span>
              <span className="step-text">
                <span className="station-name">{step.name}</span>
                <span className="station-note">{step.through} of {rows.length} through</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ListCard({ rows, queues, accountId, select, goto, editQueues }) {
  const [filter, setFilter] = useState('all');
  const tabs = useQueueGroups(rows, queues, accountId);
  const { queue: active, items: matching } = tabs.find(group => group.queue.id === filter) ?? tabs[0];
  const paging = usePaging(matching, LIST_PAGE);
  const pick = id => smoothly('list', () => {
    setFilter(id);
    paging.reset();
  });
  return (
    <section className="card list-card" aria-label="Requirements">
      <header className="section-head">
        <QueueTabs tabs={tabs} active={active} accountId={accountId} pick={pick} edit={editQueues} />
        <button type="button" className="btn btn-subtle" onClick={() => goto('requirements', active.id)}>
          {matching.length > LIST_PAGE ? 'Show all ' + matching.length : 'Open list'}
        </button>
      </header>
      {matching.length > 0 && <ListHead />}
      <ul className="req-list">
        {paging.shown.map(row => <RequirementRow key={row.issue.key} row={row} select={select} />)}
      </ul>
      {!matching.length && <p className="empty-inline">Nothing in this queue right now.</p>}
      <Pager label="requirements" paging={paging} />
    </section>
  );
}

const recentDecisions = rows => rows
  .flatMap(row => [...legacyReviews(row.issue), ...row.trace.reviews].map(item => ({ ...item, key: row.issue.key })))
  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  .map((item, index) => ({ ...item, id: item.key + '-' + index }));

function DecisionItem({ item, select }) {
  const reviewer = item.actor?.displayName ?? 'Reviewer';
  return (
    <li className="log-item">
      <Avatar name={reviewer} size="md" />
      <div className="log-body">
        <p className="log-head">
          <strong>{reviewer}</strong>
          <button type="button" className="key-btn" onClick={() => select(item.key)}>{item.key}</button>
        </p>
        <p className="log-reason">{item.reason}</p>
        <p className="log-foot">
          <Pill tone={decisionTone(item.decision)}>{outcomes[item.decision]}</Pill>
          <span>{ago(item.at)}</span>
        </p>
      </div>
    </li>
  );
}

function Decisions({ rows, select }) {
  const decisions = useMemo(() => recentDecisions(rows), [rows]);
  const paging = usePaging(decisions, DECISION_PAGE);
  return (
    <section className="card decisions-card" aria-labelledby="decisions-title">
      <header className="section-head">
        <h2 id="decisions-title" className="section-title">Recent decisions</h2>
      </header>
      {!paging.total && <p className="empty-inline">The first reviewer decision will appear here.</p>}
      <ul className="log">
        {paging.shown.map(item => <DecisionItem key={item.id} item={item} select={select} />)}
      </ul>
      <Pager label="decisions" paging={paging} />
    </section>
  );
}

function AskBox({ ask }) {
  const [text, setText] = useState('');
  const submit = event => {
    event.preventDefault();
    if (text.trim()) ask(text.trim());
  };
  return (
    <section className="card card-sky" aria-labelledby="ask-title">
      <h2 id="ask-title" className="section-title">Ask about this release</h2>
      <form className="ask-form chat-input" onSubmit={submit}>
        <label className="sr" htmlFor="overview-ask">Question for the assistant</label>
        <input
          id="overview-ask"
          type="text"
          value={text}
          maxLength={800}
          placeholder="Ask the assistant"
          onChange={event => setText(event.target.value)}
        />
        <button type="submit" className="send-btn" disabled={!text.trim()} aria-label="Ask">
          <Icon name="send" size={16} />
        </button>
      </form>
      <ul className="prompt-list">
        {prompts.map(prompt => (
          <li key={prompt}>
            <button type="button" className="prompt-btn" onClick={() => ask(prompt)}>{prompt}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Overview({ rows, queues, accountId, select, openFor, goto, ask, open, editQueues }) {
  const totals = useMemo(() => releaseTotals(rows), [rows]);
  if (!rows.length) return <EmptyBoard open={open} goto={goto} />;
  const left = totals.requirements.done < totals.requirements.total;
  return (
    <div className="page-stack">
      <div className="top-grid">
        <ReleaseHero {...totals} showLeft={() => goto('requirements', left ? 'open' : 'all')} />
        <Stats rows={rows} tasks={totals.tasks} goto={goto} select={select} openFor={openFor} />
      </div>
      <ReleaseJourney rows={rows} />
      <div className="main-grid overview-grid">
        <ListCard rows={rows} queues={queues} accountId={accountId} select={select} goto={goto} editQueues={editQueues} />
        <div className="side">
          <Decisions rows={rows} select={select} />
          <AskBox ask={ask} />
        </div>
      </div>
    </div>
  );
}
