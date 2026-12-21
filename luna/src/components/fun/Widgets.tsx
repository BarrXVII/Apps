import { useState } from 'react';
import { celebrate } from '../../lib/motion';
import { HoroscopeWidget } from './Horoscope';
import { addDays, formatShort, fromISO, today } from '../../lib/dates';
import { moonPhase, quoteOfDay, streak, type WidgetId } from '../../lib/fun';
import { useFun } from './FunContext';

export function MoonWidget() {
  const { tip } = useFun();
  const m = moonPhase();
  return (
    <div className="card widget moon-widget">
      <div className="moon-row">
        <span className="moon-emoji" aria-hidden>{m.emoji}</span>
        <div>
          <span className="eyebrow">Luna di oggi</span>
          <strong className="block display">{m.name}</strong>
          <span className="small muted">{m.illumination}% illuminata · {m.text}</span>
        </div>
      </div>
      <blockquote className="quote">“{quoteOfDay()}”</blockquote>
      {tip && (
        <p className="small tip">
          <strong>{tip.title}:</strong> {tip.text}
        </p>
      )}
    </div>
  );
}

export function WaterWidget({ full = false }: { full?: boolean }) {
  const { fun, update } = useFun();
  const t = today();
  const n = fun.water[t] ?? 0;
  const set = (v: number) => {
    if (n < fun.waterGoal && v >= fun.waterGoal) celebrate('hearts');
    update((f) => ({ ...f, water: { ...f.water, [t]: Math.max(0, Math.min(30, v)) } }));
  };
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const st = streak((d) => (fun.water[d] ?? 0) >= fun.waterGoal);
  return (
    <div className="card widget">
      <div className="widget-head">
        <h3>💧 Acqua</h3>
        {st > 1 && <span className="tag soft">🔥 {st} giorni</span>}
      </div>
      <div className="glasses" role="group" aria-label="Bicchieri d'acqua">
        {Array.from({ length: Math.max(fun.waterGoal, n) }, (_, i) => (
          <button key={i} className={`glass ${i < n ? 'on' : ''}`} onClick={() => set(i < n ? i : i + 1)} aria-label={`${i + 1} bicchieri`}>
            <span />
          </button>
        ))}
      </div>
      <div className="water-row">
        <button className="icon-btn" onClick={() => set(n - 1)} aria-label="Togli un bicchiere">−</button>
        <strong className="display">{n}<small>/{fun.waterGoal} bicchieri</small></strong>
        <button className="icon-btn" onClick={() => set(n + 1)} aria-label="Aggiungi un bicchiere">+</button>
      </div>
      {n >= fun.waterGoal && <p className="center ok-text small">Obiettivo raggiunto! 🎉</p>}
      {full && (
        <>
          <div className="mini-bars">
            {days.map((d) => {
              const v = fun.water[d] ?? 0;
              return (
                <div key={d} className="mini-bar">
                  <i style={{ height: `${Math.min(100, (v / fun.waterGoal) * 100)}%` }} className={v >= fun.waterGoal ? 'ok' : ''} />
                  <span>{fromISO(d).toLocaleDateString('it-IT', { weekday: 'narrow' })}</span>
                </div>
              );
            })}
          </div>
          <div className="set-row">
            <span>Obiettivo giornaliero</span>
            <div className="stepper compact">
              <button onClick={() => update((f) => ({ ...f, waterGoal: Math.max(3, f.waterGoal - 1) }))}>−</button>
              <div className="stepper-value"><strong className="display">{fun.waterGoal}</strong></div>
              <button onClick={() => update((f) => ({ ...f, waterGoal: Math.min(20, f.waterGoal + 1) }))}>+</button>
            </div>
          </div>
          <p className="muted small">Un bicchiere ≈ 200 ml. Il fabbisogno cambia con caldo, sport, gravidanza e allattamento.</p>
        </>
      )}
    </div>
  );
}

const HABIT_EMOJIS = ['✨', '💊', '🚶‍♀️', '🧘', '🥦', '📵', '📖', '🛏️', '🍎', '🦷', '🧴', '☀️', '🎨', '🎵', '💌', '🪴'];

export function HabitsWidget({ full = false }: { full?: boolean }) {
  const { fun, update } = useFun();
  const t = today();
  const done = new Set(fun.habitLog[t] ?? []);
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('✨');
  const toggle = (id: string) =>
    update((f) => {
      const cur = new Set(f.habitLog[t] ?? []);
      if (cur.has(id)) cur.delete(id);
      else {
        cur.add(id);
        if (f.habits.every((h) => cur.has(h.id))) setTimeout(() => celebrate('stars'), 0);
      }
      return { ...f, habitLog: { ...f.habitLog, [t]: [...cur] } };
    });
  const add = () => {
    if (!label.trim()) return;
    update((f) => ({ ...f, habits: [...f.habits, { id: `h_${Date.now()}`, label: label.trim().slice(0, 30), emoji }] }));
    setLabel('');
  };
  return (
    <div className="card widget">
      <div className="widget-head">
        <h3>✅ Abitudini di oggi</h3>
        <span className="tag soft">{done.size}/{fun.habits.length}</span>
      </div>
      {fun.habits.map((h) => {
        const st = streak((d) => (fun.habitLog[d] ?? []).includes(h.id));
        return (
          <div key={h.id} className={`habit ${done.has(h.id) ? 'on' : ''}`}>
            <button className={`check-box ${done.has(h.id) ? 'on' : ''}`} onClick={() => toggle(h.id)} aria-label={h.label}>
              {done.has(h.id) ? '✓' : ''}
            </button>
            <span className="habit-label" onClick={() => toggle(h.id)}>{h.emoji} {h.label}</span>
            {st > 1 && <span className="small muted">🔥{st}</span>}
            {full && (
              <button className="btn link small-link" aria-label={`Elimina ${h.label}`} onClick={() => update((f) => ({ ...f, habits: f.habits.filter((x) => x.id !== h.id) }))}>
                ✕
              </button>
            )}
          </div>
        );
      })}
      {full && (
        <div className="habit-add">
          <div className="quick-emojis">
            {HABIT_EMOJIS.map((e) => (
              <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>
            ))}
          </div>
          <div className="weight-form">
            <input className="date-input" value={label} maxLength={30} placeholder="Nuova abitudine…" onChange={(e) => setLabel(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
            <button className="btn primary" onClick={add} disabled={!label.trim()}>Aggiungi</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function GratitudeWidget({ full = false }: { full?: boolean }) {
  const { fun, update } = useFun();
  const t = today();
  const items = fun.gratitude[t] ?? ['', '', ''];
  const [draft, setDraft] = useState<string[]>([0, 1, 2].map((i) => items[i] ?? ''));
  const save = (next: string[]) =>
    update((f) => {
      const g = { ...f.gratitude };
      if (next.some((x) => x.trim())) g[t] = next.map((x) => x.trim());
      else delete g[t];
      return { ...f, gratitude: g };
    });
  const past = Object.keys(fun.gratitude).filter((d) => d !== t).sort().reverse();
  return (
    <div className="card widget">
      <div className="widget-head">
        <h3>🌻 Tre cose belle di oggi</h3>
        {Object.keys(fun.gratitude).length > 1 && <span className="tag soft">{Object.keys(fun.gratitude).length} giorni</span>}
      </div>
      {draft.map((v, i) => (
        <input
          key={i}
          className="grat-input"
          value={v}
          maxLength={140}
          placeholder={['Una cosa che mi ha fatto sorridere…', 'Una persona a cui sono grata…', 'Una piccola cosa bella…'][i]}
          onChange={(e) => setDraft(draft.map((x, j) => (j === i ? e.target.value : x)))}
          onBlur={() => save(draft)}
        />
      ))}
      {full && past.length > 0 && (
        <div className="grat-archive">
          <h4>Archivio</h4>
          {past.slice(0, 60).map((d) => (
            <div key={d} className="grat-day">
              <span className="eyebrow">{formatShort(d)}</span>
              <ul>{fun.gratitude[d].filter(Boolean).map((x, i) => <li key={i}>{x}</li>)}</ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BreathingWidget() {
  const { openTool } = useFun();
  return (
    <button className="card widget breath-widget" onClick={() => openTool('breathing')}>
      <span className="breath-dot" aria-hidden />
      <span>
        <strong>🫧 Respira con me</strong>
        <span className="block small muted">Un minuto per calmare crampi, ansia o pensieri.</span>
      </span>
      <span className="cat-arrow" aria-hidden>›</span>
    </button>
  );
}

export function HomeWidgets() {
  const { fun } = useFun();
  if (!fun.homeWidgets.length) return null;
  const map: Record<WidgetId, () => React.ReactElement> = {
    moon: () => <MoonWidget />,
    horoscope: () => <HoroscopeWidget />,
    water: () => <WaterWidget />,
    habits: () => <HabitsWidget />,
    gratitude: () => <GratitudeWidget />,
    breathing: () => <BreathingWidget />,
  };
  return (
    <div className="home-widgets">
      {fun.homeWidgets.map((id) => (
        <div key={id}>{map[id]?.()}</div>
      ))}
    </div>
  );
}
