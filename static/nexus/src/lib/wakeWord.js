const brand = '(?:nexus|neksus|nexsus|nexis|ネクサス)';
const greeting = '(?:hey|hei|hai|hi|halo|hallo|hello|hola|oke|ok|okay|yo)';
const helper = '(?:ai|agent|agen|assistant|asisten|asistente)';

const WAKE = new RegExp('(?:^|[^\\p{L}\\p{N}])(?:(?:' + greeting + '[\\s,]+)?' + brand + '|' + greeting + '[\\s,]+' + helper + ')(?=$|[^\\p{L}\\p{N}])', 'iu');

export function withoutWake(spoken) {
  const text = spoken.trim();
  return text.match(WAKE)?.index === 0 ? textAfterWake(text) : text;
}

export function textAfterWake(spoken) {
  const match = spoken.match(WAKE);
  if (!match) return null;
  return spoken.slice(match.index + match[0].length).replace(/^[\s,.!?:;-]+/, '').trim();
}
