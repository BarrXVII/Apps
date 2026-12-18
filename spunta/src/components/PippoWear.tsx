// Gli accessori di Pippo, disegnati sopra la calopsite (stesso spazio di 120×120).
import type { ReactElement } from 'react';

const HAT = 'translate(68 31) rotate(-8)';

export const WEAR_SVG: Record<string, () => ReactElement> = {
  cap: () => (
    <g transform={HAT}>
      <path d="M-16 1 C-16 -16 15 -16 16 1 Z" fill="#f03e3e" />
      <path d="M-6 -13 C-2 -8 -2 -2 -3 1" stroke="#c92a2a" strokeWidth="1.5" fill="none" />
      <path d="M12 -1 L31 1 C31 5 22 6 12 4 Z" fill="#c92a2a" />
      <circle cx="0" cy="-12.5" r="2" fill="#c92a2a" />
    </g>
  ),
  party: () => (
    <g transform={HAT}>
      <path d="M-11 1 L1 -30 L12 1 Z" fill="#7c5cff" />
      <path d="M-6 -12 L7 -12 M-8.5 -5 L10 -5 M-3 -20 L4 -20" stroke="#ffd43b" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="1" cy="-31" r="4.2" fill="#ff6fb1" />
    </g>
  ),
  beanie: () => (
    <g transform={HAT}>
      <path d="M-17 2 C-17 -19 17 -19 17 2 Z" fill="#22b8cf" />
      <path d="M-10 -10 L-10 0 M-3 -14 L-3 0 M4 -14 L4 0 M11 -10 L11 0" stroke="#1098ad" strokeWidth="1.6" />
      <rect x="-18.5" y="-2" width="37" height="7" rx="3.5" fill="#0c8599" />
      <circle cx="0" cy="-17" r="5.5" fill="#fff" />
    </g>
  ),
  flower: () => (
    <g transform="translate(58 33)">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.4" fill="#ffd8e8" transform={`rotate(${a})`} />)}
      <circle r="3.4" fill="#fab005" />
    </g>
  ),
  chef: () => (
    <g transform={HAT}>
      <rect x="-13" y="-8" width="26" height="9" rx="2" fill="#f1f3f5" stroke="#ced4da" />
      <circle cx="-9" cy="-14" r="8" fill="#fff" stroke="#dee2e6" />
      <circle cx="8" cy="-14" r="8" fill="#fff" stroke="#dee2e6" />
      <circle cx="0" cy="-20" r="9" fill="#fff" stroke="#dee2e6" />
    </g>
  ),
  wizard: () => (
    <g transform={HAT}>
      <ellipse cx="0" cy="0" rx="22" ry="4.5" fill="#3b2c85" />
      <path d="M-13 0 C-8 -14 -4 -30 9 -40 C6 -28 10 -14 13 0 Z" fill="#5f3dc4" />
      <path d="M-2 -14 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.7 -3.3 -1.9 -3.3 1.9 .8 -3.7 -2.8 -2.5 3.7 -.4 Z" fill="#ffd43b" />
      <circle cx="5" cy="-27" r="1.6" fill="#ffd43b" />
    </g>
  ),
  headphones: () => (
    <g>
      <path d="M54 50 C50 26 84 18 88 40" stroke="#343a40" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <ellipse cx="57" cy="50" rx="6" ry="8.5" fill="#ff6fb1" stroke="#343a40" strokeWidth="2" />
    </g>
  ),
  cowboy: () => (
    <g transform={HAT}>
      <path d="M-26 0 C-18 6 18 6 27 -2 C20 2 -18 2 -26 0 Z" fill="#8d5524" />
      <path d="M-13 1 C-14 -10 -10 -17 -4 -15 C-1 -12 1 -12 4 -15 C10 -17 14 -10 13 1 Z" fill="#a0652e" />
      <rect x="-13" y="-4" width="26" height="4" fill="#5c3a1a" />
    </g>
  ),
  crown: () => (
    <g transform={HAT}>
      <path d="M-14 1 L-15 -14 L-7 -6 L0 -17 L7 -6 L15 -14 L14 1 Z" fill="#fcc419" stroke="#e67700" strokeWidth="1.2" />
      <circle cx="0" cy="-5" r="2.4" fill="#f03e3e" />
      <circle cx="-8" cy="-3" r="1.6" fill="#4dabf7" />
      <circle cx="8" cy="-3" r="1.6" fill="#51cf66" />
    </g>
  ),
  sun: () => (
    <g>
      <path d="M58 42 L68 43" stroke="#212529" strokeWidth="2" />
      <path d="M67 40 L84 40 C84 47 80 50 75.5 50 C70 50 67 46 67 40 Z" fill="#212529" />
      <path d="M71 42 L75 42" stroke="#fff" strokeWidth="1.4" opacity=".6" strokeLinecap="round" />
    </g>
  ),
  round: () => (
    <g>
      <path d="M58 42 L68 43" stroke="#a0652e" strokeWidth="1.8" />
      <circle cx="74.5" cy="44" r="6.4" fill="#e7f5ff" fillOpacity=".35" stroke="#a0652e" strokeWidth="2" />
    </g>
  ),
  star: () => (
    <g>
      <path d="M58 42 L67 43" stroke="#e64980" strokeWidth="1.8" />
      <path d="M74.5 34.5 l2.6 5.8 6.2 .6 -4.7 4.2 1.4 6.1 -5.5 -3.2 -5.5 3.2 1.4 -6.1 -4.7 -4.2 6.2 -.6 Z" fill="#f783ac" stroke="#e64980" strokeWidth="1.3" />
      <circle cx="74.5" cy="44" r="2" fill="#1f2430" />
    </g>
  ),
  monocle: () => (
    <g>
      <circle cx="74.5" cy="44" r="6.4" fill="#fff" fillOpacity=".25" stroke="#fab005" strokeWidth="2" />
      <path d="M71 50 C68 56 70 62 66 66" stroke="#fab005" strokeWidth="1.2" fill="none" />
    </g>
  ),
  bow: () => (
    <g transform="translate(74 66) rotate(-10)">
      <path d="M0 0 L-9 -6 L-9 6 Z M0 0 L9 -6 L9 6 Z" fill="#f03e3e" />
      <circle r="2.6" fill="#c92a2a" />
    </g>
  ),
  scarf: () => (
    <g>
      <path d="M53 62 C62 70 76 70 84 61 L85 67 C77 76 60 76 52 68 Z" fill="#ff922b" />
      <path d="M57 68 L53 86 L60 87 L63 70 Z" fill="#fd7e14" />
      <path d="M54 80 L60 81 M55 75 L61 76" stroke="#fff" strokeWidth="1.4" opacity=".7" />
    </g>
  ),
  bandana: () => (
    <g>
      <path d="M55 63 C64 69 75 69 84 62 L72 82 Z" fill="#e03131" />
      <circle cx="66" cy="68" r="1.2" fill="#fff" /><circle cx="73" cy="70" r="1.2" fill="#fff" /><circle cx="71" cy="76" r="1.2" fill="#fff" /><circle cx="78" cy="66" r="1.2" fill="#fff" />
    </g>
  ),
  medal: () => (
    <g>
      <path d="M62 63 L70 79 M82 61 L74 79" stroke="#4c6ef5" strokeWidth="3.4" />
      <circle cx="72" cy="83" r="6" fill="#fcc419" stroke="#e67700" strokeWidth="1.2" />
      <path d="M72 79.5 l1 2.2 2.4 .3 -1.8 1.6 .5 2.3 -2.1 -1.2 -2.1 1.2 .5 -2.3 -1.8 -1.6 2.4 -.3 Z" fill="#e67700" />
    </g>
  ),
  chain: () => (
    <g>
      <path d="M55 63 C62 74 76 74 84 62" stroke="#fcc419" strokeWidth="2.4" fill="none" strokeDasharray="2.2 1.2" />
      <path d="M70 71 L73 77 L67 77 Z" fill="#fcc419" stroke="#e67700" strokeWidth=".8" />
    </g>
  ),
  // ---- nuovi ----
  santa: () => (
    <g transform={HAT}>
      <path d="M-15 0 C-12 -16 6 -22 14 -12 C19 -6 22 2 25 6 C18 0 12 -6 13 0 Z" fill="#e03131" />
      <rect x="-17" y="-3" width="32" height="7" rx="3.5" fill="#fff" />
      <circle cx="25" cy="7" r="4.5" fill="#fff" />
    </g>
  ),
  straw: () => (
    <g transform={HAT}>
      <ellipse cx="0" cy="0" rx="25" ry="5.5" fill="#f2c46d" />
      <path d="M-12 0 C-12 -14 12 -14 12 0 Z" fill="#e8b04e" />
      <rect x="-12" y="-5" width="24" height="4" fill="#e64980" />
      <path d="M-22 1 L22 1" stroke="#c9922f" strokeWidth=".8" opacity=".6" />
    </g>
  ),
  tophat: () => (
    <g transform={HAT}>
      <ellipse cx="0" cy="0" rx="18" ry="4" fill="#212529" />
      <rect x="-11" y="-24" width="22" height="24" rx="2" fill="#343a40" />
      <rect x="-11" y="-7" width="22" height="4.5" fill="#c92a2a" />
      <ellipse cx="0" cy="-24" rx="11" ry="2.5" fill="#495057" />
    </g>
  ),
  pirate: () => (
    <g transform={HAT}>
      <path d="M-24 2 C-18 -6 -10 -18 0 -18 C10 -18 18 -6 24 2 C12 -3 -12 -3 -24 2 Z" fill="#212529" />
      <circle cx="0" cy="-8" r="4" fill="#fff" />
      <path d="M-3 -4 L3 -2 M3 -4 L-3 -2" stroke="#fff" strokeWidth="1.4" />
      <path d="M-20 0 C-10 -4 10 -4 20 0" stroke="#fcc419" strokeWidth="1.4" fill="none" />
    </g>
  ),
  viking: () => (
    <g transform={HAT}>
      <path d="M-15 1 C-15 -17 15 -17 15 1 Z" fill="#adb5bd" />
      <rect x="-16" y="-3" width="32" height="5" rx="2" fill="#868e96" />
      <path d="M-14 -6 C-22 -10 -24 -20 -20 -28 C-18 -20 -14 -16 -10 -12 Z" fill="#fff4e6" stroke="#e8d5b5" />
      <path d="M14 -6 C22 -10 24 -20 20 -28 C18 -20 14 -16 10 -12 Z" fill="#fff4e6" stroke="#e8d5b5" />
      <circle cx="-8" cy="-1" r="1.2" fill="#495057" /><circle cx="0" cy="-1" r="1.2" fill="#495057" /><circle cx="8" cy="-1" r="1.2" fill="#495057" />
    </g>
  ),
  grad: () => (
    <g transform={HAT}>
      <path d="M-11 0 L-11 -7 L11 -7 L11 0 C6 3 -6 3 -11 0 Z" fill="#212529" />
      <path d="M-24 -10 L0 -18 L24 -10 L0 -2 Z" fill="#343a40" />
      <circle cx="0" cy="-10" r="1.6" fill="#fcc419" />
      <path d="M0 -10 L18 -6 L18 6" stroke="#fcc419" strokeWidth="1.5" fill="none" />
      <path d="M16 6 L20 6 L19 11 L17 11 Z" fill="#fcc419" />
    </g>
  ),
  halo: () => (
    <g transform="translate(70 22)">
      <ellipse rx="15" ry="4.5" fill="none" stroke="#ffd43b" strokeWidth="3.2" />
      <ellipse rx="15" ry="4.5" fill="none" stroke="#fff3bf" strokeWidth="1" />
    </g>
  ),
  tiara: () => (
    <g transform={HAT}>
      <path d="M-14 1 C-10 -4 -6 -6 -4 -8 L0 -16 L4 -8 C6 -6 10 -4 14 1 Z" fill="#e9ecef" stroke="#adb5bd" strokeWidth="1" />
      <circle cx="0" cy="-9" r="2.6" fill="#4dabf7" stroke="#fff" strokeWidth=".8" />
      <circle cx="-8" cy="-2" r="1.6" fill="#f783ac" /><circle cx="8" cy="-2" r="1.6" fill="#f783ac" />
    </g>
  ),
  bunny: () => (
    <g transform="translate(64 30) rotate(-12)">
      <ellipse cx="-6" cy="-12" rx="5" ry="14" fill="#f8f9fa" stroke="#dee2e6" />
      <ellipse cx="-6" cy="-12" rx="2.4" ry="10" fill="#ffc9de" />
      <ellipse cx="8" cy="-10" rx="5" ry="13" fill="#f8f9fa" stroke="#dee2e6" transform="rotate(16 8 -10)" />
      <ellipse cx="8" cy="-10" rx="2.4" ry="9" fill="#ffc9de" transform="rotate(16 8 -10)" />
    </g>
  ),
  heart: () => (
    <g>
      <path d="M58 42 L67 43" stroke="#e64980" strokeWidth="1.8" />
      <path d="M74.5 52 C66 46 66 38 70.5 37.5 C73 37.3 74.5 39.5 74.5 39.5 C74.5 39.5 76 37.3 78.5 37.5 C83 38 83 46 74.5 52 Z" fill="#f03e3e" fillOpacity=".85" stroke="#c92a2a" strokeWidth="1.2" />
    </g>
  ),
  ski: () => (
    <g>
      <path d="M52 42 C60 38 88 36 90 42" stroke="#212529" strokeWidth="3" fill="none" />
      <rect x="64" y="37" width="24" height="13" rx="6.5" fill="url(#ski-g)" stroke="#343a40" strokeWidth="1.5" />
      <defs><linearGradient id="ski-g" x1="0" x2="1"><stop offset="0" stopColor="#ff922b" /><stop offset=".5" stopColor="#f06595" /><stop offset="1" stopColor="#845ef7" /></linearGradient></defs>
      <path d="M68 40 L74 40" stroke="#fff" strokeWidth="1.4" opacity=".7" strokeLinecap="round" />
    </g>
  ),
  nerd: () => (
    <g>
      <path d="M58 42 L68 43" stroke="#212529" strokeWidth="2.4" />
      <rect x="67.5" y="38" width="14" height="12" rx="2" fill="#e7f5ff" fillOpacity=".35" stroke="#212529" strokeWidth="2.6" />
      <rect x="72" y="47" width="4" height="3" fill="#fff" />
    </g>
  ),
  vr: () => (
    <g>
      <path d="M54 44 C56 34 86 32 90 40" stroke="#495057" strokeWidth="3" fill="none" />
      <rect x="63" y="36" width="27" height="15" rx="5" fill="#212529" />
      <rect x="66" y="39" width="21" height="9" rx="3" fill="url(#vr-g)" />
      <defs><linearGradient id="vr-g" x1="0" x2="1"><stop offset="0" stopColor="#22b8cf" /><stop offset="1" stopColor="#be4bdb" /></linearGradient></defs>
    </g>
  ),
  bib: () => (
    <g>
      <path d="M55 62 C62 70 78 70 85 61 C86 76 80 86 70 86 C60 86 54 76 55 62 Z" fill="#fff" stroke="#dee2e6" />
      <path d="M58 70 C64 74 76 74 82 69" stroke="#74c0fc" strokeWidth="2" fill="none" strokeDasharray="3 2" />
      <circle cx="70" cy="78" r="3" fill="#ffd43b" />
    </g>
  ),
  bell: () => (
    <g>
      <path d="M55 63 C62 71 76 71 84 62" stroke="#e03131" strokeWidth="3.4" fill="none" />
      <circle cx="70" cy="74" r="5" fill="#fcc419" stroke="#e67700" strokeWidth="1.2" />
      <path d="M66 74 L74 74" stroke="#e67700" strokeWidth="1" />
      <circle cx="70" cy="77" r="1.2" fill="#5c3a1a" />
    </g>
  ),
  tie: () => (
    <g>
      <path d="M58 64 L70 69 L82 63" stroke="#f8f9fa" strokeWidth="3" fill="none" />
      <path d="M67 68 L73 68 L71.5 72 L68.5 72 Z" fill="#1c7ed6" />
      <path d="M68.5 72 L71.5 72 L74 88 L70 93 L66 88 Z" fill="#1971c2" />
      <path d="M67.5 78 L73 76 M67 84 L74 82" stroke="#ffd43b" strokeWidth="1.4" />
    </g>
  ),
  lei: () => (
    <g>
      {[[55, 63], [60, 68], [66, 71], [73, 71], [79, 67], [84, 62]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-2.6" rx="2" ry="3" fill={['#f06595', '#ffd43b', '#ff922b'][i % 3]} transform={`rotate(${a})`} />)}
          <circle r="1.2" fill="#fff" />
        </g>
      ))}
    </g>
  ),
  pearls: () => (
    <g>
      {Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (0.1 + (i / 10) * 0.8);
        return <circle key={i} cx={70 - Math.cos(a) * 15} cy={60 + Math.sin(a) * 10} r="2.3" fill="#fff" stroke="#dee2e6" strokeWidth=".6" />;
      })}
    </g>
  ),
  fan: () => (
    <g>
      <path d="M53 62 C62 70 76 70 84 61 L85 67 C77 76 60 76 52 68 Z" fill="#1c7ed6" />
      <path d="M58 66 L60 72 M64 68 L65 74 M70 69 L70 75 M76 68 L75 74 M81 65 L79 71" stroke="#fff" strokeWidth="2.4" />
      <path d="M57 68 L52 88 L60 89 L63 70 Z" fill="#1c7ed6" />
      <path d="M54 80 L61 81 M55 84 L60 85" stroke="#fff" strokeWidth="2" />
    </g>
  ),
  cape: () => (
    <g>
      <path d="M52 62 C44 74 38 90 32 104 L44 100 C46 86 50 74 56 66 Z" fill="#e03131" />
      <path d="M84 61 C90 72 94 86 96 100 L86 96 C86 84 84 74 80 66 Z" fill="#c92a2a" />
      <path d="M53 62 C60 69 79 69 85 60" stroke="#c92a2a" strokeWidth="3.4" fill="none" />
      <circle cx="70" cy="67" r="3" fill="#fcc419" />
    </g>
  ),
};
