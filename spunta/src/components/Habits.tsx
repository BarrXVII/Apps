// Abitudini: spunta veloce in "Oggi", elenco con serie e calendario, scheda per crearle.
import { useState } from 'react';
import { addDays, fmtDay, today, weekday, WEEKDAYS_SHORT, type ISODate } from '../lib/dates';
import { daysLabel, HABIT_COLORS, HABIT_EMOJIS, isDone, isPlanned, MILESTONES, nextMilestone, rateOf, streakOf } from '../lib/habits';
import { CAPSULE_INFO } from '../lib/rewards';
import { archiveHabit, deleteHabit, saveHabit, toggleHabit, useStore } from '../lib/store';
import type { Habit } from '../lib/types';
import { confirmDialog, Sheet } from './Sheet';
import { play } from '../lib/feel';

function Flame({ n }: { n: number }) {
  return <span className={`flame ${n >= 7 ? 'hot' : ''} ${n === 0 ? 'cold' : ''}`}>🔥 <b className="num">{n}</b></span>;
}

/** Spunta di un'abitudine, con un piccolo scoppio. */
function Check({ h, d }: { h: Habit; d: ISODate }) {
  const done = isDone(h, d);
  return (
    <button
      className={`habit-check ${done ? 'on' : ''}`}
      style={{ ['--hc' as string]: h.color }}
      aria-pressed={done}
      aria-label={`${h.name}: ${done ? 'fatta' : 'da fare'}`}
      onClick={(e) => {
        e.stopPropagation();
        toggleHabit(h.id, d);
        play(done ? 'tick' : 'success');
      }}
    >
      {done ? '✓' : h.emoji}
    </button>
  );
}

/** In "Oggi": le abitudini previste per oggi. */
export function HabitsToday({ onOpen }: { onOpen: () => void }) {
  const s = useStore();
  const t = today();
  const list = s.habits.filter((h) => !h.archived && isPlanned(h, t));
  if (!s.habits.some((h) => !h.archived)) {
    return (
      <button className="card tight row" onClick={onOpen} style={{ textAlign: 'left' }}>
        <span style={{ fontSize: '1.6rem' }}>🔥</span>
        <span className="grow"><b>Crea un’abitudine</b><br /><span className="muted small">Fai serie di giorni di fila e vinci capsule ai traguardi</span></span>
      </button>
    );
  }
  return (
    <div className="habit-strip">
      {list.map((h) => {
        const st = streakOf(h, t);
        return (
          <div key={h.id} className={`habit-chip ${isDone(h, t) ? 'done' : ''}`} style={{ ['--hc' as string]: h.color }}>
            <Check h={h} d={t} />
            <span className="tiny" style={{ fontWeight: 700 }}>{h.name}</span>
            <Flame n={st.count} />
          </div>
        );
      })}
      {!list.length && <p className="muted small">Oggi nessuna abitudine in programma.</p>}
    </div>
  );
}

/** Calendario a quadretti delle ultime settimane. */
function Heat({ h, weeks = 15 }: { h: Habit; weeks?: number }) {
  const t = today();
  const end = addDays(t, 6 - weekday(t));
  const start = addDays(end, -(weeks * 7 - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(start, w * 7 + i)));
  return (
    <div className="heat" aria-label="Calendario delle ultime settimane">
      <div className="heat-days">{WEEKDAYS_SHORT.map((d, i) => <span key={i}>{i % 2 ? '' : d}</span>)}</div>
      {cols.map((col, i) => (
        <div key={i} className="heat-col">
          {col.map((d) => (
            <i key={d} title={fmtDay(d)} className={`${isDone(h, d) ? 'on' : ''} ${d > t ? 'future' : ''} ${!isPlanned(h, d) ? 'off' : ''} ${d === t ? 'today' : ''}`} style={{ ['--hc' as string]: h.color }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function HabitCard({ h, onEdit }: { h: Habit; onEdit: () => void }) {
  const t = today();
  const st = streakOf(h, t);
  const next = nextMilestone(st.count);
  const prev = [...MILESTONES].reverse().find((m) => m.days <= st.count)?.days ?? 0;
  const pct = next ? (st.count - prev) / (next.days - prev) : 1;
  const week = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  return (
    <div className="card col habit-card" style={{ ['--hc' as string]: h.color }}>
      <div className="row">
        <span className="habit-emo">{h.emoji}</span>
        <button className="grow col" style={{ gap: 0, textAlign: 'left' }} onClick={onEdit}>
          <b>{h.name}</b>
          <span className="tiny muted">{daysLabel(h.days)} · record {h.best} {h.best === 1 ? 'giorno' : 'giorni'} · {Math.round(rateOf(h, t) * 100)}% nell’ultimo mese</span>
        </button>
        <Flame n={st.count} />
      </div>
      <div className="habit-week">
        {week.map((d) => (
          <div key={d} className="col" style={{ alignItems: 'center', gap: 2 }}>
            <span className="tiny muted">{WEEKDAYS_SHORT[weekday(d)]}</span>
            {isPlanned(h, d) || isDone(h, d) ? <Check h={h} d={d} /> : <span className="habit-check rest" aria-label="Riposo">·</span>}
          </div>
        ))}
      </div>
      {next && (
        <div className="col" style={{ gap: 4 }}>
          <div className="row between tiny"><span className="muted">Prossimo traguardo: <b>{next.days} giorni di fila</b></span><span>{CAPSULE_INFO[next.capsule].emoji} +{next.xp} XP</span></div>
          <div className="progress thin"><i style={{ width: `${pct * 100}%`, background: h.color }} /></div>
        </div>
      )}
      <Heat h={h} />
    </div>
  );
}

/** Schermata delle abitudini (dentro "Da fare"). */
export function HabitsView() {
  const s = useStore();
  const [edit, setEdit] = useState<Habit | 'new' | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const active = s.habits.filter((h) => !h.archived);
  const archived = s.habits.filter((h) => h.archived);
  return (
    <>
      <div className="card col milestones">
        <b>🔥 Più giorni di fila, premi più rari</b>
        <div className="chips scroll">
          {MILESTONES.slice(0, 8).map((m) => <span key={m.days} className="chip">{m.days} gg {CAPSULE_INFO[m.capsule].emoji}</span>)}
        </div>
        <span className="tiny muted">I giorni che non hai previsto non spezzano la serie. Oggi hai tempo fino a mezzanotte.</span>
      </div>
      {active.map((h) => <HabitCard key={h.id} h={h} onEdit={() => setEdit(h)} />)}
      {!active.length && <div className="card empty"><div className="big">🌱</div><p>Nessuna abitudine. Inizia con una piccola: 10 minuti di lettura, niente dolci, palestra…</p></div>}
      <button className="btn primary block" onClick={() => setEdit('new')}>+ Nuova abitudine</button>
      {archived.length > 0 && <button className="link" onClick={() => setShowArchived(!showArchived)}>{showArchived ? 'Nascondi' : 'Mostra'} le abitudini in pausa ({archived.length})</button>}
      {showArchived && archived.map((h) => (
        <div key={h.id} className="card tight row">
          <span>{h.emoji}</span><span className="grow">{h.name} <span className="tiny muted">· record {h.best}</span></span>
          <button className="btn sm" onClick={() => archiveHabit(h.id, false)}>Riprendi</button>
        </div>
      ))}
      {edit && <HabitSheet h={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </>
  );
}

export const HABIT_IDEAS: { name: string; emoji: string }[] = [
  { name: 'Palestra', emoji: '🏋️' },
  { name: 'Leggere 10 minuti', emoji: '📖' },
  { name: 'Niente dolci', emoji: '🍬' },
  { name: 'Letto prima di mezzanotte', emoji: '🛏️' },
  { name: 'Filo interdentale', emoji: '🦷' },
  { name: 'Niente sigarette', emoji: '🚭' },
  { name: 'Meditare', emoji: '🧘' },
  { name: 'Niente social a letto', emoji: '📵' },
];

export function HabitSheet({ h, onClose }: { h?: Habit; onClose: () => void }) {
  const [name, setName] = useState(h?.name ?? '');
  const [emoji, setEmoji] = useState(h?.emoji ?? '💪');
  const [color, setColor] = useState(h?.color ?? HABIT_COLORS[0]);
  const [days, setDays] = useState<number[]>(h?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const save = () => {
    if (!name.trim() || !days.length) return;
    saveHabit({ id: h?.id, name: name.trim(), emoji, color, days });
    onClose();
  };
  return (
    <Sheet title={h ? 'Modifica abitudine' : 'Nuova abitudine'} onClose={onClose}>
      {!h && (
        <div className="chips scroll">
          {HABIT_IDEAS.map((x) => <button key={x.name} className="chip" onClick={() => { setName(x.name); setEmoji(x.emoji); }}>{x.emoji} {x.name}</button>)}
        </div>
      )}
      <label className="field">
        <span>Abitudine</span>
        <input className="input" value={name} maxLength={40} placeholder="Es. Palestra, niente dolci…" onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="field">
        <span>Icona</span>
        <div className="emoji-grid">{HABIT_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div>
      </div>
      <div className="field">
        <span>Colore</span>
        <div className="row wrap">{HABIT_COLORS.map((c) => <button key={c} className={`swatch ${color === c ? 'on' : ''}`} style={{ background: c }} aria-label={`Colore ${c}`} onClick={() => setColor(c)} />)}</div>
      </div>
      <div className="field">
        <span>In quali giorni? · {daysLabel(days) || 'scegli almeno un giorno'}</span>
        <div className="days-pick">
          {WEEKDAYS_SHORT.map((d, i) => (
            <button key={i} className={days.includes(i) ? 'on' : ''} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())}>{d}</button>
          ))}
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="chip" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>Ogni giorno</button>
          <button className="chip" onClick={() => setDays([0, 1, 2, 3, 4])}>Lun–ven</button>
          <button className="chip" onClick={() => setDays([0, 2, 4])}>3 volte</button>
        </div>
      </div>
      <button className="btn primary block" disabled={!name.trim() || !days.length} onClick={save}>{h ? 'Salva' : 'Crea abitudine'}</button>
      {h && (
        <div className="row">
          <button className="btn grow" onClick={() => { archiveHabit(h.id); onClose(); }}>Metti in pausa</button>
          <button className="btn danger grow" onClick={async () => { if (await confirmDialog(`Eliminare «${h.name}» e la sua serie?`, 'Elimina', true)) { deleteHabit(h.id); onClose(); } }}>Elimina</button>
        </div>
      )}
    </Sheet>
  );
}
