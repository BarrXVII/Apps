// Macchina delle capsule: scegli la capsula, gira la manovella, scopri il pezzo.
import { useState } from 'react';
import { CAPSULE_INFO, CAPSULES, ODDS } from '../lib/rewards';
import { openOne, useStore } from '../lib/store';
import type { Capsule } from '../lib/types';
import type { Pull } from '../lib/rewards';
import { RARITY_LABEL, SET_BY_ID } from '../lib/catalog';
import { CollectibleCard, RarityTag } from '../components/Card';
import { confetti, play } from '../lib/feel';

export default function Capsules() {
  const s = useStore();
  const firstAvail = CAPSULES.slice().reverse().find((c) => s.core.capsules[c] > 0) ?? 'bronze';
  const [sel, setSel] = useState<Capsule>(firstAvail);
  const [spinning, setSpinning] = useState(false);
  const [turns, setTurns] = useState(0);
  const [pull, setPull] = useState<Pull | null>(null);
  const [shown, setShown] = useState(false);
  const have = s.core.capsules[sel];

  const spin = () => {
    if (have <= 0 || spinning) return;
    setSpinning(true);
    setTurns((t) => t + 1);
    play('tick');
    setTimeout(() => play('tick'), 250);
    setTimeout(() => play('tick'), 500);
    setTimeout(() => {
      const p = openOne(sel);
      setSpinning(false);
      if (!p) return;
      setPull(p);
      setShown(false);
      play('pop');
    }, 900);
  };

  const flip = () => {
    if (!pull || shown) return;
    setShown(true);
    const r = pull.item.rarity;
    if (r === 'legendary' || pull.shiny) {
      play('legendary');
      confetti({ count: 220, colors: ['#ffd43b', '#ff922b', '#fff', '#ff6fb1', '#74c0fc'] });
    } else if (r === 'epic' || r === 'rare') {
      play('reveal');
      confetti({ count: 100 });
    } else play('success');
  };

  const balls = Array.from({ length: 14 }, (_, i) => CAPSULE_INFO[CAPSULES[i % 4]].colors);
  return (
    <div className="stage">
      <div className="capsule-row" style={{ width: '100%' }}>
        {CAPSULES.map((c) => (
          <button key={c} className="capsule-btn" style={{ background: sel === c ? `linear-gradient(160deg, ${CAPSULE_INFO[c].colors[0]}, ${CAPSULE_INFO[c].colors[1]})` : 'var(--surface)', color: sel === c ? '#1b1033' : 'var(--text)', outline: sel === c ? '3px solid var(--text)' : 'none' }} onClick={() => setSel(c)} aria-pressed={sel === c}>
            <span className="n">{s.core.capsules[c]}</span>
            <span className="ball" style={{ background: `linear-gradient(160deg, ${CAPSULE_INFO[c].colors[0]}, ${CAPSULE_INFO[c].colors[1]})` }} />
            {CAPSULE_INFO[c].label}
          </button>
        ))}
      </div>
      <div className={`machine ${spinning ? 'shake' : ''}`}>
        <div className="dome">
          {balls.map((col, i) => (
            <span key={i} className="b" style={{ left: 14 + ((i * 47) % 160), top: 70 + ((i * 31) % 100) - (i % 3) * 18, background: `linear-gradient(160deg, ${col[0]}, ${col[1]})`, animationDelay: `${(i % 5) * 0.05}s` }} />
          ))}
        </div>
        <div className="base">
          <button className="crank" style={{ transform: `rotate(${turns * 360}deg)` }} onClick={spin} disabled={have <= 0} aria-label="Gira la manovella">🔄</button>
          <div className="slot" />
        </div>
      </div>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {have > 0 ? `Gira la manovella! Capsule ${CAPSULE_INFO[sel].label.toLowerCase()}: ${have}` : 'Nessuna capsula di questo tipo: completa cose da fare per ottenerne.'}
        <br />
        {(Object.entries(ODDS[sel]) as [keyof typeof RARITY_LABEL, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${RARITY_LABEL[k]} ${v}%`).join(' · ')} · brillante 5%
      </p>

      {pull && (
        <div className="reveal" onClick={() => (shown ? setPull(null) : flip())}>
          <div className="rays" />
          <div className={`flip ${shown ? 'shown' : ''}`} style={{ position: 'relative' }}>
            <div className="inner">
              <div className="front" style={{ background: `linear-gradient(160deg, ${CAPSULE_INFO[sel].colors[0]}, ${CAPSULE_INFO[sel].colors[1]})` }}>❔</div>
              <div className="back"><CollectibleCard item={pull.item} shiny={pull.shiny} big /></div>
            </div>
          </div>
          {shown ? (
            <div className="col" style={{ alignItems: 'center', position: 'relative', textAlign: 'center' }}>
              <div className="row"><RarityTag r={pull.item.rarity} />{pull.shiny && <span className="rar" style={{ background: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc)' }}>✨ Brillante</span>}</div>
              <h2 style={{ color: '#fff' }}>{pull.item.name}</h2>
              <p className="small" style={{ opacity: 0.85 }}>Serie {SET_BY_ID.get(pull.item.set)!.name}</p>
              {pull.duplicate ? <p className="small">Doppione → +{pull.dust} ✨ polvere di stelle</p> : <p className="small"><b>Nuovo pezzo!</b></p>}
              <div className="row">
                {s.core.capsules[sel] > 0 && <button className="btn primary" onClick={(e) => { e.stopPropagation(); setPull(null); setTimeout(spin, 100); }}>Un’altra ({s.core.capsules[sel]})</button>}
                <button className="btn" onClick={() => setPull(null)}>Chiudi</button>
              </div>
            </div>
          ) : (
            <p style={{ position: 'relative' }}><b>Tocca per girare la carta</b></p>
          )}
        </div>
      )}
    </div>
  );
}
