// Riempi il bicchiere: tieni premuto per versare, lascia sulla linea. Segna l'acqua bevuta.
import { useEffect, useRef, useState } from 'react';
import { addWater, useStore } from '../lib/store';
import { today } from '../lib/dates';
import { confetti, play } from '../lib/feel';

const CAP = 500; // ml del bicchiere disegnato

export default function Water() {
  const s = useStore();
  const target = Math.min(CAP, s.core.settings.glassMl);
  const [ml, setMl] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const d = s.days[today()]?.water ?? 0;

  useEffect(() => {
    if (!pouring) return;
    last.current = performance.now();
    const step = (t: number) => {
      const dt = t - last.current;
      last.current = t;
      setMl((m) => Math.min(CAP, m + dt * 0.16));
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [pouring]);

  const stop = () => {
    if (!pouring) return;
    setPouring(false);
    const amount = Math.round(ml / 10) * 10;
    if (amount < 20) return setMl(0);
    const err = Math.abs(amount - target) / target;
    addWater(amount);
    play('water');
    if (err <= 0.04) {
      setResult(`Perfetto! ${amount} ml 🎯`);
      confetti({ count: 80, colors: ['#74c0fc', '#339af0', '#a5d8ff', '#fff'] });
      play('success');
    } else if (amount >= CAP) setResult(`Trabocca! ${amount} ml segnati 💦`);
    else setResult(`${amount} ml segnati · ${err < 0.15 ? 'quasi sulla linea!' : 'la linea è a ' + target + ' ml'}`);
    setTimeout(() => {
      setMl(0);
      setResult(null);
    }, 1600);
  };

  return (
    <div className="stage">
      <p className="muted" style={{ textAlign: 'center' }}>Tieni premuto per versare e lascia sulla linea: segna quello che hai bevuto.</p>
      <div className="glass-wrap">
        <div className="stream" style={{ height: pouring ? 60 + (1 - ml / CAP) * 240 : 0 }} />
        <div className="glass">
          <div className="water" style={{ height: `${(ml / CAP) * 100}%` }} />
        </div>
        <div className="glass-line" style={{ bottom: `${(target / CAP) * 100}%` }}><span>{target} ml</span></div>
      </div>
      <div className="num" style={{ fontFamily: 'var(--display)', fontSize: '1.6rem', fontWeight: 800, minHeight: 40 }}>{result ?? `${Math.round(ml)} ml`}</div>
      <button
        className={`hold-btn ${pouring ? 'active' : ''}`}
        onPointerDown={(e) => { e.preventDefault(); if (!result) setPouring(true); }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        {pouring ? 'Versa…' : 'Tieni premuto'}
      </button>
      <p className="small muted">Oggi: <b className="num">{d} ml</b> di {s.core.settings.waterGoal}</p>
    </div>
  );
}
