import { chat } from '@forge/llm';

const MODEL = 'claude-sonnet-5-5';

export const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

export function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

function failureMessage(error) {
  const detail = String(error?.context?.responseText ?? error?.message ?? '');
  if (detail.includes('USAGE_QUOTA_EXCEEDED') || detail.includes('RATE_LIMIT_EXCEEDED')) {
    return 'The AI usage limit for this hour is used up. Try again in a few minutes.';
  }
  return 'The AI service is unavailable right now. Try again in a moment.';
}

export async function complete({ system, messages, maxTokens }) {
  let response;
  try {
    response = await chat({
      model: MODEL,
      max_completion_tokens: maxTokens,
      messages: [{ role: 'system', content: system }, ...messages],
    });
  } catch (error) {
    console.error('Forge LLM request failed', error?.context?.responseText ?? error?.message);
    throw new Error(failureMessage(error));
  }
  const content = response.choices?.[0]?.message?.content;
  return typeof content === 'string' ? content : (content ?? []).map(part => part.text ?? '').join('');
}
