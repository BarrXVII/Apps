import { useMemo, useState } from 'react';
import { fmtDay, today } from '../lib/dates';
import { catOf, fmtMoney, IN_CATS, OUT_CATS, parseAmount, report, shiftAnchor, type Period } from '../lib/money';
import { deleteRecurring, deleteTx, saveRecurring, saveTx, savedTotal, useStore } from '../lib/store';
import { WishesCard } from '../games/Wishes';
import type { Tx } from '../lib/types';
import { Bars } from '../components/Bars';
import { confirmDialog, Seg, Sheet } from '../components/Sheet';
import { IconBack, IconNext, IconPlus } from '../components/Icons';
import { play } from '../lib/feel';
import type { Nav } from '../App';
import { LimitsCard } from '../components/Limits';
import { SubsCard } from '../components/Subs';
import { TogetherCard } from '../components/Together';
import { Actions, Section } from '../components/Ui';

function Delta({ now, prev, lowerIsBetter }: { now: number; prev: number; lowerIsBetter?: boolean }) {
  if (!prev) return null;
  const d = Math.round(((now - prev) / prev) * 100);
  if (!isFinite(d) || d === 0) return <span className="delta">=</span>;
  const good = lowerIsBetter ? d < 0 : d > 0;
  return <span className={`delta ${good ? 'good' : 'bad'}`}>{d > 0 ? '+' : ''}{d}%</span>;
}

const PERIOD_PREV: Record<Period, string> = { week: 'settimana scorsa', month: 'mese scorso', year: 'anno scorso' };

export default function Money({ nav, initialView }: { nav: Nav; initialView?: string }) {
  const s = useStore();
  const [period, setPeriod] = useState<Period>('month');
  const [anchor, setAnchor] = useState(today());
  const [edit, setEdit] = useState<Tx | 'in' | 'out' | null>(initialView === 'add' ? 'out' : null);
  const [recOpen, setRecOpen] = useState(false);
  const r = useMemo(() => report(s.money, period, anchor), [s.money, period, anchor]);
  const txs = s.money.filter((t) => t.date >= r.from && t.date <= r.to).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const isCurrent = r.from <= today() && today() <= r.to;

  return (
    <div className="screen">
      <div className="row between">
        <h1>Soldi</h1>
        <button className="btn primary sm" onClick={() => setEdit('out')}><IconPlus /> Movimento</button>
      </div>
      <Actions
        cols={4}
        items={[
          { id: 'out', emoji: '💸', label: 'Spesa', color: '#fa5252', onClick: () => setEdit('out') },
          { id: 'in', emoji: '💰', label: 'Entrata', color: '#12b886', onClick: () => setEdit('in') },
          { id: 'save', emoji: '🐷', label: 'Metti da parte', color: '#f783ac', onClick: () => nav.game('piggy') },
          { id: 'wish', emoji: '🎁', label: 'Desideri', badge: s.wishes.filter((w) => w.status === 'wait' || w.status === 'saving').length || undefined, color: '#ae3ec9', onClick: () => nav.game('wishes') },
        ]}
      />

      <Section icon="📊" title="Resoconto" hint="Scegli il periodo: entrate, uscite e quanto ti resta." />
      <Seg value={period} onChange={(p) => { setPeriod(p); setAnchor(today()); }} options={[['week', 'Settimana'], ['month', 'Mese'], ['year', 'Anno']]} />
      <div className="period-nav">
        <button className="icon-btn" aria-label="Periodo precedente" onClick={() => setAnchor(shiftAnchor(period, anchor, -1))}><IconBack /></button>
        <h3>{r.label}</h3>
        <button className="icon-btn" aria-label="Periodo successivo" disabled={isCurrent} style={{ opacity: isCurrent ? 0.3 : 1 }} onClick={() => setAnchor(shiftAnchor(period, anchor, 1))}><IconNext /></button>
      </div>

      <div className="money-hero">
        <div className="card grad bal">
          <div className="muted small" style={{ fontWeight: 700 }}>Saldo del periodo</div>
          <div className="num" style={{ fontFamily: 'var(--display)', fontSize: '1.9rem', fontWeight: 800 }}>{r.balance >= 0 ? '+' : ''}{fmtMoney(r.balance)}</div>
          <div className="small muted">{r.income > 0 ? `Hai risparmiato il ${Math.max(0, Math.round((r.balance / r.income) * 100))}% delle entrate` : `${r.count} movimenti`}</div>
        </div>
        <div className="card tight col" style={{ gap: 4 }}>
          <span className="muted small">⬇️ Entrate</span>
          <b className="num amount-in" style={{ fontSize: '1.2rem' }}>{fmtMoney(r.income)}</b>
          <span className="row tiny muted">vs {PERIOD_PREV[period]} <Delta now={r.income} prev={r.prev.income} /></span>
        </div>
        <div className="card tight col" style={{ gap: 4 }}>
          <span className="muted small">⬆️ Uscite</span>
          <b className="num amount-out" style={{ fontSize: '1.2rem' }}>{fmtMoney(r.expense)}</b>
          <span className="row tiny muted">vs {PERIOD_PREV[period]} <Delta now={r.expense} prev={r.prev.expense} lowerIsBetter /></span>
        </div>
      </div>

      <Section icon="🧰" title="Gestisci" hint="Risparmi, limiti di spesa, spese in due e abbonamenti." />
      <button className="card row savings-tile" onClick={() => nav.game('piggy')}>
        <span className="savings-mini" aria-hidden>🐷</span>
        <span className="col grow" style={{ gap: 2, textAlign: 'left' }}>
          <span className="small muted" style={{ fontWeight: 700 }}>{s.core.jars?.length ? `${s.core.jars.length + 1} salvadanai` : 'Salvadanaio'}</span>
          <b className="num" style={{ fontSize: '1.15rem' }}>{fmtMoney(savedTotal(s))} messi da parte</b>
          {s.core.savings.goal && <span className="tiny muted">🎯 {s.core.savings.goal.name}: {Math.min(100, Math.round((s.core.savings.balance / s.core.savings.goal.amount) * 100))}%</span>}
        </span>
        <IconNext />
      </button>
      <WishesCard nav={nav} />
      <LimitsCard />
      <TogetherCard />
      <SubsCard />

      <Section icon="📈" title="Andamento" hint={`Come sono andate le spese: ${r.label.toLowerCase()}.`} />
      <div className="card col">
        <div className="row between">
          <h3>Entrate e uscite</h3>
          <div className="legend"><span><i style={{ background: 'var(--in)' }} />Entrate</span><span><i style={{ background: 'var(--out)' }} />Uscite</span></div>
        </div>
        <Bars series={r.series} />
        <div className="row between small muted">
          <span>Media al giorno: <b className="num">{fmtMoney(r.avgDaily)}</b></span>
          {r.biggest && <span>Più grande: {catOf(r.biggest.category).emoji} <b className="num">{fmtMoney(r.biggest.amount)}</b></span>}
        </div>
      </div>

      {r.byCat.length > 0 && (
        <div className="card col">
          <h3>Dove vanno i soldi</h3>
          {r.byCat.map((c) => {
            const cat = catOf(c.id);
            return (
              <div key={c.id} className="cat-bar">
                <div className="row between small"><span>{cat.emoji} <b>{cat.label}</b> <span className="muted">· {c.count}</span></span><span className="num"><b>{fmtMoney(c.amount)}</b> <span className="muted">{Math.round((c.amount / r.expense) * 100)}%</span></span></div>
                <div className="track"><i style={{ width: `${(c.amount / r.byCat[0].amount) * 100}%`, background: cat.color }} /></div>
              </div>
            );
          })}
        </div>
      )}
      {r.byCatIn.length > 0 && (
        <div className="card col">
          <h3>Da dove arrivano</h3>
          {r.byCatIn.map((c) => (
            <div key={c.id} className="row between small"><span>{catOf(c.id).emoji} <b>{catOf(c.id).label}</b></span><b className="num amount-in">{fmtMoney(c.amount)}</b></div>
          ))}
        </div>
      )}

      <Section icon="🧾" title="Movimenti" hint="Tocca un movimento per cambiarlo o eliminarlo." action={{ label: `🔁 Fissi (${s.recurring.length})`, onClick: () => setRecOpen(true) }} />
      {txs.length === 0 ? (
        <div className="card empty">
          <div className="big">🐷</div>
          <p>Nessun movimento in questo periodo.</p>
          <div className="row"><button className="btn sm" onClick={() => setEdit('in')}>+ Entrata</button><button className="btn sm primary" onClick={() => setEdit('out')}>+ Uscita</button></div>
        </div>
      ) : (
        <div className="card col" style={{ gap: 0 }}>
          {txs.slice(0, period === 'year' ? 60 : 200).map((t) => {
            const c = catOf(t.category);
            return (
              <button key={t.id} className="tx" style={{ textAlign: 'left', width: '100%' }} onClick={() => setEdit(t)}>
                <div className="emo" style={{ background: `color-mix(in srgb, ${c.color} 20%, transparent)` }}>{c.emoji}</div>
                <div className="grow">
                  <div style={{ fontWeight: 700 }}>{t.note || c.label}{t.recurringId ? ' 🔁' : ''}</div>
                  <div className="muted tiny">{fmtDay(t.date)} · {c.label}</div>
                </div>
                <b className={`num ${t.kind === 'in' ? 'amount-in' : 'amount-out'}`}>{t.kind === 'in' ? '+' : '−'}{fmtMoney(t.amount)}</b>
              </button>
            );
          })}
        </div>
      )}
      {edit && <TxSheet tx={typeof edit === 'string' ? null : edit} kind={typeof edit === 'string' ? edit : edit.kind} onClose={() => setEdit(null)} />}
      {recOpen && <RecurringSheet onClose={() => setRecOpen(false)} />}
    </div>
  );
}

export function TxSheet({ tx, kind: k0, onClose }: { tx: Tx | null; kind: 'in' | 'out'; onClose: () => void }) {
  const [kind, setKind] = useState<'in' | 'out'>(tx?.kind ?? k0);
  const [amount, setAmount] = useState(tx ? (tx.amount / 100).toLocaleString('it-IT', { minimumFractionDigits: 2 }) : '');
  const cats = kind === 'in' ? IN_CATS : OUT_CATS;
  const [category, setCategory] = useState(tx?.category ?? cats[0].id);
  const [date, setDate] = useState(tx?.date ?? today());
  const [note, setNote] = useState(tx?.note ?? '');
  const cents = parseAmount(amount);
  const save = () => {
    if (!cents) return;
    saveTx({ id: tx?.id, kind, amount: cents, category: cats.some((c) => c.id === category) ? category : cats[0].id, date, note: note.trim() || undefined, recurringId: tx?.recurringId });
    play('coin');
    onClose();
  };
  return (
    <Sheet title={tx ? 'Modifica movimento' : 'Nuovo movimento'} onClose={onClose}>
      <Seg value={kind} onChange={(v) => { setKind(v); setCategory((v === 'in' ? IN_CATS : OUT_CATS)[0].id); }} options={[['out', '⬆️ Uscita'], ['in', '⬇️ Entrata']]} />
      <input className={`big-amount num ${kind === 'in' ? 'amount-in' : 'amount-out'}`} inputMode="decimal" placeholder="0,00 €" autoFocus={!tx} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Importo in euro" onKeyDown={(e) => e.key === 'Enter' && save()} />
      <div className="cat-pick">
        {cats.map((c) => <button key={c.id} className={category === c.id ? 'on' : ''} onClick={() => setCategory(c.id)}><span>{c.emoji}</span>{c.label}</button>)}
      </div>
      <div className="grid2">
        <label className="field"><span>Giorno</span><input className="input" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
        <label className="field"><span>Nota</span><input className="input" value={note} maxLength={60} placeholder="Es. pizza con Giulia" onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      <button className="btn primary block" disabled={!cents} onClick={save}>{tx ? 'Salva' : 'Aggiungi'}</button>
      {tx && <button className="btn danger block" onClick={async () => { if (await confirmDialog('Eliminare questo movimento?', 'Elimina', true)) { deleteTx(tx.id); onClose(); } }}>Elimina</button>}
    </Sheet>
  );
}

function RecurringSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [kind, setKind] = useState<'in' | 'out'>('out');
  const [amount, setAmount] = useState('');
  const cats = kind === 'in' ? IN_CATS : OUT_CATS;
  const [category, setCategory] = useState(cats[0].id);
  const [day, setDay] = useState(1);
  const [note, setNote] = useState('');
  const cents = parseAmount(amount);
  return (
    <Sheet title="Fissi ogni mese" onClose={onClose}>
      <p className="small muted">Stipendio, affitto, abbonamenti: vengono aggiunti da soli ogni mese, nel giorno scelto.</p>
      {s.recurring.map((r) => (
        <div key={r.id} className="tx">
          <div className="emo" style={{ background: 'var(--surface-2)' }}>{catOf(r.category).emoji}</div>
          <div className="grow"><b>{r.note || catOf(r.category).label}</b><div className="tiny muted">Ogni mese il giorno {r.day}</div></div>
          <b className={`num ${r.kind === 'in' ? 'amount-in' : 'amount-out'}`}>{r.kind === 'in' ? '+' : '−'}{fmtMoney(r.amount)}</b>
          <button className="icon-btn" aria-label="Elimina" onClick={async () => { if (await confirmDialog('Smettere di aggiungerlo ogni mese? I movimenti già aggiunti restano.', 'Elimina', true)) deleteRecurring(r.id); }}>🗑️</button>
        </div>
      ))}
      <div className="card col" style={{ background: 'var(--surface-2)', boxShadow: 'none' }}>
        <h3>Aggiungi</h3>
        <Seg value={kind} onChange={(v) => { setKind(v); setCategory((v === 'in' ? IN_CATS : OUT_CATS)[0].id); }} options={[['out', 'Uscita'], ['in', 'Entrata']]} />
        <div className="grid2">
          <label className="field"><span>Importo €</span><input className="input" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          <label className="field"><span>Giorno del mese</span><input className="input" type="number" min={1} max={28} value={day} onChange={(e) => setDay(Math.max(1, Math.min(28, Number(e.target.value) || 1)))} /></label>
        </div>
        <label className="field"><span>Nome</span><input className="input" value={note} placeholder="Es. Affitto" onChange={(e) => setNote(e.target.value)} /></label>
        <div className="chips">{cats.map((c) => <button key={c.id} className={`chip ${category === c.id ? 'on' : ''}`} onClick={() => setCategory(c.id)}>{c.emoji} {c.label}</button>)}</div>
        <button className="btn primary" disabled={!cents} onClick={() => {
          const t = today();
          saveRecurring({ kind, amount: cents!, category, day, note: note.trim() || undefined, from: t.slice(0, 7) });
          setAmount(''); setNote('');
          play('coin');
        }}>Aggiungi</button>
      </div>
    </Sheet>
  );
}
