import React, { useEffect, useRef, useState } from 'react';
import { QuestionMic } from './MicButton.jsx';
import { RichText } from './RichText.jsx';
import { Icon } from './ui.jsx';
import { stamp } from './lib/format.js';
import { reducedMotion } from './lib/motion.js';

const flagLabels = {
  'prompt-injection': 'Blocked: looked like a prompt injection',
  'suspicious-data': 'Jira text treated as data',
  'off-topic': 'Off topic',
};

export function Message({ message, author, note, peer = false, shared = false, links, run, retry }) {
  const fromUser = message.role === 'user';
  const side = fromUser ? (peer ? 'peer' : 'mine') : 'assistant';
  return (
    <div className={'turn enter turn-' + side}>
      <p className="msg-meta">
        <strong>{fromUser ? author : 'Assistant'}</strong>
        {message.at && <time dateTime={message.at}>{stamp(message.at)}</time>}
        {note && <span>{note}</span>}
      </p>
      <div
        className={'msg msg-' + message.role + (peer ? ' msg-peer' : '') + (message.error ? ' msg-error' : '')}
        role={message.error ? 'alert' : undefined}
      >
        {fromUser ? <p>{message.text}</p> : <RichText text={message.text} {...links} />}
        {message.flags?.length > 0 && (
          <ul className="msg-flags" aria-label="Safety notes">
            {message.flags.map(flag => <li key={flag} className="lozenge lozenge-warn">{flagLabels[flag]}</li>)}
          </ul>
        )}
        {retry && (
          <div className="msg-actions">
            <button type="button" className="btn" data-voice={shared ? 'confirm' : undefined} onClick={retry}>Try again</button>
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
    </div>
  );
}

export function Answering({ text = 'Reading your requirements' }) {
  return (
    <p className="msg-busy enter" role="status">
      <span className="spinner" aria-hidden="true" />
      <span>{text}</span>
    </p>
  );
}

export function OpeningChat() {
  return (
    <div className="history-loading" role="status">
      <span className="sr">Opening chat</span>
      <span className="skeleton-line" />
      <span className="skeleton-line" />
    </div>
  );
}

export function ThreadEnd({ count, state = '' }) {
  const end = useRef(null);
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ block: 'end', behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, [count, state]);
  return <div ref={end} className="thread-end" />;
}

const MAX_QUESTION = 800;

export function Composer({ locked, send, shared = false, placeholder = 'Ask what blocks sign-off, or describe a requirement' }) {
  const [text, setText] = useState('');
  const input = useRef(null);

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);

  const submit = event => {
    event.preventDefault();
    const value = text.trim();
    if (!value || locked) return;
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
        maxLength={MAX_QUESTION}
        placeholder={placeholder}
        onChange={event => setText(event.target.value)}
      />
      <QuestionMic add={spoken => setText(old => (old ? old.trimEnd() + ' ' + spoken : spoken).slice(0, MAX_QUESTION))} />
      <button type="submit" className="send-btn" data-voice={shared ? 'confirm' : undefined} disabled={locked || !text.trim()} aria-label="Send">
        <Icon name="send" size={18} />
      </button>
    </form>
  );
}
