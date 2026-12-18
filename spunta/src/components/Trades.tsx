// Scambi di doppioni con l'altra persona di «Insieme».
import { useState } from 'react';
import { answerTrade, cancelTrade, proposeTrade, toast, useStore } from '../lib/store';
import { ITEM_BY_ID, ITEMS, type Item } from '../lib/catalog';
import { partnerName } from '../lib/couple';
import { CollectibleCard } from './Card';
import { Seg, Sheet } from './Sheet';
import { confetti, play } from '../lib/feel';
import type { Trade } from '../lib/types';

const R = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
const byRarity = (a: Item, b: Item) => R.indexOf(a.rarity) - R.indexOf(b.rarity);
const items = (ids: string[]) => ids.map((id) => ITEM_BY_ID.get(id)).filter((x): x is Item => !!x);

function Pieces({ ids }: { ids: string[] }) {
  if (!ids.length) return <span className="tiny muted">niente</span>;
  return <span className="trade-pieces">{items(ids).map((it, i) => <span key={i} title={it.name}>{it.emoji}</span>)}</span>;
}

export function TradesSheet({ onClose, onConnect }: { onClose: () => void; onConnect: () => void }) {
  const s = useStore();
  const c = s.couple;
  const pn = partnerName(c);
  const [newOne, setNewOne] = useState(false);
  const trades = c.trades ?? [];
  const incoming = trades.filter((t) => t.to === c.me && t.status === 'open');
  const outgoing = trades.filter((t) => t.from === c.me && t.status === 'open');
  const past = trades.filter((t) => t.status !== 'open').slice(0, 10);
  const pc = c.partnerColl;
  const mineSet = new Set(Object.keys(s.core.owned).filter((k) => s.core.owned[k].count > 0));
  const myExtra = Object.keys(s.core.owned).filter((k) => s.core.owned[k].count >= 2);
  const forMe = (pc?.extra ?? []).filter((id) => !mineSet.has(id)).length;
  const forThem = pc ? myExtra.filter((id) => !pc.have.includes(id)).length : 0;

  if (!c.partner) {
    return (
      <Sheet title="🔄 Scambi di doppioni" onClose={onClose}>
        <p>Per scambiare i doppioni collega prima il telefono dell’altra persona in <b>Soldi → Insieme</b>.</p>
        <button className="btn primary block" onClick={onConnect}>Vai a «Insieme»</button>
      </Sheet>
    );
  }

  const answer = (t: Trade, yes: boolean) => {
    const r = answerTrade(t.id, yes);
    if (r === 'missing') { play('error'); toast('Non hai più tutti i doppioni richiesti: rifiuta o aspetta di trovarne altri', '🔄'); return; }
    if (yes) { play('sparkle'); confetti(); } else play('pop');
  };

  return (
    <Sheet title={`🔄 Scambi con ${pn}`} onClose={onClose}>
      <div className="card soft col" style={{ gap: 4 }}>
        <b>Hai {myExtra.length} doppioni</b>
        {pc ? (
          <span className="small muted">{forThem ? `${forThem} mancano a ${pn}` : `A ${pn} non serve nessuno dei tuoi doppioni`} · {forMe ? `${pn} ha ${forMe} doppioni che ti mancano` : `${pn} non ha doppioni che ti mancano`}</span>
        ) : (
          <span className="small muted">Non so ancora cosa ha {pn}: si aggiorna quando i telefoni si sincronizzano.</span>
        )}
      </div>
      <button className="btn primary block" onClick={() => setNewOne(true)}>＋ Proponi uno scambio</button>

      {incoming.length > 0 && <h3>Per te</h3>}
      {incoming.map((t) => (
        <div key={t.id} className="card col trade-card">
          <span className="small"><b>{pn}</b> ti dà <Pieces ids={t.give} />{t.want.length ? <> e chiede <Pieces ids={t.want} /></> : ' in regalo 🎁'}</span>
          <div className="row">
            <button className="btn primary sm grow" onClick={() => answer(t, true)}>{t.want.length ? 'Accetta' : 'Grazie!'}</button>
            <button className="btn sm grow" onClick={() => answer(t, false)}>Rifiuta</button>
          </div>
        </div>
      ))}

      {outgoing.length > 0 && <h3>Aspettano una risposta</h3>}
      {outgoing.map((t) => (
        <div key={t.id} className="card col trade-card">
          <span className="small">Dai <Pieces ids={t.give} />{t.want.length ? <> e chiedi <Pieces ids={t.want} /></> : ' in regalo'}</span>
          <button className="btn ghost sm" onClick={() => cancelTrade(t.id)}>Ritira la proposta</button>
        </div>
      ))}

      {past.length > 0 && <h3>Ultimi scambi</h3>}
      {past.map((t) => (
        <div key={t.id} className="row small trade-past">
          <span>{t.status === 'accepted' ? '✅' : t.status === 'declined' ? '❌' : '↩️'}</span>
          <span className="grow">{t.from === c.me ? 'Tu' : pn}: <Pieces ids={t.give} /> ⇄ <Pieces ids={t.want} /></span>
        </div>
      ))}
      <p className="tiny muted">Gli scambi viaggiano con la sincronizzazione di «Insieme». Si possono scambiare solo i doppioni: il pezzo che hai una volta sola resta tuo.</p>
      {newOne && <NewTrade onClose={() => setNewOne(false)} />}
    </Sheet>
  );
}

function NewTrade({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const c = s.couple;
  const pn = partnerName(c);
  const pc = c.partnerColl;
  const [tab, setTab] = useState<'give' | 'want'>('give');
  const [give, setGive] = useState<string[]>([]);
  const [want, setWant] = useState<string[]>([]);
  const myExtra = ITEMS.filter((it) => (s.core.owned[it.id]?.count ?? 0) >= 2).sort((a, b) => {
    const m = (x: Item) => (pc && !pc.have.includes(x.id) ? 0 : 1);
    return m(a) - m(b) || byRarity(a, b);
  });
  const theirExtra = items(pc?.extra ?? []).sort((a, b) => {
    const m = (x: Item) => (s.core.owned[x.id] ? 1 : 0);
    return m(a) - m(b) || byRarity(a, b);
  });
  const toggle = (list: string[], set: (v: string[]) => void, id: string) => set(list.includes(id) ? list.filter((x) => x !== id) : list.length >= 5 ? list : [...list, id]);
  const send = () => {
    if (proposeTrade(give, want)) { play('sparkle'); onClose(); } else play('error');
  };
  const shown = tab === 'give' ? myExtra : theirExtra;
  const picked = tab === 'give' ? give : want;
  return (
    <Sheet title="Nuovo scambio" onClose={onClose}>
      <Seg value={tab} onChange={setTab} options={[['give', `Dai (${give.length})`], ['want', `Chiedi (${want.length})`]]} />
      {tab === 'give' && !myExtra.length && <p className="muted">Non hai doppioni da dare. Apri altre capsule!</p>}
      {tab === 'want' && !theirExtra.length && <p className="muted">{pc ? `${pn} non ha doppioni in questo momento.` : `Non so ancora quali doppioni ha ${pn}: aspetta la prossima sincronizzazione. Puoi comunque mandare un regalo.`}</p>}
      <div className="items-grid">
        {shown.map((it) => {
          const tag = tab === 'give' ? (pc && !pc.have.includes(it.id) ? 'Non ce l’ha' : '') : !s.core.owned[it.id] ? 'Ti manca' : '';
          return (
            <div key={it.id} className={`trade-pick ${picked.includes(it.id) ? 'on' : ''}`}>
              <CollectibleCard item={it} count={tab === 'give' ? s.core.owned[it.id].count : undefined} onClick={() => toggle(picked, tab === 'give' ? setGive : setWant, it.id)} />
              {tag && <span className="trade-tag">{tag}</span>}
            </div>
          );
        })}
      </div>
      <div className="card soft small">Dai <Pieces ids={give} /> {want.length ? <>e chiedi <Pieces ids={want} /></> : give.length ? '(regalo 🎁)' : ''}</div>
      <button className="btn primary block" disabled={!give.length && !want.length} onClick={send}>Manda la proposta a {pn}</button>
      <p className="tiny muted">Fino a 5 pezzi per parte. I doppioni che dai restano da parte finché {pn} risponde.</p>
    </Sheet>
  );
}
