import { flushSync } from 'react-dom';

const EXIT_MS = 180;

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function smoothly(kind, update) {
  if (!document.startViewTransition || reducedMotion() || document.hidden || document.querySelector('dialog[open]')) {
    update();
    return;
  }
  const root = document.documentElement;
  smoothly.latest?.skipTransition();
  root.dataset.motion = kind;
  const transition = document.startViewTransition(() => flushSync(update));
  smoothly.latest = transition;
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).then(() => {
    if (smoothly.latest === transition) {
      smoothly.latest = null;
      delete root.dataset.motion;
    }
  });
}

export const afterExit = callback => setTimeout(callback, reducedMotion() ? 0 : EXIT_MS);
