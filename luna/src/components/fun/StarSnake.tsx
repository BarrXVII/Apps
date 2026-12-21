import { useCallback, useEffect, useRef, useState } from 'react';
import { OPPOSITE, newSnake, snakeDelay, stepSnake, type Dir, type SnakeState } from '../../lib/games';
import { celebrate, haptic } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';
import { useSwipe } from './useSwipe';

export default function StarSnake({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [st, setSt] = useState<SnakeState>(() => newSnake());
  const [running, setRunning] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const stRef = useRef(st);
  stRef.current = st;
  // Coda di direzioni: due swipe veloci non si perdono.
  const queue = useRef<Dir[]>([]);
  const recorded = useRef(false);

  const turn = useCallback(
    (d: Dir) => {
      if (!stRef.current.alive) return;
      const last = queue.current[queue.current.length - 1] ?? stRef.current.dir;
      if (d === last || d === OPPOSITE[last]) return;
      if (queue.current.length < 3) queue.current.push(d);
      if (!running) setRunning(true);
    },
    [running]
  );
  useSwipe(area, turn);

  useEffect(() => {
    if (!running || !st.alive) return;
    const id = setTimeout(() => {
      const cur = stRef.current;
      const next = stepSnake(cur, queue.current.shift() ?? cur.dir);
      if (next.eaten > cur.eaten) haptic(6);
      if (next.score - cur.score >= 5) celebrate('stars', 14);
      if (!next.alive) {
        haptic(40);
        if (!recorded.current && next.score > fun.snakeBest) {
          recorded.current = true;
          celebrate('confetti');
          update((f) => ({ ...f, snakeBest: Math.max(f.snakeBest, next.score) }));
        }
      }
      setSt(next);
    }, snakeDelay(st.eaten));
    return () => clearTimeout(id);
  }, [st, running, fun.snakeBest, update]);

  const restart = () => {
    queue.current = [];
    recorded.current = false;
    setSt(newSnake());
    setRunning(false);
  };

  const cell = (x: number, y: number) => ({ left: `${(x / st.w) * 100}%`, top: `${(y / st.h) * 100}%`, width: `${100 / st.w}%`, height: `${100 / st.h}%` });

  return (
    <Shell title="Serpente di stelle" onClose={onClose} right={<span className="tag soft">🌙 {st.score}</span>}>
      <p className="center muted small">Raccogli le lune 🌙, ogni 5 compare una stella ⭐ da 5 punti. Non toccare i bordi né la tua scia · record {fun.snakeBest}</p>
      <div className="snake-board no-ripple" ref={area} style={{ aspectRatio: `${st.w} / ${st.h}` }} role="img" aria-label={`Serpente di stelle, punteggio ${st.score}`}>
        {st.body.map((c, i) => (
          <span key={i} className={`snake-seg ${i === 0 ? 'head' : ''}`} style={{ ...cell(c.x, c.y), opacity: 1 - Math.min(0.6, i / (st.body.length * 1.4)) }}>
            {i === 0 ? '🌟' : ''}
          </span>
        ))}
        <span className="snake-food" style={cell(st.food.x, st.food.y)}>🌙</span>
        {st.bonus && <span className="snake-food bonus" style={cell(st.bonus.x, st.bonus.y)}>⭐</span>}
        {!running && st.alive && (
          <button className="snake-overlay" onClick={() => setRunning(true)}>
            <strong className="display">Scorri per iniziare</strong>
            <span>oppure tocca qui</span>
          </button>
        )}
        {!st.alive && (
          <div className="snake-overlay">
            <strong className="display">{st.score > 0 && st.score >= fun.snakeBest ? 'Nuovo record! 🎉' : 'Oops!'}</strong>
            <span>{st.score} punti · record {Math.max(fun.snakeBest, st.score)}</span>
            <button className="btn primary" onClick={restart}>Gioca ancora</button>
          </div>
        )}
      </div>
      <div className="dpad" aria-label="Frecce">
        <button className="icon-btn" onClick={() => turn('up')} aria-label="Su">↑</button>
        <div>
          <button className="icon-btn" onClick={() => turn('left')} aria-label="Sinistra">←</button>
          <button className="icon-btn" onClick={() => turn('down')} aria-label="Giù">↓</button>
          <button className="icon-btn" onClick={() => turn('right')} aria-label="Destra">→</button>
        </div>
      </div>
    </Shell>
  );
}
