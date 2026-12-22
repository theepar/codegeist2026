import React from 'react';
import { Dropdown } from './Dropdown.jsx';
import { Icon } from './ui.jsx';
import { AUTOMATIC, canDictate, languageName, languages } from './lib/speech.js';
import { useDictation } from './lib/useDictation.js';

export function LanguageSelect({ dictation, id, labelledBy, compact = false, disabled = false }) {
  const automatic = { value: AUTOMATIC, label: 'Automatic (' + languageName(dictation.spoken.split('-')[0]) + ')' };
  return (
    <Dropdown
      id={id}
      disabled={disabled}
      className={'lang-select' + (compact ? ' lang-compact' : '')}
      value={dictation.language}
      options={[automatic, ...languages]}
      onChange={dictation.choose}
      labelledBy={labelledBy}
      label="Spoken language"
    />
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
      <LanguageSelect dictation={dictation} compact />
      <MicToggle dictation={dictation} />
      <span className="sr" role="status">{dictation.error || dictation.notice || dictation.interim}</span>
    </>
  );
}
