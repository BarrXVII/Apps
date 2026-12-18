// Obiettivi del giorno (passi, frutta e verdura, lettura…) e la finestra per impostarli.
import { useState } from 'react';
import { addGoal, deleteGoalDef, goalValue, saveGoalDef, setGoal, useStore } from '../lib/store';
import { MAIN_GOALS, type Goal } from '../lib/types';
import { Ring } from './Ring';
import { confirmDialog, Sheet, Switch } from './Sheet';
import { play } from '../lib/feel';

export const fmtGoal = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });

export function GoalTile({ g, onPlay }: { g: Goal; onPlay?: () => void }) {
  const s = useStore();
  const v = goalValue(s, g.id);
  const done = v >= g.target;
  return (
    <div className="card tight goal-tile">
      <button className="goal-main" onClick={onPlay} aria-label={`${g.name}: ${fmtGoal(v)} di ${fmtGoal(g.target)} ${g.unit}`}>
        <Ring value={v / g.target} size={58} stroke={7} colors={[g.color, g.color]}>
          <span style={{ fontSize: '1.4rem' }}>{done ? '✅' : g.emoji}</span>
        </Ring>
        <span className="grow" style={{ minWidth: 0 }}>
          <b className="goal-name">{g.name}</b>
          <span className="goal-val num">{fmtGoal(v)}</span>
          <span className="tiny muted goal-of">di {fmtGoal(g.target)} {g.unit}</span>
        </span>
      </button>
      <div className="goal-btns">
        {v > 0 && <button className="mini-btn" aria-label={`Togli ${g.step} ${g.unit}`} onClick={() => setGoal(g.id, v - g.step)}>−</button>}
        <button className="mini-btn plus" style={{ background: g.color }} aria-label={`Aggiungi ${g.step} ${g.unit}`} onClick={() => { addGoal(g.id, g.step); play(v + g.step >= g.target && !done ? 'success' : 'pop'); }}>+{fmtGoal(g.step)}</button>
      </div>
    </div>
  );
}

const EMOJIS = ['👟', '🥦', '🍎', '📖', '🤸', '🧘', '🎓', '🌳', '📵', '🏋️', '🚴', '🏊', '🎸', '✍️', '🧠', '💊', '🛌', '🧹', '🙏', '🎨', '🗣️', '🌞', '🥛', '☕'];
const COLORS = ['#ff922b', '#51cf66', '#845ef7', '#f06595', '#22b8cf', '#4c6ef5', '#40c057', '#868e96', '#fab005', '#e64980'];

export function GoalsSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [edit, setEdit] = useState<Goal | 'new' | null>(null);
  return (
    <Sheet title="Obiettivi del giorno" onClose={onClose}>
      <p className="small muted">Scegli quelli che vuoi seguire e scegli quanto fare ogni giorno. Ogni obiettivo raggiunto vale una capsula di bronzo; tutti insieme (acqua compresa), una d’argento.</p>
      <div className="col" style={{ gap: 0 }}>
        {[...s.core.goals].sort((a, b) => Number(MAIN_GOALS.includes(b.id)) - Number(MAIN_GOALS.includes(a.id)) || Number(b.on) - Number(a.on)).map((g) => (
          <div key={g.id} className="setting">
            <button className="row grow" style={{ textAlign: 'left' }} onClick={() => setEdit(g)}>
              <span className="goal-dot" style={{ background: `color-mix(in srgb, ${g.color} 22%, transparent)` }}>{g.emoji}</span>
              <span className="grow"><b>{g.name}</b><br /><span className="small muted num">{fmtGoal(g.target)} {g.unit} al giorno · modifica</span></span>
            </button>
            {MAIN_GOALS.includes(g.id)
              ? <span className="pill-main">Principale</span>
              : <Switch label={g.name} on={g.on} onChange={(on) => saveGoalDef({ ...g, on })} />}
          </div>
        ))}
      </div>
      <button className="btn block" onClick={() => setEdit('new')}>＋ Crea un obiettivo</button>
      <p className="tiny muted">Acqua e passi sono gli obiettivi principali, sempre attivi. I passi si contano con la camminata in tempo reale (posizione) o si segnano a mano.</p>
      {edit && <GoalEditor goal={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </Sheet>
  );
}

function GoalEditor({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const [name, setName] = useState(goal?.name ?? '');
  const [emoji, setEmoji] = useState(goal?.emoji ?? '🎯');
  const [unit, setUnit] = useState(goal?.unit ?? 'volte');
  const [target, setTarget] = useState(String(goal?.target ?? 1));
  const [step, setStep] = useState(String(goal?.step ?? 1));
  const [color, setColor] = useState(goal?.color ?? COLORS[0]);
  const t = Number(target.replace(',', '.'));
  const st = Number(step.replace(',', '.'));
  const ok = name.trim() && t > 0 && st > 0;
  return (
    <Sheet title={goal ? goal.name : 'Nuovo obiettivo'} onClose={onClose}>
      {!goal?.preset && (
        <>
          <label className="field"><span>Nome</span><input className="input" value={name} maxLength={30} placeholder="Es. Suonare la chitarra" onChange={(e) => setName(e.target.value)} /></label>
          <div className="emoji-grid">{EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div>
          <label className="field"><span>Unità</span><input className="input" value={unit} maxLength={12} placeholder="min, volte, pagine…" onChange={(e) => setUnit(e.target.value)} /></label>
        </>
      )}
      <div className="grid2">
        <label className="field"><span>Obiettivo al giorno ({unit})</span><input className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
        <label className="field"><span>Ogni tocco su “+” aggiunge</span><input className="input" inputMode="decimal" value={step} onChange={(e) => setStep(e.target.value)} /></label>
      </div>
      {goal?.id === 'steps' && (
        <div className="chips">{[5000, 6000, 8000, 10000, 12000, 15000].map((n) => <button key={n} className={`chip ${t === n ? 'on' : ''}`} onClick={() => setTarget(String(n))}>{n.toLocaleString('it-IT')}</button>)}</div>
      )}
      <div className="row wrap">{COLORS.map((c) => <button key={c} aria-label={`Colore ${c}`} onClick={() => setColor(c)} style={{ width: 34, height: 34, borderRadius: 12, background: c, outline: color === c ? '3px solid var(--text)' : 'none', outlineOffset: 2 }} />)}</div>
      <button className="btn primary block" disabled={!ok} onClick={() => {
        saveGoalDef({ ...(goal ?? { on: true }), id: goal?.id, name: name.trim(), emoji, unit: unit.trim() || 'volte', target: t, step: st, color, on: goal?.on ?? true });
        onClose();
      }}>{goal ? 'Salva' : 'Crea'}</button>
      {goal && !goal.preset && (
        <button className="btn danger block" onClick={async () => { if (await confirmDialog(`Eliminare l’obiettivo “${goal.name}”?`, 'Elimina', true)) { deleteGoalDef(goal.id); onClose(); } }}>Elimina</button>
      )}
    </Sheet>
  );
}
