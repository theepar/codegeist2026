const list = text => text.split('|');

const words = {
  en: {
    yes: 'yes|yeah|yep|yup|sure|ok|okay|confirm|confirm it|confirmed|approve|approve it|approved|proceed|do it|go ahead', no: 'no|nope|nah|not|don|dont|t|cannot|cancel|stop|wait|never|later|wrong',
    extra: 'please|now', save: 'save|save it|save this|submit|submit it|submit this', close: 'close|close it|close this|close dialog|close the dialog|cancel',
    stop: 'stop|stop listening|that s all|thats all|done|goodbye|bye|thanks|thank you', back: 'back|go back', numbers: 'number|numbers|show numbers|show the numbers|buttons|show buttons|help|what can i say',
    open: 'and|then|or|but|because|so|to|for|with|of|the|a|an|in|on|at|is|that|which|my|um|uh|er|hmm',
  },
  id: {
    yes: 'ya|iya|yak|oke|setuju|lanjut|lanjutkan|lakukan|boleh|benar|betul|nggih|muhun', no: 'tidak|nggak|enggak|gak|ga|engga|jangan|batal|batalkan|bukan|belum|kurang|salah|nanti|tunggu|dulu|henteu|mboten',
    extra: 'simpan|saja|aja|dong|deh|sekarang', save: 'simpan|simpan ini|kirim|kirim ini', close: 'tutup|tutup ini|tutup dialog|batal|batalkan',
    stop: 'berhenti|berhenti mendengarkan|selesai|sudah|cukup|terima kasih|makasih', back: 'kembali|balik|mundur', numbers: 'nomor|nomornya|angka|tombol|tampilkan nomor|lihat nomor|bantuan|bisa apa|bisa apa saja',
    open: 'dan|lalu|terus|kemudian|atau|tapi|tetapi|karena|soalnya|supaya|agar|untuk|buat|dengan|sama|ke|di|dari|yang|adalah|pada|jadi|kalau|kalo|eh|em|anu',
  },
  fr: { yes: 'oui|ouais|d accord|ok|confirme|confirmer|valider|valide', no: 'non|pas|annuler|annule|attends|attendez|jamais|faux', extra: 's il vous plaît|s il te plaît', save: 'enregistrer|enregistre|sauvegarder', close: 'fermer|ferme|annuler', stop: 'stop|arrête|terminé|c est tout|merci', back: 'retour', numbers: 'numéros|numéro|les numéros|chiffres|affiche les numéros', open: 'et|ou|mais|parce que|pour|de|du|des|avec|à|le|la|les|un|une|que|qui', digits: 'un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix' },
  ja: { yes: 'はい|うん|ええ|オッケー|オーケー|ok|お願いします|確認|承認', no: 'いいえ|いや|だめ|ダメ|やめて|やめる|キャンセル|待って|違う|違います|ない', extra: 'です|保存して|保存|ください|ね|よ', save: '保存|保存して', close: '閉じる|閉じて|キャンセル', stop: '終わり|終了|ストップ|ありがとう', back: '戻る|戻って', numbers: '番号|番号を表示|数字', open: 'て|で|を|に|は|が|と|から|ので|の|けど', digits: '一|二|三|四|五|六|七|八|九|十' },
  es: { yes: 'sí|claro|vale|de acuerdo|ok|confirmar|confirmo|confirma|correcto', no: 'no|cancelar|cancela|espera|incorrecto', extra: 'por favor', save: 'guardar|guárdalo|guarda', close: 'cerrar|cierra|cancelar', stop: 'para|listo|basta|gracias', back: 'atrás|volver|vuelve', numbers: 'números|número|mostrar números|muestra los números', open: 'y|o|pero|porque|para|de|con|en|a|el|la|los|las|un|una|que|del|al', digits: 'uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez' },
  zh: {
    yes: '是|是的|好|好的|可以|确认|確認|对|對|同意|行|沒問題|没问题', no: '不要|不|不是|不行|取消|等一下|等等|错|錯|没有|沒有', extra: '保存|儲存|吧|的', save: '保存|儲存|提交', close: '关闭|關閉|取消', stop: '停止|结束|結束|完成|谢谢|謝謝', back: '返回|后退|後退',
    numbers: '编号|編號|数字|數字|号码|號碼|显示编号|顯示編號', open: '和|然后|然後|因为|因為|的|给|給|把|在|跟',
    digits: '一|二|三|四|五|六|七|八|九|十',
  },
};
const withoutSpaces = new Set(['ja', 'zh']);

export const wordLanguage = lang => {
  const base = lang.toLowerCase().split(/[-_]/)[0];
  return base === 'cmn' ? 'zh' : base;
};

export const joinsWords = lang => withoutSpaces.has(wordLanguage(lang));

export function wordsFor(lang, kind) {
  const base = wordLanguage(lang);
  return [...new Set([base, 'en'].flatMap(code => list(words[code]?.[kind] ?? '')).filter(Boolean))];
}
