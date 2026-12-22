import React, { useEffect, useState } from 'react';
import { Icon, Logo } from './ui.jsx';
import { plural } from './lib/format.js';
import { canManageRoles } from './lib/jira.js';
import {
  chooseRole, createRole, deleteRole, describePeople, groupByRole, loadPeople, loadRoles, MAX_ROLE_NAME, MAX_ROLE_NOTE,
} from './lib/roles.js';
import { useModal } from './lib/useModal.js';

function deleteImpact(count) {
  if (count === null) return ' People with this role will choose again.';
  return count ? ' ' + plural(count, 'person has', 'people have') + ' this role and will choose again.' : '';
}

function DeleteConfirm({ role, count, busy, remove, keep }) {
  return (
    <div className="role-confirm enter">
      <span>
        {'Delete ' + role.name + '?' + deleteImpact(count)}
      </span>
      <button type="button" className="btn btn-sm btn-danger" autoFocus aria-label={'Delete role ' + role.name} disabled={busy} onClick={remove}>Delete role</button>
      <button type="button" className="btn btn-sm btn-subtle" disabled={busy} onClick={keep}>Keep</button>
    </div>
  );
}

function RoleOption({ role, people, picked, busy, pick, askDelete }) {
  return (
    <div className="role-row">
      <label className={'radio role-option' + (picked ? ' radio-on' : '')}>
        <input type="radio" name="role" value={role.id} checked={picked} disabled={busy} onChange={pick} />
        <span className="role-text">
          <strong>{role.name}</strong>
          {role.note && <small>{role.note}</small>}
          {people && <small className="role-people">{people}</small>}
        </span>
      </label>
      {askDelete && (
        <button type="button" className="icon-btn" aria-label={'Delete ' + role.name} disabled={busy} onClick={askDelete}>
          <Icon name="trash" size={16} />
        </button>
      )}
    </div>
  );
}

function RoleForm({ busy, add, cancel }) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  return (
    <form
      className="role-form enter"
      onSubmit={event => {
        event.preventDefault();
        if (name.trim() && !busy) add(name, note);
      }}
    >
      <label className="field" htmlFor="role-name">
        <span className="field-label">Role name</span>
        <input
          id="role-name"
          type="text"
          value={name}
          maxLength={MAX_ROLE_NAME}
          placeholder="Security reviewer"
          autoFocus
          onChange={event => setName(event.target.value)}
        />
      </label>
      <label className="field" htmlFor="role-note">
        <span className="field-label">What this role does (optional)</span>
        <input
          id="role-note"
          type="text"
          value={note}
          maxLength={MAX_ROLE_NOTE}
          placeholder="Checks evidence for security criteria"
          onChange={event => setNote(event.target.value)}
        />
      </label>
      <div className="row">
        <button type="submit" className="btn" disabled={busy || !name.trim()}>Add role</button>
        <button type="button" className="btn btn-subtle" disabled={busy} onClick={cancel}>Cancel</button>
      </div>
    </form>
  );
}

function Welcome({ removed }) {
  return (
    <div className="role-welcome">
      <Logo />
      <h2 id="role-title">{removed ? 'Choose a new role' : 'Welcome to NEXUS'}</h2>
      <p id="role-intro" className="muted">
        {removed
          ? 'Your earlier role was deleted. Choose another one to continue.'
          : 'Choose the role that fits your work. Your team can see it, and you can change it later.'}
      </p>
    </div>
  );
}

function useTeam(accountId, enabled) {
  const [admin, setAdmin] = useState(false);
  const [team, setTeam] = useState(null);

  useEffect(() => {
    if (!enabled || !accountId) return undefined;
    let active = true;
    canManageRoles().then(allowed => {
      if (active) setAdmin(allowed);
    }).catch(error => console.warn('Could not check for Jira admin access.', error));
    loadPeople(accountId).then(loaded => {
      if (active) setTeam(loaded);
    }).catch(error => {
      console.warn('Could not load who has which role.', error);
      if (active) setTeam({ error: true });
    });
    return () => { active = false; };
  }, [accountId, enabled]);
  return [admin, team];
}

export function RoleDialog({ state, accountId, change, close }) {
  const required = !state.mine;
  const { ref, leave, className } = useModal();
  const [picked, setPicked] = useState(state.mine);
  const [admin, team] = useTeam(accountId, !required);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const choice = state.roles.some(role => role.id === picked) ? picked : state.mine;
  const managing = admin && !required;
  const groups = team?.members ? groupByRole(team.members, { accountId, role: state.mine }) : null;

  const peopleIn = role => {
    if (required) return '';
    if (!team) return 'Loading people';
    if (team.error) return 'Could not load who has this role';
    return describePeople(groups.get(role.id) ?? [], team.names);
  };

  const attempt = async (request, done) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      done(await request());
    } catch (failure) {
      await loadRoles().then(change).catch(problem => console.warn('Could not refresh the roles.', problem));
      setError(failure.message);
    }
    setBusy(false);
  };

  const submit = event => {
    event.preventDefault();
    if (!choice) return;
    attempt(() => chooseRole(choice), next => leave(() => {
      change(next);
      close();
    }));
  };

  const add = (name, note) => attempt(() => createRole(name, note), next => {
    change(next);
    setAdding(false);
  });

  const remove = role => attempt(() => deleteRole(role.id), next => {
    change(next);
    setDeleting(null);
    setPicked(current => (current === role.id ? next.mine : current));
  });

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby="role-title"
      aria-describedby="role-intro"
      closedby={required ? 'none' : undefined}
      onCancel={event => {
        event.preventDefault();
        if (!required && !busy) leave(close);
      }}
    >
      {required ? <Welcome removed={state.removed} /> : (
        <header className="modal-head">
          <div>
            <h2 id="role-title">Roles</h2>
            <p id="role-intro" className="muted">
              {admin ? 'Choose your role. As a Jira admin, you can also add and delete roles.' : 'Choose your role. Jira admins can add and delete roles.'}
            </p>
          </div>
          <button type="button" className="icon-btn" disabled={busy} onClick={() => leave(close)} aria-label="Close dialog">
            <Icon name="close" size={16} />
          </button>
        </header>
      )}
      <div className="modal-body">
        <form id="role-choice" onSubmit={submit}>
          <div className="role-list" role="radiogroup" aria-labelledby="role-title">
            {state.roles.map(role => (deleting === role.id && managing ? (
              <DeleteConfirm
                key={role.id}
                role={role}
                count={groups ? groups.get(role.id)?.length ?? 0 : null}
                busy={busy}
                remove={() => remove(role)}
                keep={() => setDeleting(null)}
              />
            ) : (
              <RoleOption
                key={role.id}
                role={role}
                people={peopleIn(role)}
                picked={choice === role.id}
                busy={busy}
                pick={() => setPicked(role.id)}
                askDelete={managing && state.roles.length > 1 ? () => setDeleting(role.id) : undefined}
              />
            )))}
          </div>
        </form>
        {managing && (adding ? <RoleForm busy={busy} add={add} cancel={() => setAdding(false)} /> : (
          <button type="button" className="btn queue-add" disabled={busy} onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} weight="bold" />
            Add role
          </button>
        ))}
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
        {!required && <button type="button" className="btn btn-subtle" disabled={busy} onClick={() => leave(close)}>Cancel</button>}
        <button type="submit" form="role-choice" className="btn btn-primary" disabled={busy || !choice || choice === state.mine}>
          {required ? 'Continue' : 'Save role'}
        </button>
      </footer>
    </dialog>
  );
}
