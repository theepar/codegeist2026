import React, { useEffect, useState } from 'react';
import { Avatar, Ext, Pill, Segments, Tracker, toneFor } from './ui.jsx';
import { auditEvidence, reviewDeliveryTasks } from './lib/ai.js';
import { taskDetails } from './lib/jira.js';
import { ago, person } from './lib/format.js';
import { isDone, LABEL, legacyReviews, outcomes } from './lib/trace.js';

const when = value => new Date(value).toLocaleString();

const verdictLabel = { supported: 'Supports criterion', weak: 'Weak evidence', unclear: 'Unclear' };
const verdictTone = { supported: 'ok', weak: 'warn', unclear: 'neutral' };
const taskVerdictLabel = { aligned: 'Aligned', 'needs-check': 'Needs check', 'missing-coverage': 'Missing coverage' };
const taskVerdictTone = { aligned: 'ok', 'needs-check': 'warn', 'missing-coverage': 'warn' };

function nextStep(row) {
  if (!row.criteria.length) return 'Define the acceptance criteria to start tracking results.';
  if (!row.keys.length) return 'Link the Jira issue that delivers this requirement.';
  if (row.keys.length !== row.work.length) return 'Open Jira to check the missing work, then refresh.';
  if (row.openWork.length) return 'Finish the linked work and update its Jira status before recording final evidence.';
  if (row.stale) return 'Replace evidence affected by changes before verifying again.';
  if (!row.complete) return 'Record an observed result for each uncovered criterion.';
  if (!row.verified) return 'Check each source, then record your decision.';
  if (!isDone(row.issue)) return 'The review passed. You can now move the requirement to Done in Jira.';
  return 'Review complete. Changes to this requirement or its work may reopen the review.';
}

function Section({ title, count, action, children }) {
  return (
    <section className="panel">
      <header className="panel-head">
        <h2>{title}{count !== undefined && <span className="count">{count}</span>}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

function Criteria({ row, open }) {
  const [audit, setAudit] = useState({ state: 'idle', verdicts: {} });
  const hasEvidence = row.criteria.some(c => c.proof);

  useEffect(() => {
    setAudit({ state: 'idle', verdicts: {} });
  }, [row.revision]);

  const run = async () => {
    setAudit({ state: 'busy', verdicts: {} });
    try {
      const verdicts = await auditEvidence(row);
      setAudit({ state: 'done', verdicts: Object.fromEntries(verdicts.map(v => [v.index, v])) });
    } catch (error) {
      setAudit({ state: 'error', verdicts: {}, message: error.message || 'The audit failed.' });
    }
  };

  return (
    <Section title="Acceptance criteria" action={
      <div className="row">
        {hasEvidence && (
          <button type="button" className="btn" onClick={run} disabled={audit.state === 'busy'}>
            {audit.state === 'busy' ? 'Auditing…' : audit.state === 'done' ? 'Audit again' : 'Audit evidence'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => open({ kind: 'criteria' })}>
          {row.criteria.length ? 'Edit criteria' : 'Set criteria'}
        </button>
      </div>
    }>
      {!row.criteria.length && <p className="muted">Describe what someone must be able to do before this requirement can pass.</p>}
      {audit.state === 'error' && <p className="note-warn" role="alert">{audit.message}</p>}
      {audit.state === 'done' && (
        <p className="muted small">
          AI audit reads each note and its linked issue, not the evidence link. It is advice only and never changes a status.
        </p>
      )}
      <ul className="list">
        {row.criteria.map(({ text, status, proof }, index) => {
          const verdict = audit.verdicts[index];
          return (
            <li key={index} className={'card crit crit-' + status.toLowerCase().replace(' ', '-')}>
              <div className="row row-between">
                <Pill tone={status === 'Current' ? 'ok' : 'warn'}>{status}</Pill>
                <button type="button" className="btn btn-small" disabled={!row.work.length}
                  onClick={() => open({ kind: 'proof', index })}>
                  {proof ? 'Replace evidence' : 'Add evidence'}
                </button>
              </div>
              <p className="crit-text">{text}</p>
              {proof && (
                <div className="proof">
                  {proof.original && proof.original !== text && <p className="muted">Previous criterion · {proof.original}</p>}
                  <p>{proof.note}</p>
                  <div className="row muted small">
                    <Ext href={'/browse/' + proof.work}>{proof.work}</Ext>
                    {proof.url && <Ext href={proof.url}>{proof.url.split('/')[2]} · Open evidence</Ext>}
                    <span>Recorded {when(proof.at)}</span>
                  </div>
                </div>
              )}
              {verdict && (
                <div className="audit">
                  <Pill tone={verdictTone[verdict.verdict]}>{verdictLabel[verdict.verdict]}</Pill>
                  <p>{verdict.reason}</p>
                </div>
              )}
              {status === 'Recheck' && (
                <p className="note-warn">The requirement, criterion or linked work changed. Check the result again and replace the earlier evidence.</p>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function Work({ row, open, select }) {
  const [review, setReview] = useState({ state: 'idle', items: {} });

  useEffect(() => {
    setReview({ state: 'idle', items: {} });
  }, [row.revision]);

  const runReview = async () => {
    setReview({ state: 'busy', items: {} });
    try {
      const details = await taskDetails(row.work.map(w => w.key));
      const reviews = await reviewDeliveryTasks(row, details);
      setReview({ state: 'done', items: Object.fromEntries(reviews.map(item => [item.key, item])) });
    } catch (error) {
      setReview({ state: 'error', items: {}, message: error.message || 'The AI task review failed.' });
    }
  };

  return (
    <Section title="Delivery work" count={row.work.length} action={
      <div className="row">
        {row.work.length > 0 && (
          <button type="button" className="btn" onClick={runReview} disabled={review.state === 'busy'}>
            {review.state === 'busy' ? 'Reviewing…' : review.state === 'done' ? 'Review again' : 'AI review tasks'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => open({ kind: 'work' })}>Link work</button>
      </div>
    }>
      {!row.keys.length && <p className="muted">Create a delivery task or link an existing Jira issue to this requirement.</p>}
      {row.keys.length !== row.work.length && (
        <p className="note-warn">Some links could not be loaded. Check access in Jira and refresh before verification.</p>
      )}
      {review.state === 'error' && <p className="note-warn" role="alert">{review.message}</p>}
      {review.state === 'done' && (
        <p className="muted small">
          AI task review reads each linked task&apos;s summary, description, status, and latest comments. Advice only and never changes a status.
        </p>
      )}
      <ul className="list">
        {row.work.map(w => {
          const assessment = review.items[w.key];
          return (
            <li key={w.key} className="card work-item">
              <div className="work">
                <div>
                  <Ext href={'/browse/' + w.key}>{w.key} · {w.fields.summary}</Ext>
                  <div><Pill tone={isDone(w) ? 'ok' : 'neutral'}>{w.fields.status.name}</Pill></div>
                  <p className="muted small">Created by {w.fields.creator?.displayName ?? 'Unknown'} · Assigned to {w.fields.assignee?.displayName ?? 'Unassigned'}</p>
                </div>
                {w.fields.labels?.includes(LABEL)
                  ? <button type="button" className="btn btn-small" onClick={() => select(w.key)}>Open requirement</button>
                  : <button type="button" className="btn btn-small" onClick={() => open({ kind: 'transition', issue: w })}>Change status</button>}
              </div>
              {assessment && (
                <div className="task-review">
                  <div className="row">
                    <Pill tone={taskVerdictTone[assessment.verdict]}>{taskVerdictLabel[assessment.verdict]}</Pill>
                    <p className="task-review-summary">{assessment.summary}</p>
                  </div>
                  {assessment.gaps && (
                    <p className="task-review-gap"><strong>Potential gap:</strong> {assessment.gaps}</p>
                  )}
                  {assessment.checks?.length > 0 && (
                    <div className="task-review-checks">
                      <span className="muted small">What to check:</span>
                      <ul>
                        {assessment.checks.map((check, index) => <li key={index}>{check}</li>)}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function History({ row, open }) {
  const history = [...legacyReviews(row.issue), ...row.trace.reviews].reverse().slice(0, 20);
  return (
    <Section title="Review history" count={history.length} action={
      <button type="button" className={'btn' + (row.complete && !row.verified ? ' btn-primary' : '')}
        onClick={() => open({ kind: 'review' })}>Record decision</button>
    }>
      {!history.length && <p className="muted">Record follow-up, accept risk or explain why no action is needed. Only verification counts toward coverage.</p>}
      <ol className="timeline">
        {history.map((item, index) => (
          <li key={index} className={'tl tl-' + item.decision}>
            <div className="row">
              <strong>{outcomes[item.decision]}</strong>
              {item.decision === 'verified' && !(index === 0 && row.verified) && <Pill>Previous version</Pill>}
            </div>
            <span className="muted small">{item.actor?.displayName ? item.actor.displayName + ' · Reviewer · ' : ''}{item.coverage} · {when(item.at)}</span>
            <p>{item.reason}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function Detail({ row, open, back, refresh, select }) {
  const { issue, criteria, covered } = row;
  const owner = person(issue);
  return (
    <div className="stack">
      <div className="row row-between">
        <button type="button" className="btn btn-ghost" onClick={back}>← All requirements</button>
        <button type="button" className="btn btn-ghost" onClick={refresh}>Refresh</button>
      </div>

      <section className="detail-hero">
        <div className="row">
          <Ext href={'/browse/' + issue.key} className="key key-light">{issue.key}</Ext>
          <Pill tone="neutral">{issue.fields.status.name}</Pill>
          <Pill tone={toneFor(row)}>{row.stage}</Pill>
        </div>
        <h1>{issue.fields.summary}</h1>
        <p className="detail-meta">
          {owner ? <><Avatar name={owner.name} large />{owner.name}</> : 'Unassigned'}
          {issue.fields.priority?.name && <span> · {issue.fields.priority.name} priority</span>}
          <span> · updated {ago(issue.fields.updated)}</span>
        </p>
        <Tracker row={row} large />
        {criteria.length > 0 && (
          <div className="coverage">
            <Segments done={covered} total={criteria.length} />
            <span>{covered} of {criteria.length} criteria with current evidence</span>
          </div>
        )}
      </section>

      {row.invalid ? (
        <div className="banner banner-warn" role="alert">
          <div><strong>Cannot read the saved criteria.</strong> The issue contains an unsupported record. Ask the project owner to check it before making changes.</div>
        </div>
      ) : (
        <>
          <aside className={'next' + (row.verified ? ' next-ok' : '')}>
            <strong>{row.verified ? 'Verified' : 'Next step'}</strong>
            <p>{nextStep(row)}</p>
            {row.changed && <p>This requirement was updated after the linked work. Compare the Jira issues before signing off.</p>}
            {row.latest && !row.current && <p>The last decision applies to an earlier version.</p>}
            {row.verified && !isDone(issue) && (
              <button type="button" className="btn btn-primary" onClick={() => open({ kind: 'transition', issue })}>
                Update requirement status
              </button>
            )}
          </aside>
          <div className="columns">
            <Criteria row={row} open={open} />
            <div className="stack">
              <Work row={row} open={open} select={select} />
              <History row={row} open={open} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
