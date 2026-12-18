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
};
