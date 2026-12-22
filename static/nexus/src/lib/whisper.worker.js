import { env, pipeline } from '@huggingface/transformers';
import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

let engine;

function load(root) {
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = new URL('models/', root).pathname;
  env.useWasmCache = false;
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = { mjs: new URL(mjs, import.meta.url).href, wasm: new URL(wasm, import.meta.url).href };
  return pipeline('automatic-speech-recognition', 'whisper-tiny', { dtype: 'q8', device: 'wasm' });
}

self.onmessage = async ({ data: { id, root, samples, language } }) => {
  try {
    engine ??= load(root);
    const recognize = await engine;
    const { text } = samples ? await recognize(samples, { language, task: 'transcribe' }) : { text: '' };
    self.postMessage({ id, text });
  } catch (error) {
    engine = undefined;
    self.postMessage({ id, error: String(error?.message ?? error) });
  }
};
