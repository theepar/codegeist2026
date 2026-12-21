import React from 'react';
import { Icon } from './ui.jsx';
import { AUTOMATIC, canDictate, languageName, languages } from './lib/speech.js';
import { useDictation } from './lib/useDictation.js';

export function LanguageSelect({ dictation, id }) {
  return (
    <select id={id} className="mic-language" aria-label="Spoken language" value={dictation.language} onChange={event => dictation.choose(event.target.value)}>
      <option value={AUTOMATIC}>Automatic ({languageName(dictation.spoken.split('-')[0])})</option>
      {languages.map(language => <option key={language.value} value={language.value}>{language.label}</option>)}
    </select>
  );
}

export function MicToggle({ dictation, className = 'icon-btn' }) {
  const label = dictation.listening ? 'Stop listening' : 'Speak instead of typing';
  return (
    <button
      type="button"
      className={className + ' mic' + (dictation.listening ? ' mic-on' : '')}
      aria-pressed={dictation.listening}
      aria-label={label}
      title={dictation.error || label}
      onClick={dictation.toggle}
    >
      <Icon name={dictation.listening ? 'stop' : 'mic'} size={18} weight={dictation.listening ? 'fill' : 'regular'} />
    </button>
  );
}

export function QuestionMic({ add }) {
  const dictation = useDictation(add);
  if (!canDictate()) return null;
  return (
    <>
      <LanguageSelect dictation={dictation} />
      <MicToggle dictation={dictation} />
      <span className="sr" role="status">{dictation.error || dictation.notice || dictation.interim}</span>
    </>
  );
}
