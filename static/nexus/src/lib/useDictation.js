import { useEffect, useRef, useState } from 'react';

const LANGUAGE_KEY = 'nexus.spoken-language';

const codes = [
  'ar-SA', 'bn-BD', 'cmn-Hans-CN', 'cmn-Hant-TW', 'cs-CZ', 'da-DK', 'nl-NL', 'en-AU', 'en-GB', 'en-IN', 'en-US', 'fil-PH', 'fi-FI',
  'fr-FR', 'de-DE', 'el-GR', 'he-IL', 'hi-IN', 'hu-HU', 'id-ID', 'it-IT', 'ja-JP', 'jv-ID', 'ko-KR', 'ms-MY', 'nb-NO', 'pl-PL',
  'pt-BR', 'pt-PT', 'ro-RO', 'ru-RU', 'es-ES', 'es-MX', 'su-ID', 'sv-SE', 'ta-IN', 'th-TH', 'tr-TR', 'uk-UA', 'ur-PK', 'vi-VN',
];

const names = new Intl.DisplayNames(['en'], { type: 'language' });

export const languages = codes.map(value => ({ value, label: names.of(value) })).sort((a, b) => a.label.localeCompare(b.label));

const problems = {
  'not-allowed': 'The microphone is blocked. Allow it in the browser and try again.',
  'service-not-allowed': 'This browser does not allow speech recognition here. Type or paste your notes.',
  'audio-capture': 'No microphone was found.',
  'language-not-supported': 'This browser cannot recognize that language.',
  network: 'The speech service of this browser did not answer. Type or paste your notes.',
};
const QUIET = new Set(['no-speech', 'aborted']);

const Recognition = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;

export const canDictate = () => Boolean(Recognition());

function savedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch {
    return null;
  }
}

function saveLanguage(value) {
  try {
    localStorage.setItem(LANGUAGE_KEY, value);
  } catch (error) {
    console.warn('The spoken language could not be remembered.', error);
  }
}

function startingLanguage() {
  const saved = savedLanguage();
  if (codes.includes(saved)) return saved;
  const wanted = navigator.language ?? 'en-US';
  return codes.find(code => code === wanted) ?? codes.find(code => code.split('-')[0] === wanted.split('-')[0]) ?? 'en-US';
}

export function useDictation(add) {
  const [language, setLanguage] = useState(startingLanguage);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const session = useRef(null);
  const receive = useRef(add);
  receive.current = add;

  const stop = () => {
    const recognition = session.current;
    session.current = null;
    recognition?.stop();
    setListening(false);
    setInterim('');
  };

  useEffect(() => () => {
    session.current?.abort();
    session.current = null;
  }, []);

  const start = () => {
    const recognition = new (Recognition())();
    Object.assign(recognition, { lang: language, continuous: true, interimResults: true });
    recognition.onresult = event => {
      const results = [...event.results].slice(event.resultIndex);
      const final = results.filter(result => result.isFinal).map(result => result[0].transcript.trim()).filter(Boolean).join(' ');
      if (final) receive.current(final);
      if (session.current === recognition) setInterim(results.filter(result => !result.isFinal).map(result => result[0].transcript).join(' ').trim());
    };
    recognition.onerror = event => {
      if (QUIET.has(event.error)) return;
      setError(problems[event.error] ?? 'Speech recognition stopped. Try again.');
      stop();
    };
    recognition.onend = () => {
      if (session.current === recognition) recognition.start();
    };
    session.current = recognition;
    setError('');
    setListening(true);
    recognition.start();
  };

  const choose = value => {
    saveLanguage(value);
    setLanguage(value);
    if (listening) stop();
  };

  return { language, choose, listening, interim, error, toggle: listening ? stop : start, stop };
}
