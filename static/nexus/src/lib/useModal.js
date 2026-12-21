import { useEffect, useRef, useState } from 'react';
import { afterExit } from './motion.js';

export function useModal() {
  const ref = useRef(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  const leave = next => {
    if (leaving) return;
    setLeaving(true);
    afterExit(next);
  };
  return { ref, leave, className: 'modal' + (leaving ? ' modal-leaving' : '') };
}
