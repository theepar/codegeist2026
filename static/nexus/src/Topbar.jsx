import React from 'react';
import { Dropdown } from './Dropdown.jsx';
import { Icon, Logo } from './ui.jsx';
import { roleLabel } from './lib/useRoles.js';

function Pager({ issueKey, rows, select }) {
  const index = rows.findIndex(row => row.issue.key === issueKey);
  if (index < 0 || rows.length < 2) return null;
  const previous = rows[index - 1]?.issue.key;
  const next = rows[index + 1]?.issue.key;
  return (
    <span className="pager">
      <button type="button" className="icon-btn" disabled={!previous} aria-label="Previous requirement" onClick={() => select(previous)}>
        <Icon name="up" size={16} />
      </button>
      <button type="button" className="icon-btn" disabled={!next} aria-label="Next requirement" onClick={() => select(next)}>
        <Icon name="down" size={16} />
      </button>
      <span className="pager-count">{index + 1} of {rows.length}</span>
    </span>
  );
}

export function ProjectPicker({ id, project, choices, change }) {
  return (
    <>
      <span className="sr" id={id}>Jira project</span>
      <Dropdown
        value={project}
        labelledBy={id}
        options={[{ value: '', label: 'All projects' }, ...choices]}
        onChange={change}
      />
    </>
  );
}

export function Topbar({ title, scope, issueKey, rows, picker, loading, query, setQuery, search, select, leave, refresh, open, awake, roles, openRoles }) {
  const submit = event => {
    event.preventDefault();
    search();
  };
  return (
    <header className="topbar">
      <div className="mobile-brand">
        <Logo />
        <button type="button" className="btn btn-sm role-switch" disabled={!roles} aria-label={'Your role: ' + roleLabel(roles)} onClick={openRoles}>
          <span>{roleLabel(roles)}</span>
        </button>
        <button type="button" className={'icon-btn icon-btn-solid' + (awake ? ' mic-awake' : '')} aria-label="Speak to NEXUS" onClick={() => open({ kind: 'voice' })}>
          <Icon name="mic" size={18} />
        </button>
      </div>
      <div className="heading">
        <h1>{title}</h1>
        {issueKey ? (
          <nav className="crumbs" aria-label="Breadcrumb">
            <button type="button" className="crumb-link" onClick={leave}>Requirements</button>
            <Icon name="caret" size={12} />
            <span className="crumb-current" aria-current="page">{issueKey}</span>
            <Pager issueKey={issueKey} rows={rows} select={select} />
          </nav>
        ) : (
          <p className="crumbs">{scope}</p>
        )}
      </div>
      <div className="toolbar">
        <div className="mobile-picker">{picker}</div>
        <form className="search-box" role="search" onSubmit={submit}>
          <Icon name="search" size={16} />
          <label className="sr" htmlFor="req-search">Search requirements</label>
          <input
            id="req-search"
            type="search"
            value={query}
            placeholder="Search requirements"
            onChange={event => setQuery(event.target.value)}
          />
          {query && (
            <button type="button" className="icon-btn search-clear" aria-label="Clear search" onClick={() => setQuery('')}>
              <Icon name="close" size={12} />
            </button>
          )}
        </form>
        <button
          type="button"
          className={'icon-btn icon-btn-solid' + (loading ? ' is-loading' : '')}
          title="Refresh from Jira"
          aria-label="Refresh from Jira"
          onClick={refresh}
        >
          <Icon name="refresh" size={16} />
        </button>
        <button type="button" className={'btn toolbar-speak' + (awake ? ' mic-awake' : '')} title={awake ? 'Listening for “Hey NEXUS”' : 'Speak to NEXUS'} onClick={() => open({ kind: 'voice' })}>
          <Icon name="mic" size={16} />
          {awake ? 'Say “Hey NEXUS”' : 'Speak'}
        </button>
        <button type="button" className="btn" onClick={() => open({ kind: 'track' })}>
          Track<span className="hide-xs">issue</span>
        </button>
        <button type="button" className="btn btn-primary" onClick={() => open({ kind: 'new' })}>
          <Icon name="plus" size={16} weight="bold" />
          <span className="hide-xs">New requirement</span>
          <span className="show-xs">New</span>
        </button>
      </div>
    </header>
  );
}
