// Cesto della frutta: tocca quello che hai mangiato e mettilo nel cesto. Segna le porzioni.
import { useState } from 'react';
import { addGoal, goalValue, saveGoalDef, useStore } from '../lib/store';
import { confetti, play } from '../lib/feel';
import { fmtGoal } from '../components/Goals';

const FOODS = ['🍎', '🍌', '🍊', '🍐', '🍇', '🍓', '🥝', '🍑', '🍒', '🍍', '🥕', '🥦', '🥬', '🍅', '🥒', '🫑', '🌽', '🍆', '🥗', '🫛'];

export default function Fruit() {
  const s = useStore();
  const g = s.core.goals.find((x) => x.id === 'fruit')!;
  const v = goalValue(s, 'fruit');
  const [basket, setBasket] = useState<string[]>([]);
  const [shake, setShake] = useState(0);

  if (!g.on) {
    return (
      <div className="stage">
        <div style={{ fontSize: '4rem' }}>🧺</div>
        <p>L’obiettivo di frutta e verdura è spento.</p>
        <button className="btn primary" onClick={() => saveGoalDef({ ...g, on: true })}>Accendilo</button>
      </div>
    );
  }

  const drop = (f: string, e: React.MouseEvent) => {
    const target = document.querySelector('.basket')?.getBoundingClientRect();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (target) {
      const el = document.createElement('div');
      el.className = 'flying';
      el.textContent = f;
      el.style.left = `${r.left + 6}px`;
      el.style.top = `${r.top}px`;
      document.body.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transform = `translate(${target.left + target.width / 2 - r.left - 20}px, ${target.top + 10 - r.top}px) rotate(200deg) scale(.8)`;
      });
      setTimeout(() => el.remove(), 520);
    }
    setTimeout(() => { setBasket((b) => [...b, f].slice(-12)); setShake((x) => x + 1); }, 420);
    play('pop');
  };

  const commit = () => {
    const before = v;
    addGoal('fruit', basket.length);
    play('success');
    if (before < g.target && before + basket.length >= g.target) confetti({ count: 120, colors: ['#51cf66', '#ff6b6b', '#ffd43b', '#ff922b'] });
    setBasket([]);
  };

  return (
    <div className="stage" style={{ justifyContent: 'flex-start' }}>
      <p className="muted" style={{ textAlign: 'center' }}>Tocca ogni porzione di frutta o verdura che hai mangiato: finisce nel cesto.</p>
      <div className="fruit-grid">
        {FOODS.map((f) => <button key={f} onClick={(e) => drop(f, e)} aria-label={`Aggiungi ${f}`}>{f}</button>)}
      </div>
      <div key={shake} className="basket bump" aria-label={`Nel cesto: ${basket.length}`}>
        <div className="basket-fruits">{basket.map((f, i) => <span key={i}>{f}</span>)}</div>
        <span className="basket-ico">🧺</span>
      </div>
      <p className="small muted">Oggi: <b className="num">{fmtGoal(v)}</b> di {fmtGoal(g.target)} porzioni{basket.length ? ` · nel cesto: ${basket.length}` : ''}</p>
      <div className="row" style={{ width: '100%' }}>
        <button className="btn" disabled={!basket.length} onClick={() => setBasket((b) => b.slice(0, -1))}>↩️</button>
        <button className="btn primary grow" disabled={!basket.length} onClick={commit}>Segna {basket.length || ''} {basket.length === 1 ? 'porzione' : 'porzioni'}</button>
      </div>
    </div>
  );
}
