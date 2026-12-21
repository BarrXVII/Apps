import { defineConfig } from 'vite';

const page = (f: string) => decodeURIComponent(new URL(f, import.meta.url).pathname);

export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: page('./index.html'), prova3d: page('./prova3d.html'), stile3d: page('./stile3d.html') } },
  },
});
