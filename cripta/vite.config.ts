import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
  // le prove che provano centinaia di piante durano di più sulle macchine lente di GitHub
  test: { testTimeout: 60000 },
});
