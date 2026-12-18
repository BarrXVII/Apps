// Pippo Run: Pippo corre per la casa, salta (anche due volte) vasi, gatti e giocattoli, evita le api e raccoglie semi.
// Da solo dà semi per Pippo e punti esperienza; in due (in Duo.tsx) si gioca a turno e vince chi fa più punti.
import { useEffect, useRef, useState } from 'react';
import { finishRun, useStore } from '../lib/store';
import { RUN_SEEDS_DAY } from '../lib/fun';
import { today } from '../lib/dates';
import { confetti, play, shake } from '../lib/feel';
import { PippoBird } from '../components/Pippo';

type Kind = 'pot' | 'cat' | 'bear' | 'basket' | 'bee' | 'seed';
const SPRITES: Record<Kind, { e: string; w: number; h: number; air?: boolean }> = {
  pot: { e: '🪴', w: 30, h: 34 },
  cat: { e: '🐈', w: 40, h: 30 },
  bear: { e: '🧸', w: 30, h: 32 },
  basket: { e: '🧺', w: 34, h: 28 },
  bee: { e: '🐝', w: 24, h: 22, air: true },
  seed: { e: '🌾', w: 24, h: 24, air: true },
};
const GROUND: Kind[] = ['pot', 'cat', 'bear', 'basket'];
const H = 300;
const FLOOR = 46; // altezza del pavimento dal fondo
const SIZE = 64;
const PX = 18; // posizione di Pippo da sinistra
const G = 2300;
const JUMP = 800;
const FLUTTER = 640;

interface Thing { k: Kind; x: number; y: number; el: HTMLSpanElement; got?: boolean }

/** Una corsa. Finisce quando Pippo urta qualcosa: `onOver(punti, semi)`. */
export function RunGame({ onOver, who }: { onOver: (score: number, seeds: number) => void; who?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const bird = useRef<HTMLDivElement>(null);
  const hud = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState<'ready' | 'play' | 'over'>('ready');
  const [pose, setPose] = useState<'run' | 'fly' | 'hit'>('run');
  const g = useRef({ y: 0, vy: 0, jumps: 0, speed: 230, dist: 0, seeds: 0, next: 300, things: [] as Thing[], t: 0, raf: 0, pose: 'run' as string, over: false });

  const score = () => Math.floor(g.current.dist / 12) + g.current.seeds * 5;

  const jump = () => {
    const s = g.current;
    if (s.over) return;
    if (state === 'ready') { setState('play'); s.t = 0; }
    if (s.jumps >= 2) return;
    s.vy = s.jumps === 0 ? JUMP : FLUTTER;
    s.jumps++;
    play('tick');
  };

  useEffect(() => {
    if (state !== 'play') return;
    const s = g.current;
    const W = stage.current!.clientWidth;
    const spawn = (k: Kind, x: number, y: number) => {
      const el = document.createElement('span');
      el.className = `run-thing k-${k}`;
      el.textContent = SPRITES[k].e;
      layer.current!.appendChild(el);
      s.things.push({ k, x, y, el });
    };
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      s.t += dt;
      s.speed = Math.min(560, 230 + s.t * 11);
      const dx = s.speed * dt;
      s.dist += dx;
      // salto e caduta
      s.vy -= G * dt;
      s.y = Math.max(0, s.y + s.vy * dt);
      if (s.y === 0 && s.vy < 0) { s.vy = 0; s.jumps = 0; }
      const p = s.y > 0 ? 'fly' : 'run';
      if (p !== s.pose) { s.pose = p; setPose(p); }
      // nuovi ostacoli e semi
      s.next -= dx;
      if (s.next <= 0) {
        const r = Math.random();
        if (s.t > 8 && r < 0.18) spawn('bee', W + 20, 54 + Math.random() * 22);
        else spawn(GROUND[Math.floor(Math.random() * GROUND.length)], W + 20, 0);
        if (Math.random() < 0.55) spawn('seed', W + 20 + 90 + Math.random() * 60, 20 + Math.random() * 110);
        s.next = Math.max(230, s.speed * (0.85 + Math.random() * 0.85));
      }
      // movimento e urti (scatole un po' più piccole del disegno, per essere giusti)
      const bx0 = PX + 26, bx1 = PX + 48, by0 = s.y + 4, by1 = s.y + 42;
      for (const o of s.things) {
        o.x -= dx;
        const sp = SPRITES[o.k];
        o.el.style.transform = `translate(${o.x}px, ${-(o.y)}px)`;
        if (o.got) continue;
        const hit = o.x + 4 < bx1 && o.x + sp.w - 4 > bx0 && o.y + 3 < by1 && o.y + sp.h - 3 > by0;
        if (!hit) continue;
        if (o.k === 'seed') {
          o.got = true;
          s.seeds++;
          o.el.classList.add('got');
          play('coin');
        } else {
          s.over = true;
          setPose('hit');
          play('boom');
          shake(stage.current, 1);
          setState('over');
          setTimeout(() => onOver(score(), s.seeds), 700);
          return;
        }
      }
      s.things = s.things.filter((o) => {
        if (o.x > -60) return true;
        o.el.remove();
        return false;
      });
      bird.current!.style.transform = `translateY(${-s.y}px)`;
      layer.current!.style.setProperty('--bgx', `${-s.dist * 0.3}px`);
      stage.current!.style.setProperty('--floorx', `${-s.dist}px`);
      hud.current!.textContent = `${score()} punti · 🌾 ${s.seeds}`;
      s.raf = requestAnimationFrame(step);
    };
    s.raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(s.raf);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  return (
    <div ref={stage} className={`run-stage ${state}`} style={{ height: H }} onPointerDown={(e) => { e.preventDefault(); jump(); }} role="button" tabIndex={0} aria-label="Tocca per saltare">
      <div ref={layer} className="run-layer" style={{ bottom: FLOOR }} />
      <div className="run-floor" style={{ height: FLOOR }} />
      <div ref={bird} className="run-bird" style={{ left: PX, bottom: FLOOR - (8.5 / 120) * SIZE }}>
        <PippoBird size={SIZE} pose={pose} idle={false} mood={pose === 'hit' ? 'worried' : 'happy'} />
      </div>
      <span ref={hud} className="run-hud">0 punti · 🌾 0</span>
      {who && <span className="run-who">Tocca a {who}</span>}
      {state === 'ready' && <div className="run-hint"><b>Tocca per partire e saltare</b><span>Tocca di nuovo in aria per un secondo salto. Le api 🐝 volano: non saltarci addosso!</span></div>}
    </div>
  );
}

export default function Run() {
  const s = useStore();
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<{ score: number; record: boolean; seeds: number; got: number; xp: number } | null>(null);
  const run = s.core.run;
  const left = RUN_SEEDS_DAY - (run?.d === today() ? run.seeds ?? 0 : 0);
  return (
    <div className="col" style={{ gap: 12 }}>
      <div className="row between small">
        <span>🏆 Record: <b>{run?.best ?? 0}</b></span>
        <span className="muted">🌾 semi da vincere oggi: {Math.max(0, left)}</span>
      </div>
      {res ? (
        <div className="card col run-result">
          <PippoBird size={90} mood="happy" talking={res.record} idle={false} />
          <h2>{res.score} punti</h2>
          {res.record && <p><b>Nuovo record!</b> +10 ✨</p>}
          <p className="small muted">
            {res.got ? `Semi raccolti: ${res.got}${res.seeds < res.got ? ` (tenuti ${res.seeds}: il massimo di oggi è ${RUN_SEEDS_DAY})` : ''}` : 'Nessun seme raccolto'}
            {res.xp ? ` · +${res.xp} punti esperienza` : ''}
          </p>
          <button className="btn primary block" onClick={() => { setRes(null); setRound((r) => r + 1); }}>Ancora! 🔁</button>
        </div>
      ) : (
        <RunGame
          key={round}
          onOver={(score, got) => {
            const r = finishRun(score, got);
            if (r.record) { confetti({ count: 120 }); play('legendary'); }
            setRes({ score, got, ...r });
          }}
        />
      )}
      <p className="tiny muted">I semi che raccogli vanno a Pippo, per la sua pappa (fino a {RUN_SEEDS_DAY} al giorno). Ogni 20 punti guadagni anche un punto esperienza. In due si gioca dai «Giochi in due».</p>
    </div>
  );
}
