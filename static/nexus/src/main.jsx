import React from 'react';
import { createRoot } from 'react-dom/client';
import { view } from '@forge/bridge';
import { App } from './App.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';
import '@fontsource-variable/hanken-grotesk';
import './styles/tokens.css';
import './styles/controls.css';
import './styles/shell.css';
import './styles/views.css';
import './styles/dialog.css';
import './styles/pager.css';
import './styles/safety.css';
import './styles/motion.css';

function skipMotionOnThemeChange() {
  const root = document.documentElement;
  new MutationObserver(() => {
    root.classList.add('theme-changing');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-changing')));
  }).observe(root, { attributeFilter: ['data-color-mode', 'data-theme'] });
}

skipMotionOnThemeChange();

Promise.resolve().then(() => view.theme.enable())
  .catch(error => console.warn('Jira theme unavailable, following the system theme.', error));

createRoot(document.getElementById('root')).render(
  <ErrorBoundary><App /></ErrorBoundary>,
);
