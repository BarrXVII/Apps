import * as T from 'three';
import { R, mondo, strato, CASA, MOBILE, PEZZO, BAMBOLA, FORI, v3, q4 } from './fisica';
import { caso, type Texture } from './tex';
import { facce } from './poli';
import type { Specie } from './dati';
import type { Look } from './gente';
import { MASSE, distanzaCapsula, raggioCapsula, type Bersaglio, type Punto } from './bersagli';
import { moncone, budella, squarcio, type Tinta } from './sangue';

export type Peso = [number, number][];
type PesoF = Peso | ((x: number, z: number) => Peso);
export interface Anello { c: [number, number, number]; rx: number; rz: number; col: number; w: PesoF; gira?: number; frange?: number }

/** Costruisce pelle continua ad anelli: ogni vertice sa a quali ossa appartiene. */
export class Carne {
  private p: number[] = []; private c: number[] = []; private u: number[] = []; private si: number[] = []; private sw: number[] = []; private out: number[] = [];
  anelli(an: Anello[], n = 6, o: { m?: T.Matrix4; su?: boolean; giu?: boolean; varia?: number } = {}) {
    const m = o.m ?? new T.Matrix4(), varia = o.varia ?? 0.1;
    const ring = an.map((a) => Array.from({ length: n }, (_, i) => {
      const t = ((i + (a.gira ?? 0.5)) / n) * Math.PI * 2, f = 1 + (a.frange ? (caso() - 0.5) * a.frange : 0);
      const x = Math.cos(t) * a.rx * f, z = Math.sin(t) * a.rz * f;
      const dy = a.frange ? (caso() - 0.5) * a.frange * 0.25 : 0;
      return { v: new T.Vector3(a.c[0] + x, a.c[1] + dy, a.c[2] + z).applyMatrix4(m), w: typeof a.w === 'function' ? a.w(a.c[0] + x, a.c[2] + z) : a.w, d: new T.Vector3(x, 0, z).normalize().transformDirection(m), u: (i / n) * 2 * (a.rx + a.rz) * 1.6 };
    }));
    const cen = an.map((a) => new T.Vector3(...a.c).applyMatrix4(m));
    type P = (typeof ring)[0][0];
    const tri = (a: P, b: P, c: P, col: [number, number, number], dentro: T.Vector3) => {
      const no = b.v.clone().sub(a.v).cross(c.v.clone().sub(a.v)); const ce = a.v.clone().add(b.v).add(c.v).divideScalar(3).sub(dentro);
      const l = no.dot(ce) >= 0 ? [a, b, c] : [a, c, b]; const cl = no.dot(ce) >= 0 ? col : [col[0], col[2], col[1]];
      const k = 1 + (caso() - 0.5) * 2 * varia;
      l.forEach((q, i) => {
        const h = new T.Color(cl[i]); this.p.push(q.v.x, q.v.y, q.v.z); this.c.push(h.r * k, h.g * k, h.b * k); this.u.push(q.u, q.v.y - q.v.z); this.out.push(q.d.x, q.d.y, q.d.z);
        for (let j = 0; j < 4; j++) { this.si.push(q.w[j]?.[0] ?? 0); this.sw.push(q.w[j]?.[1] ?? 0); }
      });
    };
    for (let r = 0; r < an.length - 1; r++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, d = cen[r].clone().add(cen[r + 1]).multiplyScalar(0.5), A = an[r].col;
      tri(ring[r][i], ring[r][j], ring[r + 1][i], [A, A, A], d); tri(ring[r][j], ring[r + 1][j], ring[r + 1][i], [A, A, A], d);
    }
    const tappo = (r: number, verso: T.Vector3) => { const c: P = { v: cen[r].clone(), w: ring[r][0].w, d: verso, u: 0 }; for (let i = 0; i < n; i++) tri(ring[r][i], ring[r][(i + 1) % n], c, [an[r].col, an[r].col, an[r].col], cen[r].clone().addScaledVector(verso, -1)); };
    const asse = (a: number, b: number) => cen[a].clone().sub(cen[b]).normalize();
    if (o.su !== false) tappo(0, asse(0, 1)); if (o.giu !== false) tappo(an.length - 1, asse(an.length - 1, an.length - 2));
    return this;
  }
  /** `gonfia` > 0: stessa forma un po' più grande, serve per il contorno nero. */
  geo(gonfia = 0) {
    const g = new T.BufferGeometry(); const p = gonfia ? this.p.map((v, i) => v + this.out[i] * gonfia) : this.p;
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4)); g.computeVertexNormals();
    return g;
  }
}

export const O = { bacino: 0, petto: 1, testa: 2, brL: 3, avL: 4, maL: 5, brR: 6, avR: 7, maR: 8, coL: 9, stL: 10, coR: 11, stR: 12 };
export type Osso = keyof typeof O;
export type Posa = Partial<Record<Osso, [number, number, number]>> & { giu?: number; avanti?: number };
const PADRE = [-1, 0, 1, 1, 3, 4, 1, 6, 7, 0, 9, 0, 11];
const sotto = (o: number) => PADRE.map((_, i) => i).filter((i) => { for (let k = i; k >= 0; k = PADRE[k]) if (k === o) return true; return false; });
/** Quanto si piega ogni giuntura: avanti e indietro (x), torsione (y), di lato (z). In radianti, rispetto all'osso che la regge. */
const PIEGA: Record<number, [number, number, number, number, number, number]> = { 1: [-0.42, 1.05, -0.6, 0.6, -0.45, 0.45], 2: [-0.75, 0.8, -1.1, 1.1, -0.55, 0.55], 3: [-2.9, 0.9, -1.2, 1.2, -0.45, 2.4], 6: [-2.9, 0.9, -1.2, 1.2, -2.4, 0.45], 9: [-2.1, 0.32, -0.6, 0.6, -0.3, 0.85], 11: [-2.1, 0.32, -0.6, 0.6, -0.85, 0.3] };
/** Quanta fatica fa un urto a far girare ogni osso, per un corpo di 75 chili alto uno e settantacinque. */
const FATICA: Record<number, number> = { 1: 4.2, 2: 0.26, 3: 0.34, 4: 0.2, 6: 0.34, 7: 0.2, 9: 1.9, 10: 0.55, 11: 1.9, 12: 0.55 };
const LONTANO = (a: number, b: number) => { const via = (x: number) => { const l = [x]; while (PADRE[x] >= 0) l.push((x = PADRE[x])); return l; }, A = via(a), B = via(b), i = A.findIndex((x) => B.includes(x)); return i + B.indexOf(A[i]); };
const NOME_OSSO = Object.keys(O) as Osso[];
const fuori = (x: number, a: number, b: number) => (x < a ? x - a : x > b ? x - b : 0);
/** Da giro a vettore: asse per angolo. */
const giroV = (q: T.Quaternion, o: T.Vector3) => { const s = Math.sqrt(Math.max(0, 1 - q.w * q.w)); return o.set(q.x, q.y, q.z).multiplyScalar(s < 1e-4 ? 2 : (2 * Math.acos(Math.min(1, q.w))) / s); };

interface Taglia { s: number; spalle: number; anche: number; vita: number; prof: number; br: number; ga: number; lb: number; lg: number; dita: number; collo: number }
interface Pezzetto { o: number; c: T.Vector3; forma: 'cap' | 'box' | 'ball'; r: number; h: number; peso: number }

export class Corpo {
  radice = new T.Group(); ossa: T.Bone[] = []; mesh!: T.SkinnedMesh; mat!: T.MeshLambertMaterial;
  private bind: T.Vector3[] = []; private pezzi: Pezzetto[] = []; private ragazzi: (R.RigidBody | undefined)[] = []; private giunti = new Map<number, R.ImpulseJoint>();
  /** ossa staccate dal corpo: vanno per conto loro, con la loro fisica */
  tagliati = new Set<number>(); private via = new Set<number>(); private sc = PADRE.map(() => new T.Vector3()); private vsc = PADRE.map(() => new T.Vector3()); private prima = new T.Vector3(); private velPrima = new T.Vector3(); private squarci = 0;
  private cur: T.Vector3[] = []; private salva: T.Quaternion[] | null = null; private salvaY = 0; private mescola = 0; private durata = 1;
  bersagli: Bersaglio[] = [];
  giu = 0; avanti = 0; floscio = false; t: Taglia; altezza = 1.75;
  scossa = new T.Vector3(); private vScossa = new T.Vector3();
  extra: Record<string, T.Object3D> = {};

  constructor(public specie: Specie, _tex: Texture, public massa: number, variante = 0, look?: Look) {
    this.t = look ? { ...TAGLIE.gente, s: look.s, spalle: look.spalle, vita: look.pancia, prof: 0.55 + look.pancia * 0.5, br: 0.75 + (look.spalle - 0.17) * 4, ga: 0.85 + look.pancia * 0.22 } : TAGLIE[specie]; const t = this.t, s = t.s;
    const anca = 0.92 * t.lg * s, bac = anca + 0.04 * s, spa = bac + 0.46 * s, gom = spa - 0.3 * t.lb * s, pol = gom - 0.27 * t.lb * s, gin = anca - 0.43 * t.lg * s;
    const X = t.spalle * s, xa = 0.1 * s * t.anche;
    this.altezza = bac + 0.82 * s;
    const P: [number, number, number][] = [[0, bac, 0], [0, bac + 0.17 * s, 0], [0, bac + (0.53 + t.collo) * s, 0], [X, spa, 0], [X + 0.02 * s, gom, 0], [X + 0.03 * s, pol, 0], [-X, spa, 0], [-X - 0.02 * s, gom, 0], [-X - 0.03 * s, pol, 0], [xa, anca, 0], [xa * 1.05, gin, 0], [-xa, anca, 0], [-xa * 1.05, gin, 0]];
    this.bind = P.map((p) => new T.Vector3(...p));
    this.ossa = P.map((_, i) => { const b = new T.Bone(); b.position.copy(this.bind[i]); if (PADRE[i] >= 0) b.position.sub(this.bind[PADRE[i]]); return b; });
    this.ossa.forEach((b, i) => (PADRE[i] >= 0 ? this.ossa[PADRE[i]] : this.radice).add(b));
    this.cur = P.map(() => new T.Vector3());
    const carne = new Carne(); vesti(carne, this, specie, variante, look, { bac, spa, gom, pol, gin, anca, X, xa });
    this.mat = facce(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: specie === 'fantasma' }), { bordo: 0.08 });
    this.mat.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
    if (specie === 'fantasma') { this.mat.emissive.set(0x9adfe4); this.mat.emissiveIntensity = 1; }
    if (specie === 'ladro' || specie === 'gente') this.mat.emissive.set(0xa08060); if (specie === 'diavolo') this.mat.emissive.set(0x7a2a20); if (specie === 'alieno') this.mat.emissive.set(0x55806a); if (specie === 'bigfoot') this.mat.emissive.set(0xffd8b8);
    this.mesh = new T.SkinnedMesh(carne.geo(), this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.radice.add(this.mesh); this.radice.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(this.ossa));
    const med = (a: number, b: number) => (a + b) / 2, r = 0.055 * s * t.br, rg = 0.075 * s * t.ga;
    const cap = (o: number, y0: number, y1: number, rr: number, peso: number, x: number): Pezzetto => ({ o, c: new T.Vector3(x, med(y0, y1), 0).sub(this.bind[o]), forma: 'cap', r: rr, h: Math.max(0.02, Math.abs(y0 - y1) / 2 - rr * 0.6), peso });
    this.pezzi = [
      { o: 0, c: new T.Vector3(0, 0.05 * s, 0), forma: 'box', r: 0.13 * s * t.vita, h: 0.11 * s, peso: MASSE[0] }, { o: 1, c: new T.Vector3(0, 0.17 * s, 0), forma: 'box', r: 0.15 * s * t.vita, h: 0.16 * s, peso: MASSE[1] }, { o: 2, c: new T.Vector3(0, 0.13 * s, 0), forma: 'ball', r: 0.115 * s, h: 0, peso: MASSE[2] },
      cap(3, spa, gom, r, MASSE[3], X), cap(4, gom, pol - 0.12 * s, r * 0.85, MASSE[4], X + 0.02 * s), cap(6, spa, gom, r, MASSE[6], -X), cap(7, gom, pol - 0.12 * s, r * 0.85, MASSE[7], -X - 0.02 * s),
      cap(9, anca, gin, rg, MASSE[9], xa), cap(10, gin, 0.02, rg * 0.8, MASSE[10], xa), cap(11, anca, gin, rg, MASSE[11], -xa), cap(12, gin, 0.02, rg * 0.8, MASSE[12], -xa)];
    // hitbox: seguono la sagoma, busto largo e piatto compreso
    const Y = new T.Vector3(0, 1, 0), LA = new T.Vector3(1, 0, 0), AV = new T.Vector3(0, 0, 1), q = (o: number, dove: Punto, x: number, y: number, z: number, rr: number, h: number, a = Y): void => { this.bersagli.push({ o, dove, c: new T.Vector3(x, y, z).sub(this.bind[o]), a, r: rr, h: Math.max(0, h) }); };
    const fetta = (o: number, dove: Punto, y: number, largo: number, rr: number) => q(o, dove, 0, bac + y * s, 0, rr * s, largo * s - rr * s, LA);
    fetta(0, 'bacino', 0, 0.155 * t.vita, 0.108 * t.prof); fetta(0, 'pancia', 0.13, 0.135 * t.vita, 0.1 * t.prof); fetta(1, 'petto', 0.27, 0.148 * t.vita, 0.108 * t.prof); fetta(1, 'petto', 0.41, t.spalle * 0.95, 0.098 * t.prof);
    const te = this.bind[2].y; q(2, 'gola', 0, te + 0.005 * s, 0, 0.052 * s, 0.03 * s); q(2, 'mento', 0, te + 0.055 * s, 0.045 * s, 0.058 * s, 0.02 * s, LA); q(2, 'testa', 0, te + 0.145 * s, 0.005 * s, 0.112 * s, 0.02 * s);
    for (const [l, b, a, c, st] of [[1, 3, 4, 9, 10], [-1, 6, 7, 11, 12]]) {
      const lu = (o: number, dove: Punto, x: number, y0: number, y1: number, rr: number) => q(o, dove, x, med(y0, y1), 0, rr, Math.abs(y0 - y1) / 2 - rr * 0.5);
      lu(b, 'braccio', l * (X + 0.01 * s), spa, gom, r * 1.05); lu(a, 'avambraccio', l * (X + 0.02 * s), gom, pol, r * 0.92); q(a, 'mano', l * (X + 0.03 * s), pol - 0.08 * s, 0, 0.045 * s * Math.max(1, t.br * 0.9), 0.04 * s);
      lu(c, 'coscia', l * xa, anca, gin + 0.05 * s, rg * 1.02); q(st, 'ginocchio', l * xa, gin, 0.01 * s, rg * 0.86, 0.01 * s); lu(st, 'stinco', l * xa, gin - 0.06 * s, 0.1 * s, rg * 0.72); q(st, 'piede', l * xa, 0.045 * s, 0.055 * s, 0.05 * s, 0.075 * s, AV); }
  }

  /** Va verso la posa con un po' di inerzia; `k` alto = scatto secco. */
  verso(p: Posa, dt: number, k = 12) {
    const f = 1 - Math.exp(-k * dt);
    for (const n in O) { const i = O[n as Osso], t = p[n as Osso]; const c = this.cur[i]; c.x += ((t?.[0] ?? 0) - c.x) * f; c.y += ((t?.[1] ?? 0) - c.y) * f; c.z += ((t?.[2] ?? 0) - c.z) * f; }
    this.giu += ((p.giu ?? 0) - this.giu) * f; this.avanti += ((p.avanti ?? 0) - this.avanti) * f;
  }
  colpo(x: number, y: number, z: number) { this.vScossa.add(new T.Vector3(x, y, z)); }
  /** Botta su un osso solo: scatta lui, e chi lo regge gli va un po' dietro. */
  colpoOsso(o: number, x: number, y: number, z: number) { for (let i = o, k = 1; i > 0 && k > 0.15; i = PADRE[i], k *= 0.45) this.vsc[i].add(new T.Vector3(x, y, z).multiplyScalar(k)); }
  /** Spinta vera (N·s) in un punto preciso: ogni giuntura gira quanto dice la leva, e chi sta sopra se la tira dietro. */
  urto(o: number, p: T.Vector3, J: T.Vector3) {
    const k = 1 / ((this.massa / 75) * this.t.s * this.t.s), g = new T.Vector3(), w = new T.Vector3(), q = new T.Quaternion(); this.radice.updateMatrixWorld(true);
    for (let i = o; i > 0; i = PADRE[i]) { if (!FATICA[i] || this.tagliati.has(i)) continue; this.ossa[i].getWorldPosition(g); w.subVectors(p, g).cross(J).multiplyScalar(k / FATICA[i]); this.ossa[PADRE[i]].getWorldQuaternion(q).invert(); this.vsc[i].add(w.applyQuaternion(q).clampLength(0, i === 1 ? 9 : 17)); }
  }
  private inerzia(dt: number) {
    if (dt <= 0) return; const v = this.radice.position.clone().sub(this.prima).divideScalar(dt); this.prima.copy(this.radice.position); if (v.length() > 14) v.set(0, 0, 0);
    const a = v.clone().sub(this.velPrima).applyAxisAngle(new T.Vector3(0, 1, 0), -this.radice.rotation.y).clampLength(0, 3); this.velPrima.copy(v);
    for (const [o, k] of [[2, 0.5], [3, 1.1], [4, 0.9], [6, 1.1], [7, 0.9]]) { this.vsc[o].x += a.z * k; this.vsc[o].z -= a.x * k * 0.6; }
    for (let i = 1; i < 13; i++) { const c = this.sc[i], w = this.vsc[i], molle = i > 2; w.addScaledVector(c, -(molle ? 130 : 190) * dt).multiplyScalar(Math.exp(-(molle ? 7 : 11) * dt)); c.addScaledVector(w, dt).clampLength(0, 1.1); }
  }
  anima(dt: number) {
    this.inerzia(Math.min(dt, 0.04));
    this.vScossa.addScaledVector(this.scossa, -190 * dt); this.vScossa.multiplyScalar(Math.exp(-11 * dt)); this.scossa.addScaledVector(this.vScossa, dt);
    const e = new T.Euler(), q = new T.Quaternion(), m = this.mescola > 0 && this.salva ? T.MathUtils.smootherstep(this.mescola, 0, 1) : 0;
    for (let i = 0; i < this.ossa.length; i++) {
      const c = this.cur[i], s = i === 1 ? 1 : i === 2 ? 1.5 : i === 3 || i === 6 ? 0.7 : 0;
      const z = this.sc[i]; e.set(c.x + this.scossa.x * s + z.x, c.y + this.scossa.y * s + z.y, c.z + this.scossa.z * s + z.z, 'YXZ'); q.setFromEuler(e);
      if (m > 0) this.ossa[i].quaternion.slerpQuaternions(q, this.salva![i], m); else this.ossa[i].quaternion.copy(q);
    }
    const y = this.bind[0].y - this.giu * this.t.s; this.ossa[0].position.set(0, T.MathUtils.lerp(y, this.salvaY, m), this.avanti * this.t.s * (1 - m));
    if (this.mescola > 0) this.mescola -= dt / this.durata; this.seguiTagliati();
  }
  puntoOsso(o: Osso, v = new T.Vector3()) { return this.ossa[O[o]].getWorldPosition(v); }

  // ---------- bambola di pezza ----------
  affloscia(vel: T.Vector3, su: number, colpito = 1, punto?: T.Vector3) {
    if (this.floscio) return this.spingi(vel, su, colpito, punto);
    this.radice.updateMatrixWorld(true); this.floscio = true; this.tono = 0.3; this.tonoG = '';
    this.pezzi.forEach((p, i) => { if (!this.tagliati.has(p.o)) this.ragazzi[i] = this.solido(p, vel, su); });
    for (const p of this.pezzi) if (!this.tagliati.has(p.o)) this.lega(p);
    this.spingi(vel, su, colpito, punto);
  }
  private idx(o: number) { return this.pezzi.findIndex((p) => p.o === o); }
  private solido(p: Pezzetto, vel: T.Vector3, su: number) {
    const wq = new T.Quaternion(), b = this.ossa[p.o], wp = b.getWorldPosition(new T.Vector3()); b.getWorldQuaternion(wq); const c = p.c.clone().applyQuaternion(wq).add(wp); c.y = Math.max(c.y, p.r + 0.02);
    const braccio = p.o >= 3 && p.o <= 8, k = 0.75 + caso() * 0.35;
    const corpo = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setRotation(wq).setLinvel(vel.x * k, vel.y * k + su * (0.8 + caso() * 0.4), vel.z * k)
      .setLinearDamping(0.05).setAngularDamping(p.o === 2 ? 4 : braccio ? 1.6 : 2.2).setCcdEnabled(true));
    const cd = p.forma === 'box' ? R.ColliderDesc.cuboid(p.r, p.h, p.r * 0.68) : p.forma === 'ball' ? R.ColliderDesc.ball(p.r) : R.ColliderDesc.capsule(p.h, p.r);
    mondo.createCollider(cd.setMass(p.peso * this.massa).setFriction(0.75).setRestitution(0.1).setCollisionGroups(strato(BAMBOLA, CASA | MOBILE | PEZZO | FORI)), corpo);
    return corpo;
  }
  private lega(p: Pezzetto) {
    const pa = PADRE[p.o]; if (pa < 0) return; const a = this.pezzi[this.idx(pa)], A = this.ragazzi[this.idx(pa)], B = this.ragazzi[this.idx(p.o)]; if (!A || !B) return;
    const giunto = this.bind[p.o], a1 = giunto.clone().sub(this.bind[pa]).sub(a.c), a2 = p.c.clone().negate(); let g: R.ImpulseJoint;
    if (p.o === 4 || p.o === 7 || p.o === 10 || p.o === 12) { const j = R.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 }); j.limitsEnabled = true; j.limits = p.o < 9 ? [-2.5, 0.02] : [-0.02, 2.4]; g = mondo.createImpulseJoint(j, A, B, true); }
    else g = mondo.createImpulseJoint(R.JointData.spherical(a1, a2), A, B, true);
    g.setContactsEnabled(false); this.giunti.set(p.o, g);
  }
  /** Collo, schiena, spalle e anche non girano oltre il possibile: ogni asse ha il suo limite e chi esagera viene riportato indietro. */
  limiti(dt: number) {
    if (!this.floscio || dt <= 0) return; const v = new T.Vector3(), e = new T.Vector3(), qa = new T.Quaternion();
    for (const p of this.pezzi) { const L = PIEGA[p.o]; if (!L || this.tagliati.has(p.o)) continue; const A = this.ragazzi[this.idx(PADRE[p.o])], B = this.ragazzi[this.idx(p.o)]; if (!A || !B || B.isSleeping()) continue;
      const rel = this.relativo(A, B, qa); giroV(rel, v); e.set(fuori(v.x, L[0], L[1]), fuori(v.y, L[2], L[3]), fuori(v.z, L[4], L[5])); const an = e.length(); if (an < 1e-3) continue; e.divideScalar(an).applyQuaternion(qa);
      // coppia uguale e contraria: ferma il movimento e riporta indietro piano, senza regalare energia
      const w = B.angvel(), wa = A.angvel(), g = (w.x - wa.x) * e.x + (w.y - wa.y) * e.y + (w.z - wa.z) * e.z, m = this.inerziaDi(p.o), n = this.inerziaDi(PADRE[p.o]), d = Math.max(-14, Math.min(0, -Math.min(2.5, an * 5) - g)) * 0.7 * ((m * n) / (m + n)); if (!d) continue; e.multiplyScalar(d); B.applyTorqueImpulse(e, true); A.applyTorqueImpulse(e.negate(), true); }
  }
  private inerziaDi(o: number) { const p = this.pezzi[this.idx(o)], l = p.r + p.h; return p.peso * this.massa * (p.r * p.r * 0.3 + (l * l) / 4); }
  private relativo(A: R.RigidBody, B: R.RigidBody, qa: T.Quaternion) { const q = q4(B.rotation()).premultiply(q4(A.rotation(), qa).clone().invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); return q; }

  // ---------- smembramento ----------
  raggioTaglio(o: number) { const t = this.t, b = 0.055 * t.s * t.br, g = 0.075 * t.s * t.ga; return o === 1 ? 0.13 * t.s * t.vita : o === 2 ? 0.058 * t.s * Math.max(0.9, t.vita * 0.9) : o === 3 || o === 6 ? b * 1.15 : o === 4 || o === 7 ? b * 0.92 : o === 9 || o === 11 ? g * 1.15 : g * 0.82; }
  /** Stacca l'arto che comincia da quest'osso: pelle divisa in due, due monconi, e il pezzo se ne va con la sua fisica. */
  stacca(o: number, vel: T.Vector3, su: number, t: Tinta) {
    if (o < 1 || o === 5 || o === 8 || this.tagliati.has(o)) return false; const tutti = sotto(o), ossa = tutti.filter((i) => !this.tagliati.has(i)); this.radice.updateMatrixWorld(true);
    if (this.floscio) { const g = this.giunti.get(o); if (g) { mondo.removeImpulseJoint(g, true); this.giunti.delete(o); } }
    else { const l = this.pezzi.filter((p) => ossa.includes(p.o)); for (const p of l) this.ragazzi[this.idx(p.o)] = this.solido(p, vel, su); for (const p of l) if (p.o !== o) this.lega(p); }
    const B = this.ragazzi[this.idx(o)]; if (B) { B.setLinvel({ x: vel.x, y: vel.y + su, z: vel.z }, true); B.setAngvel({ x: (caso() - 0.5) * 22, y: (caso() - 0.5) * 14, z: (caso() - 0.5) * 22 }, true); }
    // ogni triangolo finisce tutto da una parte o tutto dall'altra
    const g = this.mesh.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), dentro = new Set(tutti);
    for (let i = 0; i < si.count; i += 3) {
      let k = 0; for (let j = i; j < i + 3; j++) for (let c = 0; c < 4; c++) if (dentro.has(si.getComponent(j, c))) k += sw.getComponent(j, c); const suo = k > 1.5;
      if (k < 1e-4 || k > 2.9999) continue;
      for (let j = i; j < i + 3; j++) { let tot = 0; for (let c = 0; c < 4; c++) if (dentro.has(si.getComponent(j, c)) === suo) tot += sw.getComponent(j, c); for (let c = 0; c < 4; c++) sw.setComponent(j, c, tot > 1e-4 && dentro.has(si.getComponent(j, c)) === suo ? sw.getComponent(j, c) / tot : 0); if (tot <= 1e-4) { si.setComponent(j, 0, suo ? o : PADRE[o]); sw.setComponent(j, 0, 1); } }
    }
    si.needsUpdate = sw.needsUpdate = true;
    const r = this.raggioTaglio(o), v: 1 | -1 = o <= 2 ? 1 : -1, a = moncone(r, v, t), b = moncone(r * 0.96, -v as 1 | -1, t); a.position.copy(this.bind[o]).sub(this.bind[PADRE[o]]); this.ossa[PADRE[o]].add(a); this.ossa[o].add(b); if (o === 1) { a.scale.z = b.scale.z = 0.72; const bu = budella(r, t); bu.position.copy(a.position); this.ossa[0].add(bu); const b2 = budella(r * 0.8, t); b2.rotation.x = Math.PI; this.ossa[1].add(b2); }
    for (const i of ossa) this.tagliati.add(i); this.tinge(o, this.ossa[o].getWorldPosition(new T.Vector3()), r * 2.6, t.sangue); this.seguiTagliati(); return true;
  }
  /** La testa (o altro) va in poltiglia: resta solo il moncone. */
  spappola(o: number, t: Tinta) { return this.stacca(o, new T.Vector3(), 0, t) && this.nascondi(o); }
  /** Il pezzo staccato sparisce dalla scena (l'ha preso qualcuno). */
  nascondi(o: number) { for (const i of sotto(o)) { const k = this.idx(i), b = this.ragazzi[k]; if (k >= 0 && b) { mondo.removeRigidBody(b); this.ragazzi[k] = undefined; } } this.via.add(o); this.ossa[o].scale.setScalar(1e-4); return true; }
  /** Tiene un pezzo staccato in un punto preciso (di solito in mano): il resto dell'arto penzola. */
  reggi(o: number, p: T.Vector3, q: T.Quaternion) { const b = this.ragazzi[this.idx(o)]; if (!b) return; b.setTranslation(p, true); b.setRotation(q, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); }
  tira(o: number, v: T.Vector3, giro = 8) { const b = this.ragazzi[this.idx(o)]; if (!b) return; b.setLinvel(v, true); b.setAngvel({ x: (caso() - 0.5) * giro, y: (caso() - 0.5) * giro, z: (caso() - 0.5) * giro }, true); }
  attaccato(o: number) { return !this.tagliati.has(o); }
  /** Dov'è il taglio e da che parte spruzza. */
  bocca(o: number) { const pa = this.ossa[PADRE[o]], p = pa.localToWorld(this.bind[o].clone().sub(this.bind[PADRE[o]])), d = new T.Vector3(0, o <= 2 ? 1 : -1, 0).transformDirection(pa.matrixWorld); return { p, d }; }
  private seguiTagliati() {
    if (!this.tagliati.size) return; const m = new T.Matrix4(), p = new T.Vector3(), uno = new T.Vector3(1, 1, 1);
    for (const o of this.tagliati) { const k = this.idx(o), b = k < 0 ? undefined : this.ragazzi[k]; if (!b || this.via.has(o)) continue; const q = q4(b.rotation()), pa = PADRE[o];
      if (this.tagliati.has(pa) && this.giunti.has(o)) { const P = this.ragazzi[this.idx(pa)]; if (P) this.ossa[o].quaternion.copy(q4(P.rotation()).invert().multiply(q)); continue; }
      v3(b.translation(), p); if (p.y < -5) { b.setEnabled(false); } p.sub(this.pezzi[k].c.clone().applyQuaternion(q)); this.ossa[pa].updateWorldMatrix(true, false); m.copy(this.ossa[pa].matrixWorld).invert().multiply(new T.Matrix4().compose(p, q, uno)); m.decompose(this.ossa[o].position, this.ossa[o].quaternion, this.ossa[o].scale); }
  }
  /** Quale parte del corpo si sta guardando. */
  mirato(da: T.Vector3, dir: T.Vector3, sparso = 0) {
    let m = 1, b = 1e9; const c = new T.Vector3(); for (const p of this.pezzi) { if (this.tagliati.has(p.o)) continue; this.posto(p.o, c); const d = c.clone().sub(da), l = Math.max(0, d.dot(dir)), k = d.addScaledVector(dir, -l).length() - p.r + (p.o === 2 ? 0.17 : p.o < 2 ? 0.05 : 0) + caso() * sparso; if (k < b) { b = k; m = p.o; } }
    return m;
  }
  /** Centro di un pezzo del corpo. */
  posto(o: number, v = new T.Vector3()) { const k = this.idx(o), b = this.ragazzi[k]; return b && (this.floscio || this.tagliati.has(o)) ? v3(b.translation(), v) : this.ossa[o].localToWorld(v.copy(this.pezzi[k].c)); }
  /** Sporca di sangue le facce intorno a un punto. */
  colori = { mano: 0xb9805c, manica: 0x555555 };
  tinge(o: number, p: T.Vector3, r: number, col: number, forza = 0.85) {
    const g = this.mesh.geometry, pos = g.getAttribute('position'), c = g.getAttribute('color'), l = this.ossa[o].worldToLocal(p.clone()).add(this.bind[o]), k = new T.Color(col).multiplyScalar(0.7), a = new T.Color();
    for (let i = 0; i < pos.count; i += 3) { const d = Math.hypot((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3 - l.x, ((pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3 - l.y) * 0.75, (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3 - l.z); if (d > r * (0.55 + caso() * 0.7)) continue; const f = forza * (0.6 + caso() * 0.4); for (let j = i; j < i + 3; j++) { a.fromBufferAttribute(c, j).lerp(k, f); c.setXYZ(j, a.r, a.g, a.b); } }
    c.needsUpdate = true;
  }
  /** Una ferita aperta sul lato da cui arriva il colpo. */
  squarcia(o: number, dir: T.Vector3, t: Tinta) {
    if (this.squarci >= 9 || this.tagliati.has(o)) return; this.squarci++; const p = this.pezzi[this.idx(o)], b = this.ossa[o], d = dir.clone().negate().setY(0).normalize().transformDirection(b.matrixWorld.clone().invert()); d.y = 0; d.normalize(); const g = squarcio(Math.min(0.045, p.r * 0.42) * (0.8 + caso() * 0.5), t);
    g.position.copy(p.c).addScaledVector(d, p.r * (o < 2 ? 0.86 : 0.95)); if (o < 2) g.position.z = p.c.z + d.z * p.r * 0.72; g.position.y += (caso() - 0.5) * p.h * 1.2; g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); g.rotateZ((caso() - 0.5) * 2); b.add(g);
  }
  /** Il colpo entra da un punto preciso. La quantità di moto è una sola: chi è colpito parte più forte, gli altri meno, e il corpo intero ruota attorno al suo baricentro. */
  spingi(vel: T.Vector3, su: number, colpito = 1, punto?: T.Vector3) {
    const l = this.pezzi.map((p, i) => ({ p, b: this.ragazzi[i]! })).filter((x) => x.b && !this.tagliati.has(x.p.o)); if (!l.length) return; const M = l.reduce((a, x) => a + x.p.peso, 0), cm = new T.Vector3(), c = new T.Vector3(), w = new T.Vector3(), r = new T.Vector3();
    for (const x of l) cm.addScaledVector(v3(x.b.translation(), c), x.p.peso / M); const V = vel.clone().setY(vel.y * 0.4 + su), f = l.map((x) => [1.7, 1.25, 1, 0.82, 0.7, 0.6, 0.55][Math.min(6, LONTANO(colpito, x.p.o))]), media = l.reduce((a, x, i) => a + f[i] * x.p.peso, 0) / M;
    // leva: in testa vola all'indietro a gambe avanti, alle gambe cade in avanti
    const q = punto ?? this.posto(this.tagliati.has(colpito) ? l[0].p.o : colpito, new T.Vector3()); w.subVectors(q, cm).cross(vel).multiplyScalar(2.6 / (this.t.s * this.t.s)).clampLength(0, 6.5); w.x += (caso() - 0.5) * 1.6; w.y += (caso() - 0.5) * 3.5; w.z += (caso() - 0.5) * 1.6;
    l.forEach((x, i) => { const k = f[i] / media, o = x.b.linvel(), g = r.subVectors(v3(x.b.translation(), c), cm); c.crossVectors(w, g); x.b.setLinvel({ x: o.x * 0.25 + V.x * k + c.x, y: Math.max(o.y * 0.3, 0) + V.y * k + c.y, z: o.z * 0.25 + V.z * k + c.z }, true); const a = x.b.angvel(); x.b.setAngvel({ x: a.x * 0.3 + w.x, y: a.y * 0.3 + w.y, z: a.z * 0.3 + w.z }, true); });
  }
  /** Rimette tutto il corpo entro un rettangolo, senza deformarlo: nessuno finisce oltre il giardino. */
  entro(lx: number, lz: number) { const c = this.centro(), dx = Math.max(-lx, Math.min(lx, c.x)) - c.x, dz = Math.max(-lz, Math.min(lz, c.z)) - c.z; if (!dx && !dz) return; for (const b of this.ragazzi) { if (!b) continue; const p = b.translation(), v = b.linvel(); b.setTranslation({ x: p.x + dx, y: p.y, z: p.z + dz }, true); b.setLinvel({ x: dx ? 0 : v.x, y: v.y, z: dz ? 0 : v.z }, true); } }
  /** Qualcuno ci passa sopra: i pezzi che trova sotto i piedi si spostano. */
  calpesta(io: T.Vector3, v: T.Vector3, dt: number) { for (const b of this.ragazzi) { if (!b) continue; const p = b.translation(), x = p.x - io.x, z = p.z - io.z, d = Math.hypot(x, z); if (d > 0.36 || p.y > 0.75 || d < 0.01) continue; const k = b.mass() * dt * (9 + 5 * v.length()) * (1 - d / 0.45) / d; b.applyImpulse({ x: x * k + v.x * b.mass() * dt * 2.5, y: 0, z: z * k + v.z * b.mass() * dt * 2.5 }, true); } }
  /** Tira un pezzo verso un punto con una forza limitata: il resto viene dietro se ce la fa. `forza` in newton. */
  trascina(o: number, dove: T.Vector3, forza: number, dt: number) { const b = this.ragazzi[this.idx(o)]; if (!b) return 9; const p = v3(b.translation()), v = b.linvel(), e = dove.clone().sub(p), l = e.length(); e.multiplyScalar(14).clampLength(0, 7).sub(v3(v)).multiplyScalar(this.massa * 0.3).clampLength(0, forza * dt); b.applyImpulse(e, true); return l; }
  segui() {
    if (!this.floscio) return;
    this.radice.position.set(0, 0, 0); this.radice.rotation.set(0, 0, 0);
    const glob: T.Quaternion[] = []; const inv = new T.Quaternion();
    for (let i = 0; i < this.ossa.length; i++) {
      const k = this.pezzi.findIndex((p) => p.o === i), pa = PADRE[i];
      if (k < 0 || !this.ragazzi[k]) { glob[i] = glob[pa].clone().multiply(this.ossa[i].quaternion); continue; }
      const q = q4(this.ragazzi[k]!.rotation()); glob[i] = q;
      if (pa < 0) { this.ossa[i].quaternion.copy(q); this.ossa[i].position.copy(v3(this.ragazzi[k]!.translation())).sub(this.pezzi[k].c.clone().applyQuaternion(q)); }
      else this.ossa[i].quaternion.copy(inv.copy(glob[pa]).invert().multiply(q));
    }
    this.seguiTagliati();
  }
  centro(v = new T.Vector3()) { return this.floscio ? v3(this.ragazzi[1]!.translation(), v) : this.puntoOsso('petto', v); }
  velocita(v = new T.Vector3()) { return this.floscio ? v3(this.ragazzi[1]!.linvel(), v) : v.set(0, 0, 0); }
  /** Dove passa un proiettile: il primo pezzo che incontra, col punto d'ingresso. `lasco`: tolleranza in metri. */
  trafitto(da: T.Vector3, dir: T.Vector3, lasco = 0.006, salta?: (o: number) => boolean): { o: number; p: T.Vector3; l: number; dove: Punto } | null {
    let m: { b: Bersaglio; l: number } | null = null; const c = new T.Vector3(), a = new T.Vector3();
    for (const b of this.bersagli) { if (this.via.has(b.o) || salta?.(b.o)) continue; const os = this.ossa[b.o]; os.localToWorld(c.copy(b.c)); a.copy(b.a).transformDirection(os.matrixWorld); const l = raggioCapsula(da, dir, c, a, b.h, b.r + lasco); if (l >= 0 && (!m || l < m.l)) m = { b, l }; }
    return m && { o: m.b.o, dove: m.b.dove, l: m.l, p: da.clone().addScaledVector(dir, m.l + lasco) };
  }
  /** Che punto del corpo è, il più vicino a `p` su quell'osso. */
  punto(o: number, p: T.Vector3): Punto { let m: Punto = 'petto', k = 1e9; const c = new T.Vector3(), a = new T.Vector3(); for (const b of this.bersagli) { if (b.o !== o) continue; const os = this.ossa[o]; os.localToWorld(c.copy(b.c)); a.copy(b.a).transformDirection(os.matrixWorld); const d = distanzaCapsula(p, c, a, b.h, b.r); if (d < k) { k = d; m = b.dove; } } return m; }
  /** Buco di proiettile: resta attaccato alla pelle. Restituisce da dove e verso dove spruzza. */
  foro(o: number, p: T.Vector3, fuori: T.Vector3, r: number, t: Tinta): () => { p: T.Vector3; d: T.Vector3 } | null {
    const b = this.ossa[o], l = b.worldToLocal(p.clone()), d = fuori.clone().transformDirection(b.matrixWorld.clone().invert()); if (this.fori.length > 13) { const x = this.fori.shift()!; x.removeFromParent(); x.geometry.dispose(); } const g = squarcio(r, t); g.position.copy(l); g.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); g.scale.set(1, 1, 0.4); b.add(g); this.fori.push(g);
    return () => (this.via.has(o) ? null : { p: b.localToWorld(l.clone()), d: d.clone().transformDirection(b.matrixWorld) });
  }
  private fori: T.Mesh[] = [];
  /** Spinta su un pezzo solo, nel punto preciso: il resto del corpo la sente attraverso le giunture. */
  urta(o: number, p: T.Vector3, imp: T.Vector3) { const b = this.ragazzi[this.idx(o)]; if (b) b.applyImpulseAtPoint(imp, p, true); }
  /** Muscoli: 1 = teso, 0 = peso morto. Ogni giuntura insegue la posa con una molla smorzata; appena colpito molla, poi si riprende. */
  tono = 0; private tonoG = ''; private agita = 0;
  muscoli(dt: number, vivo: boolean, dolore: number, posa: Posa = {}) {
    if (!this.floscio || dt <= 0) return; this.tono = vivo ? Math.min(0.85, this.tono + dt * 0.9) : Math.max(0, this.tono - dt * 1.5); const g = Math.round(this.tono * 5) / 5, av = (o: number) => posa[NOME_OSSO[o]]?.[0] ?? (o < 9 ? -0.5 : 0.45), chi = g + [4, 7, 10, 12].map((o) => av(o).toFixed(1)).join();
    if (chi !== this.tonoG) { this.tonoG = chi; for (const [o, j] of this.giunti) if ((o === 4 || o === 7 || o === 10 || o === 12) && !this.tagliati.has(o) && this.ragazzi[this.idx(o)] && this.ragazzi[this.idx(PADRE[o])] && j.isValid()) (j as R.RevoluteImpulseJoint).configureMotorPosition(av(o), 85 * g * (o < 9 ? 0.55 : 1), 2.2 + 9 * g); }
    if (this.tono > 0.04) { const qa = new T.Quaternion(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
      for (const p of this.pezzi) { if (!PIEGA[p.o] || this.tagliati.has(p.o)) continue; const A = this.ragazzi[this.idx(PADRE[p.o])], B = this.ragazzi[this.idx(p.o)]; if (!A || !B || B.isSleeping()) continue; const t = posa[NOME_OSSO[p.o]], w = B.angvel(), wa = A.angvel(), rel = this.relativo(A, B, qa);
        if (t) { q.setFromEuler(e.set(t[0], t[1], t[2], 'YXZ')).multiply(rel.invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); giroV(q, v).multiplyScalar(7.5 * this.tono).clampLength(0, 7).applyQuaternion(qa); } else v.set(0, 0, 0);
        const f = 1 - Math.exp(-(p.o < 3 ? 6 : 9) * this.tono * dt); B.setAngvel({ x: w.x + (wa.x + v.x - w.x) * f, y: w.y + (wa.y + v.y - w.y) * f, z: w.z + (wa.z + v.z - w.z) * f }, vivo); } }
    if (vivo && dolore > 0.2 && (this.agita -= dt) <= 0) { this.agita = 0.25 + caso() * 0.5; const l = this.pezzi.filter((p) => p.o > 2 && !this.tagliati.has(p.o)); const p = l[(caso() * l.length) | 0], b = p && this.ragazzi[this.idx(p.o)]; if (b) b.applyTorqueImpulse({ x: (caso() - 0.5) * b.mass() * 0.5 * dolore, y: (caso() - 0.5) * b.mass() * 0.3 * dolore, z: (caso() - 0.5) * b.mass() * 0.5 * dolore }, true); }
  }
  /** Porta la fine di un braccio (3, 6) o di una gamba (9, 11) in un punto, con gomito o ginocchio verso `polo`. */
  raggiungi(o: number, dove: T.Vector3, polo: T.Vector3) {
    const A = this.ossa[o], B = this.ossa[o + 1], b0 = this.bind[o], b1 = this.bind[o + 1], u1 = b1.clone().sub(b0), u2 = o < 9 ? this.bind[o + 2].clone().sub(b1) : new T.Vector3(0, 0.085 * this.t.s - b1.y, 0), l1 = u1.length(), l2 = u2.length(), S = A.getWorldPosition(new T.Vector3());
    const d = dove.clone().sub(S), L = Math.max(0.12, Math.min(d.length(), (l1 + l2) * 0.995)); d.normalize(); const po = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(), x = Math.max(-l1, Math.min(l1, (l1 * l1 - l2 * l2 + L * L) / (2 * L))), E1 = d.clone().multiplyScalar(x).addScaledVector(po, Math.sqrt(Math.max(0, l1 * l1 - x * x))), E2 = d.clone().multiplyScalar(L).sub(E1).normalize(); E1.normalize();
    const w = new T.Quaternion(); for (const [os, u, v] of [[A, u1, E1], [B, u2, E2]] as const) { os.parent!.getWorldQuaternion(w).invert(); os.quaternion.setFromUnitVectors(u.clone().normalize(), v.clone().applyQuaternion(w)); os.updateMatrixWorld(true); }
  }
  corpi() { return this.ragazzi.filter((b, i): b is R.RigidBody => !!b && !this.tagliati.has(this.pezzi[i].o)); }
  spegni(tutto = false) { this.ragazzi.forEach((b, i) => { if (b && (tutto || !this.tagliati.has(this.pezzi[i].o))) { mondo.removeRigidBody(b); this.ragazzi[i] = undefined; this.giunti.delete(this.pezzi[i].o); } }); this.floscio = false; }
  /** Da terra a in piedi: riparte dalla posa in cui è caduto e si raddrizza. */
  rialza(yaw: number, durata: number) {
    this.segui(); const p = this.ossa[0].position.clone(); const q0 = this.ossa.map((o) => o.quaternion.clone());
    this.spegni(); this.radice.position.set(p.x, 0, p.z); this.radice.rotation.set(0, yaw, 0);
    q0[0].premultiply(new T.Quaternion().setFromEuler(new T.Euler(0, -yaw, 0))); this.salva = q0; this.salvaY = p.y; this.mescola = 1; this.durata = durata; this.cur.forEach((c) => c.set(0, 0, 0)); this.giu = 0;
    this.scossa.set(0, 0, 0); this.vScossa.set(0, 0, 0); this.prima.copy(this.radice.position); this.velPrima.set(0, 0, 0); for (let i = 0; i < 13; i++) { this.sc[i].set(0, 0, 0); this.vsc[i].set(0, 0, 0); } this.seguiTagliati();
    this.ossa[0].position.set(0, p.y, 0); this.ossa[0].quaternion.copy(q0[0]); this.radice.updateMatrixWorld(true); // già a posto nel fotogramma in cui si rialza
    return p;
  }
  butta(scena: T.Object3D) { this.spegni(true); scena.remove(this.radice); this.radice.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); this.mesh.skeleton.dispose(); if (this.specie !== 'gente') this.mat.dispose(); }
}

const TAGLIE: Record<Specie, Taglia> = {
  fantasma: { s: 1.04, spalle: 0.17, anche: 0.95, vita: 0.85, prof: 0.8, br: 0.68, ga: 0.8, lb: 1.12, lg: 1.04, dita: 2.1, collo: 0.02 },
  ladro: { s: 1, spalle: 0.23, anche: 1.1, vita: 1.12, prof: 1.05, br: 1.1, ga: 1.1, lb: 1, lg: 0.97, dita: 1, collo: 0 },
  bigfoot: { s: 1.36, spalle: 0.31, anche: 1.35, vita: 1.55, prof: 1.45, br: 1.7, ga: 1.55, lb: 1.2, lg: 0.86, dita: 1.1, collo: -0.05 },
  alieno: { s: 0.8, spalle: 0.14, anche: 0.8, vita: 0.68, prof: 0.7, br: 0.6, ga: 0.62, lb: 1.2, lg: 1, dita: 1.8, collo: 0.04 },
  diavolo: { s: 1.16, spalle: 0.24, anche: 1, vita: 1.02, prof: 1, br: 1.05, ga: 1.05, lb: 1.05, lg: 1.05, dita: 1.5, collo: 0.02 },
  gente: { s: 1, spalle: 0.21, anche: 1.05, vita: 1.1, prof: 1, br: 1, ga: 1.05, lb: 1, lg: 1, dita: 1, collo: 0.01 },
};

interface Quote { bac: number; spa: number; gom: number; pol: number; gin: number; anca: number; X: number; xa: number }
function vesti(k: Carne, C: Corpo, sp: Specie, va: number, L0: Look | undefined, q: Quote) {
  const t = C.t, s = t.s, w1 = (o: number): Peso => [[o, 1]], w2 = (a: number, b: number, f = 0.5): Peso => [[a, 1 - f], [b, f]];
  const maglie = [[0xd8d2c4, 0x1c1a1c], [0xb0261c, 0x1f1a22], [0x3d5a4a, 0x16181a], [0x9a8a5a, 0x2a1d1a]][va % 4];
  const pal = {
    fantasma: { p: 0xbfeee6, b: 0x9fd4cc, g: 0xaee2da, m: 0xd6fbf4, f: 0x8fc4bf }, ladro: { p: 0xb9805c, b: maglie[0], g: 0x2c3444, m: 0x1a1718, f: 0x120f0f }, bigfoot: { p: 0x7a5030, b: 0x694426, g: 0x5c3a22, m: 0x7a5636, f: 0x6a4a30 },
    alieno: { p: 0x8fa58c, b: 0x7f9a80, g: 0x74907a, m: 0xa3b89c, f: 0x6c8671 }, diavolo: { p: 0xb8281a, b: 0x211a1e, g: 0x1a1518, m: 0xd1371f, f: 0x0c0808 },
    gente: { p: L0?.pelle ?? 0xb9805c, b: L0?.maglia ?? 0x555555, g: L0?.gambe ?? 0x2c3444, m: L0?.pelle ?? 0xb9805c, f: L0?.scarpe ?? 0x120f0f },
  }[sp];
  C.colori = { mano: pal.m, manica: pal.b };
  const umano = sp === 'ladro' || sp === 'gente';
  const fr = sp === 'bigfoot' ? 0.34 : 0, v = t.vita, pr = t.prof;
  // busto
  const riga = (i: number) => (sp === 'ladro' ? maglie[i % 2] : L0 && i % 2 ? L0.riga : pal.b);
  const an = (y: number, rx: number, rz: number, col: number, w: PesoF, z = 0): Anello => ({ c: [0, q.bac + y * s, z * s], rx: rx * s, rz: rz * s, col, w, frange: fr });
  const sch = t.spalle;
  k.anelli([
    an(-0.1, 0.06 * v, 0.07 * pr, pal.g, w1(0)), an(-0.04, 0.155 * v, 0.115 * pr, pal.g, w1(0)), an(0.05, 0.15 * v, 0.105 * pr, pal.g, w1(0)), an(0.055, 0.15 * v, 0.106 * pr, riga(0), w1(0)),
    an(0.13, 0.128 * v, 0.095 * pr, riga(1), w2(0, 1, 0.4)), an(0.135, 0.13 * v, 0.096 * pr, riga(0), w2(0, 1, 0.5)), an(0.22, 0.14 * v, 0.105 * pr, riga(1), w1(1)), an(0.225, 0.142 * v, 0.106 * pr, riga(0), w1(1)), an(0.31, 0.15 * v + 0.012, 0.115 * pr, riga(1), w1(1)), an(0.315, 0.152 * v + 0.012, 0.115 * pr, riga(0), w1(1)),
    an(0.41, sch * 0.92, 0.1 * pr, riga(1), w1(1)), an(0.48, sch * 0.72, 0.075 * pr, riga(0), w1(1)), an(0.52, 0.055 * v, 0.055, sp === 'ladro' ? 0x141214 : pal.p, w2(1, 2, 0.4)), an(0.58 + t.collo, 0.046 * v, 0.05, sp === 'ladro' ? 0x141214 : pal.p, w1(2))], 8, { su: false });
  // arti
  for (const l of [1, -1]) {
    const L = l > 0, br = L ? 3 : 6, av = L ? 4 : 7, ma = L ? 5 : 8, co = L ? 9 : 11, st = L ? 10 : 12, x = l * q.X, xg = x + l * 0.02 * s, xp = x + l * 0.03 * s, b = 0.055 * s * t.br, g = 0.075 * s * t.ga;
    const A = (cx: number, y: number, r: number, col: number, w: PesoF, z = 0): Anello => ({ c: [cx, y, z], rx: r, rz: r * 1.05, col, w, frange: fr * 0.8 });
    const nuda = sp !== 'ladro' && sp !== 'diavolo', cb = (i: number, j: number) => (L0 ? (j < [2, 4, 9][L0.maniche] ? (L0.petto.includes('giacca') ? L0.giacca : riga(i)) : pal.p) : nuda ? pal.p : riga(i));
    k.anelli([A(x - l * 0.03 * s, q.spa + 0.035 * s, b * 0.8, cb(1, 0), w2(1, br, 0.5)), A(x, q.spa + 0.01 * s, b * 1.18, cb(1, 1), w2(1, br, 0.8)), A(x + l * 0.01 * s, q.spa - 0.1 * s, b * 1.08, cb(0, 2), w1(br)), A(xg, q.gom + 0.05 * s, b * 0.86, cb(1, 3), w2(br, av, 0.2)), A(xg, q.gom - 0.04 * s, b * 0.9, cb(0, 4), w2(br, av, 0.8)), A(xg, q.gom - 0.12 * s, b * 0.92, cb(1, 5), w1(av)), A(xp, q.pol, b * 0.62, cb(0, 6), w1(av))], 6, { giu: true });
    const F = 0.5 * t.dita;
    k.anelli([A(xp, q.pol + 0.01 * s, b * 0.62, pal.m, w2(av, ma, 0.6)), { c: [xp, q.pol - 0.04 * s, 0], rx: 0.02 * s * t.br, rz: 0.042 * s * t.br, col: pal.m, w: w1(ma) }, { c: [xp, q.pol - 0.09 * s, 0], rx: 0.017 * s * t.br, rz: 0.044 * s * t.br, col: pal.m, w: w1(ma) }], 6);
    for (let i = 0; i < 5; i++) {
      const pol = i === 4, z0 = pol ? 0.042 * s * t.br : (i - 1.5) * 0.024 * s * t.br, y0 = q.pol - (pol ? 0.04 : 0.085) * s, r = 0.0105 * s * Math.max(0.8, t.br * 0.9), lu = (pol ? 0.7 : 1) * 0.13 * s * F, ap = pol ? 0.7 : (i - 1.5) * 0.22 * Math.min(1.4, t.dita);
      const D = (f: number, rr: number, col: number): Anello => ({ c: [xp - l * Math.sin(f * 1.4) * lu * 0.5, y0 - lu * f, z0 + ap * lu * f], rx: rr, rz: rr, col, w: w1(ma) });
      k.anelli([D(0, r * 1.1, pal.m), D(0.5, r * 1.15, pal.m), D(0.55, r, pal.p), D(1, umano ? r * 0.8 : r * 0.25, umano ? pal.m : sp === 'fantasma' ? 0x365a60 : 0x17110f)], 4);
    }
    const xa = l * q.xa, cg = (i: number) => (sp === 'fantasma' || sp === 'alieno' || sp === 'bigfoot' ? pal.p : i ? pal.g : pal.g);
    k.anelli([A(xa * 0.95, q.anca + 0.05 * s, g * 1.0, cg(0), w2(0, co, 0.5)), A(xa, q.anca - 0.06 * s, g * 1.13, cg(0), w1(co)), A(xa * 1.03, q.gin + 0.07 * s, g * 0.8, cg(0), w2(co, st, 0.2)), A(xa * 1.05, q.gin - 0.04 * s, g * 0.78, cg(1), w2(co, st, 0.8)), A(xa * 1.05, q.gin - 0.15 * s, g * 0.8, cg(1), w1(st), -0.012 * s), A(xa * 1.05, 0.09 * s, g * 0.5, cg(1), w1(st))], 6);
    const pf = sp === 'bigfoot' ? 1.7 : sp === 'fantasma' ? 0.85 : 1;
    if (sp === 'diavolo') k.anelli([{ c: [xa * 1.05, 0.11 * s, 0], rx: 0.045 * s, rz: 0.05 * s, col: 0x3a2018, w: w1(st) }, { c: [xa * 1.05, 0, 0.03 * s], rx: 0.062 * s, rz: 0.085 * s, col: 0x0a0606, w: w1(st) }], 5);
    else k.anelli([{ c: [xa * 1.05, 0.1 * s, 0], rx: 0.036 * s * pf, rz: 0.042 * s * pf, col: pal.f, w: w1(st) }, { c: [xa * 1.05, 0.045 * s, 0.03 * s], rx: 0.045 * s * pf, rz: 0.09 * s * pf, col: pal.f, w: w1(st) }, { c: [xa * 1.05, 0.0, 0.045 * s], rx: 0.05 * s * pf, rz: 0.115 * s * pf, col: pal.f, w: w1(st) }], 6);
  }
  // testa
  const y0 = C.ossa[2].getWorldPosition(new T.Vector3()).y || q.bac + (0.53 + t.collo) * s;
  const Te = (y: number, rx: number, rz: number, col: number, z = 0, f = 0): Anello => ({ c: [0, y0 + y * s, z * s], rx: rx * s, rz: rz * s, col, w: w1(2), frange: f });
  const agg = (nome: string, geo: T.BufferGeometry, mat: T.Material, p: [number, number, number], o: Osso = 'testa', r: [number, number, number] = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.position.set(p[0] * s, p[1] * s, p[2] * s); m.rotation.set(...r); m.castShadow = true; C.ossa[O[o]].add(m); C.extra[nome] = m; return m; };
  const occhio = (col: T.Color | number, x: number, y: number, z: number, rx: number, ry: number, incl = 0) => { for (const l of [1, -1]) { const g = new T.SphereGeometry(1, 6, 4); g.scale(rx * s, ry * s, 0.012 * s); agg('occhio' + l, g, new T.MeshBasicMaterial({ color: col }), [l * x, y, z], 'testa', [0, l * 0.35, l * incl]); } };
  if (L0) persona(k, C, L0, q, Te, agg, occhio);
  else if (sp === 'fantasma') {
    k.anelli([Te(-0.02, 0.05, 0.055, pal.p), Te(0.03, 0.06, 0.075, pal.p, 0.015), Te(0.1, 0.08, 0.09, pal.p, 0.01), Te(0.18, 0.082, 0.09, pal.p), Te(0.25, 0.05, 0.055, pal.p)], 8);
    // capelli lunghi fino al petto, più lunghi dietro; la punta segue il busto
    const cap = (y: number, rx: number, rz: number, col: number, f: number, z = 0): Anello => ({ c: [0, y0 + y * s, z * s], rx: rx * s, rz: rz * s, col, w: w2(2, 1, f), frange: f > 0.5 ? 0.3 : 0.08 });
    k.anelli([cap(0.275, 0.03, 0.035, 0x0f1a30, 0), cap(0.25, 0.085, 0.09, 0x111f3a, 0), cap(0.16, 0.112, 0.118, 0x0d1830, 0), cap(0.05, 0.118, 0.12, 0x0b1429, 0.1), cap(-0.08, 0.125, 0.118, 0x091022, 0.45), cap(-0.2, 0.125, 0.12, 0x070c1a, 0.85), cap(-0.36, 0.07, 0.1, 0x050812, 1, -0.05)], 9, { varia: 0.3 });
    occhio(new T.Color(1.6, 3.2, 3.4), 0.036, 0.105, 0.112, 0.016, 0.008, 0.25);
    // camicia da notte strappata
    const ve = (y: number, rx: number, rz: number, col: number, f: number): Anello => ({ c: [0, y, 0], rx: rx * s, rz: rz * s, col, frange: f, w: (x) => { const d = T.MathUtils.clamp((x / (0.12 * s) + 1) / 2, 0, 1); const g = T.MathUtils.clamp((q.anca - y) / (0.3 * s), 0, 0.85); return [[0, 1 - g], [9, g * d], [11, g * (1 - d)]]; } });
    k.anelli([ve(q.bac + 0.16 * s, 0.125, 0.1, 0x86bdb8, 0), ve(q.bac, 0.16, 0.13, 0x7db3b0, 0), ve(q.anca - 0.12 * s, 0.2, 0.165, 0x70a6a5, 0.1), ve(q.anca - 0.3 * s, 0.235, 0.2, 0x5f9294, 0.35), ve(q.gin + 0.02 * s, 0.24, 0.21, 0x3f6d72, 0.75)], 11, { su: false, giu: false, varia: 0.16 });
  } else if (sp === 'ladro') {
    const N = 0x17141a;
    k.anelli([Te(-0.03, 0.06, 0.065, N), Te(0.03, 0.078, 0.09, N, 0.012), Te(0.095, 0.09, 0.1, N, 0.01), Te(0.1, 0.088, 0.099, pal.p, 0.01), Te(0.145, 0.088, 0.099, pal.p, 0.01), Te(0.15, 0.093, 0.103, N, 0.006), Te(0.22, 0.08, 0.09, N), Te(0.262, 0.035, 0.04, N)], 8);
    occhio(0xf2ead8, 0.034, 0.123, 0.103, 0.018, 0.012); for (const l of [1, -1]) agg('pup' + l, new T.BoxGeometry(0.01 * s, 0.013 * s, 0.01 * s), new T.MeshBasicMaterial({ color: 0x080404 }), [l * 0.032, 0.122, 0.114]);
    const fe = new T.MeshPhongMaterial({ color: 0x4a1712, flatShading: true, shininess: 40 }); const pi = agg('arma', new T.CylinderGeometry(0.014, 0.016, 0.72, 5), fe, [0, -0.1, 0.24], 'maR', [Math.PI / 2 - 0.15, 0, 0]);
    const pu = new T.Mesh(new T.BoxGeometry(0.03, 0.12, 0.02), fe); pu.position.set(0, 0.37, 0.05); pu.rotation.x = 0.9; pi.add(pu);
    if (va % 4 === 3) { const sa = agg('refurtiva', new T.IcosahedronGeometry(0.24, 0), new T.MeshLambertMaterial({ color: 0x8c7a56, flatShading: true }), [0.05, 0.12, -0.28], 'petto'); sa.scale.y = 1.2; }
  } else if (sp === 'bigfoot') {
    k.anelli([Te(-0.06, 0.11, 0.12, pal.b, 0, 0.3), Te(0.02, 0.115, 0.125, pal.p, 0.03, 0.2), Te(0.1, 0.11, 0.12, pal.p, 0.03, 0.15), Te(0.19, 0.095, 0.11, pal.b, 0.01, 0.2), Te(0.27, 0.05, 0.065, pal.b, -0.03, 0.3)], 8, { varia: 0.2 });
    k.anelli([Te(0.0, 0.05, 0.03, 0x8a6648, 0.12), Te(0.05, 0.07, 0.045, 0x9a7452, 0.125), Te(0.12, 0.075, 0.03, 0x8a6648, 0.12), Te(0.15, 0.05, 0.02, 0x3a2414, 0.115)], 7);
    occhio(new T.Color(3, 1.1, 0.3), 0.036, 0.115, 0.158, 0.012, 0.01); agg('bocca', new T.BoxGeometry(0.075 * s, 0.014 * s, 0.02 * s), new T.MeshBasicMaterial({ color: 0x120404 }), [0, 0.03, 0.168]);
    for (const l of [1, -1]) agg('zanna' + l, new T.ConeGeometry(0.008 * s, 0.03 * s, 4), new T.MeshBasicMaterial({ color: 0xd8ccb0 }), [l * 0.028, 0.045, 0.172]);
    // ciuffi
    for (let i = 0; i < 46; i++) { const o = [0, 1, 1, 3, 6, 9, 11][(caso() * 7) | 0], a = caso() * 6.28, y = o === 1 ? q.bac + (0.2 + caso() * 0.28) * s : o === 0 ? q.bac + (caso() - 0.5) * 0.12 * s : o === 3 || o === 6 ? q.spa - caso() * 0.3 * s : q.anca - caso() * 0.35 * s; const cx = o === 3 ? q.X : o === 6 ? -q.X : o === 9 ? q.xa : o === 11 ? -q.xa : 0, r = (o < 2 ? 0.2 : o < 9 ? 0.075 : 0.095) * s; const x = cx + Math.cos(a) * r, z = Math.sin(a) * r * 0.8, h = (0.08 + caso() * 0.07) * s; k.anelli([{ c: [x, y, z], rx: 0.026 * s, rz: 0.026 * s, col: caso() < 0.5 ? 0x5e3c22 : 0x39220f, w: w1(o) }, { c: [x + Math.cos(a) * 0.05 * s, y - h, z + Math.sin(a) * 0.05 * s], rx: 0.003, rz: 0.003, col: 0x2a180b, w: w1(o) }], 3); }
  } else if (sp === 'alieno') {
    k.anelli([Te(-0.03, 0.035, 0.04, pal.p), Te(0.03, 0.05, 0.065, pal.p, 0.03), Te(0.1, 0.09, 0.1, pal.p, 0.025), Te(0.2, 0.145, 0.15, pal.m, 0), Te(0.31, 0.15, 0.17, pal.p, -0.025), Te(0.39, 0.075, 0.09, pal.p, -0.03)], 9);
    occhio(0x05070a, 0.062, 0.165, 0.135, 0.048, 0.03, 0.55); for (const l of [1, -1]) agg('luc' + l, new T.SphereGeometry(0.008 * s, 5, 4), new T.MeshBasicMaterial({ color: 0xcfffe0 }), [l * 0.05, 0.18, 0.152]);
    const ar = agg('arma', new T.BoxGeometry(0.05, 0.075, 0.26), new T.MeshPhongMaterial({ color: 0x59626a, flatShading: true, shininess: 80 }), [0, -0.12, 0.06], 'maR', [Math.PI / 2, 0, 0]);
    const lu = new T.Mesh(new T.IcosahedronGeometry(0.045, 0), new T.MeshBasicMaterial({ color: new T.Color(0.6, 3, 0.8) })); lu.position.z = 0.16; ar.add(lu);
  } else {
    k.anelli([Te(-0.03, 0.05, 0.055, pal.p), Te(0.0, 0.05, 0.065, pal.p, 0.03), Te(0.07, 0.08, 0.092, pal.p, 0.012), Te(0.15, 0.085, 0.098, pal.p, 0.005), Te(0.22, 0.078, 0.09, 0x8c1a10), Te(0.265, 0.03, 0.04, 0x5a0f0a)], 8);
    k.anelli([Te(0.01, 0.03, 0.02, 0x120606, 0.09), Te(-0.02, 0.022, 0.015, 0x120606, 0.1), Te(-0.1, 0.003, 0.003, 0x120606, 0.115)], 4);
    occhio(new T.Color(4, 2.4, 0.4), 0.034, 0.125, 0.092, 0.018, 0.009, -0.4); agg('ghigno', new T.BoxGeometry(0.07 * s, 0.012 * s, 0.01 * s), new T.MeshBasicMaterial({ color: 0xe8dcc0 }), [0, 0.045, 0.1]);
    for (const l of [1, -1]) k.anelli([0, 1, 2, 3, 4].map((i): Anello => ({ c: [l * (0.05 + Math.sin(i * 0.75) * 0.055) * s, y0 + (0.21 + i * 0.045) * s, (0.03 - i * 0.004) * s], rx: (0.027 - i * 0.0058) * s, rz: (0.027 - i * 0.0058) * s, col: i > 2 ? 0x6a4a34 : 0x38221a, w: w1(2) })), 5);
    // camicia e cravatta: si è vestito bene per l'occasione
    const cr = agg('camicia', new T.BoxGeometry(0.09 * s, 0.2 * s, 0.02 * s), new T.MeshLambertMaterial({ color: 0xd8cdb8 }), [0, 0.2, 0.098], 'petto', [-0.06, 0, 0]); const c2 = new T.Mesh(new T.ConeGeometry(0.022 * s, 0.24 * s, 4), new T.MeshLambertMaterial({ color: 0xa3150e, flatShading: true })); c2.position.set(0, -0.02 * s, 0.018 * s); cr.add(c2);
    const oro = new T.MeshPhongMaterial({ color: 0x8c5a22, flatShading: true, shininess: 60, emissive: 0x3a0d00 }); const tr = agg('arma', new T.CylinderGeometry(0.016, 0.016, 1.5, 5), oro, [0, -0.12, 0.3], 'maR', [Math.PI / 2 - 0.1, 0, 0]);
    for (const x of [-0.11, 0, 0.11]) { const p = new T.Mesh(new T.ConeGeometry(0.02, x ? 0.24 : 0.3, 4), oro); p.position.set(x, 0.86, 0); tr.add(p); } const tv = new T.Mesh(new T.BoxGeometry(0.25, 0.03, 0.03), oro); tv.position.y = 0.75; tr.add(tv);
    k.anelli([0, 1, 2, 3, 4, 5].map((i): Anello => ({ c: [Math.sin(i * 0.9) * 0.05 * s, q.bac - 0.02 * s - i * 0.09 * s, (-0.1 - Math.sin(i * 0.6) * 0.2) * s], rx: 0.02 * s, rz: 0.02 * s, col: pal.p, w: w1(0) })), 4);
  }
}

type Agg = (nome: string, geo: T.BufferGeometry, mat: T.Material, p: [number, number, number], o?: Osso, r?: [number, number, number]) => T.Mesh;
const tinte = new Map<string, T.Material>();
/** I materiali dei vestiti si riusano: a ondate infinite non se ne creano di nuovi. */
const tinta = (c: number, lucido = false) => { const k = c + (lucido ? 'l' : ''); if (!tinte.has(k)) tinte.set(k, lucido ? new T.MeshPhongMaterial({ color: c, flatShading: true, shininess: 70, emissive: c, emissiveIntensity: 0.12 }) : facce(new T.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: 0.16 }))); return tinte.get(k)!; };
const fascio = new T.MeshBasicMaterial({ color: new T.Color(3, 2.6, 1.6) });
const rosso = new T.MeshBasicMaterial({ color: new T.Color(4, 0.2, 0.1) });
const bx = (x: number, y: number, z: number) => new T.BoxGeometry(x, y, z), cy = (a: number, b: number, h: number, n = 8) => new T.CylinderGeometry(a, b, h, n);

/** Faccia, capelli, cappelli, vestiti e quello che tiene in mano un cliente. */
function persona(k: Carne, C: Corpo, L: Look, q: Quote, Te: (y: number, rx: number, rz: number, col: number, z?: number, f?: number) => Anello, agg: Agg, occhio: (col: number, x: number, y: number, z: number, rx: number, ry: number, incl?: number) => void) {
  const s = C.t.s, P = L.pelle, H = L.colCap, scuro = new T.Color(P).multiplyScalar(0.72).getHex();
  k.anelli([Te(-0.03, 0.05, 0.055, P), Te(0, 0.062, 0.075, P, 0.018), Te(0.055, 0.08, 0.092, P, 0.012), Te(0.13, 0.087, 0.1, P, 0.004), Te(0.2, 0.082, 0.095, P), Te(0.255, 0.045, 0.055, P)], 9);
  // faccia: occhi, sopracciglia arrabbiate, naso, bocca, orecchie
  if (L.occhiali !== 'sole') { occhio(0xf2ead8, 0.034, 0.123, 0.1, 0.017, 0.012); for (const l of [1, -1]) agg('pup' + l, bx(0.011 * s, 0.014 * s, 0.01 * s), tinta(0x080404), [l * 0.031, 0.121, 0.111]); }
  for (const l of [1, -1]) { agg('sop' + l, bx(0.042 * s, 0.011 * s, 0.014 * s), tinta(L.cap === 'pelato' && !L.barba ? 0x2a1a10 : H), [l * 0.034, 0.148, 0.101], 'testa', [0, l * 0.3, l * 0.32]); agg('ore' + l, bx(0.014 * s, 0.045 * s, 0.03 * s), tinta(scuro), [l * 0.09, 0.115, 0]); }
  const na = agg('naso', new T.ConeGeometry(0.018 * s, 0.05 * s, 4), tinta(scuro), [0, 0.098, 0.112]); na.rotation.y = Math.PI / 4;
  agg('bocca', bx(0.046 * s, 0.012 * s, 0.01 * s), tinta(0x2a0c08), [0, 0.042, 0.1]);
  if (L.barba) k.anelli([Te(-0.075, 0.028, 0.02, H, 0.06), Te(-0.03, 0.062, 0.05, H, 0.045), Te(0.02, 0.083, 0.078, H, 0.022), Te(0.075, 0.089, 0.06, H, 0.0), Te(0.1, 0.089, 0.03, H, -0.01)], 9, { varia: 0.25 });
  if (L.baffi) for (const l of [1, -1]) agg('baf' + l, bx(0.04 * s, 0.014 * s, 0.018 * s), tinta(H), [l * 0.021, 0.061, 0.107], 'testa', [0, l * 0.25, -l * 0.3]);
  // capelli
  const cappello = L.testa && L.testa !== 'bandana';
  const calotta = (g: number, y0 = 0.165) => k.anelli([Te(y0 - 0.05, 0.09 * g, 0.07 * g, H, -0.04, 0.06), Te(y0, 0.093 * g, 0.104 * g, H, -0.004, 0.05), Te(0.22, 0.09 * g, 0.1 * g, H, -0.006, 0.08), Te(0.27, 0.052 * g, 0.06 * g, H, -0.008, 0.1)], 9, { varia: 0.25 });
  if (L.cap !== 'pelato' && L.cap !== 'cresta') calotta(L.cap === 'ricci' && !cappello ? 1.1 : 1);
  if (L.cap === 'lunghi') k.anelli([Te(0.2, 0.092, 0.075, H, -0.035, 0.05), Te(0.1, 0.108, 0.07, H, -0.05, 0.1), Te(0, 0.11, 0.06, H, -0.06, 0.15), Te(-0.12, 0.085, 0.035, H, -0.08, 0.3)], 8, { varia: 0.3 });
  if (L.cap === 'coda') k.anelli([Te(0.2, 0.022, 0.022, H, -0.1), Te(0.17, 0.036, 0.036, H, -0.14), Te(0.05, 0.032, 0.03, H, -0.15, 0.2), Te(-0.07, 0.01, 0.01, H, -0.135)], 6, { varia: 0.3 });
  if (L.cap === 'ricci' && !cappello) for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28 * 3, y = 0.17 + (i / 13) * 0.11, r = 0.092 * Math.sqrt(Math.max(0.1, 1 - (i / 13) ** 2)); if (Math.cos(a) * r > 0.06 && y < 0.2) continue; agg('ric' + i, new T.IcosahedronGeometry((0.034 + caso() * 0.012) * s, 0), tinta(H), [Math.sin(a) * r, y, Math.cos(a) * r - 0.01], 'testa', [i, i * 2, 0]); }
  if (L.cap === 'ciuffo' && !cappello) for (let i = 0; i < 4; i++) agg('ciu' + i, new T.IcosahedronGeometry((0.04 - i * 0.003) * s, 0), tinta(H), [-0.035 + i * 0.024, 0.245 + (i % 2) * 0.012, 0.062 - i * 0.006], 'testa', [i, 0.5, 0.3]);
  if (L.cap === 'cresta') for (let i = 0; i < 6; i++) agg('cre' + i, new T.ConeGeometry(0.026 * s, 0.13 * s, 4), tinta(0xb8201a), [0, 0.285 - Math.abs(i - 1.5) * 0.013, 0.07 - i * 0.034], 'testa', [0.55 - i * 0.3, 0, 0]);
  // in testa
  const c = L.colTesta;
  if (L.testa === 'toque') { agg('cap', cy(0.1 * s, 0.096 * s, 0.09 * s, 9), tinta(c), [0, 0.22, -0.005]); agg('cap2', cy(0.12 * s, 0.1 * s, 0.09 * s, 7), tinta(c), [0.01, 0.31, -0.01], 'testa', [-0.08, 0.3, 0.06]); }
  if (L.testa === 'cappellino') { agg('cap', cy(0.07 * s, 0.1 * s, 0.085 * s, 8), tinta(c), [0, 0.215, -0.005]); agg('vis', bx(0.13 * s, 0.014 * s, 0.11 * s), tinta(c), [0, 0.18, 0.125], 'testa', [0.16, 0, 0]); }
  if (L.testa === 'paglia') { agg('cap', cy(0.075 * s, 0.096 * s, 0.09 * s, 8), tinta(c), [0, 0.23, -0.005]); agg('vis', cy(0.19 * s, 0.2 * s, 0.014 * s, 10), tinta(c), [0, 0.186, 0], 'testa', [0.06, 0, 0.05]); agg('nas', cy(0.099 * s, 0.1 * s, 0.024 * s, 8), tinta(0x7a1c14), [0, 0.202, -0.005]); }
  if (L.testa === 'tamburello') { agg('cap', cy(0.082 * s, 0.086 * s, 0.08 * s, 9), tinta(c), [0.012, 0.262, 0], 'testa', [0, 0, -0.14]); agg('nas', cy(0.088 * s, 0.089 * s, 0.018 * s, 9), tinta(0xc89a3a, true), [0.006, 0.232, 0], 'testa', [0, 0, -0.14]); }
  if (L.testa === 'coppola') { agg('cap', cy(0.085 * s, 0.108 * s, 0.05 * s, 8), tinta(c), [0, 0.225, 0.004], 'testa', [0.16, 0, 0]); agg('vis', bx(0.12 * s, 0.014 * s, 0.06 * s), tinta(c), [0, 0.19, 0.115], 'testa', [0.25, 0, 0]); }
  if (L.testa === 'bandana') { agg('cap', cy(0.094 * s, 0.099 * s, 0.05 * s, 9), tinta(c), [0, 0.188, -0.002], 'testa', [-0.1, 0, 0]); agg('vis', bx(0.03 * s, 0.09 * s, 0.012 * s), tinta(c), [0.02, 0.14, -0.108], 'testa', [0.2, 0, 0.3]); }
  if (L.testa === 'berretto') { agg('cap', cy(0.125 * s, 0.098 * s, 0.055 * s, 10), tinta(c), [0, 0.225, 0.004], 'testa', [0.1, 0, 0]); agg('nas', cy(0.1 * s, 0.1 * s, 0.03 * s, 10), tinta(0x9a1a16), [0, 0.19, 0]); agg('vis', bx(0.13 * s, 0.012 * s, 0.06 * s), tinta(0x0a0a0c, true), [0, 0.172, 0.112], 'testa', [0.35, 0, 0]); agg('ste', new T.OctahedronGeometry(0.018 * s), tinta(0xd8b04a, true), [0, 0.215, 0.112]); }
  if (L.testa === 'notte' || L.testa === 'natale') { agg('cap', new T.ConeGeometry(0.1 * s, 0.24 * s, 8), tinta(c), [0, 0.28, -0.03], 'testa', [-0.45, 0, 0]); agg('pun', new T.IcosahedronGeometry(0.034 * s, 0), tinta(0xe8e2d6), [0, 0.385, -0.09]); if (L.testa === 'natale') agg('nas', cy(0.108 * s, 0.108 * s, 0.045 * s, 9), tinta(0xe8e2d6), [0, 0.19, -0.002]); }
  if (L.faccia === 'clown') { agg('nasone', new T.IcosahedronGeometry(0.03 * s, 1), tinta(0xd01a14, true), [0, 0.094, 0.125]); agg('riso', bx(0.1 * s, 0.026 * s, 0.012 * s), tinta(0xc01a14), [0, 0.042, 0.1]); for (const l of [1, -1]) { agg('risu' + l, bx(0.04 * s, 0.02 * s, 0.012 * s), tinta(0xc01a14), [l * 0.055, 0.056, 0.088], 'testa', [0, l * 0.5, l * 0.7]); agg('tri' + l, new T.ConeGeometry(0.014 * s, 0.07 * s, 3), tinta(0x1a4ab0), [l * 0.034, 0.165, 0.1]); } agg('den', bx(0.07 * s, 0.01 * s, 0.014 * s), tinta(0xe8dca0), [0, 0.046, 0.102]); }
  if (L.faccia === 'bambola') { for (const l of [1, -1]) { agg('bot' + l, cy(0.022 * s, 0.022 * s, 0.01 * s, 8), tinta(0x0a0808, true), [l * 0.034, 0.12, 0.112], 'testa', [Math.PI / 2, 0, 0]); agg('gua' + l, cy(0.018 * s, 0.018 * s, 0.006 * s, 7), tinta(0xc04a4a), [l * 0.052, 0.082, 0.092], 'testa', [Math.PI / 2, 0, -l * 0.5]); agg('luc' + l, bx(0.006 * s, 0.006 * s, 0.006 * s), rosso, [l * 0.034, 0.12, 0.12]); } for (let i = 0; i < 4; i++) agg('crp' + i, bx(0.004 * s, 0.034 * s, 0.004 * s), tinta(0x1a1010), [-0.03 + (i % 2) * 0.013, 0.15 - i * 0.028, 0.104 - i * 0.001], 'testa', [0, 0, i % 2 ? 0.7 : -0.6]); }
  if (L.cerotto) { agg('cer', bx(0.06 * s, 0.018 * s, 0.008 * s), tinta(0xe0c8a0), [0.04, 0.085, 0.1], 'testa', [0, 0.4, 0.6]); agg('cer2', bx(0.06 * s, 0.018 * s, 0.008 * s), tinta(0xe0c8a0), [0.04, 0.085, 0.101], 'testa', [0, 0.4, -0.6]); k.anelli([Te(0.168, 0.097, 0.108, 0xe0d8c8, -0.004), Te(0.2, 0.095, 0.106, 0xe0d8c8, -0.004)], 9, { su: false, giu: false }); }
  // occhiali
  if (L.occhiali === 'sole') for (const l of [1, -1]) agg('len' + l, bx(0.056 * s, 0.034 * s, 0.014 * s), tinta(0x0a0a0c, true), [l * 0.033, 0.122, 0.11], 'testa', [0, l * 0.22, 0]);
  if (L.occhiali === 'vista') for (const l of [1, -1]) agg('len' + l, new T.TorusGeometry(0.023 * s, 0.0045 * s, 4, 9), tinta(0x17120e), [l * 0.034, 0.122, 0.117], 'testa', [0, l * 0.2, 0]);
  if (L.occhiali === 'tre') { agg('mont', bx(0.15 * s, 0.05 * s, 0.01 * s), tinta(0xe0d8c8), [0, 0.123, 0.114]); agg('len1', bx(0.05 * s, 0.03 * s, 0.008 * s), tinta(0xd0201a, true), [0.036, 0.122, 0.121]); agg('len-1', bx(0.05 * s, 0.03 * s, 0.008 * s), tinta(0x1a9ad0, true), [-0.036, 0.122, 0.121]); }
  // vestiti sopra la maglia: pannelli che seguono il busto
  const V = L.pancia, D = 0.55 + V * 0.5, w1 = (o: number): Peso => [[o, 1]], fronte = 0.108 * D;
  const an = (y: number, g: number, col: number): Anello => { const r = [[0.03, 0.154, 0.112], [0.13, 0.133, 0.1], [0.22, 0.146, 0.109], [0.31, 0.156, 0.118]].find((x) => x[0] === y)!; return { c: [0, q.bac + y * s, 0], rx: (r[1] * V + 0.008) * g * s, rz: r[2] * D * g * s, col, w: y < 0.1 ? w1(0) : w1(1) }; };
  if (L.petto.includes('gilet') || L.petto.includes('giacca')) {
    k.anelli([an(0.03, 1.05, L.giacca), an(0.13, 1.06, L.giacca), an(0.22, 1.05, L.giacca), an(0.31, 1.03, L.giacca), { c: [0, q.bac + 0.415 * s, 0], rx: L.spalle * 0.95 * s, rz: 0.104 * D * s, col: L.giacca, w: w1(1) }, { c: [0, q.bac + 0.485 * s, 0], rx: L.spalle * 0.73 * s, rz: 0.079 * D * s, col: L.giacca, w: w1(1) }], 9, { su: false, giu: false });
    agg('sparato', bx(0.075 * s, 0.27 * s, 0.014 * s), tinta(L.petto.includes('giacca') ? 0xcfc6b4 : L.maglia), [0, 0.17, fronte + 0.012], 'petto', [-0.05, 0, 0]);
    for (const l of [1, -1]) agg('rev' + l, bx(0.03 * s, 0.24 * s, 0.014 * s), tinta(new T.Color(L.giacca).multiplyScalar(0.6).getHex()), [l * 0.045, 0.2, fronte + 0.016], 'petto', [-0.05, 0, -l * 0.2]);
  }
  if (L.petto.includes('grembiule')) { agg('gre', bx(0.2 * s, 0.3 * s, 0.014 * s), tinta(0xcfc6b0), [0, 0.12, fronte * 1.02 + 0.014], 'petto', [-0.02, 0, 0]); agg('gre2', bx(0.27 * s * Math.sqrt(V), 0.4 * s, 0.012 * s), tinta(0xcfc6b0), [0, -0.2, 0.115 * D + 0.03], 'bacino', [-0.1, 0, 0]); for (const [x, y, r] of [[0.05, 0.1, 0.03], [-0.04, 0.02, 0.02], [0.02, 0.2, 0.017]]) agg('mac' + x, bx(r * 2 * s, r * 1.6 * s, 0.006 * s), tinta(0x7a1c10), [x, y, fronte * 1.02 + 0.022], 'petto', [0, 0, x * 9]); }
  if (L.petto.includes('cravatta')) agg('cra', new T.ConeGeometry(0.02 * s, 0.24 * s, 4), tinta(0x8a1610), [0, 0.2, fronte + 0.024], 'petto', [-0.05, 0, 0]);
  if (L.petto.includes('papillon')) for (const l of [1, -1]) agg('pap' + l, new T.ConeGeometry(0.022 * s, 0.045 * s, 4), tinta(L.petto.includes('giacca') ? 0x17120e : 0x14100e), [l * 0.022, 0.345, 0.082 * D + 0.022], 'petto', [0, 0, l * 1.57]);
  if (L.petto.includes('bottoni')) for (let i = 0; i < 6; i++) agg('bot' + i, bx(0.016 * s, 0.016 * s, 0.01 * s), tinta(L.testa === 'tamburello' ? 0xd0a040 : 0x3a3430, true), [(i % 2 ? 1 : -1) * 0.035, 0.31 - Math.floor(i / 2) * 0.065, fronte + (L.petto.includes('grembiule') ? 0.026 : 0.01)], 'petto');
  if (L.petto.includes('macchina')) { agg('mac', bx(0.1 * s, 0.07 * s, 0.05 * s), tinta(0x1c1a1c), [0, 0.09, fronte + 0.03], 'petto'); const o = agg('obb', cy(0.022 * s, 0.026 * s, 0.05 * s, 7), tinta(0x3a3a40, true), [0, 0.09, fronte + 0.07], 'petto'); o.rotation.x = Math.PI / 2; }
  if (L.petto.includes('vestaglia') || L.petto.includes('pelliccia')) { // orlo lungo che segue le gambe
    const nat = L.petto.includes('pelliccia'), col = nat ? 0xb01a14 : L.maglia, orlo = nat ? 0xe8e2d6 : L.riga, w = (y: number) => (x: number): Peso => { const d = T.MathUtils.clamp((x / (0.13 * s) + 1) / 2, 0, 1), g = T.MathUtils.clamp((q.anca - y) / (0.3 * s), 0, 0.8); return [[0, 1 - g], [9, g * d], [11, g * (1 - d)]]; };
    const y1 = q.anca - (nat ? 0.1 : 0.24) * s, r = (y: number, a: number, b: number, c: number): Anello => ({ c: [0, y, 0], rx: a * V * s, rz: b * D * s, col: c, w: w(y) });
    k.anelli([r(q.bac + 0.06 * s, 0.16, 0.118, col), r(q.bac - 0.05 * s, 0.175, 0.135, col), r(y1 + 0.04 * s, 0.19, 0.155, col), r(y1 + 0.035 * s, 0.197, 0.162, orlo), r(y1, 0.2, 0.165, orlo)], 10, { su: false, giu: false });
    if (nat) { agg('cin', cy(0.158 * V * s, 0.16 * V * s, 0.045 * s, 10), tinta(0x14100e), [0, 0.1, 0], 'bacino').scale.z = 0.72 * D / V * 1.02; agg('fib', bx(0.06 * s, 0.06 * s, 0.02 * s), tinta(0xd8b04a, true), [0, 0.1, 0.118 * D + 0.006], 'bacino'); agg('pel', bx(0.05 * s, 0.3 * s, 0.02 * s), tinta(0xe8e2d6), [0, 0.18, fronte + 0.008], 'petto', [-0.05, 0, 0]); }
  }
  if (L.petto.includes('pompon')) { for (let i = 0; i < 3; i++) agg('pom' + i, new T.IcosahedronGeometry(0.032 * s, 0), tinta(0x1a4ab0), [0, 0.28 - i * 0.1, fronte + 0.022], 'petto'); for (let i = 0; i < 9; i++) agg('gor' + i, new T.ConeGeometry(0.04 * s, 0.08 * s, 4), tinta(i % 2 ? 0xe8e0d4 : 0xc0281e), [Math.sin(i * 0.7) * 0.085, 0.36, Math.cos(i * 0.7) * 0.075], 'petto', [Math.cos(i * 0.7) * 1.3, 0, -Math.sin(i * 0.7) * 1.3]); }
  // in mano
  const inMano = (geo: T.BufferGeometry, m: T.Material, avanti = 0.12) => agg('arma', geo, m, [0, -0.1, avanti], 'maR', [Math.PI / 2 - 0.15, 0, 0]);
  const pezzo = (a: T.Object3D, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, rx = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; a.add(o); };
  const legno = tinta(0x7a4a26), ferro = tinta(0x2a2a2e, true), acciaio = tinta(0x9a9a9c, true);
  switch (L.arma) {
    case 'bottiglia': { const a = inMano(cy(0.016, 0.018, 0.12, 6), tinta(0x2a4a1c, true), 0.06); pezzo(a, cy(0.042, 0.02, 0.05, 7), tinta(0x2a4a1c, true), 0, 0.08, 0); pezzo(a, cy(0.042, 0.042, 0.17, 7), tinta(0x2a4a1c, true), 0, 0.185, 0); pezzo(a, cy(0.044, 0.044, 0.07, 7), tinta(0xc8b078), 0, 0.18, 0); break; }
    case 'boccale': { const a = agg('arma', cy(0.052, 0.048, 0.13, 8), tinta(0xc8861e, true), [0, -0.09, 0.075], 'maR'); pezzo(a, cy(0.056, 0.054, 0.035, 8), tinta(0xf0e8d4), 0, 0.075, 0); break; }
    case 'padella': { const a = inMano(cy(0.013, 0.015, 0.3, 5), legno, 0.14); pezzo(a, cy(0.15, 0.13, 0.04, 10), ferro, 0, 0.29, 0, Math.PI / 2); break; }
    case 'mattarello': { const a = inMano(cy(0.034, 0.034, 0.36, 8), tinta(0xb08a58), 0.2); pezzo(a, cy(0.015, 0.015, 0.52, 6), legno, 0, 0, 0); break; }
    case 'vassoio': { const a = agg('arma', cy(0.17, 0.16, 0.014, 12), acciaio, [0, -0.13, 0.1], 'maR'); pezzo(a, cy(0.026, 0.02, 0.09, 6), tinta(0x8a1a1a, true), 0.05, 0.05, 0.03); pezzo(a, cy(0.06, 0.04, 0.02, 8), tinta(0xe0d8c8), -0.05, 0.02, -0.02); break; }
    case 'torcia': { const a = inMano(cy(0.02, 0.02, 0.2, 7), ferro, 0.1); pezzo(a, cy(0.036, 0.022, 0.06, 8), ferro, 0, 0.12, 0); pezzo(a, cy(0.031, 0.031, 0.008, 8), fascio, 0, 0.153, 0); break; }
    case 'stecca': { const a = inMano(cy(0.009, 0.018, 1.15, 6), tinta(0xa87a44), 0.34); pezzo(a, cy(0.019, 0.02, 0.34, 6), tinta(0x2a1008), 0, -0.41, 0); break; }
    case 'mannaia': { const a = inMano(cy(0.017, 0.019, 0.17, 6), legno, 0.07); pezzo(a, bx(0.012, 0.27, 0.15), acciaio, 0, 0.21, 0.045); break; }
    case 'chiave': { const a = inMano(bx(0.035, 0.62, 0.02), acciaio, 0.24); pezzo(a, bx(0.13, 0.05, 0.03), acciaio, 0, 0.33, 0); for (const x of [-0.05, 0.05]) pezzo(a, bx(0.035, 0.1, 0.03), acciaio, x, 0.39, 0); pezzo(a, bx(0.04, 0.2, 0.026), tinta(0xb01a14), 0, -0.2, 0); break; }
    case 'statuetta': { const a = inMano(bx(0.11, 0.07, 0.11), tinta(0x1a1412), 0.02), oro = tinta(0xe0a828, true); pezzo(a, cy(0.03, 0.05, 0.2, 6), oro, 0, 0.13, 0); pezzo(a, cy(0.055, 0.03, 0.12, 6), oro, 0, 0.28, 0); pezzo(a, new T.IcosahedronGeometry(0.036, 0), oro, 0, 0.38, 0); break; }
    case 'popcorn': { const a = agg('arma', cy(0.062, 0.046, 0.15, 6), tinta(0xb8201a), [0, -0.1, 0.085], 'maR'); for (let i = 0; i < 7; i++) pezzo(a, new T.IcosahedronGeometry(0.024, 0), tinta(0xf0e0a8), Math.cos(i * 2.4) * 0.035, 0.085 + (i % 3) * 0.014, Math.sin(i * 2.4) * 0.035); break; }
    case 'manganello': inMano(cy(0.017, 0.02, 0.5, 7), tinta(0x0c0c10, true), 0.2); break;
    case 'scopa': { const a = inMano(cy(0.013, 0.013, 1.15, 6), legno, 0.3); pezzo(a, bx(0.26, 0.16, 0.05), tinta(0xb89a4a), 0, 0.62, 0); break; }
    case 'ombrello': { const a = inMano(cy(0.008, 0.008, 0.7, 5), ferro, 0.28); pezzo(a, new T.ConeGeometry(0.035, 0.5, 7), tinta(0x17161c), 0, 0.12, 0); break; }
  }
}
