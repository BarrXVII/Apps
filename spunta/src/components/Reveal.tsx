// Apertura di una capsula: la capsula cade e trema (più è rara, più trema e brilla),
// poi esplode con lampo, scossa dello schermo e particelle, e la carta si gira.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CAPSULE_INFO, type Pull } from '../lib/rewards';
import { RARITIES, RARITY_LABEL, SET_BY_ID } from '../lib/catalog';
import type { Capsule } from '../lib/types';
import { CollectibleCard, RarityTag } from './Card';
import { confetti, play, shake } from '../lib/feel';
import { getState } from '../lib/store';

export const RARITY_COLOR = { common: '#adb5bd', uncommon: '#3ccf91', rare: '#3b8cff', epic: '#b14cff', legendary: '#ffb800' } as const;
const RAINBOW = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];

type Stage = 'drop' | 'burst' | 'card';

export function Reveal({ pull, capsule, left, onClose, onAgain }: { pull: Pull; capsule: Capsule; left: number; onClose: () => void; onAgain: () => void }) {
  const lvl = RARITIES.indexOf(pull.item.rarity) + (pull.shiny ? 1 : 0); // 0..5
  const color = pull.shiny ? '#ff6fb1' : RARITY_COLOR[pull.item.rarity];
  const colors = pull.shiny ? RAINBOW : [color, '#fff', color];
  const anim = getState().core.settings.anim && !matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [stage, setStage] = useState<Stage>(anim ? 'drop' : 'card');
  const [wob, setWob] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const wobbles = Math.min(5, 1 + lvl);

  // Fase 1: caduta e tremolii (uno per livello di rarità), con il bagliore che cresce.
  useEffect(() => {
    if (stage !== 'drop') return;
    play('pop');
    for (let i = 1; i <= wobbles; i++) {
      timers.current.push(setTimeout(() => {
        setWob(i);
        play(i === wobbles && lvl >= 3 ? 'rumble' : 'tick');
        if (lvl >= 3) shake(document.querySelector('.game-screen'), 1);
      }, 450 + i * 420));
    }
    timers.current.push(setTimeout(() => setStage('burst'), 450 + wobbles * 420 + 380));
    return () => timers.current.forEach(clearTimeout);
  }, [stage, wobbles, lvl]);

  // Fase 2: esplosione.
  useEffect(() => {
    if (stage !== 'burst') return;
    play('boom');
    shake(document.querySelector('.game-screen'), lvl <= 1 ? 1 : lvl === 2 ? 2 : 3);
    if (lvl >= 2) confetti({ count: 60 + lvl * 50, colors });
    const t = setTimeout(() => setStage('card'), 520);
    return () => clearTimeout(t);
  }, [stage, lvl, colors]);

  // Fase 3: la carta. Suono e coriandoli in base alla rarità.
  useEffect(() => {
    if (stage !== 'card') return;
    const t = setTimeout(() => {
      if (lvl >= 4) {
        play('legendary');
        confetti({ count: 240, colors: pull.shiny ? RAINBOW : ['#ffd43b', '#ff922b', '#fff', '#ffe066'] });
        timers.current.push(setTimeout(() => confetti({ x: innerWidth * 0.15, y: innerHeight * 0.6, count: 90, colors }), 350));
        timers.current.push(setTimeout(() => confetti({ x: innerWidth * 0.85, y: innerHeight * 0.6, count: 90, colors }), 600));
      } else if (lvl >= 2) play('reveal');
      else play('success');
      if (!pull.duplicate) setTimeout(() => play('sparkle'), 500);
    }, 380);
    return () => clearTimeout(t);
  }, [stage, lvl, pull, colors]);

  const skip = () => {
    if (stage === 'card') return;
    timers.current.forEach(clearTimeout);
    setStage('card');
  };

  // Particelle dell'esplosione e stelline intorno alla carta.
  const burst = useMemo(() => Array.from({ length: 14 + lvl * 10 }, (_, i) => {
    const a = (i / (14 + lvl * 10)) * Math.PI * 2 + Math.random() * 0.3;
    const d = 120 + Math.random() * (90 + lvl * 40);
    return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: 6 + Math.random() * 8, c: colors[i % colors.length], delay: Math.random() * 0.08 };
  }), [lvl, colors]);
  const stars = useMemo(() => Array.from({ length: lvl >= 2 ? 6 + lvl * 4 : 0 }, () => ({
    x: Math.random() * 100, y: Math.random() * 100, d: 1.2 + Math.random() * 1.8, delay: Math.random() * 2, s: 10 + Math.random() * 14,
  })), [lvl]);

  const cap = CAPSULE_INFO[capsule];
  return (
    <div ref={root} className={`reveal lv${lvl} ${pull.shiny ? 'shiny-rev' : ''}`} style={{ ['--rc' as string]: color }} onClick={stage === 'card' ? undefined : skip}>
      <div className="rays" />
      {stage !== 'drop' && <div className="aura" />}

      {stage === 'drop' && (
        <div className="cap-drop">
          <div key={wob} className={`cap-ball ${wob === 0 ? 'drop' : wob % 2 ? 'wobA' : 'wobB'}`} style={{ background: `linear-gradient(160deg, ${cap.colors[0]}, ${cap.colors[1]})`, boxShadow: `0 0 ${10 + wob * 12}px ${wob * 4}px ${wob ? color : 'transparent'}` }}>
            <i className="cap-top" />
            {wob >= 2 && lvl >= 3 && <span className="cap-spark">✦</span>}
          </div>
          <p className="small" style={{ opacity: 0.8 }}>{wob ? '…' : 'Tocca per saltare'}</p>
        </div>
      )}

      {stage === 'burst' && (
        <>
          <div className="flash" style={{ opacity: Math.min(1, 0.45 + lvl * 0.15) }} />
          <div className="shock" />
          <div className="halves">
            <i style={{ background: `linear-gradient(160deg, ${cap.colors[0]}, ${cap.colors[1]})` }} />
            <i style={{ background: 'rgba(255,255,255,.9)' }} />
          </div>
          {burst.map((p, i) => <span key={i} className="pt" style={{ ['--dx' as string]: `${p.dx}px`, ['--dy' as string]: `${p.dy}px`, width: p.s, height: p.s, background: p.c, animationDelay: `${p.delay}s` }} />)}
        </>
      )}

      {stage === 'card' && (
        <>
          {stars.map((s, i) => <span key={i} className="star" style={{ left: `${s.x}%`, top: `${s.y}%`, fontSize: s.s, animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }}>✦</span>)}
          <div className="card-pop">
            <CollectibleCard item={pull.item} shiny={pull.shiny} big />
            {!pull.duplicate && <span className="new-badge">NUOVO!</span>}
          </div>
          <div className="col reveal-info">
            {lvl >= 2 && <div className="stamp">{pull.shiny ? '✨ BRILLANTE ✨' : RARITY_LABEL[pull.item.rarity].toUpperCase() + '!'}</div>}
            <div className="row" style={{ justifyContent: 'center' }}><RarityTag r={pull.item.rarity} />{pull.shiny && <span className="rar" style={{ background: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc)' }}>✨ Brillante</span>}</div>
            <h2 style={{ color: '#fff' }}>{pull.item.name}</h2>
            <p className="small" style={{ opacity: 0.85 }}>Serie {SET_BY_ID.get(pull.item.set)!.name}</p>
            {pull.duplicate ? <p className="small dust-gain">Doppione → +{pull.dust} ✨ polvere di stelle</p> : <p className="small"><b>Nuovo pezzo per la collezione!</b></p>}
            <div className="row" style={{ justifyContent: 'center' }}>
              {left > 0 && <button className="btn primary" onClick={onAgain}>Un’altra ({left})</button>}
              <button className="btn" onClick={onClose}>Chiudi</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
