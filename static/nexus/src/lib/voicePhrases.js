import { wordLanguage } from './voiceWords.js';

const names = ['confirm', 'yesOrNo', 'done', 'cancelled', 'notReady', 'missing', 'unknown', 'which', 'numbers', 'unfinished', 'failed', 'gone', 'quiet'];

const phrases = {
  en: ['{}? Say yes or no.', 'Say yes or no, or use the buttons.', 'Done.', 'Cancelled. Nothing was changed.', '{} is not ready yet. Fill in the form first.', 'Fill in {} first.', 'I did not find that. Say “numbers” to see every button.', 'Which one? Say its number.', 'Say a number to press that button.', 'That is not finished yet. Check the form.', 'That did not work. Try again.', 'That button is no longer on the screen.', 'I stopped listening. Use the buttons.'],
  id: ['{}? Bilang ya atau tidak.', 'Bilang ya atau tidak, atau pakai tombolnya.', 'Selesai.', 'Dibatalkan. Tidak ada yang berubah.', '{} belum siap. Isi formulirnya dulu.', 'Isi {} dulu.', 'Itu tidak ketemu. Bilang “nomor” untuk melihat semua tombol.', 'Yang mana? Sebut nomornya.', 'Sebut nomor untuk menekan tombol itu.', 'Itu belum selesai. Periksa formulirnya.', 'Itu tidak berhasil. Coba lagi.', 'Tombol itu sudah tidak ada di layar.', 'Saya berhenti mendengarkan. Pakai tombolnya.'],
  fr: ['{} ? Dites oui ou non.', 'Dites oui ou non, ou utilisez les boutons.', 'Terminé.', 'Annulé. Rien n’a été modifié.', '{} n’est pas encore prêt. Remplissez d’abord le formulaire.', 'Remplissez d’abord {}.', 'Je n’ai pas trouvé. Dites « numéros » pour voir tous les boutons.', 'Lequel ? Dites son numéro.', 'Dites un numéro pour appuyer sur ce bouton.', 'Ce n’est pas encore terminé. Vérifiez le formulaire.', 'Cela n’a pas fonctionné. Réessayez.', 'Ce bouton n’est plus à l’écran.', 'J’ai arrêté d’écouter. Utilisez les boutons.'],
  ja: ['{}しますか？「はい」か「いいえ」と言ってください。', '「はい」か「いいえ」と言うか、ボタンを使ってください。', '完了しました。', 'キャンセルしました。何も変更していません。', '{}はまだ使えません。先にフォームに入力してください。', '先に{}を入力してください。', '見つかりませんでした。「番号」と言うと、すべてのボタンを確認できます。', 'どれですか？番号を言ってください。', 'ボタンの番号を言ってください。', 'まだ終わっていません。フォームを確認してください。', 'うまくいきませんでした。もう一度お試しください。', 'そのボタンはもう画面にありません。', '聞き取りを停止しました。ボタンを使ってください。'],
  es: ['¿{}? Di sí o no.', 'Di sí o no, o usa los botones.', 'Listo.', 'Cancelado. No se cambió nada.', '{} aún no está disponible. Rellena primero el formulario.', 'Rellena primero {}.', 'No lo encontré. Di «números» para ver todos los botones.', '¿Cuál? Di su número.', 'Di un número para pulsar ese botón.', 'Aún no ha terminado. Revisa el formulario.', 'No funcionó. Inténtalo de nuevo.', 'Ese botón ya no está en la pantalla.', 'Dejé de escuchar. Usa los botones.'],
  zh: ['{}？请说“是”或“不要”。', '请说“是”或“不要”，或使用按钮。', '完成。', '已取消，没有任何更改。', '{}还不能用，请先填写表单。', '请先填写{}。', '没有找到。说“编号”可以看到所有按钮。', '哪一个？请说编号。', '请说出要按的按钮编号。', '还没有完成，请检查表单。', '没有成功，请再试一次。', '这个按钮已经不在屏幕上了。', '我已停止聆听，请使用按钮。'],
  'zh-tw': ['{}？請說「是」或「不要」。', '請說「是」或「不要」，或使用按鈕。', '完成。', '已取消，沒有任何變更。', '{}還不能用，請先填寫表單。', '請先填寫{}。', '沒有找到。說「編號」可以看到所有按鈕。', '哪一個？請說編號。', '請說出要按的按鈕編號。', '還沒有完成，請檢查表單。', '沒有成功，請再試一次。', '這個按鈕已經不在畫面上了。', '我已停止聆聽，請使用按鈕。'],
};

const keyOf = lang => {
  if (/hant|tw|hk/i.test(lang)) return 'zh-tw';
  const base = wordLanguage(lang);
  return Object.hasOwn(phrases, base) ? base : 'en';
};

export const phraseLanguage = lang => (keyOf(lang) === 'en' ? 'en-US' : lang);
export const phrase = (lang, name, value = '') => phrases[keyOf(lang)][names.indexOf(name)].replace('{}', value);

const samples = {
  en: 'Hi, I’m Nexus. What should we check first?',
  id: 'Hai, aku Nexus. Mau cek apa dulu?',
  es: 'Hola, soy Nexus. ¿Qué revisamos primero?',
  fr: 'Bonjour, je suis Nexus. Par quoi on commence ?',
  ja: 'こんにちは、ネクサスです。まず何を確認しましょうか？',
  zh: '你好，我是 Nexus。我们先检查什么？',
  'zh-tw': '你好，我是 Nexus。我們先檢查什麼？',
};
export const voiceSample = lang => samples[keyOf(lang)];
