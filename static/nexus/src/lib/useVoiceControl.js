import { useEffect, useRef, useState } from 'react';
import { callAi } from './ai.js';
import { useDictation } from './useDictation.js';
import { canDictate, savedStyle, savedVoice } from './speech.js';
import { decisionIn, normalize, numberIn, pauseAfter, understand } from './voiceCommands.js';
import {
  choose, current, detailsFor, evidenceResult, isInView, isUsable, missingField, noticeText, press, problemText, readControls, scroll, titleOfScreen, topDialog, until, write,
} from './voiceControls.js';
import { canSay, sayAloud, spokenPart, stopSpeaking } from './voiceOut.js';
import { phrase, voiceSample } from './voicePhrases.js';
import { withoutWake } from './wakeWord.js';

const IDLE_MS = 30000;
const SETTLE_MS = 400;
const SAVE_MS = 60000;
const MAX_TEXT = 6000;
const MAX_NUMBERS = 99;
const STILL_TALKING = 0.2;
const CHECK_MS = 100;
const QUIET_MS = 700;
const SHORT_ANSWER = 3;
const UNSETTLED_MS = 1000;
const LONGEST_WAIT_MS = 10000;

const settle = () => new Promise(resolve => { setTimeout(resolve, SETTLE_MS); });
const screenOf = (controls, key) => ({
  key,
  title: titleOfScreen(),
  controls: controls.map(({ id, kind, names, context, value, options, enabled, changes }) => ({ id, kind, name: names[0], context, value, options, enabled, changes })),
});

export function useVoiceControl({ first, finish, openKey, requirements, act, ask, plan, replies }) {
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('listening');
  const [message, setMessage] = useState('');
  const [picks, setPicks] = useState([]);
  const [asked, setAsked] = useState(null);
  const working = useRef(false);
  const beat = useRef(0);
  const closed = useRef(false);
  const opened = useRef(false);
  const options = useRef([]);
  const latest = useRef(act);
  latest.current = act;

  const dictation = useDictation((words, alternatives) => {
    const spoken = withoutWake(words);
    if (!spoken || (working.current && !asked)) return;
    options.current = text ? [] : alternatives.map(withoutWake);
    setText(old => (old ? old + ' ' + spoken : spoken).slice(0, MAX_TEXT));
  });
  const language = dictation.spoken;
  const heard = withoutWake((text + ' ' + dictation.interim).trim());
  const waiting = dictation.listening && phase === (asked ? 'confirming' : 'listening') && heard.length > 0;

  const playback = (aloud, lang, options) => sayAloud(aloud, lang, {
    ...options, preferred: savedVoice(language), style: savedStyle(),
    onBeat: () => { beat.current = performance.now(); },
  });
  const speak = async (words, lang, options, aloud = words) => {
    if (closed.current) return;
    setMessage(words);
    if (!replies || !words || !canSay(lang, options)) return;
    setPhase('speaking');
    await playback(aloud, lang, options);
  };
  const tell = (name, value) => {
    const service = { mayUseService: true, intent: name };
    const lang = canSay(language, service) ? language : 'en-US';
    return speak(phrase(language, name, value), lang, service, phrase(lang, name, value));
  };
  const tellPrivately = words => speak(spokenPart(words), language);

  const preview = async () => {
    if (working.current || heard) return;
    working.current = true;
    dictation.hold(true);
    setPhase('speaking');
    try {
      const played = await playback(voiceSample(language), language);
      if (!played && !closed.current) setMessage('Could not play this voice. Try another voice.');
    } finally {
      working.current = false;
      if (!closed.current) {
        setPhase('listening');
        dictation.hold(false);
      }
    }
  };

  const run = async work => {
    if (working.current) return;
    working.current = true;
    dictation.hold(true);
    setText('');
    setMessage('');
    setPicks([]);
    setPhase('working');
    try {
      await work();
    } catch (error) {
      console.warn('A voice command failed.', error);
      await (error.message ? tellPrivately(error.message) : tell('failed'));
    }
    working.current = false;
    if (closed.current) return;
    setPhase('listening');
    dictation.hold(false);
  };

  const context = () => ({
    controls: readControls(),
    requirements: requirements.map(item => item.key),
    tasks: requirements.flatMap(item => item.tasks.map(task => task.key)),
    openKey,
    inDialog: Boolean(topDialog()),
    lang: language,
  });

  const quickCommand = ways => {
    const picked = picks.length ? picks[ways.map(words => numberIn(words, language)).find(Boolean) - 1] : null;
    if (picked) return { type: 'pick', control: picked };
    const screen = context();
    const command = ways.map(words => understand(words, screen)).find(found => found && found.type !== 'question');
    return command ? { ...command, controls: screen.controls } : null;
  };

  const confirmed = async control => {
    let answered = false;
    const answer = new Promise(resolve => {
      setAsked({
        name: control.names[0],
        details: detailsFor(control),
        danger: control.element.classList.contains('btn-danger'),
        answer: approved => {
          answered = true;
          stopSpeaking();
          setText('');
          setAsked(null);
          resolve(approved);
        },
      });
    });
    tell('confirm', control.label).then(() => {
      if (answered || closed.current) return;
      setPhase('confirming');
      dictation.hold(false);
    });
    const approved = await answer;
    dictation.hold(true);
    setPhase('working');
    await settle();
    return approved;
  };

  const reportSaving = async (control, dialog, before) => {
    await settle();
    const saved = () => !dialog || !control.element.isConnected || noticeText() !== before;
    await until(() => saved() || problemText(), SAVE_MS);
    const problem = saved() ? '' : problemText();
    if (problem) await tellPrivately(problem);
    else await tell(saved() ? 'done' : 'unfinished');
    return saved();
  };

  const pressControl = async chosen => {
    const control = current(chosen);
    if (!isUsable(control)) {
      const missing = missingField(control);
      if (!control.element.isConnected) await tell('gone');
      else await (missing ? tell('missing', missing) : tell('notReady', control.label));
      return false;
    }
    if (!control.major) {
      press(control);
      setMessage(control.names[0]);
      return true;
    }
    if (!await confirmed(control)) {
      await tell('cancelled');
      return false;
    }
    if (!isUsable(control) || current(control).names[0] !== control.names[0]) {
      await tell('gone');
      return false;
    }
    const before = noticeText();
    const dialog = topDialog();
    press(control);
    return reportSaving(control, dialog, before);
  };

  const find = (step, kind, shown) => {
    const matches = control => control.kind === kind && control.names.some(name => normalize(name) === normalize(step.name));
    const known = shown.find(control => control.id === step.id && control.kind === kind && isUsable(control));
    if (known && (!step.name || matches(known))) return known;
    return until(() => readControls().find(control => matches(control) && control.enabled)).then(found => found ?? known);
  };

  const submitButton = async () => {
    await until(() => topDialog()?.querySelector('[type="submit"]:not(:disabled)'), 8000);
    return readControls().find(control => control.element.type === 'submit' && control.element.closest('dialog'));
  };

  const perform = async step => {
    const label = latest.current(step);
    if (label === null) {
      await tell('unknown');
      return false;
    }
    setMessage(label);
    return true;
  };

  const steps = {
    press: async (step, shown) => {
      const control = step.control ?? await find(step, 'button', shown);
      return control ? pressControl(control) : tell('unknown').then(() => false);
    },
    write: async (step, shown) => {
      const control = await find(step, 'text', shown);
      if (!control) return tell('unknown').then(() => false);
      write(control, step.text);
      setMessage(control.names[0] + ': ' + step.text);
      return true;
    },
    append: async (step, shown) => {
      const control = await find(step, 'text', shown);
      if (!control) return tell('unknown').then(() => false);
      write(control, [control.element.value.trimEnd(), step.text].filter(Boolean).join(control.element.tagName === 'TEXTAREA' ? '\n' : ' '));
      setMessage(control.names[0] + ': ' + step.text);
      return true;
    },
    choose: async (step, shown) => {
      const control = await find(step, 'choice', shown);
      if (!control || !choose(control, step.option)) return tell('unknown').then(() => false);
      setMessage(control.names[0] + ': ' + step.option);
      return true;
    },
    save: async () => {
      const control = await submitButton();
      return control ? pressControl(control) : tell('unknown').then(() => false);
    },
    scroll: async step => {
      scroll(step.to);
      return true;
    },
    check_evidence: async step => {
      if (!await perform(step)) return false;
      await settle();
      await tellPrivately(await evidenceResult());
      return true;
    },
  };

  const follow = async (command, spoken) => {
    const shown = command.controls ?? [];
    const { type } = command;
    if (type === 'stop') return finish();
    if (type === 'pick') return pressControl(command.control);
    if (type === 'numbers' || type === 'which') {
      const choices = type === 'which' ? shown.filter(control => command.ids.includes(control.id)) : shown.filter(control => control.enabled && isInView(control));
      choices[0]?.element.scrollIntoView({ block: 'nearest' });
      setPicks(choices.slice(0, MAX_NUMBERS));
      return tell(type);
    }
    if (type === 'close' && !topDialog()) return finish();
    if (type === 'close' || (type === 'back' && topDialog())) {
      const named = pattern => shown.find(item => item.enabled && item.names.some(name => pattern.test(name)));
      const control = (type === 'back' && named(/^back\b/i)) || named(/^(?:close(?: dialog)?|cancel|keep)$/i);
      return control ? pressControl(control) : tell('unknown');
    }
    if (type === 'question') return answer(spoken);
    return (steps[type] ?? perform)(command, shown);
  };

  const answer = async spoken => {
    const reply = await ask(spoken);
    await tellPrivately(reply.text);
  };

  const interpret = async spoken => {
    const screen = context();
    const known = understand(spoken, screen);
    if (known) return follow({ ...known, controls: screen.controls }, spoken);
    const result = await callAi('voiceCommand', { spoken, screen: screenOf(screen.controls, openKey), requirements });
    if (closed.current) return undefined;
    if (result.kind === 'question') return answer(spoken);
    if (result.kind === 'notes') return plan(spoken);
    if (result.kind === 'unclear') return result.say ? tellPrivately(result.say) : tell('unknown');
    for (const step of result.steps) {
      if (closed.current || !await (steps[step.type] ?? perform)(step, screen.controls)) return undefined;
      await settle();
    }
    return result.say ? tellPrivately(result.say) : undefined;
  };

  const submit = words => {
    const spoken = withoutWake(words) || words;
    const command = quickCommand([spoken, ...(dictation.interim ? [] : options.current)]);
    options.current = [];
    if (!command && picks.length && normalize(spoken).split(' ').length <= SHORT_ANSWER) {
      const shown = picks;
      run(() => {
        setPicks(shown);
        return tell('which');
      });
      return;
    }
    run(() => (command ? follow(command, spoken) : interpret(spoken)));
  };

  const decide = () => {
    const answer = decisionIn(heard, language);
    setText('');
    if (answer) {
      asked.answer(answer === 'yes');
      return;
    }
    dictation.hold(true);
    dictation.hold(false);
    setMessage(phrase(language, 'yesOrNo'));
  };

  const clear = waiting && Boolean(asked ? decisionIn(heard, language) : quickCommand([heard, ...(dictation.interim ? [] : options.current)]));
  const pause = waiting ? pauseAfter(heard, clear, language) + (dictation.interim ? UNSETTLED_MS : 0) : 0;

  useEffect(() => {
    if (!canDictate()) return undefined;
    dictation.start();
    return () => {
      closed.current = true;
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!dictation.listening || opened.current) return;
    opened.current = true;
    if (first) setText(withoutWake(first) || first);
  }, [dictation.listening]);

  useEffect(() => {
    if (!waiting) return undefined;
    const start = Date.now();
    let lastSound = 0;
    const timer = setInterval(() => {
      const now = Date.now();
      if (dictation.level() > STILL_TALKING) lastSound = now;
      if (now - start < pause || (now - lastSound < QUIET_MS && now - start < LONGEST_WAIT_MS)) return;
      clearInterval(timer);
      if (asked) decide();
      else submit(heard);
    }, CHECK_MS);
    return () => clearInterval(timer);
  }, [waiting, heard, dictation.interim]);

  useEffect(() => {
    if (phase !== 'confirming' || dictation.interim) return undefined;
    const timer = setTimeout(() => {
      dictation.stop();
      setMessage(phrase(language, 'quiet'));
    }, IDLE_MS);
    return () => clearTimeout(timer);
  }, [phase, dictation.interim, text, message]);

  const idle = phase === 'listening' && !asked && !text && !dictation.interim && !dictation.installing;
  useEffect(() => {
    if (!idle) return undefined;
    const timer = setTimeout(finish, IDLE_MS);
    return () => clearTimeout(timer);
  }, [idle, message]);

  return { dictation, text, heard, phase, message, picks, asked, pause, submit, preview, beat, clearPicks: () => setPicks([]) };
}
