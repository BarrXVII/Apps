import { useEffect, useRef, useState } from 'react';
import Shell from './Shell';

const PATTERNS = [
  { id: 'calm', name: 'Calma', desc: 'Inspira 4 · espira 6', steps: [['Inspira', 4], ['Espira', 6]] },
  { id: 'box', name: 'Quadrato', desc: '4 · 4 · 4 · 4', steps: [['Inspira', 4], ['Trattieni', 4], ['Espira', 4], ['Trattieni', 4]] },
  { id: '478', name: '4-7-8', desc: 'Per rilassarsi e dormire', steps: [['Inspira', 4], ['Trattieni', 7], ['Espira', 8]] },
] as const;
const DURATIONS = [1, 3, 5];

export default function Breathing({ onClose }: { onClose: () => void }) {
  const [pi, setPi] = useState(0);
  const [mins, setMins] = useState(1);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState('Pronta?');
  const [left, setLeft] = useState(0);
  const [done, setDone] = useState(false);
  const circle = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const steps = PATTERNS[pi].steps;
    const total = mins * 60_000;
    const t0 = performance.now();
    const cycle = steps.reduce((a, s) => a + s[1], 0) * 1000;
    let raf = 0;
    const tick = (now: number) => {
      const el = now - t0;
      if (el >= total) {
        setRunning(false);
        setDone(true);
        setLabel('Fatto 🤍');
        if (circle.current) circle.current.style.transform = 'scale(0.6)';
        return;
      }
      let t = el % cycle;
      let scale = 0.6;
      for (let i = 0; i < steps.length; i++) {
        const [name, sec] = steps[i];
        const ms = sec * 1000;
        if (t < ms) {
          const p = t / ms;
          const ease = 0.5 - Math.cos(Math.PI * p) / 2;
          const prevBig = steps.slice(0, i).filter((s) => s[0] === 'Inspira').length > steps.slice(0, i).filter((s) => s[0] === 'Espira').length;
          scale = name === 'Inspira' ? 0.6 + 0.4 * ease : name === 'Espira' ? 1 - 0.4 * ease : prevBig ? 1 : 0.6;
          setLabel(name);
          setLeft(Math.ceil((ms - t) / 1000));
          break;
        }
        t -= ms;
      }
      if (circle.current) circle.current.style.transform = `scale(${scale})`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, pi, mins]);

  return (
    <Shell title="Respirazione" onClose={onClose}>
      <div className="breath-stage">
        <div className="breath-circle" ref={circle} style={{ transform: 'scale(0.6)' }} />
        <div className="breath-text">
          <strong className="display">{label}</strong>
          {running && <span>{left}</span>}
        </div>
      </div>
      {!running ? (
        <>
          <div className="seg">
            {PATTERNS.map((p, i) => (
              <button key={p.id} className={pi === i ? 'on' : ''} onClick={() => setPi(i)}>{p.name}</button>
            ))}
          </div>
          <p className="center muted small">{PATTERNS[pi].desc}</p>
          <div className="seg small">
            {DURATIONS.map((d) => (
              <button key={d} className={mins === d ? 'on' : ''} onClick={() => setMins(d)}>{d} min</button>
            ))}
          </div>
          <button className="btn primary wide" onClick={() => { setDone(false); setRunning(true); }}>{done ? 'Ancora una volta' : 'Inizia'}</button>
        </>
      ) : (
        <button className="btn wide" onClick={() => { setRunning(false); setLabel('Pronta?'); if (circle.current) circle.current.style.transform = 'scale(0.6)'; }}>Ferma</button>
      )}
      <p className="muted small center">Respira con il naso, spalle morbide. Se ti gira la testa, torna a respirare normalmente.</p>
    </Shell>
  );
}
