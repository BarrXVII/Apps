import { useState } from 'react';
import { IconSparkle } from '../components/Icons';
import type { CycleStats } from '../lib/cycle';
import { addDays, diffDays, formatShort } from '../lib/dates';
import { PHASES } from '../lib/phases';
import type { DayLog } from '../lib/types';
import MeasuresChart from '../components/MeasuresChart';
import { frequencies, type Insight } from '../lib/insights';

const CHART_H = 160;

function CycleChart({ stats }: { stats: CycleStats }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const data = stats.starts
    .slice(0, -1)
    .map((start, i) => ({ start, len: diffDays(start, stats.starts[i + 1]) }))
    .filter((d) => d.len >= 15 && d.len <= 90)
    .slice(-12);
  const max = Math.max(40, ...data.map((d) => d.len));
  const min = 0;
  const y = (v: number) => CHART_H - ((v - min) / (max - min)) * CHART_H;
  const n = data.length;
  const slot = 100 / Math.max(n, 1);

  if (n === 0) {
    return <p className="muted small">Registra almeno due cicli per vedere il grafico.</p>;
  }

  return (
    <>
      <div className="chart" role="img" aria-label={`Durata degli ultimi ${n} cicli`}>
        <div className="chart-plot" style={{ height: CHART_H }}>
          <div className="avg-line" style={{ top: y(stats.avgLength) }}>
            <span>media {stats.avgLength} gg</span>
          </div>
          {data.map((d, i) => (
            <div
              key={d.start}
              className="bar-slot"
              style={{ left: `${i * slot}%`, width: `${slot}%` }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover(hover === i ? null : i)}
            >
              <div className={`bar ${hover === i ? 'hl' : ''}`} style={{ height: CHART_H - y(d.len) }} />
              {hover === i && (
                <div className="tooltip">
                  <strong>{d.len} giorni</strong>
                  <span>{formatShort(d.start)} → {formatShort(addDays(d.start, d.len - 1))}</span>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="chart-x">
          {data.map((d, i) => (
            <span key={d.start} style={{ left: `${(i + 0.5) * slot}%` }}>
              {n <= 6 || i % 2 === n % 2 ? formatShort(d.start).split(' ')[1] : ''}
            </span>
          ))}
        </div>
      </div>
      <button className="btn link small-link" onClick={() => setTable(!table)}>
        {table ? 'Nascondi tabella' : 'Mostra come tabella'}
      </button>
      {table && (
        <table className="data-table">
          <thead>
            <tr><th>Inizio</th><th>Durata</th></tr>
          </thead>
          <tbody>
            {[...data].reverse().map((d) => (
              <tr key={d.start}><td>{formatShort(d.start)}</td><td>{d.len} giorni</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function StatsScreen({ stats, logs, insights }: { stats: CycleStats; logs: DayLog[]; insights: Insight[] }) {
  const freq = frequencies(logs, stats).slice(0, 8);
  const maxF = Math.max(1, ...freq.map((f) => f.days));
  const minLen = stats.usedLengths.length ? Math.min(...stats.usedLengths) : null;
  const maxLen = stats.usedLengths.length ? Math.max(...stats.usedLengths) : null;

  return (
    <div className="stats">
      <header className="top">
        <div>
          <span className="eyebrow">Analisi</span>
          <h1 className="display">Il tuo ciclo</h1>
        </div>
      </header>

      <div className="bento">
        <div className="tile tile-coral">
          <span className="tile-label">Ciclo medio</span>
          <strong className="tile-num display">{stats.avgLength}<small> gg</small></strong>
          <span className="tile-sub">{minLen !== null ? `da ${minLen} a ${maxLen} gg` : 'dalla tua stima iniziale'}</span>
          <span className="shape shape-circle" />
        </div>
        <div className="tile tile-peach">
          <span className="tile-label">Mestruazioni</span>
          <strong className="tile-num display">{stats.periodLength}<small> gg</small></strong>
          <span className="tile-sub">durata media</span>
        </div>
        <div className="tile tile-mint">
          <span className="tile-label">Regolarità</span>
          <strong className="tile-mid display">{stats.usedLengths.length < 2 ? '—' : stats.irregular ? 'Irregolare' : stats.spread <= 2 ? 'Regolare' : 'Variabile'}</strong>
          <span className="tile-sub">varia di ±{stats.spread} gg</span>
          <span className="shape shape-pill" />
        </div>
        <div className="tile tile-lilac">
          <span className="tile-label">Fase luteale</span>
          <strong className="tile-num display">{stats.lutealLength}<small> gg</small></strong>
          <span className="tile-sub">{stats.lutealFromData ? 'dai tuoi test LH' : 'stima standard'}</span>
          <span className="shape shape-star">✦</span>
        </div>
      </div>

      <div className="card">
        <h3>Durata dei cicli</h3>
        <CycleChart stats={stats} />
      </div>

      <MeasuresChart logs={logs} stats={stats} />

      <div className="card insight-card">
        <div className="insight-head">
          <IconSparkle />
          <strong>Schemi che Luna ha trovato</strong>
        </div>
        {insights.length === 0 ? (
          <p className="muted small">
            Annota i sintomi per almeno 2 cicli completi: Luna cercherà quelli che si ripetono, per esempio un mal di testa che arriva sempre qualche giorno prima del ciclo.
          </p>
        ) : (
          <ul className="insights">
            {insights.slice(0, 6).map((i) => (
              <li key={i.item.id}>
                <span className="ins-emoji">{i.item.emoji}</span>
                <span>
                  {i.text}
                  <span className="muted block small">in {i.cycles} cicli su {i.totalCycles}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <h3>Sintomi e umori più frequenti</h3>
        {freq.length === 0 ? (
          <p className="muted small">Ancora nessun dato: inizia ad annotare le tue giornate.</p>
        ) : (
          <ul className="freq">
            {freq.map((f) => (
              <li key={f.item.id}>
                <span className="freq-label">{f.item.emoji} {f.item.label}</span>
                <span className="freq-val">{f.days} {f.days === 1 ? 'giorno' : 'giorni'}</span>
                <span className="freq-bar"><i style={{ width: `${(f.days / maxF) * 100}%` }} /></span>
                <span className="freq-phase muted small">soprattutto: {PHASES[f.topPhase].name.toLowerCase()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
