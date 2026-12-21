import React, { useEffect, useRef, useState } from 'react';
import { LanguageSelect } from './MicButton.jsx';
import { Icon, Logo } from './ui.jsx';
import { VoiceTrace } from './VoiceTrace.jsx';
import { canDictate } from './lib/speech.js';
import { useDictation } from './lib/useDictation.js';
import { useModal } from './lib/useModal.js';

const PAUSE_MS = 2200;
const MAX_NOTES = 6000;

function HandsFree({ on, change }) {
  return (
    <label className="voice-switch">
      <input type="checkbox" checked={on} onChange={event => change(event.target.checked)} />
      <span>
        <strong>Open when I say “Hey NEXUS”</strong>
        <small>While this tab is open and visible, your browser keeps listening and may send audio to its maker, for example Google for Chrome.</small>
      </span>
    </label>
  );
}

export function VoiceDialog({ first, ask, plan, close, handsFree, setHandsFree }) {
  const { ref, leave, className } = useModal();
  const [text, setText] = useState(first);
  const [paused, setPaused] = useState(false);
  const transcript = useRef(null);
  const supported = canDictate();
  const dictation = useDictation(spoken => setText(old => (old ? old + ' ' + spoken : spoken).slice(0, MAX_NOTES)));
  const { interim, listening } = dictation;
  const waiting = listening && !paused && text.length > 0 && !interim;

  const finish = run => {
    dictation.stop();
    leave(run);
  };

  useEffect(() => {
    if (supported) dictation.start();
  }, []);

  useEffect(() => {
    transcript.current?.scrollTo({ top: transcript.current.scrollHeight });
    if (!waiting) return undefined;
    const timer = setTimeout(() => finish(() => ask(text)), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [waiting, text, interim]);

  const status = listening ? (text || interim ? 'Listening' : 'Go ahead, I am listening') : 'Not listening';
  return (
    <dialog
      ref={ref}
      className={className + ' voice-dialog'}
      aria-labelledby="voice-title"
      onCancel={event => {
        event.preventDefault();
        finish(close);
      }}
    >
      <button type="button" className="icon-btn voice-close" onClick={() => finish(close)} aria-label="Close dialog">
        <Icon name="close" size={16} />
      </button>
      <div className="voice-body">
        <Logo />
        <h2 id="voice-title" role="status">{supported ? status : 'Voice is not available here'}</h2>
        <VoiceTrace listening={listening} heard={text + interim} />
        <div ref={transcript} className="voice-transcript" aria-label="Transcript" aria-live="polite">
          {text || interim ? (
            <p>{text} <span className="voice-interim">{interim}</span></p>
          ) : (
            <p className="muted">
              {supported ? 'Ask a question, or describe work for the team.' : 'This browser has no speech recognition. Write or paste notes instead.'}
            </p>
          )}
        </div>
        <p className={'voice-pause' + (waiting ? ' voice-pause-on' : '')} aria-hidden={!waiting}>
          <span key={text} />
          Sends when you pause
        </p>
        {dictation.notice && <p className="muted small" role="status">{dictation.notice}</p>}
        {dictation.error && <p className="text-warn" role="alert">{dictation.error}</p>}
        <div className="voice-actions">
          {supported && (
            <button type="button" className="btn" onClick={dictation.toggle}>{listening ? 'Pause' : 'Listen again'}</button>
          )}
          <button
            type="button"
            className="btn"
            onFocus={() => setPaused(true)}
            onClick={() => finish(() => plan((text + ' ' + interim).trim()))}
          >
            {text || interim ? 'Turn into requirements' : 'Write or paste notes'}
          </button>
          <button type="button" className="btn btn-primary" disabled={!text && !interim} onClick={() => finish(() => ask((text + ' ' + interim).trim()))}>
            Ask the assistant
          </button>
        </div>
        {supported && (
          <div className="voice-settings">
            <div className="voice-language">
              <span>Spoken language</span>
              <LanguageSelect dictation={dictation} />
            </div>
            <HandsFree on={handsFree} change={setHandsFree} />
          </div>
        )}
      </div>
    </dialog>
  );
}
