import { useMemo, useState } from 'react';
import type { CycleStats, Phase } from '../lib/cycle';
import { formatShort, today, diffDays, addDays } from '../lib/dates';
import { MEASURES, SLEEP_QUALITY, averageByPhase, detectTempShift, fmt, measureDef, series, type MeasureKey } from '../lib/measures';
import { PHASES } from '../lib/phases';
import type { DayLog } from '../lib/types';

const W = 320;
const H = 150;
const PAD = { l: 34, r: 8, t: 10, b: 20 };
const PHASE_ORDER: Phase[] = ['menstrual', 'follicular', 'ovulatory', 'luteal'];
const dotColor = (p: Phase | null) => (p ? `var(--v-${p})` : 'var(--muted)');

/** Misure in Analisi: una linea per misura, punti colorati per fase del ciclo. */
export default function MeasuresChart({ logs, stats }: { logs: DayLog[]; stats: CycleStats }) {
  const available = MEASURES.filter((m) => logs.some((l) => l.measures?.[m.key] !== undefined));
  const [key, setKey] = useState<MeasureKey>(available[0]?.key ?? 'temp');
  const [days, setDays] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const t = today();
  const pts = useMemo(() => series(logs, key, stats, t, days), [logs, key, stats, t, days]);
  const shift = key === 'temp' ? detectTempShift(pts) : null;
  const avg = averageByPhase(pts);
  const def = measureDef(key);
  const sleepQ = logs.filter((l) => l.measures?.sleepQ && l.date >= addDays(t, -(days - 1))).map((l) => l.measures!.sleepQ!);

  if (!available.length) {
    return (
      <div className="card">
        <h3>📏 Misure</h3>
        <p className="muted small">Segna temperatura basale, peso, sonno o attività dalla sezione "Misure" del foglio Annota: qui vedrai i grafici, colorati per fase del ciclo.</p>
      </div>
    );
  }

  const vals = pts.map((p) => p.value);
  const pad = key === 'temp' ? 0.1 : key === 'weight' ? 0.5 : 0;
  let lo = Math.min(...vals, ...(shift ? [shift.coverLine] : [])) - pad;
  let hi = Math.max(...vals, ...(shift ? [shift.coverLine] : [])) + pad;
  if (key === 'sleep' || key === 'activity') lo = 0;
  if (hi - lo < (key === 'temp' ? 0.4 : 1)) hi = lo + (key === 'temp' ? 0.4 : 1);
  const x = (d: string) => PAD.l + ((diffDays(addDays(t, -(days - 1)), d)) / Math.max(1, days - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const hp = hover !== null ? pts[hover] : null;

  return (
    <div className="card chart-card">
      <h3>📏 Misure</h3>
      <div className="seg small">
        {available.map((m) => (
          <button key={m.key} className={key === m.key ? 'on' : ''} onClick={() => { setKey(m.key); setHover(null); }}>{m.emoji} {m.label.split(' ')[0]}</button>
        ))}
      </div>
      <div className="seg small mini">
        {[30, 90].map((d) => (
          <button key={d} className={days === d ? 'on' : ''} onClick={() => { setDays(d); setHover(null); }}>{d} giorni</button>
        ))}
      </div>
      {pts.length === 0 ? (
        <p className="muted small">Nessun valore negli ultimi {days} giorni.</p>
      ) : (
        <div className="m-chart">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${def.label} negli ultimi ${days} giorni`} onPointerLeave={() => setHover(null)}>
            {ticks.map((v) => (
              <g key={v}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="m-grid" />
                <text x={PAD.l - 6} y={y(v)} className="m-axis" textAnchor="end" dominantBaseline="middle">{fmt(key, Math.round(v * 100) / 100)}</text>
              </g>
            ))}
            <text x={PAD.l} y={H - 4} className="m-axis">{formatShort(addDays(t, -(days - 1)))}</text>
            <text x={W - PAD.r} y={H - 4} className="m-axis" textAnchor="end">oggi</text>
            {shift && (
              <g>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(shift.coverLine)} y2={y(shift.coverLine)} className="m-cover" />
                <line x1={x(shift.ovulation)} x2={x(shift.ovulation)} y1={PAD.t} y2={H - PAD.b} className="m-ovu" />
                <text x={x(shift.ovulation) + 4} y={PAD.t + 8} className="m-axis strong">ovulazione?</text>
              </g>
            )}
            <path d={path} className="m-line" />
            {pts.map((p, i) => (
              <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={hover === i ? 6 : 4} fill={dotColor(p.phase)} className="m-dot" />
            ))}
            {pts.map((p, i) => (
              <rect
                key={'h' + p.date}
                x={x(p.date) - 8}
                y={0}
                width={16}
                height={H}
                fill="transparent"
                onPointerEnter={() => setHover(i)}
                onClick={() => setHover(hover === i ? null : i)}
              />
            ))}
          </svg>
          {hp && (
            <div className="tooltip m-tip" style={{ left: `${(x(hp.date) / W) * 100}%` }}>
              <strong>{fmt(key, hp.value)} {def.unit}</strong>
              <span>{formatShort(hp.date)}{hp.phase ? ` · ${PHASES[hp.phase].name}` : ''}</span>
            </div>
          )}
        </div>
      )}
      <div className="legend m-legend">
        {PHASE_ORDER.map((p) => (
          <span key={p}><i style={{ background: dotColor(p) }} />{PHASES[p].name}</span>
        ))}
      </div>
      {shift && (
        <p className="small tip">
          🌡️ La temperatura è salita e rimasta alta dal {formatShort(shift.firstHigh)}: l'ovulazione è probabilmente avvenuta intorno al {formatShort(shift.ovulation)}. La linea tratteggiata è la "linea di copertura" ({fmt('temp', shift.coverLine)} °C).
        </p>
      )}
      {key === 'temp' && !shift && pts.length > 0 && (
        <p className="small muted">Misurala ogni mattina appena sveglia: dopo l'ovulazione sale di circa 0,2–0,5 °C e Luna lo segnala qui.</p>
      )}
      {Object.keys(avg).length > 0 && (
        <div className="m-avg">
          {PHASE_ORDER.filter((p) => avg[p] !== undefined).map((p) => (
            <div key={p}>
              <span className="small muted"><i style={{ background: dotColor(p) }} />{PHASES[p].name}</span>
              <strong className="display">{fmt(key, Math.round(avg[p]! * 100) / 100)}<small> {def.unit}</small></strong>
            </div>
          ))}
        </div>
      )}
      {key === 'sleep' && sleepQ.length > 0 && (
        <p className="small muted">Qualità media del sonno: {SLEEP_QUALITY[Math.round(sleepQ.reduce((a, b) => a + b, 0) / sleepQ.length) - 1].emoji} {SLEEP_QUALITY[Math.round(sleepQ.reduce((a, b) => a + b, 0) / sleepQ.length) - 1].label.toLowerCase()}</p>
      )}
      <button className="btn link small-link" onClick={() => setTable(!table)}>{table ? 'Nascondi tabella' : 'Mostra come tabella'}</button>
      {table && (
        <table className="data-table">
          <thead><tr><th>Giorno</th><th>{def.label}</th><th>Fase</th></tr></thead>
          <tbody>
            {[...pts].reverse().map((p) => (
              <tr key={p.date}><td>{formatShort(p.date)}</td><td>{fmt(key, p.value)} {def.unit}</td><td>{p.phase ? PHASES[p.phase].name : '—'}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
