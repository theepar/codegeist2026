import React, { memo, useMemo } from 'react';
import { ProgressBadge } from './ProgressRing.jsx';
import { Avatar, Icon, Pill, toneFor, TraceMini } from './ui.jsx';
import { ago, person } from './lib/format.js';
import { byUrgency, nextAction } from './lib/progress.js';
import { queueRows } from './lib/queues.js';

const everything = { id: 'all', name: 'All', stages: [], statuses: [], owner: 'any' };

export function useQueueGroups(rows, queues, accountId) {
  const ordered = useMemo(() => byUrgency(rows), [rows]);
  return useMemo(() => [
    { queue: everything, items: ordered },
    ...queues.map(queue => ({ queue, items: queueRows(queue, ordered, accountId) })),
  ], [ordered, queues, accountId]);
}

export function QueueTabs({ tabs, active, accountId, pick, edit }) {
  return (
    <div className="tabs" role="group" aria-label="Filter requirements">
      {tabs.map(({ queue, items }) => (
        <button
          key={queue.id}
          type="button"
          className={'tab' + (queue === active ? ' tab-on' : '')}
          aria-pressed={queue === active}
          onClick={() => pick(queue.id)}
        >
          <span>{queue.name}</span>
          <span className="tab-count">{items.length}</span>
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

export const RequirementRow = memo(function RequirementRow({ row, select }) {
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
});
