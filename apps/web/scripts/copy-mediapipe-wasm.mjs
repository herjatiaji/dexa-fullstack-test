import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const candidates = [
  path.resolve(__dirname, '../node_modules/@mediapipe/tasks-vision/wasm'),
  path.resolve(__dirname, '../../../node_modules/@mediapipe/tasks-vision/wasm'),
];

const wasmSrc = candidates.find((dir) => fs.existsSync(dir));
if (!wasmSrc) {
  throw new Error('MediaPipe WASM directory not found in node_modules');
}

const wasmDest = path.resolve(__dirname, '../public/mediapipe/wasm');
fs.mkdirSync(wasmDest, { recursive: true });

for (const file of fs.readdirSync(wasmSrc)) {
  fs.copyFileSync(path.join(wasmSrc, file), path.join(wasmDest, file));
}
