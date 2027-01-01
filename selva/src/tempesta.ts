/** Temporali: fulmini che cercano gli alberi, incendi che si allargano, nebbia fitta all'alba. */
import * as T from 'three';
import { SOTTO } from './sotto';
import { ALBERI, quota } from './terreno';
import { Fig } from './forme';
import type { Gioco, Oggetto } from './gioco';
const DURA = 46, MAX = 6, RAGGIO = 45;
interface Rogo { id: number; x: number; y: number; z: number; t: number; /** albero che brucia */ a: number; morso: number }
/** Certe mattine l'isola si sveglia nella nebbia: dipende solo dal giorno, così è uguale per tutti. */
export const nebbione = (giorno: number, ora: number) => { const c = Math.abs(Math.sin(giorno * 127.1) * 43758.5) % 1; if (giorno < 2 || c > 0.36) return 0; return Math.max(0, Math.min(1, (ora - 3.5) / 1.6, (10.5 - ora) / 2.4)); };
export function parafulmine() { const f = new Fig(641, 0.08); for (let i = 0; i < 3; i++) { const g = i * 2.094; f.parte().canna([[Math.cos(g) * 0.55, -0.3, Math.sin(g) * 0.55], [Math.cos(g) * 0.12, 1.3, Math.sin(g) * 0.12]], [0.06, 0.045], 6, 0x6b4a30); } f.parte().asta([0, 0.2, 0], [0, 3.1, 0], 0.045, 0.03, 7, 0x7d8a90); f.parte().asta([0, 3.1, 0], [0, 4.1, 0], 0.022, 0.004, 6, 0xb87845); for (let i = 0; i < 4; i++) f.parte().canna([[-0.06, 1.1 + i * 0.5, 0.05], [0.06, 1.14 + i * 0.5, 0.05], [0.05, 1.18 + i * 0.5, -0.05]], [0.014, 0.014, 0.014], 4, 0xb87845); f.parte().bozzo(0, 3.1, 0, 0.09, 0.09, 0.09, 0xb87845, 0.05, 1); return f; }
export class Tempesta {
  /** 1 quando c'è il temporale */ forte = 0; k = 0; roghi: Rogo[] = []; lampo = 0; private prossimo = 6; private num = 1; private saette: { m: T.Mesh; t: number }[] = []; private mat = new T.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, fog: false, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false });
  constructor(private G: Gioco) {}
  /** Comincia a piovere: a volte è un temporale. */
  tira() { this.forte = Math.random() < 0.42 ? 1 : 0; this.prossimo = 9; if (this.forte) this.G.tutti(() => this.G.ui.nota('Arriva un temporale: lontano dagli alberi alti', 'male')); }
  passo(dt: number) {
    const G = this.G, h = !G.rete?.ospite; if (h && !G.s.pioggia) this.forte = 0; this.k += ((this.forte && G.piove > 0.3 ? 1 : 0) - this.k) * Math.min(1, dt * 0.35); this.lampo = Math.max(0, this.lampo - dt * 3.2); G.s.lampo = this.lampo; G.s.tempo = this.k; G.s.foschia = nebbione(G.giorno, G.ora);
    for (let i = this.saette.length - 1; i >= 0; i--) { const s = this.saette[i]; s.t += dt; (s.m.material as T.MeshBasicMaterial).opacity = Math.max(0, 1 - s.t / 0.42); if (s.t > 0.42) { G.s.sc.remove(s.m); s.m.geometry.dispose(); this.saette.splice(i, 1); } }
    if (h && this.k > 0.6 && (this.prossimo -= dt) < 0) { this.prossimo = 7 + Math.random() * 13; this.scaglia(); }
    G.con(1, () => this.brucia(dt, h));
  }
  /** Sceglie dove cade: quasi sempre lontano, ogni tanto un albero vicino, sempre il parafulmine se ce n'è uno. */
  private scaglia() {
    const G = this.G, a = G.altro?.io, io = a && Math.random() < 0.5 ? a : G.io; if (io.x > SOTTO) return; const g = Math.random() * 6.28, d = 90 + Math.random() * 110; if (Math.random() < 0.6) { this.cade(io.x + Math.cos(g) * d, io.z + Math.sin(g) * d, 0); return; }
    const l = ALBERI.filter((q) => { const e = Math.hypot(q.x - io.x, q.z - io.z); return e > 14 && e < 65 && !G.tagliati.has(q.id); }).sort((p, q) => q.y + q.k * 11 - p.y - p.k * 11).slice(0, 12), q = l[Math.floor(Math.random() * l.length)]; if (!q) return; const p = G.can.posati.find((w) => w.t === 'parafulmine' && Math.hypot(w.x - q.x, w.z - q.z) < RAGGIO); if (p) { this.cade(p.x, p.z, 4); return; } this.cade(q.x, q.z, 9 * q.k); this.accendi(q.x, q.y, q.z, q.id);
  }
  private cade(x: number, z: number, alto: number) { this.G.rete?.ev('ful', x, z, alto); this.mostra(x, z, alto); }
  /** La saetta, la luce e il tuono che arriva dopo, a seconda di quanto è lontana. */
  mostra(x: number, z: number, alto: number) {
    const G = this.G, io = G.io, y = Math.max(0, quota(x, z)) + alto, d = Math.hypot(x - io.x, z - io.z), P: number[] = []; let a = [x + (Math.random() - 0.5) * 30, y + 95, z + (Math.random() - 0.5) * 30]; const px = -(z - io.z) / (d || 1), pz = (x - io.x) / (d || 1), ramo = (p: number[], q: number[], n: number, s: number, w: number) => { let c = p; for (let i = 1; i <= n; i++) { const u = i / n, e = i === n ? q : [p[0] + (q[0] - p[0]) * u + (Math.random() - 0.5) * s, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u + (Math.random() - 0.5) * s]; const r = w * (1 - u * 0.5); P.push(c[0] - px * r, c[1], c[2] - pz * r, c[0] + px * r, c[1], c[2] + pz * r, e[0] + px * r, e[1], e[2] + pz * r, c[0] - px * r, c[1], c[2] - pz * r, e[0] + px * r, e[1], e[2] + pz * r, e[0] - px * r, e[1], e[2] - pz * r); if (w > 0.3 && i % 4 === 2) ramo(e, [e[0] + (Math.random() - 0.5) * 34, e[1] - 22, e[2] + (Math.random() - 0.5) * 34], 5, 6, w * 0.4); c = e; } }; ramo(a, [x, y, z], 13, 9, 0.32 + d * 0.003); a = [];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.Mesh(g, this.mat.clone()); m.frustumCulled = false; m.visible = io.x < SOTTO; G.s.sc.add(m); this.saette.push({ m, t: 0 }); if (io.x > SOTTO) { G.con(1, () => G.au.suona('tuono', null, { vol: 0.25, tono: 0.7 })); return; } this.lampo = Math.max(this.lampo, Math.min(1, 1.1 - d / 260) * (G.ui.ondeggio < 0.3 ? 0.35 : 1));
    setTimeout(() => G.con(1, () => { if (d < 75) { G.au.suona('fulmine', { x, y, z }, { vol: 1.5, rag: 70 }); G.terremoto(x, z, d < 30 ? 0.7 : 0.3); } else G.au.suona('tuono', null, { vol: Math.max(0.35, 1.15 - d / 260), tono: 0.85 + Math.random() * 0.25 }); }), Math.min(2200, (d / 120) * 1000)); if (d < 90) G.con(1, () => { G.ef.scintille(x, y, z, 40, 7, 0xcfe0ff); G.ef.urto(x, y, z, 0xcfe0ff, 2, Math.max(0, quota(x, z))); }); if (d < 4.5 && !G.morto_) G.ferito(30, x, z, true, true);
  }
  // ── incendi ──
  private accendi(x: number, y: number, z: number, a = -1) { if (this.roghi.length >= MAX) return; const id = this.num++; this.G.rete?.ev('fuo', id, x, y, z, a); this.nuovo(id, x, y, z, a); }
  nuovo(id: number, x: number, y: number, z: number, a: number) { if (!this.roghi.some((r) => r.id === id)) this.roghi.push({ id, x, y, z, t: DURA, a, morso: 3 }); }
  /** Toglie vita al fuoco; l'acqua lo spegne subito. */
  smorza(id: number, n: number) { const r = this.roghi.find((q) => q.id === id); if (!r) return; r.t -= n; if (r.t <= 0) this.G.con(1, () => { this.G.au.suona('splash', r, { vol: 0.7, tono: 1.5 }); this.G.ef.polvere(r.x, r.y + 0.5, r.z, 14, 1, 0xb8bcc0, 0.5); }); }
  private brucia(dt: number, h: boolean) {
    const G = this.G, io = G.io; for (let i = this.roghi.length - 1; i >= 0; i--) { const r = this.roghi[i]; r.t -= dt * (G.inverno ? 1.6 : 1); const d = Math.hypot(r.x - io.x, r.z - io.z), v = Math.min(1, r.t / 8, (DURA + 1.5 - r.t) / 1.5), su = r.a >= 0 && !G.tagliati.has(r.a); if (d < 95 && v > 0) { G.ef.fuoco(r.x, r.y + 0.1, r.z, dt, 1.7 * v); if (su) { G.ef.fuoco(r.x + 0.3, r.y + 2.4, r.z, dt, 1.5 * v); if (d < 60) G.ef.fuoco(r.x - 0.3, r.y + 4.6, r.z + 0.2, dt, 1.2 * v); } if (Math.random() < dt * 5) G.ef.polvere(r.x, r.y + (su ? 7 : 2.5), r.z, 1, 1.2, 0x3a3836, 0.9); }
      if (d < 1.5 && Math.abs(io.y - r.y) < 2.5 && !G.morto_) G.ferito(7, r.x, r.z); if (r.t <= 0) { this.roghi.splice(i, 1); continue; } if (!h) continue;
      if (su && r.t < DURA - 15) { const q = ALBERI.find((w) => w.id === r.a)!, g = Math.random() * 6.28; G.con(0, () => { G.rete?.ev('cade', q.id, g); G.stacca(q, g); G.au.suona('crepa', { x: q.x, y: q.y + 1, z: q.z }, { vol: 1, tono: 0.85 }); G.au.suona('geme', { x: q.x, y: q.y + 1, z: q.z }, { vol: 1, rag: 20 }); }); }
      if ((r.morso -= dt) > 0) continue; r.morso = 4; for (const c of G.creature) if (c.viva && Math.hypot(c.x - r.x, c.z - r.z) < 2.4 && c.S.fam !== 'gente') G.con(0, () => c.soffre(G, 14, 0, 0, 0, true)); if (!G.pacifica) for (const b of G.can.basi) for (const p of b.vicini(r.x, r.z, 3.4)) if (p.grado < 2 && Math.random() < 0.6) { G.con(0, () => G.rompi(b, p, p.grado ? 7 : 12, 0, 0)); break; }
      if (Math.random() < 0.2 * (1 - G.piove * 0.45) && !G.inverno) { const v = ALBERI.find((q) => { const e = Math.hypot(q.x - r.x, q.z - r.z); return e > 1 && e < 6.5 && !G.tagliati.has(q.id) && !this.roghi.some((w) => w.a === q.id); }); if (v) this.accendi(v.x, v.y, v.z, v.id); } }
  }
  lumi(L: { x: number; y: number; z: number; f: number; r: number }[]) { for (const r of this.roghi) L.push({ x: r.x, y: r.y + 1.6, z: r.z, f: 1.2, r: 22 }); }
  guarda(prova: (v: number, f: () => Oggetto) => void, dav: (x: number, y: number, z: number, m: number, r?: number) => number) { const G = this.G; for (const r of this.roghi) if (Math.hypot(r.x - G.io.x, r.z - G.io.z) < 4.6) prova(dav(r.x, r.y + 0.7, r.z, 4.6, 1), () => { const ac = G.sorsi > 0 || G.n('acqua') > 0, colpo = (n: number) => { G.rete?.ev('fx', r.id, n); this.smorza(r.id, n); }; return { nome: 'Incendio', nota: ac ? 'un sorso d’acqua basta' : 'senz’acqua ci vogliono più colpi', a: ac ? { t: 'Spegni con l’acqua', fn: () => { if (G.sorsi > 0) G.sorsi--; else G.borsa.acqua = G.n('acqua') - 1; G.ef.schegge(r.x, r.y + 0.8, r.z, [0xbfe3ea, 0x8cc4d0], 26, 2.4, 0, 0, 0.04); colpo(99); } } : { t: 'Batti le fiamme', fn: () => { G.prendi(r.x, r.y + 0.4, r.z); G.au.suona('vento', null, { vol: 0.5 }); colpo(11); } } }; }); }
}
