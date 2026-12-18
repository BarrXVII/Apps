// Palloncino: scegli un obiettivo e gonfialo. Ogni pompata aggiunge un pezzetto; a obiettivo raggiunto scoppia.
import { useState } from 'react';
import { addGoal, goalValue, useStore } from '../lib/store';
import { confetti, play } from '../lib/feel';
import { fmtGoal } from '../components/Goals';

export default function Balloon({ goalId }: { goalId?: string }) {
  const s = useStore();
  const goals = s.core.goals.filter((g) => g.on);
  const [sel, setSel] = useState(goalId && goals.some((g) => g.id === goalId) ? goalId : goals[0]?.id);
  const [pending, setPending] = useState(0);
  const [popped, setPopped] = useState(false);
  const g = goals.find((x) => x.id === sel);
  if (!g) return <div className="stage"><div style={{ fontSize: '4rem' }}>🎈</div><p>Accendi almeno un obiettivo da “Oggi → Obiettivi → Imposta”.</p></div>;
  const v = goalValue(s, g.id);
  const total = v + pending;
  const pct = Math.min(1.15, total / g.target);

  const pump = () => {
    if (popped) return;
    setPending((p) => p + g.step);
    play('tick');
    if ('vibrate' in navigator && s.core.settings.haptics) navigator.vibrate?.(10);
  };
  const commit = () => {
    if (!pending) return;
    const reached = v < g.target && total >= g.target;
    addGoal(g.id, pending);
    setPending(0);
    if (reached) {
      setPopped(true);
      play('legendary');
      confetti({ count: 160, colors: [g.color, '#fff', '#ffd43b'] });
      setTimeout(() => setPopped(false), 1600);
    } else play('success');
  };

  return (
    <div className="stage">
      <div className="chips" style={{ justifyContent: 'center' }}>
        {goals.map((x) => <button key={x.id} className={`chip ${x.id === sel ? 'on' : ''}`} onClick={() => { setSel(x.id); setPending(0); }}>{x.emoji} {x.name}</button>)}
      </div>
      <div className="balloon-wrap">
        {popped ? <div style={{ fontSize: '5rem' }}>💥</div> : (
          <>
            <div className="balloon" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, transparent 30%), ${g.color}`, transform: `scale(${0.35 + pct * 0.65})` }}>
              <span>{g.emoji}</span>
            </div>
            <div className="string" />
          </>
        )}
      </div>
      <div className="timer-big num" style={{ fontSize: '2.2rem' }}>{fmtGoal(total)} <span className="muted" style={{ fontSize: '1rem' }}>/ {fmtGoal(g.target)} {g.unit}</span></div>
      <div className="row" style={{ width: '100%' }}>
        <button className="btn" disabled={!pending} onClick={() => setPending((p) => Math.max(0, p - g.step))}>−</button>
        <button className="hold-btn" style={{ width: 96, height: 96, background: g.color, color: '#fff' }} onClick={pump}>Pompa<br />+{fmtGoal(g.step)}</button>
        <button className="btn primary grow" disabled={!pending} onClick={commit}>Segna +{fmtGoal(pending)}</button>
      </div>
    </div>
  );
}
