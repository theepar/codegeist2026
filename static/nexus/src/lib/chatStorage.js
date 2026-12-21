import { CHAT_PREFIX, CHATS_KEY, chatRecord, indexRecord, parseIndex } from './chatData.js';
import { readUserProperty, removeUserProperty, writeUserProperty } from './jira.js';

export const chatStorage = accountId => ({
  scope: accountId,
  readIndex: async () => parseIndex(await readUserProperty(accountId, CHATS_KEY)),
  writeIndex: index => writeUserProperty(accountId, CHATS_KEY, indexRecord(index)),
  readChat: id => readUserProperty(accountId, CHAT_PREFIX + id),
  writeChat: chat => writeUserProperty(accountId, CHAT_PREFIX + chat.id, chatRecord(chat)),
  removeChat: id => removeUserProperty(accountId, CHAT_PREFIX + id),
});
