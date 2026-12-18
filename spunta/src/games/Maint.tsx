// Manutenzioni e scadenze: bollo, revisione, caldaia, documenti… con avviso e storico.
import { useState } from 'react';
import { addDays, fmtDay, today, type ISODate } from '../lib/dates';
import { deleteMaint, doneMaint, saveMaint, useStore } from '../lib/store';
import { dueLabel, dueLevel, everyLabel, MAINT_CATS, MAINT_EMOJIS, MAINT_PRESETS, maintDue, maintICS } from '../lib/maint';
import { fmtMoney, parseAmount } from '../lib/money';
import { saveFile } from '../lib/download';
import { confetti, play } from '../lib/feel';
import type { Maint, MaintCat } from '../lib/types';
import { confirmDialog, Seg, Sheet } from '../components/Sheet';
import { IconPlus } from '../components/Icons';

export default function MaintScreen() {
  const s = useStore();
  const [edit, setEdit] = useState<Maint | 'new' | null>(null);
  const [done, setDone] = useState<Maint | null>(null);
  const t = today();
  const now = maintDue(s.maint, t);
  const later = s.maint.filter((m) => !m.done && dueLevel(m, t) === 'ok').sort((a, b) => (a.due < b.due ? -1 : 1));
  const old = s.maint.filter((m) => m.done);

  return (
    <div className="trip-wrap">
      <div className="card row">
        <span style={{ fontSize: '2rem' }}>🔧</span>
        <div className="grow">
          <b>Niente più sorprese</b>
          <div className="muted small">Bollo, revisione, caldaia, documenti: ti avviso prima e, quando la fai, sposto da solo la prossima scadenza.</div>
        </div>
      </div>
      <button className="btn primary block" onClick={() => setEdit('new')}><IconPlus /> Nuova scadenza</button>
      {now.length > 0 && <div className="section-title"><h2>Da fare adesso</h2><span className="muted small">{now.length}</span></div>}
      {now.map((m) => <MaintRow key={m.id} m={m} onEdit={() => setEdit(m)} onDone={() => setDone(m)} />)}
      {later.length > 0 && <div className="section-title"><h2>Prossime</h2><span className="muted small">{later.length}</span></div>}
      {later.map((m) => <MaintRow key={m.id} m={m} onEdit={() => setEdit(m)} onDone={() => setDone(m)} />)}
      {old.length > 0 && <div className="section-title"><h2>Fatte</h2></div>}
      {old.map((m) => <MaintRow key={m.id} m={m} onEdit={() => setEdit(m)} />)}
      {s.maint.length === 0 && <div className="card empty tight"><div className="big">🗓️</div><p>Aggiungi la prima: per esempio il bollo dell’auto.</p></div>}
      {edit && <MaintSheet m={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {done && <DoneSheet m={done} onClose={() => setDone(null)} />}
    </div>
  );
}

function MaintRow({ m, onEdit, onDone }: { m: Maint; onEdit: () => void; onDone?: () => void }) {
  const lv = m.done ? 'ok' : dueLevel(m);
  const last = m.history[m.history.length - 1];
  return (
    <div className={`card food-row maint-${lv}`}>
      <button className="food-main" onClick={onEdit}>
        <span className="food-img">{m.emoji}</span>
        <span className="grow">
          <b>{m.name}</b>
          <span className="muted tiny">{[everyLabel(m.every), last && `ultima ${fmtDay(last.date).toLowerCase()}`, m.cost ? fmtMoney(m.cost) : ''].filter(Boolean).join(' · ')}</span>
          {m.done ? <span className="exp-badge">✅ Fatta</span> : <span className={`exp-badge ${lv === 'late' ? 'gone' : lv === 'now' ? 'soon' : ''}`}>{dueLabel(m)}</span>}
        </span>
      </button>
      {onDone && !m.done && <div className="food-acts"><button className="btn sm" onClick={onDone}>✅ Fatto</button></div>}
    </div>
  );
}

function DoneSheet({ m, onClose }: { m: Maint; onClose: () => void }) {
  const [cost, setCost] = useState(m.cost ? String(m.cost / 100).replace('.', ',') : '');
  const ok = (e: React.MouseEvent) => {
    doneMaint(m.id, parseAmount(cost) ?? undefined);
    play('success');
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    confetti({ x: r.left + r.width / 2, y: r.top, count: 60 });
    onClose();
  };
  return (
    <Sheet title={`${m.emoji} ${m.name}`} onClose={onClose}>
      <p className="muted">{m.every ? `Fatto! La prossima scadenza si sposta da sola (${everyLabel(m.every).toLowerCase()}).` : 'Fatto! La segno come completata.'}</p>
      <label className="field">
        <span>Quanto hai speso? (facoltativo, va tra le uscite)</span>
        <input className="input" inputMode="decimal" placeholder="0,00" value={cost} onChange={(e) => setCost(e.target.value)} />
      </label>
      <button className="btn primary block" onClick={ok}>✅ Segna come fatto</button>
    </Sheet>
  );
}

function MaintSheet({ m, onClose }: { m?: Maint; onClose: () => void }) {
  const t = today();
  const [name, setName] = useState(m?.name ?? '');
  const [emoji, setEmoji] = useState(m?.emoji ?? '🔧');
  const [cat, setCat] = useState<MaintCat>(m?.cat ?? 'auto');
  const [due, setDue] = useState<ISODate>(m?.due ?? addDays(t, 30));
  const [rep, setRep] = useState<'once' | 'mesi' | 'anni'>(m?.every?.unit ?? 'once');
  const [n, setN] = useState(m?.every?.n ?? 1);
  const [remind, setRemind] = useState(m?.remind ?? 14);
  const [cost, setCost] = useState(m?.cost ? String(m.cost / 100).replace('.', ',') : '');
  const [note, setNote] = useState(m?.note ?? '');
  const [cal, setCal] = useState(!m);

  const preset = (p: (typeof MAINT_PRESETS)[number]) => {
    setName(p.name);
    setEmoji(p.emoji);
    setCat(p.cat);
    setRep(p.every?.unit ?? 'once');
    setN(p.every?.n ?? 1);
    setRemind(p.remind);
  };
  const save = () => {
    if (!name.trim()) return;
    const saved = saveMaint({
      id: m?.id, name: name.trim(), emoji, cat, due, remind, note: note.trim() || undefined,
      every: rep === 'once' ? undefined : { n: Math.max(1, n), unit: rep }, cost: parseAmount(cost) ?? undefined, done: m?.done && due === m.due ? m.done : undefined,
    });
    if (cal) void saveFile(`scadenza-${saved.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}.ics`, maintICS(saved), 'text/calendar');
    onClose();
  };

  return (
    <Sheet title={m ? 'Modifica scadenza' : 'Nuova scadenza'} onClose={onClose}>
      {!m && (
        <div className="field">
          <span>Le più comuni</span>
          <div className="chips">{MAINT_PRESETS.map((p) => <button key={p.name} className={`chip ${name === p.name ? 'on' : ''}`} onClick={() => preset(p)}>{p.emoji} {p.name}</button>)}</div>
        </div>
      )}
      <label className="field"><span>Cosa</span><input className="input" value={name} maxLength={60} placeholder="Es. Bollo della Panda" onChange={(e) => setName(e.target.value)} /></label>
      <div className="field">
        <span>Tipo</span>
        <div className="chips">{MAINT_CATS.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {c.label}</button>)}</div>
      </div>
      <div className="field">
        <span>Icona</span>
        <div className="emoji-grid">{MAINT_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div>
      </div>
      <label className="field"><span>Scadenza</span><input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      <div className="field">
        <span>Si ripete</span>
        <Seg value={rep} onChange={setRep} options={[['once', 'Una volta'], ['mesi', 'Ogni N mesi'], ['anni', 'Ogni N anni']]} />
        {rep !== 'once' && (
          <div className="row between">
            <span className="small">{everyLabel({ n, unit: rep })}</span>
            <span className="qty"><button aria-label="Meno" onClick={() => setN(Math.max(1, n - 1))}>−</button><b className="num">{n}</b><button aria-label="Più" onClick={() => setN(Math.min(24, n + 1))}>+</button></span>
          </div>
        )}
      </div>
      <label className="field">
        <span>Avvisami</span>
        <select className="input" value={remind} onChange={(e) => setRemind(Number(e.target.value))}>
          {[0, 1, 3, 7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d === 0 ? 'Il giorno stesso' : d === 1 ? '1 giorno prima' : `${d} giorni prima`}</option>)}
        </select>
      </label>
      <label className="field"><span>Costo previsto (facoltativo)</span><input className="input" inputMode="decimal" placeholder="0,00" value={cost} onChange={(e) => setCost(e.target.value)} /></label>
      <label className="field"><span>Note</span><textarea className="input" value={note} maxLength={300} placeholder="Targa, numero di polizza, tecnico…" onChange={(e) => setNote(e.target.value)} /></label>
      <label className="row small" style={{ gap: 10 }}>
        <input type="checkbox" checked={cal} onChange={(e) => setCal(e.target.checked)} />
        <span>📅 Metti l’avviso nel Calendario dell’iPhone (arriva anche ad app chiusa)</span>
      </label>
      <button className="btn primary block" disabled={!name.trim() || !due} onClick={save}>{m ? 'Salva' : 'Aggiungi'}</button>
      {m && m.history.length > 0 && (
        <div className="card col tight">
          <b className="small">Storico</b>
          {[...m.history].reverse().slice(0, 8).map((h, i) => <span key={i} className="small muted">✅ {fmtDay(h.date)} {h.date.slice(0, 4)}{h.cost ? ` · ${fmtMoney(h.cost)}` : ''}</span>)}
        </div>
      )}
      {m && <button className="btn danger block" onClick={async () => { if (await confirmDialog(`Eliminare “${m.name}”?`, 'Elimina', true)) { deleteMaint(m.id); onClose(); } }}>Elimina</button>}
    </Sheet>
  );
}
