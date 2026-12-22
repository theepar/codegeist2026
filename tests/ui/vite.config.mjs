import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../static/nexus');
const require = createRequire(path.join(app, 'package.json'));
const { default: react } = await import(pathToFileURL(require.resolve('@vitejs/plugin-react')));

export default {
  root: app,
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@forge/bridge': path.join(here, 'bridge.js'),
      '@forge/kvs': path.join(here, 'forge-kvs.js'),
      '@forge/api': path.join(here, 'forge-api.js'),
      '@forge/llm': path.join(here, 'forge-llm.js'),
      '@tokens': path.join(app, 'node_modules/@atlaskit/tokens/dist/esm/artifacts/themes'),
      'onnxruntime-web/webgpu': 'onnxruntime-web/wasm',
    },
  },
  worker: { format: 'es' },
  build: { emptyOutDir: true },
};
