import { callBackend } from './backend.js';

const KEYS_PER_CALL = 12;
const read = keys => callBackend('codeActivity', { keys }, 'Pull requests could not be read right now.');

export async function loadCode(keys) {
  const groups = Array.from({ length: Math.ceil(keys.length / KEYS_PER_CALL) }, (_, index) => keys.slice(index * KEYS_PER_CALL, (index + 1) * KEYS_PER_CALL));
  const [first, ...others] = groups;
  if (!first) return { available: false, tasks: {} };
  const result = await read(first);
  if (!result.available) return result;
  const more = await Promise.all(others.map(read));
  return { available: true, tasks: Object.assign({}, result.tasks, ...more.map(item => item.tasks)) };
}

export const pullRequestTone = { merged: 'ok', open: 'info', draft: 'neutral', declined: 'warn', unknown: 'neutral' };

export const pullRequestLabel = { merged: 'Merged', open: 'Open', draft: 'Draft', declined: 'Declined', unknown: 'Unknown' };
