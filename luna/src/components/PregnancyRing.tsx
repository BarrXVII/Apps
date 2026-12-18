import { PREGNANCY_DAYS } from '../lib/pregnancy';

const SIZE = 320;
const C = SIZE / 2;
const R = 128;
const STROKE = 26;

function polar(angleDeg: number, r = R) {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}
function arc(start: number, end: number, r = R) {
  const s = polar(start, r);
  const e = polar(end, r);
  const large = end - start > 180 ? 1 : 0;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
}

// Trimestri in giorni: 0–90, 91–188, 189–280.
const TRI = [
  { from: 0, to: 13 * 7, color: 'var(--tri-1)' },
  { from: 13 * 7, to: 27 * 7, color: 'var(--tri-2)' },
  { from: 27 * 7, to: PREGNANCY_DAYS, color: 'var(--tri-3)' },
];

/** Anello della gravidanza: tre archi per i trimestri, la parte trascorsa piena e il segnaposto di oggi. */
export default function PregnancyRing({ gaDays, children }: { gaDays: number; children?: React.ReactNode }) {
  const per = 360 / PREGNANCY_DAYS;
  const capDeg = ((STROKE / 2) / (2 * Math.PI * R)) * 360;
  const gap = capDeg + 2.5;
  const pos = Math.min(gaDays, PREGNANCY_DAYS) * per;
  const knob = polar(Math.min(pos, 359.5));
  return (
    <div className="ring-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring" role="img" aria-label="Avanzamento della gravidanza">
        <defs>
          <radialGradient id="pregDisc" cx="40%" cy="35%" r="70%">
            <stop offset="0%" style={{ stopColor: 'var(--ring-a)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--ring-b)' }} />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R - STROKE / 2 - 10} fill="url(#pregDisc)" />
        {TRI.map((t, i) => {
          const a0 = t.from * per + gap;
          const a1 = t.to * per - gap;
          const filledTo = Math.min(a1, pos);
          return (
            <g key={i}>
              <path d={arc(a0, a1)} stroke={t.color} strokeWidth={STROKE} strokeLinecap="round" fill="none" opacity={0.3} />
              {filledTo > a0 && <path d={arc(a0, filledTo)} stroke={t.color} strokeWidth={STROKE} strokeLinecap="round" fill="none" />}
            </g>
          );
        })}
        {[1, 2, 3].map((n) => {
          const p = polar(((n === 1 ? 0 : TRI[n - 1].from) + (TRI[n - 1].to - (n === 1 ? 0 : TRI[n - 1].from)) / 2) * per, R + STROKE / 2 + 14);
          return (
            <text key={n} x={p.x} y={p.y} className="ring-tri-label" textAnchor="middle" dominantBaseline="middle">
              {n}°
            </text>
          );
        })}
        <g>
          <circle cx={knob.x} cy={knob.y} r={STROKE / 2 + 5} fill="var(--card)" />
          <circle cx={knob.x} cy={knob.y} r={STROKE / 2 - 3} fill="var(--accent)" />
        </g>
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}
