// Chi cavalca e chi è cavalcato: andature (passo, trotto, galoppo) legate alla strada fatta davvero,
// zoccoli fermi quando toccano terra, peso, criniera e coda in ritardo; l'eroe che sale, sta in sella
// con le redini in mano, scende o viene sbalzato. Vale per ogni eroe della scena, anche dell'amico.
import * as THREE from 'three';
import { BALZO_AT, MOUNTS, SALE_SECS, SBALZA_SECS, SCENDE_SECS, type MountId, type MountStage } from '../game/cavalcature';
import type { Unit } from '../game/combat';
import { mostra } from './stalla';
import { buildMount, piega, type MountRig } from './cavalcature';
import { puffTex } from './fxtex';
import { Kit, tieniAsta, type Rig } from './models';
import { backOut, clamp01, easeInOutSine, easeInQuad } from './motion';

export interface RiderHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, color: THREE.Color, g: number): void;
  lowFx(): boolean;
  /** un muro in quel punto (per far arrivare e andare via la bestia da un lato libero) */
  solid(x: number, z: number): boolean;
  /** uno zoccolo ha toccato terra (0..1 quanto forte) */
  passo?(id: MountId, x: number, z: number, k: number): void;
  voce?(id: MountId, x: number, z: number): void;
}

/** Molla a passo fisso: uguale a 30 e a 120 fps. */
function molla(s: { x: number; v: number }, target: number, k: number, c: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (k * (target - s.x) - c * s.v) * h;
    s.x += s.v * h;
  }
}
const M = () => ({ x: 0, v: 0 });
const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => { const t = clamp01(k); return t * t * (3 - 2 * t); };

// ───────────────────────── andature ─────────────────────────

/** fase di ogni zampa nel ciclo: [dietro sinistra, dietro destra, davanti sinistra, davanti destra] */
const PASSO = [0, 0.5, 0.25, 0.75];
const TROTTO = [0, 0.5, 0.5, 0];
const GALOPPO = [0, 0.13, 0.4, 0.55];
const mixFase = (a: number, b: number, k: number) => { let d = b - a; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; return a + d * k; };

export interface Moto {
  /** fase del passo, in cicli */
  ph: number;
  /** velocità ammorbidita (caselle al secondo) */
  v: number;
  /** 0 fermo → 1 in movimento */
  mv: number;
  /** 0 passo → 1 trotto → 2 galoppo */
  g: number;
  pitch: { x: number; v: number };
  roll: { x: number; v: number };
  collo: { x: number; v: number };
  coda: { x: number; v: number };
  codaY: { x: number; v: number };
  crine: { x: number; v: number };
  su: { x: number; v: number };
  /** ultimo stato d'appoggio di ogni zampa */
  giu: boolean[];
  /** impennata 0..1 */
  rampa: number;
  seme: number;
}
export const nuovoMoto = (seme = Math.random() * 10): Moto => ({ ph: seme % 1, v: 0, mv: 0, g: 0, pitch: M(), roll: M(), collo: M(), coda: M(), codaY: M(), crine: M(), su: M(), giu: [true, true, true, true], rampa: 0, seme });

/** quanto può andare avanti (o indietro) uno zoccolo restando a terra: decide la lunghezza del passo */
function portata(m: MountRig, cala: number) {
  let r = 9;
  for (const z of m.zampe) {
    const h = z.hip.y - cala + 0.012;
    r = Math.min(r, Math.sqrt(Math.max(0.01, (z.a + z.b) ** 2 * 0.985 - h * h)));
  }
  return r;
}

const E = new THREE.Euler();
const V = new THREE.Vector3();
const W = new THREE.Vector3();
const Q = new THREE.Quaternion();

/**
 * Un fotogramma dell'andatura. `dist` è la strada fatta adesso: il ciclo avanza solo di quella, e in
 * appoggio lo zoccolo torna indietro esattamente alla velocità del terreno (non scivola mai).
 */
export function andatura(m: MountRig, s: Moto, dt: number, t: number, dist: number, yawRate: number, passo?: (i: number) => void) {
  if (dt <= 0) return;
  const real = dist / dt;
  const pv = s.v;
  s.v += (real - s.v) * (1 - Math.exp(-14 * dt));
  const acc = (s.v - pv) / dt;
  s.mv += ((real > 0.25 ? 1 : 0) - s.mv) * (1 - Math.exp(-9 * dt));
  // il passo diventa trotto e poi galoppo salendo di velocità, senza scatti
  const wantG = s.v < 2.4 ? 0 : s.v < 5.4 ? smooth((s.v - 2.4) / 0.9) : 1 + smooth((s.v - 5.4) / 1.1);
  s.g += (wantG - s.g) * (1 - Math.exp(-7 * dt));
  const kt = clamp01(s.g);
  const kg = clamp01(s.g - 1);
  const H = m.zampe[0].hip.y;
  // frazione d'appoggio e lunghezza del ciclo: l'appoggio non supera mai la portata della zampa
  const duty = mix(mix(0.62, 0.46, kt), 0.215, kg);
  // (al galoppo il busto si abbassa un poco: le zampe arrivano più lontano)
  const cala = s.mv * H * mix(mix(0.012, 0.035, kt), 0.075, kg);
  const lungo = Math.min(portata(m, cala) * 1.86, H * mix(mix(0.9, 0.96, kt), 1.06, kg)) * (0.55 + 0.45 * clamp01(s.v / 1.6));
  const S = Math.max(0.35, lungo / duty);
  s.ph = (s.ph + dist / S) % 1;
  const alza = H * mix(mix(0.13, 0.2, kt), 0.34, kg);

  // corpo: beccheggia al galoppo, rimbalza due volte per ciclo al trotto, dondola al passo
  const a = s.ph * Math.PI * 2;
  const p = m.peso;
  const mv = s.mv;
  const bobT = Math.abs(Math.sin(a)) - 0.6;
  const bobG = Math.sin(a + 0.6);
  const su = mv * p * mix(mix(Math.sin(a * 2) * 0.012, bobT * 0.06, kt), bobG * 0.075, kg) + (1 - mv) * Math.sin(t * 1.7 + s.seme) * 0.006;
  molla(s.su, su, 520, 34, dt);
  const beccheggio = mv * p * mix(mix(Math.sin(a * 2 + 0.7) * 0.012, 0, kt), Math.sin(a - 0.5) * 0.1, kg);
  // partenza: il posteriore spinge e il muso sale; frenata: ci si siede sulle zampe dietro
  molla(s.pitch, beccheggio - Math.max(-0.16, Math.min(0.13, acc * 0.0085)), 260, 22, dt);
  molla(s.roll, mv * mix(Math.sin(a) * 0.028, 0, kt) - Math.max(-0.2, Math.min(0.2, yawRate * 0.03 * Math.min(1, s.v / 5))), 120, 15, dt);
  const ramp = s.rampa;
  const b = m.body;
  const pitch = s.pitch.x - ramp * 0.62;
  E.set(pitch, 0, s.roll.x, 'XYZ');
  b.rotation.copy(E);
  // si gira attorno al centro del busto, non attorno alla terra (impennata: attorno alle anche dietro)
  const zc = mix(0, m.zampe[0].hip.z, ramp);
  V.set(0, m.perno, zc).applyEuler(E);
  b.position.set(-V.x, m.perno + s.su.x - cala - V.y - ramp * 0.06, zc - V.z);

  // zampe
  Q.setFromEuler(E);
  for (const z of m.zampe) {
    const i = z.i;
    const f0 = mixFase(mixFase(PASSO[i], TROTTO[i], kt), GALOPPO[i], kg);
    let f = (s.ph + 1 - f0) % 1;
    if (f < 0) f += 1;
    const sweep = duty * S;
    const giu = f < duty;
    let dz: number;
    let y = 0;
    if (giu) dz = sweep * (0.5 - f / duty);
    else {
      const k = (f - duty) / (1 - duty);
      const e = easeInOutSine(k);
      dz = sweep * (e - 0.5);
      // la zampa si raccoglie in fretta e poi si allunga per l'appoggio
      y = Math.sin(Math.min(1, k * 1.08) * Math.PI) ** 0.85 * alza;
    }
    dz *= mv;
    y *= mv;
    if (giu && !s.giu[i] && mv > 0.5) passo?.(i);
    s.giu[i] = giu;
    const front = i > 1;
    // l'anca segue il busto che si inclina: lo zoccolo invece resta dove sta il terreno
    W.copy(z.hip).applyQuaternion(Q).add(b.position);
    // riposo: zampe un filo aperte, il peso passa da una all'altra; ogni tanto una zampa raspa
    const zR = z.hip.z + (front ? 0.02 : -0.02);
    const raspa = front && i === 3 ? Math.max(0, Math.sin(t * 0.43 + s.seme * 3)) ** 24 * (1 - mv) * (1 - ramp) : 0;
    let fz = zR + dz + raspa * (0.12 + Math.sin(t * 7) * 0.1);
    let fy = y + raspa * (0.06 + Math.max(0, Math.cos(t * 7)) * 0.05);
    if (ramp > 0 && front) {
      // impennata: le zampe davanti si raccolgono e scalciano l'aria
      const r = smooth(ramp * 1.4);
      const kick = Math.sin(t * 15 + (i === 2 ? 0 : 2.2)) * 0.11;
      fz = mix(fz, W.z + 0.3 + kick, r);
      fy = mix(fy, W.y - H * 0.52 + kick * 0.6, r);
    }
    z.su.position.copy(W);
    // il muso di lato segue il rollio
    z.su.rotation.z = s.roll.x * 0.4;
    piega(z, fz - W.z, fy - W.y);
  }

  // collo e testa: contrappeso del busto, con un attimo di ritardo; da fermo si guarda attorno
  const cenno = mv * mix(mix(Math.sin(a * 2 - 0.6) * 0.07, Math.sin(a * 2) * 0.02, kt), Math.sin(a - 1.4) * 0.12, kg);
  const riposo = (1 - mv) * (Math.sin(t * 0.55 + s.seme) * 0.05 + Math.max(0, Math.sin(t * 0.21 + s.seme * 2)) ** 6 * 0.35);
  // al galoppo il collo si allunga in avanti
  molla(s.collo, -beccheggio * 0.9 + cenno + riposo + kg * 0.2 * mv + Math.max(-0.12, Math.min(0.12, acc * 0.006)) - ramp * 0.25, 130, 13, dt);
  const rc = m.collo.userData.r0 as THREE.Euler;
  const rt = m.testa.userData.r0 as THREE.Euler;
  const guarda = (1 - mv) * Math.sin(t * 0.37 + s.seme) * 0.22 + Math.max(-0.35, Math.min(0.35, yawRate * 0.09));
  m.collo.rotation.set(rc.x + s.collo.x, rc.y + guarda * 0.5, rc.z);
  m.testa.rotation.set(rt.x - s.collo.x * 0.55 + (1 - mv) * Math.sin(t * 0.9 + s.seme) * 0.04, rt.y + guarda * 0.7, rt.z + (1 - mv) * Math.max(0, Math.sin(t * 0.31 + 1 + s.seme)) ** 30 * Math.sin(t * 28) * 0.18);

  // criniera e coda: molle poco smorzate, arrivano tardi e vanno un poco oltre
  molla(s.crine, mv * (0.1 + 0.42 * clamp01(s.v / 9)) + s.collo.v * 0.06 - acc * 0.012, 85, 6.5, dt);
  m.criniera.forEach((o, i) => {
    const r0 = o.userData.r0 as THREE.Euler;
    const f = Math.sin(t * (7 + kg * 6) - i * 0.9) * (0.03 + 0.07 * mv);
    o.rotation.set(r0.x - Math.max(-0.4, Math.min(0.75, s.crine.x)) * 0.75 + f, r0.y, r0.z + f * 0.8 - Math.max(-0.3, Math.min(0.3, yawRate * 0.05)));
  });
  molla(s.coda, mv * (0.35 + 0.75 * clamp01(s.v / 8.5)) - acc * 0.02 + s.su.v * 0.12, 60, 6, dt);
  molla(s.codaY, -yawRate * 0.12, 45, 5, dt);
  const scaccia = (1 - mv) * Math.sin(t * 1.3 + s.seme) * 0.22 + Math.max(0, Math.sin(t * 0.5 + s.seme)) ** 12 * Math.sin(t * 9) * 0.5 * (1 - mv);
  m.coda.forEach((o, i) => {
    const r0 = o.userData.r0 as THREE.Euler;
    const w = Math.sin(a * (kg > 0.5 ? 1 : 2) - i * 0.9) * 0.09 * mv;
    o.rotation.set(r0.x + Math.max(-0.3, Math.min(1.25, s.coda.x)) * (i ? 0.16 : 0.62) + w, r0.y, r0.z + (scaccia + Math.max(-0.7, Math.min(0.7, s.codaY.x))) * (i ? 0.45 : 0.5));
  });
  if (m.faville) {
    m.faville.rotation.y = t * 0.7;
    m.faville.position.y = Math.sin(t * 1.3) * 0.08;
  }
}

// ───────────────────────── in sella ─────────────────────────

/** Le redini: due strisce di cuoio dagli anelli del morso alla mano, che cedono al centro. */
class Redini {
  mesh: THREE.Mesh;
  private pos: Float32Array;
  private static N = 7;
  constructor(mat: THREE.Material) {
    const n = Redini.N;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(2 * n * 3 * 3);
    const nor = new Float32Array(this.pos.length);
    for (let i = 0; i < nor.length; i += 3) nor[i + 1] = 1;
    const col = new Float32Array(this.pos.length);
    const c = new THREE.Color('#5a3422');
    for (let i = 0; i < col.length; i += 3) c.toArray(col, i);
    const idx: number[] = [];
    for (let r = 0; r < 2; r++) for (let j = 0; j < n - 1; j++) for (let k = 0; k < 3; k++) {
      const a = (r * n + j) * 3 + k, b = (r * n + j) * 3 + ((k + 1) % 3);
      idx.push(a, a + 3, b, b, a + 3, b + 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
  }
  /** a e b sono i due anelli, h la mano; tutto nelle coordinate della cavalcatura */
  tendi(a: THREE.Vector3, b: THREE.Vector3, h: THREE.Vector3, cede: number) {
    const n = Redini.N;
    let o = 0;
    for (let r = 0; r < 2; r++) {
      const p = r ? b : a;
      const s = r ? 1 : -1;
      for (let j = 0; j < n; j++) {
        const u = j / (n - 1);
        const arco = Math.sin(u * Math.PI);
        // passano di fianco al collo e si incontrano nella mano
        const x = p.x + (h.x - p.x) * u + s * arco * 0.07;
        const y = p.y + (h.y - p.y) * u - arco * cede;
        const z = p.z + (h.z - p.z) * u;
        const w = 0.012;
        this.pos.set([x - w, y, z, x + w, y, z, x, y + w * 1.4, z], o);
        o += 9;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true;
  }
}

/** Mano sinistra di ogni corpo, nelle coordinate del braccio: serve per le redini. */
const MANO: Record<string, number> = { ferro: -0.58, ignazio: -0.24 };

type Fase = MountStage | 'sosta' | 'via';

interface Vista {
  id: MountId;
  /** eroe che la usa */
  uid: number;
  rig: MountRig;
  moto: Moto;
  fase: Fase;
  t: number;
  x: number;
  z: number;
  yaw: number;
  /** da dove arriva */
  dax: number;
  daz: number;
  /** dove se ne va */
  vx: number;
  vz: number;
  redini: Redini;
  blob: THREE.Mesh;
  siede: { x: number; v: number };
  /** l'eroe è già in groppa (per l'atterraggio in sella) */
  su: boolean;
  lastYaw: number;
  scala: number;
  polvere: number;
}

const HERO_K = 1.18;
const EROE_ANCA = 0.37;

export class CavalliLayer {
  private viste: Vista[] = [];
  private pronte = new Map<MountId, { rig: MountRig; redini: Redini }[]>();
  private kit = new Kit();
  private dust = new THREE.Color('#b8a27e');
  private luna = new THREE.Color('#9beeff');
  private grassD = new THREE.Color('#7f8a58');
  private t = 0;
  private lastPasso = 0;

  constructor(
    private scene: THREE.Scene,
    private hooks: RiderHooks,
  ) {
    // ombra morbida e allungata, come quella del carro
    this.blobMat = new THREE.MeshBasicMaterial({ map: typeof document === 'undefined' ? null : puffTex(), color: '#000000', transparent: true, opacity: 0.6, depthWrite: false });
  }
  private blobGeo = new THREE.PlaneGeometry(1, 1);
  private blobMat: THREE.MeshBasicMaterial;

  private fai(id: MountId) {
    const rig = buildMount(id);
    const mat = this.kit.mat('#ffffff', { vc: true });
    return { rig, redini: new Redini(mat) };
  }

  /** Una di ognuna, pronta all'uso: si compila e si costruisce prima di giocare, non al primo fischio. */
  warmObjects(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    mostra();
    for (const m of MOUNTS) {
      if (!this.pronte.get(m.id)?.length) this.pronte.set(m.id, [this.fai(m.id)]);
      const p = this.pronte.get(m.id)![0];
      // una copia: chi prova i campioni li smonta pezzo per pezzo, e la bestia vera resterebbe vuota
      const g = new THREE.Group();
      g.add(p.rig.root.clone(), p.redini.mesh.clone());
      out.push(g);
    }
    return out;
  }

  private prendi(id: MountId) {
    const p = this.pronte.get(id)?.pop() ?? this.fai(id);
    p.rig.root.scale.setScalar(1);
    this.scene.add(p.rig.root);
    p.rig.root.add(p.redini.mesh);
    p.redini.mesh.visible = false;
    return p;
  }
  private rendi(v: Vista) {
    v.rig.root.removeFromParent();
    v.blob.removeFromParent();
    const l = this.pronte.get(v.id) ?? [];
    l.push({ rig: v.rig, redini: v.redini });
    this.pronte.set(v.id, l);
  }

  clear() {
    for (const v of this.viste) this.rendi(v);
    this.viste = [];
  }

  /** la vista della cavalcatura di questo eroe, se c'è */
  di(uid: number): Vista | undefined {
    return this.viste.find((v) => v.uid === uid && (v.fase === 'sella' || v.fase === 'sale' || v.fase === 'scende' || v.fase === 'sbalza'));
  }

  /** quanto l'eroe è in sella (0 a piedi, 1 in groppa): per la camera e le scritte sopra la testa */
  alto(uid: number): number {
    const v = this.di(uid);
    if (!v) return 0;
    return v.fase === 'sella' ? 1 : v.fase === 'sale' ? smooth((v.t - BALZO_AT) / (SALE_SECS - BALZO_AT)) : 1 - smooth(v.t / (v.fase === 'scende' ? SCENDE_SECS : SBALZA_SECS));
  }

  /** direzione libera da muri per almeno `r` caselle, di preferenza dietro a chi guarda in `face` */
  private libera(x: number, z: number, face: number, r: number): [number, number, number] {
    let best: [number, number, number] = [-Math.sin(face), -Math.cos(face), 0];
    let bs = -1;
    for (let i = 0; i < 12; i++) {
      const a = face + Math.PI + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI) / 6;
      const dx = Math.sin(a), dz = Math.cos(a);
      let d = 0;
      while (d < r && !this.hooks.solid(x + dx * (d + 0.6), z + dz * (d + 0.6))) d += 0.6;
      const s = Math.min(d, r) - Math.ceil(i / 2) * 0.35;
      if (s > bs) (bs = s), (best = [dx, dz, Math.min(d, r)]);
    }
    return best;
  }

  private nuova(u: Unit, id: MountId, fase: Fase): Vista {
    const p = this.prendi(id);
    const blob = new THREE.Mesh(this.blobGeo, this.blobMat);
    blob.rotation.x = -Math.PI / 2;
    blob.renderOrder = 1;
    this.scene.add(blob);
    return { id, uid: u.id, rig: p.rig, redini: p.redini, moto: nuovoMoto(), fase, t: 0, x: u.x, z: u.z, yaw: u.face, dax: 0, daz: 0, vx: 0, vz: 1, blob, siede: M(), su: fase === 'sella', lastYaw: u.face, scala: 1, polvere: 0 };
  }

  private trova(u: Unit, units: readonly Unit[]): Vista | undefined {
    const mia = this.viste.find((v) => v.uid === u.id && v.fase !== 'via');
    if (mia) return mia;
    // cambio d'eroe in campo: la bestia è la stessa, cambia chi ci sta sopra
    const orfana = this.viste.find((v) => v.fase === 'sella' && v.id === u.mount?.id && Math.hypot(v.x - u.x, v.z - u.z) < 1.5 && !units.some((o) => o.id === v.uid && !o.dead));
    if (orfana) orfana.uid = u.id;
    return orfana;
  }

  /**
   * Dopo la posa a piedi di un eroe: se ha una cavalcatura, lo mette in sella (o a metà del salto).
   * `yaw` è l'angolo ammorbidito della vista.
   */
  siedi(u: Unit, rig: Rig, yaw: number, dt: number, units: readonly Unit[], defId: string) {
    const st = u.mount;
    let v = this.trova(u, units);
    if (!st) {
      if (v && v.fase !== 'sosta') this.lascia(v, u);
      if (rig.legL && rig.legL.rotation.z) rig.legL.rotation.z = 0;
      if (rig.legR && rig.legR.rotation.z) rig.legR.rotation.z = 0;
      return;
    }
    if (v && v.id !== st.id) {
      this.manda(v);
      v = undefined;
    }
    if (!v) {
      v = this.nuova(u, st.id, st.st);
      this.viste.push(v);
      if (st.st === 'sale') {
        // arriva al galoppo da un lato libero, dietro a chi fischia
        const [dx, dz, d] = this.libera(u.x, u.z, u.face, 8);
        v.x = v.dax = u.x + dx * d;
        v.z = v.daz = u.z + dz * d;
        v.yaw = Math.atan2(-dx, -dz);
        v.scala = 0.05;
      }
    } else if (v.fase !== st.st) {
      if (st.st === 'sale') {
        v.dax = v.x;
        v.daz = v.z;
        v.su = false;
      }
      if (st.st === 'sella' && !v.su) this.inGroppa(v);
      if (st.st === 'scende' || st.st === 'sbalza') {
        v.redini.mesh.visible = false;
        v.su = false;
        if (st.st === 'sbalza') this.hooks.voce?.(v.id, v.x, v.z);
      }
      v.fase = st.st;
      v.t = 0;
    }
    v.t += dt;
    const m = v.rig;
    const px = v.x;
    const pz = v.z;
    if (v.fase === 'sella') {
      v.x = u.x;
      v.z = u.z;
      v.yaw = yaw;
      v.scala = 1;
    } else if (v.fase === 'sale') {
      // corre fin qui e frena di fianco; durante il balzo si infila sotto
      const k = clamp01(v.t / BALZO_AT);
      const e = k < 0.7 ? k * 1.12 : 0.784 + (1 - (1 - (k - 0.7) / 0.3) ** 2) * 0.216;
      const kb = smooth((v.t - BALZO_AT) / (SALE_SECS - BALZO_AT));
      const lx = Math.cos(yaw) * 0.8 * (1 - kb);
      const lz = -Math.sin(yaw) * 0.8 * (1 - kb);
      v.x = mix(v.dax, u.x + lx, Math.min(1, e));
      v.z = mix(v.daz, u.z + lz, Math.min(1, e));
      const verso = k < 0.8 && Math.hypot(u.x - v.x, u.z - v.z) > 1.2 ? Math.atan2(u.x + lx - v.dax, u.z + lz - v.daz) : yaw;
      v.yaw += giro(verso - v.yaw) * Math.min(1, dt * 9);
      if (kb > 0.6) v.yaw += giro(yaw - v.yaw) * Math.min(1, dt * 20);
      v.scala = Math.max(v.scala, backOut(clamp01(v.t / 0.28), 1.4));
    }
    const yr = dt > 0 ? giro(v.yaw - v.lastYaw) / dt : 0;
    v.lastYaw = v.yaw;
    const dist = Math.min(1.2, Math.hypot(v.x - px, v.z - pz));
    v.moto.rampa += ((v.fase === 'sbalza' ? Math.sin(clamp01(v.t / 0.55) * Math.PI) : 0) - v.moto.rampa) * Math.min(1, dt * 16);
    this.muovi(v, dt, dist, Math.max(-8, Math.min(8, yr)));

    // ── chi cavalca ──
    const sc = rig.root.scale.x || HERO_K;
    const anca = (rig.legL?.position.y ?? EROE_ANCA) * sc;
    m.root.updateMatrixWorld(true);
    V.copy(m.sella).applyMatrix4(m.body.matrixWorld);
    // chi cavalca assorbe i colpi: segue la sella con un attimo di ritardo, senza mai entrarci dentro
    molla(v.siede, V.y, 420, 30, dt);
    if (Math.abs(v.siede.x - V.y) > 0.3 || v.fase !== 'sella') (v.siede.x = V.y), (v.siede.v = 0);
    const sy = Math.max(V.y - 0.015, Math.min(V.y + 0.09, v.siede.x)) - anca + 0.035;
    const g = v.moto;
    const kg = clamp01(g.g - 1) * g.mv;
    const kt = clamp01(g.g) * g.mv * (1 - kg);
    // al trotto si batte la sella, al galoppo ci si alza sulle staffe e ci si piega in avanti
    const batte = kt * Math.max(0, Math.sin(g.ph * Math.PI * 4)) * 0.05 + kg * 0.05;
    const posa = v.fase === 'sella' ? 1 : v.fase === 'sale' ? smooth((v.t - BALZO_AT) / (SALE_SECS - BALZO_AT)) : 1 - smooth(v.t / (v.fase === 'scende' ? SCENDE_SECS * 0.8 : SBALZA_SECS * 0.45));
    const y0 = rig.root.position.y;
    if (v.fase === 'sella') rig.root.position.set(V.x, sy + batte, V.z);
    else if (v.fase === 'sale') {
      const kb = clamp01((v.t - BALZO_AT) / (SALE_SECS - BALZO_AT));
      const e = easeInOutSine(kb);
      // si piega sulle gambe, spicca il salto e ricade in sella
      rig.root.position.y = y0 + e * sy + Math.sin(kb * Math.PI) * 0.42;
      rig.root.position.x = mix(u.x, V.x, e);
      rig.root.position.z = mix(u.z, V.z, e);
      if (v.t < BALZO_AT) {
        // fischia con due dita e si volta a guardare chi arriva
        const f = smooth(v.t / 0.12) * (1 - smooth((v.t - 0.42) / 0.2));
        if (rig.armL) {
          rig.armL.rotation.x = mix(rig.armL.rotation.x, -2.35, f);
          rig.armL.rotation.z = mix(rig.armL.rotation.z, 0.75, f);
        }
        if (rig.head) rig.head.rotation.y += giro(Math.atan2(v.x - u.x, v.z - u.z) - yaw) * 0.45 * smooth((v.t - 0.2) / 0.2) * (1 - smooth((v.t - 0.6) / 0.12));
        const giu = smooth((v.t - BALZO_AT + 0.16) / 0.14) * 0.14;
        rig.body.scale.y *= 1 - giu;
        rig.body.scale.x *= 1 + giu * 0.5;
        rig.body.scale.z *= 1 + giu * 0.5;
      }
      if (kb >= 0.97 && !v.su) this.inGroppa(v);
    } else {
      const T = v.fase === 'scende' ? SCENDE_SECS : SBALZA_SECS;
      const k = clamp01(v.t / T);
      if (v.fase === 'scende') rig.root.position.y = y0 + sy * (1 - easeInQuad(k)) + Math.sin(k * Math.PI) * 0.22;
      else {
        // in aria a gambe all'aria: un giro su sé stesso, poi a terra di schiena e di nuovo in piedi
        rig.root.position.y = y0 + sy * (1 - k * k) + Math.sin(Math.min(1, k * 1.05) * Math.PI) * 0.75;
        const th = -Math.PI * 2 * easeInOutSine(k);
        rig.body.rotation.x = th;
        // gira attorno alla vita, non attorno ai piedi
        rig.body.position.y += 0.6 * (1 - Math.cos(th));
        rig.body.position.z -= 0.6 * Math.sin(th);
      }
    }
    if (posa <= 0.001) return;
    // gambe attorno ai fianchi, piedi verso le staffe
    const apri = 0.56 + (m.larga - 0.2) * 1.9;
    const av = -0.36 + kg * 0.2 + (v.fase === 'scende' ? 0.3 : 0);
    for (const [leg, s] of [[rig.legL, -1], [rig.legR, 1]] as const) {
      if (!leg) continue;
      leg.rotation.x = mix(leg.rotation.x, av, posa);
      leg.rotation.z = s * apri * posa;
    }
    if (v.fase === 'sbalza') return;
    // busto: contrappeso al beccheggio, in avanti al galoppo, si inclina nelle curve con la bestia
    const lean = 0.03 + kg * 0.26 + kt * 0.06 - m.body.rotation.x * 0.45;
    const b = rig.body;
    b.rotation.x = mix(b.rotation.x, lean, posa);
    b.rotation.y = mix(b.rotation.y, 0, posa);
    b.rotation.z = mix(b.rotation.z, m.body.rotation.z * 0.9 + g.mv * (1 - kt) * Math.sin(g.ph * Math.PI * 2) * 0.03, posa);
    b.position.set(b.position.x * (1 - posa), mix(b.position.y, rig.hover, posa), b.position.z * (1 - posa));
    b.scale.y = mix(b.scale.y, b.scale.x > 0 ? (b.scale.x + b.scale.z) / 2 : 1, posa * 0.5);
    if (rig.head) rig.head.rotation.x = mix(rig.head.rotation.x, -lean * 0.8, posa);
    // la mano sinistra tiene le redini, la destra l'arma lungo il fianco
    const dai = Math.sin(g.ph * Math.PI * 2 * (kg > 0.5 ? 1 : 2) - 0.8) * (0.05 + kg * 0.12) * g.mv;
    if (rig.armL) {
      rig.armL.rotation.x = mix(rig.armL.rotation.x, -0.95 - kg * 0.2 + dai, posa);
      rig.armL.rotation.z = mix(rig.armL.rotation.z, 0.34, posa);
    }
    if (rig.armR) {
      rig.armR.rotation.x = mix(rig.armR.rotation.x, (rig.asta ? -0.55 : 0.12) + dai * 0.4 - kg * 0.1, posa);
      rig.armR.rotation.z = mix(rig.armR.rotation.z, rig.asta ? 0.5 : 0.62, posa);
    }
    if (rig.asta) {
      rig.asta.su = 1;
      rig.asta.tot = -2.95 + kg * 0.12;
      tieniAsta(rig);
    }
    const tiene = v.fase === 'sella' || (v.fase === 'sale' && v.su);
    v.redini.mesh.visible = tiene;
    if (tiene && rig.armL) {
      rig.root.updateMatrixWorld(true);
      const inv = W.set(0, MANO[defId] ?? -0.4, 0.05).applyMatrix4(rig.armL.matrixWorld);
      m.root.worldToLocal(inv);
      const h = this.hand.copy(inv);
      const A = this.ra.copy(m.morso[0]).applyMatrix4(m.testa.matrixWorld);
      const B = this.rb.copy(m.morso[1]).applyMatrix4(m.testa.matrixWorld);
      m.root.worldToLocal(A);
      m.root.worldToLocal(B);
      v.redini.tendi(A, B, h, 0.05 + 0.05 * (1 - kg) + Math.abs(g.collo.v) * 0.02);
    }
  }
  private hand = new THREE.Vector3();
  private ra = new THREE.Vector3();
  private rb = new THREE.Vector3();

  /** il sedere tocca la sella: la bestia cede sotto il peso e si rialza */
  private inGroppa(v: Vista) {
    v.su = true;
    v.moto.su.v -= 1.1;
    v.moto.pitch.v += 0.5;
    v.siede.v = 0;
  }

  /** L'eroe è a piedi: la bestia resta un poco lì vicino, poi torna alla stalla. */
  private lascia(v: Vista, u: Unit) {
    v.redini.mesh.visible = false;
    if (v.fase === 'sbalza' || (v.fase === 'sale' && v.t < BALZO_AT * 0.9)) this.manda(v);
    else {
      v.fase = 'sosta';
      v.t = 0;
    }
    v.uid = u.id;
  }
  /** Se ne va al trotto verso un lato libero e sparisce in uno sbuffo di polvere. */
  private manda(v: Vista) {
    const [dx, dz] = this.libera(v.x, v.z, v.yaw + Math.PI, 9);
    v.redini.mesh.visible = false;
    v.fase = 'via';
    v.t = 0;
    v.vx = dx;
    v.vz = dz;
  }

  private muovi(v: Vista, dt: number, dist: number, yr: number) {
    const m = v.rig;
    m.root.position.set(v.x, 0, v.z);
    m.root.rotation.y = v.yaw;
    m.root.scale.setScalar(Math.max(0.01, v.scala));
    andatura(m, v.moto, dt, this.t, dist, yr, (i) => this.zoccolo(v, i));
    v.blob.position.set(v.x, 0.025, v.z);
    v.blob.rotation.set(-Math.PI / 2, 0, v.yaw);
    v.blob.scale.set(1.35 * v.scala, 2.9 * v.scala, 1);
  }

  private zoccolo(v: Vista, i: number) {
    const m = v.rig;
    const z = m.zampe[i];
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    const wx = v.x + z.hip.x * c + z.hip.z * s;
    const wz = v.z - z.hip.x * s + z.hip.z * c;
    const k = clamp01(v.moto.v / 9);
    if (this.t - this.lastPasso > 0.05) {
      this.lastPasso = this.t;
      this.hooks.passo?.(v.id, wx, wz, 0.35 + k * 0.65);
    }
    const n = this.hooks.lowFx() ? 1 : Math.round(1 + k * 2);
    for (let j = 0; j < n; j++) this.hooks.spark(wx + (Math.random() - 0.5) * 0.14, 0.06, wz + (Math.random() - 0.5) * 0.14, -s * (0.3 + k * 1.3) + (Math.random() - 0.5) * 0.7, 0.35 + Math.random() * (0.4 + k * 0.7), -c * (0.3 + k * 1.3) + (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 0.25, 0.07 + Math.random() * 0.06 + k * 0.03, j % 2 ? this.grassD : this.dust, 1.4);
    // il cervo lascia una scia di luce dove posa gli zoccoli
    if (v.id === 'cervo') for (let j = 0; j < 2; j++) this.hooks.spark(wx, 0.08, wz, (Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.6, (Math.random() - 0.5) * 0.4, 0.8 + Math.random() * 0.5, 0.05 + Math.random() * 0.03, this.luna, -0.3);
  }

  /** Ogni fotogramma, dopo gli eroi: chi aspetta, chi se ne va e le bestie in mostra nella stalla. */
  frame(dt: number, units: readonly Unit[], cx: number, cz: number) {
    this.t += dt;
    for (const v of this.viste) {
      const u = units.find((o) => o.id === v.uid && !o.dead);
      if (!u && v.fase !== 'via') this.manda(v);
      v.rig.root.visible = v.blob.visible = Math.abs(v.x - cx) < 30 && Math.abs(v.z - cz) < 26;
      if (v.fase === 'sosta') {
        v.t += dt;
        v.lastYaw = v.yaw;
        this.muovi(v, dt, 0, 0);
        if (v.t > 7 || (u && Math.hypot(u.x - v.x, u.z - v.z) > 9)) this.manda(v);
      } else if (v.fase === 'via') {
        v.t += dt;
        const want = Math.atan2(v.vx, v.vz);
        const d = giro(want - v.yaw);
        v.yaw += Math.max(-4.5 * dt, Math.min(4.5 * dt, d));
        const sp = Math.min(7, v.t * 6) * (Math.abs(d) > 1.2 ? 0.25 : 1);
        const st = sp * dt;
        v.x += Math.sin(v.yaw) * st;
        v.z += Math.cos(v.yaw) * st;
        v.moto.rampa *= Math.exp(-dt * 8);
        const fine = clamp01((v.t - 1.5) / 0.4);
        v.scala = 1 - easeInQuad(fine);
        if (fine > 0 && Math.random() < dt * 40) this.hooks.spark(v.x + (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.7, v.z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5), 0.6 + Math.random(), (Math.random() - 0.5), 0.6, 0.16, v.id === 'cervo' ? this.luna : this.dust, 0.2);
        this.muovi(v, dt, st, Math.max(-6, Math.min(6, giro(v.yaw - v.lastYaw) / Math.max(dt, 1e-4))));
        v.lastYaw = v.yaw;
      }
    }
    const via = this.viste.filter((v) => v.fase === 'via' && v.t >= 1.95);
    if (via.length) {
      for (const v of via) this.rendi(v);
      this.viste = this.viste.filter((v) => !via.includes(v));
    }
  }
}
