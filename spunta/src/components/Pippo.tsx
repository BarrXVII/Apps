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

// Sagome di Pippo (spazio 120×120): un'unica forma per testa e corpo, la testa ripetuta sopra per poterla inclinare.
const BODY = 'M74 25 C68 24.5 62 27 59.5 32 C57 37 56.5 44 55.5 50 C54.6 55 51.2 59 49.5 64 C46.5 73 46.5 84 50 92 C52.5 97 57 100.5 62 101.5 C68 102.5 75 100 80 95 C85.5 89 87.5 80 86.5 71 C86 64 84 58 82.5 54 C81.5 51 82 48 83.8 45.5 L83.5 33 C82 29 78.5 25.5 74 25 Z';
const HEAD = 'M74 25 C68 24.5 62 27 59.5 32 C57 37 56.5 44 55.5 50 C55 54 58 57 63 58 C70 59 78 58 82.5 54 C81.5 51 82 48 83.8 45.5 L83.5 33 C82 29 78.5 25.5 74 25 Z';
const WING = 'M56 56 C62 60 65.2 70 64.8 80 C64.4 88 61.4 94.5 57 98.5 C51 103.5 44.5 107.5 37 110.8 C42 105.5 45.6 99.5 47.6 93 C45.8 82 47.6 66 56 56 Z';

export function PippoBird({ mood = 'curious', talking = false, size = 64, wear }: { mood?: PippoMsg['mood']; talking?: boolean; size?: number; wear?: Partial<Record<WearSlot, string>> }) {
  const W = (slot: WearSlot) => {
    const id = wear?.[slot];
    const f = id ? WEAR_SVG[id] : undefined;
    return f ? f() : null;
  };
  return (
    <svg className={`pippo-bird ${talking ? 'talk' : ''} m-${mood}`} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        {/* Colori in coordinate assolute: testa e corpo usano la stessa luce e si fondono senza bordi */}
        <radialGradient id="pp-skin" gradientUnits="userSpaceOnUse" cx="79" cy="58" r="52">
          <stop offset="0" stopColor="#f2f4f6" />
          <stop offset="0.3" stopColor="#d3d7dc" />
          <stop offset="0.62" stopColor="#a1a8b0" />
          <stop offset="1" stopColor="#5f666f" />
        </radialGradient>
        <linearGradient id="pp-crest" gradientUnits="userSpaceOnUse" x1="0" y1="29" x2="0" y2="2">
          <stop offset="0" stopColor="#c7ccd2" />
          <stop offset="0.5" stopColor="#959ca5" />
          <stop offset="1" stopColor="#5a616a" />
        </linearGradient>
        <linearGradient id="pp-wing" gradientUnits="userSpaceOnUse" x1="58" y1="56" x2="42" y2="110">
          <stop offset="0" stopColor="#a6adb5" />
          <stop offset="0.5" stopColor="#7a818a" />
          <stop offset="1" stopColor="#40464e" />
        </linearGradient>
        <linearGradient id="pp-flight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6e757e" />
          <stop offset="1" stopColor="#353a41" />
        </linearGradient>
        <linearGradient id="pp-tail" gradientUnits="userSpaceOnUse" x1="56" y1="92" x2="8" y2="118">
          <stop offset="0" stopColor="#7c838c" />
          <stop offset="1" stopColor="#363b42" />
        </linearGradient>
        <linearGradient id="pp-white" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d8d4c9" />
        </linearGradient>
        <radialGradient id="pp-cheek" gradientUnits="userSpaceOnUse" cx="77" cy="41" r="6.6">
          <stop offset="0" stopColor="#ffb265" />
          <stop offset="0.45" stopColor="#ff8a33" />
          <stop offset="0.78" stopColor="#f2741f" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f2741f" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pp-iris" cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#5d3e2d" />
          <stop offset="1" stopColor="#0c0706" />
        </radialGradient>
        <linearGradient id="pp-beak" gradientUnits="userSpaceOnUse" x1="84" y1="31" x2="91" y2="47">
          <stop offset="0" stopColor="#efe4da" />
          <stop offset="0.55" stopColor="#bfaea1" />
          <stop offset="1" stopColor="#857166" />
        </linearGradient>
        <linearGradient id="pp-toe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dcbcb0" />
          <stop offset="1" stopColor="#a88a7f" />
        </linearGradient>
        <linearGradient id="pp-fade" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="80">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="pp-breast-mask">
          <rect x="40" y="55" width="50" height="50" fill="url(#pp-fade)" />
        </mask>
        <pattern id="pp-scale" width="4.2" height="3.3" patternUnits="userSpaceOnUse">
          <path d="M0 3.3 Q2.1 0.5 4.2 3.3" fill="none" stroke="#69707a" strokeWidth="0.35" />
        </pattern>
        <filter id="pp-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2" /></filter>
        <filter id="pp-blur-s" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="0.8" /></filter>
        <clipPath id="pp-sil"><path d={BODY} /></clipPath>
        <clipPath id="pp-head-clip"><path d={HEAD} /></clipPath>
        <clipPath id="pp-wing-clip"><path d={WING} /></clipPath>
      </defs>
      <g className="pp-all">
        {/* coda: tre penne lunghe che escono da sotto l'ala */}
        <path d="M51 90 C40 99 25 108.5 7 117 C11.5 118.6 16 118.4 20 117 C32 111 44 103 56 95 Z" fill="url(#pp-tail)" />
        <path d="M54 92 C45 102 34 111 21 118.6 C25.5 119.4 29.5 119 33 117.6 C43 111 51 103.5 58 96.5 Z" fill="#656c75" />
        <path d="M56 94 C50 102 43 109 35 114.5 C38.5 114.7 41.5 114 44.5 112.6 C50 108 54 103 58.5 97.5 Z" fill="#7c838c" />
        <path d="M53 91 C41 100.5 27 109.6 11.5 116.6 M55.5 93.4 C47 103 36.5 111.5 26.5 118 M57.4 95.3 C52 102 46 108 39.5 112.8" fill="none" stroke="#2b3035" strokeWidth="0.5" opacity="0.6" />
        {/* zampe da pappagallo: due dita avanti e due indietro, che stringono il trespolo */}
        <g fill="none" strokeLinecap="round">
          <g stroke="url(#pp-toe)" strokeWidth="2.6">
            <path d="M60 98.5 C59 101.5 57 103.6 54.6 104.6" />
            <path d="M61.2 98.5 C61.2 101.4 61.8 103.4 63.2 104.8" />
            <path d="M68.4 98.5 C67.6 101.4 66 103.4 64 104.5" />
            <path d="M69.6 98.5 C70.6 101.4 72 103.4 74 104.5" />
          </g>
          <path d="M58.6 101 l1.6 0.6 M57.4 102.8 l1.4 0.8 M61 101.2 h1.6 M67.6 101.2 l1.4 -0.4 M70.2 101 l1.5 0.6 M71.2 102.8 l1.4 0.8" stroke="#8f7268" strokeWidth="0.45" />
        </g>
        <g fill="#3f3735"><circle cx="54.3" cy="104.8" r="0.8" /><circle cx="63.5" cy="105.1" r="0.8" /><circle cx="63.7" cy="104.7" r="0.8" /><circle cx="74.3" cy="104.7" r="0.8" /></g>

        {/* corpo e testa: un'unica sagoma */}
        <path d={BODY} fill="url(#pp-skin)" />
        <g clipPath="url(#pp-sil)">
          {/* petto: piumette che sfumano verso l'alto */}
          <rect x="40" y="55" width="50" height="50" fill="url(#pp-scale)" opacity="0.22" mask="url(#pp-breast-mask)" />
          {/* ombre e luci morbide che danno volume */}
          <path d="M46 56 C44 74 47 92 58 104 L40 106 L40 54 Z" fill="#3c424a" opacity="0.5" filter="url(#pp-blur)" />
          <ellipse cx="78" cy="74" rx="7" ry="13" fill="#ffffff" opacity="0.45" filter="url(#pp-blur)" />
          <ellipse cx="68" cy="102" rx="16" ry="5" fill="#4a5058" opacity="0.45" filter="url(#pp-blur)" />
          <path d="M87 66 C88 78 85 90 78 98" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.5" filter="url(#pp-blur-s)" />
          <path d="M66 84 q1.6 1.4 3.2 0 M72 88 q1.6 1.4 3.2 0 M64 92 q1.6 1.4 3.2 0 M76 82 q1.6 1.4 3.2 0 M70 95 q1.6 1.4 3.2 0" fill="none" stroke="#7b828b" strokeWidth="0.4" opacity="0.5" />
        </g>

        {/* ala ripiegata: copritrici a scaglie, macchia bianca e remiganti */}
        <path d={WING} fill="url(#pp-wing)" />
        <g clipPath="url(#pp-wing-clip)">
          {/* remiganti: penne lunghe sovrapposte */}
          <path d="M60 80 C58 91 51 101 39 109.5 C46 108 52 104 57 99 C61 93 62.5 87 62 80 Z" fill="url(#pp-flight)" />
          <path d="M57 82 C54.5 92 48 101 37.5 110 C43.5 107.5 49 103.5 53.5 98.5 C57 93 58.5 88 58.6 82 Z" fill="url(#pp-flight)" opacity="0.95" />
          <path d="M53.5 84 C51 93 46 101 38 109.5 C42 107 46 104 49.5 100 C52.5 95 54.5 90 55 84 Z" fill="url(#pp-flight)" opacity="0.9" />
          <path d="M61.5 81 C60.5 91 54 101 40 109.4 M58.4 83 C56 93 49 102 38.5 109.8 M54.8 85 C52.5 94 47 102 39 109.4" fill="none" stroke="#b9c0c7" strokeWidth="0.45" opacity="0.6" />
          {/* macchia bianca: penne lunghe e chiare */}
          <path d="M49.5 66 C47.5 73 48 80 50.8 87 C52.4 80.5 52.6 73 51.8 66 Z" fill="url(#pp-white)" stroke="#bfbab0" strokeWidth="0.35" />
          <path d="M52.4 65.5 C51.2 73 51.8 81 54.6 88.5 C56.4 81.5 56.4 73.5 55.2 65.5 Z" fill="url(#pp-white)" stroke="#bfbab0" strokeWidth="0.35" />
          <path d="M55.6 65.5 C55 72.5 55.8 80 58.4 87 C60 80.5 59.8 72.5 58.6 65.5 Z" fill="url(#pp-white)" stroke="#bfbab0" strokeWidth="0.35" />
          <path d="M59 66 C58.8 72 59.6 78.5 61.6 84 C62.6 78.5 62.4 72 61.4 66 Z" fill="url(#pp-white)" stroke="#bfbab0" strokeWidth="0.35" opacity="0.9" />
          <path d="M50.6 68 C50 75 50.4 80.5 51.4 84 M53.8 68 C53.4 75 54 81 55 85.5 M57.1 68 C57 74.5 57.6 79.5 58.6 83.5" fill="none" stroke="#cdc8bd" strokeWidth="0.35" />
          {/* copritrici: piccole piume a scaglie sulla spalla */}
          <g fill="#aab1b9" stroke="#59606a" strokeWidth="0.35">
            {[[53, 59.5], [57, 59], [61, 60]].map(([x, y]) => <path key={`a${x}`} d={`M${x - 2.3} ${y - 3} C${x - 2.3} ${y + 0.8} ${x + 2.3} ${y + 0.8} ${x + 2.3} ${y - 3}`} />)}
            {[[50.5, 63.5], [54.5, 63], [58.5, 63], [62.3, 63.8]].map(([x, y]) => <path key={`b${x}`} d={`M${x - 2.3} ${y - 3} C${x - 2.3} ${y + 0.9} ${x + 2.3} ${y + 0.9} ${x + 2.3} ${y - 3}`} />)}
            {[[48.7, 67.2], [52.6, 67], [56.6, 67], [60.6, 67.3]].map(([x, y]) => <path key={`c${x}`} d={`M${x - 2.2} ${y - 3} C${x - 2.2} ${y + 0.9} ${x + 2.2} ${y + 0.9} ${x + 2.2} ${y - 3}`} fill="#9aa1aa" />)}
          </g>
          <path d="M44 60 C46 78 48 94 40 112" fill="none" stroke="#2f343a" strokeWidth="3" opacity="0.35" filter="url(#pp-blur-s)" />
        </g>
        <path d="M56.5 56.5 C62.5 61 65.5 71 64.8 81 C64.3 88 61.6 94 57.4 98.2" fill="none" stroke="#e6e9ec" strokeWidth="0.8" opacity="0.55" />

        {/* testa */}
        <g className="pp-head">
          <g className="pp-crest">
            {/* ciuffo: un unico ciuffo compatto, con le punte delle piume appena separate */}
            <path d="M68.5 28.8 C64.5 22 61 15.5 58 9.5 C62 10.6 65.5 8 67.6 3.2 C70 5 72 5.2 73.6 5.4 C75.8 7.4 77.4 9 78.2 10.6 C79.8 16.4 80.2 22.4 79.4 28.6 Z" fill="url(#pp-crest)" />
            <path d="M69 28.6 C65.2 21.8 61.8 15.2 57.6 9 C61.6 13 65.8 18.6 70.8 26.4 Z" fill="url(#pp-crest)" />
            <path d="M70.8 27.6 C67.8 19.6 65 11.6 62.2 4.4 C65.4 10.4 68.8 17.4 72.8 26.8 Z" fill="url(#pp-crest)" />
            <path d="M72.8 26.6 C71.4 18.6 70 10.6 68.2 2.8 C70.8 9.2 72.8 17.2 74.8 26.4 Z" fill="url(#pp-crest)" />
            <path d="M74.8 26.4 C75.2 18.8 74.8 11.4 73.6 5.2 C75.8 11.2 76.8 18.4 76.8 26.8 Z" fill="url(#pp-crest)" />
            <path d="M76.8 27.2 C78.2 21.2 78.8 15.4 78.2 10.2 C79.8 15.4 79.8 21.4 78.8 27.8 Z" fill="url(#pp-crest)" />
            <path d="M69.6 27.4 C66 21 62.6 14.6 59 9.6 M71.6 26.8 C69 19 66.4 11.6 63.4 5.6 M73.6 26.2 C72.6 18.4 71.2 11 69 4.2 M75.6 26.4 C76 19 75.4 12 74.2 6.4 M77.6 27.2 C78.8 21.2 79 15.6 78.6 11.4" fill="none" stroke="#4b525b" strokeWidth="0.4" opacity="0.6" />
            <path d="M70.5 26 C69 21 67.5 16 66 12" fill="none" stroke="#ffffff" strokeWidth="0.8" strokeLinecap="round" opacity="0.35" />
          </g>
          <path d={HEAD} fill="url(#pp-skin)" />
          <g clipPath="url(#pp-head-clip)">
            <ellipse cx="74" cy="28" rx="9" ry="3.5" fill="#ffffff" opacity="0.55" filter="url(#pp-blur-s)" />
            <path d="M58 30 C56 38 56.5 46 59 52 L52 54 L52 28 Z" fill="#4f565f" opacity="0.4" filter="url(#pp-blur)" />
            {/* piumette del viso che vanno all'indietro */}
            <path d="M64 33 q2.2 -1.3 4.4 -0.6 M62.6 37.6 q2.4 -1.1 4.8 -0.3 M63 42 q2.3 -1 4.6 0 M65.5 46.5 q2.2 -0.8 4.4 0.2 M69 31 q2 -1.2 4 -0.8 M70 50.5 q2 -0.6 4 0.3" fill="none" stroke="#8b929a" strokeWidth="0.4" strokeLinecap="round" opacity="0.3" />
            {/* guancia arancione tonda, sfumata nelle piume grigie */}
            <circle className="pp-cheek" cx="77" cy="41" r="6.6" fill="url(#pp-cheek)" />
            <path d="M73.5 40.2 q1.8 -1.2 3.6 -0.5 M74 43 q1.9 -1 3.8 -0.2 M76.5 38.2 q1.6 -1 3.2 -0.3" fill="none" stroke="#ffcf9e" strokeWidth="0.45" strokeLinecap="round" opacity="0.7" />
          </g>
          {/* occhio con l'anello di pelle grigia e la palpebra */}
          <g className="pp-eye">
            <ellipse cx="75" cy="33.4" rx="3.7" ry="3.5" fill="#9ea4ab" />
            <ellipse cx="75" cy="33.5" rx="2.75" ry="2.8" fill="url(#pp-iris)" />
            <circle cx="75.2" cy="33.7" r="1.2" fill="#030202" />
            <path d="M71.5 32.4 C72.6 30.2 77.4 30 78.6 32.4 C77 31.4 73.2 31.4 71.5 32.4 Z" fill="#6f767e" opacity="0.8" />
            <circle cx="76.1" cy="32.6" r="0.85" fill="#fff" />
            <circle cx="74.2" cy="34.8" r="0.35" fill="#fff" opacity="0.8" />
          </g>
          {/* becco ricurvo */}
          <path className="pp-beak-low" d="M83.4 41.2 C85.6 41.1 87.8 42.6 88.6 45.4 C87.4 46.9 85.3 47 83.7 45.6 Z" fill="#7f6d63" />
          <path d="M83.2 31.6 C87.5 30.8 91.5 33.5 92.2 38.2 C92.8 42 91.5 45.2 89.4 46.8 C89 44.5 88 42.6 86.2 41.6 C85 41 83.9 40.9 83.2 41 C82.6 37.8 82.6 34.4 83.2 31.6 Z" fill="url(#pp-beak)" />
          <path d="M90.3 44 C91.2 45 90.6 46.3 89.4 46.8 C89.4 45.8 89.7 44.8 90.3 44 Z" fill="#665249" />
          <path d="M85 32.6 C88 32.4 90.5 34.6 91.2 37.8" fill="none" stroke="#fff" strokeWidth="0.7" strokeLinecap="round" opacity="0.6" />
          <path d="M82.8 31.9 C84.4 30.2 86.6 30.1 88 31.4 C86.2 31.2 84.5 31.4 82.8 31.9 Z" fill="#b8a99f" />
          <circle cx="85.3" cy="32.1" r="0.5" fill="#5e5049" />
          <g transform="translate(72 36.5) scale(0.68) translate(-70 -48)">
            {W('eyes')}
            {W('head')}
          </g>
        </g>
        <g transform="translate(70.5 53) scale(0.76) translate(-67 -63)">{W('neck')}</g>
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
