import { useEffect, useMemo, useState } from 'react';
import { SCENES, hitArea, hits, type Change, type Scene, type SceneEl } from '../../lib/differences';
import { shuffle } from '../../lib/fun';
import { celebrate, haptic } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';

const COUNT = 5;
const PENALTY = 3;

function Picture({ scene, changes, found, hint, misses, onTap, label }: {
  scene: Scene;
  changes: Change[] | null;
  found: Set<string>;
  hint: string | null;
  misses: { id: number; x: number; y: number }[];
  onTap: (x: number, y: number) => void;
  label: string;
}) {
  const byEl = new Map((changes ?? []).map((c) => [c.el, c]));
  const draw = (el: SceneEl) => {
    const c = byEl.get(el.id);
    if (c?.hide) return null;
    const fill = c?.fill ?? el.fill;
    if (el.shape === 'rect') return <rect key={el.id} x={el.x} y={el.y} width={el.w} height={el.h} rx={el.r ?? 0} fill={fill} />;
    if (el.shape === 'circle') return <circle key={el.id} cx={el.x} cy={el.y} r={el.r} fill={fill} />;
    const flip = c?.flip;
    return (
      <text key={el.id} x={el.x} y={el.y} fontSize={el.size} textAnchor="middle" transform={flip ? `translate(${2 * el.x} 0) scale(-1 1)` : undefined}>
        {c?.e ?? el.e}
      </text>
    );
  };
  return (
    <svg
      className="diff-pic"
      viewBox="0 0 300 220"
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
        onTap(((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 220);
      }}
    >
      {scene.els.map(draw)}
      {[...found].map((id) => {
        const a = hitArea(scene.els.find((e) => e.id === id)!);
        return <circle key={id} className="diff-found" cx={a.x} cy={a.y} r={a.r} />;
      })}
      {hint && (() => {
        const a = hitArea(scene.els.find((e) => e.id === hint)!);
        return <circle className="diff-hint" cx={a.x} cy={a.y} r={a.r + 6} />;
      })()}
      {misses.map((m) => (
        <text key={m.id} className="diff-miss" x={m.x} y={m.y} textAnchor="middle" dominantBaseline="middle">✖</text>
      ))}
    </svg>
  );
}

export default function Differences({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [sceneId, setSceneId] = useState(SCENES[0].id);
  const [round, setRound] = useState(0);
  const scene = SCENES.find((s) => s.id === sceneId)!;
  const changes = useMemo(() => shuffle(scene.changes).slice(0, COUNT), [scene, round]);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [misses, setMisses] = useState<{ id: number; x: number; y: number }[]>([]);
  const [penalty, setPenalty] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [start, setStart] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const done = found.size === COUNT;

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [done]);

  const reset = (id = sceneId) => {
    setSceneId(id);
    setRound((r) => r + 1);
    setFound(new Set());
    setMisses([]);
    setPenalty(0);
    setHint(null);
    setStart(Date.now());
    setNow(Date.now());
  };

  const secs = Math.round((now - start) / 1000) + penalty;

  const tap = (x: number, y: number) => {
    if (done) return;
    // Prima gli oggetti piccoli, poi gli sfondi grandi.
    const order = [...changes].sort((a, b) => (scene.els.find((e) => e.id === a.el)!.shape ? 1 : 0) - (scene.els.find((e) => e.id === b.el)!.shape ? 1 : 0));
    const hit = order.find((c) => !found.has(c.el) && hits(scene.els.find((e) => e.id === c.el)!, x, y));
    if (hit) {
      haptic(10);
      const f = new Set(found).add(hit.el);
      setFound(f);
      if (hint === hit.el) setHint(null);
      if (f.size === COUNT) {
        const total = Math.round((Date.now() - start) / 1000) + penalty;
        setNow(Date.now());
        celebrate('confetti');
        if (!fun.diffBest[sceneId] || total < fun.diffBest[sceneId]) update((d) => ({ ...d, diffBest: { ...d.diffBest, [sceneId]: total } }));
      }
    } else if (!order.some((c) => found.has(c.el) && hits(scene.els.find((e) => e.id === c.el)!, x, y))) {
      const id = Date.now();
      setMisses((m) => [...m, { id, x, y }]);
      setPenalty((p) => p + PENALTY);
      setTimeout(() => setMisses((m) => m.filter((k) => k.id !== id)), 700);
    }
  };

  const best = fun.diffBest[sceneId];
  return (
    <Shell title="Trova le differenze" onClose={onClose} right={<span className="tag soft">{found.size}/{COUNT}</span>}>
      <div className="seg small">
        {SCENES.map((s) => (
          <button key={s.id} className={sceneId === s.id ? 'on' : ''} onClick={() => reset(s.id)}>{s.emoji} {s.name}</button>
        ))}
      </div>
      <p className="center muted small">⏱ {secs}s{penalty ? ` (+${penalty}s di errori)` : ''} {best ? `· record ${best}s` : ''}</p>
      <div className="diff-wrap no-ripple">
        <Picture scene={scene} changes={null} found={found} hint={hint} misses={misses} onTap={tap} label="Immagine originale" />
        <Picture scene={scene} changes={changes} found={found} hint={hint} misses={misses} onTap={tap} label="Immagine con le differenze" />
      </div>
      {done ? (
        <div className="card center">
          <div className="big-emoji">🔎</div>
          <strong className="display">Trovate tutte in {secs} secondi!</strong>
          <button className="btn primary" onClick={() => reset()}>Nuove differenze</button>
        </div>
      ) : (
        <div className="row-btns">
          <button
            className="btn ghost"
            onClick={() => {
              const left = changes.find((c) => !found.has(c.el));
              if (left) {
                setHint(left.el);
                setPenalty((p) => p + 10);
              }
            }}
          >
            💡 Aiutino (+10s)
          </button>
          <button className="btn ghost" onClick={() => reset()}>Ricomincia</button>
        </div>
      )}
      <p className="center muted small">Tocca le differenze in una delle due immagini. Ogni tocco sbagliato aggiunge {PENALTY} secondi.</p>
    </Shell>
  );
}
