// Apertura di una capsula: cade e trema, e il bagliore sale di rarità a ogni tremolio.
// Le epiche e le leggendarie si alzano, si crepano e si caricano di luce prima di esplodere.
import { useEffect, useMemo, useRef, useState } from 'react';
import { type Pull } from '../lib/rewards';
import { RARITIES, RARITY_LABEL, SET_BY_ID } from '../lib/catalog';
import type { Capsule } from '../lib/types';
import { CollectibleCard, RarityTag } from './Card';
import { CapsuleBall } from './CapsuleBall';
import { confetti, hitStop, play, shake } from '../lib/feel';
import { getState } from '../lib/store';
import { bounceDrop, charge as chargeMotion, run, spring, toss, wobble } from '../lib/motion';

export const RARITY_COLOR = { common: '#adb5bd', uncommon: '#3ccf91', rare: '#3b8cff', epic: '#b14cff', legendary: '#ffb800' } as const;
const RAINBOW = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];

type Stage = 'drop' | 'charge' | 'burst' | 'card';

const HINTS = ['', 'Si muove…', 'Sta brillando!', 'Che luce…!', 'È potentissima!', 'Non ci credo…!', '✦ ✦ ✦'];

export function Reveal({ pull, capsule, left, onClose, onAgain }: { pull: Pull; capsule: Capsule; left: number; onClose: () => void; onAgain: () => void }) {
  const rIdx = RARITIES.indexOf(pull.item.rarity);
  const lvl = rIdx + (pull.shiny ? 1 : 0); // 0..5
  const color = pull.shiny ? '#ff6fb1' : RARITY_COLOR[pull.item.rarity];
  const colors = pull.shiny ? RAINBOW : [color, '#fff', color];
  const anim = getState().core.settings.anim && !matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [stage, setStage] = useState<Stage>(anim ? 'drop' : 'card');
  const [wob, setWob] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Più è rara, più tremolii, più lenti e carichi: comune ~3,5 s, leggendaria ~7-8 s.
  const wobbles = [2, 3, 3, 4, 5, 6][lvl];
  const gap = [700, 720, 740, 760, 780, 800][lvl];
  const chargeMs = lvl >= 3 ? 1100 + (lvl - 3) * 600 : 0;
  const drop = useMemo(() => bounceDrop(Math.min(560, innerHeight * 0.62)), []);
  const body = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const topHalf = useRef<HTMLDivElement>(null);
  const botHalf = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tilt = useRef<HTMLDivElement>(null);
  // Il bagliore sale di rarità a ogni tremolio fino a quella vera (comune → … → leggendaria).
  const glowAt = (i: number) => {
    if (i <= 0) return 'transparent';
    if (pull.shiny && i >= wobbles) return RAINBOW[i % RAINBOW.length];
    return RARITY_COLOR[RARITIES[Math.round((rIdx * i) / wobbles)]];
  };
  const gc = stage === 'charge' ? color : glowAt(wob);

  // Fase 1: caduta con rimbalzi, poi tremolii (più è rara, più sono) con il bagliore che cresce.
  useEffect(() => {
    if (stage !== 'drop') return;
    play('pop');
    run(body.current, drop);
    run(shadow.current, { keyframes: [{ transform: 'scale(.15)', opacity: 0 }, { transform: 'scale(1)', opacity: 0.55, offset: 0.45 }, { transform: 'scale(1)', opacity: 0.55 }], duration: drop.duration }, { easing: 'ease-in' });
    const start = drop.duration + 250;
    for (let i = 1; i <= wobbles; i++) {
      timers.current.push(setTimeout(() => {
        setWob(i);
        run(body.current, wobble(9 + lvl * 3 + i * 2, i % 2 ? 1 : -1, 6 + i * 3 + lvl * 2, gap - 40));
        play(i >= 3 && lvl >= 3 ? 'rumble' : 'tick');
        if (lvl >= 3 && i >= 2) shake(document.querySelector('.game-screen'), Math.min(3, i - 1));
        else if (lvl >= 2 && i === wobbles) shake(document.querySelector('.game-screen'), 1);
      }, start + (i - 1) * gap));
    }
    const end = start + wobbles * gap + 120;
    if (!chargeMs) timers.current.push(setTimeout(() => squeeze(), end - 300));
    timers.current.push(setTimeout(() => setStage(chargeMs ? 'charge' : 'burst'), end));
    return () => timers.current.forEach(clearTimeout);
  }, [stage, wobbles, gap, lvl, chargeMs, drop]);

  // Anticipazione prima dello scoppio: si schiaccia e si allunga di colpo.
  const squeeze = () => run(body.current, { keyframes: [
    { transform: 'scale(1, 1)' }, { transform: 'scale(1.16, 0.8)', offset: 0.55 }, { transform: 'scale(0.86, 1.22)', offset: 0.85 }, { transform: 'scale(1.05, 0.95)' },
  ], duration: 300 }, { easing: 'cubic-bezier(.5,0,.2,1)' });

  // Fase 2 (solo epiche e leggendarie): la capsula si alza, gira e si carica di luce.
  useEffect(() => {
    if (stage !== 'charge') return;
    const steps = Math.floor(chargeMs / 260);
    for (let i = 0; i < steps; i++) {
      timers.current.push(setTimeout(() => {
        play('rumble');
        shake(document.querySelector('.game-screen'), i > steps / 2 ? 3 : 2);
      }, i * 260));
    }
    run(body.current, chargeMotion(chargeMs, 48));
    timers.current.push(setTimeout(() => setStage('burst'), chargeMs));
  }, [stage, chargeMs]);

  // Fase 3: esplosione.
  useEffect(() => {
    if (stage !== 'burst') return;
    play('boom');
    if (lvl >= 4) setTimeout(() => play('boom'), 160);
    shake(document.querySelector('.game-screen'), lvl <= 1 ? 1 : lvl === 2 ? 2 : 3);
    if (lvl >= 4) timers.current.push(setTimeout(() => shake(document.querySelector('.game-screen'), 3), 300));
    if (lvl >= 1) confetti({ count: 30 + lvl * 60, colors });
    const f = 1 + lvl * 0.12;
    run(topHalf.current, toss(-180 * f, -950 * f, -380 - lvl * 60, 1000));
    run(botHalf.current, toss(170 * f, -420 * f, 320 + lvl * 50, 1000));
    // Fermo immagine allo scoppio: più è rara, più dura (piccolo → grande).
    requestAnimationFrame(() => hitStop(root.current, lvl <= 1 ? 50 : lvl <= 3 ? 90 : 140));
    const t = setTimeout(() => setStage('card'), 600 + lvl * 90);
    return () => clearTimeout(t);
  }, [stage, lvl, colors]);

  // Fase 4: la carta entra con una molla (supera un po' la misura e si assesta).
  useEffect(() => {
    if (stage !== 'card') return;
    run(card.current, spring((p) => ({ transform: `perspective(900px) translateY(${((1 - p) * 60).toFixed(1)}px) scale(${(0.3 + 0.7 * p).toFixed(3)}) rotateY(${((1 - p) * 540).toFixed(1)}deg)`, opacity: String(Math.min(1, p * 3)) }), { stiffness: 150 + lvl * 10, damping: 12 }));
  }, [stage, lvl]);

  // Suono e coriandoli in base alla rarità.
  useEffect(() => {
    if (stage !== 'card') return;
    const t = setTimeout(() => {
      if (lvl >= 4) {
        play('legendary');
        confetti({ count: 260, colors: pull.shiny ? RAINBOW : ['#ffd43b', '#ff922b', '#fff', '#ffe066'] });
        timers.current.push(setTimeout(() => confetti({ x: innerWidth * 0.15, y: innerHeight * 0.6, count: 100, colors }), 350));
        timers.current.push(setTimeout(() => confetti({ x: innerWidth * 0.85, y: innerHeight * 0.6, count: 100, colors }), 600));
        timers.current.push(setTimeout(() => confetti({ x: innerWidth * 0.5, y: innerHeight * 0.2, count: 120, colors }), 1000));
      } else if (lvl === 3) {
        play('reveal');
        timers.current.push(setTimeout(() => confetti({ count: 140, colors }), 200));
      } else if (lvl >= 2) play('reveal');
      else play('success');
      if (!pull.duplicate) setTimeout(() => play('sparkle'), 500);
    }, 380);
    return () => clearTimeout(t);
  }, [stage, lvl, pull, colors]);

  // La carta si inclina seguendo il dito, con il riflesso che scorre.
  const onMove = (e: React.PointerEvent) => {
    if (stage !== 'card' || !tilt.current) return;
    const r = tilt.current.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)));
    const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2)));
    tilt.current.style.setProperty('--rx', `${(-y * 12).toFixed(1)}deg`);
    tilt.current.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`);
    tilt.current.style.setProperty('--mx', `${((x + 1) * 50).toFixed(0)}%`);
  };
  const onLeave = () => { tilt.current?.style.setProperty('--rx', '0deg'); tilt.current?.style.setProperty('--ry', '0deg'); };

  const skip = () => {
    if (stage === 'card') return;
    timers.current.forEach(clearTimeout);
    setStage('card');
  };

  // Particelle dell'esplosione, scintille che convergono, stelline e luci che salgono.
  const burst = useMemo(() => Array.from({ length: 14 + lvl * 12 }, (_, i) => {
    const a = (i / (14 + lvl * 12)) * Math.PI * 2 + Math.random() * 0.3;
    const d = 120 + Math.random() * (90 + lvl * 50);
    return { dx: Math.cos(a) * d, dy: Math.sin(a) * d, s: 6 + Math.random() * 8, c: colors[i % colors.length], delay: Math.random() * 0.08 };
  }), [lvl, colors]);
  const charges = useMemo(() => Array.from({ length: lvl >= 2 ? 8 + lvl * 4 : 0 }, (_, i) => {
    const a = Math.random() * Math.PI * 2, d = 130 + Math.random() * 80;
    return { x: Math.cos(a) * d, y: Math.sin(a) * d, delay: (i * 0.09) % 1 };
  }), [lvl]);
  const stars = useMemo(() => Array.from({ length: lvl >= 2 ? 6 + lvl * 4 : 0 }, () => ({
    x: Math.random() * 100, y: Math.random() * 100, d: 1.2 + Math.random() * 1.8, delay: Math.random() * 2, s: 10 + Math.random() * 14,
  })), [lvl]);
  const rising = useMemo(() => Array.from({ length: lvl >= 2 ? 6 + lvl * 4 : 0 }, () => ({
    x: Math.random() * 100, d: 2.5 + Math.random() * 3, delay: Math.random() * 3,
  })), [lvl]);

  return (
    <div ref={root} className={`reveal lv${lvl} ${pull.shiny ? 'shiny-rev' : ''} ${(stage === 'charge' || (stage === 'drop' && lvl >= 3 && wob >= 3)) ? 'tense' : ''}`} style={{ ['--rc' as string]: color }} onClick={stage === 'card' ? undefined : skip} onPointerMove={onMove} onPointerLeave={onLeave} onPointerUp={onLeave}>
      <div className="rays" />
      {stage !== 'drop' && <div className="aura" />}

      {(stage === 'drop' || stage === 'charge') && (
        <div className="cap-drop">
          <div
            className={`cap-hero ${stage === 'charge' ? 'charging beaming leaking' : ''} ${stage === 'drop' && lvl >= 2 && wob >= 2 ? 'leaking' : ''} ${stage === 'drop' && lvl >= 3 && wob >= 3 ? 'beaming' : ''}`}
            style={{ ['--gc' as string]: gc, ['--go' as string]: stage === 'charge' ? 1 : Math.min(1, wob * 0.22), ['--wd' as string]: `${0.36 + lvl * 0.03}s` }}
          >
            <div className="beams" />
            <div className="glow" />
            {stage === 'charge' || (lvl >= 2 && wob >= 2) ? charges.map((c, i) => <span key={i} className="charge" style={{ ['--cx' as string]: `${c.x}px`, ['--cy' as string]: `${c.y}px`, ['--cd' as string]: `${c.delay}s` }} />) : null}
            <div className="leak" />
            <div className="cap-shadow" ref={shadow} />
            <div className="cap-body" ref={body}>
              <CapsuleBall kind={capsule} size={140} />
            {(stage === 'charge' || (lvl >= 3 && wob >= 3)) && (
              <svg className="cracks" viewBox="0 0 150 150" aria-hidden>
                <g stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${gc})` }}>
                  <path d="M40 75 L52 64 L60 70 L68 58" />
                  {(stage === 'charge' || wob >= 4) && <path d="M110 75 L98 86 L90 80 L84 92" />}
                  {(stage === 'charge' || wob >= 5) && <path d="M75 72 L80 52 L74 44 L78 30" />}
                  {stage === 'charge' && <path d="M75 78 L70 98 L77 108" />}
                </g>
              </svg>
            )}
            </div>
          </div>
          <p className="cap-hint" style={{ ['--gc' as string]: gc === 'transparent' ? '#fff' : gc }}>
            {stage === 'charge' ? HINTS[6] : wob === 0 ? <span style={{ opacity: 0.7, color: '#fff', textShadow: 'none' }}>Tocca per saltare</span> : lvl >= 2 ? HINTS[Math.min(5, wob)] : '…'}
          </p>
        </div>
      )}
      <div className="vignette" />

      {stage === 'burst' && (
        <>
          <div className="flash" style={{ opacity: Math.min(1, 0.45 + lvl * 0.15) }} />
          {Array.from({ length: Math.min(4, 1 + Math.floor(lvl * 0.75)) }, (_, i) => <div key={i} className={`shock s${i + 1}`} />)}
          <div className="halves2">
            <div ref={topHalf} className="h-part"><CapsuleBall kind={capsule} size={140} half="top" /></div>
            <div ref={botHalf} className="h-part"><CapsuleBall kind={capsule} size={140} half="bottom" /></div>
          </div>
          {burst.map((p, i) => <span key={i} className="pt" style={{ ['--dx' as string]: `${p.dx}px`, ['--dy' as string]: `${p.dy}px`, width: p.s, height: p.s, background: p.c, animationDelay: `${p.delay}s` }} />)}
        </>
      )}

      {stage === 'card' && (
        <>
          {lvl >= 4 && <div className="pillar" />}
          {lvl >= 3 && <div className="halo" />}
          {rising.map((r, i) => <span key={`r${i}`} className="rise-pt" style={{ left: `${r.x}%`, ['--rd' as string]: `${r.d}s`, ['--rdl' as string]: `${r.delay}s` }} />)}
          {stars.map((s, i) => <span key={i} className="star" style={{ left: `${s.x}%`, top: `${s.y}%`, fontSize: s.s, animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }}>✦</span>)}
          <div className="card-pop" ref={card}>
            <div className="tilt" ref={tilt}>
              <CollectibleCard item={pull.item} shiny={pull.shiny} big />
              {lvl >= 2 && <i className="sheen" />}
            </div>
            {!pull.duplicate && <span className="new-badge">NUOVO!</span>}
          </div>
          <div className="col reveal-info">
            {lvl >= 2 && <div className="stamp">{pull.shiny ? '✨ BRILLANTE ✨' : RARITY_LABEL[pull.item.rarity].toUpperCase() + '!'}</div>}
            <div className="row" style={{ justifyContent: 'center' }}><RarityTag r={pull.item.rarity} />{pull.shiny && <span className="rar" style={{ background: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc)' }}>✨ Brillante</span>}</div>
            <h2 style={{ color: '#fff' }}>{pull.item.name}</h2>
            <p className="small" style={{ opacity: 0.85 }}>Serie {SET_BY_ID.get(pull.item.set)!.name}</p>
            {pull.duplicate && <span className="num-pop">+{pull.dust} ✨</span>}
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
