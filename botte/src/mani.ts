import * as T from 'three';
import { Carne, type Anello } from './rig';
import { modello, type Mat } from './casa';
import type { IdSostanza } from './dati';
import type { Texture } from './tex';

/** Come sta una mano: posto e giro davanti agli occhi, dita (prima, seconda, terza falange), pollice. */
interface Stato { p: [number, number, number]; r: [number, number, number]; d: [number, number, number]; i?: number; po: number; s?: number }
const PUGNO_D: [number, number, number] = [1.42, 1.75, 1.05];
const GUARDIA: Stato = { p: [0.235, -0.185, -0.43], r: [0.85, 0.5, -0.62], d: PUGNO_D, po: 1 };
const PARATA: Stato = { p: [0.1, -0.09, -0.4], r: [1.25, 0.3, -1.35], d: PUGNO_D, po: 1 };
const REGGI: Stato = { p: [0.27, -0.25, -0.52], r: [0.1, 0.25, 2.75], d: [0.35, 0.5, 0.4], po: 0.2 };
const GIU: Stato = { p: [0.36, -0.62, -0.4], r: [0.7, 0.2, -0.8], d: [0.6, 0.7, 0.4], po: 0.3 };

class Mano {
  g = new T.Group(); ossa: T.Bone[] = []; presa = new T.Group();
  p = new T.Vector3(...GIU.p); v = new T.Vector3(); r = new T.Vector3(...GIU.r); vr = new T.Vector3(); d = [0.6, 0.7, 0.4, 0]; po = 0.3; s = 1; meta: Stato = GIU; k = 190;
  constructor(tex: Texture, private sx: boolean) {
    const O: [number, [number, number, number]][] = [[-1, [0, 0, 0]], [0, [0, 0, 0]]];
    const LX = [-0.034, -0.011, 0.0115, 0.033], LU = [[0.047, 0.031, 0.025], [0.052, 0.034, 0.026], [0.048, 0.031, 0.025], [0.039, 0.025, 0.021]];
    for (let f = 0; f < 4; f++) { O.push([1, [LX[f], 0.004, -0.098 + (f === 3 ? 0.008 : 0)]]); O.push([O.length - 1, [0, 0, -LU[f][0]]]); O.push([O.length - 1, [0, 0, -LU[f][1]]]); }
    O.push([1, [-0.036, -0.008, -0.03]]); O.push([O.length - 1, [0, 0, -0.045]]); O.push([O.length - 1, [0, 0, -0.036]]);
    O.push([1, [0, -0.036, -0.074]]); // ripieno del pugno chiuso
    this.ossa = O.map(([, p]) => { const b = new T.Bone(); b.position.set(...p); return b; });
    O.forEach(([pa], i) => (pa >= 0 ? this.ossa[pa] : this.g).add(this.ossa[i]));
    this.g.updateMatrixWorld(true);
    const Z = new T.Matrix4().makeRotationX(-Math.PI / 2);
    const k = new Carne(), chiaro = 0xe09a62, medio = 0xc67a4a, scuro = 0x9a4c30, nocca = 0xb35a3a;
    // attenzione: dopo la rotazione y locale = avanti, z locale = su
    const A = (x: number, av: number, su: number, rx: number, rz: number, col: number, o: number, o2 = o, f = 0): Anello => ({ c: [x, av, su], rx, rz, col, w: [[o, 1 - f], [o2, f]] });
    k.anelli([A(0.03, -0.62, -0.02, 0.07, 0.066, medio, 0), A(0.014, -0.36, -0.01, 0.066, 0.058, chiaro, 0), A(0.004, -0.2, 0, 0.056, 0.047, medio, 0), A(0, -0.06, 0, 0.035, 0.029, chiaro, 0), A(0, 0.005, 0, 0.034, 0.025, medio, 0, 1, 0.5), A(0, 0.045, 0.001, 0.047, 0.026, chiaro, 1), A(0, 0.092, 0.004, 0.05, 0.021, nocca, 1), A(0, 0.104, 0.003, 0.044, 0.014, scuro, 1)], 7, { m: Z, varia: 0.13 });
    const wp = new T.Vector3();
    const falange = (o: number, l: number, r: number, c1: number, c2: number, ultima: boolean, giro?: T.Matrix4) => {
      this.ossa[o].getWorldPosition(wp); const m = new T.Matrix4().makeTranslation(wp.x, wp.y, wp.z).multiply(Z); if (giro) m.multiply(giro);
      k.anelli([{ c: [0, -r * 0.35, 0], rx: r * 0.82, rz: r * 0.85, col: c2, w: [[o, 1]], gira: 0.5 }, { c: [0, r * 0.25, 0], rx: r * 1.16, rz: r * 1.2, col: c1, w: [[o, 1]] }, { c: [0, l - r * 0.2, 0], rx: r * 1.04, rz: r * 1.05, col: c1, w: [[o, 1]] }, { c: [0, l + r * (ultima ? 0.35 : 0.2), 0], rx: r * 0.7, rz: r * 0.62, col: c2, w: [[o, 1]] }], 6, { m, varia: 0.12 });
    };
    for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) falange(2 + f * 3 + j, LU[f][j], [0.0138, 0.0124, 0.0112][j] * (f === 3 ? 0.88 : 1), j === 0 ? chiaro : medio, j === 2 ? nocca : scuro, j === 2);
    falange(14, 0.045, 0.0175, medio, scuro, false); falange(15, 0.036, 0.0145, chiaro, scuro, false); falange(16, 0.03, 0.0132, chiaro, nocca, true);
    { this.ossa[17].getWorldPosition(wp); const m = new T.Matrix4().makeTranslation(wp.x, wp.y, wp.z).multiply(new T.Matrix4().makeRotationZ(Math.PI / 2)); k.anelli([{ c: [0, -0.041, 0], rx: 0.031, rz: 0.034, col: scuro, w: [[17, 1]] }, { c: [0, 0.04, 0], rx: 0.036, rz: 0.038, col: nocca, w: [[17, 1]] }, { c: [0, 0.051, 0], rx: 0.024, rz: 0.026, col: medio, w: [[17, 1]] }], 6, { m }); }
    const sk = new T.Skeleton(this.ossa);
    const m = new T.SkinnedMesh(k.geo(), new T.MeshLambertMaterial({ map: tex.pelle, vertexColors: true, flatShading: true }));
    const n = new T.SkinnedMesh(k.geo(0.0026), new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide }));
    for (const x of [m, n]) { x.frustumCulled = false; this.g.add(x); x.bind(sk); }
    this.ossa[1].add(this.presa);
    if (sx) this.g.scale.x = -1;
  }
  matrice(st: Stato) { const x = this.sx ? -1 : 1; return new T.Matrix4().compose(new T.Vector3(st.p[0] * x, st.p[1], st.p[2]), new T.Quaternion().setFromEuler(new T.Euler(st.r[0], st.r[1] * x, st.r[2] * x)), new T.Vector3(x, 1, 1)); }
  passo(dt: number, ox: number, oy: number, grande: number) {
    const m = this.meta, k = this.k, c = 2 * Math.sqrt(k) * 0.82;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v.x += (k * (m.p[0] - this.p.x) - c * this.v.x) * h; this.v.y += (k * (m.p[1] - this.p.y) - c * this.v.y) * h; this.v.z += (k * (m.p[2] - this.p.z) - c * this.v.z) * h; this.p.addScaledVector(this.v, h);
      this.vr.x += (k * (m.r[0] - this.r.x) - c * this.vr.x) * h; this.vr.y += (k * (m.r[1] - this.r.y) - c * this.vr.y) * h; this.vr.z += (k * (m.r[2] - this.r.z) - c * this.vr.z) * h; this.r.addScaledVector(this.vr, h);
    }
    const f = 1 - Math.exp(-dt * 22); for (let i = 0; i < 3; i++) this.d[i] += (m.d[i] - this.d[i]) * f; this.d[3] += ((m.i ?? 0) - this.d[3]) * f; this.po += (m.po - this.po) * f; this.s += ((m.s ?? 1) * grande - this.s) * (1 - Math.exp(-dt * 9));
    const x = this.sx ? -1 : 1;
    this.g.position.set((this.p.x + ox) * x, this.p.y + oy - (this.s - 1) * 0.05, this.p.z); this.g.rotation.set(this.r.x, this.r.y * x, this.r.z * x); this.g.scale.set(this.s * x, this.s, this.s);
    for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) { const dr = q < 2 ? 1 - this.d[3] * (j ? 0.8 : 0.45) : 1; this.ossa[2 + q * 3 + j].rotation.set(-this.d[j] * dr * (1 + q * 0.03), j ? 0 : (1.5 - q) * 0.05 * (1.2 - Math.min(1.2, this.d[0])), 0); }
    this.ossa[17].scale.setScalar(Math.max(0.01, T.MathUtils.clamp((this.d[0] - 0.95) * 2.4, 0, 1)));
    // pollice: aperto di lato oppure chiuso sopra le dita
    const o = this.po; this.ossa[14].rotation.set(-0.25 - o * 0.72, 0.75 - o * 0.72, 0); this.ossa[15].rotation.set(-0.1 + o * 0.1, 0.05 - o * 0.95, 0); this.ossa[16].rotation.set(-0.1 + o * 0.1, -0.1 - o * 0.6, 0);
  }
}

interface Fase { t: number; st: Stato; sx?: Stato; k?: number }
/** Ogni vizio ha il suo gesto. `t` è il momento in cui la mano parte verso quella posa. */
const DRITTA: Stato = { p: [0.13, -0.17, -0.42], r: [0.45, 0.35, -1.45], d: [0.95, 1.05, 0.7], po: 0.75 };
const BOCCA: Stato = { p: [0.055, -0.03, -0.3], r: [1.72, 0.12, -1.5], d: [0.95, 1.05, 0.7], po: 0.75 };
const DUE: Stato = { p: [0.16, -0.25, -0.42], r: [0.95, 0.2, -2.3], d: [0.9, 1.3, 0.9], i: 1, po: 0.75 };
const DUEBOCCA: Stato = { p: [0.075, -0.165, -0.235], r: [1.3, 0.2, -2.7], d: [0.9, 1.3, 0.9], i: 1, po: 0.75 };
const PIZZICO: Stato = { p: [0.16, -0.24, -0.42], r: [0.9, 0.2, -2.3], d: [0.75, 0.7, 0.35], po: 0.8 };
const PIZZBOCCA: Stato = { p: [0.07, -0.18, -0.26], r: [1.2, 0.2, -2.6], d: [0.75, 0.7, 0.35], po: 0.8 };
const VASSOIO: Stato = { p: [0.13, -0.2, -0.42], r: [0.25, -0.35, 2.9], d: [0.2, 0.25, 0.15], po: 0.1 };
const GESTI: Record<IdSostanza, { dur: number; effetto: number; fasi: Fase[] }> = {
  whisky: { dur: 1.35, effetto: 0.78, fasi: [{ t: 0, st: DRITTA, k: 130 }, { t: 0.3, st: BOCCA, k: 120 }, { t: 1.02, st: DRITTA, k: 160 }, { t: 1.2, st: GIU }] },
  moka: { dur: 1.2, effetto: 0.7, fasi: [{ t: 0, st: DRITTA, k: 130 }, { t: 0.28, st: BOCCA, k: 120 }, { t: 0.9, st: DRITTA, k: 160 }, { t: 1.06, st: GIU }] },
  sigaretta: { dur: 1.4, effetto: 0.85, fasi: [{ t: 0, st: DUE, k: 130 }, { t: 0.3, st: DUEBOCCA, k: 120 }, { t: 0.95, st: DUE, k: 140 }, { t: 1.24, st: GIU }] },
  canna: { dur: 1.5, effetto: 0.95, fasi: [{ t: 0, st: PIZZICO, k: 130 }, { t: 0.3, st: PIZZBOCCA, k: 110 }, { t: 1.05, st: PIZZICO, k: 140 }, { t: 1.32, st: GIU }] },
  funghi: { dur: 1.1, effetto: 0.62, fasi: [{ t: 0, st: PIZZICO, k: 130 }, { t: 0.32, st: PIZZBOCCA, k: 150 }, { t: 0.7, st: GIU, k: 150 }] },
  polvere: { dur: 1.45, effetto: 0.92, fasi: [{ t: 0, st: PIZZICO, sx: VASSOIO, k: 130 }, { t: 0.32, st: { ...PIZZBOCCA, p: [0.07, -0.13, -0.27] }, sx: { ...VASSOIO, p: [0.1, -0.165, -0.38] }, k: 120 }, { t: 0.62, st: { ...PIZZBOCCA, p: [0.0, -0.13, -0.27] }, sx: { ...VASSOIO, p: [0.1, -0.165, -0.38] }, k: 60 }, { t: 1.15, st: GIU, sx: GIU }] },
};

export class Mani {
  scena = new T.Scene(); cam = new T.PerspectiveCamera(62, 1, 0.01, 5);
  dx: Mano; sx: Mano; private oggetti = {} as Record<IdSostanza, T.Object3D>; private vassoio: T.Object3D; brace: T.Mesh[] = [];
  gesto: { id: IdSostanza; t: number; fatto: boolean } | null = null;
  pugno: { t: number; destro: boolean; carico: boolean; colpito: boolean; dur: number } | null = null;
  parata = false; reggo = false; via = false; private ultimoDx = false; private t = 0; private chiave: T.DirectionalLight; private bordo: T.DirectionalLight; private amb: T.HemisphereLight;
  suEffetto: (id: IdSostanza) => void = () => {}; suGesto: (id: IdSostanza, fase: number) => void = () => {}; suColpo: (carico: boolean) => void = () => {};
  constructor(tex: Texture, mat: Record<Mat, T.Material>) {
    this.dx = new Mano(tex, false); this.sx = new Mano(tex, true); this.scena.add(this.dx.g, this.sx.g);
    this.amb = new T.HemisphereLight(0xa8623c, 0x4a1410, 1.15); this.chiave = new T.DirectionalLight(0xffc07a, 2.5); this.chiave.position.set(-0.6, 1.3, 0.35); this.bordo = new T.DirectionalLight(0xc02a10, 1.3); this.bordo.position.set(1, -0.7, 0.4);
    this.scena.add(this.amb, this.chiave, this.bordo);
    // ogni oggetto è messo dove deve stare davanti alla bocca, poi segue la mano da solo
    const attacca = (id: IdSostanza, m: Mano, st: Stato, p: [number, number, number], r: [number, number, number], s: number, o: T.Object3D) => {
      const w = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(s, s, s)); const l = m.matrice(st).invert().multiply(w);
      const h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(l); h.add(o); contorno(o); h.visible = false; m.presa.add(h); this.oggetti[id] = h; return h;
    };
    const whisky = modello('whisky', mat); whisky.remove(whisky.children[2]); attacca('whisky', this.dx, BOCCA, [0.0, 0.075, -0.33], [1.95, 0, 0], 0.92, whisky);
    const moka = modello('moka', mat); attacca('moka', this.dx, BOCCA, [0.0, 0.06, -0.36], [1.9, 0, 0], 1, moka);
    const fumo = (r: number, l: number, col: number) => { const g = new T.Group(); const c = new T.Mesh(new T.CylinderGeometry(r * 0.8, r, l, 6), new T.MeshLambertMaterial({ color: col, flatShading: true })); g.add(c); const b = new T.Mesh(new T.CylinderGeometry(r * 1.02, r * 1.02, 0.007, 6), new T.MeshBasicMaterial({ color: new T.Color(3, 0.7, 0.1) })); b.position.y = l / 2; g.add(b); this.brace.push(b); const f = new T.Mesh(new T.CylinderGeometry(r * 0.82, r * 0.82, l * 0.28, 6), new T.MeshLambertMaterial({ color: 0xc58a45, flatShading: true })); f.position.y = -l * 0.37; g.add(f); return g; };
    attacca('sigaretta', this.dx, DUEBOCCA, [0.045, -0.02, -0.235], [-1.05, 0, 0.25], 1, fumo(0.0058, 0.1, 0xf0ebe0));
    attacca('canna', this.dx, PIZZBOCCA, [0.05, -0.06, -0.235], [-1.0, 0, 0.3], 1, fumo(0.0095, 0.13, 0xd8cba8));
    attacca('funghi', this.dx, PIZZBOCCA, [0.045, -0.085, -0.22], [0.2, 0, 0.1], 0.62, modello('funghi', mat));
    const ban = new T.Mesh(new T.CylinderGeometry(0.0075, 0.0075, 0.085, 6), new T.MeshLambertMaterial({ color: 0x8fa888, flatShading: true })); attacca('polvere', this.dx, PIZZBOCCA, [0.045, -0.075, -0.225], [-0.5, 0, 0.2], 1, ban);
    const tmp = attacca('whisky', this.sx, VASSOIO, [-0.05, -0.15, -0.47], [0.5, 0.1, 0], 0.95, modello('polvere', mat)); this.vassoio = tmp; this.oggetti.whisky = this.dx.presa.children[0];
  }
  get libera() { return !this.gesto && !this.pugno && !this.via; }
  usa(id: IdSostanza) { this.gesto = { id, t: 0, fatto: false }; this.suGesto(id, 0); }
  tira(carico: boolean, raffica: boolean) { this.ultimoDx = carico ? true : !this.ultimoDx; this.pugno = { t: 0, destro: this.ultimoDx, carico, colpito: false, dur: (carico ? 0.62 : 0.34) / (raffica ? 1.55 : 1) }; }

  aggiorna(dt: number, passo: number, corsa: number, scossa: number, grande: number, tono: T.Color) {
    this.t += dt; const { dx, sx } = this; this.chiave.color.copy(tono);
    let D = this.via ? GIU : this.parata ? PARATA : this.reggo ? REGGI : GUARDIA, S = D; dx.k = sx.k = 150;
    for (const k in this.oggetti) this.oggetti[k as IdSostanza].visible = this.gesto?.id === k; this.vassoio.visible = this.gesto?.id === 'polvere';
    if (this.gesto) {
      const g = this.gesto, d = GESTI[g.id]; g.t += dt; let f = d.fasi[0]; for (const x of d.fasi) if (g.t >= x.t) { if (x !== f && x === d.fasi[1] && g.t - dt < x.t) this.suGesto(g.id, 1); f = x; }
      D = f.st; dx.k = f.k ?? 150; S = f.sx ?? GIU; sx.k = dx.k;
      if (!g.fatto && g.t >= d.effetto) { g.fatto = true; this.suEffetto(g.id); } if (g.t >= d.dur) this.gesto = null;
    } else if (this.pugno) {
      const p = this.pugno; p.t += dt; const u = p.t / p.dur, c = p.carico, m = p.destro ? dx : sx; const colpo = c ? 0.42 : 0.24;
      const st: Stato = u < colpo * 0.75 ? { p: c ? [0.33, -0.12, -0.2] : [0.27, -0.17, -0.33], r: [0.75, 0.55, -1.1], d: PUGNO_D, po: 1, s: c ? 1.12 : 1 } : u < (c ? 0.72 : 0.62) ? { p: c ? [0.0, -0.045, -0.72] : [0.035, -0.07, -0.7], r: [0.22, 0.3, -0.35], d: PUGNO_D, po: 1, s: c ? 1.25 : 1.02 } : GUARDIA;
      if (p.destro) D = st; else S = st; m.k = u < colpo * 0.75 ? (c ? 260 : 700) : u < 0.65 ? 1500 : 170;
      if (!p.colpito && u >= colpo) { p.colpito = true; this.suColpo(c); } if (u >= 1) this.pugno = null;
    }
    dx.meta = D; sx.meta = S;
    const bx = Math.sin(passo) * 0.011 * corsa, by = Math.abs(Math.cos(passo)) * 0.015 * corsa + Math.sin(this.t * 1.7) * 0.0035;
    if (this.gesto) grande = 1; dx.passo(dt, bx + scossa * 0.02 * Math.sin(this.t * 60), by, grande); sx.passo(dt, -bx, by * 0.9 + scossa * 0.02 * Math.cos(this.t * 53), grande);
    const e = 1 + 0.5 * Math.sin(this.t * 9); for (const b of this.brace) (b.material as T.MeshBasicMaterial).color.setRGB(2.4 * e, 0.6 * e, 0.1);
  }
}
function contorno(o: T.Object3D) {
  const l: T.Mesh[] = []; o.traverse((x) => { if (x instanceof T.Mesh) l.push(x); }); const n = new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide });
  for (const m of l) { const g = m.geometry.clone(); g.computeBoundingBox(); const s = g.boundingBox!.getSize(new T.Vector3()); const k = new T.Mesh(g, n); k.scale.set(1 + 0.005 / Math.max(0.01, s.x), 1 + 0.005 / Math.max(0.01, s.y), 1 + 0.005 / Math.max(0.01, s.z)); m.add(k); }
}
