export async function chat({ messages }) {
  const question = messages.at(-1).content;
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
