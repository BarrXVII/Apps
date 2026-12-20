// Pippo, la calopsite tutta grigia mascotte della locanda di Fabio e Antonella.
// Sta appollaiato sui mobili (mensola del camino, bancone, tavoli, paravento, il suo trespolo),
// ogni tanto vola ad arco da un posto all'altro sbattendo le ali e fischietta il suo motivetto.
import * as THREE from 'three';

const GREY = '#74747c';
const GREY_D = '#4c4c54';
const GREY_L = '#9c9ca4';

const mat = (color: string) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 });

function part(geo: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  return m;
}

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
  private tail: THREE.Mesh;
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
    // corpo a goccia, petto più chiaro, ali più scure sui fianchi, coda lunga e sottile
    const torso = part(new THREE.SphereGeometry(0.11, 8, 6), GREY);
    torso.scale.set(0.9, 1.15, 1);
    this.body.add(torso);
    const chest = part(new THREE.SphereGeometry(0.08, 7, 5), GREY_L, 0, -0.02, 0.05);
    chest.scale.set(0.9, 1.1, 0.7);
    this.body.add(chest);
    this.tail = part(new THREE.ConeGeometry(0.05, 0.42, 4), GREY_D, 0, -0.15, -0.15, -2.4, 0, 0);
    this.body.add(this.tail);
    for (const [w, side] of [[this.wingL, -1], [this.wingR, 1]] as const) {
      const wing = part(new THREE.BoxGeometry(0.03, 0.17, 0.2), GREY_D, side * 0.015, -0.06, -0.02);
      // la macchia bianca sull'ala, come tutte le calopsiti grigie
      const patch = part(new THREE.BoxGeometry(0.034, 0.05, 0.13), '#e6e6ea', side * 0.016, -0.02, 0.01);
      const tip = part(new THREE.BoxGeometry(0.025, 0.07, 0.14), '#4a4a52', side * 0.015, -0.13, -0.09);
      w.add(wing, patch, tip);
      w.position.set(side * 0.09, 0.06, 0);
      this.body.add(w);
    }
    // testa con il ciuffo alzato tipico delle calopsiti, becco chiaro, occhi neri lucidi, guance grigie
    this.head.add(part(new THREE.SphereGeometry(0.09, 8, 6), GREY_L));
    this.head.add(part(new THREE.ConeGeometry(0.025, 0.06, 4), '#d8d4cc', 0, -0.015, 0.075, Math.PI / 2, 0, 0));
    for (const x of [-1, 1]) {
      // occhi grandi e lucidi, con il riflesso
      this.head.add(part(new THREE.SphereGeometry(0.017, 6, 5), '#0a0a0c', x * 0.05, 0.014, 0.05));
      this.head.add(part(new THREE.BoxGeometry(0.007, 0.007, 0.004), '#ffffff', x * 0.053, 0.02, 0.066));
      // guance tonde, di un grigio più chiaro
      this.head.add(part(new THREE.SphereGeometry(0.026, 6, 5), '#b4b4ba', x * 0.05, -0.022, 0.03));
    }
    // ciuffo alto e ricurvo all'indietro: è la cosa che fa riconoscere subito una calopsite
    for (let i = 0; i < 6; i++) {
      const len = 0.16 + i * 0.025;
      const f = part(new THREE.ConeGeometry(0.024, len, 4), i % 2 ? GREY : GREY_D, (i % 2 ? 1 : -1) * 0.008, len / 2 - 0.01, -i * 0.014, -0.05 - i * 0.1, 0, 0);
      this.crest.add(f);
    }
    this.crest.position.set(0, 0.06, 0.02);
    this.head.add(this.crest);
    this.head.position.set(0, 0.15, 0.04);
    this.body.add(this.head);
    // zampette
    for (const x of [-1, 1]) this.body.add(part(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 3), '#b8a8a0', x * 0.03, -0.14, 0.01));
    this.body.position.y = 0.16;
    this.root.add(this.body);
    // grande abbastanza da riconoscerlo dall'alto, sopra i tavoli
    this.root.scale.setScalar(2.5);
    this.root.position.set(this.from.x, this.from.y, this.from.z);
  }

  /** Un trespolo di legno a T, appoggiato su un mobile: il posto preferito di Pippo. */
  static buildStand(x: number, y: number, z: number): THREE.Group {
    const g = new THREE.Group();
    const wood = mat('#6a4428');
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.55, 5), wood);
    pole.position.y = 0.275;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 5), wood);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.55;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 8), mat('#4a2e18'));
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.04, 8), mat('#d8c8a0'));
    bowl.position.set(0.14, 0.4, 0);
    g.add(pole, bar, foot, bowl);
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
