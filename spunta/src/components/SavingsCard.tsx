// La "carta" del salvadanaio: quanto hai messo da parte, nei colori del tema.
import { useEffect, useRef, useState } from 'react';
import { fmtMoney, parseAmount } from '../lib/money';
import { MAIN_JAR, setSavingsGoal, toast, useStore } from '../lib/store';
import type { Jar, Savings } from '../lib/types';
import { fromISO } from '../lib/dates';
import { play } from '../lib/feel';
import { Sheet } from './Sheet';

/** Il numero sale (o scende) piano fino al valore nuovo. */
function useCountUp(value: number, ms = 700) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === value || document.documentElement.dataset.anim !== 'on') {
      from.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = Math.round(a + (value - a) * (1 - Math.pow(1 - k, 3)));
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export const useJar = (jarId: string = MAIN_JAR): (Savings & Partial<Jar>) => {
  const s = useStore();
  return (jarId === MAIN_JAR ? s.core.savings : s.core.jars?.find((j) => j.id === jarId)) ?? s.core.savings;
};

export function SavingsCard({ jarId = MAIN_JAR }: { jarId?: string }) {
  const s = useStore();
  const sv = useJar(jarId);
  const shown = useCountUp(sv.balance);
  const [goalOpen, setGoalOpen] = useState(false);
  const [shine, setShine] = useState(0);
  const prev = useRef(sv.balance);
  useEffect(() => {
    if (sv.balance > prev.current) setShine((x) => x + 1);
    prev.current = sv.balance;
  }, [sv.balance]);

  const goal = sv.goal;
  const pct = goal ? Math.min(100, Math.round((sv.balance / goal.amount) * 100)) : 0;
  const since = sv.since ? fromISO(sv.since) : null;
  const deposits = sv.log.filter((x) => x.amount > 0).length;

  return (
    <>
      <div className="save-card" key={`${jarId}-${shine}`} role="group" aria-label={`${sv.name ?? 'Salvadanaio'}: ${fmtMoney(sv.balance)} messi da parte`}
        style={sv.colors ? { background: `linear-gradient(135deg, ${sv.colors[0]}, ${sv.colors[1]})`, boxShadow: `0 18px 40px -14px ${sv.colors[0]}b0` } : undefined}>
        <i className="sc-orb a" /><i className="sc-orb b" /><i className="sc-shine" />
        <div className="row between sc-top">
          <span className="sc-brand"><b>✓</b> Spunta</span>
          <span className="sc-kind">{sv.name ? `${sv.emoji} ${sv.name}` : 'Salvadanaio'}
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M8.5 6.5a8 8 0 0 1 0 11M12 4a11.5 11.5 0 0 1 0 16M15.5 1.5a15 15 0 0 1 0 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </span>
        </div>
        <div className="sc-chip" aria-hidden><i /><i /><i /></div>
        <div className="sc-label">Messi da parte</div>
        <div className="sc-balance num">{fmtMoney(shown)}</div>
        {goal ? (
          <button className="sc-goal" onClick={() => setGoalOpen(true)}>
            <span className="row between"><span>🎯 {goal.name}</span><span className="num">{pct}% di {fmtMoney(goal.amount, true)}</span></span>
            <span className="sc-bar"><i style={{ width: `${pct}%` }} /></span>
            <span className="sc-sub">{goal.reached || sv.balance >= goal.amount ? 'Obiettivo raggiunto! 🎉' : `Mancano ${fmtMoney(goal.amount - sv.balance)}`}</span>
          </button>
        ) : (
          <button className="sc-goal empty" onClick={() => setGoalOpen(true)}>🎯 Aggiungi un obiettivo di risparmio</button>
        )}
        <div className="row between sc-bottom">
          <span><small>Titolare</small>{(s.core.name || 'Tu').toUpperCase()}</span>
          <span><small>Versamenti</small>{deposits}</span>
          <span><small>Dal</small>{since ? `${String(since.getMonth() + 1).padStart(2, '0')}/${String(since.getFullYear()).slice(2)}` : '--/--'}</span>
        </div>
      </div>
      {goalOpen && <GoalSheet jarId={jarId} onClose={() => setGoalOpen(false)} />}
    </>
  );
}

function GoalSheet({ jarId, onClose }: { jarId: string; onClose: () => void }) {
  const g = useJar(jarId).goal;
  const [name, setName] = useState(g?.name ?? '');
  const [amount, setAmount] = useState(g ? String(g.amount / 100).replace('.', ',') : '');
  const cents = parseAmount(amount);
  return (
    <Sheet title="Obiettivo di risparmio" onClose={onClose}>
      <div className="col">
        <p className="small muted">Per cosa stai mettendo da parte? Quando lo raggiungi vinci una capsula d'oro.</p>
        <label className="field"><span>Nome</span><input className="input" value={name} maxLength={30} placeholder="Es. Viaggio a Parigi" onChange={(e) => setName(e.target.value)} /></label>
        <label className="field"><span>Quanto ti serve</span>
          <div className="input-euro"><input className="input num" inputMode="decimal" placeholder="Es. 1200" value={amount} onChange={(e) => setAmount(e.target.value)} /><span>€</span></div>
        </label>
        <button className="btn primary block" disabled={!name.trim() || !cents} onClick={() => { setSavingsGoal({ name: name.trim(), amount: cents! }, jarId); play('success'); toast('Obiettivo salvato', '🎯'); onClose(); }}>Salva</button>
        {g && <button className="btn ghost block" onClick={() => { setSavingsGoal(null, jarId); onClose(); }}>Togli l'obiettivo</button>}
      </div>
    </Sheet>
  );
}
