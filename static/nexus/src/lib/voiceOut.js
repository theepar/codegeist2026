const LONGEST = 240;
const START_MS = 1500;
const MS_PER_CHARACTER = 95;
const MS_PER_SYLLABLE = 320;
const SYLLABIC = new Set(['zh', 'ja', 'ko']);

const synthesizer = globalThis.speechSynthesis;
synthesizer?.getVoices();

const base = lang => lang.toLowerCase().split(/[-_]/)[0].replace('cmn', 'zh');

export function pickVoice(voices, lang, { mayUseService = false } = {}) {
  const usable = voices.filter(voice => base(voice.lang) === base(lang) && (voice.localService || mayUseService));
  return usable.find(voice => voice.localService) ?? usable[0] ?? null;
}

export function spokenPart(text) {
  const plain = text.replace(/\*\*/g, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();
  if (plain.length <= LONGEST) return plain;
  const cut = plain.slice(0, LONGEST);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 40 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '');
}

export const canSay = (lang, options) => Boolean(synthesizer && pickVoice(synthesizer.getVoices(), lang, options));

export function sayAloud(text, lang, options) {
  const voice = text && synthesizer ? pickVoice(synthesizer.getVoices(), lang, options) : null;
  if (!voice) return Promise.resolve(false);
  return new Promise(resolve => {
    const spoken = spokenPart(text);
    const utterance = Object.assign(new SpeechSynthesisUtterance(spoken), { voice, lang: voice.lang });
    const pace = SYLLABIC.has(base(lang)) ? MS_PER_SYLLABLE : MS_PER_CHARACTER;
    const timer = setTimeout(() => {
      synthesizer.cancel();
      finish(false);
    }, START_MS + spoken.length * pace);
    const finish = done => {
      clearTimeout(timer);
      resolve(done);
    };
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    synthesizer.cancel();
    synthesizer.speak(utterance);
  });
}

export const stopSpeaking = () => synthesizer?.cancel();
