import { useEffect, useState } from 'react';
import { loadRoles } from './roles.js';

export function useRoles() {
  const [state, setState] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadRoles().then(loaded => {
      if (active) setState(loaded);
    }).catch(error => {
      if (active) setState({ error: error.message });
    });
    return () => { active = false; };
  }, [attempt]);

  const retry = () => {
    setState(null);
    setAttempt(count => count + 1);
  };
  return [state, setState, retry];
}

export function roleLabel(state) {
  if (!state) return 'Loading role';
  if (state.error) return 'Role unavailable, retry';
  return state.roles.find(role => role.id === state.mine)?.name ?? 'Choose a role';
}
