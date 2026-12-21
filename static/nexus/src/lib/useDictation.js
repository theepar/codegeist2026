import { useEffect, useRef, useState } from 'react';
import { AUTOMATIC, createRecognition, likelyLanguages, savedLanguage, saveLanguage, speechProblem } from './speech.js';

const UNCLEAR = 0.5;

const transcriptOf = results => results.map(result => result[0].transcript.trim()).filter(Boolean).join(' ');
const isUnclear = results => results.some(result => result[0].confidence > 0 && result[0].confidence < UNCLEAR);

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

  const end = how => {
    const recognition = session.current;
    session.current = null;
    recognition?.[how]();
  };

  const stop = () => {
    end('stop');
    setListening(false);
    setInterim('');
  };

  useEffect(() => () => end('abort'), []);

  const listen = lang => {
    const recognition = createRecognition(lang);
    recognition.onresult = event => {
      if (session.current !== recognition) return;
      const results = [...event.results].slice(event.resultIndex);
      const final = results.filter(result => result.isFinal);
      setInterim(transcriptOf(results.filter(result => !result.isFinal)));
      if (!final.length) return;
      if (language === AUTOMATIC && guesses.length > 1 && isUnclear(final)) {
        tryNext(lang);
        return;
      }
      setNotice('');
      const text = transcriptOf(final);
      if (text) receive.current(text);
    };
    recognition.onerror = event => {
      const problem = speechProblem(event.error);
      if (!problem || session.current !== recognition) return;
      setError(problem);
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

  const tryNext = lang => {
    const next = (guesses.indexOf(lang) + 1) % guesses.length;
    end('abort');
    setGuess(next);
    setInterim('');
    setNotice('That was not clear. Say it again, now in ' + new Intl.DisplayNames(['en'], { type: 'language' }).of(guesses[next].split('-')[0]) + '.');
    listen(guesses[next]);
  };

  const start = () => {
    setNotice('');
    listen(spoken);
  };

  const choose = value => {
    saveLanguage(value);
    setLanguage(value);
    setNotice('');
    if (!listening) return;
    end('abort');
    listen(value === AUTOMATIC ? guesses[guess] : value);
  };

  return { language, spoken, choose, listening, interim, notice, error, start, stop, toggle: listening ? stop : start };
}
