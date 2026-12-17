import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './ui.jsx';

const starters = [
  'What should I do next?',
  'Which requirements are most at risk?',
  'Which criteria still need evidence?',
  'Draft acceptance criteria for a password reset flow',
];

// Chat with an AI that only suggests. Each suggested action is a button, and clicking it
// opens the normal NEXUS form pre-filled so the person reviews it before anything is saved.
export function Copilot({ chat, busy, send, run, hasData }) {
  const [text, setText] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [chat.length, busy]);

  const submit = event => {
    event.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setText('');
    send(value);
  };

  return (
    <div className="copilot tile">
      <header className="copilot-head">
        <span className="ai-badge"><Icon name="spark" size={16} /></span>
        <div><h2>NEXUS Copilot</h2>
          <p className="muted small">Powered by Claude on Atlassian. It suggests, you decide. It never verifies or saves on its own.</p></div>
      </header>

      <div className="thread" role="log" aria-live="polite">
        {!chat.length && (
          <div className="thread-empty">
            <p>{hasData ? 'Ask about your tracked requirements, or describe something new to build.' :
              'No requirements are tracked yet. Describe a feature and Copilot will draft one.'}</p>
            <ul className="prompts prompts-wide">
              {starters.map(s => <li key={s}><button type="button" onClick={() => send(s)}>{s}</button></li>)}
            </ul>
          </div>
        )}
        {chat.map((m, i) => (
          <div key={i} className={'msg msg-' + m.role + (m.error ? ' msg-error' : '')}>
            <p>{m.text}</p>
            {m.actions?.length > 0 && (
              <div className="actions">
                {m.actions.map((a, j) => (
                  <button key={j} type="button" className="btn btn-action" onClick={() => run(a)}>
                    {a.label}<Icon name="arrow" size={14} />
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {busy && <div className="msg msg-assistant msg-busy" role="status"><span className="dots" aria-hidden="true"><i /><i /><i /></span>Thinking…</div>}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={submit}>
        <label className="sr" htmlFor="copilot-input">Message NEXUS Copilot</label>
        <input id="copilot-input" type="text" value={text} maxLength={800} disabled={busy}
          placeholder="Ask what to do next, or describe a requirement to draft…"
          onChange={event => setText(event.target.value)} />
        <button type="submit" className="btn btn-primary" disabled={busy || !text.trim()} aria-label="Send">
          <Icon name="send" size={16} />
        </button>
      </form>
    </div>
  );
}
