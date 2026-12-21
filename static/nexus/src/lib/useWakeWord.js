import { useEffect, useRef, useState } from 'react';
import { AUTOMATIC, canDictate, createRecognition, likelyLanguages, microphoneAllowed, savedLanguage, speechProblem } from './speech.js';
import { textAfterWake } from './wakeWord.js';

const RESTART_MS = 400;
const SETTLE_MS = 600;

export function useWakeWord(enabled, wake) {
  const [active, setActive] = useState(false);
  const respond = useRef(wake);
  respond.current = wake;

  useEffect(() => {
    if (!enabled || !canDictate()) return undefined;
    let recognition = null;
    let timer = null;
    let stopped = false;

    const stop = () => {
      clearTimeout(timer);
      const running = recognition;
      recognition = null;
      running?.abort();
      setActive(false);
    };

    const start = async () => {
      if (recognition || document.visibilityState !== 'visible' || !(await microphoneAllowed())) return;
      if (stopped || recognition || document.visibilityState !== 'visible') return;
      const saved = savedLanguage();
      const current = createRecognition(saved === AUTOMATIC ? likelyLanguages()[0] : saved);
      current.onresult = event => {
        if (recognition !== current) return;
        const heard = [...event.results].slice(event.resultIndex).map(result => result[0].transcript).join(' ');
        const rest = textAfterWake(heard);
        clearTimeout(timer);
        if (rest === null) return;
        const answer = () => {
          stop();
          respond.current(rest);
        };
        if (event.results[event.results.length - 1].isFinal) answer();
        else if (!rest) timer = setTimeout(answer, SETTLE_MS);
      };
      current.onerror = event => {
        if (speechProblem(event.error)) stop();
      };
      current.onend = () => {
        if (recognition !== current) return;
        recognition = null;
        timer = setTimeout(start, RESTART_MS);
      };
      recognition = current;
      current.start();
      setActive(true);
    };

    const follow = () => (document.visibilityState === 'visible' ? start() : stop());
    document.addEventListener('visibilitychange', follow);
    start();
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', follow);
      stop();
    };
  }, [enabled]);

  return active;
}
