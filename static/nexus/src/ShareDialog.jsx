import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { plural } from './lib/format.js';
import { useModal } from './lib/useModal.js';

function Choice({ value, picked, pick, title, note, disabled }) {
  return (
    <label className={'radio role-option' + (picked ? ' radio-on' : '')}>
      <input type="radio" name="audience" value={value} checked={picked} disabled={disabled} onChange={pick} />
      <span className="role-text">
        <strong>{title}</strong>
        <small>{note}</small>
      </span>
    </label>
  );
}

function RoleChips({ roles, chosen, people, toggle }) {
  return (
    <fieldset className="chip-field enter">
      <legend className="field-label">Roles that can open this chat</legend>
      <div className="chips">
        {roles.map(role => (
          <button
            key={role.id}
            type="button"
            className={'chip' + (chosen.includes(role.id) ? ' chip-on' : '')}
            aria-pressed={chosen.includes(role.id)}
            onClick={() => toggle(role.id)}
          >
            {role.name}
          </button>
        ))}
      </div>
      <span className="muted small">
        Only people who have these roles when you save get access. Someone who switches to a role later does not.
        {people >= 0 && ' Now open to ' + plural(people, 'person', 'people') + '. Save again to include new ones.'}
      </span>
    </fieldset>
  );
}

function StopSharing({ busy, stop }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" className="btn btn-subtle modal-foot-start" disabled={busy} onClick={() => setConfirming(true)}>
        Stop sharing
      </button>
    );
  }
  return (
    <div className="role-confirm share-stop enter">
      <span>Stop sharing? This deletes the shared copy with everyone's messages. Your private chat stays.</span>
      <button type="button" className="btn btn-sm btn-danger" autoFocus disabled={busy} onClick={stop}>Delete shared chat</button>
      <button type="button" className="btn btn-sm btn-subtle" disabled={busy} onClick={() => setConfirming(false)}>Keep</button>
    </div>
  );
}

export function ShareDialog({ audience, people, roles, save, stop, close }) {
  const { ref, leave, className } = useModal();
  const [editing] = useState(Boolean(stop));
  const [scope, setScope] = useState(Array.isArray(audience) ? 'roles' : audience ?? '');
  const [chosen, setChosen] = useState(Array.isArray(audience) ? audience : []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const known = chosen.filter(id => roles.some(role => role.id === id));
  const ready = scope === 'all' || (scope === 'roles' && known.length > 0);

  const attempt = async request => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await request();
      leave(close);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby="share-title"
      aria-describedby="share-intro"
      onCancel={event => {
        event.preventDefault();
        if (!busy) leave(close);
      }}
    >
      <form
        onSubmit={event => {
          event.preventDefault();
          if (ready) attempt(() => save(scope === 'all' ? 'all' : known));
        }}
      >
        <header className="modal-head">
          <div>
            <h2 id="share-title">{editing ? 'Who can open this chat' : 'Share this chat'}</h2>
            <p id="share-intro" className="muted">
              {editing ? 'People with access can read everything and ask questions.' : 'This makes a shared copy. Your own chat stays private.'}
            </p>
          </div>
          <button type="button" className="icon-btn" disabled={busy} onClick={() => leave(close)} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </header>
        <div className="modal-body">
          <div className="role-list" role="radiogroup" aria-labelledby="share-title">
            <Choice
              value="all"
              picked={scope === 'all'}
              pick={() => setScope('all')}
              disabled={busy}
              title="Everyone"
              note="Anyone who can open NEXUS on this Jira site"
            />
            <Choice
              value="roles"
              picked={scope === 'roles'}
              pick={() => setScope('roles')}
              disabled={busy || !roles.length}
              title="Only some roles"
              note="People who chose one of the roles you pick"
            />
          </div>
          {scope === 'roles' && (
            <RoleChips
              roles={roles}
              chosen={known}
              people={Array.isArray(audience) ? people : undefined}
              toggle={id => setChosen(known.includes(id) ? known.filter(item => item !== id) : [...known, id])}
            />
          )}
          <p className="muted small">
            NEXUS hides an answer from anyone who cannot open the Jira projects behind it. It does not check issue security levels for issues the answer does not name.
          </p>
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
          {editing && stop && <StopSharing busy={busy} stop={() => attempt(stop)} />}
          <button type="button" className="btn btn-subtle" disabled={busy} onClick={() => leave(close)}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !ready}>{editing ? 'Save access' : 'Share chat'}</button>
        </footer>
      </form>
    </dialog>
  );
}
