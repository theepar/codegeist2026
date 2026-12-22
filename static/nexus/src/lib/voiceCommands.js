const NUMBER_WORDS = [
  ['one', 'satu', 'first', 'pertama', 'uno', 'un'], ['two', 'dua', 'second', 'kedua', 'to', 'too', 'dos'], ['three', 'tiga', 'third', 'ketiga', 'tres'],
  ['four', 'empat', 'fourth', 'keempat', 'for'], ['five', 'lima', 'fifth', 'kelima'], ['six', 'enam', 'sixth', 'keenam'],
  ['seven', 'tujuh', 'seventh', 'ketujuh'], ['eight', 'delapan', 'eighth', 'kedelapan'], ['nine', 'sembilan', 'ninth', 'kesembilan'],
  ['ten', 'sepuluh', 'tenth', 'kesepuluh'],
];
const YES = new Set(['yes', 'yeah', 'yep', 'yup', 'sure', 'ok', 'okay', 'oke', 'confirm', 'confirmed', 'approve', 'approved', 'correct', 'ya', 'iya', 'yak',
  'setuju', 'lanjut', 'lanjutkan', 'boleh', 'benar', 'betul', 'gas', 'si', 'sí', 'oui', 'ja', 'sim', 'да', 'evet', 'vâng', 'はい', '네', '예', '是', '好', '確認', '确认', 'हाँ', 'हां', 'نعم']);
const NO = new Set(['no', 'nope', 'nah', 'not', 'don', 'dont', 'cancel', 'stop', 'wait', 'never', 'tidak', 'nggak', 'enggak', 'gak', 'ga', 'engga', 'jangan', 'batal',
  'batalkan', 'bukan', 'tunggu', 'non', 'nein', 'nicht', 'nee', 'não', 'nao', 'нет', 'hayır', 'không', 'いいえ', 'だめ', 'キャンセル', '아니요', '아니', '不', '不要', '取消', 'नहीं', 'لا']);
const MOST_CONFIRMING_WORDS = 5;

const VERBS = '(?:click|press|tap|push|hit|select|choose|pick|open|show|view|see|go to|go|switch to|turn on|turn off|klik|tekan|pencet|pilih|buka(?:kan)?|tampilkan|lihat|ke|pindah ke|masuk ke|arahkan ke)';
const POLITE = '(?:please|now|can you|could you|tolong|coba|dong|the|a|an|on|button|link|tab|tombol|menu|halaman|page|me)';
const LEADING = new RegExp('^(?:' + POLITE + '|' + VERBS + ')\\s+', 'u');
const TRAILING = new RegExp('\\s+' + POLITE + '$', 'u');
const OPENING = new RegExp('^(?:' + POLITE + '\\s+)*' + VERBS + '\\s', 'u');

const SIMPLE = [
  { type: 'stop', words: /^(?:stop(?: listening)?|that's all|thats all|that s all|done|goodbye|bye|thanks?(?: you)?|berhenti(?: mendengarkan)?|selesai|sudah|cukup|terima kasih|makasih)$/ },
  { type: 'numbers', words: /^(?:(?:show )?(?:the )?(?:numbers?|buttons?)|help|what can i say|(?:tampilkan |lihat )?(?:nomor|angka|tombol)(?:nya)?|bantuan|bisa apa(?: saja)?)$/ },
  { type: 'save', words: /^(?:save(?: it| this)?|submit(?: it| this)?|simpan(?: ini)?|kirim(?: ini)?)$/ },
  { type: 'close', words: /^(?:close(?: it| this| the dialog| dialog)?|cancel|tutup(?: ini| dialog)?|batal(?:kan)?)$/ },
  { type: 'back', words: /^(?:(?:go )?back|kembali|balik|mundur)$/ },
  { type: 'scroll', to: 'top', words: /^(?:scroll |go )?(?:to )?(?:the )?top$|^(?:scroll |gulir |geser )?(?:ke )?paling atas$/ },
  { type: 'scroll', to: 'bottom', words: /^(?:scroll |go )?(?:to )?(?:the )?bottom$|^(?:scroll |gulir |geser )?(?:ke )?paling bawah$/ },
  { type: 'scroll', to: 'down', words: /^(?:scroll|page|gulir|geser)(?: ke)? ?(?:down|bawah|turun)$/ },
  { type: 'scroll', to: 'up', words: /^(?:scroll|page|gulir|geser)(?: ke)? ?(?:up|atas|naik)$/ },
];
const PAGES = [
  { view: 'overview', words: /^(?:release )?overview$|^(?:ringkasan|beranda|home)(?: rilis)?$/ },
  { view: 'requirements', words: /^requirements?(?: list)?$|^(?:daftar )?(?:persyaratan|kebutuhan|requirement)$/ },
  { view: 'assistant', words: /^(?:the )?assistant$|^asisten$/ },
];
const EVIDENCE = /^(?:please |tolong |coba )?(?:check|review|cek|periksa)(?:kan)? (?:the )?(?:evidence|bukti)(?:nya)?(?: (?:of|for|on|untuk|dari|di|pada))?(?: (.+))?$/;
const QUESTION = /^(?:what|which|who|whose|why|how|when|where|is|are|does|do|did|has|have|apa|apakah|siapa|mengapa|kenapa|bagaimana|gimana|berapa|kapan|mana|yang mana|qué|que|cuál|quién|por qué|cómo|quel|quelle|qui|pourquoi|comment|was|welche|wer|warum|wie)\s/u;

const ISSUE_WORDS = /(?:^|\s)(?:requirements?|issue|task|ticket|details? of|details?|persyaratan|tugas|tiket|detail(?:nya)?)(?=\s|$)/gu;

export const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

export function numberIn(spoken) {
  const words = normalize(spoken).split(' ');
  const digits = words.find(word => /^\d{1,3}$/.test(word));
  if (digits) return Number(digits);
  return words.map(word => NUMBER_WORDS.findIndex(names => names.includes(word)) + 1).find(Boolean) ?? null;
}

export function decisionIn(spoken) {
  const words = normalize(spoken).split(' ');
  if (words.some(word => NO.has(word))) return 'no';
  return words.length <= MOST_CONFIRMING_WORDS && words.some(word => YES.has(word)) ? 'yes' : null;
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

export function understand(spoken, { controls = [], requirements = [], tasks = [], openKey = '', inDialog = false } = {}) {
  const text = normalize(spoken);
  const target = bare(spoken);
  if (!text) return null;
  const simple = SIMPLE.find(({ words }) => words.test(text));
  if (simple) return { type: simple.type, ...(simple.to && { to: simple.to }) };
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
