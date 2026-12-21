// Logica pura dei minigiochi (testabile senza interfaccia).

/* ---------- Unisci i fiori (stile 2048) ---------- */

export const BLOOM = [
  { emoji: '', name: '' },
  { emoji: '🌰', name: 'Seme' },
  { emoji: '🌱', name: 'Germoglio' },
  { emoji: '🌿', name: 'Piantina' },
  { emoji: '🍀', name: 'Quadrifoglio' },
  { emoji: '🌷', name: 'Bocciolo' },
  { emoji: '🌸', name: 'Fiore' },
  { emoji: '🌺', name: 'Ibisco' },
  { emoji: '💐', name: 'Mazzo' },
  { emoji: '🌳', name: 'Albero' },
  { emoji: '⭐', name: 'Stella' },
  { emoji: '🌕', name: 'Luna piena' },
];
export const BLOOM_MAX = BLOOM.length - 1;

/** Griglia 4×4 di livelli (0 = vuoto), per righe. */
export type Board = number[];
export type Dir = 'up' | 'down' | 'left' | 'right';
export const SIZE = 4;

const lines = (dir: Dir): number[][] => {
  const out: number[][] = [];
  for (let a = 0; a < SIZE; a++) {
    const l: number[] = [];
    for (let b = 0; b < SIZE; b++) {
      const [r, c] = dir === 'left' ? [a, b] : dir === 'right' ? [a, SIZE - 1 - b] : dir === 'up' ? [b, a] : [SIZE - 1 - b, a];
      l.push(r * SIZE + c);
    }
    out.push(l);
  }
  return out;
};

/** Sposta e unisce. `merged` sono le celle in cui è nato un livello nuovo. */
export function slide(board: Board, dir: Dir): { board: Board; moved: boolean; gained: number; merged: number[]; top: number } {
  const next = [...board];
  let gained = 0;
  let top = 0;
  const merged: number[] = [];
  for (const line of lines(dir)) {
    const vals = line.map((i) => board[i]).filter(Boolean);
    const res: number[] = [];
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] === vals[i + 1] && vals[i] < BLOOM_MAX) {
        const v = vals[i] + 1;
        res.push(v);
        gained += 2 ** v;
        top = Math.max(top, v);
        merged.push(line[res.length - 1]);
        i++;
      } else res.push(vals[i]);
    }
    line.forEach((idx, k) => (next[idx] = res[k] ?? 0));
  }
  return { board: next, moved: next.some((v, i) => v !== board[i]), gained, merged, top };
}

export function spawn(board: Board, rnd = Math.random): { board: Board; at: number } | null {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
  if (!empty.length) return null;
  const at = empty[Math.floor(rnd() * empty.length)];
  const next = [...board];
  next[at] = rnd() < 0.9 ? 1 : 2;
  return { board: next, at };
}

export function canMove(board: Board) {
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => slide(board, d).moved);
}

export function newBoard(rnd = Math.random): Board {
  let b: Board = Array(SIZE * SIZE).fill(0);
  b = spawn(b, rnd)!.board;
  return spawn(b, rnd)!.board;
}

/* ---------- Puzzle scorrevole ---------- */

/** tiles[pos] = numero del pezzo (0 = buco). Risolto: 1,2,…,n²-1,0. */
export const solvedTiles = (n: number) => [...Array(n * n - 1)].map((_, i) => i + 1).concat(0);
export const isSolved = (t: number[]) => t.every((v, i) => v === (i === t.length - 1 ? 0 : i + 1));

const neighbours = (pos: number, n: number) => {
  const r = Math.floor(pos / n);
  const c = pos % n;
  return [r > 0 && pos - n, r < n - 1 && pos + n, c > 0 && pos - 1, c < n - 1 && pos + 1].filter((x): x is number => x !== false);
};

/** Mescola con mosse valide partendo dalla soluzione: è sempre risolvibile. */
export function shuffleTiles(n: number, rnd = Math.random): number[] {
  let t = solvedTiles(n);
  let blank = t.length - 1;
  let prev = -1;
  for (let k = 0; k < n * n * 25 || isSolved(t); k++) {
    const opts = neighbours(blank, n).filter((p) => p !== prev);
    const p = opts[Math.floor(rnd() * opts.length)];
    t = [...t];
    [t[blank], t[p]] = [t[p], t[blank]];
    prev = blank;
    blank = p;
  }
  return t;
}

/** Tocca un pezzo: se è nella stessa riga o colonna del buco, scorre (anche più pezzi insieme). */
export function slideTile(t: number[], pos: number, n: number): number[] | null {
  const blank = t.indexOf(0);
  const [br, bc, pr, pc] = [Math.floor(blank / n), blank % n, Math.floor(pos / n), pos % n];
  if (pos === blank || (br !== pr && bc !== pc)) return null;
  const step = br === pr ? (pc > bc ? 1 : -1) : pr > br ? n : -n;
  const next = [...t];
  for (let p = blank; p !== pos; p += step) next[p] = next[p + step];
  next[pos] = 0;
  return next;
}

/* ---------- Serpente di stelle ---------- */

export interface Cell { x: number; y: number }
export interface SnakeState {
  w: number;
  h: number;
  body: Cell[]; // testa per prima
  dir: Dir;
  food: Cell;
  bonus: Cell | null;
  score: number;
  alive: boolean;
  eaten: number;
}

const DELTA: Record<Dir, Cell> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
export const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };

function freeCell(s: Pick<SnakeState, 'w' | 'h' | 'body'>, avoid: Cell[], rnd: () => number): Cell {
  const taken = new Set([...s.body, ...avoid].map((c) => c.y * s.w + c.x));
  const free = [...Array(s.w * s.h).keys()].filter((i) => !taken.has(i));
  const i = free[Math.floor(rnd() * free.length)] ?? 0;
  return { x: i % s.w, y: Math.floor(i / s.w) };
}

export function newSnake(w = 15, h = 17, rnd = Math.random): SnakeState {
  const cy = Math.floor(h / 2);
  const body = [{ x: 4, y: cy }, { x: 3, y: cy }, { x: 2, y: cy }];
  return { w, h, body, dir: 'right', food: freeCell({ w, h, body }, [], rnd), bonus: null, score: 0, alive: true, eaten: 0 };
}

/** Un passo: la direzione opposta a quella attuale viene ignorata. */
export function stepSnake(s: SnakeState, want: Dir, rnd = Math.random): SnakeState {
  if (!s.alive) return s;
  const dir = want === OPPOSITE[s.dir] ? s.dir : want;
  const d = DELTA[dir];
  const head = { x: s.body[0].x + d.x, y: s.body[0].y + d.y };
  const eat = head.x === s.food.x && head.y === s.food.y;
  const star = !!s.bonus && head.x === s.bonus.x && head.y === s.bonus.y;
  const body = [head, ...s.body];
  if (!eat) body.pop();
  const out = head.x < 0 || head.y < 0 || head.x >= s.w || head.y >= s.h;
  const self = body.slice(1).some((c) => c.x === head.x && c.y === head.y);
  if (out || self) return { ...s, dir, alive: false };
  const eaten = s.eaten + (eat ? 1 : 0);
  const food = eat ? freeCell({ ...s, body }, s.bonus ? [s.bonus] : [], rnd) : s.food;
  let bonus = star ? null : s.bonus;
  if (eat && !bonus && eaten % 5 === 0) bonus = freeCell({ ...s, body }, [food], rnd);
  return { ...s, body, dir, food, bonus, eaten, score: s.score + (eat ? 1 : 0) + (star ? 5 : 0) };
}

/** Velocità: da 170 ms a 80 ms per passo man mano che cresci. */
export const snakeDelay = (eaten: number) => Math.max(80, 170 - eaten * 4);
