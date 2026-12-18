// "Insieme": spese divise e lista condivisa con un'altra persona, sincronizzate tra due telefoni con un codice.
import { useState } from 'react';
import { fmtDay } from '../lib/dates';
import { fmtMoney, OUT_CATS, parseAmount } from '../lib/money';
import { balanceOf, decodeSync, encodeSync, myCost, nameOf, owedOf, partnerName, payloadOf, SHARE_OPTIONS, SPLIT_EMOJIS } from '../lib/couple';
import { collSummary, ensureRoom, setLive, addListItem, addSplit, clearDoneList, deleteListItem, deleteSplit, getState, markSent, receiveSync, resetCouple, setAddMine, setPartnerName, settleUp, toast, toggleListItem, useStore } from '../lib/store';
import { confirmDialog, Seg, Sheet, Switch } from './Sheet';
import { IconNext } from './Icons';
import { play } from '../lib/feel';
import { newRoom } from '../lib/live';
import { useLiveStatus } from '../lib/liveSync';

function BalanceLine() {
  const s = useStore();
  const b = balanceOf(s.couple);
  const p = partnerName(s.couple);
  if (!b) return <span>Siete pari 🤝</span>;
  return b > 0 ? <span><b>{p}</b> ti deve <b className="num amount-in">{fmtMoney(b)}</b></span> : <span>Devi <b className="num amount-out">{fmtMoney(-b)}</b> a <b>{p}</b></span>;
}

/** Riquadro in "Soldi". */
export function TogetherCard() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const c = s.couple;
  return (
    <>
      <button className="card row" onClick={() => setOpen(true)} style={{ textAlign: 'left' }}>
        <span className="savings-mini" aria-hidden style={{ background: 'linear-gradient(135deg,#ff6fb1,#22b8cf)' }}>👫</span>
        <span className="col grow" style={{ gap: 2 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>Insieme · spese divise e lista</span>
          {c.items.length || c.partner ? <span className="small"><BalanceLine /></span> : <span className="small">Dividi le spese con un’altra persona e tenete i telefoni allineati</span>}
          {c.list.some((x) => !x.done) && <span className="tiny muted">📝 {c.list.filter((x) => !x.done).length} cose nella lista</span>}
        </span>
        <IconNext />
      </button>
      {open && <TogetherSheet onClose={() => setOpen(false)} />}
    </>
  );
}

type Tab = 'spese' | 'lista' | 'collega';

export function TogetherSheet({ onClose, start = 'spese' }: { onClose: () => void; start?: Tab }) {
  const s = useStore();
  const [tab, setTab] = useState<Tab>(start);
  const c = s.couple;
  return (
    <Sheet title="👫 Insieme" onClose={onClose}>
      <Seg value={tab} onChange={setTab} options={[['spese', 'Spese'], ['lista', 'Lista'], ['collega', c.partner && !c.partnerLocal ? 'Sincronizza' : 'Collega']]} />
      {tab === 'spese' && <Splits />}
      {tab === 'lista' && <SharedList />}
      {tab === 'collega' && <Link />}
    </Sheet>
  );
}

function Splits() {
  const s = useStore();
  const c = s.couple;
  const [adding, setAdding] = useState(false);
  const p = partnerName(c);
  const b = balanceOf(c);
  return (
    <>
      <div className={`card grad col together-hero ${b > 0 ? 'plus' : b < 0 ? 'minus' : ''}`}>
        <span className="small" style={{ fontWeight: 700 }}>Saldo con {p}</span>
        <span style={{ fontSize: '1.1rem' }}><BalanceLine /></span>
        {b !== 0 && <button className="btn sm" style={{ alignSelf: 'flex-start', background: 'var(--surface-solid)', color: 'var(--text)' }} onClick={async () => { if (await confirmDialog(b > 0 ? `${p} ti ha dato ${fmtMoney(b)}?` : `Hai dato ${fmtMoney(-b)} a ${p}?`, 'Sì, pareggia')) { settleUp(); play('coin'); } }}>🤝 Pareggia i conti</button>}
      </div>
      <button className="btn primary block" onClick={() => setAdding(true)}>+ Spesa divisa</button>
      {c.items.length > 0 && (
        <div className="card col" style={{ gap: 0 }}>
          {c.items.slice(0, 60).map((x) => {
            const mine = x.paidBy === c.me;
            const owed = owedOf(x);
            return (
              <div key={x.id} className="tx">
                <div className="emo" style={{ background: 'var(--surface-2)' }}>{x.emoji}</div>
                <div className="grow">
                  <div style={{ fontWeight: 700 }}>{x.desc}</div>
                  <div className="muted tiny">{fmtDay(x.date)} · {x.settle ? `${nameOf(c, x.paidBy)} ha pagato ${nameOf(c, mine ? c.partner : c.me, 'te')}` : `ha pagato ${nameOf(c, x.paidBy, 'tu')}${x.share === 100 ? ' · offerto' : x.share === 0 ? ' · tutto per l’altro' : ' · a metà'}`}</div>
                </div>
                <div className="col" style={{ alignItems: 'flex-end', gap: 0 }}>
                  <b className="num">{fmtMoney(x.amount)}</b>
                  {!x.settle && owed > 0 && <span className={`tiny num ${mine ? 'amount-in' : 'amount-out'}`}>{mine ? '+' : '−'}{fmtMoney(owed)}</span>}
                </div>
                <button className="icon-btn sm" aria-label={`Elimina ${x.desc}`} onClick={async () => { if (await confirmDialog(`Eliminare «${x.desc}»? Sparirà anche dall’altro telefono alla prossima sincronizzazione.`, 'Elimina', true)) deleteSplit(x.id); }}>×</button>
              </div>
            );
          })}
        </div>
      )}
      {!c.items.length && <div className="card empty"><div className="big">🧾</div><p>Nessuna spesa divisa. Segna chi ha pagato e come dividerla: il saldo si calcola da solo.</p></div>}
      <div className="row between"><span className="small">Segna la mia parte tra le mie uscite</span><Switch on={c.addMine} onChange={setAddMine} label="Segna la mia parte tra le uscite" /></div>
      {adding && <SplitSheet onClose={() => setAdding(false)} />}
    </>
  );
}

function SplitSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const c = s.couple;
  const [desc, setDesc] = useState('');
  const [emoji, setEmoji] = useState('🛒');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState<'me' | 'partner'>('me');
  const [share, setShare] = useState(50);
  const [category, setCategory] = useState('spesa');
  const [pname, setPname] = useState(c.partner ? c.names[c.partner] ?? '' : '');
  const cents = parseAmount(amount);
  const preview = cents ? myCost({ ...c, me: 'me' }, { id: '', date: '', desc: '', emoji: '', amount: cents, paidBy: paidBy === 'me' ? 'me' : 'p', share, at: 0 }) : 0;
  const save = () => {
    if (!cents || !desc.trim()) return;
    if (pname.trim() && pname.trim() !== (c.partner ? c.names[c.partner] : '')) setPartnerName(pname);
    addSplit({ desc: desc.trim(), emoji, amount: cents, paidBy, share, category });
    play('coin');
    onClose();
  };
  return (
    <Sheet title="Spesa divisa" onClose={onClose}>
      {!c.partner && <label className="field"><span>Con chi dividi?</span><input className="input" value={pname} maxLength={20} placeholder="Nome" onChange={(e) => setPname(e.target.value)} /></label>}
      <div className="row">
        <label className="field grow"><span>Cosa</span><input className="input" value={desc} maxLength={40} placeholder="Es. Spesa, pizza, benzina" onChange={(e) => setDesc(e.target.value)} /></label>
        <label className="field" style={{ width: 120 }}><span>Totale €</span><input className="input num" inputMode="decimal" value={amount} placeholder="0,00" onChange={(e) => setAmount(e.target.value)} /></label>
      </div>
      <div className="emoji-grid">{SPLIT_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div>
      <div className="field"><span>Chi ha pagato?</span><Seg value={paidBy} onChange={setPaidBy} options={[['me', 'Io'], ['partner', pname.trim() || partnerName(c)]]} /></div>
      <div className="field">
        <span>Come la dividete?</span>
        <div className="col" style={{ gap: 6 }}>
          {SHARE_OPTIONS.map((o) => (
            <button key={o.share} className={`choice ${share === o.share ? 'on' : ''}`} onClick={() => setShare(o.share)}>
              <b>{o.label}</b> <span className="tiny muted">{o.hint}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="field"><span>Categoria</span><div className="chips scroll">{OUT_CATS.map((x) => <button key={x.id} className={`chip ${category === x.id ? 'on' : ''}`} onClick={() => setCategory(x.id)}>{x.emoji} {x.label}</button>)}</div></div>
      {cents ? <p className="small muted">La tua parte: <b className="num">{fmtMoney(preview)}</b>{c.addMine && preview > 0 ? ' (la segno tra le tue uscite)' : ''}</p> : null}
      <button className="btn primary block" disabled={!cents || !desc.trim()} onClick={save}>Aggiungi</button>
    </Sheet>
  );
}

function SharedList() {
  const s = useStore();
  const c = s.couple;
  const [text, setText] = useState('');
  const [who, setWho] = useState<'' | 'me' | 'partner'>('');
  const todo = c.list.filter((x) => !x.done);
  const done = c.list.filter((x) => x.done);
  const add = () => {
    if (!text.trim()) return;
    addListItem(text, who || undefined);
    setText('');
  };
  return (
    <>
      <p className="small muted">Lista della spesa e faccende in comune{c.partner && !c.partnerLocal ? `: la vede anche ${partnerName(c)}` : ''}.</p>
      <div className="row">
        <input className="input grow" value={text} maxLength={60} placeholder="Latte, lavatrice, regalo per…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn primary" onClick={add} disabled={!text.trim()}>+</button>
      </div>
      <div className="chips">
        <span className="tiny muted">A chi tocca?</span>
        {([['', 'A chiunque'], ['me', 'A me'], ['partner', `A ${partnerName(c)}`]] as const).map(([v, l]) => <button key={v} className={`chip ${who === v ? 'on' : ''}`} onClick={() => setWho(v)}>{l}</button>)}
      </div>
      <div className="col" style={{ gap: 6 }}>
        {[...todo, ...done].map((x) => (
          <div key={x.id} className={`card tight row list-row ${x.done ? 'done' : ''}`}>
            <button className={`habit-check ${x.done ? 'on' : ''}`} aria-pressed={x.done} aria-label={x.text} onClick={() => { toggleListItem(x.id); play(x.done ? 'tick' : 'pop'); }}>{x.done ? '✓' : ''}</button>
            <span className="grow">{x.text}</span>
            {x.who && <span className="chip tiny">{x.who === c.me ? 'Tu' : partnerName(c)}</span>}
            <button className="icon-btn sm" aria-label={`Elimina ${x.text}`} onClick={() => deleteListItem(x.id)}>×</button>
          </div>
        ))}
      </div>
      {!c.list.length && <div className="card empty"><div className="big">📝</div><p>La lista è vuota.</p></div>}
      {done.length > 0 && <button className="link" onClick={clearDoneList}>Togli le {done.length} cose fatte</button>}
    </>
  );
}

function Link() {
  const s = useStore();
  const c = s.couple;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const paired = c.partner && !c.partnerLocal;
  const p = partnerName(c);

  const send = async () => {
    ensureRoom(newRoom);
    const st = getState();
    const code = await encodeSync(payloadOf(st.couple, st.core.name || 'Io', collSummary(st)));
    const msg = `🦜 Aggiornamento di Spunta da ${st.core.name || 'me'}.\nCopia tutto questo messaggio, apri Spunta → Soldi → Insieme → ${paired ? 'Sincronizza' : 'Collega'} e tocca «Incolla e ricevi».\n\n${code}`;
    let ok = false;
    try {
      if (navigator.share) {
        await navigator.share({ text: msg });
        ok = true;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    if (!ok) {
      try {
        await navigator.clipboard.writeText(msg);
        toast('Copiato: incollalo in un messaggio', '📋');
        ok = true;
      } catch {
        setText(msg);
        toast('Copia il testo qui sotto e mandalo', '📋');
      }
    }
    if (ok) markSent();
  };

  const receive = async (raw?: string) => {
    setBusy(true);
    let src = raw ?? text;
    if (!src) {
      try {
        src = await navigator.clipboard.readText();
      } catch {
        toast('Incolla il messaggio nel riquadro', '📋');
        setBusy(false);
        return;
      }
    }
    const pl = await decodeSync(src);
    setBusy(false);
    if (!pl) {
      toast('Non trovo un codice di Spunta in questo testo', '⚠️');
      return;
    }
    const r = receiveSync(pl);
    if (!r.ok) {
      toast(r.error === 'self' ? 'Questo è il tuo codice: va aperto sull’altro telefono' : `Questo codice è di un’altra persona, non di ${p}`, '⚠️');
      return;
    }
    setText('');
    play('success');
    toast(r.partnerNew ? `Collegato con ${pl.from.name}! 🎉` : r.added ? `Fatto: ${r.added} novità da ${pl.from.name}` : 'Già tutto allineato', '👫');
  };

  return (
    <>
      <LiveCard />
      <div className="card col steps-howto">
        <b>{paired ? `Collegato con ${p} ✓` : 'Collega due telefoni'}</b>
        {paired && c.room && c.live ? (
          <span className="small">Le spese divise e la lista si aggiornano da sole su tutti e due i telefoni mentre Spunta è aperta. Il messaggio qui sotto serve solo se il tempo reale non funziona o è spento.</span>
        ) : (
          <ol className="small">
            <li>Tocca <b>Manda il codice</b> e invialo a {paired ? p : 'l’altra persona'} su WhatsApp o per messaggio.</li>
            <li>Sull’altro telefono: copia il messaggio, apri Spunta → Soldi → Insieme → Collega e tocca <b>Incolla e ricevi</b>.</li>
            <li>Fatto: basta una volta. Da lì in poi le novità arrivano da sole, in tempo reale.</li>
          </ol>
        )}
      </div>
      <button className="btn primary block" onClick={send}>📤 {paired && c.room ? 'Manda aggiornamento' : 'Manda il codice'}</button>
      <button className="btn block" disabled={busy} onClick={() => receive()}>📥 Incolla e ricevi</button>
      <label className="field">
        <span>Oppure incolla qui il messaggio</span>
        <textarea className="input" rows={3} value={text} placeholder="SPUNTA1:…" onChange={(e) => setText(e.target.value)} />
      </label>
      {text && <button className="btn block" onClick={() => receive(text)}>Ricevi</button>}
      <div className="tiny muted">
        {c.lastSent ? `Ultimo invio: ${new Date(c.lastSent).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}. ` : ''}
        {c.lastGot ? `Ultima ricezione: ${new Date(c.lastGot).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}.` : ''}
      </div>
      {c.partner && <button className="link danger" onClick={async () => { if (await confirmDialog(`Scollegare ${p}? Spese divise e lista di questo telefono vengono cancellate.`, 'Scollega', true)) resetCouple(); }}>Scollega e ricomincia</button>}
    </>
  );
}

const STATUS: Record<string, [string, string]> = {
  on: ['🟢', 'In tempo reale: connesso'],
  connecting: ['🟡', 'Mi collego…'],
  error: ['🟠', 'Senza connessione: riprovo da solo'],
  off: ['⚪', 'Tempo reale spento'],
};

/** Stato del tempo reale e interruttore. */
function LiveCard() {
  const s = useStore();
  const st = useLiveStatus();
  const c = s.couple;
  const paired = c.partner && !c.partnerLocal;
  if (!c.room) return null;
  const [dot, label] = STATUS[c.live ? st : 'off'];
  return (
    <div className="card col live-card">
      <div className="row between">
        <span className="row" style={{ gap: 8 }}><span aria-hidden>{dot}</span><b>{label}</b></span>
        <Switch on={c.live} onChange={setLive} label="Sincronizzazione in tempo reale" />
      </div>
      <span className="tiny muted">
        {paired ? `Le novità tra te e ${partnerName(c)} arrivano da sole mentre Spunta è aperta. ` : 'In attesa che l’altra persona riceva il codice. '}
        I dati passano cifrati da un servizio gratuito (ntfy.sh): senza la vostra chiave nessuno può leggerli. Se un telefono resta chiuso più di 12 ore, al ritorno basta riaprire l’app su tutti e due.
      </span>
    </div>
  );
}
