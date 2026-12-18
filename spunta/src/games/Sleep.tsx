// Luna del sonno: trascina per dire quante ore hai dormito stanotte.
import { useState } from 'react';
import { setSleep, useStore } from '../lib/store';
import { addDays, fmtDay, today } from '../lib/dates';
import { play } from '../lib/feel';
import { SleepCycles } from '../components/SleepCycles';

export default function Sleep() {
  const s = useStore();
  const t = today();
  const [h, setH] = useState(s.days[t]?.sleepH ?? 7.5);
  const [saved, setSaved] = useState(false);
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const face = h < 5 ? '🥱' : h < 6.5 ? '😪' : h < 9 ? '😌' : '😴';
  return (
    <div className="stage">
      <div style={{ position: 'relative', width: 260, height: 180, borderRadius: 28, overflow: 'hidden', background: 'linear-gradient(180deg,#1b1446,#3b2d8f)' }}>
        {Array.from({ length: Math.round(h * 3) }, (_, i) => (
          <span key={i} style={{ position: 'absolute', left: `${(i * 37) % 95}%`, top: `${(i * 53) % 85}%`, fontSize: 10 + (i % 3) * 4, opacity: 0.85 }}>✦</span>
        ))}
        <span style={{ position: 'absolute', left: '50%', top: `${70 - (h / 12) * 50}%`, transform: 'translate(-50%,-50%)', fontSize: '4rem', transition: 'top .2s' }}>🌙</span>
      </div>
      <div className="timer-big">{Math.floor(h)}h{h % 1 ? ' 30' : ''} {face}</div>
      <input type="range" min={3} max={12} step={0.5} value={h} aria-label="Ore di sonno" onChange={(e) => { setH(Number(e.target.value)); setSaved(false); play('tick'); }} />
      <button className="btn primary block" onClick={() => { setSleep(h); setSaved(true); play('success'); }}>{saved ? 'Segnato ✓' : 'Segna il sonno di stanotte'}</button>
      <SleepCycles />
      <div className="card col" style={{ width: '100%' }}>
        <h3>Ultimi 7 giorni</h3>
        <div className="chart" style={{ height: 110 }}>
          {week.map((d) => {
            const v = d === t ? (saved ? h : s.days[d]?.sleepH ?? 0) : s.days[d]?.sleepH ?? 0;
            return (
              <div className="b" key={d}>
                <div className="bars"><i style={{ height: `${(v / 12) * 100}%`, background: 'linear-gradient(180deg,#9775fa,#5f3dc4)', width: '60%' }} /></div>
                <span className="lab">{fmtDay(d, false).slice(0, 6)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
