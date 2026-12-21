import assert from 'node:assert/strict';
import { test } from 'node:test';
import { languages, likelyLanguages } from '../../static/nexus/src/lib/speech.js';
import { textAfterWake } from '../../static/nexus/src/lib/wakeWord.js';

test('the brand name or a greeting to the AI wakes NEXUS in several languages', () => {
  const cases = {
    'Hey Nexus': '', nexus: '', 'hei neksus, apa yang menghambat rilis?': 'apa yang menghambat rilis?',
    'halo asisten buka PAY-104': 'buka PAY-104', 'okay agent what is left': 'what is left', 'hey AI': '',
    'hola nexus qué falta': 'qué falta', 'ネクサス': '', 'so I said hey nexus open requirements': 'open requirements',
  };
  for (const [spoken, rest] of Object.entries(cases)) assert.equal(textAfterWake(spoken), rest, spoken);
});

test('ordinary talk does not wake NEXUS', () => {
  for (const spoken of ['', 'the next release', 'our agent called', 'ask the assistant manager', 'agen itu datang', 'nexusphere', 'they said hi again', 'main objective']) {
    assert.equal(textAfterWake(spoken), null, spoken);
  }
});

test('automatic mode starts with the languages of the browser', () => {
  assert.deepEqual(likelyLanguages(['id', 'en-GB']), ['id-ID', 'en-GB', 'en-US']);
  assert.deepEqual(likelyLanguages(['zh-TW', 'zh', 'in']), ['cmn-Hant-TW', 'cmn-Hans-CN', 'id-ID', 'en-US']);
  assert.deepEqual(likelyLanguages(['tlh']), ['en-US']);
  assert.ok(languages.length > 35 && languages.every(language => language.label && language.label !== language.value));
});
