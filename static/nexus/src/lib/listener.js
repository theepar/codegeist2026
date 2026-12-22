import { openMicrophone } from './microphone.js';
import { checkOnDevice, createRecognition, hearsTracks, retryPlan, speechProblem, switchToLocal } from './speech.js';

const RESTART_MS = 400;
const CHECK_MS = 250;
const DEAF_MS = 5000;
const SPEECH_LEVEL = 0.2;
const UNCLEAR = 0.5;
const failureCode = error => {
  if (error.name === 'NotAllowedError' || error.name === 'SecurityError') return 'not-allowed';
  if (error.name === 'NotFoundError' || error.name === 'NotReadableError') return 'audio-capture';
  return 'service-not-allowed';
};

let holder = null;
const watchers = new Set();
const hand = next => {
  const last = holder;
  holder = next;
  last?.lost();
  watchers.forEach(watcher => watcher());
};

export const microphoneUse = {
  get: () => holder !== null,
  subscribe: watcher => {
    watchers.add(watcher);
    return () => watchers.delete(watcher);
  },
};

const textOf = results => results.map(result => result[0].transcript.trim()).filter(Boolean).join(' ');

export function readingOf({ results, resultIndex }) {
  const heard = [...results].slice(resultIndex);
  const final = heard.filter(result => result.isFinal);
  return {
    text: textOf(heard),
    final: textOf(final),
    interim: textOf(heard.filter(result => !result.isFinal)),
    complete: Boolean(heard.at(-1)?.isFinal),
    unclear: final.some(({ 0: best }) => best.confidence > 0 && best.confidence < UNCLEAR),
    alternatives: heard.length === 1 ? [...heard[0]].map(option => option.transcript.trim()).filter(Boolean) : [textOf(heard)],
  };
}

export function listen({ lang, heard, started = () => {}, failed = () => {}, replaced = () => {}, background = false }) {
  let recognition = null;
  let microphone = null;
  let opening = null;
  let timer = null;
  let attempts = 0;
  const availability = checkOnDevice(lang);
  let local;
  let ownTrack = hearsTracks();
  let silentFor = 0;
  let held = false;
  let stopped = false;

  const end = () => {
    clearTimeout(timer);
    const running = recognition;
    recognition = null;
    if (running) {
      running.onend = running.onerror = running.onresult = null;
      try {
        running.abort();
      } catch (error) {
        console.warn('Could not stop speech recognition.', error.name);
      }
    }
  };

  const release = () => {
    microphone?.close();
    microphone = null;
  };

  const restart = wait => {
    end();
    timer = setTimeout(begin, wait);
  };

  const useDefaultMicrophone = () => {
    ownTrack = false;
    release();
  };

  const deafness = setInterval(() => {
    if (!recognition || recognition.isLocal || !microphone) return;
    if (microphone.level() > SPEECH_LEVEL) silentFor += CHECK_MS;
    if (silentFor < DEAF_MS) return;
    useDefaultMicrophone();
    restart(0);
  }, CHECK_MS);

  const stop = () => {
    if (stopped) return;
    stopped = true;
    clearInterval(deafness);
    end();
    release();
    if (holder === session) hand(null);
  };

  const session = {
    stop,
    lost: () => {
      if (stopped) return;
      stop();
      replaced();
    },
    level: () => microphone?.level() ?? null,
    hold: on => {
      held = on;
      if (on) end();
      else begin();
    },
  };

  const recover = (code, onDevice) => {
    if (microphone && code !== 'not-allowed') {
      useDefaultMicrophone();
      restart(RESTART_MS);
      return;
    }
    const plan = retryPlan(code, { attempts, onDevice });
    if (!plan.retry && switchToLocal(code)) {
      local = false;
      attempts = 0;
      ownTrack = true;
      restart(0);
      return;
    }
    if (!plan.retry) {
      stop();
      failed(speechProblem(code));
      return;
    }
    attempts += 1;
    local = plan.onDevice;
    restart(RESTART_MS);
  };

  function prepare() {
    if (microphone && microphone.track.readyState !== 'live') release();
    if (!ownTrack || microphone) return Promise.resolve();
    opening ??= openMicrophone().then(opened => {
      if (stopped) opened.close();
      else microphone = opened;
    }).catch(error => {
      if (stopped) return;
      if (failureCode(error) === 'not-allowed') {
        recover('not-allowed', false);
        return;
      }
      ownTrack = false;
      console.warn('The browser will choose the microphone settings.', error);
    }).finally(() => { opening = null; });
    return opening;
  }

  function startRecognition() {
    const current = createRecognition(lang, { local });
    current.onresult = event => {
      if (recognition !== current) return;
      attempts = 0;
      silentFor = 0;
      heard(readingOf(event));
    };
    current.onerror = event => {
      if (recognition === current && speechProblem(event.error)) recover(event.error, current.processLocally === true);
    };
    current.onend = () => {
      if (recognition === current) restart(background ? RESTART_MS : 0);
    };
    recognition = current;
    if (microphone) current.start(microphone.track);
    else current.start();
    if (recognition === current) started();
  }

  async function begin() {
    if (stopped || held || recognition) return;
    const [status] = await Promise.all([availability, prepare()]);
    if (stopped || held || recognition) return;
    local ??= status === 'available';
    try {
      startRecognition();
    } catch (error) {
      recover(failureCode(error), local);
    }
  }

  if (!background) hand(session);
  begin();
  return session;
}
