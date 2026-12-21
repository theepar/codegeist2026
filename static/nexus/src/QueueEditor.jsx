import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { plural } from './lib/format.js';
import { saveQueues } from './lib/jira.js';
import { colors, defaultQueues, describeQueue, MAX_NAME, newQueue, owners, queueRows, stageNames } from './lib/queues.js';
import { useModal } from './lib/useModal.js';

const toggled = (list, value) => (list.includes(value) ? list.filter(item => item !== value) : [...list, value]);

function moved(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function Chips({ label, hint, options, selected, toggle }) {
  return (
    <fieldset className="chip-field">
      <legend className="field-label">{label}</legend>
      <div className="chips">
        {options.map(option => (
          <button
            key={option}
            type="button"
            className={'chip' + (selected.includes(option) ? ' chip-on' : '')}
            aria-pressed={selected.includes(option)}
            onClick={() => toggle(option)}
          >
            {option}
          </button>
        ))}
      </div>
      {hint && <span className="hint">{hint}</span>}
    </fieldset>
  );
}

function QueueForm({ queue, statuses, change }) {
  const owner = owners.find(item => item.value === queue.owner).label;
  return (
    <div className="queue-form">
      <label className="field" htmlFor={'name-' + queue.id}>
        <span className="field-label">Name</span>
        <input
          id={'name-' + queue.id}
          type="text"
          value={queue.name}
          maxLength={MAX_NAME}
          placeholder="Waiting on evidence"
          autoFocus={!queue.name}
          onChange={event => change({ name: event.target.value })}
        />
      </label>
      <fieldset className="chip-field">
        <legend className="field-label">Color</legend>
        <div className="swatches">
          {colors.map(color => (
            <button
              key={color}
              type="button"
              className={'swatch dot-' + color}
              aria-label={color}
              aria-pressed={queue.color === color}
              onClick={() => change({ color })}
            >
              {queue.color === color && <Icon name="tick" size={14} weight="bold" />}
            </button>
          ))}
        </div>
      </fieldset>
      <Chips
        label="Trace step"
        hint={queue.stages.length ? undefined : 'None selected means any step.'}
        options={stageNames}
        selected={queue.stages}
        toggle={value => change({ stages: toggled(queue.stages, value) })}
      />
      {statuses.length > 0 && (
        <Chips
          label="Jira status"
          hint={queue.statuses.length ? undefined : 'None selected means any status.'}
          options={statuses}
          selected={queue.statuses}
          toggle={value => change({ statuses: toggled(queue.statuses, value) })}
        />
      )}
      <Chips
        label="Assignee"
        options={owners.map(item => item.label)}
        selected={[owner]}
        toggle={label => change({ owner: owners.find(item => item.label === label).value })}
      />
    </div>
  );
}

function QueueItem({ queue, index, total, count, expanded, statuses, expand, change, move, remove }) {
  const name = queue.name.trim() || 'New queue';
  return (
    <li className={'queue-item' + (expanded ? ' queue-item-open' : '')}>
      <div className="queue-row">
        <button type="button" className="queue-toggle" aria-expanded={expanded} onClick={expand}>
          <span className={'status-dot dot-' + queue.color} aria-hidden="true" />
          <span className="queue-text">
            <strong>{name}</strong>
            <small>{describeQueue(queue)}</small>
          </span>
          <span className="queue-count">{plural(count, 'match', 'matches')}</span>
        </button>
        <span className="queue-tools">
          <button type="button" className="icon-btn" disabled={index === 0} aria-label={'Move ' + name + ' up'} onClick={() => move(index - 1)}>
            <Icon name="up" size={16} />
          </button>
          <button type="button" className="icon-btn" disabled={index === total - 1} aria-label={'Move ' + name + ' down'} onClick={() => move(index + 1)}>
            <Icon name="down" size={16} />
          </button>
          <button type="button" className="icon-btn" aria-label={'Delete ' + name} onClick={remove}>
            <Icon name="trash" size={16} />
          </button>
        </span>
      </div>
      {expanded && <QueueForm queue={queue} statuses={statuses} change={change} />}
    </li>
  );
}

export function QueueEditor({ queues, rows, accountId, close, saved }) {
  const { ref, leave, className } = useModal();
  const [draft, setDraft] = useState(queues);
  const [openId, setOpenId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const incomplete = draft.some(queue => !queue.name.trim());
  const statuses = [...new Set([...rows.map(row => row.issue.fields.status.name), ...draft.flatMap(queue => queue.statuses)])].sort();

  const change = (id, patch) => setDraft(list => list.map(queue => (queue.id === id ? { ...queue, ...patch } : queue)));

  const add = () => {
    const queue = newQueue(draft.length);
    setDraft([...draft, queue]);
    setOpenId(queue.id);
  };

  const submit = async event => {
    event.preventDefault();
    if (saving || incomplete) return;
    setSaving(true);
    setError('');
    try {
      const stored = await saveQueues(accountId, draft);
      leave(() => saved(stored));
    } catch (failure) {
      setError(failure.message || 'The queues could not be saved. Try again.');
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className={className + ' modal-wide'}
      aria-labelledby="queues-title"
      onCancel={event => {
        event.preventDefault();
        if (!saving) leave(close);
      }}
    >
      <form onSubmit={submit} noValidate>
        <header className="modal-head">
          <div>
            <h2 id="queues-title">Status queues</h2>
            <p className="muted">Add as many as you need. Only you see them, on any device.</p>
          </div>
          <button type="button" className="icon-btn" onClick={() => leave(close)} disabled={saving} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="modal-body">
          {!draft.length && <p className="empty-inline">No queues. Add one to pin a group of requirements to the sidebar.</p>}
          <ul className="queue-list">
            {draft.map((queue, index) => (
              <QueueItem
                key={queue.id}
                queue={queue}
                index={index}
                total={draft.length}
                count={queueRows(queue, rows, accountId).length}
                expanded={openId === queue.id}
                statuses={statuses}
                expand={() => setOpenId(current => (current === queue.id ? null : queue.id))}
                change={patch => change(queue.id, patch)}
                move={to => setDraft(list => moved(list, index, to))}
                remove={() => setDraft(list => list.filter(item => item.id !== queue.id))}
              />
            ))}
          </ul>
          <button type="button" className="btn queue-add" onClick={add} disabled={saving}>
            <Icon name="plus" size={16} weight="bold" />
            Add queue
          </button>
          {incomplete && <p className="hint" role="status">Give every queue a name to save.</p>}
          {error && (
            <div className="callout callout-err enter" role="alert">
              <div className="callout-body">
                <Icon name="warn" size={16} weight="bold" />
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>
        <footer className="modal-foot">
          <button type="button" className="btn btn-subtle modal-foot-start" disabled={saving} onClick={() => setDraft(defaultQueues)}>
            Reset to default
          </button>
          <button type="button" className="btn btn-subtle" disabled={saving} onClick={() => leave(close)}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={saving || incomplete}>{saving ? 'Saving' : 'Save queues'}</button>
        </footer>
      </form>
    </dialog>
  );
}
