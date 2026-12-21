import React, { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChatHistory } from './ChatHistory.jsx';
import { ProgressBadge } from './ProgressRing.jsx';
import { RichText } from './RichText.jsx';
import { Icon } from './ui.jsx';
import { plural } from './lib/format.js';
import { smoothly } from './lib/motion.js';
import { byUrgency, nextAction } from './lib/progress.js';

const SUGGESTED_ROWS = 3;
const MessageText = memo(RichText);

const starters = [
  { tone: 'sky', icon: 'warn', title: 'Find blockers', text: 'What blocks release readiness right now?' },
  { tone: 'yellow', icon: 'clock', title: 'Rank the risks', text: 'Which requirements are most at risk?' },
  { tone: 'plain', icon: 'shield', title: 'Spot missing evidence', text: 'Which criteria still need evidence?' },
  { tone: 'navy', icon: 'list', title: 'Draft criteria', text: 'Draft acceptance criteria for a password reset flow' },
];

function Message({ message, links, run, retry }) {
  return (
    <div className={'msg enter msg-' + message.role + (message.error ? ' msg-error' : '')} role={message.error ? 'alert' : undefined}>
      {message.role === 'user' ? <p>{message.text}</p> : <MessageText text={message.text} {...links} />}
      {retry && (
        <div className="msg-actions">
          <button type="button" className="btn" onClick={retry}>Try again</button>
        </div>
      )}
      {message.actions?.length > 0 && (
        <div className="msg-actions">
          {message.actions.map((action, index) => (
            <button key={index} type="button" className="btn" onClick={() => run(action)}>{action.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function Welcome({ rows, send }) {
  return (
    <div className="welcome">
      <h2>{rows.length ? 'What do you want to know about this release?' : 'Describe a feature to get a draft requirement'}</h2>
      <p className="lede">
        {rows.length
          ? 'I read ' + plural(Math.min(rows.length, 40), 'tracked requirement', 'tracked requirements') + ' from Jira. Nothing changes until you confirm.'
          : 'I will suggest acceptance criteria. Nothing changes in Jira until you confirm.'}
      </p>
      <div className="starters">
        {starters.map(starter => (
          <button key={starter.title} type="button" className={'starter stat-' + starter.tone} onClick={() => send(starter.text)}>
            <span className="stat-icon"><Icon name={starter.icon} size={16} /></span>
            <strong>{starter.title}</strong>
            <span>{starter.text}</span>
          </button>
        ))}
      </div>
      {rows.length > 0 && (
        <>
          <h3>Or ask about one requirement</h3>
          <ul className="ask-rows">
            {byUrgency(rows).slice(0, SUGGESTED_ROWS).map(row => (
              <li key={row.issue.key}>
                <button
                  type="button"
                  className="ask-row"
                  onClick={() => send('What does ' + row.issue.key + ' need before it can be signed off?')}
                >
                  <ProgressBadge row={row} />
                  <span>
                    <strong>{row.issue.fields.summary}</strong>
                    <small>{row.issue.key}, {nextAction(row).text}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Thread({ messages, links, run, retry, answering, queued, cancel }) {
  const end = useRef(null);
  const follow = useRef(true);
  const lastRole = messages.at(-1)?.role;

  useEffect(() => {
    const thread = end.current.parentElement;
    const track = () => {
      follow.current = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 32;
    };
    thread.addEventListener('scroll', track, { passive: true });
    return () => thread.removeEventListener('scroll', track);
  }, []);

  useLayoutEffect(() => {
    if (!messages.length || (!follow.current && lastRole !== 'user')) return;
    const thread = end.current.parentElement;
    thread.scrollTop = thread.scrollHeight;
    follow.current = true;
  }, [messages.length, lastRole, answering, queued]);

  return (
    <>
      {messages.map((message, index) => (
        <Message
          key={index}
          message={message}
          links={links}
          run={run}
          retry={message.error && !answering && index === messages.length - 1 ? () => retry(message.question) : undefined}
        />
      ))}
      {queued && (
        <p className="msg-busy enter" role="status">
          <span>Waiting for another chat to finish</span>
          <button type="button" className="btn btn-sm" onClick={cancel}>Cancel</button>
        </p>
      )}
      {answering && (
        <p className="msg-busy enter" role="status">
          <span className="spinner" aria-hidden="true" />
          <span>Reading your requirements</span>
        </p>
      )}
      <div ref={end} className="thread-end" />
    </>
  );
}

function Composer({ waiting, send }) {
  const [text, setText] = useState('');
  const input = useRef(null);

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);

  const submit = event => {
    event.preventDefault();
    const value = text.trim();
    if (!value || waiting) return;
    setText('');
    send(value);
  };

  return (
    <form className="composer chat-input" onSubmit={submit}>
      <label className="sr" htmlFor="assistant-input">Message the assistant</label>
      <input
        ref={input}
        id="assistant-input"
        type="text"
        value={text}
        maxLength={800}
        placeholder="Ask what blocks sign-off, or describe a requirement"
        onChange={event => setText(event.target.value)}
      />
      <button type="submit" className="send-btn" disabled={waiting || !text.trim()} aria-label="Send">
        <Icon name="send" size={18} />
      </button>
    </form>
  );
}

export function Assistant({ state, store, rows, send, run, select }) {
  const [historyShown, setHistoryShown] = useState(false);
  const { chats, threads, activeId, busy, waiting, message } = state;
  const active = chats.find(chat => chat.id === activeId);
  const messages = threads[activeId];
  const answering = busy.includes(activeId);
  const queued = waiting.includes(activeId);
  const links = useMemo(() => ({
    tracked: new Set(rows.map(row => row.issue.key)),
    issues: new Set(rows.flatMap(row => row.keys)),
  }), [rows]);

  const show = change => {
    setHistoryShown(false);
    smoothly('list', change);
  };

  return (
    <div className="assistant">
      <ChatHistory
        {...state}
        shown={historyShown}
        start={() => show(store.start)}
        open={id => show(() => { store.open(id); })}
        remove={id => { store.remove(id); }}
        saveAll={store.saveAll}
      />
      <section className="card chat" aria-label="Conversation">
        <header className="chat-head">
          <button type="button" className="btn btn-sm chat-menu" aria-expanded={historyShown} onClick={() => setHistoryShown(shown => !shown)}>
            <Icon name="sidebar" size={14} />
            Chats ({chats.length})
          </button>
          <h2 className="section-title">{active?.title ?? 'New chat'}</h2>
        </header>
        {message && <p className="callout callout-warn" role="status">{message}</p>}
        <div className="thread" role="log" aria-live="polite">
          {!activeId && <Welcome rows={rows} send={send} />}
          {activeId && !messages && (
            <div className="history-loading" role="status">
              <span className="sr">Opening chat</span>
              <span className="skeleton-line" />
              <span className="skeleton-line" />
            </div>
          )}
          {activeId && messages && (
            <Thread
              key={activeId}
              messages={messages}
              links={{ ...links, select }}
              run={run}
              retry={send}
              answering={answering}
              queued={queued}
              cancel={() => store.cancel(activeId)}
            />
          )}
        </div>
        <Composer key={activeId ?? 'new'} waiting={queued || answering || Boolean(activeId && !messages)} send={send} />
      </section>
    </div>
  );
}
