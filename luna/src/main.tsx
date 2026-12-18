import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';

import { claudeHost } from './lib/platform';
import type { UiState } from './App';

const start = (initial: UiState = {}) =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App initial={initial} />
    </StrictMode>
  );

const hot = claudeHost()?.hot;
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});

// Service worker solo nella versione installabile (dentro claude.ai non è permesso).
if (!claudeHost() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
