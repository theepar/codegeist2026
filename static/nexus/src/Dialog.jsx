import React, { useEffect, useRef, useState } from 'react';
import * as jira from './lib/jira.js';
import { attachProof, decide, outcomes, parseCriteria } from './lib/trace.js';
import { Ext } from './ui.jsx';

const titles = {
  new: 'New requirement', track: 'Track a Jira issue', criteria: 'Acceptance criteria',
  work: 'Link delivery work', proof: 'Record evidence', review: 'Review requirement',
  transition: 'Change Jira status',
};

const buttons = {
  new: 'Create requirement', track: 'Track requirement', criteria: 'Save criteria',
  work: 'Link issue', proof: 'Save evidence', review: 'Save decision', transition: 'Change status',
};

// Labelled native <select>. Options are { label, value } pairs.
function Choice({ name, label, value, options, change, disabled }) {
  return (
    <label className="field" htmlFor={name}>
      <span className="field-label">{label}</span>
      <select id={name} name={name} value={value} disabled={disabled} onChange={event => change(event.target.value)}>
        <option value="" disabled>Select…</option>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

// Labelled text input, or a textarea when `rows` is given.
function Field({ name, label, value, change, limit = 240, rows, hint, disabled }) {
  const props = { id: name, name, value, maxLength: limit, disabled, onChange: event => change(event.target.value) };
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
          <input type="radio" name={name} value={option.value} checked={value === option.value}
            disabled={disabled} onChange={() => change(option.value)} />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function initialForm(action, row, project) {
  const item = row?.criteria[action.index];
  const chosen = row?.work.find(work => item?.proof?.work === work.key) ?? row?.work[0];
  // An AI suggestion can pre-fill the form. The person still reviews and saves it.
  const prefill = action.prefill ?? {};
  const existing = row?.criteria.map(c => c.text) ?? [];
  const merged = [...new Set([...existing, ...(prefill.criteria ?? [])])].slice(0, 10);
  return {
    project: row?.issue.fields.project.key ?? project, type: '', summary: prefill.summary ?? '', key: '',
    criteria: merged.join('\n'),
    relation: '', mode: 'existing', transition: '', source: chosen?.key ?? '',
    note: item?.status === 'Current' ? item.proof.note : '', url: item?.proof?.url ?? '',
    reason: '', decision: '',
  };
}

// Loads the Jira-provided option lists (issue types, link types, transitions) an action needs.
function useChoices(kind, project, creating, issue, update) {
  const [types, setTypes] = useState([]);
  const [relations, setRelations] = useState([]);
  const [moves, setMoves] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError('');
      try {
        if (kind === 'work') {
          const links = await jira.linkTypes();
          if (!active) return;
          setRelations(links);
          update(f => ({ ...f, relation: f.relation || links.find(l => l.value === 'Relates')?.value || '' }));
        }
        if (kind === 'transition') {
          const options = await jira.transitions(issue);
          if (active) setMoves(options);
        }
        if (creating && project) {
          const options = await jira.issueTypes(project);
          if (!active) return;
          setTypes(options);
          const preferred = kind === 'new' ? 'Story' : 'Task';
          const choice = options.find(t => t.label === preferred) ?? options.find(t => t.label === 'Task');
          update(f => ({ ...f, type: choice?.value ?? options[0].value }));
        }
      } catch (error) {
        if (active) setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [kind, project, creating, issue, update]);
  return { types, relations, moves, loading, loadError };
}

async function applyAction(action, row, form, rememberWork) {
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
      ...fresh.trace, criteria: parseCriteria(form.criteria, fresh.trace.criteria),
    }));
  }
  if (kind === 'proof') {
    await jira.save(row, fresh => attachProof(fresh, index, form.source, form.note.trim(), form.url.trim()));
  }
  if (kind === 'review') {
    await jira.save(row, fresh => decide(fresh, form.decision, form.reason.trim()));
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

export function Dialog({ action, row, projects, project, close, saved }) {
  const { kind, issue, index } = action;
  const ref = useRef(null);
  const [form, update] = useState(() => initialForm(action, row, project));
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState('');
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const [error, setError] = useState('');
  const creating = kind === 'new' || (kind === 'work' && form.mode === 'new');
  const { types, relations, moves, loading, loadError } = useChoices(kind, form.project, creating, issue, update);

  // The native <dialog> gives us a focus trap, Escape to close, and a backdrop for free.
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const field = name => ({
    name, value: form[name], disabled: saving,
    change: value => update(old => ({ ...old, [name]: value, ...(name === 'project' && { type: '' }) })),
  });
  const rememberWork = key => {
    setCreated(key);
    update(old => ({ ...old, key, mode: 'existing' }));
  };
  const submit = async event => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      // Editing criteria can orphan saved evidence. Ask once before discarding it.
      if (kind === 'criteria' && pendingRemoval !== form.criteria) {
        const next = parseCriteria(form.criteria, row.trace.criteria);
        const lost = row.trace.criteria.filter(c => c.proof).length - next.filter(c => c.proof).length;
        if (lost > 0) {
          setPendingRemoval(form.criteria);
          setSaving(false);
          return;
        }
      }
      const key = await applyAction(action, row, form, rememberWork);
      saved(key, kind, form.project);
    } catch (err) {
      setError(err.message || 'Unable to save. Refresh and try again.');
      setSaving(false);
    }
  };
  const disabled = loading || saving || Boolean(loadError) || !canSave(kind, form, creating);
  const removing = kind === 'criteria' && pendingRemoval === form.criteria;
  const label = removing ? 'Remove evidence and save' : kind === 'work' && creating ? 'Create and link' : buttons[kind];

  return (
    <dialog ref={ref} className="modal" aria-labelledby="dialog-title"
      onCancel={event => { event.preventDefault(); if (!saving) close(); }}>
      <form onSubmit={submit} noValidate>
        <header className="modal-head">
          <h2 id="dialog-title">{titles[kind]}</h2>
          <button type="button" className="banner-close" onClick={close} disabled={saving} aria-label="Close">×</button>
        </header>
        <div className="modal-body">
          {row && issue?.key !== row.issue.key && <p className="modal-ref">{row.issue.key} · {row.issue.fields.summary}</p>}
          {kind === 'new' && <Choice {...field('project')} options={projects} label="Jira project" />}
          {kind === 'track' && <p className="muted">Enter an existing issue key. NEXUS adds the nexus-requirement label and keeps its other labels.</p>}
          {kind === 'work' && (
            <>
              <Radios name="mode" value={form.mode} disabled={saving} change={field('mode').change}
                options={[{ label: 'Link an existing issue', value: 'existing' }, { label: 'Create a new issue', value: 'new' }]} />
              <Choice {...field('relation')} options={relations} label="Jira link type" />
              {created && <p className="note-warn">Created {created}. Retry the link with this key if needed.</p>}
            </>
          )}
          {(kind === 'track' || (kind === 'work' && !creating)) && (
            <Field {...field('key')} label="Jira issue key" limit={64} hint="For example, APP-42" />
          )}
          {creating && (
            <>
              {kind === 'work' && <p className="muted">New work will be created in {form.project}.</p>}
              <Choice {...field('type')} options={types} label="Issue type" />
              <Field {...field('summary')} label="Summary" />
              <p className="hint">If the project requires other fields, create the issue in Jira and use its key here.</p>
            </>
          )}
          {(kind === 'new' || kind === 'criteria') && (
            <Field {...field('criteria')} label="Acceptance criteria" rows={5} limit={2410}
              hint="Enter one result per line, up to 10. Edited criteria need fresh evidence. Removing a line removes its evidence." />
          )}
          {removing && (
            <div className="banner banner-warn" role="alert">
              <div><strong>This edit removes saved evidence.</strong> Some results no longer match a line. To keep the earlier evidence, edit wording first and add or remove lines in a separate save.</div>
            </div>
          )}
          {kind === 'proof' && (
            <>
              <p className="modal-ref">{row.criteria[index].text}</p>
              <Choice {...field('source')} label="Linked Jira issue"
                options={row.work.map(w => ({ label: w.key + ' · ' + w.fields.summary, value: w.key }))} />
              <Field {...field('note')} label="Observed result" rows={3} limit={400}
                hint="Describe what you checked in at least 10 characters. Keep personal data and secrets out." />
              <Field {...field('url')} label="Pull request or test report URL (optional)" limit={600}
                hint="Use HTTPS. Reviewers open this link themselves. NEXUS does not fetch its contents." />
            </>
          )}
          {kind === 'review' && (
            <>
              {row.criteria.length > 0 && <p className="muted">{row.covered} of {row.criteria.length} criteria have current evidence.</p>}
              {!row.complete && <p className="note-warn">Verification unlocks after all linked work is Done and each criterion has current evidence.</p>}
              <Radios name="decision" value={form.decision} disabled={saving} change={field('decision').change}
                options={Object.entries(outcomes).filter(([key]) => key !== 'verified' || row.complete)
                  .map(([value, text]) => ({ label: value === 'verified' ? 'Verify requirement' : text, value }))} />
              <Field {...field('reason')} label="Reason" rows={3} limit={400}
                hint="Enter at least 10 characters. This decision and its reason are visible to people who can see the issue." />
            </>
          )}
          {kind === 'transition' && (
            <>
              <Ext href={'/browse/' + issue.key}>{issue.key} · {issue.fields.summary}</Ext>
              <p className="muted">Current status is {issue.fields.status.name}. This action changes the issue in Jira.</p>
              {moves.length > 0 && <Choice {...field('transition')} options={moves} label="Available transition" />}
              {!loading && <p className="hint">For other transitions or required fields, open the issue in Jira.</p>}
            </>
          )}
          {loading && <p className="muted" role="status">Checking Jira options…</p>}
          {(error || loadError) && <div className="banner banner-warn" role="alert"><div><strong>Action incomplete.</strong> {error || loadError}</div></div>}
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn btn-ghost" onClick={close} disabled={saving}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={disabled}>{saving ? 'Saving…' : label}</button>
        </footer>
      </form>
    </dialog>
  );
}
