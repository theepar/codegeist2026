import React from 'react';
import { VoicePause, VoiceTrace } from './VoiceTrace.jsx';
import { useModal } from './lib/useModal.js';

export function VoiceConfirm({ asked, phase, message, text, pause, dictation, beat }) {
  const heard = (text + ' ' + dictation.interim).trim();
  const { ref, leave, className } = useModal();
  const answer = approved => leave(() => asked.answer(approved));
  return (
    <dialog
      ref={ref}
      className={className + ' voice-confirm'}
      aria-labelledby="voice-confirm-title"
      onCancel={event => {
        event.preventDefault();
        answer(false);
      }}
    >
      <div className="voice-confirm-body">
        <h2 id="voice-confirm-title">{asked.name}?</h2>
        {asked.details.length > 0 && (
          <dl className="voice-details">
            {asked.details.map(({ name, value }, index) => (
              <div key={index}>
                {name && <dt>{name}</dt>}
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <VoiceTrace phase={phase} listening={dictation.listening} heard={heard} level={dictation.level} beat={beat} />
        <p className={heard ? '' : 'muted'} role="status">{heard || message}</p>
        <VoicePause pause={pause} text={heard} />
        <div className="voice-actions">
          <button type="button" className="btn" onClick={() => answer(false)}>No, go back</button>
          <button type="button" className={'btn ' + (asked.danger ? 'btn-danger' : 'btn-primary')} onClick={() => answer(true)}>Yes, {asked.name.charAt(0).toLowerCase() + asked.name.slice(1)}</button>
        </div>
      </div>
    </dialog>
  );
}
