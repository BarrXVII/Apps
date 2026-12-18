// Guardaroba di Pippo: accessori da sbloccare e indossare.
import { useState } from 'react';
import { buyWear, useStore, wearOn } from '../lib/store';
import { hasWear, SLOT_NAME, unlockLabel, WEAR, wearProgress } from '../lib/wear';
import type { WearSlot } from '../lib/types';
import { PippoBird } from './Pippo';
import { Seg, Sheet } from './Sheet';
import { play } from '../lib/feel';

export function WardrobeSheet({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [slot, setSlot] = useState<WearSlot>('head');
  const on = s.core.wear.on;
  const got = WEAR.filter((w) => hasWear(s, w)).length;
  return (
    <Sheet title="🦜 Guardaroba di Pippo" onClose={onClose}>
      <div className="wardrobe-hero">
        <PippoBird size={150} wear={on} mood="happy" />
        <div className="col" style={{ gap: 4 }}>
          <b>{got} accessori su {WEAR.length}</b>
          <span className="tiny muted">Si sbloccano salendo di livello, con le serie delle abitudini, giocando in due o con la polvere di stelle (✨ {s.core.dust}).</span>
        </div>
      </div>
      <Seg value={slot} onChange={setSlot} options={(Object.keys(SLOT_NAME) as WearSlot[]).map((k) => [k, SLOT_NAME[k]])} />
      <div className="wear-grid">
        <button className={`wear-tile ${!on[slot] ? 'on' : ''}`} onClick={() => wearOn(slot, null)}>
          <PippoBird size={64} idle={false} wear={{ ...on, [slot]: undefined }} />
          <b className="tiny">Niente</b>
        </button>
        {WEAR.filter((w) => w.slot === slot).map((w) => {
          const have = hasWear(s, w);
          const [v, max] = wearProgress(s, w);
          const canBuy = w.unlock.kind === 'dust' && !have && s.core.dust >= w.unlock.n;
          return (
            <button
              key={w.id}
              className={`wear-tile ${on[slot] === w.id ? 'on' : ''} ${have ? '' : 'locked'}`}
              aria-label={`${w.name}${have ? '' : ' (bloccato)'}`}
              onClick={() => {
                if (have) {
                  wearOn(slot, on[slot] === w.id ? null : w.id);
                  play('pop');
                } else if (canBuy) {
                  if (buyWear(w.id)) play('sparkle');
                } else play('error');
              }}
            >
              <PippoBird size={64} idle={false} wear={{ ...on, [slot]: w.id }} />
              <b className="tiny">{w.emoji} {w.name}</b>
              {!have && (
                <>
                  <span className="tiny muted">{unlockLabel(w.unlock)}</span>
                  {canBuy ? <span className="chip tiny on">Compra</span> : <div className="progress thin"><i style={{ width: `${Math.min(1, v / max) * 100}%` }} /></div>}
                </>
              )}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
