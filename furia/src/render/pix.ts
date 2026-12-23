import { clamp, hex } from '../core/util';
import { INDICE_FX, LATO_FX, PAGINE_FX } from './pixelfx-indice';

/** Quante unità di mondo sta in un pixel dello schermo di gioco: tutto è disegnato su questa griglia. */
export const U = 3;
export type Ctx = CanvasRenderingContext2D;
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** una tela, anche fuori dalla pagina (nel secondo processore non esiste `document`) */
export const foglioVuoto = () => (typeof document === 'undefined' ? (new OffscreenCanvas(1, 1) as unknown as HTMLCanvasElement) : document.createElement('canvas'));
export function tela(w: number, h: number, letta = false): [HTMLCanvasElement, Ctx] {
  const c = foglioVuoto(); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  const x = c.getContext('2d', letta ? { willReadFrequently: true } : undefined)!; x.imageSmoothingEnabled = false; return [c, x];
}

// ------------------------------------------------------------------ tavolozze
type C3 = [number, number, number];
/** poche tinte per un'immagine: taglio mediano */
export function palette(px: Uint8ClampedArray, n: number, step = 4): C3[] {
  const m = new Map<number, number[]>();
  for (let i = 0; i < px.length; i += 4 * step) {
    if (px[i + 3] < 200) continue;
    const k = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3); let q = m.get(k);
    if (!q) m.set(k, (q = [0, 0, 0, 0])); q[0] += px[i]; q[1] += px[i + 1]; q[2] += px[i + 2]; q[3]++;
  }
  type P = { c: number[]; n: number };
  const box = (p: P[]) => { let ax = 0, mx = -1; for (let a = 0; a < 3; a++) { let N = 0, s = 0, s2 = 0; for (const q of p) { N += q.n; s += q.n * q.c[a]; s2 += q.n * q.c[a] ** 2; } const v = (s2 - s * s / N) * [1, 1.3, 0.8][a]; if (v > mx) { mx = v; ax = a; } } return { p, ax, mx }; };
  const pts: P[] = [...m.values()].map((q) => ({ c: [q[0] / q[3], q[1] / q[3], q[2] / q[3]], n: Math.sqrt(q[3]) }));
  if (!pts.length) return [[0, 0, 0]];
  const bs = [box(pts)];
  while (bs.length < n) {
    bs.sort((a, b) => b.mx - a.mx); const b = bs[0]; if (b.p.length < 2) break;
    let N = 0, s = 0; for (const q of b.p) { N += q.n; s += q.n * q.c[b.ax]; } const t = s / N;
    const A = b.p.filter((q) => q.c[b.ax] <= t), B = b.p.filter((q) => q.c[b.ax] > t); if (!A.length || !B.length) break;
    bs.splice(0, 1, box(A), box(B));
  }
  return bs.map((b) => { const o = [0, 0, 0]; let N = 0; for (const q of b.p) { N += q.n; for (let a = 0; a < 3; a++) o[a] += q.n * q.c[a]; } return o.map((v) => Math.round(v / N)) as C3; });
}
/** il colore della tavolozza più vicino, ricordato */
export function vicino(pal: C3[]) {
  const mem = new Int16Array(32768).fill(-1);
  return (r: number, g: number, b: number): C3 => {
    r = clamp(r, 0, 255); g = clamp(g, 0, 255); b = clamp(b, 0, 255);
    const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3); let i = mem[k];
    if (i < 0) { let d = 1e9; for (let j = 0; j < pal.length; j++) { const p = pal[j], e = (p[0] - r) ** 2 * 0.9 + (p[1] - g) ** 2 * 1.4 + (p[2] - b) ** 2 * 0.7; if (e < d) { d = e; i = j; } } mem[k] = i; }
    return pal[i];
  };
}
/** Riduce una tela a poche tinte col retino e bordi netti. */
export function pixela(cv: HTMLCanvasElement, x: Ctx, colori: number, retino = 1, soglia = 0.5) {
  const w = cv.width, h = cv.height, im = x.getImageData(0, 0, w, h), d = im.data, pal = palette(d, colori), q = vicino(pal), sp = retino * 26;
  for (let y = 0, i = 0; y < h; y++) for (let c = 0; c < w; c++, i += 4) {
    if (d[i + 3] === 0) continue;
    const b = BAYER[((y & 3) << 2) | (c & 3)];
    if (d[i + 3] / 255 < (soglia < 0 ? b : soglia)) { d[i + 3] = 0; continue; }
    const k = (b - 0.5) * sp, p = q(d[i] + k, d[i + 1] + k, d[i + 2] + k); d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255;
  }
  x.putImageData(im, 0, 0);
}

// ------------------------------------------------------------------ tratti a pixel
/** linea a pixel con pennello quadrato */
export function linea(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string) {
  c.fillStyle = col; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); w = Math.max(1, Math.round(w)); const o = w >> 1;
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, w, w);
}
/** saetta spezzata: bagliore, corpo, cuore */
export function saetta(c: Ctx, x0: number, y0: number, x1: number, y1: number, amp: number, cs: readonly string[], w = 1, rami = 2) {
  const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 11)), p: [number, number][] = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < n; i++) { const k = i / n, a = (Math.random() - 0.5) * 2 * amp; p.push([x0 + dx * k - (dy / l) * a, y0 + dy * k + (dx / l) * a]); }
  p.push([x1, y1]);
  for (const [q, col] of [[w + 2, cs[2]], [w + 1, cs[1]], [w, cs[0]]] as [number, string][]) for (let i = 1; i < p.length; i++) linea(c, p[i - 1][0], p[i - 1][1], p[i][0], p[i][1], q, col);
  for (let r = 0; r < rami; r++) { const q = p[1 + Math.floor(Math.random() * (p.length - 2))]; const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2; let [x, y] = q; for (let i = 0; i < 3; i++) { const nx = x + Math.cos(a) * 6 + (Math.random() - 0.5) * 6, ny = y + Math.sin(a) * 6 + (Math.random() - 0.5) * 6; linea(c, x, y, nx, ny, 1, cs[i ? 1 : 0]); x = nx; y = ny; } }
}

// ------------------------------------------------------------------ fogli degli effetti
export type FxName = keyof typeof INDICE_FX;
const pagine: (Uint8Array | null)[] = Array.from({ length: PAGINE_FX }, () => null);
let attesa: Promise<void> | null = null;
/** scarica tutti i fogli (1,9 MB); se manca la rete si gioca lo stesso, con meno effetti */
export function caricaFx(avanza?: (k: number) => void): Promise<void> {
  if (attesa) return attesa;
  let n = 0;
  attesa = Promise.all(pagine.map(async (_, i) => {
    for (let prova = 0; prova < 3; prova++) try {
      const r = await fetch(`${import.meta.env.BASE_URL}fx/${String(i).padStart(2, '0')}.bin`); if (!r.ok) throw new Error(String(r.status));
      const z = new Uint8Array(await r.arrayBuffer());
      let d: Uint8Array;
      // qualche server consegna il file già scompattato
      if (z.length === LATO_FX * LATO_FX) d = z;
      else if (typeof DecompressionStream === 'function') d = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      else d = (await import('fflate')).gunzipSync(z);
      pagine[i] = d; break;
    } catch { await new Promise((ok) => setTimeout(ok, 400 * (prova + 1))); }
    avanza?.(++n / PAGINE_FX);
  })).then(() => { if (pagine.some((p) => !p)) attesa = null; });
  return attesa;
}
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export interface Foglio { a: HTMLCanvasElement; b: HTMLCanvasElement | null; t: Uint16Array; q: Int16Array; strati: number; ciclo: boolean; dur: number; con: number; bx: number; by: number; n: number; my: number }
const fogli = new Map<string, Foglio>();
/** `tinta`: tre colori (chiaro, pieno, scuro) con cui ridipingere l'effetto */
export const fogliPronti = () => [...fogli.keys()];
export function foglio(nome: FxName, tinta?: readonly [string, string, string]): Foglio | null {
  const key = nome + (tinta ? tinta.join('') : ''), g = fogli.get(key); if (g) return g;
  const e = INDICE_FX[nome] as readonly [number, number, number, number, number, number, string, string, string], src = pagine[e[0]]; if (!src) return null;
  const t = new Uint16Array(bytes(e[6]).buffer), q = new Int16Array(bytes(e[7]).buffer), pal = bytes(e[8]), n = q.length / 6;
  let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
  for (let i = 0; i < n; i++) if (q[i * 6 + 2]) { x0 = Math.min(x0, q[i * 6]); y0 = Math.min(y0, q[i * 6 + 1]); x1 = Math.max(x1, q[i * 6] + q[i * 6 + 2]); y1 = Math.max(y1, q[i * 6 + 1] + q[i * 6 + 3]); }
  if (tinta) {
    const T = tinta.map(hex), nero = T[2].map((v) => v * 0.35), R = [nero, T[2], T[1], T[0], [255, 255, 255]];
    for (let i = 0; i < pal.length; i += 4) {
      const mx = Math.max(pal[i], pal[i + 1], pal[i + 2]), l = (pal[i] * 0.3 + pal[i + 1] * 0.5 + pal[i + 2] * 0.2) * 0.6 + mx * 0.4, a = pal[i + 3] / 255;
      const k = clamp(l / 255 / Math.max(0.35, a || 1), 0, 1) * 4, j = Math.min(3, Math.floor(k)), f = k - j;
      for (let c = 0; c < 3; c++) pal[i + c] = (R[j][c] + (R[j + 1][c] - R[j][c]) * f) * (a || (mx / 255));
    }
  }
  const w = x1 - x0, h = y1 - y0, [a, ac] = tela(w, h), [b, bc] = tela(w, h), A = ac.createImageData(w, h), B = bc.createImageData(w, h); let luce = false;
  const PA = new Uint32Array(256), PB = new Uint32Array(256), m = pal.length / 4, u = (r: number, g: number, bl: number, al: number) => ((al << 24) | (Math.min(255, bl) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
  for (let i = 0; i < m && i < 255; i++) { const p = i * 4, al = pal[p + 3], k = 255 / al; if (al > 20) PA[i + 1] = u(pal[p] * k, pal[p + 1] * k, pal[p + 2] * k, al); else PB[i + 1] = u(pal[p], pal[p + 1], pal[p + 2], 255); }
  const A32 = new Uint32Array(A.data.buffer), B32 = new Uint32Array(B.data.buffer);
  for (let y = 0, j = 0; y < h; y++) for (let i = (y + y0) * LATO_FX + x0, e = i + w; i < e; i++, j++) { const v = src[i]; if (!v) continue; if (PA[v]) A32[j] = PA[v]; else if (PB[v]) { B32[j] = PB[v]; luce = true; } }
  ac.putImageData(A, 0, 0); if (luce) bc.putImageData(B, 0, 0);
  // il centro del colpo: metà del riquadro nell'istante del contatto
  let c = 0; while (c < t.length - 1 && t[c] < e[5]) c++;
  c = Math.min(c * e[1], n - 1); while (c < n - 1 && !q[c * 6 + 2]) c++;
  const f: Foglio = { a, b: luce ? b : null, t, q, strati: e[1], ciclo: !!e[2], dur: e[4], con: e[5], bx: x0, by: y0, n: t.length, my: q[c * 6 + 5] + q[c * 6 + 3] / 2 };
  fogli.set(key, f); return f;
}
/** strato: 0 dietro, 1 davanti (se l'effetto ne ha due) */
export function disegnaFx(c: Ctx, f: Foglio, ms: number, x: number, y: number, dir: number, strato: 0 | 1 | -1, alpha = 1) {
  if (f.ciclo) ms = ((ms % f.dur) + f.dur) % f.dur; else if (ms > f.dur) return;
  let i = f.t.length - 1; while (i > 0 && f.t[i] > ms) i--;
  const L = f.strati === 1 ? [0] : strato < 0 ? [0, 1] : [strato];
  for (const l of L) {
    const j = (i * f.strati + l) * 6, w = f.q[j + 2], h = f.q[j + 3]; if (!w) continue;
    const sx = f.q[j] - f.bx, sy = f.q[j + 1] - f.by, ox = f.q[j + 4], oy = f.q[j + 5];
    c.save(); c.translate(Math.round(x), Math.round(y)); if (dir < 0) c.scale(-1, 1); c.globalAlpha = alpha;
    c.drawImage(f.a, sx, sy, w, h, ox, oy, w, h);
    if (f.b) { c.globalCompositeOperation = 'lighter'; c.drawImage(f.b, sx, sy, w, h, ox, oy, w, h); }
    c.restore();
  }
}
