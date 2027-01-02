/** Carattere da insegna incisa, disegnato da noi: aste che si allargano alle estremità, filo inciso al centro, spessore di ceramica. Alto 1, linea di base a 0. */
const G: Record<string, [number, string]> = {
  A: [0.96, 'M.07 0L.44 -1M.5 -1L.89 0M.24 -.3H.72'], C: [0.9, 'M.84 -.78C.68 -1.08 .13 -1.1 .13 -.5C.13 .1 .68 .08 .84 -.22'], D: [0.94, 'M.14 -1V0M.02 -.93H.3C1 -.93 1 -.07 .3 -.07H.02'], G: [0.98, 'M.86 -.78C.7 -1.08 .13 -1.1 .13 -.5C.13 .1 .7 .08 .84 -.14M.84 .02V-.46M.54 -.43H.97'],
  I: [0.34, 'M.17 -1V0'], L: [0.76, 'M.15 -1V0M.06 -.07H.74'], M: [1.14, 'M.11 0L.2 -1M.22 -.98L.57 -.22M.57 -.22L.92 -.98M.94 -1L1.03 0'], N: [0.96, 'M.14 0V-1M.14 -.98L.82 -.02M.82 0V-1'],
  O: [1, 'M.5 -.95C-.01 -.95 -.01 -.05 .5 -.05C1.01 -.05 1.01 -.95 .5 -.95'], S: [0.76, 'M.67 -.78C.52 -1.06 .1 -1 .13 -.73C.17 -.44 .66 -.56 .64 -.26C.62 .06 .18 .04 .07 -.24'], T: [0.84, 'M.42 -.96V0M.03 -.93H.81'], U: [0.92, 'M.14 -1V-.4C.14 .08 .78 .08 .78 -.4V-1'], "'": [0.3, 'M.2 -1.02L.13 -.76'], ' ': [0.36, ''],
};
const SP = 0.13; export const larga = (t: string) => [...t.toUpperCase()].reduce((a, l) => a + G[l][0] + SP, -SP);
type Asta = { x: number; y: number; nx: number; ny: number; u: number }[]; const fatte = new Map<string, Asta[]>();
function aste(l: string): Asta[] { let r = fatte.get(l); if (!r) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); r = G[l][1].split(/(?=M)/).filter(Boolean).map((d) => { e.setAttribute('d', d); const L = e.getTotalLength(), n = Math.max(8, Math.ceil(L / 0.04)); return Array.from({ length: n + 1 }, (_, i) => { const p = e.getPointAtLength(L * i / n), a = e.getPointAtLength(Math.max(0, L * i / n - 0.01)), b = e.getPointAtLength(Math.min(L, L * i / n + 0.01)), m = Math.hypot(b.x - a.x, b.y - a.y) || 1; return { x: p.x, y: p.y, nx: -(b.y - a.y) / m, ny: (b.x - a.x) / m, u: i / n }; }); }); fatte.set(l, r); } return r; }
export interface Tinta { su: string; giu: string; filo: string; bordo: string; lato: string }
export const ROSSO: Tinta = { su: '#ffd257', giu: '#e8801a', filo: '#fff4dc', bordo: '#6b1029', lato: '#0b3f45' };
/** scrive `t` centrato in x sulla linea di base y: `h` è quanto vale un'unità in larghezza, `alt` quanto sono slanciate le lettere, `curva` l'arco della riga */
export function scrivi(c: CanvasRenderingContext2D, testo: string, x: number, y: number, h: number, k: Tinta = ROSSO, curva = 0.08, alt = 1.2) {
  const t = testo.toUpperCase(), W = larga(t); let p = -W / 2; const S: Asta[] = [];
  [...t].forEach((l) => { const a = p; aste(l).forEach((s) => S.push(s.map((q) => { const X = a + q.x, m = X / (W / 2); return { ...q, x: X, y: q.y * alt + curva * m * m }; }))); p += G[l][0] + SP; });
  const passa = (w: number, e: number, dx: number, dy: number, st: string | CanvasGradient) => { c.fillStyle = c.strokeStyle = st; c.lineWidth = Math.max(0.001, e * 2); c.lineJoin = 'round'; for (const s of S) { c.beginPath(); const g = (q: Asta[0], v: number) => { const a = (w * (1 + 0.42 * Math.abs(2 * q.u - 1) ** 5)) * (Math.abs(q.nx) > 0.5 ? 1 : 0.84); c.lineTo(q.x + dx + q.nx * a * v, q.y + dy + q.ny * a * v); }; s.forEach((q) => g(q, 1)); [...s].reverse().forEach((q) => g(q, -1)); c.closePath(); c.fill(); if (e > 0) c.stroke(); } };
  c.save(); c.translate(x, y); c.scale(h, h); const g = c.createLinearGradient(0, -alt, 0, curva * 0.6); g.addColorStop(0, k.su); g.addColorStop(0.5, k.su); g.addColorStop(0.53, k.giu); g.addColorStop(1, k.giu);
  c.globalAlpha = 0.25; passa(0.145, 0.1, 0.06, 0.2, '#000'); c.globalAlpha = 1; for (let i = 7; i > 0; i--) passa(0.145, 0.085, 0, i * 0.02, k.lato); passa(0.145, 0.085, 0, 0, k.filo); passa(0.145, 0.045, 0, 0, k.bordo); passa(0.145, 0, 0, 0, g); passa(0.014, 0, 0, 0, k.bordo); c.restore();
}
