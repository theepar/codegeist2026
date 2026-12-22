import { useEffect, useState } from 'react';
import { loadCode } from './code.js';

const SETTLE_MS = 300;

export function useCode(rows, ready) {
  const [code, setCode] = useState(null);
  const keys = [...new Set(rows.flatMap(row => row.work.map(work => work.key)))].join();
  useEffect(() => {
    if (!ready || !keys) return undefined;
    let active = true;
    const timer = setTimeout(() => {
      loadCode(keys.split(',')).then(result => {
        if (active) setCode(result);
      }).catch(error => {
        console.warn('Pull requests were not loaded.', error);
        if (active) setCode({ available: false, tasks: {} });
      });
    }, SETTLE_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ready, keys]);
  return code;
}
