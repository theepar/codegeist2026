const LANGUAGE_KEY = 'nexus.spoken-language';
const HANDS_FREE_KEY = 'nexus.hands-free';
export const AUTOMATIC = 'auto';

const codes = [
  'ar-SA', 'bn-BD', 'cmn-Hans-CN', 'cmn-Hant-TW', 'cs-CZ', 'da-DK', 'nl-NL', 'en-AU', 'en-GB', 'en-IN', 'en-US', 'fil-PH', 'fi-FI',
  'fr-FR', 'de-DE', 'el-GR', 'he-IL', 'hi-IN', 'hu-HU', 'id-ID', 'it-IT', 'ja-JP', 'jv-ID', 'ko-KR', 'ms-MY', 'nb-NO', 'pl-PL',
  'pt-BR', 'pt-PT', 'ro-RO', 'ru-RU', 'es-ES', 'es-MX', 'su-ID', 'sv-SE', 'ta-IN', 'th-TH', 'tr-TR', 'uk-UA', 'ur-PK', 'vi-VN',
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
  network: 'The speech service of this browser did not answer. Type or paste your notes.',
};
const quiet = new Set(['no-speech', 'aborted']);

export const speechProblem = code => (quiet.has(code) ? '' : problems[code] ?? 'Speech recognition stopped. Try again.');

const Recognition = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;
export const canDictate = () => Boolean(Recognition());

export const createRecognition = lang =>
  Object.assign(new (Recognition())(), { lang, continuous: true, interimResults: true });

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

function supported(tag) {
  const base = tag.split('-')[0];
  return codes.find(code => code === tag) ?? aliases[tag] ?? aliases[base] ?? codes.find(code => code.split('-')[0] === base);
}

export function likelyLanguages(preferred = navigator.languages ?? [navigator.language ?? 'en-US']) {
  return [...new Set([...preferred.map(supported).filter(Boolean), 'en-US'])];
}

export async function microphoneAllowed() {
  try {
    return (await navigator.permissions.query({ name: 'microphone' })).state === 'granted';
  } catch {
    return false;
  }
}
