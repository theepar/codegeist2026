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
import './styles/graph.css';
import './styles/dialog.css';
import './styles/roles.css';
import './styles/pager.css';
import './styles/safety.css';
import './styles/sharing.css';
import './styles/voice.css';
import './styles/motion.css';

const THEME_WAIT_MS = 1200;

function skipMotionOnThemeChange() {
  const root = document.documentElement;
  new MutationObserver(() => {
    root.classList.add('theme-changing');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-changing')));
  }).observe(root, { attributeFilter: ['data-color-mode', 'data-theme'] });
}

skipMotionOnThemeChange();

const jiraTheme = async () => view.theme.enable();
const timeout = new Promise(resolve => { setTimeout(resolve, THEME_WAIT_MS); });

const render = () => createRoot(document.getElementById('root')).render(
  <ErrorBoundary><App /></ErrorBoundary>,
);

Promise.race([jiraTheme(), timeout])
  .catch(error => console.warn('Jira theme unavailable, following the system theme.', error))
  .then(render);
