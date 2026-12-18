import { useState } from 'react';
import { addDays, fmtDay, today, type ISODate } from '../lib/dates';
import { CAPSULE_INFO, DIFFICULTY, ODDS } from '../lib/rewards';
import { deleteTask, saveTask, useStore } from '../lib/store';
import { CATEGORIES, isDoneOn, isOverdue, isRecurring, TASK_EMOJIS, tasksForDay } from '../lib/tasks';
import type { Difficulty, Repeat, Task } from '../lib/types';
import { TaskRow } from '../components/TaskRow';
import { confirmDialog, Seg, Sheet } from '../components/Sheet';
import { IconBack, IconNext, IconPlus } from '../components/Icons';
import type { Nav } from '../App';
import { HabitsView } from '../components/Habits';

type View = 'day' | 'all' | 'done' | 'habits';

export default function Tasks({ nav, initialView }: { nav: Nav; initialView?: string }) {
  const s = useStore();
  const [view, setView] = useState<View>((initialView as View) ?? 'day');
  const [day, setDay] = useState<ISODate>(today());
  const [cat, setCat] = useState<string>('');
  const t = today();

  const byCat = (x: Task) => !cat || x.category === cat;
  let content;
  if (view === 'habits') {
    content = <HabitsView />;
  } else if (view === 'day') {
    const list = tasksForDay(s.tasks, day).filter(byCat).sort((a, b) => Number(isDoneOn(a, day)) - Number(isDoneOn(b, day)));
    const done = list.filter((x) => isDoneOn(x, day)).length;
    content = (
      <>
        <div className="card tight period-nav">
          <button className="icon-btn" aria-label="Giorno prima" onClick={() => setDay(addDays(day, -1))}><IconBack /></button>
          <div style={{ textAlign: 'center' }}>
            <h3>{fmtDay(day)}</h3>
            <span className="muted small">{list.length ? `${done} su ${list.length} fatte` : 'Niente in programma'}</span>
          </div>
          <button className="icon-btn" aria-label="Giorno dopo" onClick={() => setDay(addDays(day, 1))}><IconNext /></button>
        </div>
        {list.length > 0 && <div className="progress"><i style={{ width: `${(done / list.length) * 100}%` }} /></div>}
        {list.map((x) => <TaskRow key={x.id} t={x} d={day} onOpen={() => nav.editTask(x.id)} />)}
        {list.length === 0 && (
          <div className="card empty"><div className="big">🧘</div><p>Giornata libera.</p></div>
        )}
      </>
    );
  } else if (view === 'all') {
    const active = s.tasks.filter((x) => !x.archived && byCat(x) && (isRecurring(x) || !x.doneDates.length));
    const groups: [string, Task[]][] = [
      ['Scadute', active.filter((x) => isOverdue(x, t))],
      ['Ogni giorno o settimana', active.filter(isRecurring)],
      ['Da fare', active.filter((x) => !isRecurring(x) && !isOverdue(x, t)).sort((a, b) => (a.due ?? '9') < (b.due ?? '9') ? -1 : 1)],
    ];
    content = (
      <>
        {groups.map(([title, list]) => list.length > 0 && (
          <div key={title} className="col">
            <div className="section-title"><h2>{title}</h2><span className="muted small">{list.length}</span></div>
            {list.map((x) => <TaskRow key={x.id} t={x} onOpen={() => nav.editTask(x.id)} />)}
          </div>
        ))}
        {active.length === 0 && <div className="card empty"><div className="big">📝</div><p>Ancora nessuna cosa da fare.</p></div>}
      </>
    );
  } else {
    const done = s.tasks
      .flatMap((x) => x.doneDates.map((d) => ({ x, d })))
      .filter(({ x }) => byCat(x))
      .sort((a, b) => (a.d < b.d ? 1 : -1))
      .slice(0, 80);
    content = done.length ? (
      <div className="card col" style={{ gap: 0 }}>
        {done.map(({ x, d }) => (
          <div key={x.id + d} className="tx">
            <div className="emo" style={{ background: 'var(--surface-2)' }}>{x.emoji}</div>
            <div className="grow"><div style={{ fontWeight: 700 }}>{x.title}</div><div className="muted tiny">{fmtDay(d)}</div></div>
            <span>{CAPSULE_INFO[DIFFICULTY[x.difficulty].capsule].emoji}</span>
          </div>
        ))}
      </div>
    ) : <div className="card empty"><div className="big">🏁</div><p>Qui compariranno le cose fatte.</p></div>;
  }

  return (
    <div className="screen">
      <div className="row between">
        <h1>Cose da fare</h1>
        <button className="btn primary sm" onClick={() => nav.newTask()}><IconPlus /> Nuova</button>
      </div>
      <Seg value={view} onChange={setView} options={[['day', 'Giorno'], ['all', 'Tutte'], ['done', 'Fatte'], ['habits', 'Abitudini']]} />
      {view !== 'habits' && <div className="chips scroll">
        <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>Tutte</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(cat === c.id ? '' : c.id)}>{c.emoji} {c.label}</button>
        ))}
      </div>}
      {content}
      <button className="card tight row" style={{ textAlign: 'left' }} onClick={() => nav.game('bubbles')}>
        <span style={{ fontSize: '1.8rem' }}>🫧</span>
        <span className="grow"><b>Scoppia le bolle</b><br /><span className="muted small">Spunta le cose di oggi giocando</span></span>
        <IconNext />
      </button>
    </div>
  );
}

const pct = (n: number) => (n ? `${n}%` : '–');

export function TaskSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const s = useStore();
  const existing = id ? s.tasks.find((x) => x.id === id) : undefined;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '✅');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'easy');
  const [category, setCategory] = useState(existing?.category ?? 'casa');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? { kind: 'none' });
  const [due, setDue] = useState(existing?.due ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const odds = ODDS[DIFFICULTY[difficulty].capsule];

  const save = () => {
    if (!title.trim()) return;
    saveTask({ id: existing?.id, title: title.trim(), emoji, difficulty, category, repeat, due: repeat.kind === 'none' && due ? due : undefined, note: note.trim() || undefined });
    onClose();
  };
  const weekly = repeat.kind === 'weekly' ? repeat.days : [];

  return (
    <Sheet title={existing ? 'Modifica' : 'Nuova cosa da fare'} onClose={onClose}>
      <label className="field">
        <span>Cosa devi fare?</span>
        <input className="input" autoFocus={!existing} value={title} maxLength={80} placeholder="Es. Lavatrice, chiamare la nonna…" onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
      </label>
      <div className="field">
        <span>Icona</span>
        <div className="emoji-grid">
          {TASK_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}
        </div>
      </div>
      <div className="field">
        <span>Difficoltà · più è difficile, più è rara la capsula</span>
        <div className="diff-pick">
          {(Object.keys(DIFFICULTY) as Difficulty[]).map((k) => (
            <button key={k} className={difficulty === k ? 'on' : ''} style={{ color: DIFFICULTY[k].color }} onClick={() => setDifficulty(k)}>
              <span className="cap">{CAPSULE_INFO[DIFFICULTY[k].capsule].emoji}</span>
              <span style={{ color: 'var(--text)' }}>{DIFFICULTY[k].label}</span>
              <span className="tiny muted">+{DIFFICULTY[k].xp} XP</span>
            </button>
          ))}
        </div>
        <p className="tiny muted">
          Capsula {CAPSULE_INFO[DIFFICULTY[difficulty].capsule].label.toLowerCase()}: comune {pct(odds.common)} · non comune {pct(odds.uncommon)} · raro {pct(odds.rare)} · epico {pct(odds.epic)} · leggendario {pct(odds.legendary)}
        </p>
      </div>
      <div className="field">
        <span>Categoria</span>
        <div className="chips">
          {CATEGORIES.map((c) => <button key={c.id} className={`chip ${category === c.id ? 'on' : ''}`} onClick={() => setCategory(c.id)}>{c.emoji} {c.label}</button>)}
        </div>
      </div>
      <div className="field">
        <span>Ripeti</span>
        <Seg
          value={repeat.kind}
          onChange={(k) => setRepeat(k === 'weekly' ? { kind: 'weekly', days: [0, 2, 4] } : ({ kind: k } as Repeat))}
          options={[['none', 'Una volta'], ['daily', 'Ogni giorno'], ['weekly', 'Alcuni giorni']]}
        />
        {repeat.kind === 'weekly' && (
          <div className="days-pick">
            {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((l, i) => (
              <button key={i} className={weekly.includes(i) ? 'on' : ''} aria-label={['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'][i]} aria-pressed={weekly.includes(i)}
                onClick={() => {
                  const next = weekly.includes(i) ? weekly.filter((x) => x !== i) : [...weekly, i];
                  if (next.length) setRepeat({ kind: 'weekly', days: next });
                }}>{l}</button>
            ))}
          </div>
        )}
        {repeat.kind === 'none' && (
          <label className="field">
            <span>Entro quando (facoltativo)</span>
            <input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </label>
        )}
      </div>
      <label className="field">
        <span>Note</span>
        <textarea className="input" value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button className="btn primary block" disabled={!title.trim()} onClick={save}>{existing ? 'Salva' : 'Aggiungi'}</button>
      {existing && (
        <button className="btn danger block" onClick={async () => {
          if (await confirmDialog(`Eliminare “${existing.title}”? Le capsule già ricevute restano tue.`, 'Elimina', true)) {
            deleteTask(existing.id);
            onClose();
          }
        }}>Elimina</button>
      )}
    </Sheet>
  );
}
