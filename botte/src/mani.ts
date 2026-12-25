import * as T from 'three';
import { Carne, type Anello } from './rig';
import { DEF, modello, modelloDef, type Cosa as Mobile, type Mat } from './casa';
import type { IdSostanza } from './dati';
import { ARMI, type IdArma } from './mondo';
import { FERRI, ID_FERRI, type IdFerro } from './ferri';
import { POSE, Vampa, pistola, type Modello } from './pistole';
import { sfumo, type Texture } from './tex';
import { facce } from './poli';
import { COLPI, type IdColpo } from './combo';
import { Gamba, PUGNI, guida, polso, presaMano, type Guida } from './mosse';
import { CANNUCCIA, GESTI, LU, LX, RIGHE, lungo, manoPer, presaCilindro, presaDueDita, presaManico, presaPistola, presaPunta, presaVassoio, testa, type IdCiboG, type IdGesto, type Presa } from './gesti';

type Cosa = IdGesto | IdArma | IdFerro | 'bricco' | 'accendino' | 'vassoio';
/** Come sta una mano: posto e giro davanti agli occhi, dita (prima, seconda, terza falange), pollice. */
interface Stato { p: [number, number, number]; r: [number, number, number]; d: [number, number, number]; i?: number; po: number; s?: number }
const PUGNO_D: [number, number, number] = [1.42, 1.75, 1.05];
const GUARDIA: Stato = { p: [0.235, -0.185, -0.43], r: [0.85, 0.5, -0.62], d: PUGNO_D, po: 1 };
const PARATA: Stato = { p: [0.1, -0.09, -0.4], r: [1.25, 0.3, -1.35], d: PUGNO_D, po: 1 };
const GIU: Stato = { p: [0.36, -0.62, -0.4], r: [0.7, 0.2, -0.8], d: [0.6, 0.7, 0.4], po: 0.3 };

class Mano {
  g = new T.Group(); ossa: T.Bone[] = []; presa = new T.Group();
  p = new T.Vector3(...GIU.p); v = new T.Vector3(); r = new T.Vector3(...GIU.r); vr = new T.Vector3(); d = [0.6, 0.7, 0.4, 0]; po = 0.3; s = 1; meta: Stato = GIU; k = 190; presaOra: Presa | null = null; bersP = new T.Vector3(); bersQ = new T.Quaternion(); gomito = new T.Vector3(0.4, -0.5, 0.1); private avam = new T.Quaternion(); guida: Guida | null = null; private eraG = false;
  constructor(_tex: Texture, private sx: boolean) {
    const O: [number, [number, number, number]][] = [[-1, [0, 0, 0]], [0, [0, 0, 0]]];
    for (let f = 0; f < 4; f++) { O.push([1, [LX[f], 0.004, -0.098 + (f === 3 ? 0.008 : 0)]]); O.push([O.length - 1, [0, 0, -LU[f][0]]]); O.push([O.length - 1, [0, 0, -LU[f][1]]]); }
    O.push([1, [-0.036, -0.008, -0.03]]); O.push([O.length - 1, [0, 0, -0.045]]); O.push([O.length - 1, [0, 0, -0.036]]);
    O.push([1, [0, -0.036, -0.074]]); // ripieno del pugno chiuso
    this.ossa = O.map(([, p]) => { const b = new T.Bone(); b.position.set(...p); return b; });
    O.forEach(([pa], i) => (pa >= 0 ? this.ossa[pa] : this.g).add(this.ossa[i]));
    this.g.updateMatrixWorld(true);
    const Z = new T.Matrix4().makeRotationX(-Math.PI / 2);
    const k = new Carne(), chiaro = 0xe8ac7c, medio = 0xd6925f, scuro = 0xa8623e, nocca = 0xc4744e;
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
    const m = new T.SkinnedMesh(k.geo(), facce(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { bordo: 0.1 }));
    const n = new T.SkinnedMesh(k.geo(0.0016), new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide }));
    for (const x of [m, n]) { x.frustumCulled = false; this.g.add(x); x.bind(sk); }
    this.ossa[1].add(this.presa); this.pelle = m; this.pulita = (m.geometry.getAttribute('color').array as Float32Array).slice();
    if (sx) this.g.scale.x = -1;
  }
  private stringe = 0.3; private pelle!: T.SkinnedMesh; private pulita!: Float32Array;
  /** Schizzi sulla pelle: a facce, soprattutto su nocche e dita, e restano lì finché non ci si lava. */
  sporca(k: number, col: number) { const c = this.pelle.geometry.getAttribute('color'), p = this.pelle.geometry.getAttribute('position'), a = new T.Color(col), b = new T.Color(); for (let i = 0; i < c.count; i += 3) { if (Math.random() > k * (p.getZ(i) < -0.05 ? 1 : p.getZ(i) < 0.1 ? 0.45 : 0.12)) continue; const f = 0.35 + Math.random() * 0.45; for (let j = i; j < i + 3; j++) { b.fromBufferAttribute(c, j).lerp(a, f); c.setXYZ(j, b.r, b.g, b.b); } } c.needsUpdate = true; }
  lava() { const c = this.pelle.geometry.getAttribute('color'); (c.array as Float32Array).set(this.pulita); c.needsUpdate = true; }
  passo(dt: number, ox: number, oy: number, grande: number) {
    const m = this.meta, k = this.k, c = 2 * Math.sqrt(k) * 0.82;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v.x += (k * (m.p[0] - this.p.x) - c * this.v.x) * h; this.v.y += (k * (m.p[1] - this.p.y) - c * this.v.y) * h; this.v.z += (k * (m.p[2] - this.p.z) - c * this.v.z) * h; this.p.addScaledVector(this.v, h);
      this.vr.x += (k * (m.r[0] - this.r.x) - c * this.vr.x) * h; this.vr.y += (k * (m.r[1] - this.r.y) - c * this.vr.y) * h; this.vr.z += (k * (m.r[2] - this.r.z) - c * this.vr.z) * h; this.r.addScaledVector(this.vr, h);
    }
    const f = 1 - Math.exp(-dt * 22); for (let i = 0; i < 3; i++) this.d[i] += (m.d[i] - this.d[i]) * f; this.d[3] += ((m.i ?? 0) - this.d[3]) * f; this.po += (m.po - this.po) * f; this.s += ((m.s ?? 1) * grande - this.s) * (1 - Math.exp(-dt * 9));
    const x = this.sx ? -1 : 1; if (this.guida) { const g = this.guida; if (!this.eraG) { this.eraG = true; this.bersP.set(this.g.position.x * x, this.g.position.y, this.g.position.z); this.bersQ.copy(this.g.quaternion); if (this.sx) this.bersQ.set(this.bersQ.x, -this.bersQ.y, -this.bersQ.z, this.bersQ.w); this.bersQ.multiply(this.ossa[1].quaternion); } polso(g, this.sx, GP, GQ); const e = 1 - Math.exp(-(g.k ?? 24) * dt); this.bersP.lerp(GP, e); this.bersQ.slerp(GQ, e); this.stringe += (g.c - this.stringe) * (1 - Math.exp(-20 * dt)); this.presaOra = presaMano(this.stringe); this.gomito.set(...(g.gomito ?? [0.42, -0.62, 0.08])); ox = oy = 0; }
    else if (this.eraG) { this.eraG = false; this.p.copy(this.bersP); this.v.set(0, 0, 0); }
    const pr = this.presaOra;
    if (pr) { // la mano segue l'oggetto
      const b = this.bersP, q = this.bersQ; this.g.scale.set(x, 1, 1); this.g.position.set((b.x + ox) * x, b.y + oy, b.z); 
      // il polso si piega: la mano sta come vuole l'oggetto, l'avambraccio scende verso il gomito
      const da = ASSE.set(0, 0, 1).applyQuaternion(q), a = VERSO.copy(this.gomito).sub(b).normalize(), an = da.angleTo(a), F = this.avam.setFromUnitVectors(da, a);
      if (an > 1.15) F.slerp(ID, 1 - 1.15 / an); F.multiply(q); this.ossa[1].quaternion.copy(F).invert().multiply(q); this.g.quaternion.set(F.x, F.y * x, F.z * x, F.w);
      for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) this.ossa[2 + f * 3 + j].rotation.set(-pr.dita[f][j], j ? 0 : pr.apri[f], 0);
      for (let j = 0; j < 3; j++) this.ossa[14 + j].rotation.set(pr.poll[j][0], pr.poll[j][1], 0); this.ossa[17].scale.setScalar(0.01); return;
    }
    this.ossa[1].quaternion.identity();
    this.g.position.set((this.p.x + ox) * x, this.p.y + oy - (this.s - 1) * 0.05, this.p.z); this.g.rotation.set(this.r.x, this.r.y * x, this.r.z * x); this.g.scale.set(this.s * x, this.s, this.s);
    for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) { const dr = q < 2 ? 1 - this.d[3] * (j ? 0.8 : 0.45) : 1; this.ossa[2 + q * 3 + j].rotation.set(-this.d[j] * dr * (1 + q * 0.03), j ? 0 : (1.5 - q) * 0.05 * (1.2 - Math.min(1.2, this.d[0])), 0); }
    this.ossa[17].scale.setScalar(Math.max(0.01, T.MathUtils.clamp((this.d[0] - 0.95) * 2.4, 0, 1)));
    // pollice: aperto di lato oppure chiuso sopra le dita
    const o = this.po; this.ossa[14].rotation.set(-0.25 - o * 0.72, 0.75 - o * 0.72, 0); this.ossa[15].rotation.set(-0.1 + o * 0.1, 0.05 - o * 0.95, 0); this.ossa[16].rotation.set(-0.1 + o * 0.1, -0.1 - o * 0.6, 0);
  }
}

const UNO2 = new T.Vector3(); const GP = new T.Vector3(), GQ = new T.Quaternion();
const ASSE = new T.Vector3(), VERSO = new T.Vector3(), ID = new T.Quaternion();
/** Dove sta l'arma nella mano destra: impugnatura e verso della punta. */
const U_CORTA = new T.Vector3();
const ARMA = { guardia: [[0.26, -0.2, -0.47], [-0.16, 1, -0.3]], para: [[0.17, -0.1, -0.42], [-1, 0.35, -0.12]], su: [[0.34, 0.02, -0.36], [0.45, 0.9, 0.35]], giu: [[0.05, -0.1, -0.62], [-0.5, 0.12, -0.85]], su2: [[-0.12, 0.02, -0.38], [-1, 0.55, 0.1]], giu2: [[0.16, -0.08, -0.62], [0.75, 0.1, -0.75]], indietro: [[0.3, -0.16, -0.24], [-0.12, 0.05, -1]], affondo: [[0.03, -0.09, -0.72], [-0.06, 0.06, -1]], alto: [[0.12, 0.16, -0.34], [0.1, 1, 0.5]], sotto: [[0.02, -0.2, -0.66], [0, -0.1, -1]] } as const;

const cl01 = (x: number) => Math.min(1, Math.max(0, x));
export class Mani {
  scena = new T.Scene(); cam = new T.PerspectiveCamera(62, 1, 0.01, 5);
  dx: Mano; sx: Mano; private oggetti = {} as Record<Cosa, { o: T.Object3D; pr: Presa; m: Mano }>; private brace: T.Mesh[] = []; private righe: T.Mesh[][] = [[], []]; private fiamma: T.Sprite[] = []; private ardore!: T.Sprite; private luce = new T.PointLight(0xffa040, 0, 0.8, 1.4); private fili: { s: T.Sprite; v: number; x: number }[] = []; private getto: T.Mesh; private caffe!: T.Object3D; private morsi: Partial<Record<IdGesto, T.Object3D[]>> = {}; private labbra: Partial<Record<IdSostanza, T.Object3D>> = {};
  arma: IdArma | null = null; private aP = new T.Vector3(0.4, -0.6, -0.4); private aA = new T.Vector3(0, 1, 0);
  gesto: { id: IdGesto; t: number; fatto: boolean } | null = null;
  pugno: { t: number; destro: boolean; carico: boolean; colpito: boolean; dur: number; id: IdColpo; giro: number } | null = null; gamba: Gamba;
  /** Quello che si tiene davvero in mano, copiato davanti agli occhi. */
  tenuto: { o: T.Group; due: boolean; dim: T.Vector3; k: number; p: T.Vector3; a: T.Vector3; pr: Presa | null } | null = null; gettata: { t: number; tipo: 'lancia' | 'mena'; fatto: boolean } | null = null; suGettata: (tipo: 'lancia' | 'mena') => void = () => {}; private giroArma = 0;
  parata = false; via = false; private t = 0; private chiave: T.DirectionalLight; private bordo: T.DirectionalLight; private amb: T.HemisphereLight;
  suEffetto: (id: IdGesto) => void = () => {}; suGesto: (id: IdGesto, fase: number) => void = () => {}; suColpo: (carico: boolean, id: IdColpo) => void = () => {};
  constructor(tex: Texture, mat: Record<Mat, T.Material>) {
    this.dx = new Mano(tex, false); this.sx = new Mano(tex, true); this.gamba = new Gamba((m) => facce(m, { bordo: 0.08 })); this.scena.add(this.dx.g, this.sx.g, this.gamba.g);
    this.amb = new T.HemisphereLight(0xb89a90, 0x6a4a48, 1.25); this.chiave = new T.DirectionalLight(0xffc07a, 2.5); this.chiave.position.set(-0.6, 1.3, 0.35); this.bordo = new T.DirectionalLight(0xd87a50, 0.9); this.bordo.position.set(1, -0.7, 0.4);
    this.scena.add(this.amb, this.chiave, this.bordo, this.lucV);
    const lam = (color: number) => new T.MeshLambertMaterial({ color, flatShading: true }), piena = (color: number) => new T.MeshBasicMaterial({ color });
    const pezzo = (g: T.Object3D, ge: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(ge, m); o.position.set(x, y, z); g.add(o); return o; };
    const cil = (a: number, b: number, h: number, n = 7) => new T.CylinderGeometry(a, b, h, n);
    const attacca = (id: Cosa, m: Mano, pr: Presa, o: T.Object3D, dopo?: (g: T.Object3D) => void) => { const h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(pr.m); h.add(o); contorno(o); dopo?.(o); h.visible = false; m.presa.add(h); this.oggetti[id] = { o: h, pr, m }; };
    const vetro = new T.MeshPhongMaterial({ color: 0x5a2a10, emissive: 0x1c0903, specular: 0x6a4420, shininess: 26, flatShading: true });
    { // bottiglia aperta: origine sulla bocca del collo
      const g = new T.Group(), b = modello('whisky', mat); b.remove(b.children[2]); b.traverse((x) => { if (x instanceof T.Mesh && x.material === mat.bottiglia) x.material = vetro; }); b.scale.setScalar(0.88); b.position.y = -0.268; g.add(b);
      attacca('whisky', this.dx, presaCilindro(0.045, 0.185), g, () => { pezzo(g, cil(0.0215, 0.0215, 0.012), mat.oro, 0, -0.006); pezzo(g, cil(0.0145, 0.0145, 0.002), piena(0x120604), 0, 0.001); });
    }
    { // tazza, origine al centro del bordo
      const g = new T.Group(), smalto = lam(0xd9c8a4); pezzo(g, cil(0.04, 0.033, 0.095, 9), smalto, 0, -0.0475);
      for (const [x, y, w, h] of [[0.064, -0.006, 0.055, 0.01], [0.088, -0.062, 0.013, 0.122]]) pezzo(g, new T.BoxGeometry(w, h, 0.016), smalto, x, y);
      attacca('moka', this.dx, presaManico(0.0095, 0.088, -0.083), g, () => { pezzo(g, cil(0.042, 0.041, 0.008, 9), lam(0xb3120c), 0, -0.004); this.caffe = pezzo(g, cil(0.034, 0.034, 0.002, 9), piena(0x1c0a05), 0, 0.001); });
    }
    { // moka: origine sul beccuccio, manico nella mano
      const g = new T.Group(), b = modello('moka', mat); b.children.length = 3; b.scale.setScalar(0.72); b.position.set(0.055, -0.135, 0); g.add(b);
      const be = pezzo(g, new T.ConeGeometry(0.016, 0.04, 4), mat.metallo, 0.008, -0.006); be.rotation.z = 0.85; pezzo(g, cil(0.007, 0.007, 0.012), mat.nero, 0.055, 0.03); pezzo(g, new T.BoxGeometry(0.018, 0.14, 0.02), mat.nero, 0.143, -0.066); pezzo(g, new T.BoxGeometry(0.06, 0.012, 0.018), mat.nero, 0.117, 0.004);
      const pr = presaManico(0.012, 0.143, -0.087); attacca('bricco', this.sx, pr, g);
    }
    // sigaretta e canna: origine sul filtro, brace dall'altra parte
    const fumo = (r1: number, r2: number, l: number, carta: number, filtro: number) => { const g = new T.Group(), lf = l * 0.27; pezzo(g, cil(r1, r1, lf), lam(filtro), 0, -lf / 2); pezzo(g, cil(r1, r2, l - lf), lam(carta), 0, -lf - (l - lf) / 2); return { g, l, r: r2 }; };
    const conBrace = (f: { l: number; r: number }) => (g: T.Object3D) => { pezzo(g, cil(f.r * 1.04, f.r * 0.98, 0.006), lam(0x4a4440), 0, -f.l + 0.002); this.brace.push(pezzo(g, cil(f.r * 0.98, f.r * 0.7, 0.007), new T.MeshBasicMaterial(), 0, -f.l - 0.004)); };
    const sig = fumo(0.0062, 0.0062, 0.118, 0xf0ebe0, 0xc58a45), can = fumo(0.0062, 0.0112, 0.15, 0xd8cba8, 0xb99a62); attacca('sigaretta', this.dx, presaDueDita(0.0062, 0.046), sig.g, conBrace(sig)); attacca('canna', this.dx, presaPunta(0.0075, 0.045, 0.75), can.g, conBrace(can));
    for (const id of ['sigaretta', 'canna'] as const) { const c = this.oggetti[id].o.children[0].clone(true); c.visible = false; this.scena.add(c); this.labbra[id] = c; }
    { const g = new T.Group(); pezzo(g, new T.BoxGeometry(0.022, 0.09, 0.015), lam(0xb3120c), 0, -0.06); pezzo(g, new T.BoxGeometry(0.021, 0.015, 0.014), mat.metallo, 0, -0.0075); attacca('accendino', this.sx, presaCilindro(0.0105, 0.078), g); }
    { // fungo: si comincia dalla cappella
      const g = new T.Group(); const cap = new T.Group(), gam = new T.Group(); pezzo(cap, new T.SphereGeometry(0.036, 7, 4, 0, 7, 0, Math.PI / 2), mat.arancio, 0, -0.034); pezzo(cap, cil(0.036, 0.012, 0.008), mat.panna, 0, -0.038); for (let i = 0; i < 5; i++) pezzo(cap, new T.IcosahedronGeometry(0.0055, 0), mat.panna, Math.cos(i * 1.26) * 0.023, -0.01, Math.sin(i * 1.26) * 0.023); pezzo(gam, cil(0.0085, 0.013, 0.07), mat.panna, 0, -0.07); g.add(cap, gam); this.morsi.funghi = [cap, gam]; attacca('funghi', this.dx, presaPunta(0.0115, 0.085, 0.3), g);
    }
    { // birra: bottiglia verde con l'etichetta
      const g = new T.Group(), ve = new T.MeshPhongMaterial({ color: 0x2f5a22, emissive: 0x0a1805, specular: 0x7a9a60, shininess: 30, flatShading: true }); pezzo(g, cil(0.036, 0.036, 0.15, 8), ve, 0, -0.193); pezzo(g, cil(0.0155, 0.036, 0.045, 8), ve, 0, -0.0955); pezzo(g, cil(0.0135, 0.0155, 0.075, 8), ve, 0, -0.0375); pezzo(g, cil(0.0372, 0.0372, 0.062, 8), lam(0xe8d8a8), 0, -0.2);
      attacca('birra', this.dx, presaCilindro(0.0365, 0.17), g, () => { pezzo(g, cil(0.0155, 0.0155, 0.01), ve, 0, -0.006); pezzo(g, cil(0.0105, 0.0105, 0.002), piena(0x081004), 0, 0.001); pezzo(g, cil(0.0376, 0.0376, 0.016, 8), lam(0xb3120c), 0, -0.2); });
    }
    { // da mangiare: primo morso davanti, poi il resto
      const due = (id: IdCiboG, pr: Presa, f: (a: T.Group, b: T.Group) => void) => { const g = new T.Group(), a = new T.Group(), b = new T.Group(); f(a, b); g.add(a, b); this.morsi[id] = [a, b]; attacca(id, this.dx, pr, g); };
      const pane = lam(0xd09a4e), dentro = lam(0xb03a2a), verde = lam(0x5a8a34);
      due('panino', presaCilindro(0.03, 0.135), (a, b) => { for (const [k, y, h] of [[a, -0.03, 0.06], [b, -0.125, 0.13]] as [T.Group, number, number][]) { pezzo(k, cil(0.03, 0.03, h, 8), pane, 0, y); pezzo(k, new T.BoxGeometry(0.012, h * 0.98, 0.07), dentro, 0, y); pezzo(k, new T.BoxGeometry(0.005, h * 0.98, 0.076), verde, 0.008, y); } });
      const palla = (a: T.Group, b: T.Group, m: T.Material, sotto: T.Material, punta: number) => { const s = pezzo(a, new T.SphereGeometry(0.037, 8, 4, 0, 7, 0, 1.35), m, 0, -0.036); s.scale.y = punta; pezzo(b, new T.SphereGeometry(0.037, 8, 6, 0, 7, 1.35, 2), m, 0, -0.036); pezzo(b, cil(0.034, 0.034, 0.003, 8), sotto, 0, -0.029); };
      due('mela', presaCilindro(0.035, 0.05), (a, b) => { palla(a, b, lam(0xb8281c), lam(0xf0e2b8), 1); pezzo(a, cil(0.002, 0.003, 0.02, 4), lam(0x4a2a10), 0, 0.006); });
      due('arancino', presaCilindro(0.035, 0.055), (a, b) => palla(a, b, lam(0xc8781e), lam(0xe8b040), 1.5));
      due('pizza', presaPunta(0.012, 0.13, 0.35), (a, b) => { const sp = lam(0xd8a04a), su = lam(0xc83a1c), mo = lam(0xf0e4c0); const fetta = (k: T.Group, r0: number, r1: number, y: number, h: number) => { const f = pezzo(k, cil(r0, r1, h, 4), sp, 0, y); f.rotation.y = Math.PI / 4; f.scale.z = 1; f.geometry.rotateY(Math.PI / 4).scale(1, 1, 0.16); f.rotation.y = 0; const s = pezzo(k, cil(r0 * 0.88, r1 * 0.88, h * 0.98, 4), su, 0, y, 0.0035); s.geometry.rotateY(Math.PI / 4).scale(1, 1, 0.16); }; fetta(a, 0.004, 0.03, -0.03, 0.056); fetta(b, 0.03, 0.062, -0.085, 0.056); pezzo(b, cil(0.0115, 0.0115, 0.094, 6), sp, 0, -0.118).rotation.z = Math.PI / 2; for (const [k, x, y] of [[a, 0, -0.045], [b, 0.018, -0.075], [b, -0.02, -0.09]] as [T.Group, number, number][]) pezzo(k, new T.BoxGeometry(0.016, 0.014, 0.004), mo, x, y, 0.011); });
    }
    { // armi: origine nell'impugnatura, Y verso la punta
      const arma = (id: IdArma, r: number, f: (g: T.Group) => void, pr = presaCilindro(r, 0)) => { const g = new T.Group(); f(g); attacca(id, this.dx, pr, g); };
      const daGamba = (def: string, k: number, x: number, y: number, z: number) => (g: T.Group) => { const m = modelloDef(DEF[def].parti, mat); m.scale.setScalar(k); m.position.set(-x * k, -y * k, -z * k); g.add(m); };
      const collo = (g: T.Group) => { pezzo(g, cil(0.0235, 0.0235, 0.1, 8), vetro, 0, -0.005); pezzo(g, cil(0.027, 0.027, 0.016, 8), vetro, 0, -0.055); };
      arma('bottiglia', 0.024, (g) => { collo(g); pezzo(g, cil(0.041, 0.0235, 0.045, 8), vetro, 0, 0.067); pezzo(g, cil(0.041, 0.041, 0.135, 8), vetro, 0, 0.157); pezzo(g, cil(0.0418, 0.0418, 0.06, 8), lam(0xd8c08a), 0, 0.15); });
      arma('rotta', 0.024, (g) => { collo(g); pezzo(g, cil(0.041, 0.0235, 0.045, 8), vetro, 0, 0.067); for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.045 + ((i * 5) % 7) * 0.009; const s = pezzo(g, new T.ConeGeometry(0.019, h, 3), vetro, Math.cos(a) * 0.034, 0.087 + h / 2, Math.sin(a) * 0.034); s.rotation.y = -a; } });
      arma('padella', 0.013, (g) => { pezzo(g, cil(0.012, 0.014, 0.17, 7), mat.legno, 0, 0.005); pezzo(g, cil(0.009, 0.009, 0.05, 6), mat.metallo, 0, 0.105); const f = pezzo(g, cil(0.105, 0.088, 0.032, 12), lam(0x26262a), 0, 0.22); f.rotation.x = Math.PI / 2; const d = pezzo(g, cil(0.094, 0.094, 0.004, 12), lam(0x141416), 0, 0.22, 0.015); d.rotation.x = Math.PI / 2; });
      arma('mannaia', 0.0145, (g) => { pezzo(g, cil(0.0145, 0.0135, 0.13, 7), mat.legno); for (const y of [-0.035, 0.03]) pezzo(g, cil(0.0152, 0.0152, 0.006, 7), mat.metallo, 0, y); const l = lam(0xa8acb0), t = lam(0xe2e6e8); pezzo(g, new T.BoxGeometry(0.02, 0.03, 0.02), l, 0, 0.078); pezzo(g, new T.BoxGeometry(0.006, 0.19, 0.085), l, 0, 0.185, 0.03); pezzo(g, new T.BoxGeometry(0.003, 0.19, 0.016), t, 0, 0.185, 0.079); pezzo(g, new T.BoxGeometry(0.0068, 0.07, 0.03), lam(0x7a0806), 0, 0.235, 0.05); pezzo(g, new T.BoxGeometry(0.0068, 0.045, 0.02), lam(0x5a0604), 0, 0.15, 0.062); });
      arma('mazza', 0.0165, (g) => { pezzo(g, cil(0.0165, 0.0165, 0.2, 7), lam(0x3a2a20)); pezzo(g, cil(0.022, 0.022, 0.014, 7), mat.chiaro, 0, -0.105); pezzo(g, cil(0.032, 0.0165, 0.18, 8), mat.chiaro, 0, 0.19); pezzo(g, cil(0.036, 0.032, 0.2, 8), mat.chiaro, 0, 0.38); pezzo(g, cil(0.028, 0.036, 0.018, 8), mat.chiaro, 0, 0.489); });
      const lama = lam(0xb4b8bc), filo = lam(0xe8ecee), acc = lam(0x565c64), piatta = (g: T.Group, punti: [number, number][], sp: number, m: T.Material, b = 0) => { const s = new T.Shape(punti.map(([z, y]) => new T.Vector2(z, y))), e = new T.ExtrudeGeometry(s, { depth: sp, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); e.translate(0, 0, -sp / 2).rotateY(-Math.PI / 2); return pezzo(g, e, m); };
      arma('coltello', 0.0135, (g) => { pezzo(g, cil(0.0135, 0.0125, 0.115, 7), mat.nero, 0, -0.005); pezzo(g, new T.BoxGeometry(0.018, 0.01, 0.04), acc, 0, 0.057, 0.004); piatta(g, [[-0.012, 0.06], [0.02, 0.06], [0.021, 0.19], [-0.012, 0.245]], 0.004, lama); piatta(g, [[0.019, 0.064], [0.026, 0.07], [0.0255, 0.175], [-0.011, 0.248], [0.016, 0.185]], 0.0022, filo); });
      arma('machete', 0.0145, (g) => { pezzo(g, cil(0.0145, 0.014, 0.125, 7), mat.nero); pezzo(g, new T.BoxGeometry(0.022, 0.016, 0.03), mat.nero, 0, -0.068, 0.006); for (const y of [-0.03, 0.03]) pezzo(g, cil(0.0152, 0.0152, 0.005, 7), acc, 0, y); piatta(g, [[-0.014, 0.062], [0.022, 0.062], [0.032, 0.2], [0.052, 0.4], [0.03, 0.475], [-0.016, 0.45]], 0.004, lama); piatta(g, [[0.021, 0.075], [0.027, 0.08], [0.038, 0.2], [0.058, 0.4], [0.032, 0.482], [0.044, 0.4]], 0.0022, filo); });
      arma('katana', 0.0145, (g) => { pezzo(g, cil(0.0145, 0.014, 0.21, 7), lam(0x1a1a22), 0, -0.02); for (let i = 0; i < 6; i++) { const o = pezzo(g, new T.BoxGeometry(0.0305, 0.012, 0.0305), lam(0x7a1c18), 0, -0.1 + i * 0.032); o.rotation.y = Math.PI / 4; o.scale.set(0.72, 1, 0.72); } pezzo(g, cil(0.036, 0.036, 0.007, 10), mat.oro, 0, 0.09); pezzo(g, cil(0.016, 0.016, 0.02, 7), mat.oro, 0, 0.104); const l: [number, number][] = [], r: [number, number][] = [], h: [number, number][] = []; for (let i = 0; i <= 6; i++) { const u = i / 6, c = -0.045 * u * u; l.push([c - 0.011, 0.112 + 0.66 * u]); r.push([c + 0.009, 0.112 + 0.625 * u]); h.push([c + 0.0155, 0.112 + 0.62 * u]); } piatta(g, [...l, ...r.slice().reverse()], 0.005, lama); piatta(g, [...r, l[6], ...h.slice().reverse()], 0.0025, filo); });
      arma('ascia', 0.0165, (g) => { pezzo(g, cil(0.0165, 0.0165, 0.3, 7), mat.chiaro, 0, 0.02); pezzo(g, cil(0.015, 0.0165, 0.32, 7), mat.chiaro, 0, 0.32); pezzo(g, cil(0.021, 0.018, 0.03, 7), mat.chiaro, 0, -0.14); const ro = lam(0x9c1c14); pezzo(g, new T.BoxGeometry(0.036, 0.075, 0.06), ro, 0, 0.44); piatta(g, [[0.025, 0.41], [0.11, 0.365], [0.125, 0.44], [0.11, 0.52], [0.025, 0.472]], 0.018, ro); piatta(g, [[0.1, 0.362], [0.13, 0.35], [0.148, 0.44], [0.13, 0.535], [0.1, 0.522], [0.115, 0.44]], 0.006, filo); piatta(g, [[-0.03, 0.415], [-0.03, 0.465], [-0.105, 0.448]], 0.016, ro); });
      arma('martello', 0.0145, (g) => { pezzo(g, cil(0.0145, 0.016, 0.16, 7), lam(0xb0301c)); pezzo(g, cil(0.011, 0.013, 0.17, 7), mat.chiaro, 0, 0.16); pezzo(g, new T.BoxGeometry(0.03, 0.036, 0.05), acc, 0, 0.255); const t = pezzo(g, cil(0.021, 0.021, 0.036, 8), acc, 0, 0.255, 0.042); t.rotation.x = Math.PI / 2; const t2 = pezzo(g, cil(0.0195, 0.0195, 0.006, 8), filo, 0, 0.255, 0.062); t2.rotation.x = Math.PI / 2; for (const x of [-0.009, 0.009]) { const q = pezzo(g, new T.BoxGeometry(0.009, 0.016, 0.07), acc, x, 0.25, -0.052); q.rotation.x = -0.42; } });
      arma('chiave', 0.017, (g) => { pezzo(g, cil(0.017, 0.017, 0.16, 6), lam(0xb0201c)); pezzo(g, new T.BoxGeometry(0.036, 0.36, 0.016), acc, 0, 0.24); pezzo(g, new T.BoxGeometry(0.1, 0.04, 0.026), acc, 0, 0.43); for (const x of [-0.037, 0.037]) pezzo(g, new T.BoxGeometry(0.026, 0.075, 0.026), acc, x, 0.475); pezzo(g, new T.BoxGeometry(0.03, 0.03, 0.02), acc, 0, -0.09); });
      arma('mattarello', 0.0135, (g) => { pezzo(g, cil(0.0135, 0.015, 0.12, 7), mat.legno); pezzo(g, cil(0.034, 0.034, 0.3, 9), lam(0xd0a468), 0, 0.21); pezzo(g, cil(0.0345, 0.0345, 0.03, 9), lam(0x8a120c), 0, 0.33); pezzo(g, cil(0.0135, 0.0135, 0.09, 7), mat.legno, 0, 0.4); });
      arma('statuetta', 0.024, (g) => { const oro = new T.MeshPhongMaterial({ color: 0xe0a428, emissive: 0x3a2204, specular: 0xfff0b0, shininess: 60, flatShading: true }); pezzo(g, cil(0.024, 0.03, 0.12, 6), oro); pezzo(g, cil(0.036, 0.024, 0.08, 6), oro, 0, -0.09); pezzo(g, cil(0.036, 0.03, 0.05, 6), oro, 0, -0.14); pezzo(g, new T.IcosahedronGeometry(0.026, 0), oro, 0, -0.185); pezzo(g, new T.BoxGeometry(0.1, 0.07, 0.1), lam(0x17110f), 0, 0.09); pezzo(g, new T.BoxGeometry(0.07, 0.025, 0.004), oro, 0, 0.09, 0.052); });
      arma('spranga', 0.0135, (g) => { pezzo(g, cil(0.0135, 0.0135, 0.62, 6), acc, 0, 0.2); pezzo(g, cil(0.0145, 0.0145, 0.12, 6), lam(0x8a4a22), 0, 0.33); const q = pezzo(g, cil(0.011, 0.0135, 0.075, 6), acc, 0, 0.525, 0.024); q.rotation.x = 1; const e = pezzo(g, new T.BoxGeometry(0.028, 0.03, 0.007), acc, 0, 0.535, 0.066); e.rotation.x = 1.5; const w = pezzo(g, new T.BoxGeometry(0.026, 0.05, 0.007), acc, 0, -0.13, 0.004); w.rotation.x = 0.2; });
      arma('sedia', 0.021, daGamba('sedia', 0.6, 0.18, 0.2, 0.18)); arma('sgabello', 0.0125, daGamba('alto', 0.6, 0, 0.2, 0));
      arma('braccio', 0.026, (g) => { const pelle = this.braccioM[0] = lam(0xc98a62), manica = this.braccioM[1] = lam(0x6a2a24), carne = lam(0x9a1410), osso = lam(0xe4d8bc); pezzo(g, cil(0.03, 0.026, 0.12, 7), pelle); pezzo(g, cil(0.036, 0.032, 0.16, 7), pelle, 0, 0.13); pezzo(g, new T.IcosahedronGeometry(0.044, 0), manica, 0, 0.225); pezzo(g, cil(0.056, 0.046, 0.2, 7), manica, 0, 0.33); pezzo(g, new T.IcosahedronGeometry(0.055, 1), carne, 0, 0.435).scale.y = 0.6; pezzo(g, cil(0.014, 0.018, 0.08, 5), osso, 0, 0.47); for (let i = 0; i < 5; i++) { const c = pezzo(g, new T.ConeGeometry(0.014, 0.07, 3), carne, Math.cos(i * 1.26) * 0.04, 0.455, Math.sin(i * 1.26) * 0.04); c.rotation.z = -Math.cos(i * 1.26) * 0.5; } pezzo(g, new T.BoxGeometry(0.075, 0.075, 0.032), pelle, 0, -0.1); for (let i = 0; i < 4; i++) { const d = pezzo(g, new T.BoxGeometry(0.015, 0.075, 0.018), pelle, -0.028 + i * 0.019, -0.168, 0.008); d.rotation.x = -0.35 - i * 0.12; } });
      const pm = presaManico(0.0125, 0.078, -0.0); arma('boccale', 0, (g) => { pezzo(g, cil(0.046, 0.044, 0.12, 9), mat.vetroc.clone(), 0, 0); pezzo(g, cil(0.041, 0.04, 0.014, 9), mat.birra, 0, -0.045); pezzo(g, cil(0.048, 0.048, 0.01, 9), mat.metallo, 0, -0.06); pezzo(g, new T.BoxGeometry(0.018, 0.13, 0.02), mat.birra, 0.078, 0); for (const y of [0.06, -0.06]) pezzo(g, new T.BoxGeometry(0.05, 0.012, 0.018), mat.birra, 0.06, y); }, pm);
    }
    { // pistole: canna verso -X, la fiammata sta sulla bocca
      for (const id of ID_FERRI) { const m = pistola(id); attacca(id, this.dx, presaPistola(id === 'pistola' || id === 'revolver' || id === 'mitraglietta' ? 0.0155 : 0.0165), m.g); this.ferri[id] = m; }
    }
    { // banconota arrotolata: origine sul naso
      const g = new T.Group(); pezzo(g, cil(0.0068, 0.0068, CANNUCCIA), lam(0x86a57c), 0, -CANNUCCIA / 2); attacca('polvere', this.dx, presaPunta(0.0068, 0.05, 0.7), g, () => { for (const y of [0.0006, -CANNUCCIA - 0.0006]) pezzo(g, cil(0.0048, 0.0048, 0.001), piena(0x1a120c), 0, y); for (const y of [-0.028, -0.135]) pezzo(g, cil(0.0071, 0.0071, 0.012), lam(0xd9dfc0), 0, y); });
    }
    { // vassoio con due righe fatte di granelli: spariscono dove passa la cannuccia
      const g = new T.Group(); pezzo(g, new T.BoxGeometry(0.2, 0.01, 0.13), mat.metallo, 0, -0.005);
      attacca('vassoio', this.sx, presaVassoio(2.35), g, () => {
        pezzo(g, new T.BoxGeometry(0.182, 0.002, 0.112), lam(0x3c4a54), 0, 0.0005); const neve = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x8a8a90, flatShading: true });
        RIGHE.forEach((r, n) => { for (let i = 0; i < 16; i++) { const o = pezzo(g, new T.IcosahedronGeometry(0.0042 + 0.0016 * Math.abs(Math.sin(i * 7.3 + n)), 0), neve, -0.06 + i * 0.008, 0.003, r.z + Math.sin(i * 5.1) * 0.0014); o.scale.y = 0.75; o.rotation.y = i; this.righe[n].push(o); } });
        for (let i = 0; i < 6; i++) pezzo(g, new T.IcosahedronGeometry(0.008 - i * 0.0008, 0), neve, 0.074 + Math.sin(i * 2.4) * 0.009, 0.004, -0.036 + Math.cos(i * 2.4) * 0.009);
      });
    }
    // fiamma, fili di fumo, caffè che scende
    const vel = sfumo(), alone = (col: number, add: boolean) => { const s = new T.Sprite(new T.SpriteMaterial({ map: vel, color: col, transparent: true, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); s.visible = false; this.scena.add(s); return s; };
    this.fiamma = [alone(0xff5a10, true), alone(0xffb030, true), alone(0xfff0c0, true), alone(0x4070ff, true)]; this.ardore = alone(0xff5a14, true); this.ardore.material.depthTest = false; for (const f of this.fiamma) f.material.depthTest = false; for (let i = 0; i < 7; i++) this.fili.push({ s: alone(0xc8beb0, false), v: i / 7, x: Math.sin(i * 4) });
    this.getto = new T.Mesh(cil(0.0035, 0.0022, 1, 5), piena(0x2a1007)); this.getto.visible = false; this.scena.add(this.getto, this.luce);
  }
  /** Piega della testa chiesta dal gesto in corso. */
  get testa() { return this.gesto ? testa(this.gesto.id, this.gesto.t) : 0; }
  get libera() { return !this.gesto && !this.via && !this.gettata && (!this.pugno || this.pugno.t / this.pugno.dur > 0.66); }
  /** Prende in mano la cosa: una copia vera davanti agli occhi, con le mani attorno. */
  tieni(c: Mobile | null) {
    if (this.tenuto) { this.scena.remove(this.tenuto.o); this.tenuto = null; this.dx.guida = this.sx.guida = null; } this.gettata = null; if (!c) return false; const o = new T.Group(), b = new T.Box3(), v = new T.Group();
    c.vista.children.forEach((x) => { if (x instanceof T.Mesh) { const m = new T.Mesh(x.geometry, x.material); v.add(m); x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox!); } }); const d = b.getSize(new T.Vector3()), m = b.getCenter(new T.Vector3()), largo = Math.max(d.x, d.z), due = c.massa >= 3 || largo > 0.36 || d.y > 0.6, sottile = !due && largo < 0.11 && d.y > 0.08;
    const k = due ? Math.min(0.85, 0.5 / largo, 0.62 / d.y) : Math.min(1, 0.3 / largo); v.position.set(-m.x, due || sottile ? -m.y : -b.min.y, -m.z).multiplyScalar(k); v.scale.setScalar(k); o.add(v); contorno(v); this.scena.add(o);
    this.tenuto = { o, due, dim: d.multiplyScalar(k), k, p: new T.Vector3(due ? 0 : 0.26, -0.75, -0.55), a: new T.Vector3(0, 1, 0), pr: due ? null : sottile ? presaCilindro(Math.max(0.01, (largo * k) / 2), 0) : presaVassoio(0.4) }; return due;
  }
  getta(tipo: 'lancia' | 'mena') { if (this.tenuto && !this.gettata) this.gettata = { t: 0, tipo, fatto: false }; }
  // ---------- pistole ----------
  ferri = {} as Record<IdFerro, Modello>; private vampa = new Vampa(); ferro: IdFerro | null = null; private fP = new T.Vector3(0.3, -0.6, -0.35); private fV = new T.Vector3(0, 0.3, -1); private rin = { z: 0, vz: 0, a: 0, va: 0, l: 0, vl: 0 }; private slitta = 0; private giroT = 0; private giroTm = 0; mira = 0; mirando = false; private lucV = new T.PointLight(0xffb050, 0, 1.6, 1.2);
  /** Ricarica in corso; `fasi`: rumori già fatti. */ ricarica: { t: number; dur: number; fasi: number } | null = null; suRicarica: (fase: number) => void = () => {}; private ombraF = new T.Matrix4(); posaFerro: { p: T.Vector3; v: T.Vector3 } | null = null;
  spara(id: IdFerro) { const F = FERRI[id], k = 1 - 0.35 * this.mira; this.rin.vz += 1.5 * F.rinculo * k; this.rin.va += 7.5 * F.rinculo * k; this.rin.vl += (Math.random() - 0.5) * 5 * F.rinculo; this.slitta = 1; this.giroTm += Math.PI / 3; const m = this.ferri[id]; m.g.add(this.vampa.g); this.vampa.g.position.copy(m.bocca); this.vampa.spara(id === 'canne' || id === 'pompa' ? 1.9 : id === 'carabina' ? 1.7 : id === 'assalto' ? 1.15 : id === 'revolver' ? 1.5 : id === 'mitraglietta' ? 0.85 : 1); }
  /** Un punto del ferro in mano, nello spazio delle mani. */
  puntoFerro(q: 'bocca' | 'espelle', v = new T.Vector3()) { const m = this.ferro && this.ferri[this.ferro]; return m ? v.copy(m[q]).applyMatrix4(this.ombraF) : v.set(0.1, -0.1, -0.6); }
  private reggiFerro(dt: number, corsa: number) {
    const id = this.ferro!, m = this.ferri[id], P0 = POSE[id], { dx, sx } = this, q = this.oggetti[id], r = this.rin; this.mira += ((this.mirando && !this.ricarica ? 1 : 0) - this.mira) * (1 - Math.exp(-14 * dt));
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { r.vz += (-420 * r.z - 30 * r.vz) * h; r.z += r.vz * h; r.va += (-300 * r.a - 23 * r.va) * h; r.a += r.va * h; r.vl += (-300 * r.l - 23 * r.vl) * h; r.l += r.vl * h; }
    const ls = T.MathUtils.smoothstep, rc = this.ricarica; if (rc) { rc.t += dt; for (const [i, k] of [0.22, 0.55, 0.86].entries()) if (rc.fasi === i && rc.t >= rc.dur * k) { rc.fasi++; this.suRicarica(i); } if (rc.t >= rc.dur) { this.ricarica = null; this.suRicarica(3); } }
    const u = rc ? rc.t / rc.dur : 1, giu = rc ? ls(u, 0, 0.16) * (1 - ls(u, 0.84, 1)) : 0, fuori = rc ? ls(u, 0.2, 0.32) * (1 - ls(u, 0.5, 0.62)) : 0, corre = this.pugno ? 1 : 0;
    const P = new T.Vector3(...P0.p).lerp(ASSE.set(...P0.mira), this.mira), v = new T.Vector3(-0.03 * (1 - this.mira), 0.015 * (1 - this.mira), -1); if (this.posaFerro) { P.copy(this.posaFerro.p); v.copy(this.posaFerro.v); } P.addScaledVector(ASSE.set(-0.03, 0.05, 0.07), giu); v.addScaledVector(ASSE.set(-0.3, 0.55, 0), giu); if (corre) P.add(ASSE.set(0.06, -0.05, 0.08)); P.x += Math.sin(this.t * 1.3) * 0.0025; P.y += Math.sin(this.t * 1.9) * 0.0025 + 0.01 * corsa * Math.sin(this.t * 9) * (1 - this.mira);
    const f = 1 - Math.exp(-(this.posaFerro ? 24 : 17) * dt); this.fP.lerp(P, f); this.fV.lerp(v.normalize(), f).normalize();
    const av = this.fV.clone().applyAxisAngle(ASSE.set(1, 0, 0), Math.min(0.75, r.a)).applyAxisAngle(ASSE.set(0, 1, 0), r.l * 0.4), su = new T.Vector3(0.42 * giu + 0.05 * (1 - this.mira), 1, 0), X = av.clone().negate(), Z = X.clone().cross(su).normalize(), Y = Z.clone().cross(X), G = new T.Matrix4().makeBasis(X, Y, Z), p = this.fP.clone(); p.z += r.z; p.y += r.a * 0.05; G.setPosition(p); this.ombraF.copy(G);
    const H = G.clone().multiply(q.pr.m.clone().invert()); H.decompose(dx.bersP, dx.bersQ, UNO2); dx.presaOra = q.pr; dx.gomito.set(0.36, -0.62, 0.12); q.o.visible = true;
    // le parti che si muovono
    const [corsaC, durC] = m.scorre ?? [0.034, 0.085]; this.slitta = Math.max(0, this.slitta - dt / durC); if (m.carrello) m.carrello.position.x = corsaC * Math.sin(Math.PI * cl01((m.scorre ? 1.45 : 1) * this.slitta)) * (m.scorre && this.slitta > 0.69 ? 0 : 1) + (rc && u > 0.78 && u < 0.92 ? corsaC * Math.sin(((u - 0.78) / 0.14) * Math.PI) : 0); if (m.caricatore) { m.caricatore.position.set(0.03 * fuori, -0.19 * fuori, 0); m.caricatore.visible = fuori < 0.97; }
    if (m.tamburo) { this.giroT += (this.giroTm - this.giroT) * (1 - Math.exp(-26 * dt)); m.tamburo.rotation.x = this.giroT; m.perno!.rotation.x = 1.75 * (rc ? ls(u, 0.12, 0.26) * (1 - ls(u, 0.76, 0.86)) : 0); } else if (m.perno) m.perno.rotation.z = 0.85 * (rc ? ls(u, 0.12, 0.28) * (1 - ls(u, 0.76, 0.87)) : 0);
    this.vampa.passo(dt); this.lucV.intensity = this.vampa.g.visible ? 2.4 : 0; this.lucV.position.copy(this.puntoFerro('bocca'));
    if (P0.due && !this.sxOccupata) { // la sinistra sostiene, e nella ricarica va a prendere i colpi
      const lungo = id !== 'pistola' && id !== 'revolver', a = m.appoggio.clone().add(ASSE.set(id === 'pompa' ? m.carrello!.position.x : 0, 0, 0)).applyMatrix4(G), prende = rc ? ls(u, 0.1, 0.24) * (1 - ls(u, 0.88, 1)) : 0, tasca = rc ? ls(u, 0.3, 0.42) * (1 - ls(u, 0.48, 0.58)) : 0; const b = (m.caricatore ? new T.Vector3(0.012, -0.075 - 0.19 * fuori, 0) : new T.Vector3(-0.05, 0.05, 0.05)).applyMatrix4(G); a.lerp(b, prende); a.lerp(ASSE.set(-0.2, -0.55, -0.32), tasca); const g = guida(a, lungo && !rc ? [0.15, 1, 0] : [0.85, 0.5, -0.1], lungo && !rc ? [0.75, 0.1, -0.7] : [0.35, 0.25, -0.9], lungo ? 0.62 : 0.72, [0.4, -0.6, 0.1]); g.k = 34; g.mia = true; sx.guida = g; }
  }
  /** Il modello dell'arma e dove sta rispetto al polso: serve a chi la fa vedere da fuori. */
  modelloIn(id: IdFerro | IdArma) { return this.oggetti[id].o.children[0]; }
  rispettoMano(id: IdFerro | IdArma) { return this.oggetti[id].pr.m; }
  sxOccupata = false; private metti0() { if (this.sx.guida?.mia) this.sx.guida = null; }
  /** Posa dell'arma chiesta da una scena: mano e verso della punta. */
  private braccioM: T.MeshLambertMaterial[] = []; /** Il braccio strappato ha i colori del suo vecchio padrone. */
  vestiBraccio(c: { mano: number; manica: number }) { this.braccioM[0].color.set(c.mano); this.braccioM[1].color.set(c.manica); }
  posaArma: readonly [readonly [number, number, number], readonly [number, number, number]] | null = null;
  usa(id: IdGesto) { this.gesto = { id, t: 0, fatto: false }; for (const m of this.morsi[id] ?? []) m.visible = true; for (const l of this.righe) for (const o of l) o.visible = true; }
  tira(id: IdColpo, svelto = 1) {
    const c = COLPI[id], dur = (this.arma && c.dove !== 'piede' ? (id === 'cazzotto' ? 0.6 : 0.36 + Math.min(0.2, ARMI[this.arma].peso * 0.045)) : c.dur) / svelto; this.pugno = { t: 0, destro: c.dove === 'dx' || !!this.arma, carico: id === 'cazzotto', colpito: false, dur, id, giro: this.giroArma++ % 3 }; if (c.dove === 'piede') this.gamba.tira(id, dur);
  }

  aggiorna(dt: number, passo: number, corsa: number, scossa: number, grande: number, tono: T.Color) {
    this.t += dt; const { dx, sx } = this; this.chiave.color.copy(tono);
    let D: Stato = this.via ? GIU : this.parata ? PARATA : GUARDIA, S = D; dx.k = sx.k = 150;
    for (const k in this.oggetti) this.oggetti[k as Cosa].o.visible = false; dx.presaOra = sx.presaOra = null; this.cam.rotation.x = 0; for (const k in this.labbra) this.labbra[k as IdSostanza]!.visible = false; let tira = 0;
    this.ardore.visible = false; for (const f of this.fiamma) f.visible = false; for (const f of this.fili) f.s.visible = false; this.getto.visible = false; this.luce.intensity = 0;
    if (this.gesto) {
      const g = this.gesto, d = GESTI[g.id], prima = g.t; g.t += dt; const passa = (q: number) => prima <= q && g.t > q;
      if (passa(d.avvio)) this.suGesto(g.id, 0); if (passa(d.uso)) this.suGesto(g.id, 1);
      D = S = GIU; dx.k = sx.k = 620; if (g.t > 0.12 && g.t < d.dur) tira = this.recita(g.id, g.t); const ls = T.MathUtils.smoothstep; this.cam.rotation.x = -d.occhio * ls(g.t, 0.05, 0.42) * (1 - ls(g.t, d.dur - 0.4, d.dur - 0.02));
      if (!g.fatto && g.t >= d.effetto) { g.fatto = true; this.suEffetto(g.id); } if (g.t >= d.dur) this.gesto = null;
    } else if (this.pugno) {
      const p = this.pugno; p.t += dt; const c = COLPI[p.id], u = p.t / p.dur, q = c.impatto, mosse = PUGNI[p.id];
      if (mosse && !(this.arma && p.destro)) { const m = p.destro ? dx : sx, w = u < q * 0.62 ? mosse.su : u < q + 0.16 ? mosse.giu : u < q + 0.32 && mosse.oltre ? mosse.oltre : null, st: Stato = w ? { p: w.p, r: w.r, d: PUGNO_D, po: 1, s: p.carico ? (w === mosse.su ? 1.12 : 1.25) : w === mosse.giu ? 1.04 : 1 } : GUARDIA; if (p.destro) D = st; else S = st; m.k = w ? w.k : 230; const al = p.destro ? sx : dx; if (w) { const x: Stato = { p: [0.215, -0.14, -0.36], r: GUARDIA.r, d: PUGNO_D, po: 1 }; if (p.destro) S = x; else D = x; al.k = 240; } }
      else if (c.dove === 'piede') { const v = p.id === 'volante', b: Stato = { p: v ? [0.34, -0.06, -0.38] : [0.3, -0.22, -0.4], r: [0.9, 0.35, -0.9], d: PUGNO_D, po: 1 }; if (u < 0.75) D = S = b; dx.k = sx.k = 220; }
      if (!p.colpito && u >= q) { p.colpito = true; this.suColpo(p.carico, p.id); } if (u >= 1) this.pugno = null;
    }
    dx.meta = D; sx.meta = S;
    this.gamba.passo(dt); if (this.arma && !this.gesto && !this.via && !this.tenuto && !dx.guida) { // l'arma segue la sua strada, la mano la impugna
      const p = this.pugno && COLPI[this.pugno.id].dove !== 'piede' ? this.pugno : null, u = p ? p.t / p.dur : 1, colpo = p ? COLPI[p.id].impatto : 0.3, di = !!ARMI[this.arma].punta, v = !p ? 0 : p.id === 'montante' ? (di ? 1 : 3) : p.giro === 1 ? 2 : p.giro === 2 && (di || this.arma === 'katana') ? 1 : 0, [SU, FUORI] = v === 1 ? [ARMA.indietro, ARMA.affondo] : v === 2 ? [ARMA.su2, ARMA.giu2] : v === 3 ? [ARMA.alto, ARMA.sotto] : [ARMA.su, ARMA.giu];
      const st = this.posaArma ?? (p && u < colpo * 0.7 ? SU : p && u < colpo + 0.28 ? FUORI : this.parata ? ARMA.para : ARMA.guardia), f = 1 - Math.exp(-dt * (this.posaArma ? 22 : p ? (u < colpo * 0.7 ? 30 : u < colpo + 0.28 ? 52 : 13) : 12));
      this.aP.lerp(ASSE.set(...(st[0] as [number, number, number])).add(U_CORTA.set(0, st === ARMA.guardia && (this.arma === 'boccale' || di) ? 0.075 : 0, 0)), f); this.aA.lerp(VERSO.set(...(st[1] as [number, number, number])).normalize(), f).normalize(); const q = this.oggetti[this.arma]; q.o.visible = true; dx.presaOra = q.pr; dx.gomito.set(0.42, -0.62, 0.05); manoPer(q.pr, this.aP, this.aA, dx.gomito, dx.bersP, dx.bersQ);
    } else this.aP.set(0.4, -0.65, -0.42);
    if (this.ferro && !this.gesto && !this.via && !this.tenuto && !dx.guida) this.reggiFerro(dt, corsa); else { this.fP.set(0.32, -0.62, -0.36); this.fV.set(0.1, 0.5, -1).normalize(); this.lucV.intensity = 0; this.vampa.g.visible = false; if (!this.ferro || this.gesto || this.via || this.tenuto) { this.metti0(); this.ricarica = null; } }
    if (this.tenuto) this.reggi(dt, corsa); else if (!this.tenuto) this.gettata = null;
    const bx = Math.sin(passo) * 0.011 * corsa, by = Math.abs(Math.cos(passo)) * 0.015 * corsa + Math.sin(this.t * 1.7) * 0.0035;
    if (this.gesto) grande = 1; dx.passo(dt, bx + scossa * 0.02 * Math.sin(this.t * 60), by, grande); sx.passo(dt, -bx, by * 0.9 + scossa * 0.02 * Math.cos(this.t * 53), grande);
    const e = 1 + 0.5 * Math.sin(this.t * 9); for (const b of this.brace) (b.material as T.MeshBasicMaterial).color.setRGB(1.5 * e + tira * 2.6, 0.32 * e + tira * 1.1, 0.06 + tira * 0.25);
  }
  /** Le cose grandi si tengono con due mani ai lati, quelle piccole nella destra. */
  private reggi(dt: number, corsa: number) {
    const h = this.tenuto!, w = this.gettata, { dx, sx } = this, u = w ? (w.t += dt) : -1, grosso = h.due, h2 = h.dim.y / 2, P = new T.Vector3(), A = new T.Vector3(0, 1, 0); let k = 13; const TC = grosso ? 0.2 : 0.13, TL = TC + (grosso ? 0.1 : 0.07);
    const bal = Math.sin(this.t * 1.7) * 0.004 + Math.sin(this.t * 9) * 0.006 * corsa;
    if (grosso) { const dietro = h.dim.z / 2; P.set(0, Math.max(-0.37, -0.12 - h2) + bal, -0.56 - dietro); if (u >= 0) { if (u < TC) { P.y += 0.26; P.z += 0.12; A.set(0, 1, 0.55); k = 17; } else if (u < TL + 0.1) { P.y += w!.tipo === 'mena' ? -0.02 : 0.16; P.z -= 0.42; A.set(0, 1, w!.tipo === 'mena' ? -1.3 : -0.8); k = 32; } } }
    else { P.set(0.22, -0.16 + bal, -0.52); if (h.pr && h.dim.x < 0.11) A.set(-0.15, 1, -0.2); if (u >= 0) { if (u < TC) { P.set(0.32, 0.01, -0.3); A.set(0.25, 1, 0.75); k = 24; } else if (u < TL + 0.1) { P.set(w!.tipo === 'mena' ? 0.03 : 0.06, -0.04, -0.72); A.set(-0.2, 0.45, -1); k = 42; } } }
    const f = 1 - Math.exp(-k * dt); h.p.lerp(P, f); h.a.lerp(A.normalize(), f).normalize(); h.o.position.copy(h.p); h.o.quaternion.setFromUnitVectors(SU3, h.a);
    if (grosso) { const y = Math.min(h2 - 0.05, Math.max(-h2 + 0.05, h2 * 0.35)), x = h.dim.x / 2, z = h.dim.z * 0.08, m = (s: number) => new T.Vector3(s * x, y, z).applyQuaternion(h.o.quaternion).add(h.p); dx.guida = guida(m(1), [-1, 0.12, -0.08], [-0.12, 0.12, -1], 0.24, [0.46, -0.62, 0.05]); sx.guida = guida(m(-1), [1, 0.12, -0.08], [0.12, 0.12, -1], 0.24, [0.46, -0.62, 0.05]); dx.guida.k = sx.guida.k = 40; }
    else { dx.gomito.set(0.42, -0.62, 0.05); dx.presaOra = h.pr; manoPer(h.pr!, h.p, h.a, dx.gomito, dx.bersP, dx.bersQ); const g = new T.Matrix4().compose(dx.bersP, dx.bersQ, UNO).multiply(h.pr!.m); h.o.quaternion.setFromRotationMatrix(g); }
    if (w && !w.fatto && u >= TL) { w.fatto = true; h.o.visible = false; this.suGettata(w.tipo); } if (w && u > TL + 0.16) { this.gettata = null; if (w.fatto) { this.tieni(null); } }
  }
  /** Il colpo si ferma contro qualcosa: la mano torna indietro e il polso cede. */
  rimbalza(k: number) { const p = this.pugno; if (!p || COLPI[p.id].dove === 'piede') return; const m = p.destro ? this.dx : this.sx; m.v.z += 2.6 * k; m.v.y += 0.5 * k; m.vr.x += 5 * k; if (this.arma) { this.aP.z += 0.09 * k; this.aP.y += 0.03 * k; this.aA.z += 0.5 * k; } }
  /** Il polso della mano che stringe, nello spazio delle mani. */
  polsoSx(v = new T.Vector3()) { return v.set(0, 0, 0.05).applyQuaternion(this.sx.bersQ).add(this.sx.bersP).setX(-1 * (v.x)); }
  /** Lascia andare le mani guidate. */
  sciogli() { this.dx.guida = this.sx.guida = null; this.posaArma = null; this.posaFerro = null; }
  /** Mette gli oggetti al loro posto e ci porta le mani. Restituisce quanto si sta tirando (0-1). */
  private recita(id: IdGesto, t: number) {
    const d = GESTI[id], fumo = id === 'sigaretta' || id === 'canna', P = new T.Vector3(), A = new T.Vector3(), G = new T.Vector3(), cl = T.MathUtils.clamp, liscio = T.MathUtils.smoothstep;
    const metti = (c: Cosa) => { const q = this.oggetti[c]; q.o.visible = true; q.m.presaOra = q.pr; q.m.gomito.copy(G); manoPer(q.pr, P, A, G, q.m.bersP, q.m.bersQ); };
    const altra: Cosa | null = id === 'moka' ? 'bricco' : fumo ? 'accendino' : id === 'polvere' ? 'vassoio' : null;
    let punta: T.Vector3 | null = null, becco: T.Vector3 | null = null; const naso = new T.Vector3(0.006, -0.07, -0.07), riga = new T.Vector3(); let agg = 0;
    if (altra && d.sx && t < d.sx[d.sx.length - 1][0]) {
      G.set(...(d.gs ?? [0.33, -0.5, 0.02])); lungo(d.sx, t, P, A); metti(altra); if (altra === 'accendino') punta = P.clone(); if (altra === 'bricco') becco = P.clone();
      if (altra === 'vassoio') { // dove sta la polvere adesso, vista dagli occhi (la sinistra è specchiata)
        const q = this.sx, m = new T.Matrix4().compose(q.bersP, q.bersQ, new T.Vector3(1, 1, 1)).multiply(this.oggetti.vassoio.pr.m);
        const [r0, r1] = RIGHE, x0 = -0.06, x1 = 0.06, k0 = cl((t - r0.da) / (r0.a - r0.da), 0, 1), k1 = cl((t - r1.da) / (r1.a - r1.da), 0, 1), sp = liscio(t, r0.a, r1.da);
        const x = sp < 1 ? x0 + (x1 - x0) * k0 : x1 + (x0 - x1) * k1; riga.set(x, 0.004 + 0.012 * Math.sin(sp * Math.PI), r0.z + (r1.z - r0.z) * sp).applyMatrix4(m); riga.x *= -1;
        this.righe[0].forEach((o, i) => { o.visible = k0 <= 0 || i / 15 > k0; }); this.righe[1].forEach((o, i) => { o.visible = k1 <= 0 || i / 15 < 1 - k1; });
        agg = liscio(t, 0.3, 0.52) * (1 - liscio(t, 1.42, 1.56));
      }
    }
    G.set(...d.go); lungo(d.dx, t, P, A);
    if ((id === 'whisky' || id === 'birra') && t > 0.68 && t < 1.3) { const s = Math.sin((t - 0.68) * 2 * Math.PI / 0.17); A.y += s * 0.035; A.normalize(); P.z -= Math.max(0, s) * 0.004; }
    if (agg > 0) { const a = naso.clone().sub(riga).normalize(), p = riga.clone().addScaledVector(a, CANNUCCIA); if (t > 0.55 && t < 1.42) p.y += Math.sin(t * 90) * 0.0006; P.lerp(p, agg); A.lerp(a, agg).normalize(); }
    const mo = this.morsi[id]; if (mo) { mo[0].visible = t < 0.62; mo[1].visible = t < 0.9; }
    const libera = fumo ? liscio(t, 0.42, 0.58) * (1 - liscio(t, d.effetto - 0.22, d.effetto - 0.06)) : 0;
    if (libera > 0) { // resta tra le labbra, la mano si scansa e poi torna a prenderla
      const b = this.labbra[id as IdSostanza]!, a = A.clone(), p = P.clone(); A.y += 0.02 * Math.sin(t * 13); A.normalize(); b.visible = true; b.position.copy(P); b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), A);
      P.add(new T.Vector3(0.17, -0.1, -0.06).multiplyScalar(libera)); A.lerp(new T.Vector3(-0.7, 0.3, 0.6), libera * 0.6).normalize(); metti(id); this.oggetti[id].o.visible = false; P.copy(p); A.copy(a);
    } else metti(id);
    if (id === 'moka') {
      const versa = becco ? liscio(t, 0.47, 0.52) * (1 - liscio(t, 0.74, 0.79)) : 0; this.caffe.scale.setScalar(0.72 + 0.28 * liscio(t, 0.5, 0.78)); this.caffe.position.y = -0.0005 + 0.0025 * liscio(t, 0.5, 0.78);
      if (becco && versa > 0) { const y1 = becco.y - 0.004, y0 = P.y; this.getto.visible = true; this.getto.scale.set(versa, Math.max(0.001, y1 - y0), versa); this.getto.position.set(-becco.x, (y0 + y1) / 2, becco.z); }
      if (t > 0.55) this.filo(P, 0.02, 0.35);
    }
    if (!fumo) return 0;
    const brace = P.clone().addScaledVector(A, id === 'canna' ? -0.155 : -0.123), tiro = liscio(t, 0.68, 0.85) * (1 - liscio(t, d.effetto - 0.12, d.effetto));
    if (t > 0.74) this.filo(brace, 0.006, 0.55);
    if (t > 0.72 && t < d.effetto + 0.1) { const e = 0.016 + 0.034 * tiro + 0.003 * Math.sin(t * 40); this.ardore.visible = true; this.ardore.position.copy(brace).y += 0.002; this.ardore.scale.set(e, e, 1); }
    if (punta && t > 0.56 && t < 0.92) { // la fiamma lecca la punta quando si tira
      const b = 1 + 0.16 * Math.sin(t * 71) + 0.1 * Math.sin(t * 117), su = liscio(t, 0.56, 0.61) * (1 - liscio(t, 0.87, 0.92)) * b, p = new T.Vector3(-punta.x, punta.y, punta.z);
      [[0.03, 0.07, 0.024], [0.02, 0.05, 0.019], [0.011, 0.028, 0.013], [0.012, 0.014, 0.003]].forEach(([l, h, y], i) => { const f = this.fiamma[i]; f.visible = true; f.scale.set(l * su, h * su, 1); f.position.set(p.x + Math.sin(t * 60 + i) * 0.0012, p.y + y * su, p.z + 0.001 * i); });
      this.luce.position.copy(p).add(new T.Vector3(0, 0.03, 0.02)); this.luce.intensity = 0.09 * su;
    }
    return tiro;
  }
  private filo(da: T.Vector3, largo: number, op: number) {
    this.fili.forEach((f, i) => { const k = (this.t * 0.9 + f.v) % 1, s = f.s; s.visible = true; s.position.set(da.x + f.x * largo + Math.sin(k * 7 + i) * 0.008 * k, da.y + 0.006 + k * 0.1, da.z); s.scale.setScalar(0.012 + k * 0.04); s.material.opacity = op * Math.min(1, k * 6) * (1 - k); s.material.rotation = i + k * 2; });
  }
}
const SU3 = new T.Vector3(0, 1, 0), UNO = new T.Vector3(1, 1, 1);
function contorno(o: T.Object3D) {
  const l: T.Mesh[] = []; o.traverse((x) => { if (x instanceof T.Mesh) l.push(x); }); const n = new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide });
  for (const m of l) { const g = m.geometry.clone(); g.computeBoundingBox(); const s = g.boundingBox!.getSize(new T.Vector3()); const k = new T.Mesh(g, n); k.scale.set(1 + 0.005 / Math.max(0.01, s.x), 1 + 0.005 / Math.max(0.01, s.y), 1 + 0.005 / Math.max(0.01, s.z)); m.add(k); }
}

