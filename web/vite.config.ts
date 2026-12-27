import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Ship the loader scripts and WASM from the same locked package as the JS API.
cpSync(new URL('./node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url),
  new URL('./public/wasm/', import.meta.url), { recursive: true });

export default defineConfig({
  plugins: [react()],
  base: '/hand-gesture-media-controller/',
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
