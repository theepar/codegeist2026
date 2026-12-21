import { addCounts, emptyStats, foldDevices, STAT_KINDS, totalStats } from './chatData.js';

const tallyOf = kinds => Object.fromEntries(STAT_KINDS.map(kind => [kind, kinds.filter(item => item === kind).length]));

const highest = (a, b) => Object.fromEntries(STAT_KINDS.map(kind => [kind, Math.max(a[kind], b[kind])]));

const isEmpty = counts => STAT_KINDS.every(kind => counts[kind] === 0);

export function createTally(deviceId) {
  let remote = { base: emptyStats(), devices: {} };
  let shared = null;
  let mine = emptyStats();
  let pending = emptyStats();
  let failed = false;
  const listed = stats => Object.hasOwn(stats.devices, deviceId);
  const entryOf = stats => (listed(stats) ? stats.devices[deviceId].counts : emptyStats());
  const local = () => addCounts(mine, pending);
  const adopt = () => { if (shared) mine = highest(mine, shared.read()); };

  function behind() {
    const entry = entryOf(remote);
    const counts = local();
    return STAT_KINDS.some(kind => entry[kind] < counts[kind]);
  }

  function stamp(stats, at) {
    adopt();
    mine = local();
    pending = emptyStats();
    shared?.write(mine);
    if (isEmpty(mine) && !listed(stats)) return stats;
    return foldDevices({ base: stats.base, devices: { ...stats.devices, [deviceId]: { counts: mine, at } } });
  }

  return {
    total: () => {
      const others = Object.fromEntries(Object.entries(remote.devices).filter(([id]) => id !== deviceId));
      return addCounts(totalStats({ base: remote.base, devices: others }), local());
    },
    behind,
    failed: () => failed && behind(),
    add: kinds => { pending = addCounts(pending, tallyOf(kinds)); },
    share: next => { shared = next; adopt(); },
    seen: stats => {
      remote = stats;
      adopt();
      mine = highest(mine, entryOf(stats));
    },
    stamp,
    written: stats => {
      remote = stats;
      failed = false;
    },
    fail: () => { failed = true; },
  };
}
