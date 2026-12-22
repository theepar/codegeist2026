const LANGUAGE_KEY = 'nexus.spoken-language';
const HANDS_FREE_KEY = 'nexus.hands-free';
const REPLIES_KEY = 'nexus.voice-replies';
export const AUTOMATIC = 'auto';

const codes = ['en-US', 'en-GB', 'cmn-Hans-CN', 'cmn-Hant-TW', 'es-ES', 'es-MX', 'fr-FR', 'ja-JP', 'id-ID'];
const aliases = { zh: 'cmn-Hans-CN', 'zh-TW': 'cmn-Hant-TW', 'zh-HK': 'cmn-Hant-TW', in: 'id-ID' };

const names = new Intl.DisplayNames(['en'], { type: 'language' });
export const languageName = code => names.of(code);
export const languages = codes.map(value => ({ value, label: languageName(value) })).sort((a, b) => a.label.localeCompare(b.label));

const problems = {
  'not-allowed': 'The microphone is blocked. Check site permissions and microphone access for the embedded app.',
  'service-not-allowed': 'Voice is unavailable here. It works only in some browsers, such as Google Chrome. You can type your notes instead.',
  'audio-capture': 'No microphone was found.',
  'language-not-supported': 'This speech service cannot recognize that language. Choose another in Voice settings.',
  network: 'Voice did not work. It works only in some browsers, such as Google Chrome. In Chrome, check your connection. You can type instead.',
};
const quiet = new Set(['no-speech', 'aborted']);

export const speechProblem = code => (quiet.has(code) ? '' : problems[code] ?? 'Speech recognition stopped. Try again.');

const NO_RECOGNITION = 'This browser has no speech recognition. Voice works only in some browsers, such as Google Chrome. Type or paste your notes in any language.';
const NETWORK_RETRIES = 1;
const ALTERNATIVES = 3;

const recognitionIn = scope => [scope.SpeechRecognition, scope.webkitSpeechRecognition].find(api => typeof api === 'function');

export function speechUnavailableReason(scope = globalThis) {
  return recognitionIn(scope) ? '' : NO_RECOGNITION;
}

export const canDictate = () => !speechUnavailableReason();
export const hearsTracks = (scope = globalThis) => 'processLocally' in (recognitionIn(scope)?.prototype ?? {});

export function retryPlan(code, { attempts = 0, onDevice = false } = {}) {
  if (code === 'not-allowed') return { retry: false, onDevice };
  if (onDevice && !quiet.has(code)) return { retry: true, onDevice: false };
  return { retry: code === 'network' && attempts < NETWORK_RETRIES, onDevice };
}

const checks = new Map();
const localOptions = lang => ({ langs: [lang], processLocally: true });

export function checkOnDevice(lang, scope = globalThis) {
  const Recognition = recognitionIn(scope);
  if (typeof Recognition?.available !== 'function') return Promise.resolve('unknown');
  if (checks.has(lang)) return checks.get(lang);
  let timer;
  const pending = Promise.race([
    Promise.resolve().then(() => Recognition.available(localOptions(lang))),
    new Promise(resolve => { timer = setTimeout(() => resolve('unknown'), 1800); }),
  ])
    .catch(() => 'unknown')
    .finally(() => {
      clearTimeout(timer);
      checks.delete(lang);
    });
  checks.set(lang, pending);
  return pending;
}

export const canInstallSpeech = () => typeof recognitionIn(globalThis)?.install === 'function';

export async function installSpeech(lang) {
  const Recognition = recognitionIn(globalThis);
  if (!canInstallSpeech()) return false;
  return Recognition.install(localOptions(lang));
}

export function createRecognition(lang, { local = false } = {}) {
  const recognition = Object.assign(new (recognitionIn(globalThis))(), { lang, continuous: true, interimResults: true, maxAlternatives: ALTERNATIVES });
  if (local) recognition.processLocally = true;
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
export const savedVoice = lang => readSetting('nexus.voice.' + lang) ?? '';
export const saveVoice = (lang, id) => saveSetting('nexus.voice.' + lang, id);
export const savedStyle = () => readSetting('nexus.voice-style') ?? 'warm';
export const saveStyle = style => saveSetting('nexus.voice-style', style);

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
