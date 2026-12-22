import { callBackend } from './backend.js';

export const loadCode = keys => callBackend('codeActivity', { keys }, 'Pull requests could not be read right now.');

export const pullRequestTone = { merged: 'ok', open: 'info', draft: 'neutral', declined: 'warn', unknown: 'neutral' };

export const pullRequestLabel = { merged: 'Merged', open: 'Open', draft: 'Draft', declined: 'Declined', unknown: 'Unknown' };
