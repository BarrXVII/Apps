import { useCallback, useRef, useState } from 'react';
import { BLOOM, BLOOM_MAX, canMove, newBoard, slide, spawn, type Board, type Dir } from '../../lib/games';
import { celebrate, haptic } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';
import { useSwipe } from './useSwipe';

const TINTS = ['', '#f3e7d8', '#dff3d6', '#c9ecc4', '#bfe8d6', '#ffd9e4', '#ffc4d6', '#ffb0a8', '#e6c8ff', '#b9e3c6', '#fff0a8', '#fff6d6'];

interface State {
  board: Board;
  score: number;
  fresh: number | null;
  merged: number[];
  over: boolean;
}

const start = (): State => ({ board: newBoard(), score: 0, fresh: null, merged: [], over: false });

export default function MergeGame({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [st, setSt] = useState<State>(start);
  const [prev, setPrev] = useState<State | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const top = Math.max(...st.board);

  const stRef = useRef(st);
  stRef.current = st;
  const moonRef = useRef(false);

  const move = useCallback(
    (d: Dir) => {
      const cur = stRef.current;
      if (cur.over) return;
      const r = slide(cur.board, d);
      if (!r.moved) return;
      const sp = spawn(r.board)!;
      const next: State = { board: sp.board, score: cur.score + r.gained, fresh: sp.at, merged: r.merged, over: !canMove(sp.board) };
      stRef.current = next;
      setPrev(cur);
      setSt(next);
      if (r.merged.length) haptic(6);
      const nextTop = Math.max(...next.board);
      if (nextTop === BLOOM_MAX && !moonRef.current) {
        moonRef.current = true;
        celebrate('stars', 40);
      } else if (nextTop > fun.mergeTop && nextTop >= 5) celebrate('flowers');
      if (next.score > fun.mergeBest || nextTop > fun.mergeTop)
        update((f) => ({ ...f, mergeBest: Math.max(f.mergeBest, next.score), mergeTop: Math.max(f.mergeTop, nextTop) }));
    },
    [update, fun.mergeBest, fun.mergeTop]
  );
  useSwipe(area, move);

  return (
    <Shell title="Unisci i fiori" onClose={onClose} right={<span className="tag soft">{st.score} punti</span>}>
      <p className="center muted small">Scorri: due uguali si uniscono e crescono, fino alla luna piena 🌕 · record {fun.mergeBest}</p>
      <div className="merge-ladder" aria-label="Livelli">
        {BLOOM.slice(1).map((b, i) => (
          <span key={b.name} className={i + 1 <= Math.max(top, fun.mergeTop) ? 'got' : ''} title={b.name}>{b.emoji}</span>
        ))}
      </div>
      <div className="merge-board no-ripple" ref={area} role="grid" aria-label="Griglia dei fiori">
        {st.board.map((v, i) => (
          <div key={i} className="merge-cell">
            {v > 0 && (
              <div
                key={`${i}-${v}-${st.fresh === i ? 'n' : ''}${st.merged.includes(i) ? 'm' : ''}-${st.score}`}
                className={`merge-tile ${st.fresh === i ? 'pop-in' : ''} ${st.merged.includes(i) ? 'bump' : ''}`}
                style={{ background: TINTS[v] }}
                aria-label={BLOOM[v].name}
              >
                <span>{BLOOM[v].emoji}</span>
              </div>
            )}
          </div>
        ))}
        {st.over && (
          <div className="merge-over">
            <strong className="display">Niente più mosse</strong>
            <span>{st.score} punti · arrivata a {BLOOM[top].emoji} {BLOOM[top].name}</span>
            <button className="btn primary" onClick={() => { setSt(start()); setPrev(null); }}>Nuova partita</button>
          </div>
        )}
      </div>
      <div className="row-btns">
        <button className="btn ghost" disabled={!prev} onClick={() => { if (prev) { setSt(prev); setPrev(null); } }}>↩︎ Annulla mossa</button>
        <button className="btn ghost" onClick={() => { setSt(start()); setPrev(null); }}>Ricomincia</button>
      </div>
      <div className="dpad" aria-label="Frecce">
        <button className="icon-btn" onClick={() => move('up')} aria-label="Su">↑</button>
        <div>
          <button className="icon-btn" onClick={() => move('left')} aria-label="Sinistra">←</button>
          <button className="icon-btn" onClick={() => move('down')} aria-label="Giù">↓</button>
          <button className="icon-btn" onClick={() => move('right')} aria-label="Destra">→</button>
        </div>
      </div>
    </Shell>
  );
}
