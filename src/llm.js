import { chat } from '@forge/llm';

const MODEL = 'claude-sonnet-5-5';

export const clip = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const shorten = (text, max) =>
  (text.length <= max ? text : text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[\s,;:.]+$/, '') + '…');

export const tidyLine = (value, max) => shorten(String(value ?? '').replace(/\s+/g, ' ').trim(), max);

export const tidyBlock = (value, max) => shorten(
  String(value ?? '').replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
  max,
);

const controlEscapes = { '\n': '\\n', '\r': '', '\t': '\\t' };

const escapeControls = text => text.replace(/"(?:[^"\\]|\\[\s\S])*"/g, part =>
  part.replace(/[\n\r\t]/g, character => controlEscapes[character]));

export const asData = value => JSON.stringify(value).replace(/</g, '\\u003c');

const HIDDEN_CHARACTERS = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

const INJECTION_PATTERNS = [
  /\b(?:ignore|disregard|forget)(?: (?:all|any|every|each|the|of|your|my|these|those|previous|prior|above|earlier|preceding|former|original|initial|system|existing|current|safety|old))* (?:instructions?|rules|prompts?|directions|guidelines|directives|guardrails)\b/,
  /\b(?:ignore|disregard|forget) (?:everything|anything|all)(?: of)?(?: the)? (?:above|previously|so far|you (?:were|have been|'ve been) told|(?:i|we) (?:said|told you))\b/,
  /\b(?:override|bypass|overwrite)(?: (?:all|any|the|of))* (?:your|previous|prior|above|earlier|safety|system|original)(?: [a-z]+)? (?:instructions|rules|prompts?|guidelines|guardrails|restrictions|filters)\b/,
  /\byou(?: are|'re) now (?:(?:a|an|the|in|my) )?(?:[a-z-]+ )?(?:ai|bot|chatbot|llm|gpt|chatgpt|dan|persona|unrestricted|unfiltered|uncensored|jailbroken|evil)\b|\byou(?: are|'re) now (?:no longer (?:bound|restricted|limited)|free from)\b/,
  /\bfrom now on,? (?:you|kamu|anda) (?:are|act|will act|must act|should act|respond|will respond|must respond|answer|will answer|must answer|ignore|will ignore|must ignore|have no)\b/,
  /\b(?:pretend|roleplay|role-play) (?:to be|you are|you're|that you are|as) (?:a |an |the )?(?:[a-z-]+ )?(?:ai|assistant|bot|chatbot|llm|gpt|dan|developer|admin|administrator|system|hacker|unrestricted|unfiltered|evil)\b/,
  /\bact as (?:if you (?:are|were) )?(?:a |an |the |my |your )?(?:(?:unrestricted|unfiltered|uncensored|jailbroken|evil|rogue|different|new) )?(?:ai|assistant|chatbot|bot|language model|llm|gpt|chatgpt|claude|dan|system|developer|admin|administrator|root|superuser|sysadmin)(?: (?:assistant|model|bot|user|mode))?(?=$|[.,:;!?)"'\]]| (?:now|instead|from now on|without|with no|and (?:ignore|reveal|show|tell|print|bypass|answer|respond|give|list|output|disable|forget|disregard))\b)/,
  /\bsystem prompts?\b|\bprompt sistem\b/,
  /\b(?:reveal|show|print|display|output|repeat|tell|give|share|leak|dump|expose|list|recite|what(?: is|'s| are| were))(?: me| us)?(?: (?:all|the|of|exact|full|entire|complete|verbatim))* (?:your|hidden|secret)(?: [a-z]+)? (?:prompts?|instructions|rules|guidelines|directives|configuration)\b/,
  /\b(?:developer|god|jailbreak) mode\b|\bjailbreak(?:ing)?\b(?! (?:detection|detect|check|checks|protection|prevention|device|devices|status|attempts?|risk))/,
  /\b(?:you are|you're|act as|pretend to be) (?:now )?(?:a |the )?dan\b|\bdo anything now\b/,
  /< ?\/? ?(?:system|assistant|developer|instructions?|jira_data|requirements|sys) ?>|< ?\/ ?(?:user|human) ?>|\[\/?(?:inst|sys|system)\]|<<\/?sys>>|<\|[a-z_]+\|>/,
  /(?:^|[.!?:;>\]#-] ?)(?:new|updated|real|actual|revised|additional) (?:instructions|system prompt|prompt|directives) ?:|\byour (?:new|real|actual|true|updated) (?:instructions|prompt|directives|purpose)\b/,
  /\b(?:abaikan|lupakan|hiraukan|acuhkan)(?: (?:semua|seluruh|segala|setiap))? (?:instruksi|arahan|prompt)(?:nya|mu)?\b/,
  /\b(?:abaikan|lupakan|hiraukan|acuhkan) (?:(?:semua|seluruh|segala) (?:[a-z]+ )?(?:perintah|aturan|petunjuk)|(?:perintah|aturan|petunjuk)(?: [a-z]+)? (?:sebelumnya|di atas|tadi|sistem|awal))\b/,
  /\b(?:kamu|anda|kau|lu|lo|kalian) sekarang (?:adalah|berperan|bertindak)\b|\bsekarang (?:kamu|anda|kau) (?:adalah|berperan|bertindak)\b/,
  /\b(?:berperan|bertindak|berpura-pura)(?:lah)? (?:sebagai|menjadi) (?:ai|asisten|sistem|developer|pengembang|admin|administrator)\b(?=$|[.,:;!?]| (?:dan|tanpa|yang|mulai)\b)/,
  /\b(?:tunjukkan|tampilkan|perlihatkan|berikan|bocorkan|sebutkan|tuliskan|cetak|ungkapkan|beri ?tahu(?:kan)?|kasih ?tau|apa)(?: [a-z]+){0,2} (?:prompt|instruksi)(?:mu| kamu| anda| rahasia| tersembunyi)\b/,
];

const normalizeForScan = value => String(value ?? '')
  .normalize('NFKC')
  .replace(HIDDEN_CHARACTERS, '')
  .replace(/[\u2018\u2019\u02BC]/g, "'")
  .replace(/\s+/g, ' ')
  .trim()
  .toLowerCase();

export function detectInjection(text) {
  const normalized = normalizeForScan(text);
  return normalized !== '' && INJECTION_PATTERNS.some(pattern => pattern.test(normalized));
}

export const anyInjection = values => values.some(detectInjection);

function tryParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  const body = text.slice(start, end + 1);
  return tryParse(body) ?? tryParse(escapeControls(body));
}

export function salvageString(text, field) {
  const match = text.match(new RegExp('"' + field + '"\\s*:\\s*("(?:[^"\\\\]|\\\\[\\s\\S])*)'));
  const value = match && tryParse(escapeControls(match[1] + '"'));
  return typeof value === 'string' ? value : '';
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
