import { useEffect, useRef, useState } from 'react';
import { afterExit } from './motion.js';

export function useModal() {
  const ref = useRef(null);
  const exiting = useRef(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    const keepOpen = () => {
      if (!dialog.open && !exiting.current) dialog.showModal();
    };
    keepOpen();
    dialog.addEventListener('close', keepOpen);
    return () => {
      dialog.removeEventListener('close', keepOpen);
      dialog.close();
    };
  }, []);

  const leave = next => {
    if (exiting.current) return;
    exiting.current = true;
    setLeaving(true);
    afterExit(next);
  };
  return { ref, leave, className: 'modal' + (leaving ? ' modal-leaving' : '') };
}
