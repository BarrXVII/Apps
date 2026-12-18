// Pippo, la calopsite di Spunta: sta appollaiato sulla barra in basso e ogni tanto parla.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getState, useStore } from '../lib/store';
import { loadFeed } from '../lib/feed';
import { compose, HELLO, type PippoKind, type PippoMsg } from '../lib/pippo';
import { play } from '../lib/feel';
import type { Nav } from '../App';

const LAST = 'spunta-pippo-last';
const SEEN = 'spunta-pippo-seen';
const HELLO_KEY = 'spunta-pippo-hello';

const ls = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* */
    }
  },
};

export function PippoBird({ mood = 'curious', talking = false, size = 64 }: { mood?: PippoMsg['mood']; talking?: boolean; size?: number }) {
  return (
    <svg className={`pippo-bird ${talking ? 'talk' : ''} m-${mood}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="pp-body" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#c3c8cf" />
          <stop offset="1" stopColor="#868d97" />
        </linearGradient>
        <linearGradient id="pp-head" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#d9dde2" />
          <stop offset="1" stopColor="#a9afb8" />
        </linearGradient>
        <linearGradient id="pp-crest" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#b3b9c1" />
          <stop offset="1" stopColor="#7f8792" />
        </linearGradient>
      </defs>
      {/* trespolo nei colori del tema */}
      <rect className="pp-perch" x="14" y="103" width="96" height="9" rx="4.5" />
      <rect x="20" y="104.5" width="60" height="2.5" rx="1.25" fill="#fff" opacity="0.35" />
      <g className="pp-all">
        {/* coda */}
        <path d="M46 84 C34 96 22 106 8 116 C24 112 40 102 54 92 Z" fill="#6e7580" />
        <path d="M50 86 C42 98 32 108 22 117 C34 112 46 104 56 94 Z" fill="#8c939d" />
        {/* zampe */}
        <path d="M58 98 l-3 6 M58 98 l1 6 M68 98 l-2 6 M68 98 l2 6" stroke="#b59a8c" strokeWidth="2.6" strokeLinecap="round" />
        {/* corpo */}
        <ellipse cx="62" cy="78" rx="22" ry="25" transform="rotate(-10 62 78)" fill="url(#pp-body)" />
        <ellipse cx="68" cy="84" rx="12" ry="15" transform="rotate(-10 68 84)" fill="#d3d6db" opacity="0.8" />
        {/* ala con la macchia bianca delle calopsiti */}
        <path d="M44 66 C38 82 44 96 58 102 C62 90 62 76 56 64 C52 60 47 61 44 66 Z" fill="#767d88" />
        <path d="M47 70 C44 80 47 88 53 94 C56 86 56 78 53 70 Z" fill="#f6f5f0" />
        {/* testa */}
        <g className="pp-head">
          <g className="pp-crest">
            <path d="M62 34 C56 22 48 12 36 8 C46 16 52 26 57 37 Z" fill="url(#pp-crest)" />
            <path d="M66 31 C63 19 58 10 48 3 C55 13 59 23 61 34 Z" fill="url(#pp-crest)" />
            <path d="M70 30 C70 20 67 12 60 5 C64 14 66 22 65 32 Z" fill="url(#pp-crest)" />
          </g>
          <circle cx="70" cy="48" r="19" fill="url(#pp-head)" />
          <path d="M52 50 C50 36 56 30 62 30 C56 38 56 48 60 60 C56 58 53 55 52 50 Z" fill="#959ca6" opacity="0.55" />
          <circle className="pp-cheek" cx="77" cy="55" r="7" fill="#ff8a3d" />
          <circle cx="75.5" cy="53.5" r="2.2" fill="#ffb27a" opacity="0.7" />
          <g className="pp-eye">
            <circle cx="74" cy="44" r="3.7" fill="#1f2430" />
            <circle cx="75.3" cy="42.7" r="1.3" fill="#fff" />
          </g>
          <path className="pp-beak-low" d="M84 53 C87 54 88 56 87 58 C84 58 82 56 82 54 Z" fill="#9c8a80" />
          <path d="M84 45 C92 46 93 53 88 57 C87 53 85 52 82 52 C82 49 83 47 84 45 Z" fill="#cdbcb0" />
        </g>
      </g>
    </svg>
  );
}

/** Distanza tra il fondo dello schermo e il bordo alto della barra delle sezioni. */
function useTabbarTop() {
  const [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => {
    const bar = document.querySelector('.tabbar');
    if (!bar) return;
    const measure = () => setTop(Math.round(window.innerHeight - bar.getBoundingClientRect().top));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(bar, { box: 'border-box' });
    document.fonts?.ready.then(measure).catch(() => {});
    // La barra può spostarsi senza cambiare misura (aree sicure, rotazione): un controllo leggero ogni tanto.
    const i = setInterval(measure, 2000);
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      clearInterval(i);
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);
  return top;
}

export default function Pippo({ nav }: { nav: Nav }) {
  const barTop = useTabbarTop();
  const s = useStore();
  const cfg = s.core.settings.pippo;
  const [msg, setMsg] = useState<PippoMsg | null>(null);
  const [talking, setTalking] = useState(false);
  const lastKind = useRef<PippoKind | undefined>(undefined);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((m: PippoMsg) => {
    setMsg(m);
    setTalking(true);
    lastKind.current = m.kind;
    ls.set(LAST, String(Date.now()));
    const seen: string[] = JSON.parse(ls.get(SEEN) ?? '[]');
    ls.set(SEEN, JSON.stringify([...seen.filter((x) => x !== m.id), m.id].slice(-150)));
    play('chirp');
    setTimeout(() => setTalking(false), 1800);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setMsg(null), 40_000);
  }, []);

  const speak = useCallback(async (only?: 'curiosity') => {
    const st = getState();
    const feed = st.core.settings.pippo.web ? await loadFeed().catch(() => []) : [];
    const seen = new Set<string>(JSON.parse(ls.get(SEEN) ?? '[]'));
    show(compose(st, feed, seen, lastKind.current, only));
  }, [show]);

  // Parla da solo ogni 30 minuti o un'ora, mentre l'app è aperta.
  useEffect(() => {
    if (!cfg.on) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (!ls.get(HELLO_KEY)) {
      // La prima volta si presenta.
      timers.push(setTimeout(() => {
        ls.set(HELLO_KEY, '1');
        show(HELLO);
      }, 2500));
    }
    const check = () => {
      if (document.visibilityState !== 'visible' || !ls.get(HELLO_KEY)) return;
      const last = Number(ls.get(LAST) ?? 0);
      if (Date.now() - last >= cfg.everyMin * 60_000) speak();
    };
    timers.push(setTimeout(check, 4000));
    const i = setInterval(check, 30_000);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(i);
    };
  }, [cfg.on, cfg.everyMin, speak, show]);

  useEffect(() => () => void (hideTimer.current && clearTimeout(hideTimer.current)), []);

  if (!cfg.on) return null;
  const close = () => setMsg(null);
  const curiosity = msg && ['fact', 'trend', 'news', 'onthisday', 'hello'].includes(msg.kind);

  return (
    <>
      {msg && (
        <div className={`pippo-bubble k-${msg.kind}`} role="status" aria-live="polite" style={barTop !== null ? { bottom: barTop + 72 } : undefined}>
          <div className="row between">
            <span className="tiny pippo-label">{msg.label}</span>
            <button className="pippo-x" aria-label="Chiudi il fumetto di Pippo" onClick={close}>×</button>
          </div>
          <p>{msg.text}</p>
          <div className="row wrap" style={{ gap: 6 }}>
            {msg.action && (
              <button className="btn primary sm" onClick={() => {
                const a = msg.action!;
                close();
                if (a.tab) nav.tab(a.tab);
                if (a.game) nav.game(a.game, a.arg);
              }}>{msg.action.label}</button>
            )}
            {msg.link && <a className="btn sm" href={msg.link} target="_blank" rel="noopener noreferrer">Leggi su Wikipedia</a>}
            <button className="btn sm" onClick={() => speak(curiosity ? 'curiosity' : undefined)}>{curiosity ? "Un'altra 🔄" : 'Dimmi altro'}</button>
          </div>
        </div>
      )}
      <button className={`pippo ${talking ? 'talking' : ''}`} style={barTop !== null ? { bottom: barTop - 4 } : undefined} aria-label={msg ? 'Pippo: chiudi il fumetto' : 'Pippo: dimmi qualcosa'} onClick={() => (msg ? close() : speak())}>
        <PippoBird mood={msg?.mood} talking={talking} />
      </button>
    </>
  );
}
