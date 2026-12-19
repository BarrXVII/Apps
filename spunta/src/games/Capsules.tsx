// Macchina delle capsule: scegli la capsula, gira la manovella, scopri il pezzo.
import { useMemo, useRef, useState } from 'react';
import { CAPSULE_INFO, CAPSULES, ODDS } from '../lib/rewards';
import { openOne, useStore } from '../lib/store';
import type { Capsule } from '../lib/types';
import type { Pull } from '../lib/rewards';
import { RARITY_LABEL } from '../lib/catalog';
import { Reveal } from '../components/Reveal';
import { CapsuleBall } from '../components/CapsuleBall';
import { play } from '../lib/feel';
import { bounceDrop, run, spring } from '../lib/motion';

// Mucchio di capsule nella cupola: file sfalsate dal basso, come palline appoggiate.
const D = 46; // diametro
const H = 206; // altezza interna
function pile() {
  const out: { x: number; y: number; rot: number; kind: Capsule }[] = [];
  const rows = [5, 4, 5, 4];
  let k = 0;
  rows.forEach((n, r) => {
    const y = H - D / 2 - 3 - r * (D * 0.86);
    const start = n === 5 ? D / 2 + 1 : D + 1;
    for (let i = 0; i < n; i++) {
      const x = start + i * (D + 0.5) + ((k * 7) % 5) - 2;
      out.push({ x, y: y + ((k * 3) % 4) - 2, rot: (k * 67) % 360, kind: CAPSULES[(k * 3 + r) % 4] });
      k++;
    }
  });
  return out;
}

export default function Capsules() {
  const s = useStore();
  const firstAvail = CAPSULES.slice().reverse().find((c) => s.core.capsules[c] > 0) ?? 'bronze';
  const [sel, setSel] = useState<Capsule>(firstAvail);
  const [spinning, setSpinning] = useState(false);
  const [turns, setTurns] = useState(0);
  const [out, setOut] = useState<Capsule | null>(null);
  const [pull, setPull] = useState<Pull | null>(null);
  const [pullCap, setPullCap] = useState<Capsule>(sel);
  const [opened, setOpened] = useState(0);
  const have = s.core.capsules[sel];
  const balls = useMemo(pile, []);
  const knob = useRef<HTMLSpanElement>(null);

  const spin = (c: Capsule = sel) => {
    if (s.core.capsules[c] <= 0 || spinning) return;
    setSpinning(true);
    const from = turns * 360;
    setTurns((t) => t + 1);
    // La manovella gira con una molla: parte, supera un po' il giro e torna indietro.
    run(knob.current, spring((p) => ({ transform: `rotate(${(from + p * 360).toFixed(1)}deg)` }), { stiffness: 70, damping: 9 }));
    setOut(null);
    play('tick');
    setTimeout(() => play('tick'), 220);
    setTimeout(() => play('tick'), 440);
    setTimeout(() => { setOut(c); play('pop'); }, 650);
    setTimeout(() => {
      const p = openOne(c);
      setSpinning(false);
      setOut(null);
      if (!p) return;
      setPullCap(c);
      setOpened((n) => n + 1);
      setPull(p);
    }, 1350);
  };

  return (
    <div className="stage">
      <div className="cap-picks">
        {CAPSULES.map((c) => {
          const n = s.core.capsules[c];
          const [c1, c2] = CAPSULE_INFO[c].colors;
          return (
            <button key={c} className={`cap-pick ${sel === c ? 'on' : ''} ${n ? '' : 'empty'}`} style={{ ['--c1' as string]: c1, ['--c2' as string]: c2 }} onClick={(e) => { setSel(c); run(e.currentTarget.querySelector('.capball'), spring((p) => ({ transform: `scale(${(0.6 + 0.4 * p).toFixed(3)}) rotate(${((1 - p) * -40).toFixed(1)}deg)` }), { stiffness: 260, damping: 11 }), { fill: 'none' }); }} aria-pressed={sel === c}>
              <span className="cap-n">{n}</span>
              <CapsuleBall kind={c} size={50} />
              <span className="cap-name">{CAPSULE_INFO[c].label}</span>
            </button>
          );
        })}
      </div>

      <div className={`gacha ${spinning ? 'spin' : ''}`}>
        <div className="gacha-top"><span /></div>
        <div className="gacha-dome">
          <div className="gacha-pile">
            {balls.map((b, i) => (
              <CapsuleBall key={i} kind={b.kind} size={D} rot={b.rot} className="pb" style={{ left: b.x - D / 2, top: b.y - D / 2, ['--d' as string]: `${(i % 6) * 0.04}s` }} />
            ))}
          </div>
          <i className="gacha-glass" />
        </div>
        <div className="gacha-base">
          <div className="gacha-plate">{CAPSULE_INFO[sel].label} · {have}</div>
          <button className="gacha-crank" onClick={() => spin()} disabled={have <= 0 || spinning} aria-label="Gira la manovella">
            <span className="knob" ref={knob} style={{ transform: `rotate(${turns * 360}deg)` }}><i /></span>
          </button>
          <div className="gacha-chute">
            <span className="flap" />
            {out && <div className="pop-out" ref={(el) => { if (el && !el.dataset.done) { el.dataset.done = '1'; run(el, bounceDrop(38, { spin: -520, restitution: 0.5 })); } }}><CapsuleBall kind={out} size={40} /></div>}
          </div>
        </div>
      </div>

      <button className="btn primary" style={{ width: '100%', maxWidth: 300 }} onClick={() => spin()} disabled={have <= 0 || spinning}>
        {have > 0 ? `🎰 Gira la manovella (${have})` : 'Nessuna capsula di questo tipo'}
      </button>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {have > 0 ? `Capsula ${CAPSULE_INFO[sel].label.toLowerCase()}` : 'Completa cose da fare, abitudini e obiettivi per ottenerne.'}
        <br />
        {(Object.entries(ODDS[sel]) as [keyof typeof RARITY_LABEL, number][]).filter(([, v]) => v > 0).map(([k, v]) => `${RARITY_LABEL[k]} ${v}%`).join(' · ')} · brillante 5%
      </p>

      {pull && (
        <Reveal key={opened} pull={pull} capsule={pullCap} left={s.core.capsules[pullCap]} onClose={() => setPull(null)} onAgain={() => { setPull(null); setSel(pullCap); setTimeout(() => spin(pullCap), 80); }} />
      )}
    </div>
  );
}
