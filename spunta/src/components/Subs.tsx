// Abbonamenti: riquadro in "Soldi", elenco, scheda per aggiungerli e avviso prima del rinnovo.
import { useState } from 'react';
import { diffDays, fmtDay, fromISO, today } from '../lib/dates';
import { fmtMoney, OUT_CATS, parseAmount } from '../lib/money';
import { CYCLE_NAME, inDaysLabel, monthly, SUB_PRESETS, subsDue, subsICS, subsTotals } from '../lib/subs';
import { deleteSub, dismissSubAlert, getState, saveSub, toast, useStore } from '../lib/store';
import { saveFile } from '../lib/download';
import type { Sub, SubCycle } from '../lib/types';
import { confirmDialog, Seg, Sheet, Switch } from './Sheet';
import { IconNext } from './Icons';

/** Riquadro in "Soldi". */
export function SubsCard() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const tot = subsTotals(s.subs);
  const next = [...s.subs].filter((x) => !x.paused).sort((a, b) => (a.next < b.next ? -1 : 1))[0];
  return (
    <>
      <button className="card row" onClick={() => setOpen(true)} style={{ textAlign: 'left' }}>
        <span className="savings-mini" aria-hidden style={{ background: 'linear-gradient(135deg,#ef476f,#7c5cff)' }}>📺</span>
        <span className="col grow" style={{ gap: 2 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Abbonamenti</span>
          {s.subs.length ? (
            <>
              <b className="num" style={{ fontSize: '1.15rem' }}>{fmtMoney(tot.month)} al mese</b>
              <span className="tiny muted">{fmtMoney(tot.year, true)} all’anno{next ? ` · prossimo: ${next.emoji} ${next.name} ${inDaysLabel(diffDays(next.next, today()))}` : ''}</span>
            </>
          ) : <span className="small">Segna Netflix, palestra, telefono… e ricevi un avviso prima del rinnovo</span>}
        </span>
        <IconNext />
      </button>
      {open && <SubsSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Avvisi in "Oggi" per i rinnovi vicini. */
export function SubsAlerts() {
  const s = useStore();
  const seen = new Set(s.core.subSeen ?? []);
  const due = subsDue(s).filter((x) => !seen.has(`${x.sub.id}:${x.sub.next}`));
  if (!due.length) return null;
  return (
    <>
      {due.map(({ sub, inDays }) => (
        <div key={sub.id} className="banner" style={{ borderColor: sub.color }}>
          <span style={{ fontSize: '1.6rem' }}>{sub.emoji}</span>
          <span className="grow small"><b>{sub.name}</b> si rinnova {inDaysLabel(inDays)}: <b className="num">{fmtMoney(sub.amount)}</b>{sub.autoTx ? ' (lo segno io tra le uscite)' : ''}</span>
          <button className="btn sm" onClick={() => dismissSubAlert(sub.id)}>Ok</button>
        </div>
      ))}
    </>
  );
}

function SubsSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [edit, setEdit] = useState<Sub | 'new' | null>(null);
  const tot = subsTotals(s.subs);
  const list = [...s.subs].sort((a, b) => (a.paused === b.paused ? (a.next < b.next ? -1 : 1) : a.paused ? 1 : -1));
  if (edit) return <SubSheet sub={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />;
  return (
    <Sheet title="Abbonamenti" onClose={onClose}>
      <div className="grid2">
        <div className="card tight col" style={{ gap: 2 }}><span className="tiny muted">Al mese</span><b className="num" style={{ fontSize: '1.3rem' }}>{fmtMoney(tot.month)}</b></div>
        <div className="card tight col" style={{ gap: 2 }}><span className="tiny muted">All’anno</span><b className="num" style={{ fontSize: '1.3rem' }}>{fmtMoney(tot.year)}</b></div>
      </div>
      {list.map((x) => {
        const n = diffDays(x.next, today());
        return (
          <button key={x.id} className={`card tight row sub-row ${x.paused ? 'paused' : ''}`} onClick={() => setEdit(x)} style={{ textAlign: 'left' }}>
            <span className="sub-emo" style={{ background: x.color }}>{x.emoji}</span>
            <span className="col grow" style={{ gap: 0 }}>
              <b>{x.name}</b>
              <span className="tiny muted">{x.paused ? 'In pausa' : `Rinnovo ${n <= 1 ? inDaysLabel(n) : `${fmtDay(x.next)} · ${inDaysLabel(n)}`}`}</span>
            </span>
            <span className="col" style={{ alignItems: 'flex-end', gap: 0 }}>
              <b className="num">{fmtMoney(x.amount)}</b>
              <span className="tiny muted">{CYCLE_NAME[x.cycle].short}{x.cycle !== 'month' ? ` · ${fmtMoney(monthly(x))}/mese` : ''}</span>
            </span>
          </button>
        );
      })}
      {!list.length && <div className="card empty"><div className="big">📺</div><p>Nessun abbonamento. Aggiungine uno: ti avviso qualche giorno prima del rinnovo.</p></div>}
      <button className="btn primary block" onClick={() => setEdit('new')}>+ Aggiungi abbonamento</button>
      {s.subs.length > 0 && (
        <div className="card tight col">
          <b className="small">📅 Avvisi anche ad app chiusa</b>
          <span className="tiny muted">Spunta ti avvisa quando la apri. Per un avviso del telefono anche ad app chiusa, aggiungi i rinnovi al calendario: l’avviso arriva alle 9 del mattino, i giorni prima che hai scelto.</span>
          <button className="btn sm" onClick={async () => { const ok = await saveFile('spunta-abbonamenti.ics', subsICS(getState().subs), 'text/calendar'); toast(ok ? 'File calendario salvato: aprilo per aggiungerlo' : 'Non è stato possibile salvare il file', ok ? '📅' : '⚠️'); }}>Aggiungi al calendario (.ics)</button>
        </div>
      )}
    </Sheet>
  );
}

const SUB_EMOJIS = ['🎬', '🎧', '📦', '▶️', '☁️', '🏋️', '📱', '🛜', '🎮', '📰', '🚗', '🏠', '💡', '🧠', '🎨', '💳'];
const SUB_COLORS = ['#e50914', '#1db954', '#113ccf', '#00a8e1', '#ff922b', '#7c5cff', '#22b8cf', '#495057'];

function SubSheet({ sub, onClose }: { sub?: Sub; onClose: () => void }) {
  const [name, setName] = useState(sub?.name ?? '');
  const [emoji, setEmoji] = useState(sub?.emoji ?? '🎬');
  const [color, setColor] = useState(sub?.color ?? SUB_COLORS[0]);
  const [amount, setAmount] = useState(sub ? (sub.amount / 100).toFixed(2).replace('.', ',') : '');
  const [cycle, setCycle] = useState<SubCycle>(sub?.cycle ?? 'month');
  const [next, setNext] = useState(sub?.next ?? today());
  const [alertDays, setAlertDays] = useState(sub?.alertDays ?? 3);
  const [autoTx, setAutoTx] = useState(sub?.autoTx ?? true);
  const [category, setCategory] = useState(sub?.category ?? 'abbonamenti');
  const cents = parseAmount(amount);
  const save = () => {
    if (!name.trim() || !cents) return;
    saveSub({ id: sub?.id, name: name.trim(), emoji, color, amount: cents, cycle, next, day: fromISO(next).getDate(), category, alertDays, autoTx, paused: sub?.paused });
    onClose();
  };
  return (
    <Sheet title={sub ? sub.name : 'Nuovo abbonamento'} onClose={onClose}>
      {!sub && (
        <div className="chips scroll">
          {SUB_PRESETS.map((p) => (
            <button key={p.name} className="chip" onClick={() => { setName(p.name); setEmoji(p.emoji); setColor(p.color); setAmount((p.amount / 100).toFixed(2).replace('.', ',')); setCategory(p.category); }}>{p.emoji} {p.name}</button>
          ))}
        </div>
      )}
      <div className="row">
        <label className="field grow"><span>Nome</span><input className="input" value={name} maxLength={30} placeholder="Es. Netflix" onChange={(e) => setName(e.target.value)} /></label>
        <label className="field" style={{ width: 120 }}><span>Prezzo €</span><input className="input num" inputMode="decimal" value={amount} placeholder="9,99" onChange={(e) => setAmount(e.target.value)} /></label>
      </div>
      <Seg value={cycle} onChange={setCycle} options={[['week', 'Settimana'], ['month', 'Mese'], ['year', 'Anno']]} />
      <label className="field"><span>Prossimo rinnovo</span><input className="input" type="date" value={next} onChange={(e) => e.target.value && setNext(e.target.value)} /></label>
      <div className="field">
        <span>Avvisami {alertDays === 0 ? 'il giorno stesso' : alertDays === 1 ? '1 giorno prima' : `${alertDays} giorni prima`}</span>
        <input type="range" min={0} max={14} value={alertDays} onChange={(e) => setAlertDays(Number(e.target.value))} aria-label="Giorni di preavviso" />
      </div>
      <div className="row between"><span className="small">Al rinnovo segnalo da solo tra le uscite</span><Switch on={autoTx} onChange={setAutoTx} label="Segna da solo tra le uscite" /></div>
      <div className="field">
        <span>Categoria</span>
        <div className="chips scroll">{OUT_CATS.map((c) => <button key={c.id} className={`chip ${category === c.id ? 'on' : ''}`} onClick={() => setCategory(c.id)}>{c.emoji} {c.label}</button>)}</div>
      </div>
      <div className="field"><span>Icona</span><div className="emoji-grid">{SUB_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div></div>
      <div className="row wrap">{SUB_COLORS.map((c) => <button key={c} className={`swatch ${color === c ? 'on' : ''}`} style={{ background: c }} aria-label={`Colore ${c}`} onClick={() => setColor(c)} />)}</div>
      <button className="btn primary block" disabled={!name.trim() || !cents} onClick={save}>{sub ? 'Salva' : 'Aggiungi'}</button>
      {sub && (
        <div className="row">
          <button className="btn grow" onClick={() => { saveSub({ ...sub, paused: !sub.paused }); onClose(); }}>{sub.paused ? 'Riattiva' : 'Metti in pausa'}</button>
          <button className="btn danger grow" onClick={async () => { if (await confirmDialog(`Eliminare ${sub.name}? Le uscite già segnate restano.`, 'Elimina', true)) { deleteSub(sub.id); onClose(); } }}>Elimina</button>
        </div>
      )}
    </Sheet>
  );
}
