const RATE = 16000;
const QUIETEST_SPEECH = 0.012;
const OVER_NOISE = 3;
const SILENCE_MS = 900;
const SHORTEST_MS = 250;
const LONGEST_MS = 15000;
const LEAD_CHUNKS = 3;
const BUFFER = 4096;
const NOT_SPEECH = /[[(*♪].*?[\])*♪]/g;

let worker;
let sequence = 0;
const waiting = new Map();

function failAll(message) {
  waiting.forEach(({ reject }) => reject(new Error(message)));
  waiting.clear();
  worker?.terminate();
  worker = undefined;
}

function engine() {
  if (worker) return worker;
  worker = new Worker(new URL('./whisper.worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data: { id, text, error } }) => {
    const request = waiting.get(id);
    waiting.delete(id);
    if (error) request?.reject(new Error(error));
    else request?.resolve(text);
  };
  worker.onerror = event => failAll(event.message || 'The speech worker stopped.');
  return worker;
}

function transcribe(samples, language) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    waiting.set(id, { resolve, reject });
    engine().postMessage({ id, samples, language, root: new URL('./speech/', document.baseURI).href });
  });
}

export const canRunLocally = (scope = globalThis) => ['WebAssembly', 'Worker', 'AudioContext'].every(name => Boolean(scope[name]));

export const whisperLanguage = lang => lang.split('-')[0].replace('cmn', 'zh');

export function resample(chunks, from) {
  const source = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  chunks.reduce((offset, chunk) => {
    source.set(chunk, offset);
    return offset + chunk.length;
  }, 0);
  const ratio = from / RATE;
  return Float32Array.from({ length: Math.floor(source.length / ratio) }, (_, index) => {
    const position = index * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, source.length - 1);
    return source[left] + (source[right] - source[left]) * (position - left);
  });
}

const loudness = samples => Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);

export class LocalRecognition {
  lang = 'en-US';
  onresult = null;
  onerror = null;
  onend = null;
  #closed = false;
  #context = null;
  #ownStream = null;
  #noise = QUIETEST_SPEECH / OVER_NOISE;
  #chunks = [];
  #speechMs = 0;
  #quietMs = 0;
  #queue = Promise.resolve();

  get isLocal() {
    return true;
  }

  start(track) {
    this.#closed = false;
    this.#open(track).catch(error => this.#fail(error));
  }

  stop() {
    this.abort();
  }

  abort() {
    this.#closed = true;
    this.#ownStream?.getTracks().forEach(item => item.stop());
    this.#context?.close().catch(error => console.warn('Could not close the recorder.', error.name));
    this.#context = null;
    this.#ownStream = null;
  }

  async #open(track) {
    this.#ownStream = track ? null : await navigator.mediaDevices.getUserMedia({ audio: true });
    if (this.#closed) return this.abort();
    const context = new AudioContext();
    this.#context = context;
    const recorder = context.createScriptProcessor(BUFFER, 1, 1);
    context.createMediaStreamSource(track ? new MediaStream([track]) : this.#ownStream).connect(recorder);
    recorder.connect(context.destination);
    recorder.onaudioprocess = event => this.#collect(event.inputBuffer.getChannelData(0).slice(), context.sampleRate);
    await context.resume();
    await transcribe(null, whisperLanguage(this.lang));
    return undefined;
  }

  #collect(chunk, rate) {
    if (this.#closed) return;
    const length = chunk.length / rate * 1000;
    const volume = loudness(chunk);
    const speaking = volume > Math.max(QUIETEST_SPEECH, this.#noise * OVER_NOISE);
    this.#chunks.push(chunk);
    if (speaking) {
      this.#speechMs += length;
      this.#quietMs = 0;
    } else if (this.#speechMs) {
      this.#quietMs += length;
    } else {
      this.#noise = this.#noise * 0.9 + volume * 0.1;
      this.#chunks = this.#chunks.slice(-LEAD_CHUNKS);
      return;
    }
    if (this.#quietMs >= SILENCE_MS || this.#chunks.length * length >= LONGEST_MS) this.#flush(rate);
  }

  #flush(rate) {
    const chunks = this.#chunks;
    const spoken = this.#speechMs;
    this.#chunks = [];
    this.#speechMs = 0;
    this.#quietMs = 0;
    if (spoken < SHORTEST_MS) return;
    const samples = resample(chunks, rate);
    this.#queue = this.#queue
      .then(() => transcribe(samples, whisperLanguage(this.lang)))
      .then(text => this.#emit(text))
      .catch(error => this.#fail(error));
  }

  #emit(text) {
    const transcript = text.replace(NOT_SPEECH, '').trim();
    if (this.#closed || !transcript) return;
    const result = Object.assign([{ transcript, confidence: 0.9 }], { isFinal: true });
    this.onresult?.({ resultIndex: 0, results: [result] });
  }

  #fail(error) {
    if (this.#closed) return;
    console.warn('Local speech recognition failed.', error.message);
    this.onerror?.({ error: error.name === 'NotAllowedError' ? 'not-allowed' : 'local-failed' });
  }
}
