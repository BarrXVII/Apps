import { PippoBird } from '../components/Pippo';
import { WardrobeSheet } from '../components/Wardrobe';
import { hasWear, WEAR } from '../lib/wear';
import { DECOR, hasDecor } from '../lib/house';
import { petNeed, petNow } from '../lib/pet';
import { TradesSheet } from '../components/Trades';
import { partnerName } from '../lib/couple';
import { useState } from 'react';
import { ITEMS, RARITY_LABEL, SETS, type Item } from '../lib/catalog';
import { CAPSULE_INFO, CAPSULES, collectionProgress, CRAFT_COST, setProgress, TROPHIES } from '../lib/rewards';
import { claimTrophy, craft, useStore } from '../lib/store';
import { CollectibleCard, RarityTag } from '../components/Card';
import { Seg, Sheet } from '../components/Sheet';
import { THEMES } from '../lib/themes';
import { confetti, play } from '../lib/feel';
import type { Nav } from '../App';

export default function Collection({ nav }: { nav: Nav }) {
  const s = useStore();
  const [view, setView] = useState<'sets' | 'trophies'>('sets');
  const [wardrobe, setWardrobe] = useState(false);
  const [trades, setTrades] = useState(false);
  const tradeIn = (s.couple.trades ?? []).filter((t) => t.to === s.couple.me && t.status === 'open').length;
  const dupes = Object.values(s.core.owned).filter((o) => o.count >= 2).length;
  const [openSet, setOpenSet] = useState<string | null>(null);
  const p = collectionProgress(s.core);
  const caps = CAPSULES.reduce((n, c) => n + s.core.capsules[c], 0);
  const claimable = TROPHIES.filter((t) => !s.core.trophies.includes(t.id) && t.progress(s)[0] >= t.progress(s)[1]).length;

  return (
    <div className="screen">
      <h1>Collezione</h1>
      <div className="card grad col">
        <div className="row between">
          <div>
            <div className="muted small" style={{ fontWeight: 700 }}>Pezzi trovati</div>
            <h2 className="num" style={{ fontSize: '1.5rem' }}>{p.have} / {p.total}</h2>
            <div className="small muted">✨ {p.shiny} brillanti · {s.core.dust} polvere di stelle</div>
          </div>
          <div style={{ fontSize: '3rem' }}>🗃️</div>
        </div>
        <div className="xpbar"><i style={{ width: `${(p.have / p.total) * 100}%` }} /></div>
      </div>

      <button className="card row" style={{ textAlign: 'left' }} onClick={() => nav.game('capsules')}>
        <span style={{ fontSize: '2.2rem' }}>🎰</span>
        <span className="grow">
          <b>{caps > 0 ? `Hai ${caps} capsule da aprire` : 'Macchina delle capsule'}</b>
          <br />
          <span className="small muted">{CAPSULES.map((c) => `${CAPSULE_INFO[c].emoji} ${s.core.capsules[c]}`).join('  ')}</span>
        </span>
        <span className="btn primary sm">Apri</span>
      </button>

      <button className="card row" style={{ textAlign: 'left' }} onClick={() => setWardrobe(true)}>
        <PippoBird size={56} wear={s.core.wear.on} />
        <span className="grow">
          <b>Guardaroba di Pippo</b>
          <br />
          <span className="small muted">{WEAR.filter((w) => hasWear(s, w)).length} accessori su {WEAR.length}: cappelli, occhiali, sciarpe…</span>
        </span>
        <span className="btn sm">Vesti</span>
      </button>
      <button className="card row" style={{ textAlign: 'left' }} onClick={() => nav.game('house')}>
        <span style={{ fontSize: '2.2rem' }}>🏠</span>
        <span className="grow">
          <b>Casetta di Pippo{s.core.pet && petNeed(petNow(s.core.pet)) ? ' · ha bisogno di te' : ''}</b>
          <br />
          <span className="small muted">{DECOR.filter((d) => hasDecor(s, d)).length} arredi su {DECOR.length} · accudiscilo e metti in mostra i tuoi pezzi</span>
        </span>
        <span className="btn sm">Entra</span>
      </button>
      <button className="card row" style={{ textAlign: 'left' }} onClick={() => setTrades(true)}>
        <span style={{ fontSize: '2.2rem' }}>🔄</span>
        <span className="grow">
          <b>{tradeIn ? `${tradeIn} ${tradeIn === 1 ? 'proposta' : 'proposte'} di scambio per te` : 'Scambi di doppioni'}</b>
          <br />
          <span className="small muted">{s.couple.partner ? `Hai ${dupes} doppioni da scambiare con ${partnerName(s.couple)}` : 'Scambia i doppioni con chi è collegato a «Insieme»'}</span>
        </span>
        <span className={`btn sm ${tradeIn ? 'primary' : ''}`}>Scambia</span>
      </button>
      {trades && <TradesSheet onClose={() => setTrades(false)} onConnect={() => { setTrades(false); nav.tab('money'); }} />}
      {wardrobe && <WardrobeSheet onClose={() => setWardrobe(false)} />}

      <Seg value={view} onChange={setView} options={[['sets', `Serie (${SETS.length})`], ['trophies', `Trofei${claimable ? ` · ${claimable} 🎁` : ''}`]]} />

      {view === 'sets' ? (
        <div className="col">
          {SETS.map((set) => {
            const sp = setProgress(s.core, set.id);
            const theme = set.reward.theme ? THEMES.find((t) => t.id === set.reward.theme) : null;
            return (
              <button key={set.id} className="set-card" onClick={() => setOpenSet(set.id)}>
                <span className="si" style={{ background: `linear-gradient(150deg, ${set.colors[0]}, ${set.colors[1]})` }}>{set.icon}</span>
                <span className="grow col" style={{ gap: 4 }}>
                  <span className="row between"><b>{set.name}</b><span className="small num muted">{sp.have}/{sp.total}{sp.complete ? ' ✅' : ''}</span></span>
                  <span className="progress"><i style={{ width: `${(sp.have / sp.total) * 100}%` }} /></span>
                  <span className="tiny muted">Premio: {theme ? `tema “${theme.name}” e ` : ''}titolo “{set.reward.title}”</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="card col" style={{ gap: 0 }}>
          {TROPHIES.map((t) => {
            const [v, max] = t.progress(s);
            const claimed = s.core.trophies.includes(t.id);
            const ready = !claimed && v >= max;
            return (
              <div key={t.id} className={`trophy ${claimed ? 'claimed' : ready ? '' : 'locked'}`}>
                <div className="te">{t.emoji}</div>
                <div className="grow col" style={{ gap: 3 }}>
                  <b>{t.name}</b>
                  <span className="tiny muted">{t.desc} · premio {CAPSULE_INFO[t.reward].emoji}</span>
                  {!claimed && <span className="progress"><i style={{ width: `${Math.min(1, v / max) * 100}%` }} /></span>}
                </div>
                {claimed ? <span className="small muted">✓</span> : ready ? (
                  <button className="btn primary sm" onClick={(e) => { claimTrophy(t.id); play('reveal'); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); confetti({ x: r.left, y: r.top, count: 80 }); }}>Riscatta</button>
                ) : <span className="tiny muted num">{Math.min(v, max)}/{max}</span>}
              </div>
            );
          })}
        </div>
      )}
      {openSet && <SetSheet id={openSet} onClose={() => setOpenSet(null)} />}
    </div>
  );
}

function SetSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore();
  const set = SETS.find((x) => x.id === id)!;
  const items = ITEMS.filter((i) => i.set === id);
  const [shinyView, setShinyView] = useState(false);
  const [detail, setDetail] = useState<Item | null>(null);
  const sp = setProgress(s.core, id);
  return (
    <Sheet title={`${set.icon} ${set.name}`} onClose={onClose}>
      <div className="row between">
        <span className="small muted">{sp.have}/{sp.total} trovati · ✨ {sp.shiny} brillanti</span>
        <button className={`chip ${shinyView ? 'on' : ''}`} onClick={() => setShinyView(!shinyView)}>✨ Brillanti</button>
      </div>
      {sp.complete && <div className="banner">🏆 Serie completa! {set.reward.theme ? 'Tema sbloccato nelle impostazioni.' : `Sei “${set.reward.title}”.`}</div>}
      <div className="items-grid">
        {items.map((it) => {
          const o = s.core.owned[it.id];
          const owned = shinyView ? (o?.shiny ?? 0) > 0 : !!o;
          return <CollectibleCard key={it.id} item={it} owned={owned} shiny={shinyView && owned} count={shinyView ? o?.shiny : o?.count} onClick={() => setDetail(it)} />;
        })}
      </div>
      {detail && <ItemSheet item={detail} shiny={shinyView} onClose={() => setDetail(null)} />}
    </Sheet>
  );
}

function ItemSheet({ item, shiny, onClose }: { item: Item; shiny: boolean; onClose: () => void }) {
  const s = useStore();
  const o = s.core.owned[item.id];
  const owned = shiny ? (o?.shiny ?? 0) > 0 : !!o;
  const cost = CRAFT_COST[item.rarity] * (shiny ? 3 : 1);
  return (
    <Sheet onClose={onClose}>
      <div className="col" style={{ alignItems: 'center', textAlign: 'center', gap: 12 }}>
        <CollectibleCard item={item} owned={owned} shiny={shiny && owned} big />
        <div className="row"><RarityTag r={item.rarity} />{shiny && <span className="rar" style={{ background: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc)' }}>✨ Brillante</span>}</div>
        <h2>{owned ? item.name : 'Pezzo misterioso'}</h2>
        {owned ? (
          <p className="small muted">Trovato il {o!.first.split('-').reverse().join('/')} · copie: {o!.count}{o!.shiny ? ` · brillanti: ${o!.shiny}` : ''}</p>
        ) : (
          <>
            <p className="small muted">Esce dalle capsule ({RARITY_LABEL[item.rarity].toLowerCase()}), oppure puoi crearlo con la polvere di stelle che ottieni dai doppioni.</p>
            <button className="btn primary" disabled={s.core.dust < cost} onClick={() => { if (craft(item.id, shiny)) { play('reveal'); confetti({ count: 90 }); } }}>
              Crea con {cost} ✨ {s.core.dust < cost ? `(ne hai ${s.core.dust})` : ''}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
