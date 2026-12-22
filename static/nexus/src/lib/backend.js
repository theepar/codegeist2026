import { invoke } from '@forge/bridge';

const wrapper = /^(?:There was an error invoking the function\s*-?\s*|Error:\s*)+/i;
const offline = /failed to fetch|networkerror|network request failed|load failed/i;
const OFFLINE = 'Could not reach Jira. Check your connection and try again.';

export async function callBackend(name, payload, fallback) {
  let result;
  try {
    result = await invoke(name, payload);
  } catch (error) {
    console.error('Backend call failed: ' + name, error);
    const message = String(error?.message ?? '').replace(wrapper, '').trim();
    if (offline.test(message)) throw new Error(OFFLINE);
    throw new Error(message && message.length <= 200 && !/timed? ?out/i.test(message) ? message : fallback);
  }
  if (!result || typeof result !== 'object') throw new Error(fallback);
  return result;
}
