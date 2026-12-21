import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dropdown } from './Dropdown.jsx';
import { Icon, Logo } from './ui.jsx';

function Pager({ issueKey, rows, select }) {
  const index = useMemo(() => rows.findIndex(row => row.issue.key === issueKey), [rows, issueKey]);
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
  const options = useMemo(() => [{ value: '', label: 'All projects' }, ...choices], [choices]);
  return (
    <>
      <span className="sr" id={id}>Jira project</span>
      <Dropdown
        value={project}
        labelledBy={id}
        options={options}
        onChange={change}
      />
    </>
  );
}

function RequirementSearch({ query, setQuery, search }) {
  const [draft, setDraft] = useState(query);
  const timer = useRef(null);

  useLayoutEffect(() => {
    setDraft(query);
    return () => clearTimeout(timer.current);
  }, [query]);

  const change = value => {
    setDraft(value);
    clearTimeout(timer.current);
    if (!value) setQuery('');
    else timer.current = setTimeout(() => setQuery(value), 120);
  };
  const submit = event => {
    event.preventDefault();
    clearTimeout(timer.current);
    setQuery(draft);
    search();
  };
  return (
    <form className="search-box" role="search" onSubmit={submit}>
      <Icon name="search" size={16} />
      <label className="sr" htmlFor="req-search">Search requirements</label>
      <input
        id="req-search"
        type="search"
        value={draft}
        placeholder="Search requirements"
        onChange={event => change(event.target.value)}
      />
      {draft && (
        <button type="button" className="icon-btn search-clear" aria-label="Clear search" onClick={() => change('')}>
          <Icon name="close" size={12} />
        </button>
      )}
    </form>
  );
}

export function Topbar({ title, scope, issueKey, rows, picker, loading, cooldown, query, setQuery, search, select, leave, refresh, open }) {
  return (
    <header className="topbar">
      <div className="mobile-brand">
        <Logo />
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
        <RequirementSearch query={query} setQuery={setQuery} search={search} />
        <button
          type="button"
          className={'icon-btn icon-btn-solid' + (loading ? ' is-loading' : '')}
          title="Refresh from Jira"
          aria-label="Refresh from Jira"
          disabled={loading || cooldown}
          onClick={refresh}
        >
          <Icon name="refresh" size={16} />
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
