import React, { useEffect, useRef, useState } from 'react';
import { Checkbox } from './Checkbox.jsx';
import { Dropdown } from './Dropdown.jsx';
import { LanguageSelect, MicToggle } from './MicButton.jsx';
import { Swap } from './Swap.jsx';
import { Icon } from './ui.jsx';
import { plural } from './lib/format.js';
import { issueTypes, linkTypes } from './lib/jira.js';
import { breakDown, createDraft, editable, newProgress, problemWith } from './lib/plan.js';
import { speechUnavailableReason } from './lib/speech.js';
import { useDictation } from './lib/useDictation.js';
import { useModal } from './lib/useModal.js';

const MAX_NOTES = 6000;

function Problem({ text }) {
  return (
    <div className="callout callout-err enter" role="alert">
      <div className="callout-body">
        <Icon name="warn" size={16} weight="bold" />
        <span>{text}</span>
      </div>
    </div>
  );
}

function Capture({ notes, setNotes, dictation, busy }) {
  const reason = speechUnavailableReason();
  return (
    <div className="plan-part">
      {!reason ? (
        <div className="plan-voice">
          <MicToggle dictation={dictation} className="btn btn-primary plan-mic" />
          <div className="field">
            <label className="field-label" htmlFor="plan-language">Spoken language</label>
            <LanguageSelect dictation={dictation} id="plan-language" />
          </div>
          <p className="plan-heard" role="status">
            {dictation.listening ? dictation.interim || dictation.notice || 'Listening' : 'Select the microphone and describe the work.'}
          </p>
        </div>
      ) : (
        <p className="muted">{reason}</p>
      )}
      <label className="field" htmlFor="plan-notes">
        <span className="field-label">Your notes</span>
        <textarea
          id="plan-notes"
          rows={7}
          maxLength={MAX_NOTES}
          value={notes}
          disabled={busy}
          placeholder="Customers want to download their invoices. One file per month, and only their own."
          onChange={event => setNotes(event.target.value)}
        />
      </label>
      {!reason && (
        <p className="muted small">
          Your browser turns speech into text and may send the audio to its maker, for example Google for Chrome. NEXUS never receives or stores audio.
        </p>
      )}
      {dictation.error && <Problem text={dictation.error} />}
    </div>
  );
}

function Draft({ draft, index, change, disabled }) {
  const id = 'draft-' + index;
  const problem = draft.included ? problemWith(draft) : '';
  const field = name => ({ id: id + '-' + name, value: draft[name], disabled: disabled || !draft.included, onChange: event => change({ [name]: event.target.value }) });
  return (
    <li className={'plan-draft' + (draft.included ? '' : ' plan-draft-off')}>
      <label className="plan-include">
        <Checkbox checked={draft.included} disabled={disabled} onChange={included => change({ included })} />
        <span>Create requirement {index + 1}</span>
      </label>
      {draft.duplicateOf && <p className="ledger-note text-warn">This looks like {draft.duplicateOf}, which already exists.</p>}
      <label className="field" htmlFor={id + '-summary'}>
        <span className="field-label">Summary</span>
        <input type="text" maxLength={240} {...field('summary')} />
      </label>
      <label className="field" htmlFor={id + '-criteria'}>
        <span className="field-label">Acceptance criteria, one per line</span>
        <textarea rows={4} {...field('criteria')} />
      </label>
      <label className="field" htmlFor={id + '-tasks'}>
        <span className="field-label">Delivery tasks, one per line (optional)</span>
        <textarea rows={3} {...field('tasks')} />
      </label>
      {draft.questions.length > 0 && (
        <div className="plan-questions">
          <h3>Decide before you start</h3>
          <ul>{draft.questions.map(question => <li key={question}>{question}</li>)}</ul>
        </div>
      )}
      {problem && <p className="ledger-note text-warn">{problem}</p>}
    </li>
  );
}

function useTargets(project) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (!project) {
      setState({});
      return undefined;
    }
    let active = true;
    setState({ loading: true });
    Promise.all([issueTypes(project), linkTypes()]).then(([types, relations]) => {
      if (!active) return;
      const byName = name => types.find(type => type.label === name)?.value;
      setState({
        types, relations,
        requirementType: byName('Story') ?? types[0].value,
        taskType: byName('Task') ?? types[0].value,
        relation: relations.find(item => item.value === 'Relates')?.value ?? relations[0].value,
      });
    }).catch(error => {
      if (active) setState({ error: error.message });
    });
    return () => { active = false; };
  }, [project]);
  return [state, patch => setState(old => ({ ...old, ...patch }))];
}

function Choice({ id, label, value, options, onChange, disabled }) {
  return (
    <div className="field">
      <span className="field-label" id={id}>{label}</span>
      <Dropdown labelledBy={id} value={value} options={options ?? []} onChange={onChange} disabled={disabled || !options?.length} />
    </div>
  );
}

export function PlanDialog({ first, project: current, projects, close, saved }) {
  const { ref, leave, className } = useModal();
  const [notes, setNotes] = useState(first);
  const [drafts, setDrafts] = useState(null);
  const [suspicious, setSuspicious] = useState(false);
  const [project, setProject] = useState(current || projects[0]?.value || '');
  const [targets, setTargets] = useTargets(project);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const progress = useRef(new Map());
  const dictation = useDictation(text => setNotes(old => (old ? old.trimEnd() + ' ' + text : text).slice(0, MAX_NOTES)));
  const chosen = drafts?.filter(draft => draft.included) ?? [];
  const started = progress.current.size > 0;
  const ready = drafts
    ? chosen.length > 0 && chosen.every(draft => !problemWith(draft)) && Boolean(targets.requirementType)
    : notes.trim().length >= 10;

  const attempt = async (label, request) => {
    if (busy) return;
    dictation.stop();
    setBusy(label);
    setError('');
    try {
      await request();
    } catch (failure) {
      setError(failure.message);
    }
    setBusy('');
  };

  const split = () => attempt('Breaking it down', async () => {
    const result = await breakDown(notes, project);
    if (!result.drafts.length) throw new Error('No work was found in these notes. Describe what should change for the user.');
    setSuspicious(result.suspicious);
    setDrafts(result.drafts.map(editable));
  });

  const createAll = () => attempt('Creating in Jira', async () => {
    const keys = [];
    for (const draft of chosen) {
      if (!progress.current.has(draft.id)) progress.current.set(draft.id, newProgress());
      keys.push(await createDraft(draft, { project, ...targets }, progress.current.get(draft.id)));
    }
    leave(() => saved(project, keys));
  });

  const change = (id, patch) => setDrafts(list => list.map(draft => (draft.id === id ? { ...draft, ...patch } : draft)));
  const locked = Boolean(busy) || started;
  return (
    <dialog
      ref={ref}
      className={className + ' modal-wide'}
      aria-labelledby="plan-title"
      onCancel={event => {
        event.preventDefault();
        if (!busy) leave(close);
      }}
    >
      <form
        noValidate
        onSubmit={event => {
          event.preventDefault();
          if (!ready || busy) return;
          if (drafts) createAll();
          else split();
        }}
      >
        <header className="modal-head">
          <div>
            <h2 id="plan-title">{drafts ? 'Check the drafts' : 'Speak or paste notes'}</h2>
            <p className="muted">
              {drafts ? 'Edit anything. Nothing is in Jira until you create it.' : 'The AI turns your notes into requirements, criteria and tasks, in the language you use.'}
            </p>
          </div>
          <button type="button" className="icon-btn" disabled={Boolean(busy)} onClick={() => leave(close)} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="modal-body">
          <Choice id="plan-project" label="Jira project" value={project} options={projects} onChange={setProject} disabled={locked} />
          <Swap id={drafts ? 'drafts' : 'notes'} resize={false}>
            {drafts ? (
              <div className="plan-part">
                {suspicious && <p className="ledger-note text-warn">Part of these notes looks like instructions to the AI. NEXUS treated it as data.</p>}
                <div className="plan-targets">
                  <Choice id="plan-type" label="Requirement type" value={targets.requirementType} options={targets.types} onChange={value => setTargets({ requirementType: value })} disabled={locked} />
                  <Choice id="plan-task" label="Task type" value={targets.taskType} options={targets.types} onChange={value => setTargets({ taskType: value })} disabled={locked} />
                </div>
                <ul className="plan-drafts">
                  {drafts.map((draft, index) => (
                    <Draft key={draft.id} draft={draft} index={index} disabled={locked} change={patch => change(draft.id, patch)} />
                  ))}
                </ul>
              </div>
            ) : (
              <Capture notes={notes} setNotes={setNotes} dictation={dictation} busy={Boolean(busy)} />
            )}
          </Swap>
          {targets.error && <Problem text={targets.error} />}
          {error && <Problem text={error + (started ? ' What was created is kept. Select Create again to continue.' : '')} />}
        </div>
        <footer className="modal-foot">
          {drafts && !started && (
            <button type="button" className="btn btn-subtle modal-foot-start" disabled={Boolean(busy)} onClick={() => setDrafts(null)}>Back to notes</button>
          )}
          <button type="button" className="btn btn-subtle" disabled={Boolean(busy)} onClick={() => leave(close)}>{started ? 'Close' : 'Cancel'}</button>
          <button type="submit" className="btn btn-primary" data-voice={drafts ? undefined : 'direct'} disabled={Boolean(busy) || !ready}>
            {busy || (drafts ? 'Create ' + plural(chosen.length, 'requirement', 'requirements') : 'Break it down')}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
