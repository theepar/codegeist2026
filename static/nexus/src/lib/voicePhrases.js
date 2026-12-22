const phrases = {
  en: {
    confirm: name => name + '? Say yes or no.',
    yesOrNo: () => 'Say yes or no, or use the buttons.',
    done: () => 'Done.',
    cancelled: () => 'Cancelled. Nothing was changed.',
    notReady: name => name + ' is not ready yet. Fill in the form first.',
    missing: name => 'Fill in ' + name + ' first.',
    unknown: () => 'I did not find that. Say “numbers” to see every button.',
    quiet: () => 'I stopped listening. Use the buttons.',
    which: () => 'Which one? Say its number.',
    numbers: () => 'Say a number to press that button.',
    unfinished: () => 'That is not finished yet. Check the form.',
    failed: () => 'That did not work. Try again.',
    gone: () => 'That button is no longer on the screen.',
  },
  id: {
    confirm: name => name + '? Bilang ya atau tidak.',
    yesOrNo: () => 'Bilang ya atau tidak, atau pakai tombolnya.',
    done: () => 'Selesai.',
    cancelled: () => 'Dibatalkan. Tidak ada yang berubah.',
    notReady: name => name + ' belum siap. Isi formulirnya dulu.',
    missing: name => 'Isi ' + name + ' dulu.',
    unknown: () => 'Itu tidak ketemu. Bilang “nomor” untuk melihat semua tombol.',
    quiet: () => 'Saya berhenti mendengarkan. Pakai tombolnya.',
    which: () => 'Yang mana? Sebut nomornya.',
    numbers: () => 'Sebut nomor untuk menekan tombol itu.',
    unfinished: () => 'Itu belum selesai. Periksa formulirnya.',
    failed: () => 'Itu tidak berhasil. Coba lagi.',
    gone: () => 'Tombol itu sudah tidak ada di layar.',
  },
};

export const phraseLanguage = lang => (Object.hasOwn(phrases, lang.split('-')[0]) ? lang : 'en-US');
export const phrase = (lang, name, value = '') => phrases[phraseLanguage(lang).split('-')[0]][name](value);
