import assert from 'node:assert/strict';
import { test } from 'node:test';
import { languages, likelyLanguages, retryPlan, speechUnavailableReason } from '../../static/nexus/src/lib/speech.js';
import { textAfterWake, withoutWake } from '../../static/nexus/src/lib/wakeWord.js';

test('the brand name or a greeting to the AI wakes NEXUS in several languages', () => {
  const cases = {
    'Hey Nexus': '', nexus: '', 'hei neksus, apa yang menghambat rilis?': 'apa yang menghambat rilis?',
    'halo asisten buka PAY-104': 'buka PAY-104', 'okay agent what is left': 'what is left', 'hey AI': '',
    'hola nexus qué falta': 'qué falta', 'ネクサス': '', 'so I said hey nexus open requirements': 'open requirements',
  };
  for (const [spoken, rest] of Object.entries(cases)) assert.equal(textAfterWake(spoken), rest, spoken);
});

test('the brand name inside a sentence is kept', () => {
  assert.equal(withoutWake('create a requirement to connect Nexus with Slack'), 'create a requirement to connect Nexus with Slack');
  assert.equal(withoutWake('Hey Nexus, open requirements'), 'open requirements');
  assert.equal(withoutWake(' hey nexus '), '');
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
  assert.deepEqual(likelyLanguages(['en-US'], 'fr_FR'), ['fr-FR', 'en-US']);
  assert.deepEqual(likelyLanguages(['id'], 'en-US'), ['id-ID', 'en-US']);
  assert.ok(new Set(languages.map(language => language.value.split('-')[0])).size === 6 && languages.every(language => language.label && language.label !== language.value));
});

test('voice is offered only where the speech service can answer', () => {
  const Recognition = function Recognition() {};
  assert.equal(speechUnavailableReason({ webkitSpeechRecognition: Recognition, navigator: {} }), '');
  assert.equal(speechUnavailableReason({ SpeechRecognition: Recognition, navigator: {} }), '');
  assert.match(speechUnavailableReason({ webkitSpeechRecognition: Recognition, navigator: { brave: { isBrave: async () => true } } }), /Brave blocks/);
  assert.match(speechUnavailableReason({ navigator: {} }), /no speech recognition/);
});

test('a network hiccup is retried once and an on-device failure falls back to the service', () => {
  assert.deepEqual(retryPlan('network', { attempts: 0 }), { retry: true, onDevice: false });
  assert.deepEqual(retryPlan('network', { attempts: 1 }), { retry: false, onDevice: false });
  assert.deepEqual(retryPlan('not-allowed', { attempts: 0 }), { retry: false, onDevice: false });
  assert.deepEqual(retryPlan('language-not-supported', { attempts: 3, onDevice: true }), { retry: true, onDevice: false });
  assert.deepEqual(retryPlan('no-speech', { onDevice: true }), { retry: false, onDevice: true });
});
