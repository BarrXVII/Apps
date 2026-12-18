// Contapassi: imposta i passi di oggi girando le rotelle del contachilometri.
import { useRef, useState } from 'react';
import { goalValue, saveGoalDef, setGoal, useStore } from '../lib/store';
import { confetti, play } from '../lib/feel';
import { addDays, today, fmtDay } from '../lib/dates';

const DIGITS = 5;

function Wheel({ d, onChange, label }: { d: number; onChange: (v: number) => void; label: string }) {
  const start = useRef<number | null>(null);
  return (
    <div className="wheel" role="spinbutton" aria-label={label} aria-valuenow={d} tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'ArrowUp') onChange((d + 1) % 10); if (e.key === 'ArrowDown') onChange((d + 9) % 10); }}
      onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }}
      onPointerMove={(e) => {
        if (start.current === null) return;
        const dy = e.clientY - start.current;
        if (Math.abs(dy) > 22) { onChange((d + (dy < 0 ? 1 : 9)) % 10); start.current = e.clientY; play('tick'); }
      }}
      onPointerUp={() => (start.current = null)}>
      <button aria-label="Su" onClick={() => { onChange((d + 1) % 10); play('tick'); }}>▲</button>
      <div className="wheel-win">
        <span className="ghost">{(d + 1) % 10}</span>
        <span className="cur">{d}</span>
        <span className="ghost">{(d + 9) % 10}</span>
      </div>
      <button aria-label="Giù" onClick={() => { onChange((d + 9) % 10); play('tick'); }}>▼</button>
    </div>
  );
}

export default function Steps() {
  const s = useStore();
  const g = s.core.goals.find((x) => x.id === 'steps')!;
  const saved = goalValue(s, 'steps');
  const [value, setValue] = useState(saved);
  const [msg, setMsg] = useState<string | null>(null);
  const digits = String(Math.min(99999, value)).padStart(DIGITS, '0').split('').map(Number);
  const setDigit = (i: number, d: number) => {
    const arr = [...digits];
    arr[i] = d;
    setValue(Number(arr.join('')));
    setMsg(null);
  };
  const pct = Math.min(1, value / g.target);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const max = Math.max(g.target, ...week.map((d) => s.days[d]?.goals?.steps ?? 0));

  if (!g.on) {
    return (
      <div className="stage">
        <div style={{ fontSize: '4rem' }}>👟</div>
        <p>L’obiettivo dei passi è spento.</p>
        <button className="btn primary" onClick={() => saveGoalDef({ ...g, on: true })}>Accendilo</button>
      </div>
    );
  }
  return (
    <div className="stage">
      <p className="muted" style={{ textAlign: 'center' }}>Gira le rotelle (trascina o usa le frecce) fino ai passi che segna il telefono oggi.</p>
      <div className="track">
        <div className="track-fill" style={{ width: `${pct * 100}%` }} />
        <span className="runner" style={{ left: `calc(${pct * 100}% - ${pct * 34}px)` }}>{pct >= 1 ? '🏆' : '🏃'}</span>
        <span className="flag">🏁</span>
      </div>
      <div className="odometer">
        {digits.map((d, i) => <Wheel key={i} d={d} label={`Cifra ${i + 1}`} onChange={(v) => setDigit(i, v)} />)}
      </div>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {[500, 1000, 2000].map((n) => <button key={n} className="chip" onClick={() => { setValue(Math.min(99999, value + n)); setMsg(null); play('tick'); }}>+{n.toLocaleString('it-IT')}</button>)}
      </div>
      <p className="small muted">Obiettivo: <b>{g.target.toLocaleString('it-IT')}</b> passi · circa {(value * 0.00075).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km</p>
      <button className="btn primary block" disabled={value === saved} onClick={() => {
        setGoal('steps', value);
        play('success');
        if (value >= g.target && saved < g.target) confetti({ count: 140, colors: ['#ff922b', '#ffd43b', '#fff', '#69db7c'] });
        setMsg('Salvato ✓');
      }}>{msg ?? `Segna ${value.toLocaleString('it-IT')} passi`}</button>
      <div className="card col" style={{ width: '100%' }}>
        <h3>Ultimi 7 giorni</h3>
        <div className="chart" style={{ height: 110 }}>
          {week.map((d) => {
            const v = s.days[d]?.goals?.steps ?? 0;
            return (
              <div className="b" key={d}>
                <div className="bars"><i style={{ height: `${(v / max) * 100}%`, background: v >= g.target ? 'linear-gradient(180deg,#ffd43b,#ff922b)' : '#ffc078', width: '60%' }} /></div>
                <span className="lab">{fmtDay(d, false).slice(0, 6)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
