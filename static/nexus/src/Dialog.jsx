import React, { useEffect, useState } from 'react';
import * as jira from './lib/jira.js';
import { useModal } from './lib/useModal.js';
import { attachProof, decide, outcomes, parseCriteria } from './lib/trace.js';
import { Dropdown } from './Dropdown.jsx';
import { Avatar, Ext, Icon } from './ui.jsx';

const titles = {
  new: 'New requirement',
  track: 'Track existing Jira issue',
  criteria: 'Acceptance criteria',
  work: 'Link delivery work',
  proof: 'Record criterion evidence',
  review: 'Record review decision',
  transition: 'Transition Jira status',
};

const buttons = {
  new: 'Create requirement',
  track: 'Track issue',
  criteria: 'Save criteria',
  work: 'Link issue',
  proof: 'Save evidence',
  review: 'Save decision',
  transition: 'Update status',
};

function Choice({ name, label, value, options, change, disabled }) {
  return (
    <div className="field">
      <span className="field-label" id={name + '-label'}>{label}</span>
      <Dropdown
        value={value}
        options={options}
        placeholder="Select…"
        disabled={disabled}
        labelledBy={name + '-label'}
        onChange={change}
      />
    </div>
  );
}

function Field({ name, label, value, change, limit = 240, rows, hint, disabled, placeholder }) {
  const props = {
    id: name,
    name,
    value,
    maxLength: limit,
    disabled,
    placeholder,
    onChange: event => change(event.target.value),
  };
  return (
    <label className="field" htmlFor={name}>
      <span className="field-label">{label}</span>
      {rows ? <textarea {...props} rows={rows} /> : <input type="text" {...props} />}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

function Radios({ name, value, options, change, disabled }) {
  return (
    <div className="radios" role="radiogroup">
      {options.map(option => (
        <label key={option.value} className={'radio' + (value === option.value ? ' radio-on' : '')}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={disabled}
            onChange={() => change(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

function initialForm(action, row, project) {
  const item = row?.criteria[action.index];
  const chosen = row?.work.find(work => item?.proof?.work === work.key) ?? row?.work[0];
  const prefill = action.prefill ?? {};
  const existing = row?.criteria.map(c => c.text) ?? [];
  const merged = [...new Set([...existing, ...(prefill.criteria ?? [])])].slice(0, 10);
  return {
    project: row?.issue.fields.project.key ?? project,
    type: '',
    summary: prefill.summary ?? '',
    key: '',
    criteria: merged.join('\n'),
    relation: '',
    mode: 'existing',
    transition: '',
    source: chosen?.key ?? '',
    note: item?.status === 'Current' ? item.proof.note : '',
    url: item?.proof?.url ?? '',
    reason: '',
    decision: '',
  };
}

function useOptions(load, target, delay = 0) {
  const [result, setResult] = useState(null);
  const current = result?.target === target ? result : null;

  useEffect(() => {
    if (!target || current) return;
    let active = true;
    async function request() {
      try {
        const options = await load(target);
        if (active) setResult({ target, options });
      } catch (error) {
        if (active) setResult({ target, error: error.message || 'Unable to load Jira options.' });
      }
    }
    const timer = delay ? setTimeout(request, delay) : null;
    if (!delay) request();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [load, target, delay, current]);

  return {
    options: current?.options ?? [],
    loading: Boolean(target && !current),
    error: current?.error,
    retry: () => setResult(null),
  };
}

function useChoices(kind, draft, creating, issue) {
  const links = useOptions(jira.linkTypes, kind === 'work');
  const transitions = useOptions(jira.transitions, kind === 'transition' && issue);
  const types = useOptions(jira.issueTypes, creating && draft.project, kind === 'new' ? 150 : 0);
  const preferred = kind === 'new' ? 'Story' : 'Task';
  const type = types.options.find(t => t.label === preferred) ?? types.options.find(t => t.label === 'Task') ?? types.options[0];
  const relation = links.options.find(l => l.value === 'Relates');
  return {
    form: { ...draft, type: draft.type || type?.value || '', relation: draft.relation || relation?.value || '' },
    types: types.options,
    relations: links.options,
    moves: transitions.options,
    loading: types.loading || links.loading || transitions.loading,
    failed: [types, links, transitions].find(item => item.error),
  };
}

async function applyAction(action, row, form, rememberWork, actor) {
  const { kind, issue, index } = action;
  if (kind === 'new') return jira.create(form);
  if (kind === 'track') return jira.track(form.key);
  if (kind === 'work') {
    const creating = form.mode === 'new';
    const key = creating ? await jira.create({ ...form, criteria: undefined }) : form.key;
    if (creating) rememberWork(key);
    await jira.linkWork(row, key, form.relation);
  }
  if (kind === 'criteria') {
    await jira.save(row, fresh => ({
      ...fresh.trace,
      criteria: parseCriteria(form.criteria, fresh.trace.criteria),
    }));
  }
  if (kind === 'proof') {
    await jira.save(row, fresh => attachProof(fresh, index, form.source, form.note.trim(), form.url.trim()));
  }
  if (kind === 'review') {
    await jira.save(row, fresh => decide(fresh, form.decision, form.reason.trim(), actor));
  }
  if (kind === 'transition') {
    await jira.transition(row, issue, form.transition);
  }
  return row.issue.key;
}

function canSave(kind, f, creating) {
  if (creating && !(f.project && f.type && f.summary.trim())) return false;
  if (kind === 'track') return Boolean(f.key.trim());
  if (kind === 'work') return Boolean(f.relation && (creating || f.key.trim()));
  if (kind === 'proof') return Boolean(f.source && f.note.trim().length >= 10);
  if (kind === 'review') return Boolean(f.decision && f.reason.trim().length >= 10);
  if (kind === 'transition') return Boolean(f.transition);
  return Boolean(f.criteria.trim());
}

export function Dialog({ action, row, projects, project, close: unmount, saved, actor }) {
  const { kind, issue, index } = action;
  const { ref, leave, className } = useModal();
  const [draft, update] = useState(() => initialForm(action, row, project));
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState('');
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [error, setError] = useState('');
  const creating = kind === 'new' || (kind === 'work' && draft.mode === 'new');
  const { form, types, relations, moves, loading, failed } = useChoices(kind, draft, creating, issue);

  const close = () => leave(unmount);

  const field = name => ({
    name,
    value: form[name],
    disabled: saving,
    change: value => update(old => old[name] === value ? old : { ...old, [name]: value, ...(name === 'project' && { type: '' }) }),
  });

  const rememberWork = key => {
    setCreated(key);
    update(old => ({ ...old, key, mode: 'existing' }));
  };

  const submit = async event => {
    event.preventDefault();
    if (disabled) return;
    setSaving(true);
    setError('');
    try {
      if (kind === 'criteria' && pendingRemoval !== form.criteria) {
        const next = parseCriteria(form.criteria, row.trace.criteria);
        const lost = row.trace.criteria.filter(c => c.proof).length - next.filter(c => c.proof).length;
        if (lost > 0) {
          setPendingRemoval(form.criteria);
          setSaving(false);
          return;
        }
      }
      const key = await applyAction(action, row, form, rememberWork, actor);
      leave(() => saved(key, kind, form.project));
    } catch (err) {
      setError(err.message || 'Unable to save. Refresh and try again.');
      setSaving(false);
    }
  };

  const disabled = loading || saving || Boolean(failed) || (kind === 'review' && !actor?.accountId) || !canSave(kind, form, creating);
  const removing = kind === 'criteria' && pendingRemoval === form.criteria;
  const label = removing ? 'Remove evidence and save' : kind === 'work' && creating ? 'Create and link' : buttons[kind];

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby="dialog-title"
      onCancel={event => {
        event.preventDefault();
        if (!saving) close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <header className="modal-head">
          <h2 id="dialog-title">{titles[kind]}</h2>
          <button type="button" className="icon-btn" onClick={close} disabled={saving} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </header>

        <div className="modal-body">
          {row && issue?.key !== row.issue.key && (
            <p className="modal-ref">
              <span className="mono">{row.issue.key}</span> · {row.issue.fields.summary}
            </p>
          )}

          {kind === 'new' && <Choice {...field('project')} options={projects} label="Jira project" />}

          {kind === 'track' && (
            <p className="muted small">
              Enter an existing Jira issue key. NEXUS adds the <code>nexus-requirement</code> label while preserving existing labels.
            </p>
          )}

          {kind === 'work' && (
            <>
              <Radios
                name="mode"
                value={form.mode}
                disabled={saving}
                change={field('mode').change}
                options={[
                  { label: 'Link an existing Jira issue', value: 'existing' },
                  { label: 'Create and link a new Jira issue', value: 'new' },
                ]}
              />
              <Choice {...field('relation')} options={relations} disabled={saving || !relations.length} label="Issue link relationship" />
              {created && (
                <div className="callout callout-warn enter">
                  <div className="callout-body">
                    <Icon name="warn" size={16} weight="bold" />
                    <span>Created {created}. Retry linking with this issue key if needed.</span>
                  </div>
                </div>
              )}
            </>
          )}

          {(kind === 'track' || (kind === 'work' && !creating)) && (
            <Field {...field('key')} label="Jira issue key" limit={64} placeholder="APP-42" hint="Use uppercase project key and number, e.g. APP-42." />
          )}

          {creating && (
            <>
              {kind === 'work' && <p className="muted small">New delivery issue will be created in project {form.project}.</p>}
              <Choice {...field('type')} options={types} disabled={saving || !types.length} label="Issue type" />
              <Field {...field('summary')} label="Summary" placeholder="Short requirement or task summary" />
              <p className="hint">If your Jira project enforces custom required fields, create the issue in Jira first and track its key.</p>
            </>
          )}

          {(kind === 'new' || kind === 'criteria') && (
            <Field
              {...field('criteria')}
              label="Acceptance criteria"
              rows={5}
              limit={2410}
              placeholder="One verifiable outcome per line…"
              hint="Enter 1 to 10 unique lines. Editing a criterion invalidates its earlier evidence; removing a line removes its evidence."
            />
          )}

          {removing && (
            <div className="callout callout-warn enter" role="alert">
              <div className="callout-body">
                <Icon name="warn" size={18} weight="bold" />
                <div>
                  <strong>This change removes saved evidence.</strong> One or more criteria with recorded proof were deleted. Submit again to confirm removal.
                </div>
              </div>
            </div>
          )}

          {kind === 'proof' && (
            <>
              <p className="modal-ref">{row.criteria[index].text}</p>
              <Choice
                {...field('source')}
                label="Supporting delivery issue"
                options={row.work.map(w => ({ label: w.key + ' · ' + w.fields.summary, value: w.key }))}
              />
              <Field
                {...field('note')}
                label="Observed verification result"
                rows={3}
                limit={400}
                placeholder="Describe the test, PR check, or behavior observed…"
                hint="Minimum 10 characters. The AI reads this after you save and flags what looks weak. Do not paste secrets or personal data."
              />
              <Field
                {...field('url')}
                label="External reference URL (optional)"
                limit={600}
                placeholder="https://bitbucket.org/org/repo/pull-requests/12"
                hint="HTTPS link to a pull request, CI run, or test report."
              />
            </>
          )}

          {kind === 'review' && (
            <>
              <div className="row row-between modal-ref">
                <span className="row">
                  {actor?.displayName && <Avatar name={actor.displayName} size="xs" />}
                  <span>Reviewer: <strong>{actor?.displayName ?? actor?.error ?? 'Loading Jira profile…'}</strong></span>
                </span>
                {row.criteria.length > 0 && (
                  <span className="small muted">{row.covered}/{row.criteria.length} covered</span>
                )}
              </div>
              {!row.complete && (
                <div className="callout callout-warn enter">
                  <div className="callout-body">
                    <Icon name="warn" size={16} weight="bold" />
                    <span>Verification unlocks once all linked delivery issues are Done and every criterion has current evidence.</span>
                  </div>
                </div>
              )}
              <Radios
                name="decision"
                value={form.decision}
                disabled={saving}
                change={field('decision').change}
                options={Object.entries(outcomes)
                  .filter(([key]) => key !== 'verified' || row.complete)
                  .map(([value, text]) => ({ label: value === 'verified' ? 'Verify requirement' : text, value }))}
              />
              <Field
                {...field('reason')}
                label="Decision rationale"
                rows={3}
                limit={400}
                placeholder="Explain what was verified or why follow-up is required…"
                hint="Minimum 10 characters. Saved to the shared Jira issue audit history."
              />
            </>
          )}

          {kind === 'transition' && (
            <>
              <p className="modal-ref">
                <Ext href={'/browse/' + issue.key} className="issue-key">
                  <span>{issue.key}</span>
                  <Icon name="arrow" size={12} />
                </Ext>
                {' · '}
                {issue.fields.summary}
              </p>
              <p className="muted small">
                Current Jira status: <strong>{issue.fields.status.name}</strong>.
              </p>
              {moves.length > 0 ? (
                <Choice {...field('transition')} options={moves} label="Target transition" />
              ) : (
                !loading && !failed && <p className="hint">No direct screenless transitions available. Open the issue in Jira to transition with required fields.</p>
              )}
            </>
          )}

          {loading && <p className="muted small" role="status">Loading Jira options…</p>}

          {(failed?.error || error) && (
            <div className="callout callout-err enter" role="alert">
              <div className="callout-body">
                <Icon name="warn" size={18} weight="bold" />
                <div><strong>Action failed.</strong> {failed?.error || error}</div>
                {failed && <button type="button" className="btn btn-sm" onClick={failed.retry}>Retry options</button>}
              </div>
            </div>
          )}
        </div>

        <footer className="modal-foot">
          <button type="button" className="btn btn-subtle" onClick={close} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={disabled}>
            {saving ? 'Saving…' : label}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
