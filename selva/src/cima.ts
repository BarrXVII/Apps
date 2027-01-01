/** Cima Bianca: neve eterna, ghiaccio da staccare, stambecchi, lupi bianchi e Gelidi. */
import * as T from 'three';
import { Creatura } from './creature';
import { SPACCA, type Genere } from './dati';
import { Fig } from './forme';
import { cristallo } from './grotte';
import { MATTE, piatto } from './scena';
import { CIMA_DA, inCima, caso, pendenza, quota } from './terreno';
import type { Gioco } from './gioco';
/** Dove cresce il ghiaccio: i ripiani della montagna. */
const GHIACCI: [number, number][] = [[-22, -147], [-12, -142], [24, -146], [30, -131], [52, -103], [53, -131], [58, -112], [14, -133], [-54, -115]];
/** Ometti di pietra con una bandierina: segnano la salita. */
const OMETTI: [number, number][] = [[58, -99], [53, -118], [47, -130], [27, -138], [-3, -139]];
const GELO = piatto({ emissive: 0x3f8fb8, emissiveIntensity: 0.35 }, 'liscio');
function ometto(n: number) { const f = new Fig(300 + n, 0.16); let y = -0.1; for (let i = 0; i < 6; i++) { const r = 0.42 - i * 0.055; f.parte().roccia((i % 2 ? 1 : -1) * 0.03 * i, y + 0.13, (i % 3) * 0.025, r, 0.2, r * 0.86, (q) => (q > 0.4 ? 0x9a9d9f : 0x6d7174), 1, 11); y += 0.2; } f.parte().asta([0, y - 0.2, 0], [0.05, y + 1, 0.02], 0.026, 0.018, 6, 0x6b4a30); for (const s of [1, -1]) f.tri([0.05, y + 0.96, 0.02], s > 0 ? [0.05, y + 0.66, 0.02] : [0.62, y + 0.78, 0.12], s > 0 ? [0.62, y + 0.78, 0.12] : [0.05, y + 0.66, 0.02], 0xc4452a); return f; }
export class Cima {
  private vene: { id: number; x: number; y: number; z: number; k: number; m: T.Mesh }[] = []; private colpi = new Map<number, number>(); private t = 2; private tV = 0; private q = 0;
  constructor(private G: Gioco) {
    const sc = G.s.sc, r = caso(77), geo = [0, 1, 2].map((v) => cristallo(v).geo());
    for (const [i, [x, z]] of GHIACCI.entries()) { const k = 1.15 + r() * 0.7, m = new T.Mesh(geo[i % 3], GELO), y = quota(x, z) - 0.05; m.position.set(x, y, z); m.rotation.y = r() * 6; m.scale.setScalar(k); m.castShadow = true; sc.add(m); this.vene.push({ id: 91000 + i, x, y, z, k, m }); G.s.spiana(x, z, 1.6); }
    for (const [i, [x, z]] of OMETTI.entries()) { const m = new T.Mesh(ometto(i).geo(), MATTE); m.position.set(x, quota(x, z), z); m.rotation.y = i * 1.3; m.castShadow = m.receiveShadow = true; sc.add(m); G.grotte.ostacolo(x, z, 0.45); G.s.spiana(x, z, 1.2); }
  }
  urta(q: { x: number; z: number }, r: number) { if (q.x > 600) return false; let hit = false; for (const v of this.vene) { if (!v.m.visible) continue; const dx = q.x - v.x, dz = q.z - v.z, R = 0.3 * v.k + r, d = Math.hypot(dx, dz); if (d >= R || d < 1e-4) continue; q.x = v.x + (dx / d) * R; q.z = v.z + (dz / d) * R; hit = true; } return hit; }
  colpisci(a: string, dx: number, dz: number, port: number) {
    const G = this.G, io = G.io; if (io.x > 600) return false; for (const v of this.vene) { if (!v.m.visible) continue; const ex = v.x - io.x, ez = v.z - io.z, e = Math.hypot(ex, ez) || 1; if (e > port + 0.5 || (ex * dx + ez * dz) / e < 0.72) continue; const y = v.y + 0.55 * v.k; if (!SPACCA(a)) { G.au.suona('sasso', v, { vol: 0.6, tono: 1.8 }); G.ef.scintille(v.x, y, v.z, 8, 3); G.mani.morde(0.05); G.ui.nota('Per il ghiaccio serve la mazza o la piccozza'); return true; }
      const n = (this.colpi.get(v.id) ?? 0) + (a === 'mazza' ? 1 : 2); this.colpi.set(v.id, n); G.da('ghiaccio', 1); G.au.suona('sasso', v, { vol: 0.9, tono: 2.1 }); G.au.suona('nota', v, { vol: 0.25, tono: 2.3 }); G.ef.schegge(v.x, y, v.z, [0xdff4fb, 0xffffff, 0xa9dcf0], 30, 4, -dx * 0.4, -dz * 0.4, 0.07); G.ef.urto(v.x - dx * 0.2, y, v.z - dz * 0.2, 0xcff2ff, 0.6); G.ef.polvere(v.x, y, v.z, 5, 0.5, 0xeaf6fb, 0.2); G.mani.morde(0.08); G.trauma = Math.min(1, G.trauma + 0.22); if (n >= 4) { this.colpi.delete(v.id); G.colti.set(v.id, G.giorno); v.m.visible = false; } else v.m.scale.setScalar(v.k * (1 - n * 0.13)); return true; } return false;
  }
  /** Quanto si è nella neve, da 0 a 1. */
  get qui() { return this.q; }
  private posto(a: { x: number; z: number }, da: number, fino: number) { for (let i = 0; i < 24; i++) { const g = Math.random() * 6.283, d = da + Math.random() * (fino - da), x = a.x + Math.cos(g) * d, z = a.z + Math.sin(g) * d; if (inCima(x, z) && pendenza(x, z) < 0.75 && this.G.distanza(x, z) > da * 0.8) { const q = { x, z }; if (!this.G.urta(q, quota(x, z), 1.7, 0.5)) return q; } } return null; }
  passo(dt: number) {
    const G = this.G, io = G.io, h = io.x < 600 && io.z < -60 ? io.y : 0; this.q = Math.max(0, Math.min(1, (h - CIMA_DA - 2) / 8)); G.s.alta = this.q;
    for (const v of this.vene) { const c = G.colti.has(v.id); v.m.visible = !c && Math.hypot(v.x - io.x, v.z - io.z) < 130; if (!c && !this.colpi.has(v.id)) v.m.scale.setScalar(v.k); }
    if (this.q > 0.3 && !G.sogni.attivo) { if (!G.fatti.has('@cima')) { G.fatti.add('@cima'); G.ui.titolo('Cima Bianca', 'Fa molto freddo: copriti, o torna presto al fuoco'); } if (!G.doti.includes('ramponi') && !G.detto.has('ramponi') && io.v > 2) { G.detto.add('ramponi'); setTimeout(() => G.ui.nota('Nella neve alta cammini piano: servono i ramponi'), 5200); } if ((this.tV -= dt) < 0) { this.tV = 2.6 + Math.random() * 3; const a = Math.random() * 6.28; G.con(1, () => G.au.suona('vento', { x: io.x + Math.cos(a) * 9, y: io.y + 2, z: io.z + Math.sin(a) * 9 }, { vol: 0.5 * this.q, tono: 0.35 + Math.random() * 0.15, rag: 24 })); } }
    if (G.rete?.ospite || !G.pronto || (this.t -= dt) > 0) return; this.t = 5; const am = G.altro, chi = [io, ...(am ? [am.io] : [])].find((p) => p.x < 600 && p.z < -40 && quota(p.x, p.z) > 15); if (!chi) return;
    const vivi = (t: Genere) => G.creature.filter((c) => c.tipo === t && c.viva).length, nasce = (t: Genere, n: number, k = 1) => { const c = this.posto(chi, t === 'stambecco' ? 24 : 34, 62); if (!c) return; for (let i = 0; i < n; i++) { const p = i ? this.posto(c, 2, 7) ?? c : c; G.creature.push(new Creatura(t, G.s.sc, p.x, p.z, k)); } };
    if (vivi('stambecco') < 4) nasce('stambecco', 2); if (G.creativa) return; if (!G.pacifica && vivi('lupobianco') < 2 && Math.random() < 0.35) nasce('lupobianco', am ? 3 : 2); if (!G.tregua && vivi('gelido') < (G.notte ? 4 : 2) && Math.random() < 0.45) nasce('gelido', 1, (1 + Math.min(1, G.giorno * 0.03)) * (am ? 1.25 : 1));
  }
}
