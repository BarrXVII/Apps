// Pippo, la calopsite tutta grigia mascotte della locanda di Fabio e Antonella.
// Sta appollaiato sui mobili (mensola del camino, bancone, tavoli, paravento, il suo trespolo),
// ogni tanto vola ad arco da un posto all'altro sbattendo le ali e fischietta il suo motivetto.
import * as THREE from 'three';
import { Kit, at, compactRig, group, type Rig } from './models';
import { sheet, type V3 } from './forme-corpi';
import { limb } from './mostri';

const GREY = '#74747c';
const GREY_D = '#4c4c54';
const GREY_L = '#9c9ca4';

export interface Perch {
  x: number;
  y: number;
  z: number;
}

export class Pippo {
  root = new THREE.Group();
  /** il trespolo sul bancone (sta fermo nella locanda) */
  stand = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private crest = new THREE.Group();
  private wingL = new THREE.Group();
  private wingR = new THREE.Group();
  private tail = new THREE.Group();
  private perches: Perch[];
  private at = 0;
  private from: Perch;
  private to: Perch;
  /** secondi di volo (0 se è appollaiato) */
  private fly = 0;
  private flyLen = 1;
  private wait = 4;
  private nextWhistle = 3;
  private whistleT = 0;
  private whistled = false;
  private face = 0;

  constructor(perches: Perch[]) {
    this.perches = perches;
    this.from = this.to = perches[0];
    const k = new Kit();
    // corpo a goccia in un volume solo, petto chiaro a piumette, coda lunga e sottile
    this.body.add(k.loft([{ p: [0, -0.13, -0.05], w: 0.045, d: 0.05, l: 0.85 }, { p: [0, -0.08, -0.02], w: 0.085, d: 0.09, l: 0.94 }, { p: [0, 0.0, 0.01], w: 0.102, d: 0.108, l: 1.02 }, { p: [0, 0.08, 0.02], w: 0.085, d: 0.088, l: 1.07 }, { p: [0, 0.14, 0.03], w: 0.062, d: 0.062, l: 1.08 }], GREY, undefined, { seg: 11 }));
    this.body.add(k.loft([{ p: [0, -0.09, 0.035], w: 0.05, d: 0.045 }, { p: [0, -0.01, 0.062], w: 0.076, d: 0.06 }, { p: [0, 0.08, 0.06], w: 0.058, d: 0.05 }], GREY_L, undefined, { seg: 9 }));
    for (const [x, y] of [[-0.03, 0.03], [0.03, 0.03], [0, -0.005], [-0.035, -0.04], [0.035, -0.04]]) this.body.add(k.loft([{ p: [x, y + 0.01, 0.112 - Math.abs(x) * 0.5], w: 0.02, d: 0.008 }, { p: [x, y - 0.018, 0.116 - Math.abs(x) * 0.5], w: 0.004, d: 0.004, l: 1.2 }], '#b4b4bc', undefined, { seg: 5 }));
    // la coda è un ventaglietto di penne lunghe: quelle al centro le più lunghe
    this.tail.position.set(0, -0.15, -0.15);
    this.tail.rotation.x = -2.4;
    for (const [i, len] of [[-2, 0.3], [2, 0.3], [-1, 0.38], [1, 0.38], [0, 0.44]] as const) this.tail.add(k.geo(sheet((u, v) => [i * 0.012 * (0.4 + v) + (u - 0.5) * 0.034 * (v > 0.9 ? 0.45 : 0.8 + v * 0.3), -0.2 + v * len, 0.006 * (2 - Math.abs(i))], 2, 4, 0.008, i % 2 ? GREY_D : GREY, (_u, v) => 1.15 - v * 0.35)));
    this.body.add(this.tail);
    for (const [w, side] of [[this.wingL, -1], [this.wingR, 1]] as const) {
      // ala chiusa sul fianco: bombata, con la macchia bianca di tutte le calopsiti grigie e le punte scure
      const f = (l: number, y0: number, y1: number, z0: number, z1: number) => (u: number, v: number): V3 => {
        const q = side > 0 ? 1 - u : u; // 0 = punta dietro, 1 = spalla davanti
        const top = y1 - Math.pow(1 - q, 1.6) * (y1 - y0) * 0.85;
        const bot = y0 + Math.pow(q, 4) * (y1 - y0) * 0.55 - (v < 0.01 && Math.round(q * 8) % 2 ? 0.016 : 0);
        return [side * (0.012 + l + Math.sin(q * Math.PI) * Math.sin((0.2 + v * 0.8) * Math.PI) * 0.03), bot + (top - bot) * v, z0 + (z1 - z0) * q];
      };
      w.add(k.geo(sheet(f(0, -0.13, 0.05, -0.19, 0.085), 8, 4, 0.02, GREY_D, (_u, v) => 0.72 + v * 0.5)));
      w.add(k.geo(sheet(f(0.013, -0.06, 0.03, -0.1, 0.062), 8, 2, 0.008, '#f0f0f4', (_u, v) => 0.88 + v * 0.15)));
      w.position.set(side * 0.088, 0.06, 0);
      this.body.add(w);
    }
    // testa tonda, becco a uncino, occhi neri lucidi col riflesso, guance chiare
    this.head.add(k.loft([{ p: [0, -0.075, -0.005], w: 0.06, d: 0.06, l: 0.92 }, { p: [0, -0.03, 0.0], w: 0.086, d: 0.086 }, { p: [0, 0.025, 0.0], w: 0.088, d: 0.088, l: 1.06 }, { p: [0, 0.07, -0.005], w: 0.055, d: 0.058, l: 1.12 }], GREY_L, undefined, { seg: 11 }));
    this.head.add(limb(k, [[0, 0.004, 0.075], [0, -0.01, 0.105], [0, -0.042, 0.1]], [0.026, 0.021, 0.004], '#e8e0d0', { n: 5, seg: 7 }));
    for (const x of [-1, 1]) {
      this.head.add(at(k.sph(0.024, '#e8e8ee', undefined, 8), x * 0.056, 0.016, 0.05), at(k.sph(0.019, '#0c0c10', { rough: 0.2 }, 8), x * 0.061, 0.017, 0.058), at(k.sph(0.0065, '#ffffff', { emissive: '#ffffff', ei: 0.7 }, 5), x * 0.066, 0.026, 0.074));
      this.head.add(k.loft([{ p: [x * 0.058, -0.028, 0.036], w: 0.026 }, { p: [x * 0.071, -0.029, 0.043], w: 0.021 }], '#c8c8d0', undefined, { seg: 8, side: [0, 0, 1] }));
    }
    // ciuffo alto e ricurvo all'indietro: è la cosa che fa riconoscere subito una calopsite
    for (let i = 0; i < 6; i++) {
      const len = 0.13 + i * 0.024;
      const lean = 0.12 + i * 0.13;
      const sx = (i % 2 ? 1 : -1) * 0.007;
      this.crest.add(limb(k, [[sx, -0.01, -i * 0.012], [sx, len * 0.55, -i * 0.012 - len * lean * 0.45], [sx * 1.4, len, -i * 0.012 - len * lean * 1.5]], [0.013, 0.017, 0.003], i % 2 ? GREY : GREY_D, { n: 5, seg: 5, l: [0.95, 1.2] }));
    }
    this.crest.position.set(0, 0.06, 0.02);
    this.head.add(this.crest);
    this.head.position.set(0, 0.15, 0.04);
    this.body.add(this.head);
    // zampette con le dita che stringono il trespolo
    for (const x of [-1, 1]) {
      this.body.add(limb(k, [[x * 0.032, -0.1, 0.005], [x * 0.032, -0.155, 0.01]], [0.02, 0.009], '#c8b4a8', { seg: 6 }));
      for (const t of [-0.5, 0.5]) this.body.add(limb(k, [[x * 0.032, -0.153, 0.01], [x * 0.032 + t * 0.022, -0.158, 0.036], [x * 0.032 + t * 0.026, -0.168, 0.046]], [0.009, 0.008, 0.004], '#c8b4a8', { seg: 5 }));
    }
    this.body.position.y = 0.16;
    this.root.add(this.body);
    // i pezzi fermi si fondono per parte: Pippo costa una dozzina di disegni invece di trenta
    const rig: Rig = { root: this.root, body: this.body, head: this.head, wings: [this.wingL, this.wingR], sway: [this.crest, this.tail], mats: k.mats, height: 0.5, hover: 0, kind: 'volante' };
    compactRig(rig, true);
    // grande abbastanza da riconoscerlo dall'alto, sopra i tavoli
    this.root.scale.setScalar(2.5);
    this.root.position.set(this.from.x, this.from.y, this.from.z);
  }

  /** Un trespolo di legno a T, appoggiato su un mobile: il posto preferito di Pippo. */
  static buildStand(x: number, y: number, z: number): THREE.Group {
    const k = new Kit();
    // piede tornito, asta, traversa di ramo vero con la corteccia, due ciotoline appese
    const body = group(
      k.loft([{ p: [0, 0, 0], w: 0.15, l: 0.7 }, { p: [0, 0.025, 0], w: 0.145 }, { p: [0, 0.045, 0], w: 0.07, l: 1.15 }, { p: [0, 0.08, 0], w: 0.032 }], '#5a3a20', undefined, { seg: 12, a: 0 }),
      k.loft([{ p: [0, 0.06, 0], w: 0.026 }, { p: [0, 0.2, 0], w: 0.022 }, { p: [0, 0.27, 0], w: 0.036, l: 1.15 }, { p: [0, 0.34, 0], w: 0.022 }, { p: [0, 0.55, 0], w: 0.024, l: 1.1 }], '#7a5030', undefined, { seg: 8 }),
      limb(k, [[-0.23, 0.545, 0.01], [-0.08, 0.555, 0], [0.09, 0.548, 0.005], [0.23, 0.558, -0.005]], [0.017, 0.022, 0.019, 0.015], '#8a6238', { n: 8, seg: 7, side: [0, 1, 0], l: [0.9, 1.1, 0.95, 1.1] }),
    );
    for (const s of [-1, 1]) body.add(k.loft([{ p: [s * 0.15, 0.4, 0], w: 0.034, l: 0.85 }, { p: [s * 0.15, 0.445, 0], w: 0.052 }], s > 0 ? '#e8dcb8' : '#7ab0d0', undefined, { seg: 9, b: -0.012 }), limb(k, [[s * 0.15, 0.44, 0.045], [s * 0.15, 0.54, 0]], [0.005, 0.005], '#8a8f9a', { seg: 4 }));
    const g = new THREE.Group();
    g.add(body);
    compactRig({ root: g, body, mats: k.mats, height: 0.6, hover: 0, kind: 'umano' });
    g.position.set(x, y, z);
    return g;
  }

  /** true una volta sola per ogni fischio: chi gioca lo trasforma in suono e note. */
  takeWhistle(): boolean {
    const w = this.whistled;
    this.whistled = false;
    return w;
  }

  get flying(): boolean {
    return this.fly > 0;
  }

  update(dt: number, t: number) {
    this.at += dt;
    this.whistleT = Math.max(0, this.whistleT - dt);
    const r = this.root;
    if (this.fly > 0) {
      // volo ad arco: decolla, sale sopra i tavoli e scende planando sul posto nuovo
      this.fly = Math.max(0, this.fly - dt);
      const k = 1 - this.fly / this.flyLen;
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const lift = Math.sin(k * Math.PI) * (0.9 + Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z) * 0.08);
      r.position.set(this.from.x + (this.to.x - this.from.x) * e, this.from.y + (this.to.y - this.from.y) * e + lift, this.from.z + (this.to.z - this.from.z) * e);
      const flap = Math.sin(t * 38);
      // ali spalancate che battono, più lente quando plana alla fine
      const amp = k > 0.8 ? 0.6 : 1.2;
      this.wingL.rotation.z = -0.4 - flap * amp;
      this.wingR.rotation.z = 0.4 + flap * amp;
      this.body.rotation.x = 0.7 - k * 0.5;
      this.crest.rotation.x = 0.5;
      this.tail.rotation.x = -2.0;
      r.rotation.y += (this.face - r.rotation.y) * Math.min(1, dt * 10);
      if (this.fly === 0) {
        this.from = this.to;
        this.wait = 7 + Math.random() * 12;
        this.at = 0;
        // atterrato: spesso un fischio di soddisfazione
        if (Math.random() < 0.5) this.whistle();
      }
      return;
    }
    // appollaiato: si dondola, gira la testa a scatti, si sistema le ali; ogni tanto fischietta
    this.wingL.rotation.z = -0.05 + Math.sin(t * 2) * 0.03;
    this.wingR.rotation.z = 0.05 - Math.sin(t * 2) * 0.03;
    this.body.rotation.x = Math.sin(t * 2.3) * 0.04 + (this.whistleT > 0 ? -0.12 : 0);
    this.tail.rotation.x = -2.4 + Math.sin(t * 1.7) * 0.05;
    const look = Math.floor(t * 0.9) % 4;
    const turn = [0, 0.7, -0.6, 0.2][look];
    this.head.rotation.y += (turn - this.head.rotation.y) * Math.min(1, dt * 14);
    // il ciuffo si alza quando fischia
    const crestUp = this.whistleT > 0 ? -0.5 : 0;
    this.crest.rotation.x += (crestUp - this.crest.rotation.x) * Math.min(1, dt * 8);
    this.head.position.y = 0.15 + (this.whistleT > 0 ? Math.abs(Math.sin(t * 16)) * 0.015 : 0);
    r.position.set(this.from.x, this.from.y, this.from.z);
    this.nextWhistle -= dt;
    if (this.nextWhistle <= 0) this.whistle();
    if (this.at > this.wait) this.takeOff();
  }

  private whistle() {
    this.whistled = true;
    this.whistleT = 1.4;
    this.nextWhistle = 9 + Math.random() * 14;
  }

  private takeOff() {
    const options = this.perches.filter((p) => p !== this.from);
    this.to = options[Math.floor(Math.random() * options.length)];
    const d = Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z);
    this.flyLen = this.fly = Math.max(0.9, d / 3.2);
    this.face = Math.atan2(this.to.x - this.from.x, this.to.z - this.from.z);
    // gira dalla parte più corta
    const cur = this.root.rotation.y;
    this.face = cur + Math.atan2(Math.sin(this.face - cur), Math.cos(this.face - cur));
    this.at = 0;
  }
}
