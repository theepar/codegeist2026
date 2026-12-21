import { CHAT_PREFIX, CHATS_KEY, indexRecord, parseIndex } from './chatData.js';
import { readUserProperty, removeUserProperty, writeUserProperty } from './jira.js';

export const chatStorage = accountId => ({
  readIndex: async () => parseIndex(await readUserProperty(accountId, CHATS_KEY)),
  writeIndex: index => writeUserProperty(accountId, CHATS_KEY, indexRecord(index)),
  readChat: id => readUserProperty(accountId, CHAT_PREFIX + id),
  writeChat: chat => writeUserProperty(accountId, CHAT_PREFIX + chat.id, { version: 1, ...chat }),
  removeChat: id => removeUserProperty(accountId, CHAT_PREFIX + id),
});
