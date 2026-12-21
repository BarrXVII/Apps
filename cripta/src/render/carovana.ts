// La carovana in viaggio (game/caravan.ts): il carro col telone, le ruote grandi che girano, il bue
// che lo tira camminando e il mercante a cassetta con le redini. Low poly anni '90 come il resto.
// Un solo modello, costruito la prima volta e poi solo spostato: nessun materiale nuovo in gioco
// (warmObjects lo mette nel warmUp della vista).
import * as THREE from 'three';
import { Kit, at, compactRig, outline, type Rig } from './models';
import type { CarView } from '../game/caravan';

const WOOD = ['#8a5a32', '#6e4626', '#4e3018', '#a8744a'];
const CLOTH = ['#e8dcc0', '#d2c4a2', '#b8a882'];
const STRIPE = '#a83a2a';
const IRON = '#3c3e44';
const OX = ['#a8865e', '#8a6a46', '#e8dcc8', '#3a2a1e'];
const COAT = ['#3a6a4a', '#2c5238'];
const SKIN = '#d9a684';

export interface CaravanHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, color: THREE.Color, g: number): void;
  lowFx(): boolean;
}

interface Model {
  root: THREE.Group;
  cart: THREE.Group;
  wheels: THREE.Object3D[];
  legs: THREE.Object3D[];
  oxHead: THREE.Object3D;
  tail: THREE.Object3D;
  driver: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  lamp: THREE.Object3D;
  ring: THREE.Mesh;
  bar: THREE.Group;
  barFill: THREE.Mesh;
  mats: THREE.Material[];
}

const WHEEL_R = 0.44;

function build(): Model {
  const k = new Kit();
  const root = new THREE.Group();
  const cart = new THREE.Group();
  root.add(cart);
  // ── il carro: pianale di assi, sponde, stanghe verso il bue ──
  cart.add(at(k.box(1.16, 0.12, 1.7, WOOD[1]), 0, 0.62, -0.55));
  for (let i = 0; i < 5; i++) cart.add(at(k.box(1.2, 0.03, 0.3, WOOD[i % 2 ? 0 : 3]), 0, 0.695, -1.24 + i * 0.345));
  for (const x of [-1, 1]) {
    cart.add(at(k.box(0.07, 0.26, 1.72, WOOD[2]), x * 0.6, 0.8, -0.55));
    for (let i = 0; i < 4; i++) cart.add(at(k.box(0.09, 0.32, 0.07, WOOD[0]), x * 0.62, 0.8, -1.3 + i * 0.5));
    // le stanghe: due pali che vanno fino al giogo
    cart.add(at(k.box(0.06, 0.06, 1.4, WOOD[2]), x * 0.36, 0.62, 0.85, 0.1, 0, 0));
  }
  cart.add(at(k.box(1.2, 0.3, 0.07, WOOD[2]), 0, 0.8, -1.4));
  // il cassetta del mercante, davanti
  cart.add(at(k.box(0.9, 0.12, 0.34, WOOD[0]), 0, 0.92, 0.18));
  cart.add(at(k.box(0.9, 0.3, 0.06, WOOD[2]), 0, 0.82, 0.32));
  // ── il telone: archi di legno e tela a righe, aperto davanti e dietro ──
  const cover = new THREE.Group();
  const arcGeo = new THREE.CylinderGeometry(0.6, 0.6, 1.25, 7, 1, true, -Math.PI / 2, Math.PI);
  arcGeo.rotateX(Math.PI / 2);
  arcGeo.rotateZ(Math.PI / 2);
  const clothMat = new THREE.MeshStandardMaterial({ color: CLOTH[0], roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  clothMat.userData.baseEmissive = clothMat.emissive.clone();
  clothMat.userData.baseEI = 1;
  const cloth = new THREE.Mesh(arcGeo, clothMat);
  cloth.userData.contorno = true;
  cover.add(at(cloth, 0, 0.94, -0.7));
  // righe rosse sulla tela (fasce un filo più larghe del telone: niente facce sovrapposte)
  const bandMat = new THREE.MeshStandardMaterial({ color: STRIPE, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
  bandMat.userData.baseEmissive = bandMat.emissive.clone();
  bandMat.userData.baseEI = 1;
  for (const z of [-0.95, -0.45]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.615, 0.615, 0.14, 7, 1, true, -Math.PI / 2, Math.PI), bandMat);
    band.geometry.rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
    band.userData.contorno = true;
    cover.add(at(band, 0, 0.94, z));
  }
  // gli archi di legno ai due capi
  for (const z of [-1.33, -0.07]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 4, 8, Math.PI), k.mat(WOOD[2]));
    cover.add(at(rib, 0, 0.94, z));
  }
  cart.add(cover);
  // la merce che si vede dietro: un barile, sacchi e una cassa
  const barrel = k.cyl(0.17, 0.17, 0.34, WOOD[3], {}, 8);
  cart.add(at(barrel, -0.3, 0.88, -1.18, Math.PI / 2, 0, 0));
  cart.add(at(k.cyl(0.175, 0.175, 0.03, IRON, {}, 8), -0.3, 0.88, -1.08, Math.PI / 2, 0, 0));
  cart.add(at(k.cyl(0.175, 0.175, 0.03, IRON, {}, 8), -0.3, 0.88, -1.28, Math.PI / 2, 0, 0));
  const sack = k.sph(0.17, '#c8b48a', {}, 7);
  sack.scale.set(1, 0.8, 1.1);
  cart.add(at(sack, 0.25, 0.86, -1.12));
  cart.add(at(k.sph(0.05, '#8a6a3a', {}, 5), 0.25, 1.0, -1.12));
  cart.add(at(k.box(0.3, 0.26, 0.3, WOOD[0]), 0.22, 0.84, -0.6));
  cart.add(at(k.box(0.32, 0.03, 0.32, WOOD[2]), 0.22, 0.985, -0.6));
  // la lanterna appesa all'arco davanti
  const lamp = new THREE.Group();
  lamp.add(at(k.box(0.012, 0.16, 0.012, IRON), 0, -0.08, 0));
  lamp.add(at(k.box(0.12, 0.15, 0.12, IRON), 0, -0.22, 0));
  lamp.add(at(k.box(0.09, 0.11, 0.13, '#ffd27a', { emissive: '#ffb347', ei: 1.4 }), 0, -0.22, 0));
  cart.add(at(lamp, 0.45, 1.5, -0.07));
  // ── le ruote: cerchione, mozzo e raggi (ruotano attorno all'asse) ──
  const wheels: THREE.Object3D[] = [];
  for (const x of [-1, 1]) {
    const w = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R, 0.05, 4, 12), k.mat(WOOD[2]));
    rim.rotation.y = Math.PI / 2;
    w.add(rim);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R + 0.03, 0.022, 4, 12), k.mat(IRON, { rough: 0.5, metal: 0.4 }));
    tyre.rotation.y = Math.PI / 2;
    w.add(tyre);
    w.add(at(k.cyl(0.09, 0.09, 0.14, WOOD[0], {}, 8), 0, 0, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 6; i++) w.add(at(k.box(0.04, WHEEL_R * 2 - 0.06, 0.05, WOOD[3]), 0, 0, 0, (i / 6) * Math.PI, 0, 0));
    w.position.set(x * 0.7, WHEEL_R, -0.6);
    root.add(w);
    wheels.push(w);
  }
  cart.add(at(k.box(1.5, 0.07, 0.07, WOOD[2]), 0, WHEEL_R, -0.6));
  // ── il bue: corpo massiccio, gobba, testa bassa con le corna, giogo sul collo ──
  const ox = new THREE.Group();
  const body = k.sph(0.36, OX[0], {}, 9);
  body.scale.set(0.95, 0.9, 1.55);
  ox.add(at(body, 0, 0.78, 0));
  const belly = k.sph(0.3, OX[2], {}, 8);
  belly.scale.set(0.85, 0.6, 1.3);
  ox.add(at(belly, 0, 0.62, 0));
  const hump = k.sph(0.2, OX[1], {}, 7);
  hump.scale.set(1.2, 0.8, 1);
  ox.add(at(hump, 0, 1.02, 0.26));
  const oxHead = new THREE.Group();
  const skull = k.box(0.28, 0.28, 0.36, OX[0]);
  oxHead.add(at(skull, 0, 0, 0.1));
  oxHead.add(at(k.box(0.24, 0.18, 0.16, OX[2]), 0, -0.07, 0.3));
  for (const x of [-1, 1]) {
    oxHead.add(at(k.box(0.04, 0.04, 0.02, '#111111'), x * 0.07, -0.05, 0.385));
    oxHead.add(at(k.box(0.05, 0.05, 0.02, '#1a1410'), x * 0.11, 0.06, 0.25));
    oxHead.add(at(k.cone(0.045, 0.24, '#efe6cc', {}, 5), x * 0.2, 0.15, 0.04, 0, 0, -x * 1.1));
    oxHead.add(at(k.box(0.1, 0.05, 0.12, OX[1]), x * 0.18, 0.04, -0.02, 0, 0, -x * 0.4));
  }
  // il campanaccio
  oxHead.add(at(k.cyl(0.04, 0.06, 0.09, '#c9a227', { rough: 0.4, metal: 0.6 }, 6), 0, -0.24, 0.0));
  ox.add(at(oxHead, 0, 0.88, 0.62));
  // il giogo
  ox.add(at(k.box(0.78, 0.08, 0.1, WOOD[2]), 0, 1.04, 0.42));
  for (const x of [-1, 1]) ox.add(at(k.box(0.05, 0.3, 0.05, WOOD[2]), x * 0.22, 0.9, 0.42));
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-0.2, 0.36],
    [0.2, 0.36],
    [-0.2, -0.38],
    [0.2, -0.38],
  ]) {
    const leg = new THREE.Group();
    leg.add(at(k.box(0.13, 0.42, 0.14, OX[1]), 0, -0.21, 0));
    leg.add(at(k.box(0.14, 0.08, 0.15, OX[3]), 0, -0.44, 0.01));
    leg.position.set(x, 0.62, z);
    ox.add(leg);
    legs.push(leg);
  }
  const tail = new THREE.Group();
  tail.add(at(k.box(0.04, 0.4, 0.04, OX[1]), 0, -0.2, 0));
  tail.add(at(k.box(0.08, 0.12, 0.08, OX[3]), 0, -0.42, 0));
  ox.add(at(tail, 0, 0.92, -0.54, 0.25, 0, 0));
  ox.position.set(0, 0, 1.55);
  root.add(ox);
  // ── il mercante a cassetta: cappellaccio, barba, cappotto verde, redini in mano ──
  const driver = new THREE.Group();
  const coat = k.cyl(0.16, 0.22, 0.42, COAT[0], {}, 8);
  driver.add(at(coat, 0, 0.21, 0));
  driver.add(at(k.box(0.36, 0.06, 0.24, '#6a4a2a'), 0, 0.1, 0));
  const head = new THREE.Group();
  head.add(at(k.sph(0.13, SKIN, {}, 8), 0, 0, 0));
  const beard = k.sph(0.11, '#8a7a6a', {}, 7);
  beard.scale.set(1, 1.1, 0.7);
  head.add(at(beard, 0, -0.08, 0.06));
  head.add(at(k.box(0.03, 0.03, 0.02, '#1a1410'), -0.045, 0.02, 0.12));
  head.add(at(k.box(0.03, 0.03, 0.02, '#1a1410'), 0.045, 0.02, 0.12));
  head.add(at(k.box(0.04, 0.05, 0.05, SKIN), 0, -0.01, 0.13));
  head.add(at(k.cyl(0.26, 0.26, 0.03, '#5a3a22', {}, 10), 0, 0.09, 0));
  head.add(at(k.cyl(0.12, 0.14, 0.16, '#4a2e1a', {}, 8), 0, 0.17, 0));
  head.add(at(k.cyl(0.142, 0.142, 0.04, STRIPE, {}, 8), 0, 0.13, 0));
  driver.add(at(head, 0, 0.56, 0));
  const arm = (x: number) => {
    const a = new THREE.Group();
    a.add(at(k.box(0.09, 0.26, 0.09, COAT[1]), 0, -0.13, 0));
    a.add(at(k.sph(0.05, SKIN, {}, 5), 0, -0.27, 0));
    a.position.set(x * 0.2, 0.38, 0.02);
    a.rotation.x = -0.9;
    driver.add(a);
    return a;
  };
  const armL = arm(-1);
  const armR = arm(1);
  // le redini: dalle mani al giogo
  for (const x of [-1, 1]) {
    const rein = k.box(0.015, 0.015, 1.45, '#2a1a10');
    at(rein, x * 0.16, 0.3, 0.85, 0.2, 0, 0);
    driver.add(rein);
  }
  driver.position.set(0, 0.98, 0.12);
  cart.add(driver);
  // ── cerchio di pericolo sotto il carro (durante l'assalto) e la barra della robustezza ──
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 1.95, 24), new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.5, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.04, -0.3);
  ring.visible = false;
  root.add(ring);
  const bar = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.13), new THREE.MeshBasicMaterial({ color: '#1a1210', transparent: true, opacity: 0.85, depthWrite: false }));
  const fillGeo = new THREE.PlaneGeometry(1.2, 0.07);
  fillGeo.translate(0.6, 0, 0);
  const barFill = new THREE.Mesh(fillGeo, new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, depthWrite: false }));
  barFill.position.set(-0.6, 0, 0.001);
  bar.add(back, barFill);
  bar.position.set(0, 2.1, -0.4);
  bar.visible = false;
  root.add(bar);
  // ombra morbida sotto
  const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 10), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.scale.set(0.95, 1.9, 1);
  blob.position.set(0, 0.02, 0.2);
  root.add(blob);
  // i pezzi fermi di ogni parte si fondono (poche chiamate di disegno), poi il contorno nero
  const rig = { root, body: cart, kind: 'oggetto', height: 1.6, hover: 0, mats: k.mats } as unknown as Rig;
  outline(compactRig(rig));
  // niente ombre proiettate: la mappa d'ombra del mondo è ferma, un carro che si muove lascerebbe la scia
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  root.scale.setScalar(1.05);
  const mats: THREE.Material[] = [];
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (m) for (const x of Array.isArray(m) ? m : [m]) if (!mats.includes(x)) mats.push(x);
  });
  return { root, cart, wheels, legs, oxHead, tail, driver, armL, armR, lamp, ring, bar, barFill, mats };
}

/** Il carro della carovana nella scena: segue lo stato (di chi ospita o arrivato all'amico). */
export class CaravanView {
  private m: Model | null = null;
  private x = 0;
  private z = 0;
  private face = 0;
  private moved = 0;
  private speed = 0;
  private t = 0;
  private hpShown = 1;
  private hit = 0;
  private dust = new THREE.Color('#b8a27e');
  private chip = new THREE.Color('#8a5a32');
  private fresh = true;
  private qInv = new THREE.Quaternion();
  private barCols = [new THREE.Color('#ffb347'), new THREE.Color('#ff7a3a'), new THREE.Color('#ff3a3a')];

  constructor(
    private scene: THREE.Scene,
    private hooks: CaravanHooks,
  ) {}

  private model(): Model {
    if (!this.m) {
      this.m = build();
      this.m.root.visible = false;
      this.scene.add(this.m.root);
    }
    return this.m;
  }

  /** gli oggetti da compilare prima di giocare */
  warmObjects(): THREE.Object3D[] {
    const m = this.model();
    const c = m.root.clone();
    c.visible = true;
    c.traverse((o) => (o.visible = true));
    return [c];
  }

  clear() {
    if (this.m) this.m.root.visible = false;
    this.fresh = true;
  }

  frame(dt: number, car: CarView | null, camX: number, camZ: number, camQ: THREE.Quaternion) {
    if (!car || Math.abs(car.x - camX) > 46 || Math.abs(car.z - camZ) > 46) {
      if (this.m) this.m.root.visible = false;
      this.fresh = true;
      return;
    }
    const m = this.model();
    m.root.visible = true;
    this.t += dt;
    // si avvicina allo stato in modo morbido (per l'amico arriva 20 volte al secondo)
    if (this.fresh) {
      this.x = car.x;
      this.z = car.z;
      this.face = car.face;
      this.moved = car.moved;
      this.hpShown = car.hp;
      this.fresh = false;
    }
    const k = Math.min(1, dt * 8);
    const px = this.x;
    const pz = this.z;
    this.x += (car.x - this.x) * k;
    this.z += (car.z - this.z) * k;
    let df = car.face - this.face;
    df = Math.atan2(Math.sin(df), Math.cos(df));
    this.face += df * k;
    const step = Math.hypot(this.x - px, this.z - pz);
    this.moved += step;
    this.speed += (step / Math.max(dt, 1e-4) - this.speed) * Math.min(1, dt * 5);
    const walking = this.speed > 0.15;
    m.root.position.set(this.x, 0, this.z);
    m.root.rotation.y = this.face;
    // ruote: girano quanto la strada fatta
    for (const w of m.wheels) w.rotation.x = this.moved / WHEEL_R;
    // il bue cammina: zampe a coppie incrociate, testa che dondola, coda
    const cyc = this.moved * 3.4;
    const amp = walking ? 0.42 : 0;
    m.legs[0].rotation.x = Math.sin(cyc) * amp;
    m.legs[3].rotation.x = Math.sin(cyc) * amp;
    m.legs[1].rotation.x = -Math.sin(cyc) * amp;
    m.legs[2].rotation.x = -Math.sin(cyc) * amp;
    m.oxHead.rotation.x = 0.15 + (walking ? Math.sin(cyc * 2) * 0.06 : Math.sin(this.t * 0.8) * 0.08);
    m.oxHead.rotation.y = walking ? 0 : Math.sin(this.t * 0.37) * 0.25;
    m.tail.rotation.z = Math.sin(this.t * 2.3) * 0.35;
    // il carro sobbalza sulle pietre della strada, il mercante dondola e scuote le redini
    const bump = walking ? Math.abs(Math.sin(this.moved * 2.1)) * 0.03 : 0;
    m.cart.position.y = bump;
    m.cart.rotation.z = walking ? Math.sin(this.moved * 1.3) * 0.025 : 0;
    m.driver.rotation.z = walking ? Math.sin(this.moved * 1.3 + 0.6) * 0.05 : Math.sin(this.t * 0.6) * 0.03;
    const flick = walking ? Math.max(0, Math.sin(this.t * 1.7)) ** 8 * 0.5 : 0;
    m.armL.rotation.x = -0.9 - flick;
    m.armR.rotation.x = -0.9 - flick;
    m.lamp.rotation.z = Math.sin(this.t * 2.1) * 0.15 * (walking ? 1 : 0.3);
    // polvere dietro le ruote
    if (walking && !this.hooks.lowFx() && Math.random() < dt * 6) {
      const s = Math.random() < 0.5 ? -1 : 1;
      const cx = Math.cos(this.face);
      const sx = Math.sin(this.face);
      const wx = this.x + cx * s * 0.74 - sx * 0.7;
      const wz = this.z - sx * s * 0.74 - cx * 0.7;
      this.hooks.spark(wx, 0.08, wz, (Math.random() - 0.5) * 0.4 - sx * 0.3, 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.4 - cx * 0.3, 0.7, 0.1 + Math.random() * 0.06, this.dust, 0.2);
    }
    // l'assalto: cerchio rosso che pulsa, barra della robustezza, schegge quando il carro si rompe
    const attacked = car.st === 'assalto';
    m.ring.visible = attacked;
    if (attacked) {
      const p = 0.5 + Math.sin(this.t * 6) * 0.5;
      (m.ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + p * 0.35;
      m.ring.scale.setScalar(1 + p * 0.06);
    }
    if (car.hp < this.hpShown - 0.004) {
      this.hit = 0.25;
      for (let i = 0; i < (this.hooks.lowFx() ? 2 : 5); i++) {
        const a = Math.random() * Math.PI * 2;
        this.hooks.spark(this.x + Math.cos(a) * 0.6, 0.8, this.z + Math.sin(a) * 0.6, Math.cos(a) * 2, 1.5 + Math.random() * 1.5, Math.sin(a) * 2, 0.6, 0.08 + Math.random() * 0.05, this.chip, 7);
      }
    }
    this.hpShown += (car.hp - this.hpShown) * Math.min(1, dt * 6);
    this.hit = Math.max(0, this.hit - dt);
    m.cart.position.x = this.hit > 0 ? Math.sin(this.t * 70) * 0.03 : 0;
    m.bar.visible = attacked || car.hp < 0.999;
    if (m.bar.visible) {
      m.bar.quaternion.copy(camQ);
      // la barra segue la camera, ma il carro è girato: si toglie la rotazione del carro
      m.bar.quaternion.premultiply(this.qInv.copy(m.root.quaternion).invert());
      m.barFill.scale.x = Math.max(0.001, this.hpShown);
      (m.barFill.material as THREE.MeshBasicMaterial).color.copy(this.barCols[this.hpShown > 0.5 ? 0 : this.hpShown > 0.25 ? 1 : 2]);
    }
  }
}
