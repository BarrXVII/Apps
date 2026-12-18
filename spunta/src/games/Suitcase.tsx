// Prepara la valigia: viaggi, lista delle cose da mettere dentro e una valigia che si riempie e si chiude.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { fmtDay, today } from '../lib/dates';
import {
  addPackItem, addTripCheck, deletePackItem, deleteTrip, deleteTripCheck, reuseTrip, saveTrip, toggleTripCheck, togglePack, toast, unpackAll, updatePackItem, useStore,
} from '../lib/store';
import {
  countdown, guessItem, isFull, isPast, nightsOf, PACK_CATS, packedCount, suggestChecks, suggestItems, TRANSPORTS, TRIP_EMOJIS, TRIP_KINDS, tripICS, tripReward,
} from '../lib/trips';
import { CAPSULE_INFO } from '../lib/rewards';
import { confetti, play, shake } from '../lib/feel';
import { saveFile } from '../lib/download';
import { fmtMoney, parseAmount } from '../lib/money';
import type { Transport, Trip, TripKind } from '../lib/types';
import { confirmDialog, Sheet } from '../components/Sheet';
import { IconBack, IconCheck, IconPlus } from '../components/Icons';

export default function Suitcase() {
  const s = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState<Trip | 'new' | null>(null);
  const trip = s.trips.find((t) => t.id === sel);

  return (
    <div className="trip-wrap">
      {trip ? <TripView t={trip} onBack={() => setSel(null)} onEdit={() => setForm(trip)} onOpen={setSel} /> : <TripList trips={s.trips} onOpen={setSel} onNew={() => setForm('new')} />}
      {form && (
        <TripForm
          t={form === 'new' ? undefined : form}
          onClose={() => setForm(null)}
          onSaved={(id) => { setForm(null); setSel(id); }}
        />
      )}
    </div>
  );
}

/* ---------- elenco dei viaggi ---------- */
function TripList({ trips, onOpen, onNew }: { trips: Trip[]; onOpen: (id: string) => void; onNew: () => void }) {
  const t0 = today();
  const next = trips.filter((t) => !isPast(t, t0)).sort((a, b) => ((a.from ?? '9') < (b.from ?? '9') ? -1 : 1));
  const past = trips.filter((t) => isPast(t, t0));
  return (
    <>
      <div className="card trip-hero">
        <SuitcaseArt pct={0} items={[]} closed={false} small />
        <div>
          <h3>Dove si va?</h3>
          <p className="muted small">Segna il viaggio, ti preparo la lista. Ogni cosa che metti riempie la valigia: quando c’è tutto si chiude e ti regala una capsula.</p>
        </div>
        <button className="btn primary block" onClick={onNew}><IconPlus /> Nuovo viaggio</button>
      </div>
      {next.length > 0 && <div className="section-title"><h2>In programma</h2><span className="muted small">{next.length}</span></div>}
      {next.map((t) => <TripCard key={t.id} t={t} onOpen={() => onOpen(t.id)} />)}
      {past.length > 0 && <div className="section-title"><h2>Viaggi passati</h2><span className="muted small">{past.length}</span></div>}
      {past.map((t) => <TripCard key={t.id} t={t} onOpen={() => onOpen(t.id)} />)}
    </>
  );
}

function TripCard({ t, onOpen }: { t: Trip; onOpen: () => void }) {
  const n = packedCount(t);
  const full = isFull(t);
  return (
    <button className="card trip-card" onClick={onOpen}>
      <span className="trip-emo">{t.emoji}</span>
      <span className="grow">
        <b>{t.dest}</b>
        <span className="muted small">{dates(t)}</span>
        <span className="progress"><i style={{ width: `${t.items.length ? (n / t.items.length) * 100 : 0}%` }} /></span>
        <span className="tiny muted">{full ? '🔒 Valigia chiusa' : `🧳 ${n} su ${t.items.length} in valigia`}</span>
      </span>
      <span className={`chip trip-cd ${full ? 'on' : ''}`}>{countdown(t)}</span>
    </button>
  );
}

const dates = (t: Trip) =>
  !t.from ? 'Date da decidere' : t.to && t.to !== t.from ? `${fmtDay(t.from)} → ${fmtDay(t.to)} · ${nightsOf(t)} ${nightsOf(t) === 1 ? 'notte' : 'notti'}` : fmtDay(t.from);

/* ---------- un viaggio ---------- */
function TripView({ t, onBack, onEdit, onOpen }: { t: Trip; onBack: () => void; onEdit: () => void; onOpen: (id: string) => void }) {
  const [name, setName] = useState('');
  const [check, setCheck] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const n = packedCount(t);
  const full = isFull(t);
  const pct = t.items.length ? n / t.items.length : 0;
  const tr = TRANSPORTS.find((x) => x.id === t.transport);

  const pack = (id: string) => {
    const item = t.items.find((x) => x.id === id)!;
    const closing = togglePack(t.id, id);
    if (!item.packed) {
      setLast(id);
      play(closing ? 'rumble' : 'pop');
    } else play('tick');
    if (closing) {
      // La valigia si chiude: aspetta il coperchio, poi scossone e festa.
      setTimeout(() => {
        shake(caseRef.current, 2);
        const r = caseRef.current?.getBoundingClientRect();
        confetti({ x: r ? r.left + r.width / 2 : undefined, y: r ? r.top + r.height / 2 : undefined, count: 160 });
        play(tripReward(t) === 'diamond' ? 'legendary' : 'success');
      }, 750);
    }
  };
  const add = () => {
    const v = name.trim();
    if (!v) return;
    addPackItem(t.id, { name: v, ...guessItem(v) });
    setName('');
  };

  return (
    <>
      <button className="link small" style={{ alignSelf: 'flex-start' }} onClick={onBack}><IconBack /> Tutti i viaggi</button>
      <div className="card trip-head">
        <div className="row">
          <span className="trip-emo big">{t.emoji}</span>
          <div className="grow">
            <h2>{t.dest}</h2>
            <div className="muted small">{dates(t)}</div>
          </div>
          <span className={`chip trip-cd ${full ? 'on' : ''}`}>{countdown(t)}</span>
        </div>
        <div className="trip-facts">
          {tr && <span>{tr.emoji} {tr.label}{t.time ? ` alle ${t.time}` : ''}</span>}
          {t.kinds.map((k) => { const x = TRIP_KINDS.find((y) => y.id === k)!; return <span key={k}>{x.emoji} {x.label}</span>; })}
          {t.stay && <span>🏨 {t.stay}</span>}
          {t.who && <span>👫 {t.who}</span>}
          {t.booking && <span>🔖 {t.booking}</span>}
          {t.budget ? <span>💶 {fmtMoney(t.budget)}</span> : null}
        </div>
        {t.note && <p className="small muted">{t.note}</p>}
        <div className="row" style={{ gap: 8 }}>
          <button className="btn sm grow" onClick={onEdit}>✏️ Modifica</button>
          {t.from && <button className="btn sm grow" onClick={() => saveFile(`viaggio-${t.dest.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`, tripICS(t), 'text/calendar')}>📅 Nel Calendario</button>}
        </div>
      </div>

      <div className="card suitcase-card" ref={caseRef}>
        <SuitcaseArt pct={pct} items={t.items.filter((x) => x.packed).map((x) => ({ id: x.id, emoji: x.emoji }))} closed={full} last={last} dest={t.dest} />
        <div className="case-count">
          <b className="num">{n}</b><span className="muted"> su {t.items.length} in valigia</span>
        </div>
        <div className="progress"><i style={{ width: `${pct * 100}%` }} /></div>
        <p className="tiny muted" style={{ textAlign: 'center' }}>
          {full
            ? t.rewarded ? `Valigia chiusa! Hai ricevuto una capsula ${CAPSULE_INFO[tripReward(t)].label.toLowerCase()}. Buon viaggio! ✈️` : 'Valigia chiusa!'
            : `Quando c’è tutto si chiude: capsula ${CAPSULE_INFO[tripReward(t)].emoji} ${CAPSULE_INFO[tripReward(t)].label.toLowerCase()} (più cose = capsula più rara).`}
        </p>
      </div>

      <div className="row" style={{ gap: 8 }}>
        <input className="input grow" value={name} maxLength={50} placeholder="Aggiungi qualcosa… (es. Caricatore)" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn primary" aria-label="Aggiungi alla lista" disabled={!name.trim()} onClick={add}><IconPlus /></button>
      </div>

      {PACK_CATS.map((c) => {
        const list = t.items.filter((x) => x.cat === c.id);
        if (!list.length) return null;
        const done = list.filter((x) => x.packed).length;
        return (
          <div key={c.id} className="col">
            <div className="section-title"><h2>{c.emoji} {c.label}</h2><span className="muted small">{done}/{list.length}</span></div>
            <div className="card col pack-list">
              {list.map((x) => (
                <div key={x.id} className={`pack-row ${x.packed ? 'on' : ''}`}>
                  <button className="pack-main" onClick={() => pack(x.id)} aria-pressed={x.packed}>
                    <span className="check-sm">{x.packed && <IconCheck />}</span>
                    <span className="pack-emo">{x.emoji}</span>
                    <span className="grow">{x.name}</span>
                  </button>
                  <span className="qty">
                    <button aria-label={`Meno ${x.name}`} onClick={() => x.qty > 1 ? updatePackItem(t.id, x.id, { qty: x.qty - 1 }) : deletePackItem(t.id, x.id)}>{x.qty > 1 ? '−' : '×'}</button>
                    <b className="num">{x.qty}</b>
                    <button aria-label={`Più ${x.name}`} onClick={() => updatePackItem(t.id, x.id, { qty: Math.min(30, x.qty + 1) })}>+</button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {t.items.length === 0 && <div className="card empty tight"><div className="big">🧳</div><p>La lista è vuota: aggiungi qualcosa qui sopra.</p></div>}

      <div className="section-title"><h2>🏠 Prima di partire</h2><span className="muted small">{t.checks.filter((x) => x.done).length}/{t.checks.length}</span></div>
      <div className="card col pack-list">
        {t.checks.map((c) => (
          <div key={c.id} className={`pack-row ${c.done ? 'on' : ''}`}>
            <button className="pack-main" onClick={() => { toggleTripCheck(t.id, c.id); play(c.done ? 'tick' : 'pop'); }} aria-pressed={c.done}>
              <span className="check-sm">{c.done && <IconCheck />}</span>
              <span className="grow">{c.text}</span>
            </button>
            <span className="qty"><button aria-label={`Togli ${c.text}`} onClick={() => deleteTripCheck(t.id, c.id)}>×</button></span>
          </div>
        ))}
        <div className="row" style={{ gap: 8 }}>
          <input className="input grow" value={check} maxLength={60} placeholder="Altro da fare prima di partire…" onChange={(e) => setCheck(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && check.trim()) { addTripCheck(t.id, check.trim()); setCheck(''); } }} />
          <button className="btn sm" disabled={!check.trim()} onClick={() => { addTripCheck(t.id, check.trim()); setCheck(''); }}>Aggiungi</button>
        </div>
      </div>

      <div className="col" style={{ gap: 8 }}>
        {n > 0 && <button className="btn ghost block" onClick={async () => { if (await confirmDialog('Togliere tutto dalla valigia? Le ricompense già ricevute restano tue.', 'Disfa la valigia')) unpackAll(t.id); }}>🧺 Disfa la valigia</button>}
        <button className="btn ghost block" onClick={() => { const c = reuseTrip(t.id); if (c) { toast('Nuovo viaggio con la stessa lista: cambia le date!', '🧳'); onOpen(c.id); } }}>🔁 Riusa la lista per un altro viaggio</button>
        <button className="btn danger block" onClick={async () => { if (await confirmDialog(`Eliminare il viaggio “${t.dest}”?`, 'Elimina', true)) { deleteTrip(t.id); onBack(); } }}>Elimina il viaggio</button>
      </div>
    </>
  );
}

/* ---------- la valigia ---------- */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

export function SuitcaseArt({ pct, items, closed, last, small, dest }: { pct: number; items: { id: string; emoji: string }[]; closed: boolean; last?: string | null; small?: boolean; dest?: string }) {
  const [wasClosed, setWasClosed] = useState(closed);
  const [justClosed, setJustClosed] = useState(false);
  useEffect(() => {
    if (closed && !wasClosed) {
      setJustClosed(true);
      const id = setTimeout(() => setJustClosed(false), 1600);
      setWasClosed(true);
      return () => clearTimeout(id);
    }
    if (!closed) setWasClosed(false);
  }, [closed, wasClosed]);
  // Più cose ci sono, più piccole diventano (così stanno tutte).
  const size = items.length > 36 ? 15 : items.length > 24 ? 18 : items.length > 12 ? 22 : 27;
  return (
    <div className={`case ${closed ? 'closed' : ''} ${justClosed ? 'just' : ''} ${small ? 'small' : ''}`} style={{ '--fill': pct } as CSSProperties} aria-label={closed ? 'Valigia chiusa' : `Valigia piena al ${Math.round(pct * 100)}%`} role="img">
      <div className="case-lid">
        <div className="lid-in"><span>{dest ? `✈️ ${dest}` : '🧳'}</span></div>
        <div className="lid-out">
          <i className="strap" />
          <span className="sticker s1">✈️</span>
          <span className="sticker s2">🌴</span>
          <span className="sticker s3">⭐</span>
          {dest && <span className="tag-dest">{dest}</span>}
        </div>
      </div>
      <div className="case-body">
        <div className="case-fill" />
        <div className="case-items" style={{ fontSize: size }}>
          {items.map((x) => {
            const h = hash(x.id);
            return <span key={x.id} className={x.id === last ? 'drop' : ''} style={{ transform: `rotate(${(h % 30) - 15}deg)` }}>{x.emoji}</span>;
          })}
        </div>
        <i className="zip" />
      </div>
      <div className="case-wheels"><i /><i /></div>
      {closed && <div className="case-stamp">PRONTA!</div>}
    </div>
  );
}

/* ---------- nuovo viaggio / modifica ---------- */
function TripForm({ t, onClose, onSaved }: { t?: Trip; onClose: () => void; onSaved: (id: string) => void }) {
  const [dest, setDest] = useState(t?.dest ?? '');
  const [emoji, setEmoji] = useState(t?.emoji ?? '🧳');
  const [from, setFrom] = useState(t?.from ?? '');
  const [to, setTo] = useState(t?.to ?? '');
  const [time, setTime] = useState(t?.time ?? '');
  const [kinds, setKinds] = useState<TripKind[]>(t?.kinds ?? []);
  const [transport, setTransport] = useState<Transport>(t?.transport ?? 'auto');
  const [stay, setStay] = useState(t?.stay ?? '');
  const [who, setWho] = useState(t?.who ?? '');
  const [booking, setBooking] = useState(t?.booking ?? '');
  const [budget, setBudget] = useState(t?.budget ? String(t.budget / 100).replace('.', ',') : '');
  const [note, setNote] = useState(t?.note ?? '');
  const [suggest, setSuggest] = useState(true);

  const save = () => {
    if (!dest.trim()) return;
    const fixedTo = to && from && to < from ? from : to;
    const base = {
      id: t?.id, dest: dest.trim(), emoji, from: from || undefined, to: fixedTo || undefined, time: time || undefined, kinds, transport,
      stay: stay.trim() || undefined, who: who.trim() || undefined, booking: booking.trim() || undefined,
      budget: (parseAmount(budget) ?? 0) > 0 ? parseAmount(budget)! : undefined, note: note.trim() || undefined,
    };
    const extra = !t && suggest ? { items: suggestItems(kinds, transport, nightsOf({ from: base.from, to: base.to })), checks: suggestChecks(transport) } : {};
    const saved = saveTrip({ ...base, ...extra });
    if (!t) play('success');
    onSaved(saved.id);
  };
  const toggleKind = (k: TripKind) => setKinds(kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k]);

  return (
    <Sheet title={t ? 'Modifica il viaggio' : 'Nuovo viaggio'} onClose={onClose}>
      <label className="field">
        <span>Dove vai?</span>
        <input className="input" autoFocus={!t} value={dest} maxLength={50} placeholder="Es. Roma, Sardegna, Parigi…" onChange={(e) => setDest(e.target.value)} />
      </label>
      <div className="field">
        <span>Icona</span>
        <div className="emoji-grid">{TRIP_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <label className="field grow"><span>Partenza</span><input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="field grow"><span>Ritorno</span><input className="input" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <div className="field">
        <span>Come ci vai?</span>
        <div className="chips">{TRANSPORTS.map((x) => <button key={x.id} className={`chip ${transport === x.id ? 'on' : ''}`} onClick={() => setTransport(x.id)}>{x.emoji} {x.label}</button>)}</div>
      </div>
      <label className="field"><span>Orario di partenza (facoltativo)</span><input className="input" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <div className="field">
        <span>Che viaggio è? (anche più di uno)</span>
        <div className="chips">{TRIP_KINDS.map((x) => <button key={x.id} className={`chip ${kinds.includes(x.id) ? 'on' : ''}`} onClick={() => toggleKind(x.id)}>{x.emoji} {x.label}</button>)}</div>
      </div>
      <label className="field"><span>Dove dormi</span><input className="input" value={stay} maxLength={80} placeholder="Hotel, B&B, da amici…" onChange={(e) => setStay(e.target.value)} /></label>
      <label className="field"><span>Con chi</span><input className="input" value={who} maxLength={60} placeholder="Es. Giulia" onChange={(e) => setWho(e.target.value)} /></label>
      <div className="row" style={{ gap: 8 }}>
        <label className="field grow"><span>Codice prenotazione</span><input className="input" value={booking} maxLength={40} onChange={(e) => setBooking(e.target.value)} /></label>
        <label className="field grow"><span>Budget (€)</span><input className="input" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} /></label>
      </div>
      <label className="field"><span>Note</span><textarea className="input" value={note} maxLength={400} onChange={(e) => setNote(e.target.value)} /></label>
      {!t && (
        <label className="row small" style={{ gap: 10 }}>
          <input type="checkbox" checked={suggest} onChange={(e) => setSuggest(e.target.checked)} />
          <span>Preparami la lista in base al viaggio (la puoi cambiare dopo)</span>
        </label>
      )}
      <button className="btn primary block" disabled={!dest.trim()} onClick={save}>{t ? 'Salva' : 'Crea il viaggio'}</button>
    </Sheet>
  );
}

