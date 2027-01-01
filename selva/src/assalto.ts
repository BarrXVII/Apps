/** Gli attrezzi di chi assale: l'ariete, la scala, i sassi lanciati da lontano. */
import * as T from 'three';
import { COL, Fig } from './forme';
import { MATTE } from './scena';
import { quota } from './terreno';
import type { Gioco } from './gioco';
/** Tronco appuntito, legato e chiodato d'ossa; guarda in avanti (+z). */
export function ariete() { const f = new Fig(651, 0.1); f.asta([0, 0, -1.15], [0, 0, 1.05], 0.17, 0.2, 9, COL.corteccia, COL.taglio, 0.1); f.parte().asta([0, 0, 1.0], [0, 0, 1.5], 0.21, 0.04, 9, 0xe0d6bd); for (const z of [-0.6, 0.1, 0.8]) f.parte().asta([0, 0, z], [0, 0, z + 0.14], 0.215, 0.215, 9, COL.corda); for (let i = 0; i < 6; i++) { const g = i * 1.047; f.tri([Math.cos(g) * 0.19, Math.sin(g) * 0.19, 0.92], [Math.cos(g + 0.3) * 0.19, Math.sin(g + 0.3) * 0.19, 0.92], [Math.cos(g + 0.15) * 0.36, Math.sin(g + 0.15) * 0.36, 1.2], 0xd8cfb8); f.tri([Math.cos(g + 0.3) * 0.19, Math.sin(g + 0.3) * 0.19, 0.92], [Math.cos(g) * 0.19, Math.sin(g) * 0.19, 0.92], [Math.cos(g + 0.15) * 0.36, Math.sin(g + 0.15) * 0.36, 1.2], 0xc9bfa4); } return f; }
/** Scala di rami alta h, con i piedi a terra. */
export function scala(h = 2.3) { const f = new Fig(653, 0.1); for (const s of [-1, 1]) f.parte().canna([[s * 0.26, 0, 0], [s * 0.23, h / 2, 0.02], [s * 0.21, h, 0]], [0.04, 0.036, 0.03], 6, s > 0 ? 0x7b5636 : 0x6b4a30); for (let y = 0.3; y < h - 0.05; y += 0.36) { f.parte().asta([-0.33, y, 0.03], [0.33, y + 0.02, 0.03], 0.026, 0.026, 5, COL.ramo, COL.taglio); } return f; }
export class Assalto {
  private sassi: { m: T.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; n: number; c: number }[] = []; private scale: { m: T.Mesh; t: number }[] = []; private g = (() => { const f = new Fig(655, 0.25); f.bozzo(0, 0, 0, 0.13, 0.11, 0.12, 0x85888a, 0.25, 1); return f.geo(); })();
  constructor(private G: Gioco) {}
  /** Un sasso vola verso chi si trova in quel punto; arriva dopo circa un secondo e si vede partire. */
  tira(x: number, y: number, z: number, a: { x: number; y: number; z: number; vx?: number; vz?: number }, n: number, c: number) { const d = Math.hypot(a.x - x, a.z - z), t = Math.max(0.45, d / 15), vx = (a.x + (a.vx ?? 0) * t * 0.35 - x) / t, vz = (a.z + (a.vz ?? 0) * t * 0.35 - z) / t, vy = (a.y + 1.2 - y) / t + 0.5 * 9 * t; this.G.rete?.ev('ss', x, y, z, vx, vy, vz, n, c); this.sasso(x, y, z, vx, vy, vz, n, c); this.G.au.suona('vento', { x, y, z }, { vol: 0.7, tono: 1.3, rag: 14 }); }
  sasso(x: number, y: number, z: number, vx: number, vy: number, vz: number, n: number, c: number) { const m = new T.Mesh(this.g, MATTE); m.castShadow = true; this.G.s.sc.add(m); this.sassi.push({ m, x, y, z, vx, vy, vz, t: 0, n, c }); }
  /** La scala resta appoggiata il tempo di salire, poi cade. */
  appoggia(x: number, y: number, z: number, a: number, h: number, t: number) { const m = new T.Mesh(scala(h + 0.3).geo(), MATTE); m.position.set(x, y, z); m.rotation.set(0.13, a, 0, 'YXZ'); m.castShadow = true; this.G.s.sc.add(m); this.scale.push({ m, t }); this.G.con(1, () => this.G.au.suona('legno', { x, y: y + h, z }, { vol: 1, tono: 0.8, rag: 14 })); }
  passo(dt: number) {
    const G = this.G, io = G.io; for (let i = this.sassi.length - 1; i >= 0; i--) { const s = this.sassi[i]; s.t += dt; s.vy -= 9 * dt; const v = Math.hypot(s.vx, s.vy, s.vz), o = { x: s.x, y: s.y, z: s.z }, d = { x: s.vx / v, y: s.vy / v, z: s.vz / v }, w = s.t > 0.15 ? G.can.raggio(o, d, v * dt + 0.1, false) : null; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; let fine = !!w || s.y < Math.max(quota(s.x, s.z), -0.3) || s.t > 5; if (!fine && !G.morto_ && Math.hypot(s.x - io.x, s.z - io.z) < 0.5 && s.y > io.y && s.y < io.y + io.h + 0.2) { G.con(1, () => G.colpito(G.creature.find((c) => c.id === s.c && c.viva) ?? null, s.n, s.x - s.vx, s.z - s.vz, false)); fine = true; } if (fine) { G.con(1, () => { G.au.suona('sasso', s, { vol: 0.8, rag: 12 }); G.ef.schegge(s.x, s.y + 0.05, s.z, [0x85888a, 0x6c7174], 9, 2.4, 0, 0, 0.05); }); G.s.sc.remove(s.m); this.sassi.splice(i, 1); continue; } s.m.position.set(s.x, s.y, s.z); s.m.rotation.set(s.t * 9, s.t * 6, 0); }
    for (let i = this.scale.length - 1; i >= 0; i--) { const s = this.scale[i]; s.t -= dt; if (s.t < 0) { s.m.rotation.x = 0.13 - Math.min(1.5, s.t * s.t * 3.5); if (s.t < -1.6) { G.s.sc.remove(s.m); s.m.geometry.dispose(); this.scale.splice(i, 1); } } }
  }
}
