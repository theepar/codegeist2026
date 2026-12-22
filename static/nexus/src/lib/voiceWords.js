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
  cs: { yes: 'ano|jo|jasně|dobře|souhlasím|potvrdit', no: 'ne|nechci|zrušit|počkej|špatně', extra: 'prosím', save: 'uložit|ulož to', close: 'zavřít|zavři|zrušit', stop: 'konec|stačí|hotovo|děkuji', back: 'zpět', numbers: 'čísla|číslo|ukaž čísla', open: 'a|nebo|ale|protože|pro|s|na|do|že|který', digits: 'jedna|dva|tři|čtyři|pět|šest|sedm|osm|devět|deset' },
  da: { yes: 'ja|jo|okay|bekræft|godkend', no: 'nej|nee|ikke|annuller|vent|forkert', extra: 'tak', save: 'gem|gem det', close: 'luk|annuller', stop: 'stop|færdig|tak', back: 'tilbage', numbers: 'numre|nummer|tal|vis tal|vis numre', open: 'og|eller|men|fordi|for|med|til|at|som|en|et', digits: 'en|to|tre|fire|fem|seks|syv|otte|ni|ti' },
  nl: { yes: 'ja|oké|goed|akkoord|bevestig', no: 'nee|nej|neen|niet|annuleren|annuleer|wacht|fout', extra: 'graag|alsjeblieft', save: 'opslaan|sla op', close: 'sluiten|sluit|annuleren|annuleer', stop: 'stop|klaar|bedankt', back: 'terug|ga terug', numbers: 'nummers|nummer|cijfers|toon nummers', open: 'en|of|maar|omdat|voor|met|van|de|het|een|dat|die', digits: 'een|twee|drie|vier|vijf|zes|zeven|acht|negen|tien' },
  et: { yes: 'jah|jaa|olgu|nõus|kinnita', no: 'ei|tühista|oota|vale', extra: 'palun', save: 'salvesta', close: 'sulge|tühista', stop: 'lõpeta|valmis|aitäh', back: 'tagasi', numbers: 'numbrid|number|näita numbreid', open: 'ja|või|aga|sest|et|kes|mis', digits: 'üks|kaks|kolm|neli|viis|kuus|seitse|kaheksa|üheksa|kümme' },
  fi: { yes: 'kyllä|joo|juu|selvä|hyväksy|vahvista', no: 'ei|älä|peruuta|peru|odota|väärin', extra: 'kiitos', save: 'tallenna', close: 'sulje|peruuta', stop: 'lopeta|valmis|kiitos', back: 'takaisin', numbers: 'numerot|numero|näytä numerot', open: 'ja|tai|mutta|koska|että|joka|kun', digits: 'yksi|kaksi|kolme|neljä|viisi|kuusi|seitsemän|kahdeksan|yhdeksän|kymmenen' },
  fr: { yes: 'oui|ouais|d accord|ok|confirme|confirmer|valider|valide', no: 'non|pas|annuler|annule|attends|attendez|jamais|faux', extra: 's il vous plaît|s il te plaît', save: 'enregistrer|enregistre|sauvegarder', close: 'fermer|ferme|annuler', stop: 'stop|arrête|terminé|c est tout|merci', back: 'retour', numbers: 'numéros|numéro|les numéros|chiffres|affiche les numéros', open: 'et|ou|mais|parce que|pour|de|du|des|avec|à|le|la|les|un|une|que|qui', digits: 'un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix' },
  de: { yes: 'ja|jawohl|okay|genau|richtig|bestätigen|einverstanden', no: 'nein|nicht|nö|abbrechen|stopp|warte|falsch|kein', extra: 'bitte', save: 'speichern|speicher das', close: 'schließen|abbrechen', stop: 'stopp|fertig|das war s|danke', back: 'zurück|geh zurück', numbers: 'nummern|nummer|zahlen|nummern anzeigen|zeig nummern', open: 'und|oder|aber|weil|für|mit|von|der|die|das|den|dem|ein|eine|einen|zu|dass|zum|zur', digits: 'eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn' },
  hu: { yes: 'igen|jó|rendben|oké|megerősítem', no: 'nem|ne|mégse|mégsem|várj|rossz', extra: 'kérem', save: 'mentés|mentsd el', close: 'bezárás|mégse|mégsem', stop: 'elég|kész|köszönöm', back: 'vissza', numbers: 'számok|szám|mutasd a számokat', open: 'és|vagy|de|mert|hogy|a|az|egy|ami', digits: 'egy|kettő|három|négy|öt|hat|hét|nyolc|kilenc|tíz' },
  is: { yes: 'já|jú|allt í lagi|samþykkja|staðfesta', no: 'nei|ekki|hætta við|bíddu|rangt', extra: 'takk', save: 'vista', close: 'loka|hætta við', stop: 'hætta|búið|takk', back: 'til baka', numbers: 'númer|tölur|sýna númer', open: 'og|eða|en|því|fyrir|með|til|að|sem', digits: 'einn|tveir|þrír|fjórir|fimm|sex|sjö|átta|níu|tíu' },
  it: { yes: 'sì|certo|va bene|ok|conferma|confermo|esatto', no: 'no|non|annulla|aspetta|sbagliato', extra: 'per favore', save: 'salva|salvalo', close: 'chiudi|annulla', stop: 'stop|basta|fatto|grazie', back: 'indietro|torna indietro', numbers: 'numeri|numero|mostra i numeri', open: 'e|o|ma|perché|per|di|con|a|da|il|la|lo|un|una|che|del|della', digits: 'uno|due|tre|quattro|cinque|sei|sette|otto|nove|dieci' },
  ja: { yes: 'はい|うん|ええ|オッケー|オーケー|ok|お願いします|確認|承認', no: 'いいえ|いや|だめ|ダメ|やめて|やめる|キャンセル|待って|違う|違います|ない', extra: 'です|保存して|保存|ください|ね|よ', save: '保存|保存して', close: '閉じる|閉じて|キャンセル', stop: '終わり|終了|ストップ|ありがとう', back: '戻る|戻って', numbers: '番号|番号を表示|数字', open: 'て|で|を|に|は|が|と|から|ので|の|けど', digits: '一|二|三|四|五|六|七|八|九|十' },
  ko: { yes: '네|예|응|그래|좋아|좋아요|확인|승인|맞아요|오케이', no: '아니요|아니|아니오|안|취소|잠깐|틀렸어', extra: '저장|저장해|저장해줘|해줘|주세요', save: '저장|저장해|저장해줘', close: '닫기|닫아|취소', stop: '그만|끝|종료|고마워|감사합니다', back: '뒤로|돌아가', numbers: '번호|숫자|번호 보여줘', open: '고|하고|그리고|때문에|을|를|에|의|은|는|이|가', digits: '일|이|삼|사|오|육|칠|팔|구|십' },
  nb: { yes: 'ja|jo|ok|bekreft|godkjenn', no: 'nei|ikke|avbryt|vent|feil', extra: 'takk', save: 'lagre|lagre det', close: 'lukk|avbryt', stop: 'stopp|ferdig|takk', back: 'tilbake', numbers: 'numre|nummer|tall|vis tall|vis numre', open: 'og|eller|men|fordi|for|med|til|at|som|en|et', digits: 'en|to|tre|fire|fem|seks|sju|åtte|ni|ti' },
  pl: { yes: 'tak|dobrze|okej|zgoda|potwierdzam|zatwierdź', no: 'nie|anuluj|czekaj|źle', extra: 'proszę', save: 'zapisz|zapisz to', close: 'zamknij|anuluj', stop: 'koniec|wystarczy|gotowe|dziękuję', back: 'wstecz|wróć', numbers: 'numery|numer|liczby|pokaż numery', open: 'i|a|lub|albo|ale|bo|ponieważ|dla|z|w|na|do|że|który|żeby', digits: 'jeden|dwa|trzy|cztery|pięć|sześć|siedem|osiem|dziewięć|dziesięć' },
  pt: { yes: 'sim|claro|ok|certo|confirmar|confirmo|confirma', no: 'não|nao|cancelar|cancela|espera|espere|errado', extra: 'por favor', save: 'salvar|salva|guardar|guarda', close: 'fechar|fecha|cancelar', stop: 'parar|para|pronto|chega|obrigado|obrigada', back: 'voltar|volta', numbers: 'números|número|mostrar números|mostra os números', open: 'e|ou|mas|porque|para|de|com|em|a|o|as|os|um|uma|que|do|da|no|na', digits: 'um|dois|três|quatro|cinco|seis|sete|oito|nove|dez' },
  ro: { yes: 'da|sigur|bine|confirm|de acord', no: 'nu|anulează|așteaptă|greșit', extra: 'te rog', save: 'salvează|salvează asta', close: 'închide|anulează', stop: 'gata|stop|ajunge|mulțumesc', back: 'înapoi', numbers: 'numere|număr|numărul|arată numerele', open: 'și|sau|dar|pentru|cu|de|la|în|că|care|un|o', digits: 'unu|doi|trei|patru|cinci|șase|șapte|opt|nouă|zece' },
  ru: { yes: 'да|ага|хорошо|ладно|подтверждаю|согласен|согласна|верно', no: 'нет|не|да ладно|отмена|отмени|подожди|стоп|неверно', extra: 'пожалуйста', save: 'сохранить|сохрани', close: 'закрыть|закрой|отмена', stop: 'стоп|хватит|готово|спасибо', back: 'назад|вернись', numbers: 'номера|номер|цифры|покажи номера', open: 'и|или|но|потому что|для|с|в|на|к|что|который|чтобы', digits: 'один|два|три|четыре|пять|шесть|семь|восемь|девять|десять' },
  sk: { yes: 'áno|dobre|súhlasím|potvrdiť', no: 'nie|zrušiť|počkaj|zle', extra: 'prosím', save: 'uložiť|ulož to', close: 'zavrieť|zavri|zrušiť', stop: 'koniec|stačí|hotovo|ďakujem', back: 'späť', numbers: 'čísla|číslo|ukáž čísla', open: 'a|alebo|ale|pretože|pre|s|na|do|že|ktorý', digits: 'jeden|dva|tri|štyri|päť|šesť|sedem|osem|deväť|desať' },
  tr: { yes: 'evet|tamam|olur|onayla|onaylıyorum|doğru', no: 'hayır|yok|iptal|bekle|yanlış|değil', extra: 'lütfen', save: 'kaydet|bunu kaydet', close: 'kapat|iptal', stop: 'dur|bitti|yeter|teşekkürler', back: 'geri|geri dön', numbers: 'numaralar|numara|sayılar|numaraları göster', open: 've|veya|ama|çünkü|için|ile|bir|ki|de|da', digits: 'bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on' },
  es: { yes: 'sí|claro|vale|de acuerdo|ok|confirmar|confirmo|confirma|correcto', no: 'no|cancelar|cancela|espera|incorrecto', extra: 'por favor', save: 'guardar|guárdalo|guarda', close: 'cerrar|cierra|cancelar', stop: 'para|listo|basta|gracias', back: 'atrás|volver|vuelve', numbers: 'números|número|mostrar números|muestra los números', open: 'y|o|pero|porque|para|de|con|en|a|el|la|los|las|un|una|que|del|al', digits: 'uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez' },
  sv: { yes: 'ja|jo|okej|bekräfta|godkänn', no: 'nej|nee|nä|inte|avbryt|vänta|fel', extra: 'tack', save: 'spara|spara det', close: 'stäng|avbryt', stop: 'stopp|klar|tack', back: 'tillbaka', numbers: 'nummer|siffror|visa nummer', open: 'och|eller|men|eftersom|för|med|till|att|som|en|ett', digits: 'ett|två|tre|fyra|fem|sex|sju|åtta|nio|tio' },
  zh: {
    yes: '是|是的|好|好的|可以|确认|確認|对|對|同意|行|沒問題|没问题', no: '不要|不|不是|不行|取消|等一下|等等|错|錯|没有|沒有', extra: '保存|儲存|吧|的', save: '保存|儲存|提交', close: '关闭|關閉|取消', stop: '停止|结束|結束|完成|谢谢|謝謝', back: '返回|后退|後退',
    numbers: '编号|編號|数字|數字|号码|號碼|显示编号|顯示編號', open: '和|然后|然後|因为|因為|的|给|給|把|在|跟',
    digits: '一|二|三|四|五|六|七|八|九|十',
  },
  ar: { yes: 'نعم|أجل|موافق', no: 'لا|إلغاء|انتظر' }, bn: { yes: 'হ্যাঁ|ঠিক আছে', no: 'না|বাতিল' }, el: { yes: 'ναι|εντάξει', no: 'όχι|άκυρο|περίμενε' },
  fil: { yes: 'oo|opo|sige', no: 'hindi|huwag|teka' }, he: { yes: 'כן|בסדר', no: 'לא|ביטול|חכה' }, hi: { yes: 'हाँ|हां|जी|ठीक है', no: 'नहीं|रद्द|रुको' },
  ms: { yes: 'ya|baik|setuju|betul', no: 'tidak|tak|jangan|batal|belum|tunggu' }, ta: { yes: 'ஆம்|சரி', no: 'இல்லை|வேண்டாம்' }, th: { yes: 'ใช่|ตกลง|ได้|โอเค', no: 'ไม่|ยกเลิก|เดี๋ยว' },
  uk: { yes: 'так|добре|підтверджую', no: 'ні|не|скасувати|зачекай' }, ur: { yes: 'ہاں|جی|ٹھیک ہے', no: 'نہیں|منسوخ' }, vi: { yes: 'vâng|có|đồng ý|được|ừ', no: 'không|hủy|đợi|khoan' },
};
const sameWords = { jv: 'id', su: 'id', cmn: 'zh', no: 'nb', tl: 'fil' };
const withoutSpaces = new Set(['ja', 'zh', 'th']);

export const wordLanguage = lang => {
  const base = lang.toLowerCase().split(/[-_]/)[0];
  return sameWords[base] ?? base;
};

export const joinsWords = lang => withoutSpaces.has(wordLanguage(lang));

export function wordsFor(lang, kind) {
  const base = wordLanguage(lang);
  return [...new Set([base, 'en'].flatMap(code => list(words[code]?.[kind] ?? '')).filter(Boolean))];
}
