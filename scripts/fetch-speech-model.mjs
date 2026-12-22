import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REVISION = 'ff4177021cc41f7db950912b73ea4fdf7d01d8e7';
const SOURCE = `https://huggingface.co/onnx-community/whisper-tiny/resolve/${REVISION}/`;
const FILES = [
  'config.json',
  'generation_config.json',
  'preprocessor_config.json',
  'tokenizer.json',
  'tokenizer_config.json',
  'onnx/encoder_model_quantized.onnx',
  'onnx/decoder_model_merged_quantized.onnx',
];

const speech = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../static/nexus/public/speech');

for (const file of FILES) {
  const response = await fetch(SOURCE + file);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const target = path.join(speech, 'models/whisper-tiny', file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  console.log(createHash('sha256').update(data).digest('hex').slice(0, 16), data.length, file);
}
