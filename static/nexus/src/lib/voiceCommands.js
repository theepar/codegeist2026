import { joinsWords, wordLanguage, wordsFor } from './voiceWords.js';

const NUMBER_WORDS = [
  ['one', 'satu', 'first', 'pertama', 'uno', 'un'], ['two', 'dua', 'second', 'kedua', 'to', 'too', 'dos'], ['three', 'tiga', 'third', 'ketiga', 'tres'],
  ['four', 'empat', 'fourth', 'keempat', 'for'], ['five', 'lima', 'fifth', 'kelima'], ['six', 'enam', 'sixth', 'keenam'],
  ['seven', 'tujuh', 'seventh', 'ketujuh'], ['eight', 'delapan', 'eighth', 'kedelapan'], ['nine', 'sembilan', 'ninth', 'kesembilan'],
  ['ten', 'sepuluh', 'tenth', 'kesepuluh'],
];
const LONGEST_ANSWER = { words: 7, letters: 14 };

const VERBS = '(?:click|press|tap|push|hit|select|choose|pick|open|show|view|see|go to|go|switch to|turn on|turn off|klik|tekan|pencet|pilih|buka(?:kan)?|tampilkan|lihat|ke|pindah ke|masuk ke|arahkan ke)';
const POLITE = '(?:please|now|can you|could you|tolong|coba|dong|the|a|an|on|button|link|tab|tombol|menu|halaman|page|me)';
const LEADING = new RegExp('^(?:' + POLITE + '|' + VERBS + ')\\s+', 'u');
const TRAILING = new RegExp('\\s+' + POLITE + '$', 'u');
const OPENING = new RegExp('^(?:' + POLITE + '\\s+)*' + VERBS + '\\s', 'u');

const SIMPLE = ['stop', 'numbers', 'save', 'close', 'back'];
const SCROLLS = [
  { to: 'top', words: /^(?:scroll |go )?(?:to )?(?:the )?top$|^(?:scroll |gulir |geser )?(?:ke )?paling atas$/ },
  { to: 'bottom', words: /^(?:scroll |go )?(?:to )?(?:the )?bottom$|^(?:scroll |gulir |geser )?(?:ke )?paling bawah$/ },
  { to: 'down', words: /^(?:scroll|page|gulir|geser)(?: ke)? ?(?:down|bawah|turun)$/ },
  { to: 'up', words: /^(?:scroll|page|gulir|geser)(?: ke)? ?(?:up|atas|naik)$/ },
];
const PAGES = [
  { view: 'overview', words: /^(?:release )?overview$|^(?:ringkasan|beranda|home)(?: rilis)?$/ },
  { view: 'requirements', words: /^requirements?(?: list)?$|^(?:daftar )?(?:persyaratan|kebutuhan|requirement)$/ },
  { view: 'assistant', words: /^(?:the )?assistant$|^asisten$/ },
];
const EVIDENCE = /^(?:please |tolong |coba )?(?:check|review|cek|periksa)(?:kan)? (?:the )?(?:evidence|bukti)(?:nya)?(?: (?:of|for|on|untuk|dari|di|pada))?(?: (.+))?$/;
const QUESTION = /^(?:what|which|who|whose|why|how|when|where|is|are|does|do|did|has|have|apa|apakah|siapa|mengapa|kenapa|bagaimana|gimana|berapa|kapan|mana|yang mana|qué|que|cuál|quién|por qué|cómo|quel|quelle|qui|pourquoi|comment|was|welche|wer|warum|wie)\s/u;

const ISSUE_WORDS = /(?:^|\s)(?:requirements?|issue|task|ticket|details? of|details?|persyaratan|tugas|tiket|detail(?:nya)?)(?=\s|$)/gu;

const ONLY_A_VERB = /^(?:please |tolong |coba )?(?:open|show|go|create|make|add|check|set|write|search|find|change|move|link|record|buka(?:kan)?|tampilkan|lihat|buat(?:kan)?|bikin(?:kan)?|tambah(?:kan)?|cek|periksa|isi(?:kan)?|tulis(?:kan)?|cari(?:kan)?|ubah|ganti|catat)$/;
const HAS_PARTICLES = new Set(['ja', 'ko', 'zh']);
const PAUSES = { clear: 2000, usual: 3000, unfinished: 5000 };

function endsOpen(text, lang) {
  const last = text.split(' ').at(-1);
  const endings = wordsFor(lang, 'open').map(normalize);
  return endings.some(ending => ending === last || text.endsWith(' ' + ending) || (HAS_PARTICLES.has(wordLanguage(lang)) && last.length > ending.length && last.endsWith(ending)));
}

export function pauseAfter(spoken, clear = false, lang = 'en-US') {
  const text = normalize(spoken);
  if (endsOpen(text, lang) || ONLY_A_VERB.test(text)) return PAUSES.unfinished;
  return clear ? PAUSES.clear : PAUSES.usual;
}

export const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\u0307/g, '').replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

const AROUND_NUMBERS = /(?:^|\s)(?:number|button|press|click|tap|pick|choose|select|please|the|nomor|angka|tombol|tekan|klik|pencet|pilih|yang|tolong|dong)(?=\s|$)/g;

const COUNTED = /^(?:第|番号|編號|编号|號碼|号码|數字|数字|번호)?(\d{1,3})(?:番|号|號|个|個|번)?$/;

function besideNumber(rest, lang) {
  if (!rest) return true;
  return !rest.includes(' ') && wordsFor(lang, 'numbers').some(word => normalize(word).split(' ').some(part => part.length > 2 && rest.startsWith(part.slice(0, 3))));
}

function numberFrom(word, lang) {
  const spoken = wordsFor(lang, 'digits').map(normalize).indexOf(word) + 1;
  if (spoken) return spoken;
  return /^\d{1,3}$/.test(word) ? Number(word) : NUMBER_WORDS.findIndex(names => names.includes(word)) + 1;
}

export function numberIn(spoken, lang = 'en-US') {
  const text = normalize(spoken);
  if (joinsWords(lang) || wordLanguage(lang) === 'ko') {
    const digits = wordsFor(lang, 'digits').reduce((left, word, index) => left.split(word).join(String(index + 1)), text.replace(/ /g, ''));
    const counted = digits.match(COUNTED);
    if (counted) return Number(counted[1]);
  }
  const words = text.replace(AROUND_NUMBERS, ' ').replace(/ +/g, ' ').trim().split(' ');
  if (words.length > 2) return null;
  const index = words.findIndex(word => numberFrom(word, lang));
  return index >= 0 && besideNumber(words.filter((_, at) => at !== index).join(' '), lang) ? numberFrom(words[index], lang) : null;
}

export function decisionIn(spoken, lang = 'en-US') {
  const joined = joinsWords(lang);
  const text = joined ? normalize(spoken).replace(/ /g, '') : ' ' + normalize(spoken) + ' ';
  const wordCount = text.trim().split(' ').length;
  if (joined ? text.length > LONGEST_ANSWER.letters : wordCount > LONGEST_ANSWER.words) return null;
  const forms = kind => wordsFor(lang, kind).map(normalize).map(word => (joined ? word.replace(/ /g, '') : ' ' + word + ' '));
  if (forms('no').some(word => text.includes(word))) return 'no';
  const yes = forms('yes');
  if (!yes.some(word => text.includes(word))) return null;
  const known = [...yes, ...forms('extra'), ...forms('save')].sort((a, b) => b.length - a.length);
  const rest = known.reduce((left, word) => left.split(word).join(joined ? '' : ' '), known.reduce((left, word) => left.split(word).join(joined ? '' : ' '), text));
  return rest.trim() ? null : 'yes';
}

function bare(spoken) {
  let text = normalize(spoken);
  let before;
  do {
    before = text;
    text = text.replace(LEADING, '').replace(TRAILING, '');
  } while (text !== before);
  return text;
}

function keyIn(spoken, keys) {
  const compact = spoken.replace(ISSUE_WORDS, ' ').replace(/\s/g, '').toUpperCase();
  return keys.find(key => key.replace(/[^A-Z0-9]/g, '') === compact);
}

const named = (control, wanted) => control.names.some(name => wanted.includes(normalize(name)));

function writing(spoken, controls) {
  const text = spoken.trim();
  for (const control of controls.filter(item => item.kind === 'text' && item.enabled)) {
    for (const name of control.names) {
      const pattern = new RegExp('^(?:(?:set|fill(?: in)?|write|type|enter|isi(?:kan)?|tulis(?:kan)?)\\s+)?(?:the\\s+)?' +
        name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*(?:\\bto\\b|\\bwith\\b|\\bis\\b|\\bdengan\\b|\\badalah\\b|:|,)?\\s+(\\S.*)$', 'iu');
      const match = text.match(pattern);
      if (match) return { type: 'write', id: control.id, text: match[1] };
    }
  }
  return null;
}

function choosing(target, controls) {
  const found = controls.filter(item => item.kind === 'choice' && item.enabled).flatMap(control => control.options.flatMap(option => {
    const name = normalize(option.replace(/\s*(?:\(.*\)|·.*)$/, ''));
    const spokenWays = [normalize(option), name, ...control.names.flatMap(label => ['', 'to ', 'as ', 'jadi ', 'ke '].map(link => normalize(label) + ' ' + link + name))];
    return spokenWays.includes(target) ? [{ type: 'choose', id: control.id, option }] : [];
  }));
  return found.length === 1 ? found[0] : null;
}

function pressing(spoken, controls) {
  const wanted = [normalize(spoken), bare(spoken)];
  const buttons = controls.filter(item => item.kind === 'button');
  const exact = buttons.filter(control => named(control, wanted));
  const found = exact.length ? exact : buttons.filter(control => (
    wanted[1].length > 2 && control.enabled && control.names.some(name => normalize(name).startsWith(wanted[1] + ' '))
  ));
  if (found.length === 1) return { type: 'press', id: found[0].id };
  return exact.length > 1 ? { type: 'which', ids: exact.map(control => control.id) } : null;
}

export function understand(spoken, { controls = [], requirements = [], tasks = [], openKey = '', inDialog = false, lang = 'en-US' } = {}) {
  const text = normalize(spoken);
  const target = bare(spoken);
  if (!text) return null;
  const simple = SIMPLE.find(type => wordsFor(lang, type).some(word => normalize(word) === text));
  if (simple) return { type: simple };
  const scroll = SCROLLS.find(({ words }) => words.test(text));
  if (scroll) return { type: 'scroll', to: scroll.to };
  const evidence = text.match(EVIDENCE);
  const checked = evidence && (evidence[1] ? keyIn(evidence[1], requirements) : openKey);
  if (checked) return { type: 'check_evidence', key: checked };
  const button = pressing(spoken, controls);
  if (button?.type === 'press') return button;
  const page = PAGES.find(({ words }) => words.test(target));
  const opening = OPENING.test(text + ' ');
  if (page && (opening || !inDialog)) return { type: 'go', view: page.view };
  if (opening) {
    const requirement = keyIn(target, requirements);
    if (requirement) return { type: 'open', key: requirement };
    const task = keyIn(target, tasks);
    if (task) return { type: 'open_task', key: task };
  }
  return button ?? writing(spoken, controls) ?? choosing(target, controls) ?? (QUESTION.test(text + ' ') ? { type: 'question' } : null);
}
