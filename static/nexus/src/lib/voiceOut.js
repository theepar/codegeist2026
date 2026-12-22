const LONGEST = 240;
const START_MS = 1500;
const MS_PER_CHARACTER = 95;
const MS_PER_SYLLABLE = 320;
const SYLLABIC = new Set(['zh', 'ja']);

const synthesizer = globalThis.speechSynthesis;
synthesizer?.getVoices();

const base = lang => lang.toLowerCase().split(/[-_]/)[0].replace('cmn', 'zh');

export const voiceId = voice => voice.voiceURI || voice.name || voice.lang;
export const deviceVoices = (voices, lang) => voices.filter(voice => voice.localService && base(voice.lang) === base(lang));

export function pickVoice(voices, lang, { mayUseService = false, preferred } = {}) {
  const local = deviceVoices(voices, lang);
  const exact = local.filter(voice => voice.lang === lang);
  const natural = voice => /\b(natural|neural|premium|enhanced)\b/i.test(voice.name);
  return local.find(voice => voiceId(voice) === preferred)
    ?? exact.find(natural) ?? exact[0] ?? local.find(natural) ?? local[0]
    ?? (mayUseService ? voices.find(voice => base(voice.lang) === base(lang)) : null) ?? null;
}

const tones = {
  glad: { rate: 1.04, pitch: 1.13 },
  concerned: { rate: 0.89, pitch: 0.92 },
  firm: { rate: 0.95, pitch: 0.87 },
  curious: { rate: 0.94, pitch: 1.09 },
  careful: { rate: 0.89, pitch: 0.99 },
  calm: { rate: 0.98, pitch: 1 },
};

const urgent = /\b(urgent|critical|danger|overdue|blocked again|still blocked|mendesak|kritis|masih terblokir|terlambat|urgente|critique|critico)\b|緊急|紧急|危険|危险|危險/i;
const negative = /\b(not|never|cannot|can't|failed|sorry|missing|blocked|incomplete|error|problem|risk|unfortunately|belum|tidak|gagal|maaf|kurang|terblokir|masalah|risiko|sayangnya|falta|fallo|bloqueado|pas|desole|echec|erreur)\b|失敗|失败|未完|不足|できません|ありません|エラー|无法|無法|抱歉|缺少/i;
const positive = /\b(done|successfully|success|ready|passed|verified|approved|saved|great|thanks|selesai|siap|berhasil|lulus|disetujui|tersimpan|bagus|terima kasih|listo|aprobado|gracias|reussi|merci|termine)\b|完了|成功|完成|通过|通過|ありがとう|谢谢|謝謝/i;
const clearResult = /\b(no (problems?|issues?|errors?|blockers?)|tidak ada (masalah|kendala|hambatan))\b/gi;

export function toneFor(text, intent) {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’]/g, "'");
  if (intent === 'confirm') return /[?？]/.test(plain) ? 'curious' : 'careful';
  if (/[?？]/.test(plain)) return 'curious';
  if (urgent.test(plain)) return 'firm';
  const rest = plain.replace(clearResult, '');
  if (negative.test(rest) || ['failed', 'notReady', 'unfinished', 'missing', 'gone'].includes(intent)) return 'concerned';
  if (intent === 'cancelled' || intent === 'unknown') return 'careful';
  if (intent === 'done' || rest !== plain || positive.test(plain)) return 'glad';
  return 'calm';
}

export function delivery(text, style, intent) {
  if (style === 'steady') return { rate: 1, pitch: 1 };
  const tone = tones[toneFor(text, intent)];
  if (style !== 'bright') return tone;
  return { rate: tone.rate + 0.05, pitch: tone.pitch + 0.07 };
}

export function sentencesOf(spoken, lang) {
  if (!Intl.Segmenter) return spoken.split(/(?<=[.!?])\s+|(?<=[。！？])\s*/u).filter(Boolean);
  const parts = new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(spoken);
  return Array.from(parts, part => part.segment.trim()).filter(Boolean);
}

export function plainText(text) {
  return text.replace(/^#{1,6}\s+(.+)$/gm, (_, title) => /[.!?。！？]$/.test(title) ? title : title + '.')
    .replace(/\[([^\]\n]+)\]\(https?:\/\/[^)\n]+\)/g, '$1')
    .replace(/\*\*|`/g, '').replace(/^[-*] /gm, '').replace(/\s+/g, ' ').trim();
}

export function spokenPart(text) {
  const plain = plainText(text);
  if (plain.length <= LONGEST) return plain;
  const cut = plain.slice(0, LONGEST);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 40 ? cut.slice(0, end + 1) : cut.replace(/\s+\S*$/, '');
}

export const canSay = (lang, options) => Boolean(synthesizer && pickVoice(synthesizer.getVoices(), lang, options));

let cancelPlayback;

export function stopSpeaking() {
  cancelPlayback?.();
}

function play(spoken, voice, { style, intent, onBeat }) {
  return new Promise(resolve => {
    const tone = delivery(spoken, style, intent);
    const utterance = Object.assign(new SpeechSynthesisUtterance(spoken), { voice, lang: voice.lang, ...tone });
    const pace = SYLLABIC.has(base(voice.lang)) ? MS_PER_SYLLABLE : MS_PER_CHARACTER;
    const finish = done => {
      clearTimeout(timer);
      utterance.onstart = utterance.onboundary = utterance.onend = utterance.onerror = null;
      cancelPlayback = undefined;
      resolve(done);
    };
    const cancel = () => {
      finish(false);
      synthesizer.cancel();
    };
    const timer = setTimeout(cancel, START_MS + spoken.length * pace / tone.rate);
    cancelPlayback = cancel;
    utterance.onstart = utterance.onboundary = onBeat ?? null;
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    try {
      synthesizer.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

export async function sayAloud(text, lang, options = {}) {
  const voice = text && synthesizer ? pickVoice(synthesizer.getVoices(), lang, options) : null;
  if (!voice) return false;
  stopSpeaking();
  const spoken = spokenPart(text);
  const sentences = sentencesOf(spoken, lang);
  for (const sentence of sentences) {
    if (!await play(sentence, voice, options)) return false;
  }
  return true;
}
