import { cleanStats, emptyStats, validId } from './chatData.js';

const ID_KEY = 'nexus.device-id';
const TOTALS_KEY = 'nexus.device-stats.';

export function memoryTotals() {
  let counts = emptyStats();
  return {
    read: () => counts,
    write: next => { counts = next; },
  };
}

function storedTotals(storage, device, scope) {
  const key = TOTALS_KEY + scope;
  return {
    read: () => {
      try {
        const saved = JSON.parse(storage.getItem(key));
        return saved?.device === device ? cleanStats(saved.counts) : emptyStats();
      } catch {
        return emptyStats();
      }
    },
    write: counts => {
      try {
        storage.setItem(key, JSON.stringify({ device, counts }));
      } catch (error) {
        console.warn('Safety counts could not be kept in this browser.', error);
      }
    },
  };
}

function savedId(storage) {
  try {
    const saved = storage.getItem(ID_KEY);
    if (validId(saved)) return saved;
    const id = crypto.randomUUID();
    storage.setItem(ID_KEY, id);
    return storage.getItem(ID_KEY) === id ? id : null;
  } catch {
    return null;
  }
}

function browserStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function browserDevice() {
  const storage = browserStorage();
  const id = storage && savedId(storage);
  if (id) return { id, totals: scope => storedTotals(storage, id, scope) };
  return { id: crypto.randomUUID(), totals: memoryTotals };
}

export const fixedDevice = id => ({ id, totals: memoryTotals });
