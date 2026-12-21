import React from 'react';
import { ProgressBadge } from './ProgressRing.jsx';
import { Avatar, Icon, Pill, toneFor, TraceMini } from './ui.jsx';
import { ago, person } from './lib/format.js';
import { nextAction } from './lib/progress.js';
import { queueRows } from './lib/queues.js';

export const everything = { id: 'all', name: 'All', stages: [], statuses: [], owner: 'any' };

export function QueueTabs({ tabs, active, rows, accountId, pick, edit }) {
  return (
    <div className="tabs" role="group" aria-label="Filter requirements">
      {tabs.map(queue => (
        <button
          key={queue.id}
          type="button"
          className={'tab' + (queue === active ? ' tab-on' : '')}
          aria-pressed={queue === active}
          onClick={() => pick(queue.id)}
        >
          <span>{queue.name}</span>
          <span className="tab-count">{queueRows(queue, rows, accountId).length}</span>
        </button>
      ))}
      <button
        type="button"
        className="icon-btn"
        disabled={!accountId}
        title="Customize queues"
        aria-label="Customize queues"
        onClick={edit}
      >
        <Icon name="sliders" size={16} />
      </button>
    </div>
  );
}

export function ListHead() {
  return (
    <div className="req-head" aria-hidden="true">
      <span>Requirement</span>
      <span>Owner</span>
      <span>Trace</span>
      <span>Next</span>
      <span>Step</span>
    </div>
  );
}

export function RequirementRow({ row, select }) {
  const owner = person(row.issue);
  return (
    <li className="req-row" style={{ '--row-name': 'req-' + row.issue.key }}>
      <div className="req-main">
        <ProgressBadge row={row} />
        <div>
          <button type="button" className="row-btn" onClick={() => select(row.issue.key)}>
            {row.issue.fields.summary}
          </button>
          <p className="req-sub">
            <span className="mono">{row.issue.key}</span>
            <span>{ago(row.issue.fields.updated)}</span>
            {row.changed && <span className="text-warn">Edited after its work</span>}
          </p>
        </div>
      </div>
      <div className="req-owner">
        {owner && <Avatar name={owner.name} size="sm" />}
        <span>{owner ? owner.short : 'Unassigned'}</span>
      </div>
      <TraceMini row={row} />
      <p className="req-next">{nextAction(row).text}</p>
      <Pill tone={toneFor(row)}>{row.stage}</Pill>
    </li>
  );
}
