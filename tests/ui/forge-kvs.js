const PREFIX = 'kvs:';
const LAG_MS = Number(new URLSearchParams(location.search).get('lag') ?? 0);
const written = new Map();

const read = key => JSON.parse(localStorage.getItem(PREFIX + key) ?? 'null') ?? undefined;
const write = (key, value) => {
  written.set(key, Date.now());
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
};
const listed = key => Date.now() - (written.get(key) ?? 0) >= LAG_MS;
const drop = key => localStorage.removeItem(PREFIX + key);
const keys = prefix => Object.keys(localStorage)
  .filter(name => name.startsWith(PREFIX + prefix))
  .map(name => name.slice(PREFIX.length))
  .filter(listed)
  .sort();

const query = (prefix = '') => ({
  where: (field, value) => query(value),
  limit: () => query(prefix),
  cursor: () => query(prefix),
  getMany: async () => ({ results: keys(prefix).map(key => ({ key, value: read(key) })) }),
});

const batch = run => async items => {
  items.forEach(run);
  return { successfulKeys: items, failedKeys: [] };
};

export const kvs = {
  get: async key => read(key),
  set: async (key, value) => write(key, value),
  delete: async key => drop(key),
  batchSet: batch(({ key, value }) => write(key, value)),
  batchDelete: batch(({ key }) => drop(key)),
  query: () => query(),
};

export const WhereConditions = { beginsWith: value => value };
