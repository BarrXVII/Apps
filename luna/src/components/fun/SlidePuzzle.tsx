import { useEffect, useState } from 'react';
import { isSolved, shuffleTiles, slideTile } from '../../lib/games';
import { celebrate, haptic } from '../../lib/motion';
import { useFun } from './FunContext';
import Shell from './Shell';

// Immagine lunare disegnata qui, così il puzzle funziona anche offline.
const ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d6b"/><stop offset=".6" stop-color="#7a5ca8"/><stop offset="1" stop-color="#f3a5b8"/></linearGradient>
<radialGradient id="m" cx=".4" cy=".35"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#f4dca0"/></radialGradient></defs>
<rect width="300" height="300" fill="url(#s)"/>
<g fill="#fff">${[[30, 30, 2], [80, 60, 1.5], [250, 40, 2.2], [200, 90, 1.2], [40, 120, 1.4], [270, 140, 1.6], [130, 30, 1.3], [170, 50, 1], [20, 190, 1.2], [280, 210, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<circle cx="150" cy="120" r="70" fill="url(#m)"/>
<circle cx="125" cy="100" r="12" fill="#ead08e" opacity=".7"/><circle cx="175" cy="140" r="16" fill="#ead08e" opacity=".6"/><circle cx="160" cy="88" r="7" fill="#ead08e" opacity=".7"/><circle cx="120" cy="150" r="8" fill="#ead08e" opacity=".5"/>
<path d="M0 230 Q70 190 150 225 T300 215 V300 H0Z" fill="#5c4a8f"/>
<path d="M0 260 Q90 225 170 255 T300 250 V300 H0Z" fill="#8a6fbf"/>
<g font-size="26" text-anchor="middle"><text x="40" y="285">🌷</text><text x="95" y="292">🌸</text><text x="215" y="288">🌼</text><text x="265" y="282">🌷</text><text x="155" y="296">🌺</text></g>
<text x="235" y="70" font-size="22">✨</text><text x="55" y="80" font-size="16">⭐</text>
</svg>`;
const ART_URL = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(ART)}")`;

const SIZES = [3, 4, 5] as const;

export default function SlidePuzzle({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [n, setN] = useState<number>(3);
  const [tiles, setTiles] = useState(() => shuffleTiles(3));
  const [moves, setMoves] = useState(0);
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [numbers, setNumbers] = useState(true);
  const [peek, setPeek] = useState(false);
  const won = isSolved(tiles) && moves > 0;

  useEffect(() => {
    if (!start || won) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [start, won]);

  const reset = (size = n) => {
    setN(size);
    setTiles(shuffleTiles(size));
    setMoves(0);
    setStart(null);
  };

  const tap = (pos: number) => {
    if (won) return;
    const next = slideTile(tiles, pos, n);
    if (!next) return;
    haptic(5);
    const t0 = start ?? Date.now();
    if (!start) setStart(t0);
    setTiles(next);
    setMoves(moves + 1);
    if (isSolved(next)) {
      const seconds = Math.round((Date.now() - t0) / 1000);
      setNow(Date.now());
      celebrate('stars');
      const key = String(n);
      const prev = fun.puzzleBest[key];
      if (!prev || moves + 1 < prev.moves || (moves + 1 === prev.moves && seconds < prev.seconds))
        update((f) => ({ ...f, puzzleBest: { ...f.puzzleBest, [key]: { moves: moves + 1, seconds } } }));
    }
  };

  const secs = start ? Math.round(((won ? now : Date.now()) - start) / 1000) : 0;
  const best = fun.puzzleBest[String(n)];
  const pct = 100 / n;

  return (
    <Shell title="Puzzle scorrevole" onClose={onClose} right={<span className="tag soft">{moves} mosse</span>}>
      <div className="seg small">
        {SIZES.map((s) => (
          <button key={s} className={n === s ? 'on' : ''} onClick={() => reset(s)}>{s}×{s}</button>
        ))}
      </div>
      <p className="center muted small">⏱ {secs}s {best && `· record ${best.moves} mosse, ${best.seconds}s`}</p>
      <div className={`puzzle no-ripple ${won ? 'won' : ''}`} style={{ backgroundImage: peek || won ? ART_URL : undefined }}>
        {tiles.map((v, pos) =>
          v === 0 ? null : (
            <button
              key={v}
              className="puzzle-tile"
              onClick={() => tap(pos)}
              aria-label={`Pezzo ${v}`}
              style={{
                width: `${pct}%`,
                height: `${pct}%`,
                transform: `translate(${(pos % n) * 100}%, ${Math.floor(pos / n) * 100}%)`,
                backgroundImage: ART_URL,
                backgroundSize: `${n * 100}% ${n * 100}%`,
                backgroundPosition: `${(((v - 1) % n) / (n - 1)) * 100}% ${(Math.floor((v - 1) / n) / (n - 1)) * 100}%`,
                opacity: peek ? 0 : 1,
              }}
            >
              {numbers && !won && <i>{v}</i>}
            </button>
          )
        )}
      </div>
      <div className="row-btns">
        <button className="btn ghost" onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>👀 Tieni premuto per sbirciare</button>
        <button className="btn ghost" onClick={() => setNumbers(!numbers)}>{numbers ? 'Nascondi numeri' : 'Mostra numeri'}</button>
      </div>
      {won ? (
        <div className="card center">
          <div className="big-emoji">🌕</div>
          <strong className="display">Ricomposto in {moves} mosse e {secs} secondi</strong>
          <button className="btn primary" onClick={() => reset()}>Gioca ancora</button>
        </div>
      ) : (
        <button className="btn ghost wide" onClick={() => reset()}>Mescola di nuovo</button>
      )}
    </Shell>
  );
}
