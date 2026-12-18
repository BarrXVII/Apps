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
        <radialGradient id="pp-body" cx="0.68" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#f1f3f5" />
          <stop offset="0.35" stopColor="#c9ced4" />
          <stop offset="0.75" stopColor="#8e959e" />
          <stop offset="1" stopColor="#5c636c" />
        </radialGradient>
        <radialGradient id="pp-head" cx="0.66" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f6f7f8" />
          <stop offset="0.45" stopColor="#cdd2d7" />
          <stop offset="1" stopColor="#7f868f" />
        </radialGradient>
        <linearGradient id="pp-crest" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c8cdd3" />
          <stop offset="0.55" stopColor="#8f969f" />
          <stop offset="1" stopColor="#555c65" />
        </linearGradient>
        <linearGradient id="pp-wing" x1="0.2" y1="0" x2="0.5" y2="1">
          <stop offset="0" stopColor="#a3aab2" />
          <stop offset="0.6" stopColor="#6c737c" />
          <stop offset="1" stopColor="#40464e" />
        </linearGradient>
        <linearGradient id="pp-tail" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a818b" />
          <stop offset="1" stopColor="#3b4047" />
        </linearGradient>
        <radialGradient id="pp-cheek" cx="0.4" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#ffc285" />
          <stop offset="0.55" stopColor="#ff8c35" />
          <stop offset="1" stopColor="#e2641a" />
        </radialGradient>
        <radialGradient id="pp-iris" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#5a3c2c" />
          <stop offset="1" stopColor="#0d0807" />
        </radialGradient>
        <linearGradient id="pp-beak" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#ece0d6" />
          <stop offset="0.6" stopColor="#bba99c" />
          <stop offset="1" stopColor="#8a776b" />
        </linearGradient>
        <linearGradient id="pp-white" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9d6cc" />
        </linearGradient>
        <pattern id="pp-scale" width="4.6" height="3.6" patternUnits="userSpaceOnUse">
          <path d="M0 3.6 Q2.3 0.6 4.6 3.6" fill="none" stroke="#5f6670" strokeWidth="0.4" />
        </pattern>
        <filter id="pp-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id="pp-blur-s" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="0.7" />
        </filter>
        <linearGradient id="pp-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="pp-scale-mask">
          <rect x="40" y="58" width="50" height="48" fill="url(#pp-fade)" />
        </mask>
        <clipPath id="pp-body-clip">
          <path d="M67 49 C80 50 87 63 86 77 C85 90 77 100 65 101.5 C56 102 49 96 47.5 87 C46 74 49 59 58 51.5 C61 49.5 64 48.8 67 49 Z" />
        </clipPath>
      </defs>
      <g className="pp-all">
        {/* coda: penne lunghe e affusolate */}
        <path d="M52 88 C40 98 25 108 6 117.5 C11 119 16 118.5 20 117 C33 110 46 102 58 94 Z" fill="url(#pp-tail)" />
        <path d="M55 90 C46 101 35 111 22 119 C27 119.5 31 119 34.5 117.5 C44 110.5 52 103 59 96 Z" fill="#666d77" />
        <path d="M54 89 C41 99 27 109 11 116.8 M57 92 C48 102 38 111 27 118" fill="none" stroke="#30353b" strokeWidth="0.55" opacity="0.6" />
        {/* zampe: due dita avanti, due indietro */}
        <g stroke="#c6a497" strokeWidth="2.5" strokeLinecap="round" fill="none">
          <path d="M60 99 C59 101.5 57 103.5 54.5 104.6" />
          <path d="M61 99 C61 101.5 61.6 103.5 63 105" />
          <path d="M68 99 C67 101.5 65.6 103.5 63.8 104.6" />
          <path d="M69 99 C70 101.5 71.4 103.5 73.4 104.6" />
        </g>
        <g fill="#4b4340">
          <circle cx="54.2" cy="104.8" r="0.85" /><circle cx="63.3" cy="105.3" r="0.85" /><circle cx="63.4" cy="104.8" r="0.85" /><circle cx="73.7" cy="104.8" r="0.85" />
        </g>
        {/* corpo affusolato, con luci e ombre per dare volume */}
        <path d="M67 49 C80 50 87 63 86 77 C85 90 77 100 65 101.5 C56 102 49 96 47.5 87 C46 74 49 59 58 51.5 C61 49.5 64 48.8 67 49 Z" fill="url(#pp-body)" />
        <g clipPath="url(#pp-body-clip)">
          <path d="M47 60 C46 78 50 94 60 103 L44 104 L42 58 Z" fill="#3e444c" opacity="0.45" filter="url(#pp-blur)" />
          <ellipse cx="74" cy="78" rx="9" ry="16" fill="#ffffff" opacity="0.35" filter="url(#pp-blur)" />
          <rect x="40" y="58" width="50" height="48" fill="url(#pp-scale)" opacity="0.28" mask="url(#pp-scale-mask)" />
          <path d="M60 52 C66 56 76 56 84 54 L84 46 L58 46 Z" fill="#4b525b" opacity="0.35" filter="url(#pp-blur)" />
        </g>
        <path d="M84.5 68 C86 78 84 90 77 97" fill="none" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" opacity="0.4" filter="url(#pp-blur-s)" />
        {/* ala ripiegata lungo il fianco fino alla coda */}
        <path d="M58 55 C49 61 46 76 48 89 C46 98 39 106 30 112.5 C41 111 52 105 59 96 C65 84 65 66 58 55 Z" fill="url(#pp-wing)" />
        <path d="M50 92 C46 100 40 106 33 110.5 M53 94 C49 101 44 106 38 109.5 M56 95 C53 101 49 105 44 108" fill="none" stroke="#2b2f34" strokeWidth="0.45" opacity="0.7" />
        <g fill="none" strokeLinecap="round" opacity="0.7">
          <path d="M51 61 q1.8 1.8 3.6 0 q1.8 1.8 3.6 0" stroke="#c9ced4" strokeWidth="0.75" />
          <path d="M50 64.5 q1.9 1.8 3.8 0 q1.9 1.8 3.8 0 q1.6 1.6 3.2 0" stroke="#c9ced4" strokeWidth="0.75" />
          <path d="M51 62 q1.8 1.8 3.6 0 q1.8 1.8 3.6 0 M50 65.4 q1.9 1.8 3.8 0 q1.9 1.8 3.8 0 q1.6 1.6 3.2 0" stroke="#4d535b" strokeWidth="0.4" opacity="0.6" />
        </g>
        {/* la macchia bianca delle calopsiti */}
        <path d="M51.5 68 C49.5 75 50 82 53 88 C54.5 82 54.5 75 53.8 68 Z" fill="url(#pp-white)" stroke="#c9c5ba" strokeWidth="0.4" />
        <path d="M54.3 67.5 C53.5 75 54.2 82 56.8 88.5 C58.2 82 58 74.5 57 67.5 Z" fill="url(#pp-white)" stroke="#c9c5ba" strokeWidth="0.4" />
        <path d="M57.3 67.5 C57 74 57.8 80 60 85.5 C61 79.5 60.8 73.5 59.6 67.5 Z" fill="url(#pp-white)" stroke="#c9c5ba" strokeWidth="0.4" />
        <path d="M58 55 C64 66 64.5 84 59 96" fill="none" stroke="#ffffff" strokeWidth="0.9" opacity="0.3" />
        {/* testa */}
        <g className="pp-head">
          <g className="pp-crest">
            <path d="M66 28 C60 19 52 12 41 9.5 C50 14 57 21 62.5 30 Z" fill="url(#pp-crest)" />
            <path d="M68.5 26.5 C65 16 59 8.5 49 4 C57 10 62.5 18 65.5 28 Z" fill="url(#pp-crest)" />
            <path d="M71 25.5 C70 15 66.5 7 59 1 C64 8 67 16 68 26.5 Z" fill="url(#pp-crest)" />
            <path d="M73.5 25.5 C74.5 16 73 9 68.5 3 C71 10 71.5 17 70.5 26.5 Z" fill="url(#pp-crest)" />
            <path d="M76 27 C78 20 78 14 75.5 9 C76.5 15 75.8 21 73.5 27.5 Z" fill="url(#pp-crest)" />
            <path d="M64.5 28.5 C59 20.5 51.5 14 43 11 M67 27 C63.5 17.5 57.5 10 51 5.5 M69.5 26 C68.5 16.5 65.5 9 60.5 3 M72 26 C72.6 17 71.4 10.5 68.8 5" fill="none" stroke="#4e555e" strokeWidth="0.4" opacity="0.7" />
          </g>
          {/* nuca che scende nel collo */}
          <path d="M60 33 C55 40 56 50 62 55 C68 58 78 56 83 50 L80 38 Z" fill="#b4bac1" />
          <ellipse cx="73" cy="38" rx="14.5" ry="13.5" fill="url(#pp-head)" />
          <path d="M61 33 C58.5 39 59 46 63.5 50.5" fill="none" stroke="#6b727b" strokeWidth="2" opacity="0.25" filter="url(#pp-blur-s)" />
          <path d="M64 27.5 C69 24.5 77 25 82 29.5" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" filter="url(#pp-blur-s)" />
          <g fill="none" stroke="#7b828b" strokeWidth="0.5" strokeLinecap="round" opacity="0.45">
            <path d="M63 36 q2 -1.4 4 -0.7 M62.5 40.5 q2.2 -1.2 4.4 -0.3 M64 45 q2 -1 4 0 M67 49 q2 -0.8 4 0.2" />
          </g>
          <circle cx="78.5" cy="43.5" r="6.2" fill="#ff8a33" opacity="0.18" filter="url(#pp-blur-s)" />
          <circle className="pp-cheek" cx="78.5" cy="43.5" r="5.3" fill="url(#pp-cheek)" />
          <ellipse cx="77" cy="41.8" rx="2" ry="1.3" fill="#ffffff" opacity="0.35" />
          <g className="pp-eye">
            <circle cx="76.5" cy="34.5" r="3.6" fill="#9ca2aa" />
            <circle cx="76.5" cy="34.5" r="2.9" fill="url(#pp-iris)" />
            <circle cx="76.7" cy="34.7" r="1.25" fill="#040302" />
            <circle cx="77.5" cy="33.5" r="0.85" fill="#fff" />
            <circle cx="75.5" cy="35.8" r="0.4" fill="#fff" opacity="0.8" />
          </g>
          <path className="pp-beak-low" d="M84 41.5 C86.5 42 88.2 43.8 87.6 46.6 C85.2 46.8 83.6 45 83.4 42.6 Z" fill="#83716a" />
          <path d="M84.5 33.5 C90.5 33.5 94 38.5 92 43.6 C91.2 45.4 89.8 46.6 88.3 47 C88.4 43.6 86.6 41 83.6 40.7 C82.8 38 83 35.4 84.5 33.5 Z" fill="url(#pp-beak)" />
          <path d="M89.6 44.4 C90.8 45.2 89.8 46.8 88.3 47 C88.4 46 88.8 45 89.6 44.4 Z" fill="#6e5d54" />
          <path d="M86 35 C88.6 35 90.8 36.8 91.4 39.6" fill="none" stroke="#fff" strokeWidth="0.75" strokeLinecap="round" opacity="0.6" />
          <path d="M83.3 34.2 C84.6 32.5 86.6 32.3 88 33.5 C86.4 33.4 84.8 33.7 83.3 34.2 Z" fill="#b2a399" />
          <circle cx="85.5" cy="34.3" r="0.5" fill="#6a5c55" />
          <g transform="translate(73 37.5) scale(0.76) translate(-70 -48)">
            {W('eyes')}
            {W('head')}
          </g>
        </g>
        <g transform="translate(71 54) scale(0.74) translate(-67 -63)">{W('neck')}</g>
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
