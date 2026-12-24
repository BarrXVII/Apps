import * as T from 'three';
import { Carne, type Anello } from './rig';
import { modello, type Mat } from './casa';
import type { IdSostanza } from './dati';
import { sfumo, type Texture } from './tex';
import { CANNUCCIA, GESTI, LU, LX, RIGHE, lungo, manoPer, presaCilindro, presaDueDita, presaPunta, presaVassoio, testa, type Presa } from './gesti';

type Cosa = IdSostanza | 'bricco' | 'accendino' | 'vassoio';
/** Come sta una mano: posto e giro davanti agli occhi, dita (prima, seconda, terza falange), pollice. */
interface Stato { p: [number, number, number]; r: [number, number, number]; d: [number, number, number]; i?: number; po: number; s?: number }
const PUGNO_D: [number, number, number] = [1.42, 1.75, 1.05];
const GUARDIA: Stato = { p: [0.235, -0.185, -0.43], r: [0.85, 0.5, -0.62], d: PUGNO_D, po: 1 };
const PARATA: Stato = { p: [0.1, -0.09, -0.4], r: [1.25, 0.3, -1.35], d: PUGNO_D, po: 1 };
const REGGI: Stato = { p: [0.27, -0.25, -0.52], r: [0.1, 0.25, 2.75], d: [0.35, 0.5, 0.4], po: 0.2 };
const GIU: Stato = { p: [0.36, -0.62, -0.4], r: [0.7, 0.2, -0.8], d: [0.6, 0.7, 0.4], po: 0.3 };

class Mano {
  g = new T.Group(); ossa: T.Bone[] = []; presa = new T.Group();
  p = new T.Vector3(...GIU.p); v = new T.Vector3(); r = new T.Vector3(...GIU.r); vr = new T.Vector3(); d = [0.6, 0.7, 0.4, 0]; po = 0.3; s = 1; meta: Stato = GIU; k = 190; presaOra: Presa | null = null; bersP = new T.Vector3(); bersQ = new T.Quaternion();
  constructor(tex: Texture, private sx: boolean) {
    const O: [number, [number, number, number]][] = [[-1, [0, 0, 0]], [0, [0, 0, 0]]];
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
  passo(dt: number, ox: number, oy: number, grande: number) {
    const m = this.meta, k = this.k, c = 2 * Math.sqrt(k) * 0.82;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v.x += (k * (m.p[0] - this.p.x) - c * this.v.x) * h; this.v.y += (k * (m.p[1] - this.p.y) - c * this.v.y) * h; this.v.z += (k * (m.p[2] - this.p.z) - c * this.v.z) * h; this.p.addScaledVector(this.v, h);
      this.vr.x += (k * (m.r[0] - this.r.x) - c * this.vr.x) * h; this.vr.y += (k * (m.r[1] - this.r.y) - c * this.vr.y) * h; this.vr.z += (k * (m.r[2] - this.r.z) - c * this.vr.z) * h; this.r.addScaledVector(this.vr, h);
    }
    const f = 1 - Math.exp(-dt * 22); for (let i = 0; i < 3; i++) this.d[i] += (m.d[i] - this.d[i]) * f; this.d[3] += ((m.i ?? 0) - this.d[3]) * f; this.po += (m.po - this.po) * f; this.s += ((m.s ?? 1) * grande - this.s) * (1 - Math.exp(-dt * 9));
    const x = this.sx ? -1 : 1, pr = this.presaOra;
    if (pr) { // la mano segue l'oggetto
      const b = this.bersP, q = this.bersQ; this.g.scale.set(x, 1, 1); this.g.position.set((b.x + ox) * x, b.y + oy, b.z); this.g.quaternion.set(q.x, q.y * x, q.z * x, q.w);
      for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) this.ossa[2 + f * 3 + j].rotation.set(-pr.dita[f][j], j ? 0 : pr.apri[f], 0);
      for (let j = 0; j < 3; j++) this.ossa[14 + j].rotation.set(pr.poll[j][0], pr.poll[j][1], 0); this.ossa[17].scale.setScalar(0.01); return;
    }
    this.g.position.set((this.p.x + ox) * x, this.p.y + oy - (this.s - 1) * 0.05, this.p.z); this.g.rotation.set(this.r.x, this.r.y * x, this.r.z * x); this.g.scale.set(this.s * x, this.s, this.s);
    for (let q = 0; q < 4; q++) for (let j = 0; j < 3; j++) { const dr = q < 2 ? 1 - this.d[3] * (j ? 0.8 : 0.45) : 1; this.ossa[2 + q * 3 + j].rotation.set(-this.d[j] * dr * (1 + q * 0.03), j ? 0 : (1.5 - q) * 0.05 * (1.2 - Math.min(1.2, this.d[0])), 0); }
    this.ossa[17].scale.setScalar(Math.max(0.01, T.MathUtils.clamp((this.d[0] - 0.95) * 2.4, 0, 1)));
    // pollice: aperto di lato oppure chiuso sopra le dita
    const o = this.po; this.ossa[14].rotation.set(-0.25 - o * 0.72, 0.75 - o * 0.72, 0); this.ossa[15].rotation.set(-0.1 + o * 0.1, 0.05 - o * 0.95, 0); this.ossa[16].rotation.set(-0.1 + o * 0.1, -0.1 - o * 0.6, 0);
  }
}

export class Mani {
  scena = new T.Scene(); cam = new T.PerspectiveCamera(62, 1, 0.01, 5);
  dx: Mano; sx: Mano; private oggetti = {} as Record<Cosa, { o: T.Object3D; pr: Presa; m: Mano }>; private brace: T.Mesh[] = []; private righe: T.Mesh[][] = [[], []]; private fiamma: T.Sprite[] = []; private ardore!: T.Sprite; private luce = new T.PointLight(0xffa040, 0, 0.8, 1.4); private fili: { s: T.Sprite; v: number; x: number }[] = []; private getto: T.Mesh; private caffe!: T.Object3D; private morsi: T.Object3D[] = []; private labbra: Partial<Record<IdSostanza, T.Object3D>> = {};
  gesto: { id: IdSostanza; t: number; fatto: boolean } | null = null;
  pugno: { t: number; destro: boolean; carico: boolean; colpito: boolean; dur: number } | null = null;
  parata = false; reggo = false; via = false; private ultimoDx = false; private t = 0; private chiave: T.DirectionalLight; private bordo: T.DirectionalLight; private amb: T.HemisphereLight;
  suEffetto: (id: IdSostanza) => void = () => {}; suGesto: (id: IdSostanza, fase: number) => void = () => {}; suColpo: (carico: boolean) => void = () => {};
  constructor(tex: Texture, mat: Record<Mat, T.Material>) {
    this.dx = new Mano(tex, false); this.sx = new Mano(tex, true); this.scena.add(this.dx.g, this.sx.g);
    this.amb = new T.HemisphereLight(0xa8623c, 0x4a1410, 1.15); this.chiave = new T.DirectionalLight(0xffc07a, 2.5); this.chiave.position.set(-0.6, 1.3, 0.35); this.bordo = new T.DirectionalLight(0xc02a10, 1.3); this.bordo.position.set(1, -0.7, 0.4);
    this.scena.add(this.amb, this.chiave, this.bordo);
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
      attacca('moka', this.dx, presaCilindro(0.036, 0.062), g, () => { pezzo(g, cil(0.042, 0.041, 0.008, 9), lam(0xb3120c), 0, -0.004); this.caffe = pezzo(g, cil(0.034, 0.034, 0.002, 9), piena(0x1c0a05), 0, 0.001); });
    }
    { // moka: origine sul beccuccio, manico nella mano
      const g = new T.Group(), b = modello('moka', mat); b.children.length = 3; b.scale.setScalar(0.72); b.position.set(0.055, -0.135, 0); g.add(b);
      const be = pezzo(g, new T.ConeGeometry(0.016, 0.04, 4), mat.metallo, 0.008, -0.006); be.rotation.z = 0.85; pezzo(g, cil(0.007, 0.007, 0.012), mat.nero, 0.055, 0.03); pezzo(g, new T.BoxGeometry(0.018, 0.088, 0.02), mat.nero, 0.143, -0.058); pezzo(g, new T.BoxGeometry(0.05, 0.014, 0.018), mat.nero, 0.122, -0.017);
      const pr = presaCilindro(0.012, 0), c = new T.Vector3().setFromMatrixPosition(pr.m), su = new T.Vector3(-Math.cos(0.55), 0, -Math.sin(0.55)), verso = new T.Vector3(0, 0.72, 0.69), z0 = verso.addScaledVector(su, -verso.dot(su)).normalize(), z = verso.clone().cross(su);
      pr.m.makeBasis(z0, su, z).setPosition(c.addScaledVector(verso, -0.143).addScaledVector(su, 0.055)); attacca('bricco', this.sx, pr, g);
    }
    // sigaretta e canna: origine sul filtro, brace dall'altra parte
    const fumo = (r1: number, r2: number, l: number, carta: number, filtro: number) => { const g = new T.Group(), lf = l * 0.27; pezzo(g, cil(r1, r1, lf), lam(filtro), 0, -lf / 2); pezzo(g, cil(r1, r2, l - lf), lam(carta), 0, -lf - (l - lf) / 2); return { g, l, r: r2 }; };
    const conBrace = (f: { l: number; r: number }) => (g: T.Object3D) => { pezzo(g, cil(f.r * 1.04, f.r * 0.98, 0.006), lam(0x4a4440), 0, -f.l + 0.002); this.brace.push(pezzo(g, cil(f.r * 0.98, f.r * 0.7, 0.007), new T.MeshBasicMaterial(), 0, -f.l - 0.004)); };
    const sig = fumo(0.0062, 0.0062, 0.118, 0xf0ebe0, 0xc58a45), can = fumo(0.0062, 0.0112, 0.15, 0xd8cba8, 0xb99a62); attacca('sigaretta', this.dx, presaDueDita(0.0062, 0.046), sig.g, conBrace(sig)); attacca('canna', this.dx, presaPunta(0.0075, 0.045, 0.75), can.g, conBrace(can));
    for (const id of ['sigaretta', 'canna'] as const) { const c = this.oggetti[id].o.children[0].clone(true); c.visible = false; this.scena.add(c); this.labbra[id] = c; }
    { const g = new T.Group(); pezzo(g, new T.BoxGeometry(0.022, 0.09, 0.015), lam(0xb3120c), 0, -0.06); pezzo(g, new T.BoxGeometry(0.021, 0.015, 0.014), mat.metallo, 0, -0.0075); attacca('accendino', this.sx, presaCilindro(0.0105, 0.078), g); }
    { // fungo: si comincia dalla cappella
      const g = new T.Group(); const cap = new T.Group(), gam = new T.Group(); pezzo(cap, new T.SphereGeometry(0.036, 7, 4, 0, 7, 0, Math.PI / 2), mat.arancio, 0, -0.034); pezzo(cap, cil(0.036, 0.012, 0.008), mat.panna, 0, -0.038); for (let i = 0; i < 5; i++) pezzo(cap, new T.IcosahedronGeometry(0.0055, 0), mat.panna, Math.cos(i * 1.26) * 0.023, -0.01, Math.sin(i * 1.26) * 0.023); pezzo(gam, cil(0.0085, 0.013, 0.07), mat.panna, 0, -0.07); g.add(cap, gam); this.morsi = [cap, gam]; attacca('funghi', this.dx, presaPunta(0.0115, 0.085, 0.3), g);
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
  get libera() { return !this.gesto && !this.pugno && !this.via; }
  usa(id: IdSostanza) { this.gesto = { id, t: 0, fatto: false }; for (const m of this.morsi) m.visible = true; for (const l of this.righe) for (const o of l) o.visible = true; }
  tira(carico: boolean, raffica: boolean) { this.ultimoDx = carico ? true : !this.ultimoDx; this.pugno = { t: 0, destro: this.ultimoDx, carico, colpito: false, dur: (carico ? 0.62 : 0.34) / (raffica ? 1.55 : 1) }; }

  aggiorna(dt: number, passo: number, corsa: number, scossa: number, grande: number, tono: T.Color) {
    this.t += dt; const { dx, sx } = this; this.chiave.color.copy(tono);
    let D = this.via ? GIU : this.parata ? PARATA : this.reggo ? REGGI : GUARDIA, S = D; dx.k = sx.k = 150;
    for (const k in this.oggetti) this.oggetti[k as Cosa].o.visible = false; dx.presaOra = sx.presaOra = null; this.cam.rotation.x = 0; for (const k in this.labbra) this.labbra[k as IdSostanza]!.visible = false; let tira = 0;
    this.ardore.visible = false; for (const f of this.fiamma) f.visible = false; for (const f of this.fili) f.s.visible = false; this.getto.visible = false; this.luce.intensity = 0;
    if (this.gesto) {
      const g = this.gesto, d = GESTI[g.id], prima = g.t; g.t += dt; const passa = (q: number) => prima <= q && g.t > q;
      if (passa(d.avvio)) this.suGesto(g.id, 0); if (passa(d.uso)) this.suGesto(g.id, 1);
      D = S = GIU; dx.k = sx.k = 620; if (g.t > 0.12 && g.t < d.dur) tira = this.recita(g.id, g.t); const ls = T.MathUtils.smoothstep; this.cam.rotation.x = -d.occhio * ls(g.t, 0.05, 0.42) * (1 - ls(g.t, d.dur - 0.4, d.dur - 0.02));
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
    const e = 1 + 0.5 * Math.sin(this.t * 9); for (const b of this.brace) (b.material as T.MeshBasicMaterial).color.setRGB(1.5 * e + tira * 2.6, 0.32 * e + tira * 1.1, 0.06 + tira * 0.25);
  }
  /** Mette gli oggetti al loro posto e ci porta le mani. Restituisce quanto si sta tirando (0-1). */
  private recita(id: IdSostanza, t: number) {
    const d = GESTI[id], fumo = id === 'sigaretta' || id === 'canna', P = new T.Vector3(), A = new T.Vector3(), G = new T.Vector3(), cl = T.MathUtils.clamp, liscio = T.MathUtils.smoothstep;
    const metti = (c: Cosa) => { const q = this.oggetti[c]; q.o.visible = true; q.m.presaOra = q.pr; manoPer(q.pr, P, A, G, q.m.bersP, q.m.bersQ); };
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
    if (id === 'whisky' && t > 0.68 && t < 1.3) { const s = Math.sin((t - 0.68) * 2 * Math.PI / 0.17); A.y += s * 0.035; A.normalize(); P.z -= Math.max(0, s) * 0.004; }
    if (agg > 0) { const a = naso.clone().sub(riga).normalize(), p = riga.clone().addScaledVector(a, CANNUCCIA); if (t > 0.55 && t < 1.42) p.y += Math.sin(t * 90) * 0.0006; P.lerp(p, agg); A.lerp(a, agg).normalize(); }
    if (id === 'funghi') { this.morsi[0].visible = t < 0.6; this.morsi[1].visible = t < 0.86; }
    const libera = fumo ? liscio(t, 0.42, 0.58) * (1 - liscio(t, d.effetto - 0.22, d.effetto - 0.06)) : 0;
    if (libera > 0) { // resta tra le labbra, la mano si scansa e poi torna a prenderla
      const b = this.labbra[id]!, a = A.clone(), p = P.clone(); A.y += 0.02 * Math.sin(t * 13); A.normalize(); b.visible = true; b.position.copy(P); b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), A);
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
function contorno(o: T.Object3D) {
  const l: T.Mesh[] = []; o.traverse((x) => { if (x instanceof T.Mesh) l.push(x); }); const n = new T.MeshBasicMaterial({ color: 0x080302, side: T.BackSide });
  for (const m of l) { const g = m.geometry.clone(); g.computeBoundingBox(); const s = g.boundingBox!.getSize(new T.Vector3()); const k = new T.Mesh(g, n); k.scale.set(1 + 0.005 / Math.max(0.01, s.x), 1 + 0.005 / Math.max(0.01, s.y), 1 + 0.005 / Math.max(0.01, s.z)); m.add(k); }
}
