import { useEffect, useRef, useState } from 'react';
import { celebrate } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';

interface Bubble {
  id: number;
  x: number; // 0–100 %
  y: number; // px dal basso
  r: number;
  speed: number; // px/s
  kind: 'normal' | 'gold' | 'tiny';
  hue: number;
  wobble: number;
}

const ROUND = 60;

export default function Bubbles({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [mode, setMode] = useState<'timer' | 'zen' | null>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [pops, setPops] = useState<{ id: number; x: number; y: number; pts: number }[]>([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(ROUND);
  const [over, setOver] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const lastPop = useRef(0);
  const nextId = useRef(1);
  const scoreRef = useRef(0);

  useEffect(() => {
    if (!mode || over) return;
    let raf = 0;
    let last = performance.now();
    let spawnAcc = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const h = area.current?.clientHeight ?? 600;
      spawnAcc += dt;
      const elapsed = (now - t0) / 1000;
      const rate = mode === 'zen' ? 0.7 : Math.max(0.28, 0.6 - elapsed / 200);
      setBubbles((bs) => {
        let next = bs.map((b) => ({ ...b, y: b.y + b.speed * dt, wobble: b.wobble + dt * 2 })).filter((b) => b.y < h + 80);
        while (spawnAcc > rate) {
          spawnAcc -= rate;
          const roll = Math.random();
          const kind: Bubble['kind'] = roll < 0.08 ? 'gold' : roll < 0.28 ? 'tiny' : 'normal';
          next = [
            ...next,
            {
              id: nextId.current++,
              x: 8 + Math.random() * 84,
              y: -60,
              r: kind === 'tiny' ? 18 : kind === 'gold' ? 28 : 26 + Math.random() * 16,
              speed: (kind === 'tiny' ? 150 : 70 + Math.random() * 50) * (mode === 'zen' ? 0.8 : 1 + elapsed / 90),
              kind,
              hue: Math.floor(Math.random() * 360),
              wobble: Math.random() * 6,
            },
          ];
        }
        return next;
      });
      if (mode === 'timer') {
        const l = Math.max(0, ROUND - Math.floor(elapsed));
        setLeft(l);
        if (l === 0) {
          setOver(true);
          if (scoreRef.current > fun.bubblesBest) celebrate('confetti');
          update((f) => ({ ...f, bubblesBest: Math.max(f.bubblesBest, scoreRef.current) }));
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, over, update]);

  const pop = (b: Bubble) => {
    const now = Date.now();
    const c = now - lastPop.current < 900 ? combo + 1 : 1;
    lastPop.current = now;
    setCombo(c);
    const base = b.kind === 'gold' ? 5 : b.kind === 'tiny' ? 3 : 1;
    const pts = base * (c >= 5 ? 2 : 1);
    scoreRef.current += pts;
    setScore(scoreRef.current);
    setBubbles((bs) => bs.filter((x) => x.id !== b.id));
    const h = area.current?.clientHeight ?? 600;
    const p = { id: b.id, x: b.x, y: h - b.y, pts };
    setPops((ps) => [...ps.slice(-8), p]);
    setTimeout(() => setPops((ps) => ps.filter((x) => x.id !== p.id)), 700);
    navigator.vibrate?.(8);
  };

  const start = (m: 'timer' | 'zen') => {
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    setLeft(ROUND);
    setBubbles([]);
    setOver(false);
    setMode(m);
  };

  return (
    <Shell
      title="Bolle"
      onClose={onClose}
      right={mode && <span className="tag soft">{score} {mode === 'timer' ? `· ${left}s` : ''}</span>}
    >
      {!mode || over ? (
        <div className="card center">
          <div className="big-emoji">🫧</div>
          {over ? (
            <>
              <h2 className="display">{score} punti</h2>
              <p className="muted">{score >= fun.bubblesBest ? 'Nuovo record! 🎉' : `Record: ${fun.bubblesBest}`}</p>
            </>
          ) : (
            <p className="muted">Tocca le bolle prima che volino via. Quelle dorate valgono 5, le piccole veloci 3. Scoppiale di fila per la combo ×2.</p>
          )}
          <button className="btn primary" onClick={() => start('timer')}>⏱ 60 secondi</button>
          <button className="btn" onClick={() => start('zen')}>🧘 Zen, senza tempo</button>
          {!over && fun.bubblesBest > 0 && <p className="small muted">Record: {fun.bubblesBest}</p>}
        </div>
      ) : (
        <div className="bubble-area" ref={area}>
          {bubbles.map((b) => (
            <button
              key={b.id}
              className={`bubble ${b.kind}`}
              style={{
                left: `calc(${b.x}% - ${b.r}px + ${Math.sin(b.wobble) * 8}px)`,
                bottom: b.y,
                width: b.r * 2,
                height: b.r * 2,
                ['--h' as string]: b.hue,
              }}
              onPointerDown={() => pop(b)}
              aria-label="Bolla"
            />
          ))}
          {pops.map((p) => (
            <span key={p.id} className="pop-pts" style={{ left: `${p.x}%`, top: p.y }}>+{p.pts}</span>
          ))}
          {combo >= 5 && <div className="combo">Combo ×2 🔥</div>}
          {mode === 'zen' && <button className="btn zen-stop" onClick={() => { setOver(true); update((f) => ({ ...f, bubblesBest: Math.max(f.bubblesBest, scoreRef.current) })); }}>Basta così</button>}
        </div>
      )}
    </Shell>
  );
}
