import React, { useEffect, useState } from 'react';
import { agentAvailable, askAgent } from './lib/rovo.js';

export function AskAgent({ prompt, className }) {
  const [available, setAvailable] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    agentAvailable().then(enabled => {
      if (active) setAvailable(enabled);
    });
    return () => { active = false; };
  }, []);

  if (!available) return null;
  const ask = () => askAgent(prompt).then(() => setFailed(false)).catch(error => {
    console.warn('Rovo chat did not open.', error);
    setFailed(true);
  });
  return (
    <button type="button" className={className} title={'Opens Rovo chat with: ' + prompt} onClick={ask}>
      {failed ? 'Rovo did not open, retry' : 'Ask Rovo agent'}
    </button>
  );
}
