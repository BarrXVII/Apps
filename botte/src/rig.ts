import * as T from 'three';
import { R, mondo, strato, CASA, MOBILE, PEZZO, BAMBOLA, FORI, v3, q4 } from './fisica';
import { caso, type Texture } from './tex';
import type { Specie } from './dati';
import type { Look } from './gente';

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
      const j = (i + 1) % n, d = cen[r].clone().add(cen[r + 1]).multiplyScalar(0.5), A = an[r].col, B = an[r + 1].col;
      tri(ring[r][i], ring[r][j], ring[r + 1][i], [A, A, B], d); tri(ring[r][j], ring[r + 1][j], ring[r + 1][i], [A, B, B], d);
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

interface Taglia { s: number; spalle: number; anche: number; vita: number; prof: number; br: number; ga: number; lb: number; lg: number; dita: number; collo: number }
interface Pezzetto { o: number; c: T.Vector3; forma: 'cap' | 'box' | 'ball'; r: number; h: number; peso: number }

export class Corpo {
  radice = new T.Group(); ossa: T.Bone[] = []; mesh!: T.SkinnedMesh; mat!: T.MeshLambertMaterial;
  private bind: T.Vector3[] = []; private pezzi: Pezzetto[] = []; private ragazzi: R.RigidBody[] = [];
  private cur: T.Vector3[] = []; private salva: T.Quaternion[] | null = null; private salvaY = 0; private mescola = 0; private durata = 1;
  giu = 0; avanti = 0; floscio = false; t: Taglia; altezza = 1.75;
  scossa = new T.Vector3(); private vScossa = new T.Vector3();
  extra: Record<string, T.Object3D> = {};

  constructor(public specie: Specie, tex: Texture, public massa: number, variante = 0, look?: Look) {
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
    this.mat = new T.MeshLambertMaterial({ map: specie === 'bigfoot' ? tex.pelo : tex.pelle, vertexColors: true, flatShading: true, transparent: specie === 'fantasma' });
    this.mat.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); };
    if (specie === 'fantasma') { this.mat.emissive.set(0x9adfe4); this.mat.emissiveIntensity = 1; }
    if (specie === 'ladro' || specie === 'gente') this.mat.emissive.set(0xa08060); if (specie === 'diavolo') this.mat.emissive.set(0x7a2a20); if (specie === 'alieno') this.mat.emissive.set(0x55806a); if (specie === 'bigfoot') this.mat.emissive.set(0xffd8b8);
    this.mesh = new T.SkinnedMesh(carne.geo(), this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.radice.add(this.mesh); this.radice.updateMatrixWorld(true); this.mesh.bind(new T.Skeleton(this.ossa));
    const med = (a: number, b: number) => (a + b) / 2, r = 0.055 * s * t.br, rg = 0.075 * s * t.ga;
    const cap = (o: number, y0: number, y1: number, rr: number, peso: number, x: number): Pezzetto => ({ o, c: new T.Vector3(x, med(y0, y1), 0).sub(this.bind[o]), forma: 'cap', r: rr, h: Math.max(0.02, Math.abs(y0 - y1) / 2 - rr * 0.6), peso });
    this.pezzi = [
      { o: 0, c: new T.Vector3(0, 0.05 * s, 0), forma: 'box', r: 0.13 * s * t.vita, h: 0.11 * s, peso: 0.2 }, { o: 1, c: new T.Vector3(0, 0.17 * s, 0), forma: 'box', r: 0.15 * s * t.vita, h: 0.16 * s, peso: 0.3 }, { o: 2, c: new T.Vector3(0, 0.13 * s, 0), forma: 'ball', r: 0.115 * s, h: 0, peso: 0.08 },
      cap(3, spa, gom, r, 0.035, X), cap(4, gom, pol - 0.12 * s, r * 0.85, 0.035, X + 0.02 * s), cap(6, spa, gom, r, 0.035, -X), cap(7, gom, pol - 0.12 * s, r * 0.85, 0.035, -X - 0.02 * s),
      cap(9, anca, gin, rg, 0.09, xa), cap(10, gin, 0.02, rg * 0.8, 0.05, xa), cap(11, anca, gin, rg, 0.09, -xa), cap(12, gin, 0.02, rg * 0.8, 0.05, -xa)];
  }

  /** Va verso la posa con un po' di inerzia; `k` alto = scatto secco. */
  verso(p: Posa, dt: number, k = 12) {
    const f = 1 - Math.exp(-k * dt);
    for (const n in O) { const i = O[n as Osso], t = p[n as Osso]; const c = this.cur[i]; c.x += ((t?.[0] ?? 0) - c.x) * f; c.y += ((t?.[1] ?? 0) - c.y) * f; c.z += ((t?.[2] ?? 0) - c.z) * f; }
    this.giu += ((p.giu ?? 0) - this.giu) * f; this.avanti += ((p.avanti ?? 0) - this.avanti) * f;
  }
  colpo(x: number, y: number, z: number) { this.vScossa.add(new T.Vector3(x, y, z)); }
  anima(dt: number) {
    this.vScossa.addScaledVector(this.scossa, -190 * dt); this.vScossa.multiplyScalar(Math.exp(-11 * dt)); this.scossa.addScaledVector(this.vScossa, dt);
    const e = new T.Euler(), q = new T.Quaternion(), m = this.mescola > 0 && this.salva ? T.MathUtils.smootherstep(this.mescola, 0, 1) : 0;
    for (let i = 0; i < this.ossa.length; i++) {
      const c = this.cur[i], s = i === 1 ? 1 : i === 2 ? 1.5 : i === 3 || i === 6 ? 0.7 : 0;
      e.set(c.x + this.scossa.x * s, c.y + this.scossa.y * s, c.z + this.scossa.z * s, 'YXZ'); q.setFromEuler(e);
      if (m > 0) this.ossa[i].quaternion.slerpQuaternions(q, this.salva![i], m); else this.ossa[i].quaternion.copy(q);
    }
    const y = this.bind[0].y - this.giu * this.t.s; this.ossa[0].position.set(0, T.MathUtils.lerp(y, this.salvaY, m), this.avanti * this.t.s * (1 - m));
    if (this.mescola > 0) this.mescola -= dt / this.durata;
  }
  puntoOsso(o: Osso, v = new T.Vector3()) { return this.ossa[O[o]].getWorldPosition(v); }

  // ---------- bambola di pezza ----------
  affloscia(vel: T.Vector3, su: number, colpito = 1) {
    if (this.floscio) return this.spingi(vel, su, colpito);
    this.radice.updateMatrixWorld(true); this.floscio = true;
    const wp = new T.Vector3(), wq = new T.Quaternion();
    this.ragazzi = this.pezzi.map((p) => {
      const b = this.ossa[p.o]; b.getWorldPosition(wp); b.getWorldQuaternion(wq); const c = p.c.clone().applyQuaternion(wq).add(wp); c.y = Math.max(c.y, p.r + 0.02);
      const braccio = p.o >= 3 && p.o <= 8, k = 0.75 + caso() * 0.35;
      const corpo = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(c.x, c.y, c.z).setRotation(wq).setLinvel(vel.x * k, vel.y * k + su * (0.8 + caso() * 0.4), vel.z * k)
        .setLinearDamping(0.05).setAngularDamping(p.o === 2 ? 4 : braccio ? 1.6 : 2.2).setCcdEnabled(true));
      const cd = p.forma === 'box' ? R.ColliderDesc.cuboid(p.r, p.h, p.r * 0.68) : p.forma === 'ball' ? R.ColliderDesc.ball(p.r) : R.ColliderDesc.capsule(p.h, p.r);
      mondo.createCollider(cd.setMass(p.peso * this.massa).setFriction(0.75).setRestitution(0.1).setCollisionGroups(strato(BAMBOLA, CASA | MOBILE | PEZZO | FORI)), corpo);
      return corpo;
    });
    const idx = (o: number) => this.pezzi.findIndex((p) => p.o === o);
    for (const p of this.pezzi) {
      const pa = PADRE[p.o]; if (pa < 0) continue; const a = this.pezzi[idx(pa)], A = this.ragazzi[idx(pa)], B = this.ragazzi[idx(p.o)];
      const giunto = this.bind[p.o], a1 = giunto.clone().sub(this.bind[pa]).sub(a.c), a2 = p.c.clone().negate();
      if (p.o === 4 || p.o === 7 || p.o === 10 || p.o === 12) {
        const j = R.JointData.revolute(a1, a2, { x: 1, y: 0, z: 0 }); j.limitsEnabled = true; j.limits = p.o < 9 ? [-2.5, 0.02] : [-0.02, 2.4];
        mondo.createImpulseJoint(j, A, B, true).setContactsEnabled(false);
      } else mondo.createImpulseJoint(R.JointData.spherical(a1, a2), A, B, true).setContactsEnabled(false);
    }
    this.spingi(vel, su, colpito);
  }
  /** Il colpo entra da un punto preciso: quel pezzo parte per primo e si tira dietro gli altri. */
  spingi(vel: T.Vector3, su: number, colpito = 1) {
    const d = vel.clone().normalize(), l = vel.length();
    this.ragazzi.forEach((b, i) => { const k = this.pezzi[i].o === colpito ? 1.35 : 0.8; const v = b.linvel(); b.setLinvel({ x: v.x * 0.2 + vel.x * k, y: Math.max(v.y * 0.3, 0) + su * k, z: v.z * 0.2 + vel.z * k }, true); });
    this.ragazzi[1]?.setAngvel({ x: d.z * -l * 0.7 + (caso() - 0.5) * 5, y: (caso() - 0.5) * 9, z: d.x * l * 0.7 + (caso() - 0.5) * 5 }, true);
  }
  segui() {
    if (!this.floscio) return;
    this.radice.position.set(0, 0, 0); this.radice.rotation.set(0, 0, 0);
    const glob: T.Quaternion[] = []; const inv = new T.Quaternion();
    for (let i = 0; i < this.ossa.length; i++) {
      const k = this.pezzi.findIndex((p) => p.o === i), pa = PADRE[i];
      if (k < 0) { glob[i] = glob[pa].clone().multiply(this.ossa[i].quaternion); continue; }
      const q = q4(this.ragazzi[k].rotation()); glob[i] = q;
      if (pa < 0) { this.ossa[i].quaternion.copy(q); this.ossa[i].position.copy(v3(this.ragazzi[k].translation())).sub(this.pezzi[k].c.clone().applyQuaternion(q)); }
      else this.ossa[i].quaternion.copy(inv.copy(glob[pa]).invert().multiply(q));
    }
  }
  centro(v = new T.Vector3()) { return this.floscio ? v3(this.ragazzi[1].translation(), v) : this.puntoOsso('petto', v); }
  velocita(v = new T.Vector3()) { return this.floscio ? v3(this.ragazzi[1].linvel(), v) : v.set(0, 0, 0); }
  corpi() { return this.ragazzi; }
  spegni() { for (const b of this.ragazzi) mondo.removeRigidBody(b); this.ragazzi = []; this.floscio = false; }
  /** Da terra a in piedi: riparte dalla posa in cui è caduto e si raddrizza. */
  rialza(yaw: number, durata: number) {
    this.segui(); const p = this.ossa[0].position.clone(); const q0 = this.ossa.map((o) => o.quaternion.clone());
    this.spegni(); this.radice.position.set(p.x, 0, p.z); this.radice.rotation.set(0, yaw, 0);
    q0[0].premultiply(new T.Quaternion().setFromEuler(new T.Euler(0, -yaw, 0))); this.salva = q0; this.salvaY = p.y; this.mescola = 1; this.durata = durata; this.cur.forEach((c) => c.set(0, 0, 0)); this.giu = 0;
    this.scossa.set(0, 0, 0); this.vScossa.set(0, 0, 0);
    return p;
  }
  butta(scena: T.Object3D) { this.spegni(); scena.remove(this.radice); this.radice.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); this.mesh.skeleton.dispose(); if (this.specie !== 'gente') this.mat.dispose(); }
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
const tinta = (c: number, lucido = false) => { const k = c + (lucido ? 'l' : ''); if (!tinte.has(k)) tinte.set(k, lucido ? new T.MeshPhongMaterial({ color: c, flatShading: true, shininess: 70, emissive: c, emissiveIntensity: 0.12 }) : new T.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: 0.16 })); return tinte.get(k)!; };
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
    case 'popcorn': { const a = agg('arma', cy(0.062, 0.046, 0.15, 6), tinta(0xb8201a), [0, -0.1, 0.085], 'maR'); for (let i = 0; i < 7; i++) pezzo(a, new T.IcosahedronGeometry(0.024, 0), tinta(0xf0e0a8), Math.cos(i * 2.4) * 0.035, 0.085 + (i % 3) * 0.014, Math.sin(i * 2.4) * 0.035); break; }
    case 'manganello': inMano(cy(0.017, 0.02, 0.5, 7), tinta(0x0c0c10, true), 0.2); break;
    case 'scopa': { const a = inMano(cy(0.013, 0.013, 1.15, 6), legno, 0.3); pezzo(a, bx(0.26, 0.16, 0.05), tinta(0xb89a4a), 0, 0.62, 0); break; }
    case 'ombrello': { const a = inMano(cy(0.008, 0.008, 0.7, 5), ferro, 0.28); pezzo(a, new T.ConeGeometry(0.035, 0.5, 7), tinta(0x17161c), 0, 0.12, 0); break; }
  }
}
