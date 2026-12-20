// Arredi della casetta di Pippo disegnati in SVG: legno con venature, tessuti con cuciture,
// vetro con riflessi, ombre di contatto. Ogni oggetto ha la sua forma vera, non un'emoji.
import type { ReactNode } from 'react';

const W = '#fff';
type Art = { vb: string; w: number; el: ReactNode; pv?: string };

/** Corteccia: tronco orizzontale con nodi, venature e ombra sotto. */
function Log({ x, y, w, h, tone = ['#a0703f', '#6e4520', '#4a2c12'] as [string, string, string] }: { x: number; y: number; w: number; h: number; tone?: [string, string, string] }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="url(#ha-bark)" />
      <rect x={x} y={y + h * 0.12} width={w} height={h * 0.22} rx={h * 0.1} fill="#fff" opacity="0.18" />
      {Array.from({ length: Math.floor(w / 9) }, (_, i) => (
        <path key={i} d={`M${x + 6 + i * 9} ${y + 2} q3 ${h * 0.45} -1 ${h - 4}`} stroke={tone[2]} strokeOpacity="0.35" strokeWidth="1" fill="none" />
      ))}
      <ellipse cx={x + w * 0.36} cy={y + h * 0.55} rx="3" ry="2.2" fill={tone[2]} opacity="0.55" />
      <ellipse cx={x + w * 0.72} cy={y + h * 0.4} rx="2.2" ry="1.6" fill={tone[2]} opacity="0.5" />
      <ellipse cx={x + w - 1} cy={y + h / 2} rx={h * 0.28} ry={h / 2 - 0.5} fill="#d6a771" stroke={tone[1]} strokeWidth="1.2" />
      <ellipse cx={x + w - 1} cy={y + h / 2} rx={h * 0.14} ry={h * 0.26} fill="none" stroke="#a87943" strokeWidth="0.8" />
    </g>
  );
}

const DEFS = (
  <defs>
    <linearGradient id="ha-bark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b07a45" /><stop offset=".55" stopColor="#7a4d25" /><stop offset="1" stopColor="#4f3015" /></linearGradient>
    <linearGradient id="ha-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c8894f" /><stop offset="1" stopColor="#8c5a2b" /></linearGradient>
    <linearGradient id="ha-wood-h" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#8c5a2b" /><stop offset=".5" stopColor="#c8894f" /><stop offset="1" stopColor="#8c5a2b" /></linearGradient>
    <linearGradient id="ha-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b3f4a" /><stop offset="1" stopColor="#15171c" /></linearGradient>
    <linearGradient id="ha-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#868e96" /><stop offset=".45" stopColor="#f1f3f5" /><stop offset="1" stopColor="#6c757d" /></linearGradient>
    <linearGradient id="ha-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3bf" /><stop offset=".4" stopColor="#fcc419" /><stop offset="1" stopColor="#c47f00" /></linearGradient>
    <linearGradient id="ha-terra" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#b5502a" /><stop offset=".45" stopColor="#e07a4b" /><stop offset="1" stopColor="#9a3f1f" /></linearGradient>
    <linearGradient id="ha-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8ce99a" /><stop offset="1" stopColor="#2b8a3e" /></linearGradient>
    <linearGradient id="ha-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#74c0fc" /><stop offset="1" stopColor="#d0ebff" /></linearGradient>
    <linearGradient id="ha-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".4" stopColor="#fff" stopOpacity=".05" /><stop offset="1" stopColor="#fff" stopOpacity=".2" /></linearGradient>
    <linearGradient id="ha-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#66d9e8" /><stop offset="1" stopColor="#1c7ed6" /></linearGradient>
    <linearGradient id="ha-fabric-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff8787" /><stop offset="1" stopColor="#c92a2a" /></linearGradient>
    <linearGradient id="ha-fabric-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#74c0fc" /><stop offset="1" stopColor="#1864ab" /></linearGradient>
    <linearGradient id="ha-fabric-p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffa8c5" /><stop offset="1" stopColor="#d6336c" /></linearGradient>
    <linearGradient id="ha-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#e9ecef" /></linearGradient>
    <linearGradient id="ha-straw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e8c07a" /><stop offset="1" stopColor="#8a5a1f" /></linearGradient>
    <radialGradient id="ha-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff9db" /><stop offset=".35" stopColor="#ffe066" stopOpacity=".8" /><stop offset="1" stopColor="#ffe066" stopOpacity="0" /></radialGradient>
    <radialGradient id="ha-bear" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#d9a066" /><stop offset="1" stopColor="#8c5a2b" /></radialGradient>
    <radialGradient id="ha-cloud" cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#c5d3e8" /></radialGradient>
    <radialGradient id="ha-shadow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
  </defs>
);

const shadow = (cx: number, cy: number, rx: number, ry = 4) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#ha-shadow)" />;

// ---------- Posto di Pippo (la parte alta è dove si appoggiano le zampe: y = 6) ----------
const PERCH: Record<string, Art> = {
  'p-perch': { vb: '0 0 150 78', w: 150, el: (
    <>
      {shadow(75, 72, 44, 5)}
      <path d="M70 14 L68 66 L82 66 L80 14 Z" fill="url(#ha-wood-h)" />
      <path d="M72 20 q2 20 -1 42 M78 24 q-2 20 1 38" stroke="#5c3a17" strokeOpacity=".35" fill="none" />
      <ellipse cx="75" cy="67" rx="30" ry="6" fill="#7a4d25" /><ellipse cx="75" cy="65" rx="30" ry="5" fill="url(#ha-wood)" />
      <path d="M40 9 q-10 -8 -16 -4" stroke="#6e4520" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M27 4 q-4 -4 -2 -8 q5 1 6 6" fill="#69b34c" />
      <Log x={14} y={5} w={122} h={13} />
    </>
  ) },
  'p-swing': { vb: '0 -270 150 310', pv: '0 -60 150 100', w: 150, el: (
    <>
      <path d="M30 -270 L30 8 M120 -270 L120 8" stroke="#c9a36a" strokeWidth="2.4" />
      <path d="M30 -270 L30 8 M120 -270 L120 8" stroke="#7a5a2e" strokeWidth="1" strokeDasharray="2 3" />
      {[-30, -62, -94].map((y, i) => <g key={i}><circle cx="30" cy={y} r="4.5" fill={['#ff6b6b', '#ffd43b', '#4dabf7'][i]} /><circle cx="120" cy={y} r="4.5" fill={['#4dabf7', '#ff6b6b', '#ffd43b'][i]} /><circle cx="28.5" cy={y - 1.5} r="1.3" fill={W} opacity=".7" /><circle cx="118.5" cy={y - 1.5} r="1.3" fill={W} opacity=".7" /></g>)}
      <rect x="22" y="5" width="106" height="10" rx="5" fill="url(#ha-wood)" />
      <rect x="22" y="6" width="106" height="2.5" rx="1.2" fill={W} opacity=".3" />
      <circle cx="30" cy="10" r="3" fill="#5c3a17" /><circle cx="120" cy="10" r="3" fill="#5c3a17" />
      <path d="M58 15 q-2 10 3 14 M92 15 q2 10 -3 14" stroke="#c9a36a" strokeWidth="1.5" fill="none" />
      <circle cx="61" cy="30" r="3.5" fill="#ffd43b" /><circle cx="89" cy="30" r="3.5" fill="#ff6b6b" />
    </>
  ) },
  'p-nest': { vb: '0 -6 150 76', w: 150, el: (
    <>
      {shadow(75, 62, 56, 6)}
      <path d="M18 4 Q20 58 75 60 Q130 58 132 4 Z" fill="url(#ha-straw)" />
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${20 + i * 6} ${6 + (i % 3) * 3} q${8 - (i % 4) * 4} ${20 + (i % 5) * 4} ${-6 + (i % 3) * 6} ${44 - Math.abs(9 - i) * 2}`} stroke={i % 2 ? '#6e4520' : '#f3d08a'} strokeWidth="1.4" fill="none" opacity=".7" />)}
      {Array.from({ length: 6 }, (_, i) => <path key={`h${i}`} d={`M${22 + i * 2} ${14 + i * 8} Q75 ${24 + i * 9} ${128 - i * 2} ${14 + i * 8}`} stroke={i % 2 ? '#a87943' : '#f3d08a'} strokeWidth="2" fill="none" opacity=".75" />)}
      <ellipse cx="75" cy="5" rx="58" ry="9" fill="none" stroke="#8a5a1f" strokeWidth="6" />
      <ellipse cx="75" cy="4" rx="58" ry="9" fill="none" stroke="#e8c07a" strokeWidth="2.5" strokeDasharray="7 4" />
      <path d="M14 2 l-8 -6 M136 3 l9 -5 M30 12 l-10 2" stroke="#a87943" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ) },
  'p-cloud': { vb: '0 -6 150 60', w: 150, el: (
    <>
      <g className="ha-float">
        <path d="M24 40 Q8 40 10 26 Q12 12 28 14 Q32 -2 52 2 Q64 -8 82 0 Q98 -6 108 8 Q128 6 132 22 Q142 38 122 42 Z" fill="url(#ha-cloud)" />
        <path d="M24 40 Q60 50 122 42" stroke="#aab8cf" strokeWidth="3" fill="none" opacity=".6" />
        <ellipse cx="50" cy="12" rx="16" ry="5" fill={W} opacity=".8" />
        <circle cx="56" cy="26" r="2" fill="#495057" /><circle cx="94" cy="26" r="2" fill="#495057" />
        <path d="M70 30 q5 4 10 0" stroke="#495057" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <ellipse cx="48" cy="31" rx="5" ry="2.5" fill="#ffa8a8" opacity=".6" /><ellipse cx="102" cy="31" rx="5" ry="2.5" fill="#ffa8a8" opacity=".6" />
      </g>
    </>
  ) },
  'p-heart': { vb: '0 -14 150 84', w: 150, el: (
    <>
      {shadow(75, 64, 50, 5)}
      <path d="M75 62 C30 40 14 22 24 4 C32 -10 56 -10 75 6 C94 -10 118 -10 126 4 C136 22 120 40 75 62 Z" fill="url(#ha-fabric-p)" />
      <path d="M75 56 C36 37 22 22 30 8 C36 -2 56 -4 75 11 C94 -4 114 -2 120 8 C128 22 114 37 75 56 Z" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.3" strokeDasharray="3 3" />
      <ellipse cx="46" cy="6" rx="13" ry="5" fill={W} opacity=".35" transform="rotate(-20 46 6)" />
      <circle cx="75" cy="26" r="3" fill="#a61e4d" /><circle cx="52" cy="22" r="2" fill="#a61e4d" /><circle cx="98" cy="22" r="2" fill="#a61e4d" />
    </>
  ) },
};

// ---------- Mobile (sinistra) ----------
const LEFT: Record<string, Art> = {
  'l-sofa': { vb: '0 0 130 90', w: 128, el: (
    <>
      {shadow(65, 86, 58)}
      <rect x="10" y="12" width="110" height="44" rx="14" fill="url(#ha-fabric-b)" />
      <path d="M46 16 v36 M84 16 v36" stroke="#1864ab" strokeWidth="1.5" opacity=".6" />
      <rect x="14" y="46" width="102" height="22" rx="8" fill="#4dabf7" />
      <rect x="14" y="46" width="102" height="6" rx="3" fill={W} opacity=".25" />
      <path d="M48 48 v18 M82 48 v18" stroke="#1971c2" strokeWidth="1.2" />
      <rect x="2" y="34" width="20" height="38" rx="9" fill="url(#ha-fabric-b)" /><rect x="108" y="34" width="20" height="38" rx="9" fill="url(#ha-fabric-b)" />
      <rect x="4" y="36" width="16" height="5" rx="2.5" fill={W} opacity=".3" /><rect x="110" y="36" width="16" height="5" rx="2.5" fill={W} opacity=".3" />
      <rect x="22" y="22" width="22" height="20" rx="6" fill="#ffd43b" transform="rotate(-10 33 32)" /><path d="M24 26 l18 12" stroke="#f08c00" strokeWidth="1" opacity=".5" />
      <rect x="10" y="70" width="6" height="14" rx="2" fill="#5c3a17" /><rect x="114" y="70" width="6" height="14" rx="2" fill="#5c3a17" />
    </>
  ) },
  'l-bed': { vb: '0 0 130 90', w: 128, el: (
    <>
      {shadow(65, 86, 60)}
      <rect x="4" y="8" width="16" height="74" rx="5" fill="url(#ha-wood-h)" /><circle cx="12" cy="10" r="6" fill="url(#ha-wood)" />
      <rect x="18" y="46" width="108" height="20" rx="4" fill="url(#ha-cream)" />
      <path d="M40 44 Q80 34 126 44 L126 62 Q80 70 40 62 Z" fill="url(#ha-fabric-r)" />
      <path d="M40 50 Q80 41 126 50" stroke={W} strokeOpacity=".35" strokeWidth="2" fill="none" />
      {[52, 70, 88, 106].map((x) => <path key={x} d={`M${x} 42 v24`} stroke="#a61e1e" strokeOpacity=".3" />)}
      <ellipse cx="34" cy="44" rx="15" ry="8" fill="url(#ha-cream)" stroke="#ced4da" />
      <rect x="18" y="64" width="108" height="10" rx="3" fill="url(#ha-wood)" />
      <rect x="22" y="72" width="6" height="12" fill="#5c3a17" /><rect x="116" y="72" width="6" height="12" fill="#5c3a17" />
    </>
  ) },
  'l-books': { vb: '0 0 100 120', w: 96, el: (
    <>
      {shadow(50, 116, 46)}
      <rect x="6" y="4" width="88" height="110" rx="4" fill="url(#ha-wood-h)" />
      <rect x="11" y="9" width="78" height="100" rx="2" fill="#5c3a17" />
      {[38, 72, 106].map((y) => <rect key={y} x="9" y={y} width="82" height="5" fill="url(#ha-wood)" />)}
      {[9, 43, 77].map((y, r) => Array.from({ length: 7 }, (_, i) => {
        const w = 7 + ((i * 3 + r) % 4) * 1.5, h = 22 + ((i + r * 2) % 4) * 2.5;
        const x = 13 + i * 10.5 + (r % 2) * 2;
        const c = ['#e03131', '#1971c2', '#2f9e44', '#f08c00', '#7048e8', '#0c8599', '#c2255c'][(i + r * 3) % 7];
        return i === 6 && r === 1 ? <rect key={i} x={x - 4} y={y + 29 - 6} width="26" height="6" rx="1" fill={c} /> : <g key={i}><rect x={x} y={y + 29 - h} width={w} height={h} rx="1" fill={c} /><rect x={x + 1} y={y + 29 - h + 4} width={w - 2} height="2" fill={W} opacity=".45" /></g>;
      }))}
    </>
  ) },
  'l-piano': { vb: '0 0 130 100', w: 128, el: (
    <>
      {shadow(65, 96, 60)}
      <rect x="8" y="6" width="114" height="56" rx="6" fill="url(#ha-dark)" />
      <rect x="12" y="10" width="106" height="8" rx="3" fill={W} opacity=".1" />
      <rect x="40" y="22" width="50" height="22" rx="2" fill="#f8f9fa" opacity=".9" /><path d="M44 28 h42 M44 33 h42 M44 38 h42" stroke="#adb5bd" strokeWidth=".6" />
      <rect x="4" y="56" width="122" height="20" rx="3" fill="#212529" />
      <rect x="8" y="58" width="114" height="14" fill="#f8f9fa" />
      {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${8 + i * 6} 58 v14`} stroke="#adb5bd" strokeWidth=".6" />)}
      {Array.from({ length: 19 }, (_, i) => [1, 2, 4, 5, 6].includes(i % 7) ? <rect key={`b${i}`} x={8 + i * 6 - 2} y="58" width="4" height="8" fill="#111" /> : null)}
      <rect x="12" y="76" width="7" height="18" fill="#212529" /><rect x="111" y="76" width="7" height="18" fill="#212529" />
      <rect x="52" y="82" width="26" height="6" rx="2" fill="#343a40" />
    </>
  ) },
  'l-tv': { vb: '0 0 130 100', w: 124, el: (
    <>
      {shadow(65, 96, 56)}
      <rect x="10" y="62" width="110" height="30" rx="4" fill="url(#ha-wood)" />
      <rect x="16" y="70" width="46" height="16" rx="2" fill="#8c5a2b" /><rect x="68" y="70" width="46" height="16" rx="2" fill="#8c5a2b" />
      <circle cx="58" cy="78" r="1.6" fill="#f1c27d" /><circle cx="72" cy="78" r="1.6" fill="#f1c27d" />
      <rect x="57" y="54" width="16" height="9" fill="#343a40" />
      <rect x="14" y="4" width="102" height="54" rx="5" fill="#212529" />
      <rect x="19" y="9" width="92" height="44" rx="2" fill="#1c7ed6" className="ha-tv" />
      <circle cx="50" cy="28" r="8" fill="#ffd43b" /><path d="M19 46 Q45 30 70 42 T111 38 V53 H19 Z" fill="#40c057" />
      <path d="M19 9 L60 9 L30 53 L19 53 Z" fill={W} opacity=".12" />
    </>
  ) },
  'l-tent': { vb: '0 0 130 100', w: 128, el: (
    <>
      {shadow(65, 94, 60)}
      <path d="M65 6 L122 90 L8 90 Z" fill="#f08c00" />
      <path d="M65 6 L122 90 L65 90 Z" fill="#d9480f" />
      <path d="M65 22 L88 90 L42 90 Z" fill="#5c2a0a" />
      <path d="M65 22 L52 90 L42 90 Z" fill="#ffa94d" />
      <path d="M65 6 L65 90" stroke="#862e05" strokeWidth="1" />
      <path d="M65 6 L60 0 M65 6 L70 0" stroke="#5c3a17" strokeWidth="2" />
      <path d="M8 90 L2 96 M122 90 L128 96" stroke="#868e96" strokeWidth="1.5" />
      <path d="M90 50 l8 6 M96 66 l8 6" stroke="#ffd8a8" strokeWidth="1" opacity=".6" />
    </>
  ) },
  'l-bath': { vb: '0 0 130 100', w: 128, el: (
    <>
      {shadow(65, 96, 60)}
      <path d="M8 40 H122 Q122 84 92 86 H38 Q8 84 8 40 Z" fill="url(#ha-cream)" stroke="#ced4da" />
      <rect x="4" y="36" width="122" height="8" rx="4" fill="#f8f9fa" stroke="#dee2e6" />
      <path d="M12 44 H118" stroke="#4dabf7" strokeWidth="2" opacity=".5" />
      {[[24, 34, 9], [40, 30, 11], [58, 33, 8], [76, 29, 12], [96, 33, 9], [110, 35, 6]].map(([x, y, r], i) => <g key={i}><circle cx={x} cy={y} r={r} fill={W} stroke="#d0ebff" /><circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill="#e7f5ff" /></g>)}
      <path d="M112 36 V14 Q112 6 104 6 H98" stroke="url(#ha-metal)" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M30 86 l-4 10 M100 86 l4 10" stroke="#ced4da" strokeWidth="4" strokeLinecap="round" />
      <g transform="translate(70 18)"><ellipse cx="0" cy="6" rx="9" ry="6" fill="#ffd43b" /><circle cx="6" cy="-1" r="5" fill="#ffd43b" /><path d="M10 -1 l5 1 l-5 2 Z" fill="#f76707" /><circle cx="7" cy="-2" r="0.9" fill="#212529" /></g>
    </>
  ) },
};

// ---------- Angolo (destra) ----------
const RIGHT: Record<string, Art> = {
  'r-plant': { vb: '0 0 80 120', w: 78, el: (
    <>
      {shadow(40, 116, 26)}
      {[[-40, 40], [-15, 46], [15, 44], [40, 38], [0, 52], [-28, 30], [28, 32]].map(([a, l], i) => (
        <g key={i} transform={`translate(40 72) rotate(${a})`}><path d={`M0 0 Q-10 ${-l / 2} 0 ${-l} Q10 ${-l / 2} 0 0`} fill="url(#ha-leaf)" /><path d={`M0 -2 L0 ${-l + 4}`} stroke="#1e6b2c" strokeWidth=".8" /></g>
      ))}
      <path d="M18 72 H62 L56 114 H24 Z" fill="url(#ha-terra)" />
      <rect x="15" y="68" width="50" height="9" rx="3" fill="#c4572d" /><rect x="15" y="68" width="50" height="3" rx="1.5" fill={W} opacity=".25" />
      <ellipse cx="40" cy="70" rx="22" ry="2.5" fill="#5c3a17" />
    </>
  ) },
  'r-lamp': { vb: '0 0 80 130', w: 72, el: (
    <>
      <ellipse cx="40" cy="40" rx="38" ry="30" fill="url(#ha-glow)" className="ha-glow" />
      {shadow(40, 126, 22)}
      <ellipse cx="40" cy="124" rx="18" ry="4" fill="#495057" />
      <rect x="38" y="40" width="4" height="84" fill="url(#ha-metal)" />
      <path d="M18 44 L26 14 H54 L62 44 Z" fill="#fff3bf" />
      <path d="M18 44 L26 14 H40 L36 44 Z" fill={W} opacity=".4" />
      <path d="M18 44 H62" stroke="#f59f00" strokeWidth="2" /><path d="M26 14 H54" stroke="#f59f00" strokeWidth="1.5" />
      <ellipse cx="40" cy="46" rx="10" ry="3" fill="#fff9db" />
    </>
  ) },
  'r-cactus': { vb: '0 0 80 120', w: 70, el: (
    <>
      {shadow(40, 116, 24)}
      <rect x="30" y="16" width="20" height="62" rx="10" fill="url(#ha-leaf)" />
      <path d="M30 50 H20 Q14 50 14 44 V30 Q14 24 20 24 Q24 24 24 30 V42 H30" fill="#40c057" />
      <path d="M50 40 H58 Q64 40 64 34 V22 Q64 16 58 16 Q54 16 54 22 V32 H50" fill="#2f9e44" />
      {[[36, 24], [44, 34], [36, 46], [44, 58], [36, 66], [18, 32], [60, 24]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l-3 -2 M${x} ${y} l3 -2`} stroke="#fff" strokeWidth=".8" />)}
      <circle cx="40" cy="14" r="5" fill="#f783ac" /><circle cx="40" cy="14" r="2" fill="#ffd43b" />
      <path d="M20 76 H60 L55 114 H25 Z" fill="url(#ha-terra)" /><rect x="17" y="73" width="46" height="8" rx="3" fill="#c4572d" />
    </>
  ) },
  'r-fish': { vb: '0 0 100 110', w: 92, el: (
    <>
      {shadow(50, 106, 44)}
      <rect x="10" y="74" width="80" height="30" rx="3" fill="url(#ha-wood)" />
      <rect x="6" y="14" width="88" height="62" rx="4" fill="url(#ha-water)" opacity=".9" />
      <rect x="6" y="14" width="88" height="8" fill="#a5d8ff" opacity=".7" />
      <path d="M6 66 Q30 58 50 66 T94 64 V76 H6 Z" fill="#e9c46a" />
      <path d="M24 66 q-4 -18 2 -30 M30 66 q4 -14 -2 -24 M76 66 q-6 -16 0 -26" stroke="#2b8a3e" strokeWidth="3" fill="none" strokeLinecap="round" />
      <g className="ha-swim"><path d="M40 40 q8 -7 16 0 q-8 7 -16 0 Z M56 40 l6 -5 v10 Z" fill="#ff922b" /><circle cx="44" cy="39" r="1.2" fill="#212529" /></g>
      <g className="ha-swim b"><path d="M66 54 q6 -5 12 0 q-6 5 -12 0 Z M66 54 l-5 -4 v8 Z" fill="#fcc419" /><circle cx="75" cy="53" r="1" fill="#212529" /></g>
      {[[30, 50], [33, 40], [31, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.5 + i * 0.4} fill="none" stroke={W} strokeOpacity=".8" className="ha-bub" style={{ animationDelay: `${i * 0.6}s` }} />)}
      <rect x="6" y="14" width="88" height="62" rx="4" fill="url(#ha-glass)" stroke="#dee2e6" strokeWidth="2" />
      <rect x="4" y="10" width="92" height="6" rx="2" fill="#343a40" />
    </>
  ) },
  'r-guitar': { vb: '0 0 70 130', w: 58, el: (
    <>
      {shadow(35, 126, 20)}
      <g transform="rotate(-8 35 70)">
        <rect x="30" y="6" width="10" height="56" rx="2" fill="#5c3a17" />
        <rect x="27" y="0" width="16" height="12" rx="3" fill="#3b2410" />
        {[3, 7, 11].map((y) => <g key={y}><circle cx="25" cy={y} r="1.6" fill="url(#ha-metal)" /><circle cx="45" cy={y} r="1.6" fill="url(#ha-metal)" /></g>)}
        {[16, 24, 32, 40, 48].map((y) => <path key={y} d={`M30 ${y} h10`} stroke="#adb5bd" strokeWidth=".7" />)}
        <path d="M35 58 C14 56 10 78 20 88 C8 98 14 124 35 124 C56 124 62 98 50 88 C60 78 56 56 35 58 Z" fill="url(#ha-wood)" />
        <path d="M35 62 C20 61 16 78 24 87 C14 96 19 119 35 119" stroke="#5c3a17" strokeWidth="1.2" fill="none" opacity=".4" />
        <circle cx="35" cy="88" r="8" fill="#2b1a0b" />
        <rect x="27" y="106" width="16" height="4" rx="1" fill="#3b2410" />
        {[32, 34, 36, 38].map((x) => <path key={x} d={`M${x} 10 V106`} stroke="#e9ecef" strokeWidth=".45" />)}
        <ellipse cx="26" cy="72" rx="5" ry="9" fill={W} opacity=".2" />
      </g>
    </>
  ) },
  'r-tree': { vb: '0 0 90 130', w: 86, el: (
    <>
      {shadow(45, 126, 34)}
      <rect x="40" y="104" width="10" height="14" fill="#6e4520" />
      <path d="M45 8 L74 48 H60 L82 80 H66 L88 108 H2 L24 80 H8 L30 48 H16 Z" fill="#2b8a3e" />
      <path d="M45 8 L30 48 H16 Z M24 80 H8 L30 48 Z M24 80 L2 108 H22 Z" fill="#40c057" opacity=".6" />
      <path d="M22 46 Q45 56 68 44 M14 78 Q45 90 76 76 M8 104 Q45 116 82 104" stroke="#ffd43b" strokeWidth="1.5" fill="none" opacity=".8" />
      {[[30, 50, '#ff6b6b'], [58, 46, '#4dabf7'], [22, 82, '#ffd43b'], [46, 86, '#ff6b6b'], [70, 78, '#cc5de8'], [16, 104, '#4dabf7'], [40, 110, '#ffd43b'], [64, 108, '#ff6b6b'], [44, 30, '#cc5de8']].map(([x, y, c], i) => <circle key={i} cx={x as number} cy={y as number} r="3.5" fill={c as string} className="ha-blink" style={{ animationDelay: `${i * 0.3}s` }} />)}
      <path d="M45 0 l2.6 5.4 6 .8 -4.4 4.2 1 6 -5.2 -2.8 -5.2 2.8 1 -6 -4.4 -4.2 6 -.8 Z" fill="url(#ha-gold)" />
      <rect x="18" y="116" width="16" height="12" rx="1" fill="#e03131" /><path d="M26 116 v12 M18 122 h16" stroke="#ffd43b" strokeWidth="1.5" />
      <rect x="58" y="118" width="14" height="10" rx="1" fill="#1971c2" /><path d="M65 118 v10" stroke={W} strokeWidth="1.5" />
    </>
  ) },
  'r-suitcase': { vb: '0 0 80 110', w: 70, el: (
    <>
      {shadow(40, 106, 28)}
      <path d="M30 22 V10 Q30 4 36 4 H44 Q50 4 50 10 V22" stroke="#495057" strokeWidth="4" fill="none" />
      <rect x="10" y="20" width="60" height="80" rx="8" fill="#e8590c" />
      <rect x="10" y="20" width="60" height="80" rx="8" fill="url(#ha-glass)" />
      {[26, 40, 54].map((x) => <path key={x} d={`M${x} 24 V96`} stroke="#c2410c" strokeWidth="2" />)}
      <rect x="10" y="54" width="60" height="6" fill="#8c5a2b" /><rect x="36" y="52" width="8" height="10" rx="1" fill="url(#ha-gold)" />
      <circle cx="18" cy="102" r="4" fill="#212529" /><circle cx="62" cy="102" r="4" fill="#212529" />
      <rect x="44" y="30" width="18" height="12" rx="2" fill="#fff" transform="rotate(8 53 36)" /><path d="M47 34 h12 M47 37 h8" stroke="#868e96" strokeWidth="1" transform="rotate(8 53 36)" />
    </>
  ) },
  'r-toys': { vb: '0 0 80 100', w: 72, el: (
    <>
      {shadow(40, 96, 28)}
      <circle cx="22" cy="20" r="9" fill="url(#ha-bear)" /><circle cx="58" cy="20" r="9" fill="url(#ha-bear)" />
      <circle cx="22" cy="20" r="4.5" fill="#f1c27d" /><circle cx="58" cy="20" r="4.5" fill="#f1c27d" />
      <ellipse cx="40" cy="70" rx="24" ry="24" fill="url(#ha-bear)" />
      <ellipse cx="40" cy="74" rx="13" ry="14" fill="#f1c27d" />
      <circle cx="40" cy="34" r="20" fill="url(#ha-bear)" />
      <ellipse cx="40" cy="42" rx="9" ry="7" fill="#f1c27d" />
      <ellipse cx="40" cy="39" rx="3.4" ry="2.4" fill="#3b2410" /><path d="M40 41 v3 M36 45 q4 3 8 0" stroke="#3b2410" strokeWidth="1.2" fill="none" />
      <circle cx="32" cy="31" r="2.2" fill="#212529" /><circle cx="48" cy="31" r="2.2" fill="#212529" /><circle cx="31.3" cy="30.3" r=".7" fill={W} /><circle cx="47.3" cy="30.3" r=".7" fill={W} />
      <ellipse cx="18" cy="66" rx="7" ry="12" fill="url(#ha-bear)" transform="rotate(25 18 66)" /><ellipse cx="62" cy="66" rx="7" ry="12" fill="url(#ha-bear)" transform="rotate(-25 62 66)" />
      <ellipse cx="26" cy="90" rx="10" ry="7" fill="url(#ha-bear)" /><ellipse cx="54" cy="90" rx="10" ry="7" fill="url(#ha-bear)" />
      <path d="M30 54 l10 6 10 -6 -10 -3 Z" fill="#e03131" /><circle cx="40" cy="57" r="2.5" fill="#c92a2a" />
      {[[34, 68], [44, 78], [38, 86]].map(([x, y], i) => <path key={i} d={`M${x} ${y} l3 1`} stroke="#8c5a2b" strokeDasharray="1 1" />)}
    </>
  ) },
};

// ---------- Parete ----------
const ART: Record<string, Art> = {
  'a-window': { vb: '0 0 90 90', w: 86, el: (
    <>
      <rect x="10" y="8" width="70" height="66" rx="4" fill="url(#ha-sky)" className="ha-sky" />
      <circle cx="58" cy="26" r="9" fill="#ffe066" className="ha-sun" /><circle cx="58" cy="26" r="14" fill="#ffe066" opacity=".25" className="ha-sun" />
      <path d="M10 56 Q30 44 50 54 T80 50 V74 H10 Z" fill="#8ce99a" /><path d="M10 64 Q40 56 80 62 V74 H10 Z" fill="#51cf66" />
      <path d="M20 30 q4 -4 8 0 q4 -4 8 0" stroke={W} strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="10" y="8" width="70" height="66" rx="4" fill="url(#ha-glass)" />
      <rect x="8" y="6" width="74" height="70" rx="5" fill="none" stroke="#f8f9fa" strokeWidth="5" />
      <path d="M45 8 V74 M10 41 H80" stroke="#f8f9fa" strokeWidth="4" />
      <rect x="2" y="74" width="86" height="8" rx="2" fill="#f1f3f5" /><rect x="2" y="80" width="86" height="3" fill="#ced4da" />
      <path d="M4 2 Q14 40 6 80 L0 80 L0 2 Z" fill="#ff8787" /><path d="M86 2 Q76 40 84 80 L90 80 L90 2 Z" fill="#ff8787" />
      <path d="M2 2 Q10 40 4 80 M88 2 Q80 40 86 80" stroke="#c92a2a" strokeOpacity=".3" fill="none" />
      <rect x="0" y="0" width="90" height="4" rx="2" fill="#868e96" />
    </>
  ) },
  'a-frame': { vb: '0 0 90 72', w: 86, el: (
    <>
      <path d="M45 -8 L22 6 M45 -8 L68 6" stroke="#495057" strokeWidth="1" /><circle cx="45" cy="-8" r="2" fill="#495057" />
      <rect x="4" y="4" width="82" height="64" rx="3" fill="url(#ha-gold)" />
      <rect x="10" y="10" width="70" height="52" fill="#fff3bf" />
      <rect x="12" y="12" width="66" height="48" fill="#a5d8ff" />
      <circle cx="62" cy="24" r="6" fill="#ffa94d" />
      <path d="M12 46 L30 26 L44 40 L54 30 L78 52 V60 H12 Z" fill="#5c7cfa" /><path d="M30 26 L36 33 L24 33 Z M54 30 L59 35 L49 35 Z" fill={W} />
      <path d="M12 52 Q40 46 78 54 V60 H12 Z" fill="#69db7c" />
      <rect x="4" y="4" width="82" height="64" rx="3" fill="none" stroke="#c47f00" strokeWidth="1" />
      <rect x="8" y="8" width="74" height="56" fill="none" stroke="#e67700" strokeWidth="1" opacity=".6" />
      <path d="M12 12 L40 12 L12 40 Z" fill={W} opacity=".15" />
    </>
  ) },
  'a-clock': { vb: '0 0 70 110', w: 62, el: <Clock /> },
  'a-map': { vb: '0 0 100 72', w: 94, el: (
    <>
      <path d="M4 6 L34 2 L66 6 L96 2 V66 L66 70 L34 66 L4 70 Z" fill="#f4e4bc" />
      <path d="M34 2 V66 M66 6 V70" stroke="#c9a36a" strokeWidth="1" />
      <path d="M34 2 L66 6 V70 L34 66 Z" fill="#000" opacity=".05" />
      <path d="M12 18 q8 -6 16 0 q4 8 -2 14 q-6 4 -4 12 q-8 2 -10 -8 q-6 -6 0 -18 Z" fill="#8fbc6a" />
      <path d="M40 14 q10 -4 14 4 q-2 6 -8 6 q4 10 -2 20 q-6 -6 -4 -14 q-4 -6 0 -16 Z" fill="#8fbc6a" />
      <path d="M58 14 q14 -6 26 2 q6 8 -2 14 q-10 0 -14 6 q-6 -6 -10 -22 Z M74 44 q8 -2 10 6 q-4 6 -10 2 Z" fill="#8fbc6a" />
      <path d="M22 40 Q40 30 56 38 T80 36" stroke="#e03131" strokeWidth="1.2" strokeDasharray="3 2" fill="none" />
      <path d="M80 30 c0 -5 6 -5 6 0 c0 3 -3 6 -3 6 c0 0 -3 -3 -3 -6 Z" fill="#e03131" /><circle cx="83" cy="30" r="1.2" fill={W} />
      <circle cx="16" cy="58" r="6" fill="none" stroke="#8c5a2b" /><path d="M16 52 v12 M10 58 h12" stroke="#8c5a2b" strokeWidth=".8" />
      <circle cx="6" cy="8" r="2" fill="#e03131" /><circle cx="94" cy="5" r="2" fill="#1971c2" />
    </>
  ) },
  'a-trophy': { vb: '0 0 80 90', w: 72, el: (
    <>
      <rect x="4" y="78" width="72" height="7" rx="2" fill="url(#ha-wood)" /><path d="M10 85 l4 5 M66 85 l-4 5" stroke="#5c3a17" strokeWidth="3" />
      <rect x="26" y="66" width="28" height="12" rx="2" fill="#5c3a17" /><rect x="30" y="69" width="20" height="5" rx="1" fill="url(#ha-gold)" />
      <rect x="35" y="50" width="10" height="16" fill="url(#ha-gold)" />
      <path d="M20 8 H60 V22 Q60 50 40 52 Q20 50 20 22 Z" fill="url(#ha-gold)" />
      <path d="M20 14 Q6 14 8 26 Q10 36 22 36 M60 14 Q74 14 72 26 Q70 36 58 36" stroke="#f59f00" strokeWidth="4" fill="none" />
      <path d="M27 12 Q26 34 36 44" stroke={W} strokeWidth="3" opacity=".6" fill="none" strokeLinecap="round" />
      <path d="M40 18 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 Z" fill="#fff3bf" />
    </>
  ) },
  'a-heart': { vb: '0 0 90 80', w: 80, el: (
    <>
      <path d="M45 74 C12 54 2 34 10 18 C18 2 38 2 45 16 C52 2 72 2 80 18 C88 34 78 54 45 74 Z" fill="none" stroke="#c9a36a" strokeWidth="6" />
      {Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * Math.PI * 2; const x = 45 + 16 * Math.pow(Math.sin(t), 3) * 2; const y = 34 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 2.2; return <g key={i}><circle cx={x} cy={y} r="4.5" fill={['#ff8787', '#ffa8c5', '#fff', '#ffd43b'][i % 4]} /><circle cx={x - 1.2} cy={y - 1.2} r="1.2" fill={W} opacity=".7" /></g>; })}
      <path d="M45 74 C12 54 2 34 10 18" stroke="#8a5a1f" strokeWidth="1" fill="none" strokeDasharray="2 2" />
    </>
  ) },
};

function Clock() {
  const d = new Date();
  const h = ((d.getHours() % 12) + d.getMinutes() / 60) * 30, m = d.getMinutes() * 6;
  return (
    <>
      <path d="M8 22 Q8 4 35 4 Q62 4 62 22 V96 Q62 106 52 106 H18 Q8 106 8 96 Z" fill="url(#ha-wood-h)" />
      <rect x="18" y="52" width="34" height="46" rx="3" fill="#3b2410" />
      <g className="ha-pend"><path d="M35 52 V84" stroke="url(#ha-metal)" strokeWidth="1.5" /><circle cx="35" cy="88" r="6" fill="url(#ha-gold)" /></g>
      <rect x="18" y="52" width="34" height="46" rx="3" fill="url(#ha-glass)" />
      <circle cx="35" cy="26" r="18" fill="url(#ha-gold)" /><circle cx="35" cy="26" r="15" fill="#fffdf5" />
      {Array.from({ length: 12 }, (_, i) => <path key={i} d="M35 12.5 v2.5" stroke="#495057" strokeWidth={i % 3 ? 0.8 : 1.6} transform={`rotate(${i * 30} 35 26)`} />)}
      <path d="M35 26 V17" stroke="#212529" strokeWidth="2" strokeLinecap="round" transform={`rotate(${h} 35 26)`} />
      <path d="M35 26 V14" stroke="#495057" strokeWidth="1.3" strokeLinecap="round" transform={`rotate(${m} 35 26)`} />
      <circle cx="35" cy="26" r="1.6" fill="#212529" />
      <path d="M22 16 Q28 10 36 10" stroke={W} strokeWidth="2" opacity=".6" fill="none" strokeLinecap="round" />
    </>
  );
}

// ---------- Soffitto ----------
const CEIL: Record<string, Art> = {
  'c-bulb': { vb: '0 0 60 90', w: 52, el: (
    <>
      <ellipse cx="30" cy="66" rx="30" ry="24" fill="url(#ha-glow)" className="ha-glow" />
      <path d="M30 0 V44" stroke="#343a40" strokeWidth="1.5" />
      <rect x="25" y="42" width="10" height="10" rx="1.5" fill="url(#ha-metal)" /><path d="M25 45 h10 M25 48 h10" stroke="#495057" strokeWidth=".6" />
      <path d="M24 52 Q14 60 18 70 Q22 78 30 78 Q38 78 42 70 Q46 60 36 52 Z" fill="#fff9db" stroke="#ffe066" />
      <path d="M27 56 q3 6 0 12 M33 56 q-3 6 0 12" stroke="#f59f00" strokeWidth=".8" fill="none" />
      <ellipse cx="24" cy="62" rx="2.5" ry="5" fill={W} opacity=".8" />
    </>
  ) },
  'c-lights': { vb: '0 0 300 50', pv: '0 0 130 50', w: 330, el: (
    <>
      <path d="M0 6 Q75 40 150 10 T300 6" stroke="#2b8a3e" strokeWidth="1.5" fill="none" />
      {Array.from({ length: 13 }, (_, i) => { const x = 10 + i * 22.5; const t = x / 300; const y = 6 + Math.sin(t * Math.PI * 2) * -14 + 18 * Math.sin(t * Math.PI) * (t < 0.5 ? 1 : 0.2) + 4; const c = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#cc5de8'][i % 5]; return <g key={i} className="ha-blink" style={{ animationDelay: `${(i % 4) * 0.35}s` }}><rect x={x - 2} y={y - 2} width="4" height="4" fill="#495057" /><ellipse cx={x} cy={y + 6} rx="3.5" ry="5.5" fill={c} /><circle cx={x} cy={y + 6} r="9" fill={c} opacity=".25" /></g>; })}
    </>
  ) },
  'c-disco': { vb: '0 0 70 90', w: 62, el: (
    <>
      <path d="M35 0 V22" stroke="#495057" strokeWidth="1.5" />
      <g className="ha-spin-slow" style={{ transformOrigin: '35px 50px' }}>
        <circle cx="35" cy="50" r="26" fill="#343a40" />
        {Array.from({ length: 7 }, (_, r) => Array.from({ length: 9 }, (_, c) => { const y = 28 + r * 6.6, x = 11 + c * 6; const dx = x - 35, dy = y - 50 + 3; if (dx * dx + dy * dy > 26 * 26) return null; const k = (r * 3 + c * 7) % 6; const l = 55 + k * 7 - Math.abs(dx) * 0.6 - Math.max(0, dy) * 0.5; const hue = [210, 260, 190, 300, 220, 45][k]; return <rect key={`${r}-${c}`} x={x} y={y} width="5.2" height="5.4" rx=".6" fill={`hsl(${hue} ${k === 5 ? 80 : 30}% ${l}%)`} />; }))}
        <circle cx="35" cy="50" r="26" fill="url(#ha-glass)" />
      </g>
      {[[20, 38], [48, 56], [30, 64]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 5} L${x + 1.2} ${y - 1.2} L${x + 5} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 5} L${x - 1.2} ${y + 1.2} L${x - 5} ${y} L${x - 1.2} ${y - 1.2} Z`} fill={W} className="ha-blink" style={{ animationDelay: `${i * 0.5}s` }} />)}
    </>
  ) },
  'c-balloons': { vb: '0 0 110 100', w: 100, el: (
    <>
      {[[30, 36, '#ff6b6b', -8], [55, 28, '#4dabf7', 0], [80, 38, '#ffd43b', 8]].map(([x, y, c, r], i) => (
        <g key={i} className="ha-float" style={{ animationDelay: `${i * 0.6}s` }}>
          <path d={`M${x} ${(y as number) + 20} Q${(x as number) + 4} ${(y as number) + 40} ${55} 98`} stroke="#868e96" strokeWidth=".8" fill="none" />
          <ellipse cx={x as number} cy={y as number} rx="15" ry="19" fill={c as string} transform={`rotate(${r} ${x} ${y})`} />
          <path d={`M${(x as number) - 3} ${(y as number) + 18} l3 4 l3 -4 Z`} fill={c as string} />
          <ellipse cx={(x as number) - 6} cy={(y as number) - 8} rx="4" ry="6" fill={W} opacity=".55" transform={`rotate(-25 ${(x as number) - 6} ${(y as number) - 8})`} />
        </g>
      ))}
    </>
  ) },
  'c-rainbow': { vb: '0 0 160 80', w: 120, el: (
    <>
      {['#ff6b6b', '#ff922b', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].map((c, i) => <path key={c} d={`M${14 + i * 7} 72 A${66 - i * 7} ${62 - i * 7} 0 0 1 ${146 - i * 7} 72`} stroke={c} strokeWidth="7.5" fill="none" />)}
      <g fill="url(#ha-cloud)"><circle cx="16" cy="70" r="10" /><circle cx="28" cy="72" r="8" /><circle cx="6" cy="74" r="7" /><circle cx="144" cy="70" r="10" /><circle cx="132" cy="72" r="8" /><circle cx="154" cy="74" r="7" /></g>
    </>
  ) },
};

const ALL: Record<string, Art> = { ...PERCH, ...LEFT, ...RIGHT, ...ART, ...CEIL };

/** Disegno di un arredo; se non esiste, l'emoji di riserva. */
export function DecorArt({ id, fallback, width, className, style, preview }: { id: string; fallback?: string; width?: number; className?: string; style?: React.CSSProperties; preview?: boolean }) {
  const a = ALL[id];
  if (!a) return <span className={className} style={style}>{fallback}</span>;
  const vb = preview && a.pv ? a.pv : a.vb;
  const [, , vw, vh] = vb.split(' ').map(Number);
  const w = width ?? a.w;
  return (
    <svg className={`ha ${className ?? ''}`} viewBox={vb} width={w} height={(w * vh) / vw} style={style} aria-hidden>
      {DEFS}
      {a.el}
    </svg>
  );
}

export const hasArt = (id: string) => id in ALL;

/** Per il posto di Pippo: quanto sporge sotto le zampe (px) e se sta davanti a lui. */
export const PERCH_FIT: Record<string, { below: number; front?: boolean; swing?: boolean; dy?: number }> = {
  'p-perch': { below: 66 },
  'p-swing': { below: 40, swing: true },
  'p-nest': { below: 50, front: true, dy: 10 },
  'p-cloud': { below: 70 },
  'p-heart': { below: 64 },
};
export const artVb = (id: string) => (ALL[id]?.vb ?? '0 0 1 1').split(' ').map(Number);
