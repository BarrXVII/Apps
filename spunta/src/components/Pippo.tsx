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

// Sagome di Pippo (spazio 120×120), di profilo come nella foto: testa tonda, petto pieno, schiena inclinata, coda lunga.
// Il corpo finisce al collo, sotto la testa: così la testa può girarsi senza lasciare un'ombra dietro.
const BODY = 'M86.6 46 C86.4 48.4 86 50 85.4 51.6 C89.6 56.5 91.6 64.5 90 73 C88.4 82.5 81.5 91 73 95.5 C67 98.6 59 99 52.5 96.6 C48.6 95 45.4 92.6 43.4 90.4 L42.4 88.6 C48.4 78.6 54.6 67 60 57.5 C62.4 52.8 64.2 49.4 65.4 46 C70 40.5 81 40.5 86.6 46 Z';
const HEAD = 'M77 24.5 C84.2 24.5 89.6 30 89.6 37.2 C89.6 43.2 87 48.6 83.6 51.4 C79 54.6 71 54.6 67 51.2 C65 48.8 64.4 45.6 64.4 41.6 C64.4 31.6 70 24.5 77 24.5 Z';
const WING = 'M67.5 49.5 C73 52 77.5 59 78 67 C78.4 75 73.5 83 64.5 88.8 C54 95.5 38 104 17 111.5 C26 104.5 33 97.5 39.5 89.5 C46 81.5 54 66.5 60 56.5 C62.2 52.6 64.6 50 67.5 49.5 Z';

/** Una piuma affusolata: dalla base (larga w) alla punta, piegata verso il punto di controllo. */
const plume = (x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, w: number) =>
  `M${x0 - w} ${y0} Q${cx - w * 0.6} ${cy} ${x1} ${y1} Q${cx + w * 0.6} ${cy} ${x0 + w} ${y0} Z`;
// Ciuffo: piume lunghe e sottili che partono dalla fronte, salgono e si piegano all'indietro.
const CREST: [number, number, number, number, number, number, number][] = [
  [79.6, 30, 78.4, 14, 63.5, 4, 2.2],
  [81.2, 29.6, 80.4, 13.5, 67.5, 3, 2.1],
  [82.8, 29.6, 82.8, 14, 72, 4.4, 2],
  [83.8, 30, 84.6, 16.5, 76.6, 7.4, 1.8],
  [84.8, 30.2, 85.6, 20, 80.8, 11.6, 1.5],
];
/** Ciuffetto alla base del ciuffo: lega le piume lunghe alla fronte. */
const TUFT = 'M75.6 28.6 C76.8 24.4 80.2 21.4 83.6 21.6 C85.2 21.8 85.9 23.6 85.8 25.8 C85.8 26.6 85.9 27.4 86 28.2 C84 30.4 80.6 31.2 77.6 30.6 C76.6 30.2 76 29.5 75.6 28.6 Z';

/** Gesti che Pippo fa da solo quando nessuno lo tocca (durata in ms). */
const IDLE: [string, number][] = [
  ['look', 1700],
  ['tilt', 1900],
  ['preen', 2300],
  ['flap', 1300],
  ['fluff', 1000],
  ['crest', 1300],
  ['hop', 900],
  ['stretch', 2000],
  ['whistle', 1700],
  ['shuffle', 1400],
];

let lastWhistle = 0;
/** Pippo fischietta, se i suoni e il fischio sono attivi. Da solo al massimo ogni 2 minuti. */
export function whistle(force = false) {
  const st = getState().core.settings;
  if (!st.pippo.whistle || !st.sounds) return;
  if (!force && Date.now() - lastWhistle < 120_000) return;
  lastWhistle = Date.now();
  play('whistle');
}

/**
 * `idle`: fa gesti a caso quando nessuno lo tocca. `sing`: quando fischietta si sente anche il fischio.
 * `pose`: una posa fissa (per i giochi), al posto dei gesti.
 */
export function PippoBird({ mood = 'curious', talking = false, size = 64, wear, idle = true, sing = false, pose }: { mood?: PippoMsg['mood']; talking?: boolean; size?: number; wear?: Partial<Record<WearSlot, string>>; idle?: boolean; sing?: boolean; pose?: string }) {
  const W = (slot: WearSlot) => {
    const id = wear?.[slot];
    const f = id ? WEAR_SVG[id] : undefined;
    return f ? f() : null;
  };
  // Ogni tanto, se non sta parlando, Pippo fa un gesto a caso (mai lo stesso due volte di fila).
  const [act, setAct] = useState('');
  const talkRef = useRef(talking);
  talkRef.current = talking;
  const singRef = useRef(sing);
  singRef.current = sing;
  const idleOn = idle && !pose;
  useEffect(() => {
    if (!idleOn) return;
    let t: ReturnType<typeof setTimeout>;
    let last = '';
    const next = () => {
      t = setTimeout(() => {
        if (talkRef.current || document.hidden) return next();
        const pool = IDLE.filter(([n]) => n !== last);
        const [n, ms] = pool[Math.floor(Math.random() * pool.length)];
        last = n;
        setAct(n);
        if (n === 'whistle' && singRef.current) whistle();
        t = setTimeout(() => {
          setAct('');
          next();
        }, ms);
      }, 4000 + Math.random() * 7000);
    };
    next();
    return () => clearTimeout(t);
  }, [idleOn]);
  return (
    <svg className={`pippo-bird ${talking ? 'talk' : pose ? `p-${pose}` : act ? `i-${act}` : ''} m-${mood}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        {/* Una sola luce per testa e corpo: si fondono senza bordi */}
        <radialGradient id="pp-skin" gradientUnits="userSpaceOnUse" cx="84" cy="52" r="58">
          <stop offset="0" stopColor="#d4d7db" />
          <stop offset="0.3" stopColor="#a7acb2" />
          <stop offset="0.62" stopColor="#80868d" />
          <stop offset="1" stopColor="#50555c" />
        </radialGradient>
        <linearGradient id="pp-crest" gradientUnits="userSpaceOnUse" x1="0" y1="28" x2="0" y2="2">
          <stop offset="0" stopColor="#a2a8ae" />
          <stop offset="0.5" stopColor="#8b9198" />
          <stop offset="1" stopColor="#5c626a" />
        </linearGradient>
        <linearGradient id="pp-wing" gradientUnits="userSpaceOnUse" x1="72" y1="52" x2="30" y2="104">
          <stop offset="0" stopColor="#8c929a" />
          <stop offset="0.5" stopColor="#6a7078" />
          <stop offset="1" stopColor="#40454c" />
        </linearGradient>
        <linearGradient id="pp-flight" gradientUnits="userSpaceOnUse" x1="62" y1="62" x2="18" y2="110">
          <stop offset="0" stopColor="#5f656d" />
          <stop offset="1" stopColor="#2f343a" />
        </linearGradient>
        <linearGradient id="pp-tail" gradientUnits="userSpaceOnUse" x1="48" y1="90" x2="2" y2="114">
          <stop offset="0" stopColor="#6a7078" />
          <stop offset="1" stopColor="#2e3238" />
        </linearGradient>
        <linearGradient id="pp-white" gradientUnits="userSpaceOnUse" x1="76" y1="64" x2="46" y2="98">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dedbd2" />
        </linearGradient>
        <radialGradient id="pp-cheek" gradientUnits="userSpaceOnUse" cx="77.6" cy="41.6" r="6.2">
          <stop offset="0" stopColor="#ffa64d" />
          <stop offset="0.5" stopColor="#f2862e" />
          <stop offset="0.8" stopColor="#de7426" stopOpacity="0.9" />
          <stop offset="1" stopColor="#de7426" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pp-iris" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#4a3226" />
          <stop offset="1" stopColor="#070404" />
        </radialGradient>
        <linearGradient id="pp-beak" gradientUnits="userSpaceOnUse" x1="88" y1="33" x2="94" y2="48">
          <stop offset="0" stopColor="#b9b4b2" />
          <stop offset="0.6" stopColor="#8d8784" />
          <stop offset="1" stopColor="#5f5a58" />
        </linearGradient>
        <linearGradient id="pp-toe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3a6ab" />
          <stop offset="1" stopColor="#7b7f85" />
        </linearGradient>
        <filter id="pp-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="pp-blur-s" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.8" /></filter>
        <clipPath id="pp-sil"><path d={BODY} /></clipPath>
        <clipPath id="pp-head-clip"><path d={HEAD} /></clipPath>
        <clipPath id="pp-wing-clip"><path d={WING} /></clipPath>
      </defs>
      <g className="pp-all">
        {/* coda lunga e scura che esce da sotto l'ala */}
        <g className="pp-tail">
          <path d="M44 88 C32 96 18 105 1 113 C5 115 10 115 14 113.5 C26 107 38 99 49 92 Z" fill="url(#pp-tail)" />
          <path d="M47 91 C37 99 26 107 12 115.5 C16 117 20 116.6 23 115 C33 109 42 102 51 94 Z" fill="#50565e" />
          <path d="M46 90 C34 98.5 20 106.5 4.5 113.6 M49 93 C39 101 27.5 108.5 16.5 115.6" fill="none" stroke="#9aa0a7" strokeWidth="0.45" opacity="0.5" />
        </g>
        {/* zampe grigie: due dita avanti e due indietro attorno al trespolo */}
        <g fill="none" strokeLinecap="round" stroke="url(#pp-toe)" strokeWidth="2.3">
          <path d="M64.2 95.5 L63.6 100.8 C65.2 102.2 67.2 103.4 69.6 103.8 M63.6 100.8 C61.8 102.2 60.2 103.2 58.6 103.7" />
          <path d="M71.6 93.8 L71.8 100.4 C73.6 101.8 75.6 103 77.8 103.6 M71.8 100.4 C70.2 101.8 68.8 102.9 67.2 103.6" />
        </g>
        <g fill="#3d3b3b"><circle cx="69.9" cy="103.9" r="0.7" /><circle cx="58.4" cy="103.8" r="0.7" /><circle cx="78.1" cy="103.6" r="0.7" /><circle cx="67" cy="103.7" r="0.7" /></g>

        {/* corpo e testa: un'unica sagoma */}
        <path d={BODY} fill="url(#pp-skin)" />
        <g clipPath="url(#pp-sil)">
          <ellipse cx="84" cy="68" rx="6" ry="12" fill="#ffffff" opacity="0.3" filter="url(#pp-blur)" />
          <ellipse cx="66" cy="98" rx="20" ry="6" fill="#3e434a" opacity="0.5" filter="url(#pp-blur)" />
          <path d="M90.5 62 C91 74 86 86 77 94" fill="none" stroke="#e8eaec" strokeWidth="1.8" opacity="0.45" filter="url(#pp-blur-s)" />
          {/* piumette del petto */}
          <path d="M80 66 q1.8 1.5 3.6 0 M84 72 q1.8 1.5 3.6 0 M78 76 q1.8 1.5 3.6 0 M82 82 q1.8 1.5 3.6 0 M75 86 q1.8 1.5 3.6 0 M70 91 q1.8 1.5 3.6 0 M86 64 q1.6 1.3 3.2 0 M79 58 q1.6 1.3 3.2 0" fill="none" stroke="#6b7179" strokeWidth="0.4" opacity="0.5" />
        </g>

        {/* ala ripiegata lungo il fianco: copritrici, banda bianca e remiganti fino alla coda */}
        <g className="pp-wing">
          <path d={WING} fill="url(#pp-wing)" />
          <g clipPath="url(#pp-wing-clip)">
            {/* remiganti scure lungo la schiena */}
            <path d="M64 60 C58 74 48 90 30 104 L10 116 L40 80 Z" fill="url(#pp-flight)" />
            <path d="M66 70 C60 82 48 96 26 108 C40 103 52 96 60 88 C64 83 66 77 67 70 Z" fill="url(#pp-flight)" opacity="0.9" />
            <path d="M62 64 C56 77 46 91 26 106 M65 71 C59 83 48 96 28 107.5 M60 75 C54 86 44 97 30 106" fill="none" stroke="#8d939a" strokeWidth="0.45" opacity="0.6" />
            {/* banda bianca lungo il bordo basso dell'ala */}
            <path d="M78.5 64 C79 74 74 82.6 65 88.6 C58.6 92.8 51.6 95.8 44.5 98.4 C49.5 92.2 54.5 87.2 58 83.2 C65 75.2 70.5 69 73 61 Z" fill="url(#pp-white)" />
            <path d="M74.5 66 C72 74 66.5 80.5 60.5 86 M76.6 70 C74 77.5 68.5 83 62 87.8 M71.5 70 C68.5 76 64 81 58.5 85.6" fill="none" stroke="#c9c5bb" strokeWidth="0.4" />
            <path d="M73 61 C70.5 69 65 75.2 58 83.2 C54.5 87.2 49.5 92.2 44.5 98.4" fill="none" stroke="#3b4047" strokeWidth="1.2" opacity="0.45" filter="url(#pp-blur-s)" />
            {/* copritrici: piccole piume a scaglie sulla spalla */}
            <g fill="#8e949c" stroke="#5d636b" strokeWidth="0.3" strokeOpacity="0.7">
              {[[66, 54], [70, 54.5], [74, 56.5]].map(([x, y]) => <path key={`a${x}`} d={`M${x - 2.3} ${y - 3} C${x - 2.3} ${y + 0.8} ${x + 2.3} ${y + 0.8} ${x + 2.3} ${y - 3}`} />)}
              {[[63, 58.5], [67, 58.5], [71, 59], [75, 60.5]].map(([x, y]) => <path key={`b${x}`} d={`M${x - 2.3} ${y - 3} C${x - 2.3} ${y + 0.9} ${x + 2.3} ${y + 0.9} ${x + 2.3} ${y - 3}`} />)}
              {[[60.5, 63], [64.5, 63], [68.5, 63.5], [72.4, 64.4]].map(([x, y]) => <path key={`c${x}`} d={`M${x - 2.2} ${y - 3} C${x - 2.2} ${y + 0.9} ${x + 2.2} ${y + 0.9} ${x + 2.2} ${y - 3}`} fill="#7d838b" />)}
            </g>
          </g>
          <path d="M68 50 C73.5 52.6 77.6 59 78 67 C78.3 74 74.5 81 67 86.6" fill="none" stroke="#c4c8cd" strokeWidth="0.7" opacity="0.5" />
        </g>

        {/* testa */}
        <g className="pp-head">
          <g className="pp-crest">
            {CREST.map((c, i) => <path key={i} d={plume(...c)} fill="url(#pp-crest)" />)}
            {CREST.map(([x0, y0, cx, cy, x1, y1], i) => <path key={`s${i}`} d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke={i % 2 ? '#4b5159' : '#c4c8cd'} strokeWidth="0.35" opacity="0.55" />)}
          </g>
          <path d={HEAD} fill="url(#pp-skin)" />
          <g>
            <path d={TUFT} fill="url(#pp-crest)" />
          <path d="M77.6 27.6 C79 25 81.2 23.6 83.6 23.4 M79.4 29.4 C80.8 26.8 82.8 25.2 85.4 25.2 M77 26 C78.6 23.6 80.8 22.6 83.2 22.6" fill="none" stroke="#c2c6cb" strokeWidth="0.4" strokeLinecap="round" opacity="0.6" />
          </g>
          <g clipPath="url(#pp-head-clip)">
            <ellipse cx="82" cy="27" rx="7" ry="3.2" fill="#ffffff" opacity="0.4" filter="url(#pp-blur-s)" />
            {/* velo giallino sulla fronte, vicino al becco */}
            <ellipse cx="86.5" cy="33" rx="3.5" ry="3.5" fill="#e6d79a" opacity="0.35" filter="url(#pp-blur)" />
            <ellipse cx="64.5" cy="35" rx="4" ry="8.5" fill="#3f444b" opacity="0.35" filter="url(#pp-blur)" />
            <path d="M69 34 q2.2 -1.3 4.4 -0.6 M68 38.6 q2.4 -1.1 4.8 -0.3 M68.6 43 q2.3 -1 4.6 0 M71 47.5 q2.2 -0.8 4.4 0.2 M74 29.5 q2 -1.2 4 -0.8 M76 51 q2 -0.6 4 0.3" fill="none" stroke="#6f757d" strokeWidth="0.4" strokeLinecap="round" opacity="0.35" />
            {/* guancia arancione tonda */}
            <circle className="pp-cheek" cx="77.6" cy="41.6" r="6.2" fill="url(#pp-cheek)" />
            <path d="M74.5 41 q1.8 -1.2 3.6 -0.5 M75 43.8 q1.9 -1 3.8 -0.2 M77.4 39 q1.6 -1 3.2 -0.3" fill="none" stroke="#ffc48a" strokeWidth="0.45" strokeLinecap="round" opacity="0.7" />
          </g>
          {/* occhio nero e lucido con l'anello chiaro */}
          <g className="pp-eye">
            <ellipse cx="80.6" cy="33.6" rx="3.1" ry="3" fill="#c6c9cd" />
            <circle cx="80.6" cy="33.6" r="2.3" fill="url(#pp-iris)" />
            <circle cx="81.5" cy="32.7" r="0.8" fill="#fff" />
            <circle cx="79.9" cy="34.6" r="0.3" fill="#fff" opacity="0.8" />
          </g>
          {/* becco piccolo e a punta, attaccato al viso */}
          <path className="pp-beak-low" d="M88.4 42.4 C90 42.5 91 43.5 91.2 45 C90.3 45.8 89 45.7 88.2 44.8 Z" fill="#6c6765" />
          <g className="pp-beak-up">
            <path d="M88.2 34.6 C91 34.3 93.1 36.2 93.4 39.2 C93.6 41.8 93 44.6 91.7 47 C91.4 44.6 90.4 43 88.4 42.4 C87.8 39.8 87.7 37 88.2 34.6 Z" fill="url(#pp-beak)" />
            <path d="M92.9 43.4 C93.1 44.6 92.6 46 91.7 47 C91.7 45.8 92.1 44.4 92.9 43.4 Z" fill="#4e4a49" />
            <path d="M89.4 35.6 C91.2 35.7 92.4 37 92.8 38.8" fill="none" stroke="#fff" strokeWidth="0.5" strokeLinecap="round" opacity="0.5" />
          </g>
          <g transform="translate(77.8 36.6) scale(0.62) translate(-70 -48)">
            {W('eyes')}
            {W('head')}
          </g>
        </g>
        <g transform="translate(77.5 53.5) scale(0.7) translate(-67 -63)">{W('neck')}</g>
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
    if (m.kind === 'word') whistle(true);
    else play('chirp');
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
        <PippoBird mood={msg?.mood ?? (petSad ? 'worried' : undefined)} talking={talking} wear={s.core.wear.on} sing />
        {need && !msg && <span className="pippo-need" aria-hidden>{NEEDS.find((x) => x.id === need)!.emoji}</span>}
      </button>
    </>
  );
}
