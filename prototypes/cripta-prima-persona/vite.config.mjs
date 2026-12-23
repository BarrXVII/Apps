import { fileURLToPath } from 'node:url';
const lib = (p) => fileURLToPath(new URL('../../cripta/node_modules/' + p, import.meta.url));
// tutto in una pagina sola: script e stile finiscono dentro index.html
const unaPagina = {
  name: 'una-pagina',
  enforce: 'post',
  generateBundle(_, b) {
    const html = b['index.html'];
    for (const [k, f] of Object.entries(b)) {
      if (k.endsWith('.js')) {
        const js = f.code.replace(/<\/script/g, '<\\/script');
        html.source = html.source.replace(/<script type="module"[^>]*><\/script>/, '').replace('</body>', () => `<script type="module">${js}</script></body>`);
      } else if (k.endsWith('.css')) html.source = html.source.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${f.source}</style>`);
      else continue;
      delete b[k];
    }
  },
};
export default {
  base: './',
  resolve: { alias: [{ find: /^three$/, replacement: lib('three/build/three.module.js') }, { find: /^three\/examples/, replacement: lib('three/examples') }, { find: /^@fontsource/, replacement: lib('@fontsource') }, { find: /^peerjs$/, replacement: lib('peerjs') }, { find: /^vitest$/, replacement: lib('vitest/dist/index.js') }] },
  server: { fs: { allow: ['../..'] } },
  build: { assetsInlineLimit: 1e8, chunkSizeWarningLimit: 4000, modulePreload: false },
  plugins: [unaPagina],
};
