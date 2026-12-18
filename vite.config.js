import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        site: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin.html', import.meta.url)),
      },
    },
  },
  plugins: [vue(), {
    name: 'copy-legacy-pages',
    closeBundle() { cpSync('prototype', 'dist/prototype', { recursive: true }); },
  }],
});
