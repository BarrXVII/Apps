import { useEffect, useState } from 'react';
import { celebrate } from '../../lib/motion';
import { shuffle } from '../../lib/fun';
import { useFun } from './FunContext';
import Shell from './Shell';

const SYMBOLS = ['🌙', '🌸', '🌷', '🌼', '🍓', '🦋', '⭐', '🌈', '🍒', '🌺', '🐚', '🍑'];
const LEVELS = { facile: 6, medio: 8, difficile: 12 } as const;
type Level = keyof typeof LEVELS;

const deal = (lv: Level) => shuffle(shuffle(SYMBOLS).slice(0, LEVELS[lv]).flatMap((s) => [s, s])).map((s, i) => ({ id: i, s }));

export default function Memory({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [level, setLevel] = useState<Level>('facile');
  const [cards, setCards] = useState(() => deal('facile'));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const won = matched.size === LEVELS[level];

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [start, won]);

  const reset = (lv: Level) => {
    setLevel(lv);
    setCards(deal(lv));
    setOpen([]);
    setMatched(new Set());
    setMoves(0);
    setStart(null);
  };

  const flip = (idx: number) => {
    if (open.length === 2 || open.includes(idx) || matched.has(cards[idx].s)) return;
    if (!start) setStart(Date.now());
    const next = [...open, idx];
    setOpen(next);
    if (next.length === 2) {
      setMoves(moves + 1);
      const [a, b] = next;
      if (cards[a].s === cards[b].s) {
        const m = new Set(matched).add(cards[a].s);
        setMatched(m);
        setOpen([]);
        if (m.size === LEVELS[level]) {
          const seconds = Math.round((Date.now() - (start ?? Date.now())) / 1000);
          celebrate('flowers');
          update((f) => {
            const prev = f.memoryBest[level];
            const better = !prev || moves + 1 < prev.moves || (moves + 1 === prev.moves && seconds < prev.seconds);
            return better ? { ...f, memoryBest: { ...f.memoryBest, [level]: { moves: moves + 1, seconds } } } : f;
          });
        }
      } else setTimeout(() => setOpen([]), 800);
    }
  };

  const secs = start ? Math.round(((won ? now : Date.now()) - start) / 1000) : 0;
  const best = fun.memoryBest[level];
  const cols = level === 'difficile' ? 4 : level === 'medio' ? 4 : 3;

  return (
    <Shell title="Memory" onClose={onClose} right={<span className="tag soft">{moves} mosse</span>}>
      <div className="seg small">
        {(Object.keys(LEVELS) as Level[]).map((l) => (
          <button key={l} className={level === l ? 'on' : ''} onClick={() => reset(l)}>{l[0].toUpperCase() + l.slice(1)}</button>
        ))}
      </div>
      <p className="center muted small">⏱ {secs}s {best && `· record ${best.moves} mosse, ${best.seconds}s`}</p>
      <div className="memory-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {cards.map((c, i) => {
          const shown = open.includes(i) || matched.has(c.s);
          return (
            <button key={c.id} className={`mem-card ${shown ? 'shown' : ''} ${matched.has(c.s) ? 'matched' : ''}`} onClick={() => flip(i)} aria-label={shown ? c.s : 'Carta coperta'}>
              <span>{shown ? c.s : ''}</span>
            </button>
          );
        })}
      </div>
      {won && (
        <div className="card center">
          <div className="big-emoji">🎉</div>
          <strong className="display">Completato in {moves} mosse e {secs} secondi</strong>
          <button className="btn primary" onClick={() => reset(level)}>Gioca ancora</button>
        </div>
      )}
    </Shell>
  );
}
