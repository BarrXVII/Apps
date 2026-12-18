// Casetta di Pippo: una stanzetta da arredare con quello che sblocchi, e una mensola per i tuoi collezionabili preferiti.
import { useState } from 'react';
import { buyDecor, placeDecor, placeOnShelf, useStore } from '../lib/store';
import { DECOR, DECOR_BY_ID, DECOR_SLOTS, decorProgress, hasDecor, houseOf, SHELF_SIZE, type DecorSlot } from '../lib/house';
import { unlockLabel } from '../lib/wear';
import { ITEM_BY_ID, ITEMS } from '../lib/catalog';
import { PippoBird } from '../components/Pippo';
import { CollectibleCard } from '../components/Card';
import { Sheet } from '../components/Sheet';
import { WardrobeSheet } from '../components/Wardrobe';
import { play } from '../lib/feel';

const CHIRPS = ['Cip cip! 🎶', 'Che bella casetta!', 'Grazie per la mensola!', 'Mi piace qui 💛', 'Fiiiiu fiu! 🎵', 'Ancora un mobile? 👀'];

export default function House() {
  const s = useStore();
  const on = houseOf(s);
  const shelf = s.core.house?.shelf ?? [];
  const [slot, setSlot] = useState<DecorSlot>('left');
  const [pick, setPick] = useState<number | null>(null);
  const [chirp, setChirp] = useState<string | null>(null);
  const [wardrobe, setWardrobe] = useState(false);
  const d = (k: DecorSlot) => DECOR_BY_ID.get(on[k])!;
  const got = DECOR.filter((x) => hasDecor(s, x)).length;

  const tapPippo = () => {
    play('pop');
    setChirp(CHIRPS[Math.floor(Math.random() * CHIRPS.length)]);
    setTimeout(() => setChirp(null), 1800);
  };

  return (
    <div className="col house-wrap">
      <div className="house" style={{ background: d('wall').bg }}>
        <span className="h-ceiling" aria-hidden>{d('ceiling').emoji}</span>
        <span className="h-art" aria-hidden>{d('art').emoji}</span>
        <div className="h-shelf">
          {Array.from({ length: SHELF_SIZE }, (_, i) => {
            const it = shelf[i] ? ITEM_BY_ID.get(shelf[i]!) : null;
            return (
              <button key={i} className="h-spot" aria-label={it ? `Mensola: ${it.name}` : 'Posto libero sulla mensola'} onClick={() => setPick(i)}>
                {it ? it.emoji : <span className="muted">＋</span>}
              </button>
            );
          })}
        </div>
        <div className="h-floor" style={{ background: d('floor').bg }}>
          <span className="h-rug" style={{ background: d('rug').bg }} aria-hidden />
        </div>
        <span className="h-left" aria-hidden>{d('left').emoji}</span>
        <span className="h-right" aria-hidden>{d('right').emoji}</span>
        <button className="h-pippo" aria-label="Accarezza Pippo" onClick={tapPippo}>
          {chirp && <span className="h-chirp">{chirp}</span>}
          <PippoBird size={92} wear={s.core.wear.on} mood={chirp ? 'happy' : 'curious'} talking={!!chirp} />
          <span className="h-perch">{d('perch').emoji}</span>
        </button>
      </div>

      <div className="row between">
        <span className="small muted">{got} arredi su {DECOR.length} · ✨ {s.core.dust} polvere</span>
        <button className="btn sm" onClick={() => setWardrobe(true)}>👒 Vesti Pippo</button>
      </div>

      <div className="chips scroll">
        {DECOR_SLOTS.map((x) => (
          <button key={x.id} className={`chip ${slot === x.id ? 'on' : ''}`} onClick={() => setSlot(x.id)}>{x.label}</button>
        ))}
      </div>
      <div className="decor-grid">
        {DECOR.filter((x) => x.slot === slot).map((x) => {
          const have = hasDecor(s, x);
          const [v, max] = decorProgress(s, x);
          const canBuy = x.unlock.kind === 'dust' && !have && s.core.dust >= x.unlock.n;
          return (
            <button
              key={x.id}
              className={`decor-tile ${on[slot] === x.id ? 'on' : ''} ${have ? '' : 'locked'}`}
              aria-label={`${x.name}${have ? '' : ' (bloccato)'}`}
              onClick={() => {
                if (have) { placeDecor(slot, x.id); play('pop'); }
                else if (canBuy) { if (buyDecor(x.id)) { placeDecor(slot, x.id); play('sparkle'); } }
                else play('error');
              }}
            >
              <span className="decor-prev" style={x.bg ? { background: x.bg } : undefined}>{x.emoji}</span>
              <b className="tiny">{x.name}</b>
              {!have && (
                <>
                  <span className="tiny muted">{unlockLabel(x.unlock)}</span>
                  {canBuy ? <span className="chip tiny on">Compra</span> : <div className="progress thin"><i style={{ width: `${Math.min(1, v / max) * 100}%` }} /></div>}
                </>
              )}
            </button>
          );
        })}
      </div>

      {pick !== null && <ShelfSheet spot={pick} onClose={() => setPick(null)} />}
      {wardrobe && <WardrobeSheet onClose={() => setWardrobe(false)} />}
    </div>
  );
}

function ShelfSheet({ spot, onClose }: { spot: number; onClose: () => void }) {
  const s = useStore();
  const shelf = s.core.house?.shelf ?? [];
  const R = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  const mine = ITEMS.filter((it) => s.core.owned[it.id]).sort((a, b) => R.indexOf(a.rarity) - R.indexOf(b.rarity));
  return (
    <Sheet title="Cosa metti sulla mensola?" onClose={onClose}>
      {shelf[spot] && <button className="btn ghost block" onClick={() => { placeOnShelf(spot, null); onClose(); }}>Togli dalla mensola</button>}
      {mine.length === 0 ? (
        <p className="muted">Non hai ancora collezionabili: completa le cose da fare e apri le capsule!</p>
      ) : (
        <div className="items-grid">
          {mine.map((it) => (
            <CollectibleCard key={it.id} item={it} shiny={s.core.owned[it.id].shiny > 0} onClick={() => { placeOnShelf(spot, it.id); play('pop'); onClose(); }} />
          ))}
        </div>
      )}
    </Sheet>
  );
}
