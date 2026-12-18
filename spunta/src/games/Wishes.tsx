// Lista dei desideri: aspetti qualche giorno prima di comprare. Se rinunci, i soldi vanno nel salvadanaio.
import { useState } from 'react';
import { diffDays, addDays, today } from '../lib/dates';
import { buyWish, deleteWish, MAIN_JAR, saveForWish, saveWish, skipWish, useStore, wishReady } from '../lib/store';
import { fmtMoney, parseAmount } from '../lib/money';
import { confetti, play } from '../lib/feel';
import type { Wish } from '../lib/types';
import { confirmDialog, Sheet } from '../components/Sheet';
import { JarSheet } from '../components/Jars';
import { IconNext, IconPlus } from '../components/Icons';
import type { Nav } from '../App';

const WISH_EMOJIS = ['🎁', '📱', '💻', '🎧', '🎮', '👟', '👗', '👜', '⌚', '📷', '🛋️', '🎸', '📚', '💄', '🚲', '✨'];

export function WishesCard({ nav }: { nav: Nav }) {
  const s = useStore();
  const waiting = s.wishes.filter((w) => w.status === 'wait' || w.status === 'saving');
  const ready = waiting.filter((w) => w.status === 'wait' && wishReady(w)).length;
  const saved = s.wishes.filter((w) => w.status === 'skipped').reduce((n, w) => n + w.price, 0);
  return (
    <button className="card row savings-tile" onClick={() => nav.game('wishes')}>
      <span className="savings-mini" aria-hidden style={{ background: 'linear-gradient(135deg,#f72585,#ffd166)' }}>🎁</span>
      <span className="col grow" style={{ gap: 2, textAlign: 'left' }}>
        <span className="small muted" style={{ fontWeight: 700 }}>Lista dei desideri</span>
        <b style={{ fontSize: '1rem' }}>{waiting.length ? `${waiting.length} ${waiting.length === 1 ? 'desiderio' : 'desideri'}${ready ? ` · ${ready} da decidere` : ''}` : 'Cosa vorresti comprare?'}</b>
        {saved > 0 && <span className="tiny muted">💪 Risparmiati rinunciando: {fmtMoney(saved)}</span>}
      </span>
      <IconNext />
    </button>
  );
}

export default function Wishes() {
  const s = useStore();
  const [edit, setEdit] = useState<Wish | 'new' | null>(null);
  const [skip, setSkip] = useState<Wish | null>(null);
  const [saveFor, setSaveFor] = useState<Wish | null>(null);
  const open = s.wishes.filter((w) => w.status === 'wait' || w.status === 'saving');
  const done = s.wishes.filter((w) => w.status === 'bought' || w.status === 'skipped');
  const saved = s.wishes.filter((w) => w.status === 'skipped').reduce((n, w) => n + w.price, 0);

  return (
    <div className="trip-wrap">
      <div className="card row">
        <span style={{ fontSize: '2rem' }}>⏳</span>
        <div className="grow">
          <b>La regola dei 7 giorni</b>
          <div className="muted small">Segna quello che vorresti comprare e aspetta qualche giorno. Se poi ci rinunci, i soldi finiscono in un salvadanaio e vinci una capsula.</div>
        </div>
      </div>
      {saved > 0 && <div className="card row"><span style={{ fontSize: '1.6rem' }}>💪</span><b className="grow">Hai risparmiato {fmtMoney(saved)} rinunciando</b></div>}
      <button className="btn primary block" onClick={() => setEdit('new')}><IconPlus /> Nuovo desiderio</button>
      {open.map((w) => <WishRow key={w.id} w={w} onEdit={() => setEdit(w)} onSkip={() => setSkip(w)} onSaveFor={() => setSaveFor(w)} />)}
      {open.length === 0 && <div className="card empty tight"><div className="big">🛍️</div><p>Niente in lista. Hai visto qualcosa che ti piace? Segnalo qui prima di comprarlo.</p></div>}
      {done.length > 0 && <div className="section-title"><h2>Decisi</h2></div>}
      {done.slice(0, 20).map((w) => (
        <div key={w.id} className="card row wish-done">
          <span className="food-img">{w.emoji}</span>
          <span className="grow small"><b>{w.name}</b><br /><span className="muted">{w.status === 'bought' ? '🛍️ Comprato' : '💪 Ci hai rinunciato'} · {fmtMoney(w.price)}</span></span>
          <button className="btn ghost sm" aria-label={`Togli ${w.name}`} onClick={() => deleteWish(w.id)}>×</button>
        </div>
      ))}
      {edit && <WishSheet w={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {skip && <SkipSheet w={skip} onClose={() => setSkip(null)} />}
      {saveFor && (
        <JarSheet preset={{ name: saveFor.name, emoji: saveFor.emoji, amount: saveFor.price }} onClose={() => setSaveFor(null)}
          onSaved={(id) => { saveForWish(saveFor.id, id); setSaveFor(null); }} />
      )}
    </div>
  );
}

function WishRow({ w, onEdit, onSkip, onSaveFor }: { w: Wish; onEdit: () => void; onSkip: () => void; onSaveFor: () => void }) {
  const s = useStore();
  const t = today();
  const ready = wishReady(w, t);
  const left = diffDays(addDays(w.addedAt, w.wait), t);
  const pct = Math.min(100, Math.round((diffDays(t, w.addedAt) / Math.max(1, w.wait)) * 100));
  const jar = w.status === 'saving' ? s.core.jars?.find((j) => j.id === w.jarId) : undefined;
  const jarPct = jar ? Math.min(100, Math.round((jar.balance / w.price) * 100)) : 0;
  const buy = async () => {
    if (!ready && w.status === 'wait' && !(await confirmDialog(`Mancano ancora ${left} ${left === 1 ? 'giorno' : 'giorni'}. Lo compri lo stesso?`, 'Lo compro'))) return;
    buyWish(w.id);
    play('coin');
  };
  return (
    <div className={`card col wish ${ready ? 'ready' : ''}`}>
      <button className="food-main" onClick={onEdit}>
        <span className="food-img">{w.emoji}</span>
        <span className="grow">
          <b>{w.name}</b>
          <span className="num" style={{ fontWeight: 800 }}>{fmtMoney(w.price)}</span>
          {w.link && <span className="tiny muted wish-link">🔗 {w.link.replace(/^https?:\/\//, '').slice(0, 40)}</span>}
        </span>
      </button>
      {jar ? (
        <>
          <div className="row between small"><span>{jar.emoji} Nel salvadanaio «{jar.name}»</span><b className="num">{fmtMoney(jar.balance)} / {fmtMoney(w.price)}</b></div>
          <div className="progress"><i style={{ width: `${jarPct}%` }} /></div>
        </>
      ) : (
        <>
          <div className="row between small"><span>{ready ? '✅ Hai aspettato abbastanza: decidi tu!' : `⏳ Pensaci ancora ${left} ${left === 1 ? 'giorno' : 'giorni'}`}</span></div>
          <div className="progress"><i style={{ width: `${pct}%` }} /></div>
        </>
      )}
      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <button className="btn sm grow" onClick={onSkip}>💪 Ci rinuncio</button>
        {w.status === 'wait' && <button className="btn sm grow" onClick={onSaveFor}>🐷 Risparmio per questo</button>}
        <button className={`btn sm grow ${ready || (jar && jar.balance >= w.price) ? 'primary' : 'ghost'}`} onClick={buy}>🛍️ Comprato</button>
      </div>
    </div>
  );
}

function SkipSheet({ w, onClose }: { w: Wish; onClose: () => void }) {
  const s = useStore();
  const [jar, setJar] = useState(w.jarId ?? MAIN_JAR);
  const jars = [{ id: MAIN_JAR, name: 'Salvadanaio', emoji: '🐷' }, ...(s.core.jars ?? [])];
  return (
    <Sheet title="Ci rinunci? Bravo!" onClose={onClose}>
      <p className="muted">I {fmtMoney(w.price)} di «{w.name}» restano tuoi: dove li metto?</p>
      <div className="chips">{jars.map((j) => <button key={j.id} className={`chip ${jar === j.id ? 'on' : ''}`} onClick={() => setJar(j.id)}>{j.emoji} {j.name}</button>)}</div>
      <button className="btn primary block" onClick={(e) => {
        skipWish(w.id, jar);
        play('success');
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        confetti({ x: r.left + r.width / 2, y: r.top, count: 90, colors: ['#ffd43b', '#69db7c', '#fff'] });
        onClose();
      }}>💪 Metti da parte {fmtMoney(w.price)}</button>
    </Sheet>
  );
}

function WishSheet({ w, onClose }: { w?: Wish; onClose: () => void }) {
  const [name, setName] = useState(w?.name ?? '');
  const [emoji, setEmoji] = useState(w?.emoji ?? '🎁');
  const [price, setPrice] = useState(w ? String(w.price / 100).replace('.', ',') : '');
  const [link, setLink] = useState(w?.link ?? '');
  const [wait, setWait] = useState(w?.wait ?? 7);
  const cents = parseAmount(price);
  return (
    <Sheet title={w ? 'Modifica desiderio' : 'Nuovo desiderio'} onClose={onClose}>
      <label className="field"><span>Cosa vorresti?</span><input className="input" value={name} maxLength={50} placeholder="Es. Cuffie wireless" onChange={(e) => setName(e.target.value)} /></label>
      <label className="field"><span>Prezzo</span><div className="input-euro"><input className="input num" inputMode="decimal" placeholder="0,00" value={price} onChange={(e) => setPrice(e.target.value)} /><span>€</span></div></label>
      <div className="field"><span>Icona</span><div className="emoji-grid">{WISH_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>{e}</button>)}</div></div>
      <label className="field"><span>Link (facoltativo)</span><input className="input" value={link} inputMode="url" maxLength={300} placeholder="https://…" onChange={(e) => setLink(e.target.value)} /></label>
      <div className="field">
        <span>Quanto aspetti prima di decidere</span>
        <div className="chips">{[1, 3, 7, 14, 30].map((d) => <button key={d} className={`chip ${wait === d ? 'on' : ''}`} onClick={() => setWait(d)}>{d === 1 ? '1 giorno' : `${d} giorni`}</button>)}</div>
      </div>
      <button className="btn primary block" disabled={!name.trim() || !cents} onClick={() => { saveWish({ id: w?.id, name: name.trim(), emoji, price: cents!, link: link.trim() || undefined, wait }); play('pop'); onClose(); }}>{w ? 'Salva' : 'Aggiungi'}</button>
      {w && <button className="btn danger block" onClick={async () => { if (await confirmDialog(`Togliere «${w.name}»?`, 'Togli', true)) { deleteWish(w.id); onClose(); } }}>Togli dalla lista</button>}
    </Sheet>
  );
}
