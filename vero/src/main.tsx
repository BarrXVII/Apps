import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Service worker: l'app funziona anche offline.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        // Alla prima apertura il service worker non ha ancora visto i file
        // dell'app: glieli segnaliamo, così funziona offline da subito.
        const urls = performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .filter((u) => u.startsWith(location.origin) && !u.endsWith('.wasm'));
        reg.active?.postMessage({ cache: [location.href, ...urls] });
      })
      .catch(() => {});
  });
}

// Scarica in anticipo il lettore dei certificati, così funziona anche offline.
if (import.meta.env.PROD && navigator.onLine) {
  setTimeout(async () => {
    try {
      const wasm = (await import('@contentauth/c2pa-web/resources/c2pa.wasm?url')).default;
      await import('@contentauth/c2pa-web');
      await fetch(wasm);
    } catch {
      /* non importa: si riproverà alla prossima apertura */
    }
  }, 4000);
}
