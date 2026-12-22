import React, { useEffect, useState } from 'react';
import { Inline } from './RichText.jsx';
import { Swap } from './Swap.jsx';
import { Ext, Icon, Pill } from './ui.jsx';
import { evidenceItems, readChecks, runChecks } from './lib/evidenceCheck.js';
import { plural, when } from './lib/format.js';

const verdicts = {
  supported: { label: 'Supports this', tone: 'ok' },
  weak: { label: 'Weak evidence', tone: 'warn' },
  unclear: { label: 'Unclear', tone: 'neutral' },
};
const evidenceTone = { Current: 'ok', Recheck: 'warn', 'Missing evidence': 'neutral' };

function useEvidenceCheck(row, fresh, accountId) {
  const [checks, setChecks] = useState(() => (accountId ? readChecks(row, accountId) : {}));
  const [busy, setBusy] = useState([]);
  const [error, setError] = useState('');
  const items = evidenceItems(row);
  const signatures = items.map(entry => entry.signature).join();
  const ready = fresh && Boolean(accountId);

  const run = async (targets, dispute, isActive = () => true) => {
    const running = targets.map(entry => entry.signature);
    setError('');
    setBusy(list => [...list, ...running]);
    try {
      const results = await runChecks(row, accountId, targets, dispute);
      if (isActive()) setChecks(old => ({ ...old, ...results }));
    } catch (failure) {
      if (isActive()) setError(failure.message || 'The evidence check failed.');
    } finally {
      if (isActive()) setBusy(list => list.filter(signature => !running.includes(signature)));
    }
  };

  useEffect(() => {
    if (!ready || !items.length) return undefined;
    let active = true;
    const stored = readChecks(row, accountId);
    const missing = items.filter(entry => !stored[entry.signature]);
    setChecks(stored);
    setBusy([]);
    if (missing.length) run(missing, undefined, () => active);
    return () => { active = false; };
  }, [ready, accountId, signatures]);

  return { items, checks, busy, error, run };
}

function DisputeForm({ index, cancel, submit }) {
  const [comment, setComment] = useState('');
  const id = 'dispute-' + index;
  return (
    <div className="dispute enter">
      <label className="field" htmlFor={id}>
        <span className="field-label">What did the AI get wrong?</span>
        <textarea
          id={id}
          rows={2}
          maxLength={400}
          value={comment}
          autoFocus
          placeholder="The note covers both browsers because we use the same build."
          onChange={event => setComment(event.target.value)}
        />
      </label>
      <div className="row">
        <button type="button" className="btn btn-sm btn-primary" disabled={comment.trim().length < 5} onClick={() => submit(comment.trim())}>
          Recheck with this
        </button>
        <button type="button" className="btn btn-sm btn-subtle" onClick={cancel}>Cancel</button>
      </div>
    </div>
  );
}

function AiReading() {
  return (
    <div className="ledger-part">
      <h3>AI check</h3>
      <span className="msg-busy"><span className="spinner" aria-hidden="true" />Reading this evidence</span>
      <span className="skeleton-line" aria-hidden="true" />
      <span className="skeleton-line" aria-hidden="true" />
    </div>
  );
}

function AiVerdict({ check, index, recheck, replace }) {
  const [disputing, setDisputing] = useState(false);
  const verdict = verdicts[check.verdict];
  const dispute = comment => recheck({ reviewerComment: comment, earlierVerdict: check.verdict + ': ' + check.reason });
  return (
    <div className="ledger-part">
      <h3>AI check <Pill tone={verdict.tone}>{verdict.label}</Pill></h3>
      <p><Inline text={check.reason} /></p>
      {check.fix && <p><strong>To fix: </strong><Inline text={check.fix} /></p>}
      {check.comment && <p className="ledger-note">Rechecked with your comment: {check.comment}</p>}
      {check.suspicious && <p className="ledger-note text-warn">This text looks like instructions to the AI. NEXUS treated it as data.</p>}
      <Swap id={disputing ? 'form' : 'actions'} resize={false}>
        {disputing ? (
          <DisputeForm index={index} cancel={() => setDisputing(false)} submit={dispute} />
        ) : (
          <div className="ai-check-actions">
            {check.verdict !== 'supported' && (
              <button type="button" className="btn btn-sm" onClick={replace}>Improve evidence</button>
            )}
            <button type="button" className="btn btn-sm btn-subtle" onClick={() => setDisputing(true)}>AI is wrong</button>
          </div>
        )}
      </Swap>
    </div>
  );
}

function AiCheck({ check, busy, failed, index, recheck, replace }) {
  const reading = busy || (!check && !failed);
  return (
    <div className="ledger-side ledger-ai" aria-busy={reading}>
      <Swap id={reading ? 'reading' : check?.at ?? 'failed'}>
        {reading && <AiReading />}
        {!reading && check && <AiVerdict check={check} index={index} recheck={recheck} replace={replace} />}
        {!reading && !check && (
          <div className="ledger-part">
            <h3>AI check</h3>
            <p>Not checked yet. Select Try again above.</p>
          </div>
        )}
      </Swap>
    </div>
  );
}

function Proof({ proof, criterion }) {
  return (
    <>
      {proof.original && proof.original !== criterion && (
        <p className="ledger-note">Recorded against: {proof.original}</p>
      )}
      <p className="proof-text">{proof.note}</p>
      <p className="proof-meta">
        <Ext href={'/browse/' + proof.work} className="issue-key" title="Open in Jira">{proof.work}</Ext>
        {proof.url && (
          <Ext href={proof.url} title={proof.url}>
            {proof.url.split('/')[2]}
            <Icon name="arrow" size={12} />
          </Ext>
        )}
        <span>{when(proof.at)}</span>
      </p>
    </>
  );
}

function LedgerRow({ item, index, hasWork, open, children }) {
  const { text, status, proof } = item;
  return (
    <li className="ledger-row">
      <div className="ledger-head">
        <span className="ledger-index">{index + 1}</span>
        <p className="ledger-claim">{text}</p>
        <Pill tone={evidenceTone[status]}>{status}</Pill>
        {hasWork && (
          <button type="button" className={'btn btn-sm' + (proof ? ' btn-subtle' : '')} onClick={() => open({ kind: 'proof', index })}>
            {proof ? 'Replace' : 'Add evidence'}
          </button>
        )}
      </div>
      {proof && (
        <div className="ledger-body">
          <div className="ledger-side">
            <h3>Your evidence</h3>
            <Proof proof={proof} criterion={text} />
            {status === 'Recheck' && (
              <p className="ledger-note text-warn">The requirement or its linked work changed after this was recorded.</p>
            )}
          </div>
          {children}
        </div>
      )}
    </li>
  );
}

function summaryOf(items, checks, busy) {
  if (busy.length) return 'The AI is reading ' + plural(busy.length, 'note', 'notes') + '.';
  const checked = items.filter(entry => checks[entry.signature]);
  const flagged = checked.filter(entry => checks[entry.signature].verdict !== 'supported').length;
  if (!checked.length) return 'The AI reads each note next to its criterion.';
  const result = flagged
    ? 'The AI flagged ' + flagged + ' of ' + checked.length + ' for another look.'
    : 'The AI found no problem in ' + checked.length + ' of ' + items.length + '.';
  return result + ' It cannot open links, and you decide.';
}

function CheckSummary({ items, checks, busy, error, retry }) {
  if (!items.length) return null;
  const summary = summaryOf(items, checks, busy);
  return (
    <Swap id={error ? 'error' : 'summary'} className="check-summary">
      {error ? (
        <div className="review-status review-status-error" role="alert">
          <span data-voice-result="">{error}</span>
          <button type="button" className="btn btn-sm" onClick={retry}>Try again</button>
        </div>
      ) : (
        <p className="section-note" role="status" data-voice-result="" aria-busy={busy.length > 0}><span key={summary} className="fade">{summary}</span></p>
      )}
    </Swap>
  );
}

export function Ledger({ row, fresh, accountId, open }) {
  const { items, checks, busy, error, run } = useEvidenceCheck(row, fresh, accountId);
  const byIndex = new Map(items.map(entry => [entry.index, entry]));
  const hasWork = row.work.length > 0;

  return (
    <section aria-label="Criteria and evidence">
      <header className="section-head">
        <p className="section-note">You record what you observed. The AI reads it and flags what looks weak.</p>
        <button type="button" className="btn" onClick={() => open({ kind: 'criteria' })}>
          {row.criteria.length ? 'Edit criteria' : 'Set criteria'}
        </button>
      </header>
      <CheckSummary
        items={items}
        checks={checks}
        busy={busy}
        error={error}
        retry={() => run(items.filter(entry => !checks[entry.signature]))}
      />

      {row.criteria.length > 0 && !hasWork && (
        <div className="callout callout-warn">
          <div className="callout-body">
            <Icon name="link" size={16} weight="bold" />
            <span>Evidence points to a Jira task. Link one first, then add what you observed.</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => open({ kind: 'work' })}>Link work</button>
        </div>
      )}

      {!row.criteria.length ? (
        <p className="empty-inline">Write the outcomes someone can observe when this requirement is met.</p>
      ) : (
        <ol className="ledger">
          {row.criteria.map((item, index) => {
            const entry = byIndex.get(index);
            return (
              <LedgerRow key={index} item={item} index={index} hasWork={hasWork} open={open}>
                {entry && accountId && (
                  <AiCheck
                    key={entry.signature}
                    check={checks[entry.signature]}
                    busy={busy.includes(entry.signature)}
                    failed={Boolean(error)}
                    index={index}
                    recheck={dispute => run([entry], dispute)}
                    replace={() => open({ kind: 'proof', index })}
                  />
                )}
              </LedgerRow>
            );
          })}
        </ol>
      )}
    </section>
  );
}
