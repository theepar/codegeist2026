import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { listen, microphoneUse } from './listener.js';
import { AUTOMATIC, canDictate, likelyLanguages, microphoneAllowed, savedLanguage } from './speech.js';
import { textAfterWake } from './wakeWord.js';

const SETTLE_MS = 600;
const UNSETTLED_MS = 3000;

const visible = () => document.visibilityState === 'visible';

function commandIn({ text, alternatives }) {
  return [text, ...alternatives].map(textAfterWake).find(rest => rest !== null) ?? null;
}

export function useWakeWord(enabled, wake) {
  const [active, setActive] = useState(false);
  const inUse = useSyncExternalStore(microphoneUse.subscribe, microphoneUse.get);
  const respond = useRef(wake);
  respond.current = wake;

  useEffect(() => {
    if (!enabled || inUse || !canDictate()) return undefined;
    let session = null;
    let timer = null;
    let closed = false;

    const stop = () => {
      clearTimeout(timer);
      session?.stop();
      session = null;
      setActive(false);
    };

    const answer = command => {
      stop();
      respond.current(command);
    };

    const start = async () => {
      if (session || !visible() || !(await microphoneAllowed())) return;
      if (closed || session || !visible()) return;
      const saved = savedLanguage();
      session = listen({
        lang: saved === AUTOMATIC ? likelyLanguages()[0] : saved,
        background: true,
        started: () => setActive(true),
        failed: stop,
        heard: reading => {
          const command = commandIn(reading);
          clearTimeout(timer);
          if (command === null) return;
          if (reading.complete) answer(command);
          else timer = setTimeout(() => answer(command), command ? UNSETTLED_MS : SETTLE_MS);
        },
      });
    };

    const follow = () => (visible() ? start() : stop());
    document.addEventListener('visibilitychange', follow);
    start();
    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', follow);
      stop();
    };
  }, [enabled, inUse]);

  return active;
}
