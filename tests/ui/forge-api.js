export const route = (parts, ...values) => String.raw({ raw: parts }, ...values);

export default {
  asUser: () => ({ requestJira: async (path, options) => window.testJira(path.replace('/rest/api/3/', ''), options) }),
};
