// Respira: respirazione guidata (4-4-4-4 o 4-7-8). Segna i minuti di pausa.
import { useEffect, useRef, useState } from 'react';
import { addMinutes } from '../lib/store';
import { play } from '../lib/feel';
import { Seg } from '../components/Sheet';

const PATTERNS = {
  box: { name: 'Quadrato', steps: [['Inspira', 4, 1.35], ['Trattieni', 4, 1.35], ['Espira', 4, 0.8], ['Trattieni', 4, 0.8]] as [string, number, number][] },
  calm: { name: '4-7-8', steps: [['Inspira', 4, 1.35], ['Trattieni', 7, 1.35], ['Espira', 8, 0.8]] as [string, number, number][] },
};

export default function Breathe() {
  const [kind, setKind] = useState<keyof typeof PATTERNS>('box');
  const [mins, setMins] = useState(2);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    if (!running) return;
    const steps = PATTERNS[kind].steps;
    let p = 0, l = steps[0][1], el = 0;
    setPhase(0); setLeft(l); setElapsed(0);
    play('tick');
    timer.current = setInterval(() => {
      el++;
      l--;
      if (l <= 0) {
        p = (p + 1) % steps.length;
        l = steps[p][1];
        setPhase(p);
        play('tick');
      }
      setLeft(l);
      setElapsed(el);
      if (el >= mins * 60) {
        clearInterval(timer.current);
        setRunning(false);
        addMinutes('breathMin', mins);
        setDone(true);
        play('success');
      }
    }, 1000);
    return () => clearInterval(timer.current);
  }, [running, kind, mins]);

  const steps = PATTERNS[kind].steps;
  const [label, dur, scale] = steps[phase];
  return (
    <div className="stage">
      {!running && (
        <>
          <Seg value={kind} onChange={setKind} options={[['box', 'Quadrato 4-4-4-4'], ['calm', 'Calma 4-7-8']]} />
          <div className="chips">{[1, 2, 3, 5].map((m) => <button key={m} className={`chip ${mins === m ? 'on' : ''}`} onClick={() => setMins(m)}>{m} min</button>)}</div>
        </>
      )}
      <div className="breath" style={{ transform: `scale(${running ? scale * 0.75 : 0.75})`, transitionDuration: `${running ? dur : 0.5}s` }}>
        {running ? <span style={{ transform: `scale(${1 / (scale * 0.75)})` }}>{label}<br /><span className="num">{left}</span></span> : done ? '🌿' : '🌬️'}
      </div>
      {running ? (
        <>
          <div className="num muted">{Math.floor((mins * 60 - elapsed) / 60)}:{String((mins * 60 - elapsed) % 60).padStart(2, '0')}</div>
          <button className="btn ghost" onClick={() => { setRunning(false); const m = Math.floor(elapsed / 60); if (m > 0) addMinutes('breathMin', m); }}>Basta così</button>
        </>
      ) : (
        <>
          {done && <p><b>Fatto. {mins} minuti di calma segnati.</b></p>}
          <button className="btn primary" onClick={() => { setDone(false); setRunning(true); }}>Inizia</button>
        </>
      )}
    </div>
  );
}
