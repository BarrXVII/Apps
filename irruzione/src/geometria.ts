/** Dalla pianta alle superfici: scatole piene (per urti e proiettili) e facciate con il loro posto nella mappa delle luci. */
import type { Pianta, Materia, Finitura, Muro, Stanza, Buco } from './pianta';
export interface Scatola { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; m: Materia; /** oggetto da muovere o rompere */ di?: unknown; spenta?: boolean; muro?: boolean; basso?: boolean; fin?: Finitura; tinta?: number }
export interface Faccia { o: [number, number, number]; u: [number, number, number]; v: [number, number, number]; n: [number, number, number]; lu: number; lv: number; fin: Finitura; tinta: number; st: string; lm: [number, number, number, number] }
export interface Listello { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; c: number }
export interface Porta { id: string; tipo: 'porta' | 'vetrata'; x: number; z: number; /** 0: il muro corre lungo x; 1: lungo z */ asse: 0 | 1; largo: number; alto: number; apre: 1 | -1; cardine: 0 | 1; blindata: boolean; t: number }
export interface Vetro { x: number; z: number; asse: 0 | 1; largo: number; y0: number; y1: number }
export const PASSO0 = 0.06, LATO = 512;
const dentro = (s: Stanza, x: number, z: number) => x > s.r[0] && x < s.r[2] && z > s.r[1] && z < s.r[3];
export const stanzaIn = (p: Pianta, x: number, z: number) => p.stanze.find((s) => dentro(s, x, z));

export function costruisci(p: Pianta) {
  const scatole: Scatola[] = [], facce: Faccia[] = [], listelli: Listello[] = [], porte: Porta[] = [], vetri: Vetro[] = [], H = p.alto;
  const pezzi: Scatola[] = [];
  const box = (m: Muro, da: number, a: number, y0: number, y1: number): Scatola => { const lungoX = m.a[1] === m.b[1], t = m.t / 2, c = lungoX ? m.a[1] : m.a[0]; return lungoX ? { x0: da, x1: a, y0, y1, z0: c - t, z1: c + t, m: m.m, muro: true, fin: m.fin, tinta: m.tinta } : { x0: c - t, x1: c + t, y0, y1, z0: da, z1: a, m: m.m, muro: true, fin: m.fin, tinta: m.tinta }; };
  for (const m of p.muri) {
    const X = m.a[1] === m.b[1], da = X ? m.a[0] : m.a[1], a = X ? m.b[0] : m.b[1], h = m.alto ?? H, c = X ? m.a[1] : m.a[0];
    const tagli = new Set<number>([da, a]); for (const s of p.stanze) for (const q of X ? [s.r[0], s.r[2]] : [s.r[1], s.r[3]]) if (q > da && q < a) tagli.add(q);
    const fori = m.buchi ?? []; for (const b of fori) { tagli.add(b.da); tagli.add(b.a); }
    const l = [...tagli].sort((q, w) => q - w);
    for (let i = 0; i < l.length - 1; i++) { const q = l[i], w = l[i + 1], b = fori.find((f) => q >= f.da - 1e-6 && w <= f.a + 1e-6);
      if (!b) { pezzi.push(box(m, q, w, 0, h)); continue; }
      const base = b.base ?? (b.tipo === 'finestra' ? 0.95 : 0), su = b.alto ?? (b.tipo === 'finestra' ? 2.25 : 2.1);
      if (base > 0) pezzi.push(box(m, q, w, 0, base)); if (su < h) pezzi.push(box(m, q, w, su, h)); }
    for (const b of fori) { const base = b.base ?? (b.tipo === 'finestra' ? 0.95 : 0), su = b.alto ?? (b.tipo === 'finestra' ? 2.25 : 2.1); telaio(m, b, X, c, base, su); }
  }
  function telaio(m: Muro, b: Buco, X: boolean, c: number, base: number, su: number) {
    const g = m.t / 2 + 0.012, L = 0.06, col = b.tipo === 'porta' ? 0x5b3a24 : b.tipo === 'vano' ? 0xd8d0c0 : 0xe8e6e0, l = (da: number, a: number, y0: number, y1: number, k = g) => listelli.push(X ? { x0: da, x1: a, y0, y1, z0: c - k, z1: c + k, c: col } : { x0: c - k, x1: c + k, y0, y1, z0: da, z1: a, c: col });
    if (b.tipo !== 'vano') { l(b.da, b.da + L * 0.7, base, su); l(b.a - L * 0.7, b.a, base, su); l(b.da, b.a, su - L * 0.7, su); l(b.da - L, b.da, base, su + L); l(b.a, b.a + L, base, su + L); l(b.da, b.a, su, su + L); }
    const k = L * 0.7;
    if (b.tipo === 'porta') porte.push({ id: b.id ?? `${porte.length}`, tipo: 'porta', x: X ? b.da + k : c, z: X ? c : b.da + k, asse: X ? 0 : 1, largo: b.a - b.da - 2 * k, alto: su - k, apre: b.apre ?? 1, cardine: b.cardine ?? 0, blindata: !!b.blindata, t: m.t });
    if (b.tipo === 'vetrata') porte.push({ id: b.id ?? `${porte.length}`, tipo: 'vetrata', x: X ? b.da + k : c, z: X ? c : b.da + k, asse: X ? 0 : 1, largo: b.a - b.da - 2 * k, alto: su - k, apre: b.apre ?? 1, cardine: 0, blindata: false, t: m.t });
    if (b.tipo === 'finestra') { l(b.da - 0.08, b.a + 0.08, base - 0.04, base, g + 0.06); const mezzo = (b.da + b.a) / 2; if (b.a - b.da > 1) l(mezzo - 0.03, mezzo + 0.03, base, su, 0.03); for (const [q, w] of b.a - b.da > 1 ? [[b.da + k, mezzo - 0.03], [mezzo + 0.03, b.a - k]] : [[b.da + k, b.a - k]]) vetri.push({ x: X ? q : c, z: X ? c : q, asse: X ? 0 : 1, largo: w - q, y0: base, y1: su - k }); }
  }
  // battiscopa, interrotto dove si passa
  for (const b of pezzi) { if (b.y0 > 0 || b.y1 < 1.1) continue; const X = b.x1 - b.x0 > b.z1 - b.z0; for (const lato of [-1, 1]) { const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, px = X ? mx : lato < 0 ? b.x0 - 0.1 : b.x1 + 0.1, pz = X ? (lato < 0 ? b.z0 - 0.1 : b.z1 + 0.1) : mz, s = stanzaIn(p, px, pz); if (!s || s.fuori || s.muro === 'maiolica') continue;
    const g = 0.014; listelli.push(X ? { x0: b.x0, x1: b.x1, y0: 0, y1: 0.08, z0: lato < 0 ? b.z0 - g : b.z1, z1: lato < 0 ? b.z0 : b.z1 + g, c: 0x6b4a30 } : { z0: b.z0, z1: b.z1, y0: 0, y1: 0.08, x0: lato < 0 ? b.x0 - g : b.x1, x1: lato < 0 ? b.x0 : b.x1 + g, c: 0x6b4a30 }); } }
  scatole.push(...pezzi);
  for (const s of p.stanze) { const [x0, z0, x1, z1] = s.r; scatole.push({ x0, x1, z0, z1, y0: -0.3, y1: 0, m: s.pav === 'parquet' ? 'legno' : s.pav === 'piastrelle' ? 'ceramica' : 'cemento' }); if (s.soffitto !== false) scatole.push({ x0, x1, z0, z1, y0: H, y1: H + 0.3, m: 'cemento' }); }
  // facciate visibili
  const pieno = (x: number, y: number, z: number, io: Scatola) => scatole.some((b) => b !== io && x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1);
  const f = (o: [number, number, number], u: [number, number, number], v: [number, number, number], n: [number, number, number], fin: Finitura, tinta: number, st: string) => facce.push({ o, u, v, n, lu: Math.hypot(...u), lv: Math.hypot(...v), fin, tinta, st, lm: [0, 0, 0, 0] });
  for (const s of p.stanze) { const [x0, z0, x1, z1] = s.r; f([x0, 0, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], [0, 1, 0], s.pav, 0xffffff, s.id); if (s.soffitto !== false) f([x0, H, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], [0, -1, 0], 'soffitto', 0xe4e0d8, s.id); }
  for (const b of pezzi) {
    const { x0, y0, z0, x1, y1, z1 } = b, dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, e = 0.03;
    const lati: [[number, number, number], [number, number, number], [number, number, number], [number, number, number]][] = [[[x1, y0, z1], [0, 0, -dz], [0, dy, 0], [1, 0, 0]], [[x0, y0, z0], [0, 0, dz], [0, dy, 0], [-1, 0, 0]], [[x0, y0, z1], [dx, 0, 0], [0, dy, 0], [0, 0, 1]], [[x1, y0, z0], [-dx, 0, 0], [0, dy, 0], [0, 0, -1]], [[x0, y1, z1], [dx, 0, 0], [0, 0, -dz], [0, 1, 0]], [[x0, y0, z0], [dx, 0, 0], [0, 0, dz], [0, -1, 0]]];
    for (const [o, u, v, n] of lati) {
      const cx = o[0] + (u[0] + v[0]) / 2 + n[0] * e, cy = o[1] + (u[1] + v[1]) / 2 + n[1] * e, cz = o[2] + (u[2] + v[2]) / 2 + n[2] * e; if (cy < 0 || cy > H) continue;
      if (pieno(cx, cy, cz, b)) continue; const s = stanzaIn(p, cx, cz) ?? stanzaIn(p, cx + n[0] * 0.2, cz + n[2] * 0.2); if (!s) continue; const lungo = Math.max(dx, dz);
      const bordo = Math.min(Math.hypot(...u), Math.hypot(...v)) < 0.35 && lungo >= 0.35; f(o, u, v, n, b.fin ?? (bordo && s.muro !== 'mattoni' ? 'intonaco' : b.y1 <= 1.01 && b.y0 === 0 && s.fuori ? 'cemento' : s.muro), b.tinta ?? s.tinta, s.id);
    }
  }
  // un posto a ogni facciata nella mappa delle luci: il primo e l'ultimo punto cadono sui bordi
  const PASSO = p.passo ?? PASSO0, ord = facce.map((q) => ({ q, w: Math.max(2, Math.ceil(q.lu / PASSO) + 1), h: Math.max(2, Math.ceil(q.lv / PASSO) + 1) })).sort((a, b) => b.h - a.h); let x = 0, y = 0, riga = 0;
  for (const { q, w, h } of ord) { if (x + w > LATO) { x = 0; y += riga; riga = 0; } riga = Math.max(riga, h); q.lm = [x, y, w, h]; x += w; }
  return { scatole, facce, listelli, porte, vetri, altezzaMappa: y + riga };
}
/** I listelli come triangoli, spezzati ogni mezzo metro perché la luce sfumi. Restituisce posizioni, normali e colori. */
export function trianguliListelli(l: Listello[]) {
  const p: number[] = [], n: number[] = [], c: number[] = [], idx: number[] = [];
  for (const b of l) { const A = [b.x0, b.y0, b.z0], B = [b.x1, b.y1, b.z1];
    for (let k = 0; k < 3; k++) for (const s of [0, 1]) { const u = (k + 1) % 3, v = (k + 2) % 3, nu = Math.max(1, Math.ceil((B[u] - A[u]) / 0.5)), nv = Math.max(1, Math.ceil((B[v] - A[v]) / 0.5));
      if (k === 1 && s === 0 && b.y0 <= 0) continue;
      const base = p.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = [0, 0, 0]; q[k] = s ? B[k] : A[k]; q[u] = A[u] + ((B[u] - A[u]) * i) / nu; q[v] = A[v] + ((B[v] - A[v]) * j) / nv; p.push(...q); const m = [0, 0, 0]; m[k] = s ? 1 : -1; n.push(...m); c.push(b.c); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, d = a + nu + 1; if (s) idx.push(a, a + 1, d, a + 1, d + 1, d); else idx.push(a, d, a + 1, a + 1, d, d + 1); } } }
  return { p, n, c, idx };
}
/** Griglia di punti dove si misura la luce per chi si muove. */
export const SONDE = { passo: 0.5, y: [0.25, 1, 1.7, 2.35] };
export function grigliaSonde(p: Pianta) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const s of p.stanze) { x0 = Math.min(x0, s.r[0]); z0 = Math.min(z0, s.r[1]); x1 = Math.max(x1, s.r[2]); z1 = Math.max(z1, s.r[3]); } const nx = Math.round((x1 - x0) / SONDE.passo), nz = Math.round((z1 - z0) / SONDE.passo); return { x0: x0 + SONDE.passo / 2, z0: z0 + SONDE.passo / 2, nx, nz, ny: SONDE.y.length }; }
/** Mobili semplici fatti di listelli, dove il modello sarebbe sprecato. */
const sedili = (n: number): Listello[] => { const w = n * 0.48, l: Listello[] = [{ x0: -w / 2, y0: 0.12, z0: -0.2, x1: w / 2, y1: 0.38, z1: 0.16, c: 0x4a5054 }]; for (let i = 0; i < n; i++) { const x = -w / 2 + i * 0.48; l.push({ x0: x + 0.02, y0: 0.38, z0: -0.2, x1: x + 0.46, y1: 0.45, z1: 0.24, c: 0xb8552c }, { x0: x + 0.02, y0: 0.45, z0: -0.22, x1: x + 0.46, y1: 0.93, z1: -0.15, c: 0xb8552c }); } return l; };
export const SEMPLICI: Record<string, { l: Listello[]; }> = {
  sedili: { l: sedili(6) }, sedili2: { l: sedili(2) }, palo: { l: [{ x0: -0.018, y0: 0, z0: -0.018, x1: 0.018, y1: 3.3, z1: 0.018, c: 0xd8b23a }] },
  comodino: { l: [{ x0: -0.22, y0: 0.08, z0: -0.2, x1: 0.22, y1: 0.5, z1: 0.2, c: 0x5a3b26 }, { x0: -0.24, y0: 0.5, z0: -0.22, x1: 0.24, y1: 0.53, z1: 0.22, c: 0x6b4830 }, { x0: -0.19, y0: 0.3, z0: 0.2, x1: 0.19, y1: 0.47, z1: 0.212, c: 0x6b4830 }] },
  tavolino: { l: [{ x0: -0.4, y0: 0.7, z0: -0.4, x1: 0.4, y1: 0.74, z1: 0.4, c: 0xc9b38f }, ...[[-0.36, -0.36], [0.32, -0.36], [-0.36, 0.32], [0.32, 0.32]].map(([x, z]) => ({ x0: x, y0: 0, z0: z, x1: x + 0.04, y1: 0.7, z1: z + 0.04, c: 0xb8b8b4 }))] },
  mobiletv: { l: [{ x0: -0.8, y0: 0.06, z0: -0.2, x1: 0.8, y1: 0.46, z1: 0.2, c: 0x33302c }, { x0: -0.82, y0: 0.46, z0: -0.22, x1: 0.82, y1: 0.49, z1: 0.22, c: 0x4a3a2c }, { x0: -0.78, y0: 0.1, z0: 0.2, x1: -0.01, y1: 0.42, z1: 0.212, c: 0x3d3833 }, { x0: 0.01, y0: 0.1, z0: 0.2, x1: 0.78, y1: 0.42, z1: 0.212, c: 0x3d3833 }] },
};
