import { emptyStats, STAT_KINDS } from './chatData.js';

const combine = (base, change, sign) =>
  Object.fromEntries(STAT_KINDS.map(kind => [kind, Math.max(0, base[kind] + sign * change[kind])]));

const tallyOf = kinds => Object.fromEntries(STAT_KINDS.map(kind => [kind, kinds.filter(item => item === kind).length]));

export function createTally() {
  let remote = emptyStats();
  let pending = emptyStats();
  let failed = false;
  const hasPending = () => STAT_KINDS.some(kind => pending[kind] > 0);

  return {
    total: () => combine(remote, pending, 1),
    hasPending,
    failed: () => failed,
    add: kinds => { pending = combine(pending, tallyOf(kinds), 1); },
    seen: stats => { remote = stats; },
    prepare: stats => ({ sent: pending, total: combine(stats, pending, 1) }),
    commit: ({ sent, total }) => {
      remote = total;
      pending = combine(pending, sent, -1);
      failed = false;
    },
    fail: () => { failed = hasPending(); },
  };
}
