import { phaseForDay, type Phase } from '../lib/cycle';
import { PHASES } from '../lib/phases';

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

/** Anello del ciclo: un arco arrotondato per fase, la finestra fertile all'esterno e il giorno corrente. */
export default function CycleRing(props: {
  cycleLength: number;
  periodLength: number;
  ovulationDay: number;
  day: number | null;
  children?: React.ReactNode;
}) {
  const { cycleLength, periodLength, ovulationDay, day } = props;
  const per = 360 / cycleLength;
  const p = { ovulationDay, periodLength };

  // Raggruppa i giorni consecutivi della stessa fase.
  const segs: { phase: Phase; from: number; to: number }[] = [];
  for (let d = 1; d <= cycleLength; d++) {
    const ph = phaseForDay(d, p);
    const last = segs[segs.length - 1];
    if (last && last.phase === ph) last.to = d;
    else segs.push({ phase: ph, from: d, to: d });
  }
  // Gap tra gli archi: compensa il cappuccio arrotondato.
  const capDeg = ((STROKE / 2) / (2 * Math.PI * R)) * 360;
  const gapDeg = capDeg + 2.5;
  const marker = day ? Math.min(day, cycleLength) : null;
  const fertileFrom = Math.max(1, ovulationDay - 5);
  const fertileTo = Math.min(cycleLength, ovulationDay + 1);

  return (
    <div className="ring-wrap">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring" role="img" aria-label="Anello del ciclo">
        <defs>
          <radialGradient id="ringDisc" cx="40%" cy="35%" r="70%">
            <stop offset="0%" style={{ stopColor: 'var(--ring-a)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--ring-b)' }} />
          </radialGradient>
        </defs>
        <circle cx={C} cy={C} r={R - STROKE / 2 - 10} fill="url(#ringDisc)" className="ring-disc" />
        {segs.map((s, i) => {
          const a0 = (s.from - 1) * per + gapDeg / 2;
          const a1 = s.to * per - gapDeg / 2;
          if (a1 <= a0) return null;
          return (
            <path
              key={s.phase + s.from}
              d={arc(a0, a1)}
              className="ring-seg"
              pathLength={1}
              style={{ animationDelay: `${i * 0.12}s` }}
              stroke={PHASES[s.phase].color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
            />
          );
        })}
        {/* Avanzamento: oscura leggermente i giorni futuri */}
        {marker !== null && marker < cycleLength && (
          <path
            d={arc(marker * per, 360 - 0.01)}
            stroke="var(--bg)"
            strokeOpacity={0.5}
            strokeWidth={STROKE + 2}
            fill="none"
          />
        )}
        <path
          d={arc((fertileFrom - 1) * per + 2, fertileTo * per - 2, R + STROKE / 2 + 12)}
          stroke="var(--c-fertile)"
          className="ring-fertile"
          strokeWidth={5}
          strokeLinecap="round"
          fill="none"
        />
        {(() => {
          const o = polar((ovulationDay - 0.5) * per, R + STROKE / 2 + 12);
          return <circle className="ring-fertile" cx={o.x} cy={o.y} r={7} fill="var(--c-fertile)" stroke="var(--bg)" strokeWidth={3} />;
        })()}
        {marker !== null &&
          (() => {
            const m = polar((marker - 0.5) * per);
            return (
              <g className="ring-knob">
                <circle cx={m.x} cy={m.y} r={STROKE / 2 + 7} fill="var(--ink)" />
                <circle cx={m.x} cy={m.y} r={STROKE / 2 - 1} fill="var(--card)" />
              </g>
            );
          })()}
      </svg>
      <div className="ring-center">{props.children}</div>
    </div>
  );
}
