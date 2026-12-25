import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/** `npm run pagina`: script, stile e caratteri dentro un solo index.html, da provare senza server. */
const unaPagina: Plugin = {
  name: 'una-pagina',
  enforce: 'post',
  generateBundle(_, b) {
    const html = b['index.html'] as { source: string };
    html.source = html.source.replace(/<link rel="(icon|apple-touch-icon|manifest)"[^>]*>\s*/g, ''); // qui non ci sono altri file
    for (const [k, f] of Object.entries(b)) {
      if (f.type === 'chunk') {
        const js = f.code.replace(/<\/script/g, '<\\/script');
        html.source = html.source.replace(/<script type="module"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${js}</script></body>`);
      } else if (k.endsWith('.css')) html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${f.source}</style>`);
      else continue;
      delete b[k];
    }
  },
};

export default defineConfig(({ mode }) => ({
  base: './',
  build: mode === 'pagina' ? { outDir: 'dist-pagina', assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000, modulePreload: false as const } : { chunkSizeWarningLimit: 4000 },
  plugins: mode === 'pagina' ? [unaPagina] : [],
  test: { testTimeout: 60000 },
}));
