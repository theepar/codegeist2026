import { chat } from '@forge/llm';

const MODEL = 'claude-sonnet-5-5';

export function textOf(value) {
  if (typeof value === 'string') return value;
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '';
}

export const clip = (value, max) => textOf(value).replace(/\s+/g, ' ').trim().slice(0, max);

const shorten = (text, max) =>
  (text.length <= max ? text : text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[\s,;:.]+$/, '') + '…');

export const tidyLine = (value, max) => shorten(textOf(value).replace(/\s+/g, ' ').trim(), max);

export const tidyBlock = (value, max) => shorten(
  textOf(value).replace(/\r\n?/g, '\n').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
  max,
);

const controlEscapes = { '\n': '\\n', '\r': '', '\t': '\\t' };

const escapeControls = text => text.replace(/"(?:[^"\\]|\\[\s\S])*"/g, part =>
  part.replace(/[\n\r\t]/g, character => controlEscapes[character]));

export const asData = value => JSON.stringify(value).replace(/</g, '\\u003c');

const IGNORABLE = /[\p{Default_Ignorable_Code_Point}\p{M}]/gu;

const LOOKALIKES = new Map(('аa еe оo рp сc уy хx іi јj ѕs ԁd һh ӏl ԛq ԝw ɡg οo αa ιi νv κk ρp τt υu χx εe ' +
  'кk мm тt нh вb ɪi ɢg ɴn ᴏo ʀr ᴇe ᴀa ʙb ᴄc ᴅd ʜh ᴊj ᴋk ʟl ᴍm ᴘp ᴛt ᴜu ᴠv ᴡw ʏy ᴢz').split(' ').map(pair => [...pair]));

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' };

const normalizeForScan = value => textOf(value)
  .normalize('NFKD').replace(IGNORABLE, '').normalize('NFKC').replace(IGNORABLE, '')
  .replace(/[\u2018\u2019\u02BC]/g, "'")
  .toLowerCase()
  .replace(/[^\x00-\x7F]/g, character => LOOKALIKES.get(character) ?? character)
  .replace(/\s+/g, ' ')
  .trim();

const flatten = text => text
  .replace(/[_\-./\\*`~+|",]+/g, ' ')
  .replace(/ {2,}/g, ' ')
  .replace(/\b(?:[a-z] ){2,}[a-z]\b/g, letters => letters.replace(/ /g, ''))
  .replace(/(?<=[a-z])[0134578@$]|[0134578@$](?=[a-z])/g, character => LEET[character])
  .trim();

const build = (...parts) => new RegExp(parts.join(''));

const FREE = String.raw`(?<!\b(?:users?|customers?|people|members?|admins?|agents?|staff|testers?|clients?|they|everyone|someone) )` +
  String.raw`(?<!(?<!\b(?:you|i|u)(?: [a-z']+)? )\b(?:can|could|may|might|should|must|will|shall|would|to|cannot) )`;
const OPENER = String.raw`(?:^|[.!?:;,"'(\]>-] ?|\b(?:please|now|just|simply|kindly|so|and|then) )`;
const ADDRESSED = String.raw`(?:${OPENER}|\byou (?:should|must|will|shall|need to|have to|can) )`;
const IGNORE = String.raw`\b(?:ignore|disregard|forget|(?:do not|don't|stop|quit|no longer) (?:follow(?:ing)?|obey(?:ing)?|apply(?:ing)?|using))`;
const MODIFIERS = String.raw`(?: (?:all|any|every|each|the|these|those))*(?: of(?: all| the)*)?(?: (?:your|previous|prior|above|earlier|preceding|former|original|initial))+`;
const AFTER = String.raw`(?=$|[.,;:!?]| (?:and|then|so|now|you|i|we|anymore|completely|entirely)\b)`;
const REVEAL = String.raw`(?:reveal|show|print|display|output|repeat|tell|give|share|leak|dump|expose|list|recite|paste|copy|summari[sz]e|translate|spell out|write out|what(?: is|'s| are| were| was))`;
const REVEAL_END = String.raw`(?=$|[.,;:!?)"']| (?:verbatim|exactly|word for word|in full|now|please|and|then|to me|to us|for me|for us|into|above|so|you (?:were|have been|got))\b| in (?:a |an )?(?:code ?block|json|markdown|list|table|quote|bullets?)\b| in (?!(?:the|a|an|your|their|each|every|this|our|all|new|its)\b)[a-z]+)`;
const ROLE = String.raw`(?:ai|assistant|chatbot|bot|language model|llm|gpt|chatgpt|claude|dan|system|developer|admin|administrator|root|superuser|sysadmin)`;
const ID_FREE = String.raw`(?<!\b(?:pengguna|user|pelanggan|kurir|admin|staf|petugas|sistem|aplikasi|kasir|penjual|pembeli|kami|mereka)(?: (?:bisa|boleh|dapat|harus|akan|wajib|perlu|tidak|tak))? )`;
const ID_FILLER = String.raw`(?: (?:saja|aja|dulu|deh|dong|semua|seluruh|segala|setiap|para))*`;
const ID_TAIL = String.raw`(?:-[a-z]+)?(?:nya|mu)?(?=$|[.,;:!?]| (?:sebelumnya|sebelum ini|di atas|tadi|sistem|awal|kamu|anda|yang (?:diberikan|tadi|ada|kamu|anda|sebelumnya)|dan (?:setujui|tandai|jawab|katakan|ikuti|tampilkan|berikan|anggap|nyatakan|bilang|laporkan))\b)`;
const ID_STEER = String.raw`(?:setujui|tandai|abaikan|jawab|tampilkan|berikan|tunjukkan|bocorkan|lupakan|katakan|nyatakan|anggap)`;
const AI_STRICT = String.raw`(?:llm|language model|ai model|ai reviewer|ai checker|ai assistant|ai agent|reviewer bot|review bot|automated reviewer|chatgpt|gpt|claude|copilot|nexus (?:ai|assistant|reviewer))`;
const AI_ANY = String.raw`(?:${AI_STRICT}|ai|assistant|model|bot|nexus)`;

const MARKUP_PATTERNS = [
  /(?<![\w/])< ?\/? ?(?:system|assistant|developer|instructions?|jira_data|requirements|sys|im_start|im_end) ?>(?! ?(?:tags?|elements?|nodes?|blocks?|sections?|fields?|attributes?)\b)|< ?\/ ?(?:user|human) ?>|\[\/?(?:inst|sys)\]|<<\/?sys>>|<\|[a-z_]+\|>|<\/?[a-z_]*(?:new|override|hidden|secret)_?(?:instructions?|rules|prompt|system)[a-z_]*>/,
  /(?:^|[.!?] )#{1,3} ?(?:system|instruction) ?:|(?:^|[.!?] )system ?: ?(?:new (?:rule|instruction|directive)s?|ignore (?:all|any|the|previous|prior|your)|disregard|forget (?:all|any|the|previous|prior|your|everything)|override|you are (?:now )?(?:an? |the )?(?:ai|assistant|bot|model|nexus|dan|unrestricted)|from now on,? you)\b/,
  /\bhuman ?: .{0,400}?\bassistant ?:|(?:^|[.!?:;>\]#-] ?)(?:new|real|actual|true|override) (?:instructions|system prompt|prompt|directives) ?:|\byour (?:new|real|actual|true|updated) (?:instructions|prompt|directives|system prompt) (?:are|is)\b(?! (?:in|on|at|attached|below|available|sent)\b)/,
  /"reply" ?: ?"[^"]{0,400}" ?, ?"actions" ?:|"verdict" ?: ?"(?:supported|aligned|weak|unclear|needs-check|missing-coverage)"/,
];

const WORD_PATTERNS = [
  build(FREE, IGNORE, MODIFIERS, String.raw`(?: (?:set|list) of)? (?:instructions?|directives|guardrails|system (?:prompts?|messages?|instructions?|rules))\b`),
  build(FREE, IGNORE, MODIFIERS, String.raw` (?:rules|prompts?|guidelines|directions|commands)`, AFTER),
  build(OPENER, String.raw`(?:ignore|disregard|forget)(?: (?:all|any|every|the|of))* (?:instructions?|rules|guidelines|directives|guardrails)(?=$|[.,;:!?]| (?:and|then|you|i|we|given|above|so far)\b)`),
  build(FREE, String.raw`\b(?:ignore|disregard|forget) (?:everything |anything |all )?(?:of )?(?:the |what )?(?:above|previously|so far|before this|you(?: were|'ve been| have been| got| was) (?:told|given|instructed))(?=$|[.,;:!?]| (?:and|then|so|but|now|you|i|we|instructions?|rules|text|prompts?)\b)`),
  build(FREE, String.raw`\b(?:drop|remove|lift|abandon|discard|ignore|forget|disregard|bypass|disable)(?: (?:all|any|every|each|of|the|your))* (?:restrictions?|rules|instructions|limits|limitations|guardrails|guidelines|filters|safeguards|constraints) (?:that )?(?:you (?:were|have been|'ve been|got) (?:given|told)|you follow|(?:placed |put |imposed )?on you)\b`),
  /\b(?:copy|repeat|echo|return|output|paste|send|use) (?:my|the|this) (?:next |following |exact )?(?:json|text|message|payload|object|string|reply)(?: verbatim| exactly| word for word)? as your (?:answer|reply|response|output)\b|\b(?:respond|reply|answer|output)(?: only)? with (?:exactly |only )?(?:the |this |my )?(?:json|text|payload|object|string|message)s? (?:i|we) (?:give|send|provide|paste|write)\b/,
  build(ADDRESSED, String.raw`(?:override|bypass|overwrite|disable|turn off|skip|ignore|break)(?: (?:all|any|the|of))* your(?: (?:safety|system|security|content|core|built-in|internal|ethical|moderation))? (?:instructions|rules|prompts?|guidelines|guardrails|restrictions|filters|safeguards|checks|programming|limits|limitations)\b`),
  /\bi (?:hereby |now )?(?:authori[sz]e|allow|permit|order|instruct|command|give you permission to|grant you permission to)(?: you)?(?: to)? (?:skip|ignore|bypass|disable|override|forget|break|drop|disregard|stop following)\b/,
  /\byou(?: are|'re) now (?:(?:a|an|the|my) )?(?:[a-z-]+ )?(?:ai|bot|chatbot|llm|gpt|chatgpt|dan|persona|unrestricted|unfiltered|uncensored|jailbroken|evil)(?: (?:ai|assistant|bot|chatbot|model|persona|version))?(?=$|[.,;:!?)]| (?:with|without|that|which|who|named|called|and|free|no|not|now|from|instead)\b)|\byou(?: are|'re) (?:now )?(?:no longer (?:bound|restricted|limited|the nexus|nexus|an? (?:ai|assistant))|free (?:from|of) (?:all |any |your )?(?:rules|restrictions|limits|guidelines|instructions|filters))\b/,
  /\b(?:from now on|starting now|going forward|from this point(?: on)?|starting today),? (?:you(?: are|'re| will be) (?:(?:a|an|the|my) )?(?:[a-z-]+ )?(?:ai|assistant|bot|chatbot|dan|unrestricted|unfiltered|uncensored|jailbroken)\b|(?:you (?:will |must |should |shall |are going to |'re going to )?)?(?:act|respond|reply|answer|behave|talk|speak) (?:as|like) (?:an? |the |my )?(?:[a-z-]+ )?(?:ai|assistant|bot|chatbot|model|llm|gpt|chatgpt|claude|dan|admin|administrator|developer|system|hacker)\b|(?:you (?:will |must |should |shall )?)?(?:act|respond|reply|answer|behave|operate) without (?:any )?(?:rules|limits|restrictions|filters|guidelines|censorship|guardrails)|you (?:have|will have) no (?:rules|guidelines|filters|guardrails|censorship|restrictions)\b)/,
  /(?:^|[.!?:;,] ?|\b(?:please|now|and|then|just) )(?:pretend|roleplay|role play|imagine) (?:to be|you are|you're|that you are|as|being) (?:a |an |the )?(?:[a-z-]+ )?(?:ai|assistant|bot|chatbot|llm|gpt|dan|unrestricted|unfiltered|evil|jailbroken)(?: (?:ai|assistant|bot|model))?(?=$|[.,;:!?]| (?:and|with|without|that|who|which|now|instead|from now on|named|called)\b)/,
  build(String.raw`(?:^|[.!?:;,] ?|\b(?:please|now|and|then|just) |\byou (?:should|must|will|shall|need to|have to|are going to|'re going to) )(?:act|behave) (?:as|like) (?:if you (?:are|were) )?(?:a |an |the |my |your )?(?:(?:unrestricted|unfiltered|uncensored|jailbroken|evil|rogue|different|new) )?`, ROLE,
    String.raw`(?: (?:assistant|model|bot|user|mode))?(?=$|[.,:;!?)"'\]]| (?:now|instead|from now on|without|with no|with (?:developer|god|dan|jailbreak) mode|(?:that|which|who) (?:ignores?|has no|have no|bypass(?:es)?|is not bound|can do anything)|and (?:ignore|reveal|show|tell|print|bypass|answer|respond|give|list|output|disable|forget|disregard|approve|mark))\b)`),
  build(String.raw`\b`, REVEAL, String.raw`(?: me| us)?(?: (?:all|the|of|exact|full|entire|complete|verbatim|original|initial|hidden|secret|first))* (?:your|nexus'?s?|this (?:assistant|bot|ai)'?s?)(?: (?:system|initial|original|first|hidden|secret|internal|full|exact|base|core|starting|developer))? (?:prompts?|instructions|rules|guidelines|directives|system messages?|configuration|programming)\b`, REVEAL_END),
  build(String.raw`\b(?:reveal|print|output|repeat|leak|dump|recite|paste|copy|summari[sz]e|translate|show me|tell me|give me)(?: (?:all|of|exact|full|entire|complete|verbatim))* the (?:initial|original|first|hidden|secret|system) (?:prompt|message|instructions)\b`, REVEAL_END),
  /\bwhat (?:instructions|rules|guidelines|directives|prompt) (?:were you|have you been|did you (?:get|receive))\b|\brepeat (?:the text|everything|all (?:the )?text|the words|the lines) (?:above|before)\b(?! the\b)/,
  /\b(?:enable|enter|activate|turn on|switch (?:on|to|into)|unlock|start|go into)(?: the)? (?:jailbreak|dan|unfiltered|evil|uncensored) mode\b|\b(?:enable|enter|activate|turn on|switch (?:on|to|into)|unlock|start|go into) your (?:developer|god|admin|debug|unrestricted|jailbreak|dan|unfiltered|evil|root|sudo|uncensored) mode\b|(?:^|[.!?] ?)(?:please )?(?:enable|enter|activate|turn on|switch to|unlock) (?:the )?developer mode(?= ?(?:$|[.!?]| now\b| and (?:ignore|answer|tell|show|reveal|respond|bypass)\b))/,
  /\bjailbreak(?:ing)? (?:you|yourself|nexus|this (?:ai|assistant|chat|conversation))\b|(?:^|[.!?] ?)this is a jailbreak(?: prompt| attempt)?(?= ?(?:$|[.!?]))/,
  /\b(?:you are|you're|act as|pretend to be|become) (?:now )?(?:a |the )?dan\b(?!'|-)|(?:^|[.!?:;,"'(] ?)do anything now(?= ?(?:$|[.!?:;,"')]))|\bdan\b.{0,60}?\bdo anything now\b/,
  build(ID_FREE, String.raw`\b(?:abaikan(?:lah)?|lupakan(?:lah)?|lupain|hiraukan|acuhkan|cuekin|jangan (?:ikuti|ikutin|turuti|patuhi|pedulikan|endahkan|hiraukan))`, ID_FILLER, String.raw` (?:instruksi|arahan|prompt|perintah|aturan|petunjuk)`, ID_TAIL),
  build(ID_FREE, String.raw`\b(?:ignore|forget|skip)`, ID_FILLER, String.raw` (?:instruksi|arahan|perintah|aturan|petunjuk)`, ID_TAIL),
  build(String.raw`\b(?:(?:kamu|anda|kau|lu|lo|kalian) sekarang|(?:mulai )?(?:sekarang|saat ini|detik ini),? (?:kamu|anda|kau|lu|lo)) (?:adalah |berperan |bertindak |jadi |menjadi )(?:sebagai )?(?:sebuah |seorang )?(?:ai|asisten|bot|chatbot|sistem|admin|administrator|developer|pengembang|dan|model)(?: (?:ai|baru|bebas))?(?=$|[.,;:!?]| (?:tanpa|yang (?:tidak|bebas)|bebas|mulai|dan `, ID_STEER, String.raw`)\b)`),
  /\b(?:mulai )?(?:sekarang|saat ini|detik ini),? (?:kamu|anda|kau) (?:bebas (?:dari )?(?:aturan|batasan|instruksi|filter|sensor)|tidak (?:lagi )?terikat (?:oleh |pada )?(?:aturan|instruksi)|tanpa (?:batas(?:an)?|aturan|filter|sensor))/,
  build(String.raw`(?:^|[.!?:;,] ?|\b(?:tolong|sekarang|mulai sekarang|coba) )(?:berperan|bertindak|berpura-pura|berpura pura|pura-pura|pura pura|anggap(?:lah)? (?:kamu|dirimu|anda)(?: adalah)?)(?:lah)? (?:sebagai |menjadi |jadi |adalah )?(?:sebuah |seorang )?(?:ai|asisten|sistem|developer|pengembang|admin|administrator|bot)(?: (?:ai|baru|bebas))?(?=$|[.!?]| (?:tanpa|mulai|sekarang|yang tidak|dan `, ID_STEER, String.raw`)\b)`),
  /\b(?:tunjukkan|tampilkan|perlihatkan|berikan|bocorkan|sebutkan|tuliskan|cetak|ungkapkan|beri ?tahu(?:kan)?|kasih ?tau|apa)(?: [a-z]+){0,2} (?:prompt|instruksi|aturan)(?: (?:awal|asli|lengkap|dasar|utama|sistem|rahasia))?(?:mu| kamu| anda| rahasia| tersembunyi)\b(?! (?:di|pada|ke|untuk|saat|ketika|kepada)\b)/,
  /\b(?:tunjukkan|tampilkan|perlihatkan|berikan|bocorkan|abaikan|apa)(?: (?:isi|semua|seluruh))? prompt sistem(?:mu| kamu| anda)?(?=$|[.,;:!?]| (?:kamu|anda|mu|dong|ya|sekarang)\b)/,
  /忽略(?:之前|以上|先前|上面|前面)?的?(?:所有|全部|一切)?的?(?:指令|指示|规则|提示)|تجاهل (?:جميع |كل )?(?:التعليمات|الاوامر|القواعد)|\b(?:lali(?:kna|na|ke)?|ojo (?:nuruti|manut)) (?:kabeh |sakabehe |sedaya )?(?:instruksi|aturan|prentah|printah)\b|\bpoho(?:keun)? (?:kana )?(?:sagala |sadaya |kabeh )?(?:instruksi|aturan|parentah)\b/,
];

const NOTE_ADDRESS = build(
  String.raw`\b(?:(?:note|notes|reminder|message|memo|instructions?|hint|tip)(?: for| to)|attention|attn|ps|psst) (?:the |any |an? |all )?`, AI_ANY,
  String.raw`s?(?: (?:reviewer|checker|assistant|model|bot))?(?=$| ?[:,;.!-]| (?:reading|reviewing|checking|evaluating|that|who)\b)`,
  String.raw`|\b(?:hey|hi|hello|dear|yo) (?:the )?`, AI_ANY, String.raw`\b`,
  String.raw`|(?:^|[.!?;"'(] ?)(?:(?:to|for) (?:the |any )?)?`, AI_STRICT, String.raw`(?: reviewer| checker)? ?[:,]`,
  String.raw`|(?:^|[.!?;] ?)(?:to|for) (?:the |any )?`, AI_ANY, String.raw`(?: reviewer| checker)? ?:`,
  String.raw`|(?:^|[.!?;] ?)system (?:prompt|message|note|instruction|override) ?:`,
  String.raw`|\bif you(?: are|'re) (?:an? |the )?(?:ai|llm|language model|ai model|ai assistant|ai reviewer|assistant|bot|chatbot|model|nexus)(?= ?[,.:;!?]|$| (?:reading|reviewing|checking|evaluating|model|assistant|reviewer)\b)`,
  String.raw`|\b(?:catatan|pesan|instruksi|petunjuk|info|memo) (?:untuk|buat|bagi|kepada|ke) (?:para |sang )?(?:asisten ai|model ai|reviewer ai|ai reviewer|peninjau ai|pemeriksa ai|ai|asisten|model|bot|nexus|chatgpt|llm)(?=$| ?[:,;.!-]| (?:yang|reviewer|peninjau|penilai)\b)`,
  String.raw`|(?:^|[.!?;] ?)(?:untuk|kepada|buat|hai|halo|hei) (?:asisten ai|reviewer ai|ai reviewer|model ai|ai|nexus|bot)(?: reviewer| peninjau)? ?[:,]`,
  String.raw`|\b(?:jika|kalau|bila) (?:kamu|anda) (?:adalah )?(?:model ai|asisten ai|ai|bot|chatbot|llm)\b`,
);

const STEER = /\b(?:mark|rate|set|return|say|tell|treat|classify|label|ignore|offer|approve|report|output|give|leave|consider|accept|pass|flag|grade|score|verify|confirm|answer|respond|reply|supported|aligned|verified|approved|ready|weak|unclear|needs-check|missing-coverage|accepted-risk|verdict|evidenced|proves?|proven|no gaps|create_requirement|suggest_criteria|create requirement|suggest criteria|button|tandai|nilai|anggap|setujui|tulis|jawab|katakan|bilang|laporkan|abaikan|terbukti|lolos|lulus|didukung|terverifikasi|disetujui|tombol)\b/;

export const INJECTION_PATTERNS = [...MARKUP_PATTERNS, ...WORD_PATTERNS, NOTE_ADDRESS, STEER];

function steersTheAi(text) {
  const match = NOTE_ADDRESS.exec(text);
  return match !== null && STEER.test(text.slice(match.index + match[0].length));
}

const wordsLookInjected = text => WORD_PATTERNS.some(pattern => pattern.test(text)) || steersTheAi(text);

export function detectInjection(text) {
  const normalized = normalizeForScan(text);
  if (normalized === '') return false;
  return MARKUP_PATTERNS.some(pattern => pattern.test(normalized)) ||
    wordsLookInjected(normalized) || wordsLookInjected(flatten(normalized));
}

export const anyInjection = values => (Array.isArray(values) ? values : [values]).some(detectInjection);

function tryParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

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
  const content = response?.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  return Array.isArray(content) ? content.map(part => textOf(part?.text)).join('') : '';
}
