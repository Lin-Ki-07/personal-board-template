import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { cpSync } from 'node:fs';

export default defineConfig({
  base: './',
  publicDir: false,
  build: { outDir: 'dist' },
  plugins: [vue(), {
    name: 'copy-legacy-pages',
    closeBundle() { cpSync('prototype', 'dist/prototype', { recursive: true }); },
  }],
});
