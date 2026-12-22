const LANGUAGE_KEY = 'nexus.spoken-language';
const HANDS_FREE_KEY = 'nexus.hands-free';
const REPLIES_KEY = 'nexus.voice-replies';
export const AUTOMATIC = 'auto';

const codes = [
  'ar-SA', 'bn-BD', 'cmn-Hans-CN', 'cmn-Hant-TW', 'cs-CZ', 'da-DK', 'nl-NL', 'et-EE', 'en-AU', 'en-GB', 'en-IN', 'en-US', 'fil-PH', 'fi-FI',
  'fr-FR', 'de-DE', 'el-GR', 'he-IL', 'hi-IN', 'hu-HU', 'is-IS', 'id-ID', 'it-IT', 'ja-JP', 'jv-ID', 'ko-KR', 'ms-MY', 'nb-NO', 'pl-PL',
  'pt-BR', 'pt-PT', 'ro-RO', 'ru-RU', 'sk-SK', 'es-ES', 'es-MX', 'su-ID', 'sv-SE', 'ta-IN', 'th-TH', 'tr-TR', 'uk-UA', 'ur-PK', 'vi-VN',
];
const aliases = { zh: 'cmn-Hans-CN', 'zh-TW': 'cmn-Hant-TW', 'zh-HK': 'cmn-Hant-TW', in: 'id-ID', iw: 'he-IL', no: 'nb-NO', tl: 'fil-PH' };

const names = new Intl.DisplayNames(['en'], { type: 'language' });
export const languageName = code => names.of(code);
export const languages = codes.map(value => ({ value, label: languageName(value) })).sort((a, b) => a.label.localeCompare(b.label));

const problems = {
  'not-allowed': 'The microphone is blocked. Allow it in the browser and try again.',
  'service-not-allowed': 'This browser does not allow speech recognition here. Type or paste your notes.',
  'audio-capture': 'No microphone was found.',
  'language-not-supported': 'This browser cannot recognize that language.',
  network: 'The speech service of this browser did not answer. Check your connection, or type or paste your notes.',
};
const quiet = new Set(['no-speech', 'aborted']);

export const speechProblem = code => (quiet.has(code) ? '' : problems[code] ?? 'Speech recognition stopped. Try again.');

const NO_RECOGNITION = 'This browser has no speech recognition. Type or paste your notes in any language.';
const BRAVE_BLOCKS = 'Brave blocks the speech service. Use Chrome, Edge or Safari for voice, or type your notes.';
const NETWORK_RETRIES = 1;
const ALTERNATIVES = 3;

const recognitionIn = scope => scope.SpeechRecognition ?? scope.webkitSpeechRecognition;

export function speechUnavailableReason(scope = globalThis) {
  if (!recognitionIn(scope)) return NO_RECOGNITION;
  return scope.navigator?.brave ? BRAVE_BLOCKS : '';
}

export const canDictate = () => !speechUnavailableReason();
export const hearsTracks = (scope = globalThis) => 'processLocally' in (recognitionIn(scope)?.prototype ?? {});

export function retryPlan(code, { attempts = 0, onDevice = false } = {}) {
  if (onDevice && !quiet.has(code)) return { retry: true, onDevice: false };
  return { retry: code === 'network' && attempts < NETWORK_RETRIES, onDevice };
}

const onDevice = new Map();

export function checkOnDevice(lang, scope = globalThis) {
  const Recognition = recognitionIn(scope);
  if (onDevice.has(lang) || typeof Recognition?.available !== 'function') return;
  onDevice.set(lang, 'checking');
  Promise.resolve(Recognition.available({ langs: [lang], processLocally: true }))
    .then(status => onDevice.set(lang, status))
    .catch(() => onDevice.set(lang, 'unavailable'));
}

export const onDeviceStatus = lang => onDevice.get(lang) ?? 'unknown';
export const onDeviceFailed = lang => onDevice.set(lang, 'unavailable');

export function createRecognition(lang, { local = true } = {}) {
  checkOnDevice(lang);
  const recognition = Object.assign(new (recognitionIn(globalThis))(), { lang, continuous: true, interimResults: true, maxAlternatives: ALTERNATIVES });
  if (local && onDevice.get(lang) === 'available') recognition.processLocally = true;
  return recognition;
}

function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.warn('A voice setting could not be remembered.', error);
  }
}

export function savedLanguage() {
  const saved = readSetting(LANGUAGE_KEY);
  return codes.includes(saved) ? saved : AUTOMATIC;
}
export const saveLanguage = value => saveSetting(LANGUAGE_KEY, value);
export const savedHandsFree = () => readSetting(HANDS_FREE_KEY) === 'on';
export const saveHandsFree = on => saveSetting(HANDS_FREE_KEY, on ? 'on' : 'off');
export const savedReplies = () => readSetting(REPLIES_KEY) !== 'off';
export const saveReplies = on => saveSetting(REPLIES_KEY, on ? 'on' : 'off');

function supported(locale) {
  const tag = locale.replace('_', '-');
  const base = tag.split('-')[0];
  return codes.find(code => code === tag) ?? aliases[tag] ?? aliases[base] ?? codes.find(code => code.split('-')[0] === base);
}

let jiraLanguage = '';
export const rememberJiraLanguage = locale => { jiraLanguage = String(locale ?? ''); };

export function likelyLanguages(preferred = navigator.languages ?? [navigator.language ?? 'en-US'], jira = jiraLanguage) {
  const chosen = jira && !jira.startsWith('en') ? [jira, ...preferred] : [...preferred, jira];
  return [...new Set([...chosen.filter(Boolean).map(supported).filter(Boolean), 'en-US'])];
}

export async function microphoneAllowed() {
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state === 'granted';
  } catch {
    return false;
  }
}
