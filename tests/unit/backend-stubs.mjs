import { registerHooks } from 'node:module';

const module = source => 'data:text/javascript,' + encodeURIComponent(source);

const urls = {
  '@forge/llm': module('export const chat = () => {}'),
  '@forge/api': module(`
    export const jira = { admin: true, status: 200, respond: null, graph: null };
    export const route = (parts, ...values) => String.raw({ raw: parts }, ...values.map(encodeURIComponent));
    const requestJira = async (path, options) => (jira.respond
      ? jira.respond(path, options)
      : Response.json({ permissions: { ADMINISTER: { havePermission: jira.admin } } }, { status: jira.status }));
    const requestTeamworkGraph = async (query, variables) => (jira.graph ? jira.graph(query, variables) : Response.json({ data: {} }));
    export default { asUser: () => ({ requestJira, requestTeamworkGraph }) };
  `),
  '@forge/kvs': module(`
    export const store = new Map();
    const query = (prefix = '', size = 10, start = 0) => ({
      where: (field, value) => query(value, size, start),
      limit: value => query(prefix, value, start),
      cursor: value => query(prefix, size, Number(value)),
      getMany: async () => {
        const keys = [...store.keys()].filter(key => key.startsWith(prefix)).sort();
        const end = start + size;
        return {
          results: keys.slice(start, end).map(key => ({ key, value: structuredClone(store.get(key)) })),
          ...(end < keys.length && { nextCursor: String(end) }),
        };
      },
    });
    const batch = run => async items => {
      if (!items.length || items.length > 25) throw new Error('A batch holds 1 to 25 keys');
      items.forEach(run);
      return { successfulKeys: items.map(({ key }) => ({ key })), failedKeys: [] };
    };
    const save = (key, value) => {
      if (!/^(?!\\s+$)[a-zA-Z0-9:._\\s-#]+$/.test(key)) throw new Error('Invalid key ' + key);
      store.set(key, structuredClone(value));
    };
    export const kvs = {
      get: async key => structuredClone(store.get(key)),
      set: async (key, value, options) => {
        if (options?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(key)) throw new Error('Key exists');
        save(key, value);
      },
      delete: async key => { store.delete(key); },
      batchSet: batch(({ key, value }) => save(key, value)),
      batchDelete: batch(({ key }) => { store.delete(key); }),
      query: () => query(),
    };
    export const WhereConditions = { beginsWith: value => value };
  `),
  '@forge/bridge': module(`
    export let requestJira;
    export let invoke;
    export const respondWith = (request, call) => { requestJira = request; invoke = call; };
  `),
};

registerHooks({
  resolve: (name, context, next) => (urls[name] ? { url: urls[name], shortCircuit: true } : next(name, context)),
});

export const { store } = await import(urls['@forge/kvs']);
export const { jira } = await import(urls['@forge/api']);
export const { respondWith } = await import(urls['@forge/bridge']);

export const as = (accountId, payload) => ({ payload, context: { accountId } });

export function reset() {
  store.clear();
  Object.assign(jira, { admin: true, status: 200, respond: null, graph: null });
}
