import { defineConfig } from 'vitest/config';
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 4000 }, test: { testTimeout: 60000 } });
