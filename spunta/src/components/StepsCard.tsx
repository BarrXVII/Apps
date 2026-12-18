// Scheda dei passi in "Oggi": obiettivo principale, come l'acqua.
import { goalValue, useStore } from '../lib/store';
import { elapsedOf, useWalk } from '../lib/walk';
import { fmtClock } from '../games/Steps';
import { Ring } from './Ring';
import { useEffect, useState } from 'react';
import type { Nav } from '../App';

export function StepsCard({ nav }: { nav: Nav }) {
  const s = useStore();
  const w = useWalk();
  const g = s.core.goals.find((x) => x.id === 'steps')!;
  const v = goalValue(s, 'steps') + (w.steps - w.committed);
  const km = (v * s.core.settings.strideCm) / 100_000;
  const [, tick] = useState(0);
  useEffect(() => {
    if (w.status !== 'on') return;
    const i = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, [w.status]);
  return (
    <div className="card water-card steps-card">
      <Ring value={v / g.target} size={112} colors={['#ffd43b', '#ff922b']}>
        <div>
          <div style={{ fontSize: '1.6rem' }}>{v >= g.target ? '🏆' : w.status === 'on' ? '🚶' : '👟'}</div>
          <div className="num" style={{ fontWeight: 800, fontSize: '0.9rem' }}>{v.toLocaleString('it-IT')}</div>
        </div>
      </Ring>
      <div className="grow col">
        <h3>Passi</h3>
        <p className="muted small">
          {w.status !== 'idle'
            ? `${w.status === 'paused' ? 'In pausa' : 'Camminata in corso'} · ${fmtClock(elapsedOf(w))}`
            : v >= g.target ? 'Obiettivo raggiunto! 🎉' : `Mancano ${(g.target - v).toLocaleString('it-IT')} passi · ${km.toLocaleString('it-IT', { maximumFractionDigits: 1 })} km fatti`}
        </p>
        <div className="row">
          <button className="btn primary sm grow steps-go" onClick={() => nav.game('steps')}>{w.status === 'idle' ? '▶ Camminata' : '👟 Vai al tracker'}</button>
        </div>
      </div>
    </div>
  );
}

/** Pastiglia in alto mentre una camminata è in corso, in tutta l'app. */
export function WalkPill({ nav }: { nav: Nav }) {
  const w = useWalk();
  const [, tick] = useState(0);
  useEffect(() => {
    if (w.status !== 'on') return;
    const i = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, [w.status]);
  if (w.status === 'idle') return null;
  return (
    <button className={`walk-pill ${w.status}`} onClick={() => nav.game('steps')} aria-label="Camminata in corso: apri il tracker">
      <span className="dot" />{w.status === 'paused' ? '⏸' : '🚶'} {w.steps.toLocaleString('it-IT')} passi · {fmtClock(elapsedOf(w))}
    </button>
  );
}
