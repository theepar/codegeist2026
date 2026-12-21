import { view } from '@forge/bridge';

const SUFFIX = ' - NEXUS';

export const setWindowTitle = page => view.changeWindowTitle(page + SUFFIX)
  .catch(error => console.warn('Jira kept its own tab title.', error));
