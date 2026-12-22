import React, { useEffect, useState } from 'react';
import { Inline } from './RichText.jsx';
import { Swap } from './Swap.jsx';
import { Ext, Pill } from './ui.jsx';
import { ago, plural } from './lib/format.js';
import { loadCode, pullRequestLabel, pullRequestTone } from './lib/code.js';
import { loadTaskReview, MAX_REVIEWED, reviewSignature } from './lib/taskReview.js';
import { isDone, LABEL } from './lib/trace.js';

const verdicts = {
  aligned: { label: 'Aligned', tone: 'ok' },
  'needs-check': { label: 'Needs check', tone: 'warn' },
  'missing-coverage': { label: 'Missing coverage', tone: 'err' },
};

function useTaskReview(row, fresh, accountId) {
  const signature = reviewSignature(row);
  const ready = fresh && Boolean(accountId) && row.work.length > 0;
  const [state, setState] = useState({ status: 'busy' });
  const [forced, setForced] = useState(0);

  const load = (force, isActive) => {
    setState({ status: 'busy' });
    loadTaskReview(row, accountId, force)
      .then(result => { if (isActive()) setState({ status: 'done', result }); })
      .catch(error => {
        if (isActive()) setState({ status: 'error', message: error.message || 'The task review failed.' });
      });
  };

  useEffect(() => {
    if (!ready) return undefined;
    let active = true;
    load(false, () => active);
    return () => { active = false; };
  }, [ready, accountId, signature]);

  useEffect(() => {
    if (!forced || !ready) return undefined;
    let active = true;
    load(true, () => active);
    return () => { active = false; };
  }, [forced]);

  return [state, () => setForced(count => count + 1)];
}

function useCode(row, fresh) {
  const [code, setCode] = useState(null);
  const keys = row.work.slice(0, MAX_REVIEWED).map(work => work.key).join();
  useEffect(() => {
    if (!fresh || !keys) return undefined;
    let active = true;
    loadCode(keys.split(',')).then(result => {
      if (active) setCode(result);
    }).catch(error => {
      console.warn('Pull requests were not loaded.', error);
      if (active) setCode({ available: false, tasks: {} });
    });
    return () => { active = false; };
  }, [fresh, keys]);
  return code;
}

function PullRequests({ list }) {
  return (
    <ul className="pull-requests" aria-label="Linked pull requests">
      {list.map((item, index) => (
        <li key={index}>
          <Pill tone={pullRequestTone[item.status]}>{pullRequestLabel[item.status]}</Pill>
          {item.url ? <Ext href={item.url} title={item.title}>{(item.number ? '#' + item.number + ' ' : '') + item.title}</Ext> : <span>{item.title}</span>}
        </li>
      ))}
    </ul>
  );
}

function CodeNote({ code }) {
  if (!code?.available) return null;
  const linked = Object.values(code.tasks).reduce((sum, list) => sum + list.length, 0);
  return (
    <p className="ledger-note code-note">
      {linked
        ? plural(linked, 'pull request', 'pull requests') + ' found through Teamwork Graph. The AI review reads them too.'
        : 'No linked pull requests found through Teamwork Graph. Connect GitHub, GitLab or Bitbucket to Jira to see them here.'}
    </p>
  );
}

function ReviewStatus({ state, count, again }) {
  if (state.status === 'error') {
    return (
      <div className="review-status review-status-error" role="alert">
        <span>{state.message}</span>
        <button type="button" className="btn btn-sm" onClick={again}>Try again</button>
      </div>
    );
  }
  if (state.status === 'done') {
    const flagged = state.result.reviews.filter(review => review.verdict !== 'aligned').length;
    return (
      <div className="review-status">
        <span className="review-summary">
          <strong>{flagged ? flagged + ' of ' + plural(count, 'task needs', 'tasks need') + ' a look' : 'All tasks look aligned'}</strong>
          <span>AI review, {ago(state.result.at)}. Advice only.</span>
        </span>
        <button type="button" className="btn btn-sm btn-subtle" onClick={again}>Review again</button>
      </div>
    );
  }
  return (
    <div className="review-status" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>AI is reading {plural(count, 'task', 'tasks')} and the latest comments</span>
    </div>
  );
}

function TaskReview({ review, issues }) {
  const verdict = verdicts[review.verdict];
  return (
    <div className="task-review">
      <Pill tone={verdict.tone}>{verdict.label}</Pill>
      <p><Inline text={review.review} issues={issues} /></p>
      {review.suspicious && <p className="ledger-note text-warn">This text looks like instructions to the AI. NEXUS treated it as data.</p>}
      {review.gaps.length > 0 && (
        <div>
          <h3>Possible gaps</h3>
          <ul>{review.gaps.map(gap => <li key={gap}><Inline text={gap} issues={issues} /></li>)}</ul>
        </div>
      )}
      {review.check && (
        <div>
          <h3>Check before sign-off</h3>
          <p><Inline text={review.check} issues={issues} /></p>
        </div>
      )}
    </div>
  );
}

function WorkItem({ work, review, reviewedAt, issues, reviewable, pullRequests, open, select }) {
  return (
    <li className="work-item" data-work={work.key}>
      <p className="work-title">{work.fields.summary}</p>
      <div className="work-meta">
        <Ext href={'/browse/' + work.key} className="issue-key" title="Open in Jira">{work.key}</Ext>
        <Pill tone={isDone(work) ? 'ok' : 'info'}>{work.fields.status.name}</Pill>
        <span className="subtlest" title={work.fields.assignee?.displayName}>
          {work.fields.assignee?.displayName ?? 'Unassigned'}
        </span>
        {work.fields.labels?.includes(LABEL) ? (
          <button type="button" className="btn btn-sm btn-subtle work-action" onClick={() => select(work.key)}>Open trace</button>
        ) : (
          <button
            type="button"
            className="btn btn-sm btn-subtle work-action"
            aria-label={'Change status of ' + work.key}
            onClick={() => open({ kind: 'transition', issue: work })}
          >
            Change status
          </button>
        )}
      </div>
      {pullRequests?.length > 0 && <PullRequests list={pullRequests} />}
      {reviewable && (
        <Swap id={reviewedAt ?? 'busy'} className="task-swap">
          {review ? <TaskReview review={review} issues={issues} /> : (
            <div className="task-review task-review-busy" aria-hidden="true">
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          )}
        </Swap>
      )}
    </li>
  );
}

export function DeliveryWork({ row, fresh, accountId, open, select }) {
  const [state, again] = useTaskReview(row, fresh, accountId);
  const code = useCode(row, fresh && Boolean(accountId));
  const canReview = Boolean(accountId) && row.work.length > 0;
  const reviews = new Map(state.result?.reviews.map(review => [review.key, review]));
  const issues = new Set([row.issue.key, ...row.keys]);
  const reviewed = Math.min(row.work.length, MAX_REVIEWED);

  return (
    <section className="card" aria-labelledby="work-title">
      <header className="section-head">
        <h2 id="work-title" className="section-title">Delivery work</h2>
        <button type="button" className="btn btn-subtle" onClick={() => open({ kind: 'work' })}>Link work</button>
      </header>

      {!row.keys.length && <p className="empty-inline">Link the Jira issue that implements this, or create one.</p>}
      {row.keys.length !== row.work.length && (
        <p className="ledger-note text-warn">Some linked issues are not visible to you. Check project access, then refresh.</p>
      )}
      {canReview && (
        <Swap id={state.status}>
          <ReviewStatus state={state} count={reviewed} again={again} />
        </Swap>
      )}
      {row.work.length > 0 && <CodeNote code={code} />}
      {row.work.length > MAX_REVIEWED && (
        <p className="ledger-note">The AI reviews the first {MAX_REVIEWED} tasks.</p>
      )}

      <ul className="work-list">
        {row.work.map((work, index) => (
          <WorkItem
            key={work.key}
            work={work}
            review={reviews.get(work.key)}
            reviewedAt={state.result?.at}
            pullRequests={code?.tasks[work.key]}
            issues={issues}
            reviewable={canReview && index < reviewed && state.status !== 'error'}
            open={open}
            select={select}
          />
        ))}
      </ul>
    </section>
  );
}
