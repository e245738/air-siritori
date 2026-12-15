import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // フロントとサーバーで共通の型（../shared）を「@shared/…」で読み込めるようにする
      '@shared': fileURLToPath(new URL('../shared', import.meta.url)),
    },
  },
  server: {
    // frontend/ の外にある ../shared を開発サーバーから読めるようにする
    fs: { allow: ['..'] },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
