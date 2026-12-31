/** Il circuito: una linea chiusa di punti ogni 2 metri. Tutto il resto (palazzi, rivali, urti) ragiona in s = metri dalla partenza e d = metri a sinistra della mezzeria. */
import { TERRENO, type Rilievo } from './terreno';
export const PASSO = 2, MEZZA = 7.5, SOSTA = 9.9, MARCIAPIEDE = 14, PIENA = 7.3;
/** Fin dove si può andare di lato: i muretti. Cambia con la pista. */ export let LIMITE = PIENA;
/** Gli incroci: dove, e raggio della curva. La gara parte sul viale, verso +z. */
const INCROCI: [number, number, number][] = [[0, -310, 52], [0, 300, 40], [140, 395, 70], [330, 370, 40], [352, 195, 36], [190, 130, 34], [205, -25, 38], [405, -50, 36], [440, -305, 58]];
export interface Punto { x: number; z: number; tx: number; tz: number; k: number }
export interface Dove { i: number; s: number; d: number }
export const citta = () => {
  const n = INCROCI.length, fini: [number, number][] = [];
  for (let i = 0; i < n; i++) { const [a, b, c] = [-1, 0, 1].map((k) => INCROCI[(i + k + n) % n]), u = [b[0] - a[0], b[1] - a[1]], w = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(u[0], u[1]), lw = Math.hypot(w[0], w[1]), g = Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]), r = b[2], t = r * Math.tan(Math.abs(g) / 2), l = Math.sign(g), px = b[0] - u[0] / lu * t, pz = b[1] - u[1] / lu * t, cx = px - u[1] / lu * r * l, cz = pz + u[0] / lu * r * l, g0 = Math.atan2(pz - cz, px - cx); void lw; for (let q = 0; q <= 24; q++) { const h = g0 + g * q / 24; fini.push([cx + Math.cos(h) * r, cz + Math.sin(h) * r]); } }
  // la partenza (s = 0) sta sul viale, 170 metri dopo l'incrocio
  { const v = INCROCI[0], q = 24; fini.push(...fini.splice(0, q + 1)); fini.unshift([v[0], v[1] + 170]); }
  return fini;
};
/** Da una linea chiusa qualunque a punti ogni 2 metri, con direzione e curva. */
const anello = (fini: [number, number][]) => {
  let tot = 0; const lung = [0]; for (let i = 0; i < fini.length; i++) { const a = fini[i], b = fini[(i + 1) % fini.length]; tot += Math.hypot(b[0] - a[0], b[1] - a[1]); lung.push(tot); }
  const N = Math.round(tot / PASSO), p: Punto[] = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * tot; while (lung[j + 1] < s) j++; const t = (s - lung[j]) / (lung[j + 1] - lung[j]), a = fini[j], b = fini[(j + 1) % fini.length]; p.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, tx: 0, tz: 1, k: 0 }); }
  for (let i = 0; i < N; i++) { const a = p[(i + N - 1) % N], b = p[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p[i].tx = (b.x - a.x) / l; p[i].tz = (b.z - a.z) / l; }
  const k = p.map((q, i) => { const a = p[(i + N - 2) % N], b = p[(i + 2) % N]; void q; return (a.tz * b.tx - a.tx * b.tz) / (4 * PASSO); });
  for (let i = 0; i < N; i++) { let m = 0; for (let q = -4; q <= 4; q++) m += k[(i + q + N) % N]; p[i].k = m / 9; } // k > 0: curva a sinistra (verso +x andando a +z)
  return { p, N, lunga: tot, passo: tot / N };
};
export const PISTA = anello(citta());
export const giro = (s: number) => ((s % PISTA.lunga) + PISTA.lunga) % PISTA.lunga;
/** Differenza con segno fra due posizioni sull'anello. */
export const fra = (a: number, b: number) => { const l = PISTA.lunga; let q = (a - b) % l; if (q > l / 2) q -= l; if (q < -l / 2) q += l; return q; };
export const punto = (s: number): Punto => { const f = giro(s) / PISTA.passo, i = Math.floor(f) % PISTA.N, t = f - Math.floor(f), a = PISTA.p[i], b = PISTA.p[(i + 1) % PISTA.N], tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t, l = Math.hypot(tx, tz); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tx: tx / l, tz: tz / l, k: a.k + (b.k - a.k) * t }; };
/** Il lato sinistro di chi guida: con l'avanti (tx, tz) e l'alto +y è (tz, -tx). */
export const posto = (s: number, d: number) => { const q = punto(s); return { x: q.x + q.tz * d, z: q.z - q.tx * d, g: Math.atan2(q.tx, q.tz) }; };
export function dove(x: number, z: number, da?: number): Dove {
  const { p, N, passo } = PISTA; let b = -1, m = 1e18; if (da === undefined) for (let i = 0; i < N; i++) { const q = (p[i].x - x) ** 2 + (p[i].z - z) ** 2; if (q < m) { m = q; b = i; } } else for (let k = -12; k <= 12; k++) { const i = (da + k + N) % N, q = (p[i].x - x) ** 2 + (p[i].z - z) ** 2; if (q < m) { m = q; b = i; } }
  const q = p[b], dx = x - q.x, dz = z - q.z; return { i: b, s: giro(b * passo + dx * q.tx + dz * q.tz), d: dx * q.tz - dz * q.tx };
}
/** Le zone della città al neon: galleria a nord, lungomare a sud (il mare sta a destra, verso -z). In paese non ci sono: due estremi uguali vogliono dire "niente". */
type Zona = readonly [number, number]; const zona = (a: [number, number], b: [number, number]): Zona => [dove(...a).s, dove(...b).s], zone = () => [zona([30, 325], [290, 375]), zona([385, -307], [60, -310])] as const;
export let [GALLERIA, PORTO] = zone();
export const dentro = (s: number, z: Zona, m = 0) => { if (z[0] === z[1]) return false; const q = giro(s); return z[0] < z[1] ? q > z[0] + m && q < z[1] - m : q > z[0] + m || q < z[1] - m; };
/** Quanto si è dentro la galleria, in metri dall'imbocco più vicino; negativo se si è fuori. */
export const sotto = (s: number) => (GALLERIA[0] === GALLERIA[1] ? -99 : Math.min(fra(s, GALLERIA[0]), fra(GALLERIA[1], s)));
/** Dove si corre. nome: la scritta sul portale. chiave: per i record. */
export const LUOGO = { id: 'citta', nome: 'NOTTURNA', chiave: 'citta', vie: [] as string[] };
/** Cambia pista: senza niente si torna alla città al neon. */
export function cambia(t?: { punti: [number, number][]; larga: number; vie: string[]; id: string; nome: string; chiave: string; rilievo?: Rilievo }) {
  Object.assign(PISTA, anello(t ? t.punti : citta())); LIMITE = t ? t.larga : PIENA; if (t?.rilievo) TERRENO.scava(t.rilievo, PISTA, t.larga); else TERRENO.spiana(); const niente: Zona = [0, 0]; [GALLERIA, PORTO] = t ? [niente, niente] : zone(); Object.assign(LUOGO, t ? { id: t.id, nome: t.nome, chiave: t.chiave, vie: t.vie } : { id: 'citta', nome: 'NOTTURNA', chiave: 'citta', vie: [] });
}
/** Le strade di paese sono più strette: riporta una distanza dal centro a quella della strada larga, per disegni e pozzanghere. */
export const largo = (d: number) => d * PIENA / LIMITE;
/** Il nome della via in cui ci si trova. */
export const via = (s: number) => LUOGO.vie[Math.floor(giro(s) / PISTA.lunga * LUOGO.vie.length)] ?? '';
