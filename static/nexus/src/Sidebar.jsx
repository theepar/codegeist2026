import React from 'react';
import { Avatar, Icon, Logo } from './ui.jsx';
import { plural } from './lib/format.js';
import { queueRows } from './lib/queues.js';
import { roleLabel } from './lib/useRoles.js';

export const views = [
  { id: 'overview', label: 'Release overview', short: 'Overview', icon: 'grid' },
  { id: 'requirements', label: 'Requirements', short: 'Requirements', icon: 'list' },
  { id: 'assistant', label: 'Assistant', short: 'Assistant', icon: 'compass' },
];

function PrimaryNav({ current, total, goto }) {
  return (
    <nav className="nav-section" aria-label="Primary views">
      <span className="nav-heading">Workspace</span>
      {views.map(item => {
        const active = current === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            aria-current={active ? 'page' : undefined}
            className={'nav-item' + (active ? ' nav-item-active' : '')}
            onClick={() => goto(item.id, item.id === 'requirements' ? 'all' : undefined)}
          >
            <Icon name={item.icon} size={18} weight={active ? 'bold' : 'regular'} />
            <span className="nav-text">{item.label}</span>
            <span className="nav-short">{item.short}</span>
            {item.id === 'requirements' && total > 0 && <span className="nav-badge">{total}</span>}
          </button>
        );
      })}
    </nav>
  );
}

function QueueNav({ queues, rows, accountId, activeId, goto, edit }) {
  return (
    <nav className="nav-section nav-filters" aria-label="Status queue">
      <div className="nav-heading-row">
        <span className="nav-heading">Status queue</span>
        <button
          type="button"
          className="icon-btn nav-edit"
          disabled={!accountId}
          title="Customize queues"
          aria-label="Customize queues"
          onClick={edit}
        >
          <Icon name="sliders" size={16} />
        </button>
      </div>
      {queues.map(queue => {
        const active = activeId === queue.id;
        return (
          <button
            key={queue.id}
            type="button"
            title={queue.name}
            aria-current={active ? 'true' : undefined}
            className={'nav-subitem' + (active ? ' nav-subitem-active' : '')}
            onClick={() => goto('requirements', queue.id)}
          >
            <span className={'status-dot dot-' + queue.color} aria-hidden="true" />
            <span className="nav-text">{queue.name}</span>
            <span className="nav-count">{queueRows(queue, rows, accountId).length}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Assist({ rows, ask }) {
  const ready = rows.filter(row => row.stage === 'Ready for review').length;
  const open = rows.filter(row => !row.verified).length;
  const [text, label, question] = ready
    ? [plural(ready, 'requirement is', 'requirements are') + ' ready for a reviewer.', 'What should I check?', 'Which requirements are ready for review, and what should the reviewer check first?']
    : open
      ? [plural(open, 'requirement is', 'requirements are') + ' still open.', 'Where do I start?', 'What should the team do first to move the open requirements forward?']
      : ['Every requirement is verified.', 'Summarize', 'Summarize the verified requirements for a release note.'];
  return (
    <div className="assist">
      <strong><Icon name="compass" size={16} weight="bold" />Assistant</strong>
      <p>{text}</p>
      <button type="button" className="btn btn-sm" onClick={() => ask(question)}>{label}</button>
    </div>
  );
}

function ActorCard({ actor, roles, openRoles }) {
  const name = actor?.displayName;
  const role = roleLabel(roles);
  return (
    <button
      type="button"
      className="actor-card"
      disabled={!roles}
      title={(name ? name + ', ' : '') + role}
      aria-label={'Your role: ' + role}
      onClick={openRoles}
    >
      {name ? <Avatar name={name} size="sm" /> : <span className="avatar avatar-sm av-blue" aria-hidden="true">J</span>}
      <div className="actor-meta">
        <strong>{name ?? 'Jira session'}</strong>
        <span>{role}</span>
      </div>
    </button>
  );
}

export function Sidebar({ current, filter, queues, rows, ready, actor, collapsed, toggle, goto, edit, ask, busy, picker, roles, openRoles }) {
  return (
    <aside className="sidebar" aria-label="NEXUS navigation">
      <div className="sidebar-top">
        <button type="button" className="brand" onClick={() => goto('overview')} title="NEXUS Release Overview">
          <Logo />
          <span className="brand-copy">
            <strong className="brand-name">NEXUS</strong>
            <small className="brand-sub">Requirement Trace</small>
          </span>
        </button>
        <button
          type="button"
          className="icon-btn collapse-btn"
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          onClick={toggle}
        >
          <Icon name="sidebar" size={16} />
        </button>
      </div>
      <div className="sidebar-picker">{picker}</div>
      <PrimaryNav current={current} total={rows.length} goto={goto} />
      {ready && (
        <QueueNav
          queues={queues}
          rows={rows}
          accountId={actor?.accountId}
          activeId={current === 'requirements' ? filter : null}
          goto={goto}
          edit={edit}
        />
      )}
      {rows.length > 0 && current !== 'assistant' && !busy && <Assist rows={rows} ask={ask} />}
      <div className="sidebar-foot">
        <ActorCard actor={actor} roles={roles} openRoles={openRoles} />
      </div>
    </aside>
  );
}
