import { useState } from 'react';
import { addDays, addMonths, fmtDay, fmtMonth, monthKey, today, WEEKDAYS_SHORT, type ISODate } from '../lib/dates';
import { CAPSULE_INFO, DIFFICULTY, ODDS } from '../lib/rewards';
import { deleteTask, saveTask, toast, updateSettings, useStore } from '../lib/store';
import { byTime, CATEGORIES, isDoneOn, isOverdue, isRecurring, monthGrid, TASK_EMOJIS, tasksOnDate } from '../lib/tasks';
import { deliverReminder, exportAllReminders, REMIND_OPTIONS, SHORTCUT_NAME } from '../lib/remind';
import { askNotifications } from '../lib/reminders';
import { isPast, packedCount } from '../lib/trips';
import { expiringSoon } from '../lib/pantry';
import { maintDue } from '../lib/maint';
import type { Difficulty, Repeat, Task } from '../lib/types';
import { TaskRow } from '../components/TaskRow';
import { confirmDialog, Seg, Sheet } from '../components/Sheet';
import { IconBack, IconNext, IconPlus } from '../components/Icons';
import type { Nav } from '../App';
import { HabitsView } from '../components/Habits';

type View = 'cal' | 'all' | 'done' | 'habits';

export default function Tasks({ nav, initialView }: { nav: Nav; initialView?: string }) {
  const s = useStore();
  const [view, setView] = useState<View>(initialView === 'habits' || initialView === 'all' || initialView === 'done' ? initialView : 'cal');
  const [day, setDay] = useState<ISODate>(today());
  const [month, setMonth] = useState(monthKey(today()));
  const [cat, setCat] = useState<string>('');
  const t = today();

  const soon = s.trips.filter((x) => !isPast(x, t)).sort((a, b) => ((a.from ?? '9') < (b.from ?? '9') ? -1 : 1))[0];
  const food = expiringSoon(s.pantry, t, 2).length;
  const maint = maintDue(s.maint, t).length;
  const byCat = (x: Task) => !cat || x.category === cat;
  const open = (x: Task) => nav.editTask(x.id);
  let content;
  if (view === 'habits') {
    content = <HabitsView />;
  } else if (view === 'cal') {
    const tasks = s.tasks.filter(byCat);
    const grid = monthGrid(month);
    const onDay = (d: ISODate) => tasksOnDate(tasks, d);
    const overdue = day === t ? tasks.filter((x) => !x.archived && isOverdue(x, t)) : [];
    const list = [...overdue, ...onDay(day).sort(byTime)].sort((a, b) => Number(isDoneOn(a, day)) - Number(isDoneOn(b, day)));
    const undated = tasks.filter((x) => !x.archived && !isRecurring(x) && !x.due && !x.doneDates.length);
    const done = list.filter((x) => isDoneOn(x, day)).length;
    const pick = (d: ISODate) => { setDay(d); if (monthKey(d) !== month) setMonth(monthKey(d)); };
    content = (
      <>
        <div className="card cal">
          <div className="period-nav">
            <button className="icon-btn" aria-label="Mese prima" onClick={() => setMonth(addMonths(month, -1))}><IconBack /></button>
            <h3>{fmtMonth(month)}</h3>
            <button className="icon-btn" aria-label="Mese dopo" onClick={() => setMonth(addMonths(month, 1))}><IconNext /></button>
          </div>
          <div className="cal-grid">
            {WEEKDAYS_SHORT.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
            {grid.map((d, i) => {
              if (!d) return <span key={i} />;
              const items = onDay(d);
              const left = items.filter((x) => !isDoneOn(x, d)).length;
              const late = d === t && tasks.some((x) => !x.archived && isOverdue(x, t));
              return (
                <button key={d} className={`cal-day ${d === day ? 'on' : ''} ${d === t ? 'today' : ''} ${d < t ? 'past' : ''}`} onClick={() => pick(d)} aria-label={`${fmtDay(d)}: ${items.length ? `${items.length} cose` : 'niente'}`}>
                  <b>{Number(d.slice(8))}</b>
                  <span className="cal-dots">
                    {items.slice(0, 3).map((x) => <i key={x.id} className={isDoneOn(x, d) ? 'ok' : ''} style={{ background: isDoneOn(x, d) ? undefined : DIFFICULTY[x.difficulty].color }} />)}
                    {late && <i className="late" />}
                  </span>
                  {left > 3 && <small>+{left - 3}</small>}
                </button>
              );
            })}
          </div>
          {(month !== monthKey(t) || day !== t) && <button className="link small" onClick={() => { setMonth(monthKey(t)); setDay(t); }}>Torna a oggi</button>}
        </div>
        <div className="section-title">
          <h2 style={{ textTransform: 'capitalize' }}>{day === t ? 'Oggi' : day === addDays(t, 1) ? 'Domani' : fmtDay(day)}</h2>
          <button className="btn sm" onClick={() => nav.newTask(day >= t ? day : undefined)}><IconPlus /> In questo giorno</button>
        </div>
        {list.length > 0 && <div className="progress"><i style={{ width: `${(done / list.length) * 100}%` }} /></div>}
        {list.map((x) => <TaskRow key={x.id} t={x} d={day} onOpen={() => open(x)} />)}
        {list.length === 0 && <div className="card empty tight"><div className="big">🧘</div><p>Niente in programma.</p></div>}
        {undated.length > 0 && (
          <>
            <div className="section-title"><h2>Senza data</h2><span className="muted small">{undated.length}</span></div>
            {undated.map((x) => <TaskRow key={x.id} t={x} d={t} onOpen={() => open(x)} />)}
          </>
        )}
        <RemindersCard tasks={s.tasks} />
      </>
    );
  } else if (view === 'all') {
    const active = s.tasks.filter((x) => !x.archived && byCat(x) && (isRecurring(x) || !x.doneDates.length));
    const once = active.filter((x) => !isRecurring(x));
    const dated = once.filter((x) => x.due && x.due >= t).sort((a, b) => (a.due! < b.due! ? -1 : a.due! > b.due! ? 1 : byTime(a, b)));
    const days = [...new Set(dated.map((x) => x.due!))];
    const label = (d: ISODate) => (d === t ? 'Oggi' : d === addDays(t, 1) ? 'Domani' : fmtDay(d));
    const groups: [string, Task[]][] = [
      ['Scadute', once.filter((x) => isOverdue(x, t))],
      ...days.map((d) => [label(d), dated.filter((x) => x.due === d)] as [string, Task[]]),
      ['Ogni giorno o settimana', active.filter(isRecurring).sort(byTime)],
      ['Senza data', once.filter((x) => !x.due)],
    ];
    content = (
      <>
        {groups.map(([title, list]) => list.length > 0 && (
          <div key={title} className="col">
            <div className="section-title"><h2 style={{ textTransform: 'capitalize' }}>{title}</h2><span className="muted small">{list.length}</span></div>
            {list.map((x) => <TaskRow key={x.id} t={x} onOpen={() => open(x)} />)}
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
      <Seg value={view} onChange={setView} options={[['cal', 'Calendario'], ['all', 'Per giorno'], ['done', 'Fatte'], ['habits', 'Abitudini']]} />
      {view !== 'habits' && <div className="chips scroll">
        <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat('')}>Tutte</button>
        {CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(cat === c.id ? '' : c.id)}>{c.emoji} {c.label}</button>
        ))}
      </div>}
      {content}
      <div className="tools">
        <button className="tool trip-btn" onClick={() => nav.game('suitcase')}>
          <span className="tool-e">🧳</span><b>Prepara la valigia</b>
          <span className="tiny">{soon ? `${soon.emoji} ${soon.dest} · ${packedCount(soon)}/${soon.items.length}` : 'Viaggi e cose da portare'}</span>
        </button>
        <button className="tool pantry-btn" onClick={() => nav.game('pantry')}>
          <span className="tool-e">🥫</span><b>Scadenze in cucina</b>
          <span className="tiny">{food ? `${food} da usare presto` : 'Fotografa cibi e bevande'}</span>
        </button>
        <button className="tool maint-btn" onClick={() => nav.game('maint')}>
          <span className="tool-e">🔧</span><b>Manutenzioni</b>
          <span className="tiny">{maint ? `${maint} da fare` : 'Bollo, revisione, documenti'}</span>
        </button>
      </div>
      <button className="card tight row" style={{ textAlign: 'left' }} onClick={() => nav.game('bubbles')}>
        <span style={{ fontSize: '1.8rem' }}>🫧</span>
        <span className="grow"><b>Scoppia le bolle</b><br /><span className="muted small">Spunta le cose di oggi giocando</span></span>
        <IconNext />
      </button>
    </div>
  );
}

/** Riquadro in fondo al calendario: come arrivano i promemoria sull'iPhone. */
function RemindersCard({ tasks }: { tasks: Task[] }) {
  const s = useStore();
  const [help, setHelp] = useState(false);
  const n = tasks.filter((x) => !x.archived && x.remind !== undefined && (isRecurring(x) || !x.doneDates.length)).length;
  return (
    <div className="card col remind-card">
      <div className="row">
        <span style={{ fontSize: '1.6rem' }}>⏰</span>
        <div className="grow">
          <b>Promemoria sull’iPhone</b>
          <div className="muted small">{n ? `${n} ${n === 1 ? 'cosa' : 'cose'} con il promemoria` : 'Aggiungi un promemoria quando crei una cosa da fare'}</div>
        </div>
      </div>
      <Seg value={s.core.settings.remindVia} onChange={(v) => updateSettings({ remindVia: v })} options={[['calendar', '📅 Calendario'], ['shortcut', '✅ App Promemoria']]} />
      <div className="row" style={{ gap: 8 }}>
        {n > 0 && s.core.settings.remindVia === 'calendar' && (
          <button className="btn sm grow" onClick={async () => { const k = await exportAllReminders(tasks); toast(`${k} promemoria pronti per il Calendario`, '📅'); }}>Manda tutti al Calendario</button>
        )}
        <button className="btn ghost sm grow" onClick={() => setHelp(true)}>Come funziona?</button>
      </div>
      {help && <ReminderHelp via={s.core.settings.remindVia} onClose={() => setHelp(false)} />}
    </div>
  );
}

export function ReminderHelp({ via, onClose }: { via: 'calendar' | 'shortcut'; onClose: () => void }) {
  return (
    <Sheet title="Promemoria sull’iPhone" onClose={onClose}>
      <p className="muted">Spunta è un’app web: con l’app chiusa non può suonare da sola. Per questo affida il promemoria a un’app dell’iPhone, che ti avvisa anche a telefono bloccato. Con Spunta aperta ti avvisa lei.</p>
      {via === 'calendar' ? (
        <div className="col">
          <h3>📅 Calendario (nessuna preparazione)</h3>
          <ol className="steps">
            <li>Quando salvi una cosa con il promemoria, Spunta apre l’evento.</li>
            <li>Tocca <b>«Aggiungi tutto»</b> (o «Aggiungi al calendario»).</li>
            <li>Il Calendario ti avvisa all’ora scelta, anche per le cose che si ripetono.</li>
          </ol>
          <p className="tiny muted">Se cambi orario o elimini la cosa, aggiorna o elimina l’evento anche nel Calendario.</p>
        </div>
      ) : (
        <div className="col">
          <h3>✅ App Promemoria (un comando rapido da creare una volta)</h3>
          <ol className="steps">
            <li>Apri l’app <b>Comandi</b> e tocca <b>+</b>. Chiama il comando <b>{SHORTCUT_NAME}</b>.</li>
            <li>Aggiungi l’azione <b>«Dividi testo»</b> e scegli «Nuove righe». Il testo è l’<b>Input comando</b>.</li>
            <li>Aggiungi <b>«Ottieni elemento da elenco»</b> → <b>Primo elemento</b>.</li>
            <li>Aggiungi un altro <b>«Ottieni elemento da elenco»</b> → <b>Ultimo elemento</b> (dall’elenco «Testo diviso»), poi <b>«Ottieni date dall’input»</b>.</li>
            <li>Aggiungi <b>«Aggiungi nuovo promemoria»</b>: come titolo il primo elemento, attiva <b>Avvisami</b> e scegli la data trovata.</li>
            <li>Nelle impostazioni del comando attiva <b>«Ricevi input da Condividi/app»</b> con il tipo <b>Testo</b>.</li>
          </ol>
          <p className="tiny muted">Da lì, quando salvi una cosa con il promemoria, Spunta apre il comando e il promemoria compare nell’app Promemoria. Le cose che si ripetono vanno aggiunte di nuovo ogni volta: per quelle conviene il Calendario.</p>
        </div>
      )}
      <button className="btn primary block" onClick={onClose}>Ho capito</button>
    </Sheet>
  );
}

const pct = (n: number) => (n ? `${n}%` : '–');

export function TaskSheet({ id, due: due0, onClose }: { id: string | null; due?: ISODate; onClose: () => void }) {
  const s = useStore();
  const existing = id ? s.tasks.find((x) => x.id === id) : undefined;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [emoji, setEmoji] = useState(existing?.emoji ?? '✅');
  const [difficulty, setDifficulty] = useState<Difficulty>(existing?.difficulty ?? 'easy');
  const [category, setCategory] = useState(existing?.category ?? 'casa');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? { kind: 'none' });
  const [due, setDue] = useState(existing?.due ?? due0 ?? '');
  const [time, setTime] = useState(existing?.time ?? '');
  const [remind, setRemind] = useState<number | null>(existing?.remind ?? null);
  const [help, setHelp] = useState(false);
  const via = s.core.settings.remindVia;
  const [note, setNote] = useState(existing?.note ?? '');
  const odds = ODDS[DIFFICULTY[difficulty].capsule];

  const save = () => {
    if (!title.trim()) return;
    const r = remind ?? undefined;
    const changed = r !== undefined && (!existing || existing.remind !== r || existing.time !== (time || undefined) || existing.due !== (due || undefined) || JSON.stringify(existing.repeat) !== JSON.stringify(repeat) || existing.title !== title.trim());
    const saved = saveTask({ id: existing?.id, title: title.trim(), emoji, difficulty, category, repeat, due: repeat.kind === 'none' && due ? due : undefined, time: time || undefined, remind: r, note: note.trim() || undefined });
    if (changed) {
      // Dentro il tocco: l'iPhone apre il Calendario o il comando rapido.
      void deliverReminder(saved, via).then((ok) => !ok && toast('Per il promemoria serve una data o una ripetizione', '⏰'));
      void askNotifications();
    }
    onClose();
  };
  const noDay = repeat.kind === 'none' && !due;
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
            <span>Giorno (facoltativo)</span>
            <div className="row" style={{ gap: 8 }}>
              <input className="input grow" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
              {due && <button className="btn ghost sm" onClick={() => setDue('')}>Senza data</button>}
            </div>
          </label>
        )}
      </div>
      <div className="field">
        <span>Orario (facoltativo)</span>
        <div className="row" style={{ gap: 8 }}>
          <input className="input grow" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          {time && <button className="btn ghost sm" onClick={() => setTime('')}>Togli</button>}
        </div>
      </div>
      <div className="field">
        <span>⏰ Promemoria sull’iPhone</span>
        <select className="input" value={remind ?? ''} disabled={noDay} onChange={(e) => setRemind(e.target.value === '' ? null : Number(e.target.value))}>
          <option value="">Nessuno</option>
          {REMIND_OPTIONS.map(([v, l]) => <option key={v} value={v}>{time || v === 1440 ? l : `${l} (rispetto alle 9:00)`}</option>)}
        </select>
        {noDay ? (
          <p className="tiny muted">Scegli un giorno o una ripetizione per poter mettere il promemoria.</p>
        ) : remind !== null && (
          <p className="tiny muted">
            Al salvataggio {via === 'calendar' ? 'si apre l’evento: tocca «Aggiungi» e il Calendario ti avvisa anche ad app chiusa.' : `si apre il comando rapido «${SHORTCUT_NAME}» che lo mette nell’app Promemoria.`}{' '}
            <button className="link tiny" onClick={() => setHelp(true)}>Come funziona?</button>
          </p>
        )}
      </div>
      {help && <ReminderHelp via={via} onClose={() => setHelp(false)} />}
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
