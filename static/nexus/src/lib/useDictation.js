import { useEffect, useRef, useState } from 'react';
import { listen } from './listener.js';
import { AUTOMATIC, canInstallSpeech, checkOnDevice, installSpeech, languageName, likelyLanguages, savedLanguage, saveLanguage, speechUnavailableReason } from './speech.js';

export function useDictation(add) {
  const [language, setLanguage] = useState(savedLanguage);
  const [guesses] = useState(() => likelyLanguages());
  const [guess, setGuess] = useState(0);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [pack, setPack] = useState('');
  const [installing, setInstalling] = useState(false);
  const session = useRef(null);
  const receive = useRef(add);
  receive.current = add;
  const spoken = language === AUTOMATIC ? guesses[guess] : language;

  useEffect(() => {
    let active = true;
    setPack('');
    if (canInstallSpeech()) checkOnDevice(spoken).then(status => {
      if (active && ['downloadable', 'downloading'].includes(status)) setPack(spoken);
    });
    return () => { active = false; };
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

  const download = async () => {
    if (pack !== spoken || installing || session.current) return;
    setInstalling(true);
    setError('');
    setNotice('Waiting for the browser to install the speech pack…');
    try {
      if (!await installSpeech(spoken)) throw new Error('Installation was declined.');
      setPack('');
      setNotice('Speech pack ready. Select Listen again to start.');
    } catch {
      setNotice('');
      setError('The speech pack was not installed. Check browser settings or type your notes.');
    } finally {
      setInstalling(false);
    }
  };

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
    setError('');
    if (session.current) listenIn(value === AUTOMATIC ? guesses[guess] : value, value === AUTOMATIC);
  };

  return {
    language, spoken, choose, listening, interim, notice, error, start, stop, installing,
    download: pack === spoken && !listening ? download : null,
    toggle: () => (session.current ? stop() : start()),
    hold: on => {
      setInterim('');
      session.current?.hold(on);
    },
    level: () => session.current?.level() ?? null,
  };
}
