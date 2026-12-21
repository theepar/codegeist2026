import React, { useState } from 'react';
import { Icon } from './ui.jsx';
import { FLAGS, emptyStats } from './lib/chatData.js';
import { ago } from './lib/format.js';
import { audienceLabel } from './lib/sharedChats.js';

const DAY = 86400000;

const periods = [
  { name: 'Today', days: 1 },
  { name: 'Last 7 days', days: 7 },
  { name: 'Earlier', days: Infinity },
];

const syncText = {
  loading: 'Loading your chats',
  saving: 'Saving',
  saved: 'Synced with your Jira account',
  error: 'Not synced yet',
};

const safetyRows = [
  { kind: 'prompt-injection', label: 'Prompt injection blocked' },
  { kind: 'suspicious-data', label: 'Suspicious Jira text' },
  { kind: 'off-topic', label: 'Off-topic questions' },
  { kind: 'waited', label: 'Waited for a free slot' },
];

function byPeriod(chats) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const groups = periods.map(period => ({ ...period, chats: [] }));
  for (const chat of chats) {
    const age = midnight + DAY - Date.parse(chat.updatedAt);
    groups.find(group => age <= group.days * DAY).chats.push(chat);
  }
  return groups.filter(group => group.chats.length);
}

function ChatItem({ chat, active, status, open, remove }) {
  const [confirming, setConfirming] = useState(false);
  if (confirming) {
    return (
      <li className="chat-item chat-item-confirm">
        <span>Delete this chat?</span>
        <button type="button" className="btn btn-sm btn-danger" autoFocus onClick={remove}>Delete</button>
        <button type="button" className="btn btn-sm btn-subtle" onClick={() => setConfirming(false)}>Keep</button>
      </li>
    );
  }
  return (
    <li className={'chat-item' + (active ? ' chat-item-on' : '')}>
      <button type="button" className="chat-open" aria-current={active ? 'true' : undefined} title={chat.title} onClick={open}>
        <span className="chat-title">{chat.title}</span>
        <small>{status ?? ago(chat.updatedAt)}</small>
      </button>
      <button type="button" className="icon-btn chat-delete" aria-label={'Delete chat: ' + chat.title} onClick={() => setConfirming(true)}>
        <Icon name="trash" size={16} />
      </button>
    </li>
  );
}

function SharedList({ shared, roles, open }) {
  if (!shared.chats.length) return null;
  return (
    <section aria-label="Shared chats">
      <h3>Shared chats</h3>
      <ul>
        {shared.chats.map(chat => {
          const active = chat.id === shared.openId;
          const owner = chat.mine ? 'You' : shared.names.get(chat.owner) ?? 'A teammate';
          return (
            <li key={chat.id} className={'chat-item chat-item-shared' + (active ? ' chat-item-on' : '')}>
              <button type="button" className="chat-open" aria-current={active ? 'true' : undefined} title={chat.title} onClick={() => open(chat.id)}>
                <span className="chat-title">{chat.title}</span>
                <small className="chat-title">{owner}, {audienceLabel(chat.audience, roles)}</small>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Safety({ stats }) {
  const flagged = FLAGS.reduce((sum, kind) => sum + stats[kind], 0);
  const quiet = safetyRows.every(row => !stats[row.kind]);
  return (
    <section className={'safety' + (quiet ? ' safety-quiet' : '')} aria-labelledby="safety-title">
      <div className="safety-head">
        <Icon name="shield" size={16} />
        <h3 id="safety-title">Safety</h3>
        <span>{flagged ? flagged + ' flagged' : 'Nothing flagged'}</span>
      </div>
      <dl className="safety-list">
        {safetyRows.map(row => (
          <div key={row.kind} className={'safety-row safety-' + row.kind + (stats[row.kind] ? ' safety-row-on' : '')}>
            <dt>{row.label}</dt>
            <dd>{stats[row.kind]}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const chatStatus = (id, busy, waiting) => {
  if (busy.includes(id)) return 'Answering';
  return waiting.includes(id) ? 'Waiting' : null;
};

export function ChatHistory({
  chats, activeId, busy, waiting = [], stats = emptyStats(), loaded, sync, shown, start, open, remove, saveAll, shared, roles, openShared,
}) {
  return (
    <aside className={'card history' + (shown ? ' history-shown' : '')} aria-label="Chat history">
      <button type="button" className="btn btn-primary" onClick={start}>
        <Icon name="plus" size={16} weight="bold" />
        New chat
      </button>
      <div className="history-list">
        <SharedList shared={shared} roles={roles} open={openShared} />
        {!loaded && !chats.length && (
          <div aria-hidden="true" className="history-loading">
            <span className="skeleton-line" />
            <span className="skeleton-line" />
          </div>
        )}
        {loaded && !chats.length && <p className="section-note">Your chats will appear here.</p>}
        {byPeriod(chats).map(group => (
          <section key={group.name} aria-label={group.name}>
            <h3>{group.name}</h3>
            <ul>
              {group.chats.map(chat => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeId}
                  status={chatStatus(chat.id, busy, waiting)}
                  open={() => open(chat.id)}
                  remove={() => remove(chat.id)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <Safety stats={stats} />
      <p className="history-sync" role="status">
        <span className={'status-dot dot-' + (sync === 'error' ? 'orange' : 'blue')} aria-hidden="true" />
        {syncText[sync]}
        {sync === 'error' && <button type="button" className="btn btn-sm" onClick={saveAll}>Retry</button>}
      </p>
    </aside>
  );
}
