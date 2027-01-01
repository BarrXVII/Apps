/** Quello che hai cacciato e pescato, appeso al muro. */
import * as T from 'three';
import type { Genere } from './dati';
import { Fig } from './forme';
import { pesceFig } from './armi';
import type { Posato } from './cantiere';
import type { Gioco, Oggetto } from './gioco';
/** Cose che si appendono a un muro. */
export const daMuro = (t: string) => t === 'quadro' || t === 'testa' || t === 'pescemuro';
export const TESTE: Genere[] = ['cervo', 'cinghiale', 'volpe', 'lupo', 'orso', 'lepre', 'stambecco', 'lupobianco'];
/** I numeri di ogni testa: pelo, pelo chiaro, grandezza, muso, orecchie. */
const M: Partial<Record<Genere, [number, number, number, number, number]>> = { cervo: [0x8a5f3a, 0xcdb391, 1, 1, 0.14], cinghiale: [0x4a3d33, 0x6b5a4a, 1.05, 1.15, 0.1], volpe: [0xb8582a, 0xf0e6d6, 0.72, 0.8, 0.15], lupo: [0x6d7073, 0xb9b6ae, 0.95, 0.95, 0.13], orso: [0x4a3424, 0x8a6a4a, 1.35, 0.85, 0.09], lepre: [0x9a805e, 0xd9c9ab, 0.55, 0.6, 0.34], stambecco: [0xcfc8bb, 0xefe9dc, 0.9, 1, 0.12], lupobianco: [0xe2e6e8, 0xffffff, 1, 0.95, 0.13] };
function testa(t: Genere) { const f = new Fig(660 + TESTE.indexOf(t), 0.08), [c, d, k, mu, o] = M[t]!; f.canna([[0, 0.22, 0.02], [0, 0.26, 0.14 * k], [0, 0.36, 0.24 * k]], [0.17 * k, 0.14 * k, 0.115 * k], 10, c, 0.05); f.massa(0, 0.4, 0.28 * k, 0.11 * k, 0.1 * k, 0.12 * k, c, 0.05, 2, 0.3); f.canna([[0, 0.39, 0.34 * k], [0, 0.35, (0.34 + 0.13 * mu) * k], [0, 0.325, (0.34 + 0.22 * mu) * k]], [0.085 * k, 0.062 * k, 0.042 * k], 9, c, 0.03); f.massa(0, 0.318, (0.34 + 0.12 * mu) * k, 0.045 * k, 0.03 * k, 0.1 * k * mu, d, 0.05, 1); f.bozzo(0, 0.335, (0.345 + 0.235 * mu) * k, 0.03 * k, 0.024 * k, 0.02 * k, 0x1c1714, 0, 1);
  for (const s of [-1, 1]) { f.bozzo(s * 0.082 * k, 0.43, 0.345 * k, 0.018 * k, 0.018 * k, 0.014 * k, 0x17120e, 0, 1); f.canna([[s * 0.075 * k, 0.47, 0.25 * k], [s * (0.075 + o * 0.45) * k, 0.47 + o * 0.6 * k, 0.23 * k], [s * (0.075 + o * 0.6) * k, 0.47 + o * k, 0.22 * k]], [0.03 * k, 0.038 * k, 0.006], 6, c); }
  if (t === 'cervo') for (const s of [-1, 1]) { f.canna([[s * 0.05, 0.49, 0.25], [s * 0.16, 0.68, 0.2], [s * 0.27, 0.88, 0.22], [s * 0.26, 1.08, 0.28]], [0.026, 0.022, 0.017, 0.004], 7, 0xb59d74, 0.05); for (const [a, b, l] of [[0.12, 0.61, 0.15], [0.22, 0.79, 0.17], [0.27, 0.93, 0.13]]) f.canna([[s * a, b, 0.21], [s * (a + 0.01), b + l * 0.6, 0.21 + l * 0.7], [s * a, b + l, 0.21 + l]], [0.017, 0.012, 0.003], 6, 0xc9b28a); }
  if (t === 'stambecco') for (const s of [-1, 1]) { const P: [number, number, number][] = [], R: number[] = []; for (let i = 0; i < 9; i++) { const a = i * 0.3; P.push([s * (0.045 + i * 0.02), 0.48 + Math.sin(a) * 0.36, 0.26 - (1 - Math.cos(a)) * 0.17]); R.push((0.04 - i * 0.004) * (i % 2 ? 0.86 : 1.1)); } f.canna(P, R, 8, 0x6b5844, 0.04); }
  if (t === 'cinghiale') for (const s of [-1, 1]) f.canna([[s * 0.05, 0.32, 0.47], [s * 0.088, 0.345, 0.5], [s * 0.085, 0.41, 0.5]], [0.014, 0.012, 0.002], 6, 0xf2ead2); if (t === 'orso' || t.startsWith('lupo')) for (const s of [-1, 1]) f.asta([s * 0.03 * k, 0.315, (0.33 + 0.2 * mu) * k], [s * 0.03 * k, 0.275, (0.33 + 0.2 * mu) * k], 0.009, 0.001, 5, 0xf2ead2); return f; }
const geo = new Map<string, T.BufferGeometry>(), pr = (k: string, f: () => T.BufferGeometry) => { if (!geo.has(k)) geo.set(k, f()); return geo.get(k)!; };
export const etti = (e: number) => `${(e / 10).toFixed(1).replace('.', ',')} kg`;
/** Disegna quello che la targa regge. */
export function appendi(a: Posato, mat: T.Material) { let q = a.m!.getObjectByName('trofeo') as T.Mesh | undefined; if (!q) { q = new T.Mesh(undefined, mat); q.name = 'trofeo'; q.castShadow = true; a.m!.add(q); } q.visible = a.tronchi > 0; if (!a.tronchi) return; if (a.t === 'testa') { const t = TESTE[a.tronchi - 1]; if (t) q.geometry = pr(t, () => testa(t).geo()); q.position.set(0, 0, 0.02); } else { q.geometry = pr('pesce', () => pesceFig().geo()); q.geometry.computeBoundingBox(); const b = q.geometry.boundingBox!, L = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z), k = (0.4 + Math.min(0.5, a.tronchi / 150)) / L; q.scale.setScalar(k); q.rotation.y = b.max.z - b.min.z > b.max.x - b.min.x ? Math.PI / 2 : 0; q.position.set(0, 0.25, 0.1); } }
/** Il peso di un pesce in etti: n è la taglia, da 1 a 3. */
export const pesa = (n: number, r = Math.random()) => Math.round(n >= 3 ? 32 + r * 48 : n === 2 ? 13 + r * 17 : 4 + r * 8);
export class Trofei {
  constructor(private G: Gioco) {}
  get cacciate() { return TESTE.filter((t) => (this.G.visti.get(t)?.u ?? 0) > 0); }
  /** Appena appeso prende il trofeo più recente; poi si cambia a mano. */
  nuovo(a: Posato) { if (a.t === 'pescemuro') a.tronchi = this.G.conti.pesoP ?? 0; else if (a.t === 'testa') a.tronchi = this.dopo(0); this.G.can.mostra(a); }
  private dopo(n: number) { const l = this.cacciate.map((t) => TESTE.indexOf(t) + 1); return l.find((i) => i > n) ?? l[0] ?? 0; }
  usa(a: Posato, nome: string): Oggetto { const G = this.G, cambia = (n: number) => { a.tronchi = n; G.can.mostra(a); G.au.suona('posa', a, { vol: 0.7 }); }; if (a.t === 'pescemuro') { const r = G.conti.pesoP ?? 0; return { nome: a.tronchi ? `Pesce da ${etti(a.tronchi)}` : nome, nota: !r ? 'pesca qualcosa con la canna' : r > a.tronchi ? `il tuo record è ${etti(r)}` : 'il più grosso che hai preso', a: r > a.tronchi ? { t: 'Appendi il record', fn: () => cambia(r) } : undefined }; } const l = this.cacciate, t = TESTE[a.tronchi - 1]; return { nome: t ? `Trofeo: ${t === 'lupobianco' ? 'lupo bianco' : t}` : nome, nota: t || l.length ? undefined : 'caccia un animale grande', a: l.length > 1 || (l.length && !t) ? { t: 'Cambia', fn: () => cambia(this.dopo(a.tronchi)) } : undefined }; }
  pescato(n: number) { const G = this.G, p = pesa(n); if (p > (G.conti.pesoP ?? 0)) { G.conti.pesoP = p; return `${etti(p)}, è il tuo record`; } return etti(p); }
}
