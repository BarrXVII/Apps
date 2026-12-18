// Pippo, la calopsite di Spunta: sta appollaiato sulla barra in basso e ogni tanto parla.
import { isAsleep, NEEDS, petMood, petNeed, petNow } from '../lib/pet';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getState, useStore } from '../lib/store';
import { loadFeed } from '../lib/feed';
import { compose, HELLO, type PippoKind, type PippoMsg } from '../lib/pippo';
import { play } from '../lib/feel';
import type { Nav } from '../App';
import type { WearSlot } from '../lib/types';
import { WEAR_SVG } from './PippoWear';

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

export function PippoBird({ mood = 'curious', talking = false, size = 64, wear }: { mood?: PippoMsg['mood']; talking?: boolean; size?: number; wear?: Partial<Record<WearSlot, string>> }) {
  const W = (slot: WearSlot) => {
    const id = wear?.[slot];
    const f = id ? WEAR_SVG[id] : undefined;
    return f ? f() : null;
  };
  return (
    <svg className={`pippo-bird ${talking ? 'talk' : ''} m-${mood}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="pp-body" cx="0.62" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#d7dbe0" />
          <stop offset="0.55" stopColor="#a8aeb7" />
          <stop offset="1" stopColor="#6f7680" />
        </radialGradient>
        <radialGradient id="pp-breast" cx="0.5" cy="0.45" r="0.6">
          <stop offset="0" stopColor="#eceef0" stopOpacity="0.95" />
          <stop offset="1" stopColor="#eceef0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pp-head" cx="0.62" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#eef0f2" />
          <stop offset="0.5" stopColor="#c4c9cf" />
          <stop offset="1" stopColor="#8c939c" />
        </radialGradient>
        <linearGradient id="pp-crest" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c9ced4" />
          <stop offset="0.6" stopColor="#959ca5" />
          <stop offset="1" stopColor="#5f6670" />
        </linearGradient>
        <linearGradient id="pp-wing" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#9aa1aa" />
          <stop offset="1" stopColor="#5b616a" />
        </linearGradient>
        <linearGradient id="pp-tail" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7d848e" />
          <stop offset="1" stopColor="#474c54" />
        </linearGradient>
        <radialGradient id="pp-cheek" cx="0.45" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#ffb06a" />
          <stop offset="0.65" stopColor="#ff8a33" />
          <stop offset="1" stopColor="#ea6a1c" />
        </radialGradient>
        <radialGradient id="pp-iris" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#4a3328" />
          <stop offset="1" stopColor="#0f0a08" />
        </radialGradient>
        <linearGradient id="pp-beak" x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#e4d6cb" />
          <stop offset="1" stopColor="#9c897d" />
        </linearGradient>
        <pattern id="pp-scale" width="5" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 4 Q2.5 0.6 5 4" fill="none" stroke="#6c737d" strokeWidth="0.45" />
        </pattern>
      </defs>
      <g className="pp-all">
        {/* coda: penne lunghe e affusolate */}
        <path d="M49 87 C37 97 23 107 5 117 C10 118.5 15 118 19 116.5 C31 110 44 101 56 93 Z" fill="url(#pp-tail)" />
        <path d="M52 89 C44 100 34 110 21 118.5 C26 119 30 118.5 33.5 117 C43 110 51 102 57.5 95 Z" fill="#6a717b" />
        <path d="M51 88 C39 99 26 108 10 116.5 M54 91 C46 101 37 110 26 117.5" fill="none" stroke="#3f444b" strokeWidth="0.6" opacity="0.55" />
        {/* zampe: due dita avanti, due indietro, con le unghiette */}
        <g stroke="#c4a296" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M57 97 C56 100 54 103 51.5 104.5" />
          <path d="M58 97 C58 100 58.5 103 60 105" />
          <path d="M67 97 C66 100 64.5 103 62.5 104.5" />
          <path d="M68 97 C69 100 70.5 103 72.5 104.5" />
        </g>
        <g fill="#4b4340">
          <circle cx="51.2" cy="104.8" r="0.9" /><circle cx="60.3" cy="105.4" r="0.9" /><circle cx="62.2" cy="104.8" r="0.9" /><circle cx="72.8" cy="104.8" r="0.9" />
        </g>
        <path d="M56.5 99.5 h2 M57 101.5 h1.8 M66.5 99.5 h2 M67 101.5 h1.8" stroke="#a6877c" strokeWidth="0.5" />
        {/* corpo con le piume del petto */}
        <ellipse cx="62" cy="78" rx="22" ry="25" transform="rotate(-10 62 78)" fill="url(#pp-body)" />
        <ellipse cx="69" cy="83" rx="13.5" ry="17" transform="rotate(-10 69 83)" fill="url(#pp-breast)" />
        <ellipse cx="66" cy="82" rx="17" ry="20" transform="rotate(-10 66 82)" fill="url(#pp-scale)" opacity="0.22" />
        <path d="M80 70 C84 78 83 90 76 98" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.35" />
        {/* ala: remiganti scure, copritrici a scaglie e la macchia bianca delle calopsiti */}
        <g>
          <path d="M51 93 C46 103 39 110 28 115.5 C33 115.5 38 114 42 112 C48 107 53 101 57 96 Z" fill="#3f444b" />
          <path d="M53 95 C49 104 44 110 36 114 C40 113.5 44 112 47.5 110 C52 105 55.5 100 58 97 Z" fill="#50565e" />
          <path d="M55 97 C52 104 49 109 44 112 C47.5 111 51 109 54 107 C56.5 104 58 101 59 98.5 Z" fill="#5f656e" />
          <path d="M51 95 C45 104 38 110 30 114.5 M53.5 97 C48.5 105 43 110 38 113 M56 98.5 C53 104.5 50 108.5 46 111" fill="none" stroke="#2c3035" strokeWidth="0.45" opacity="0.7" />
        </g>
        <path d="M44 64 C36 80 42 96 58 104 C63 92 63 76 57 63 C52 58 47 59 44 64 Z" fill="url(#pp-wing)" />
        <g fill="none" strokeLinecap="round">
          <path d="M45.5 66 q2 2 4 0 q2 2 4 0 q2 2 4 0" stroke="#c3c9cf" strokeWidth="0.8" />
          <path d="M45.5 66.8 q2 2 4 0 q2 2 4 0 q2 2 4 0" stroke="#5c626b" strokeWidth="0.45" opacity="0.6" />
          <path d="M44.5 70 q2.1 2 4.2 0 q2.1 2 4.2 0 q2.1 2 4.2 0" stroke="#c3c9cf" strokeWidth="0.8" />
          <path d="M44.5 70.8 q2.1 2 4.2 0 q2.1 2 4.2 0 q2.1 2 4.2 0" stroke="#5c626b" strokeWidth="0.45" opacity="0.6" />
        </g>
        <path d="M46 74 C43.5 81 45 88 50 94 C51.5 87 51 80 49 74 Z" fill="#f6f5ef" stroke="#cfcbc0" strokeWidth="0.5" />
        <path d="M49 73.5 C47.5 81 48.5 89 53 96 C55 88 54.5 80 52.5 73.5 Z" fill="#fbfaf6" stroke="#cfcbc0" strokeWidth="0.5" />
        <path d="M52 73 C51.5 80 52.5 88 56 95 C57.5 87 57 80 55.5 73 Z" fill="#f1efe8" stroke="#cfcbc0" strokeWidth="0.5" />
        <path d="M47.8 76 C47 82 48 87 50 91 M51 76 C50.5 83 51.5 89 53.2 93 M54 76 C54 82 55 88 56 92" fill="none" stroke="#d9d5cb" strokeWidth="0.4" />
        <path d="M57 63 C61 73 62 87 58.5 102" fill="none" stroke="#454a52" strokeWidth="0.8" opacity="0.5" />
        <ellipse cx="68" cy="63" rx="14" ry="8" fill="#b9bfc6" />
        <ellipse cx="70" cy="62" rx="9" ry="5" fill="#d3d7dc" opacity="0.8" />
        {/* testa */}
        <g className="pp-head">
          <g className="pp-crest">
            <path d="M60 35 C54 24 46 14 33 9 C44 15 51 25 56 37 Z" fill="url(#pp-crest)" />
            <path d="M63 33 C59 21 53 11 42 4 C51 13 56 23 59 35 Z" fill="url(#pp-crest)" />
            <path d="M66 31 C64 19 60 10 51 2 C57 12 61 22 62 33 Z" fill="url(#pp-crest)" />
            <path d="M69 31 C69 21 67 12 61 5 C65 14 66 23 65 33 Z" fill="url(#pp-crest)" />
            <path d="M72 32 C73 25 72 19 68 13 C70 20 70 26 68.5 33 Z" fill="url(#pp-crest)" />
            <path d="M58 35 C51 25 44 16 35 10.5 M61.5 33.5 C57 22 51 12.5 44 6 M64.5 32 C62.5 21 59 12 53 4.5 M67.5 32 C67.5 22 65.5 14 62 7.5" fill="none" stroke="#5a616b" strokeWidth="0.45" opacity="0.7" />
          </g>
          <circle cx="70" cy="48" r="19" fill="url(#pp-head)" />
          <g fill="none" stroke="#7d848e" strokeWidth="0.55" strokeLinecap="round" opacity="0.45">
            <path d="M58 42 q2.5 -1.6 5 -0.8 M57 47 q2.6 -1.4 5.2 -0.4 M58 52 q2.4 -1.2 5 0 M61 57 q2.2 -1 4.6 0.2" />
            <path d="M64 37 q2.4 -1.8 5 -1.2 M70 35 q2.6 -1.4 5.2 -0.6 M76 37 q2.2 -1 4.4 0" />
            <path d="M66 62 q2.4 -0.8 4.8 0.2 M72 63.5 q2.2 -0.6 4.4 0.4" />
          </g>
          <path d="M52 50 C50 36 56 30 62 30 C56 38 56 48 60 60 C56 58 53 55 52 50 Z" fill="#8a919b" opacity="0.5" />
          <path d="M60 33 C66 29.5 75 30 81 35" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.45" />
          <circle cx="77" cy="55" r="7.8" fill="#ff8a33" opacity="0.15" />
          <circle className="pp-cheek" cx="77" cy="55" r="7" fill="url(#pp-cheek)" />
          <path d="M72.5 53 Q75 50.5 78 51.5 M73 56 Q76 53.5 80 54.8" fill="none" stroke="#ffd2a8" strokeWidth="0.55" opacity="0.6" />
          <g className="pp-eye">
            <circle cx="74" cy="44" r="4.4" fill="#9aa0a8" />
            <circle cx="74" cy="44" r="3.5" fill="url(#pp-iris)" />
            <circle cx="74.2" cy="44.2" r="1.5" fill="#050302" />
            <circle cx="75.2" cy="42.8" r="1" fill="#fff" />
            <circle cx="72.7" cy="45.6" r="0.5" fill="#fff" opacity="0.8" />
          </g>
          <path className="pp-beak-low" d="M82.5 53.5 C85.5 54 87.5 56 86.8 59.2 C84 59.4 82 57.4 81.8 54.6 Z" fill="#857368" />
          <path d="M83 44 C90 44 94 50 91.5 55.5 C90.5 57.5 89 58.8 87.5 59.2 C87.5 55.5 85.5 52.5 82 52.2 C81 49 81.3 46 83 44 Z" fill="url(#pp-beak)" />
          <path d="M88.5 56.5 C89.8 57.3 88.8 59 87.5 59.2 C87.6 58.2 87.9 57.2 88.5 56.5 Z" fill="#7a685e" />
          <path d="M84.5 45.6 C87.5 45.4 90 47.4 90.8 50.6" fill="none" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" opacity="0.5" />
          <path d="M81.8 44.6 C83.3 42.6 85.6 42.4 87.2 43.8 C85.4 43.7 83.6 44.1 81.8 44.6 Z" fill="#b5a69c" />
          <circle cx="84.3" cy="44.6" r="0.6" fill="#6f6159" />
          {W('eyes')}
          {W('head')}
        </g>
        {W('neck')}
      </g>
    </svg>
  );
}

export default function Pippo({ nav }: { nav: Nav }) {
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
  // Ridisegna ogni minuto: i bisogni di Pippo calano col tempo.
  const [, tick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(i);
  }, []);

  if (!cfg.on) return null;
  const pv = s.core.pet ? petNow(s.core.pet) : null;
  const need = pv && !isAsleep() ? petNeed(pv) : null;
  const petSad = pv ? petMood(pv) === 'sad' : false;
  const close = () => setMsg(null);
  const curiosity = msg && ['fact', 'trend', 'news', 'onthisday', 'hello'].includes(msg.kind);

  return (
    <>
      {msg && (
        <div className={`pippo-bubble k-${msg.kind}`} role="status" aria-live="polite">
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
                if (a.tab) nav.tab(a.tab, a.view);
                if (a.game) nav.game(a.game, a.arg);
              }}>{msg.action.label}</button>
            )}
            {msg.link && <a className="btn sm" href={msg.link} target="_blank" rel="noopener noreferrer">Leggi su Wikipedia</a>}
            <button className="btn sm" onClick={() => speak(curiosity ? 'curiosity' : undefined)}>{curiosity ? "Un'altra 🔄" : 'Dimmi altro'}</button>
          </div>
        </div>
      )}
      <button className={`pippo ${talking ? 'talking' : ''}`} aria-label={msg ? 'Pippo: chiudi il fumetto' : 'Pippo: dimmi qualcosa'} onClick={() => (msg ? close() : speak())}>
        <PippoBird mood={msg?.mood ?? (petSad ? 'worried' : undefined)} talking={talking} wear={s.core.wear.on} />
        {need && !msg && <span className="pippo-need" aria-hidden>{NEEDS.find((x) => x.id === need)!.emoji}</span>}
      </button>
    </>
  );
}
