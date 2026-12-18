// Ruota dell'umore: trascina la manopola intorno al cerchio.
import { useRef, useState } from 'react';
import { setMood, useStore } from '../lib/store';
import { today } from '../lib/dates';
import { MOODS } from '../screens/Today';
import { play, confetti } from '../lib/feel';

const COLORS = ['#868e96', '#748ffc', '#ffd43b', '#69db7c', '#ff6fb1'];

export default function Mood() {
  const s = useStore();
  const rec = s.days[today()];
  const [angle, setAngle] = useState(() => ((rec?.mood ?? 3) - 1) * 45 - 90);
  const [note, setNote] = useState(rec?.moodNote ?? '');
  const [saved, setSaved] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const lastMood = useRef(0);
  // L'arco va da -90° (sinistra) a +90° (destra) passando per l'alto: 5 umori.
  const mood = Math.max(1, Math.min(5, Math.round((angle + 90) / 45) + 1));
  const m = MOODS[mood - 1];

  const move = (e: React.PointerEvent) => {
    if (!(e.buttons & 1) && e.type !== 'pointerdown') return;
    const r = ref.current!.getBoundingClientRect();
    let a = (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI + 90; // 0 = alto
    if (a > 180) a -= 360;
    a = Math.max(-90, Math.min(90, a));
    setAngle(a);
    const nm = Math.max(1, Math.min(5, Math.round((a + 90) / 45) + 1));
    if (nm !== lastMood.current) {
      lastMood.current = nm;
      play('tick');
    }
    setSaved(false);
  };

  const rad = ((angle - 90) * Math.PI) / 180;
  const R = 118;
  return (
    <div className="stage">
      <p className="muted">Gira la manopola fino a come ti senti.</p>
      <div className="dial" ref={ref} onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); move(e); }} onPointerMove={move}
        style={{ background: `conic-gradient(from -90deg, ${COLORS.join(', ')} 50%, transparent 50%)` }}>
        <div className="face" style={{ background: `color-mix(in srgb, ${COLORS[mood - 1]} 25%, var(--surface-solid))` }}>{m.e}</div>
        <div className="knob" style={{ left: 140 + Math.cos(rad) * R, top: 140 + Math.sin(rad) * R }}>●</div>
      </div>
      <h2>{m.l}</h2>
      <textarea className="input" placeholder="Vuoi scrivere perché? (facoltativo)" value={note} maxLength={300} onChange={(e) => { setNote(e.target.value); setSaved(false); }} />
      <button className="btn primary block" onClick={() => { setMood(mood, note); setSaved(true); play('success'); if (mood >= 4) confetti({ count: 50 }); }}>{saved ? 'Salvato ✓' : 'Segna l’umore di oggi'}</button>
    </div>
  );
}
