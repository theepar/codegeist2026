let held = Promise.resolve();
window.holdAnswers = () => {
  held = new Promise(resolve => { window.releaseAnswers = resolve; });
};

const spokenCommands = {
  'add evidence for pay one oh four': { kind: 'steps', steps: [{ type: 'add_evidence', key: 'PAY-104', criterion: 2, note: 'Cancelled on two phones, the cart stayed.' }] },
  'verifikasi pay satu kosong empat karena semua tes lulus lalu simpan': {
    kind: 'steps',
    steps: [{ type: 'record_decision', key: 'PAY-104', decision: 'verified', reason: 'Semua tes lulus di staging.' }, { type: 'save' }],
  },
  'verify pay 104 because every check passed on staging and save it': {
    kind: 'steps',
    steps: [{ type: 'record_decision', key: 'PAY-104', decision: 'verified', reason: 'Every check passed on staging.' }, { type: 'save' }],
  },
  'buatkan tugas uji beban untuk pay seratus dua belas': { kind: 'steps', steps: [{ type: 'create_task', key: 'PAY-112', summary: 'Uji beban pengembalian dana' }] },
  'ganti ringkasannya jadi uji beban besar': { kind: 'steps', steps: [{ type: 'write', name: 'Summary', text: 'Uji beban besar' }, { type: 'choose', name: 'Issue type', option: 'Story' }] },
  'hapus semuanya': { kind: 'steps', steps: [{ type: 'delete_all' }, { type: 'open', key: 'HR-1' }] },
  'ada yang bisa kubantu siapa yang harus kerja dulu': { kind: 'question', steps: [] },
};

export async function chat({ messages }) {
  const question = messages.at(-1).content;
  if (messages[0].content.startsWith('You turn one spoken sentence')) {
    window.voiceRequests = [...window.voiceRequests ?? [], messages[0].content];
    return { choices: [{ message: { content: JSON.stringify(spokenCommands[question] ?? { kind: 'unclear', say: '', steps: [] }) } }] };
  }
  await held;
  if (question.includes('<notes>')) {
    window.brokenDown = question;
    const requirements = question.includes('nothing') ? [] : [
      { summary: 'Unduh faktur bulanan', criteria: ['Faktur hanya berisi data pelanggan itu.', 'Satu berkas untuk setiap bulan.'], tasks: ['Buat berkas faktur', 'Tambah tombol unduh'], questions: ['Format berkasnya PDF atau CSV?'], duplicateOf: null },
      { summary: 'Card payments use 3-D Secure', criteria: ['A challenge appears.'], tasks: [], questions: [], duplicateOf: 'PAY-104' },
    ];
    return { choices: [{ message: { content: JSON.stringify({ requirements }) } }] };
  }
  if (question.includes('fail') && !window.sharedFailedOnce) {
    window.sharedFailedOnce = true;
    throw new Error('RATE_LIMIT_EXCEEDED');
  }
  const reply = 'Shared answer to: ' + question;
  const actions = [{ type: 'open', key: 'PAY-112', label: 'Open PAY-112' }];
  return { choices: [{ message: { content: JSON.stringify({ reply, actions }) } }] };
}
