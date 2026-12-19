// Capsula disegnata in SVG: calotta colorata in alto, metà chiara in basso, fascia con
// chiusura, simbolo del tipo (stella, due stelle, corona, gemma) e riflessi di luce.
import { useId, type CSSProperties } from 'react';
import { CAPSULE_INFO } from '../lib/rewards';
import type { Capsule } from '../lib/types';

const BOTTOM: Record<Capsule, [string, string]> = {
  bronze: ['#fff8f0', '#e9d6c4'],
  silver: ['#ffffff', '#d9dee8'],
  gold: ['#fffbea', '#f1dfa6'],
  diamond: ['#f6fbff', '#d3dcf7'],
};
const BAND: Record<Capsule, string> = { bronze: '#8a4a14', silver: '#6b7487', gold: '#b87900', diamond: '#5a3fd6' };

function Emblem({ kind }: { kind: Capsule }) {
  const fill = 'rgba(255,255,255,.92)';
  const star = (cx: number, cy: number, r: number) => {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`;
    });
    return <polygon points={pts.join(' ')} fill={fill} />;
  };
  if (kind === 'bronze') return star(50, 27, 10);
  if (kind === 'silver') return <>{star(41, 29, 8)}{star(59, 29, 8)}</>;
  if (kind === 'gold') return <path d="M37 35 L35 20 L43 27 L50 17 L57 27 L65 20 L63 35 Z" fill={fill} stroke="rgba(150,90,0,.35)" strokeWidth="1" strokeLinejoin="round" />;
  return (
    <g fill={fill} stroke="rgba(90,63,214,.45)" strokeWidth="0.9" strokeLinejoin="round">
      <path d="M40 22 L60 22 L66 28 L50 40 L34 28 Z" />
      <path d="M34 28 L66 28 M44 22 L41 28 L50 40 M56 22 L59 28 L50 40" fill="none" />
    </g>
  );
}

export function CapsuleBall({ kind, size = 48, rot = 0, half, className, style }: {
  kind: Capsule; size?: number; rot?: number; half?: 'top' | 'bottom'; className?: string; style?: CSSProperties;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [c1, c2] = CAPSULE_INFO[kind].colors;
  const [b1, b2] = BOTTOM[kind];
  const u = (n: string) => `url(#${n}${id})`;
  return (
    <svg className={`capball ${className ?? ''}`} width={size} height={size} viewBox="0 0 100 100" style={{ transform: rot ? `rotate(${rot}deg)` : undefined, ...style }} aria-hidden>
      <defs>
        <linearGradient id={`t${id}`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
        <linearGradient id={`b${id}`} x1="0.3" y1="0.5" x2="0.7" y2="1">
          <stop offset="0" stopColor={b1} />
          <stop offset="1" stopColor={b2} />
        </linearGradient>
        <radialGradient id={`s${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0.62" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.32" />
        </radialGradient>
        <radialGradient id={`h${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`c${id}`}><circle cx="50" cy="50" r="45" /></clipPath>
      </defs>
      <g clipPath={u('c')}>
        {half !== 'bottom' && (
          <>
            <path d="M5 50 A45 45 0 0 1 95 50 Z" fill={u('t')} />
            {kind === 'diamond' && <path d="M20 22 L50 50 L80 22 M5 50 L35 8 M95 50 L65 8" stroke="#fff" strokeOpacity="0.28" strokeWidth="1.2" fill="none" />}
            <Emblem kind={kind} />
          </>
        )}
        {half !== 'top' && <path d="M5 50 A45 45 0 0 0 95 50 Z" fill={u('b')} />}
        {!half && <circle cx="50" cy="50" r="45" fill={u('s')} />}
        {/* fascia di chiusura */}
        {half !== 'bottom' && <rect x="2" y="45" width="96" height="5" fill={BAND[kind]} opacity="0.85" />}
        {half !== 'top' && <rect x="2" y="50" width="96" height="4" fill="#000" opacity="0.12" />}
        {half !== 'bottom' && <rect x="2" y="45" width="96" height="1.4" fill="#fff" opacity="0.55" />}
      </g>
      {!half && (
        <>
          <rect x="43" y="43" width="14" height="13" rx="3.5" fill={BAND[kind]} />
          <rect x="45.5" y="45" width="9" height="4" rx="2" fill="#fff" opacity="0.6" />
        </>
      )}
      {half !== 'bottom' && (
        <>
          <ellipse cx="34" cy="24" rx="15" ry="9" fill={u('h')} transform="rotate(-28 34 24)" opacity="0.85" />
          <circle cx="27" cy="31" r="3" fill="#fff" opacity="0.9" />
        </>
      )}
      {half !== 'top' && <path d="M18 70 A38 38 0 0 0 82 70" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="1.2" />
    </svg>
  );
}
