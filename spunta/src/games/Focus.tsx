// Focus: un timer stile pomodoro, mentre lavori cresce una piantina. Segna i minuti di concentrazione.
import { useEffect, useRef, useState } from 'react';
import { addMinutes, useStore } from '../lib/store';
import { today } from '../lib/dates';
import { confetti, play } from '../lib/feel';

const STAGES = ['🌰', '🌱', '🌿', '🪴', '🌳', '🌸'];

export default function Focus() {
  const s = useStore();
  const [len, setLen] = useState(25);
  const [end, setEnd] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [done, setDone] = useState(false);
  const started = useRef(0);
  const total = len * 60_000;

  useEffect(() => {
    if (!end) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [end]);

  useEffect(() => {
    if (end && now >= end) {
      setEnd(null);
      addMinutes('focusMin', len);
      setDone(true);
      play('success');
      confetti({ count: 120, colors: ['#69db7c', '#40c057', '#ffd43b', '#fff'] });
    }
  }, [now, end, len]);

  const left = end ? Math.max(0, end - now) : total;
  const pct = 1 - left / total;
  const stage = done ? STAGES.length - 1 : Math.min(STAGES.length - 2, Math.floor(pct * (STAGES.length - 1)));
  const mm = Math.floor(left / 60_000), ss = Math.floor((left % 60_000) / 1000);
  const todayMin = s.days[today()]?.focusMin ?? 0;

  return (
    <div className="stage">
      {!end && (
        <div className="chips">{[5, 15, 25, 45, 60].map((m) => <button key={m} className={`chip ${len === m ? 'on' : ''}`} onClick={() => { setLen(m); setDone(false); }}>{m} min</button>)}</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div className="plant" style={{ transform: `scale(${0.7 + pct * 0.5})` }}>{STAGES[stage]}</div>
        <div className="pot" />
      </div>
      <div className="timer-big">{mm}:{String(ss).padStart(2, '0')}</div>
      {end ? (
        <button className="btn ghost" onClick={() => {
          const m = Math.floor((Date.now() - started.current) / 60_000);
          setEnd(null);
          if (m > 0) addMinutes('focusMin', m);
          play('tick');
        }}>Mi fermo qui</button>
      ) : (
        <button className="btn primary" onClick={() => { started.current = Date.now(); setNow(Date.now()); setEnd(Date.now() + total); setDone(false); play('pop'); }}>
          {done ? 'Ancora una' : 'Inizia a concentrarti'}
        </button>
      )}
      <p className="small muted">{done ? `Pianta cresciuta! ${len} minuti segnati. ` : ''}Oggi: <b>{todayMin} min</b>{todayMin < 25 ? ' · a 25 minuti ricevi una capsula' : ''}</p>
    </div>
  );
}
