// Macchina delle capsule: scegli la capsula, gira la manovella, scopri il pezzo.
import { useState } from 'react';
import { CAPSULE_INFO, CAPSULES, ODDS } from '../lib/rewards';
import { openOne, useStore } from '../lib/store';
import type { Capsule } from '../lib/types';
import type { Pull } from '../lib/rewards';
import { RARITY_LABEL } from '../lib/catalog';
import { Reveal } from '../components/Reveal';
import { play } from '../lib/feel';

export default function Capsules() {
  const s = useStore();
  const firstAvail = CAPSULES.slice().reverse().find((c) => s.core.capsules[c] > 0) ?? 'bronze';
  const [sel, setSel] = useState<Capsule>(firstAvail);
  const [spinning, setSpinning] = useState(false);
  const [turns, setTurns] = useState(0);
  const [pull, setPull] = useState<Pull | null>(null);
  const [pullCap, setPullCap] = useState<Capsule>(sel);
  const [opened, setOpened] = useState(0);
  const have = s.core.capsules[sel];

  const spin = (c: Capsule = sel) => {
    if (s.core.capsules[c] <= 0 || spinning) return;
    setSpinning(true);
    setTurns((t) => t + 1);
    play('tick');
    setTimeout(() => play('tick'), 250);
    setTimeout(() => play('tick'), 500);
    setTimeout(() => {
      const p = openOne(c);
      setSpinning(false);
      if (!p) return;
      setPullCap(c);
      setOpened((n) => n + 1);
      setPull(p);
    }, 900);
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
          <button className="crank" style={{ transform: `rotate(${turns * 360}deg)` }} onClick={() => spin()} disabled={have <= 0} aria-label="Gira la manovella">🔄</button>
          <div className="slot" />
        </div>
      </div>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {have > 0 ? `Gira la manovella! Capsule ${CAPSULE_INFO[sel].label.toLowerCase()}: ${have}` : 'Nessuna capsula di questo tipo: completa cose da fare per ottenerne.'}
        <br />
        {(Object.entries(ODDS[sel]) as [keyof typeof RARITY_LABEL, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${RARITY_LABEL[k]} ${v}%`).join(' · ')} · brillante 5%
      </p>

      {pull && (
        <Reveal key={opened} pull={pull} capsule={pullCap} left={s.core.capsules[pullCap]} onClose={() => setPull(null)} onAgain={() => { setPull(null); setSel(pullCap); setTimeout(() => spin(pullCap), 80); }} />
      )}
    </div>
  );
}
