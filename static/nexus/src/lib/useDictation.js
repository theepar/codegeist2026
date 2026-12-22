import { useEffect, useRef, useState } from 'react';
import { listen } from './listener.js';
import { AUTOMATIC, checkOnDevice, languageName, likelyLanguages, savedLanguage, saveLanguage, speechUnavailableReason } from './speech.js';

export function useDictation(add) {
  const [language, setLanguage] = useState(savedLanguage);
  const [guesses] = useState(() => likelyLanguages());
  const [guess, setGuess] = useState(0);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const session = useRef(null);
  const receive = useRef(add);
  receive.current = add;
  const spoken = language === AUTOMATIC ? guesses[guess] : language;

  useEffect(() => {
    if (!speechUnavailableReason()) checkOnDevice(spoken);
  }, [spoken]);

  const end = () => {
    session.current?.stop();
    session.current = null;
  };

  const stop = () => {
    end();
    setListening(false);
    setInterim('');
  };

  useEffect(() => end, []);

  const listenIn = (lang, automatic) => {
    end();
    setError('');
    session.current = listen({
      lang,
      started: () => setListening(true),
      heard: reading => {
        setInterim(reading.interim);
        if (!reading.final) return;
        if (automatic && guesses.length > 1 && reading.unclear) {
          tryNext(lang);
          return;
        }
        setNotice('');
        receive.current(reading.final, reading.alternatives);
      },
      replaced: stop,
      failed: problem => {
        stop();
        setError(problem);
      },
    });
  };

  const tryNext = lang => {
    const next = (guesses.indexOf(lang) + 1) % guesses.length;
    setGuess(next);
    setInterim('');
    setNotice('That was not clear. Say it again, now in ' + languageName(guesses[next].split('-')[0]) + '.');
    listenIn(guesses[next], true);
  };

  const start = () => {
    setNotice('');
    const reason = speechUnavailableReason();
    if (reason) {
      setError(reason);
      return;
    }
    listenIn(spoken, language === AUTOMATIC);
  };

  const choose = value => {
    saveLanguage(value);
    setLanguage(value);
    setNotice('');
    if (session.current) listenIn(value === AUTOMATIC ? guesses[guess] : value, value === AUTOMATIC);
  };

  return {
    language, spoken, choose, listening, interim, notice, error, start, stop,
    toggle: () => (session.current ? stop() : start()),
    hold: on => {
      setInterim('');
      session.current?.hold(on);
    },
    level: () => session.current?.level() ?? null,
  };
}
