import React, { useMemo, useState } from 'react';
import { Icon } from './ui.jsx';
import { ago } from './lib/format.js';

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
        <small>{status || ago(chat.updatedAt)}</small>
      </button>
      <button type="button" className="icon-btn chat-delete" aria-label={'Delete chat: ' + chat.title} onClick={() => setConfirming(true)}>
        <Icon name="trash" size={16} />
      </button>
    </li>
  );
}

export function ChatHistory({ chats, activeId, busy, waiting, loaded, sync, shown, start, open, remove, saveAll }) {
  const groups = useMemo(() => byPeriod(chats), [chats]);
  const status = new Map(busy.map(id => [id, 'Answering']));
  for (const id of waiting) status.set(id, 'Queued');
  return (
    <aside className={'card history' + (shown ? ' history-shown' : '')} aria-label="Chat history">
      <button type="button" className="btn btn-primary" onClick={start}>
        <Icon name="plus" size={16} weight="bold" />
        New chat
      </button>
      <div className="history-list">
        {!loaded && !chats.length && (
          <div aria-hidden="true" className="history-loading">
            <span className="skeleton-line" />
            <span className="skeleton-line" />
          </div>
        )}
        {loaded && !chats.length && <p className="section-note">Your chats will appear here.</p>}
        {groups.map(group => (
          <section key={group.name} aria-label={group.name}>
            <h3>{group.name}</h3>
            <ul>
              {group.chats.map(chat => (
                <ChatItem
                  key={chat.id}
                  chat={chat}
                  active={chat.id === activeId}
                  status={status.get(chat.id)}
                  open={() => open(chat.id)}
                  remove={() => remove(chat.id)}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="history-sync" role="status">
        <span className={'status-dot dot-' + (sync === 'error' ? 'orange' : 'blue')} aria-hidden="true" />
        {syncText[sync]}
        {sync === 'error' && <button type="button" className="btn btn-sm" onClick={saveAll}>Retry</button>}
      </p>
    </aside>
  );
}
