import { invoke } from '@forge/bridge';

const wrapper = /^(?:There was an error invoking the function\s*-?\s*|Error:\s*)+/i;

export async function callBackend(name, payload, fallback) {
  let result;
  try {
    result = await invoke(name, payload);
  } catch (error) {
    console.error('Backend call failed: ' + name, error);
    const message = String(error?.message ?? '').replace(wrapper, '').trim();
    throw new Error(message && message.length <= 200 && !/timed? ?out/i.test(message) ? message : fallback);
  }
  if (!result || typeof result !== 'object') throw new Error(fallback);
  return result;
}
