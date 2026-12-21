// Lo scavo del tesoro: la buca che si allarga, la terra che vola a ogni colpo di pala, il mucchio
// che cresce, poi lo scrigno che sale dalla buca tra scintille dorate e si spalanca.
// Tutto con poche mesh riusate (particelle istanziate), niente oggetti nuovi a ogni fotogramma.
import * as THREE from 'three';
import type { Rig } from './models';

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, ...extra });

const DIRT = 70;
const SPARK = 48;

interface P {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  s: number;
  rot: number;
}

/** La pala: manico di legno, impugnatura a T, lama di ferro con il bordo consumato. */
export function buildShovel(): THREE.Group {
  const g = new THREE.Group();
  const wood = std('#7a5030');
  const iron = std('#7c7f88', { metalness: 0.5, roughness: 0.45 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.95, 5), wood);
  handle.position.y = -0.3;
  g.add(handle);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.035), wood);
  grip.position.y = 0.17;
  g.add(grip);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.1, 5), iron);
  neck.position.y = -0.8;
  g.add(neck);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.025), iron);
  blade.position.y = -0.96;
  g.add(blade);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.09, 4), iron);
  tip.rotation.y = Math.PI / 4;
  tip.rotation.x = Math.PI;
  tip.scale.z = 0.18;
  tip.position.y = -1.13;
  g.add(tip);
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return g;
}

/** Lo scrigno sepolto: legno scuro, bande e serratura d'oro, coperchio a cerniera. */
function buildChest() {
  const g = new THREE.Group();
  const wood = std('#5a3418');
  const gold = std('#d8b04a', { metalness: 0.7, roughness: 0.35, emissive: '#4a3000', emissiveIntensity: 0.4 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.42), wood);
  body.position.y = 0.18;
  g.add(body);
  for (const x of [-0.22, 0.22]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.37, 0.44), gold);
    band.position.set(x, 0.18, 0);
    g.add(band);
  }
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.36, -0.21);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.62, 6, 1, false, 0, Math.PI), wood);
  lid.rotation.z = Math.PI / 2;
  lid.rotation.y = Math.PI / 2;
  lid.position.z = 0.21;
  hinge.add(lid);
  for (const x of [-0.22, 0.22]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.06, 6, 1, false, 0, Math.PI), gold);
    b.rotation.z = Math.PI / 2;
    b.rotation.y = Math.PI / 2;
    b.position.set(x, 0, 0.21);
    hinge.add(b);
  }
  g.add(hinge);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.04), gold);
  lock.position.set(0, 0.3, 0.22);
  g.add(lock);
  // l'oro dentro, visibile quando il coperchio si apre
  const coins = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.08, 7), new THREE.MeshBasicMaterial({ color: '#ffd84a', toneMapped: false }));
  coins.position.y = 0.33;
  coins.scale.z = 0.62;
  g.add(coins);
  g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  return { g, hinge, coins };
}

export class DigFx {
  private root = new THREE.Group();
  private hole: THREE.Mesh;
  private rim: THREE.Mesh;
  private mound: THREE.Mesh;
  private dirt: THREE.InstancedMesh;
  private sparks: THREE.InstancedMesh;
  private dirtP: P[] = [];
  private sparkP: P[] = [];
  private chest: ReturnType<typeof buildChest>;
  private light: THREE.PointLight;
  private dummy = new THREE.Object3D();
  private size = 0;
  private sizeTo = 0;
  /** tempo da quando lo scrigno ha cominciato a salire (-1 = non ancora) */
  private riseT = -1;
  private openT = -1;
  private fade = -1;
  active = false;

  constructor(private scene: THREE.Scene) {
    this.hole = new THREE.Mesh(new THREE.CircleGeometry(0.5, 9), new THREE.MeshBasicMaterial({ color: '#140c06' }));
    this.hole.rotation.x = -Math.PI / 2;
    this.hole.position.y = 0.02;
    this.rim = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 9), std('#5a3a1e'));
    this.rim.rotation.x = -Math.PI / 2;
    this.rim.position.y = 0.025;
    this.mound = new THREE.Mesh(new THREE.SphereGeometry(0.4, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), std('#6a4424'));
    this.dirt = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.05, 0), std('#6a4424'), DIRT);
    this.dirt.frustumCulled = false;
    this.sparks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshBasicMaterial({ color: '#ffe08a', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), SPARK);
    this.sparks.frustumCulled = false;
    this.chest = buildChest();
    this.light = new THREE.PointLight('#ffcf6a', 0, 6, 1.6);
    this.light.position.y = 0.8;
    this.root.add(this.hole, this.rim, this.mound, this.dirt, this.sparks, this.chest.g, this.light);
    for (let i = 0; i < DIRT; i++) this.dirtP.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 9, max: 0, s: 1, rot: 0 });
    for (let i = 0; i < SPARK; i++) this.sparkP.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, life: 9, max: 0, s: 1, rot: 0 });
  }

  /** Comincia a scavare in (x, z); `mx, mz` è dove va il mucchio di terra (di lato). */
  start(x: number, z: number, side: number) {
    this.root.position.set(x, 0, z);
    this.mound.position.set(Math.cos(side) * 0.75, 0, Math.sin(side) * 0.75);
    this.size = this.sizeTo = 0.05;
    this.riseT = this.openT = this.fade = -1;
    this.chest.g.visible = false;
    this.chest.hinge.rotation.x = 0;
    this.light.intensity = 0;
    for (const p of this.dirtP) p.life = p.max = 0;
    for (const p of this.sparkP) p.life = p.max = 0;
    this.active = true;
    if (!this.root.parent) this.scene.add(this.root);
    this.update(0);
  }

  /** Un colpo di pala: la terra vola verso il mucchio e la buca si allarga. */
  impact(k: number) {
    this.sizeTo = Math.min(1, 0.3 + k * 0.22);
    const side = Math.atan2(this.mound.position.z, this.mound.position.x);
    let n = 16;
    for (const p of this.dirtP) {
      if (p.life < p.max) continue;
      const a = side + (Math.random() - 0.5) * 1.6;
      const sp = 1.2 + Math.random() * 1.8;
      p.x = (Math.random() - 0.5) * 0.3;
      p.z = (Math.random() - 0.5) * 0.3;
      p.y = 0.05;
      p.vx = Math.cos(a) * sp;
      p.vz = Math.sin(a) * sp;
      p.vy = 2.2 + Math.random() * 2.2;
      p.life = 0;
      p.max = 0.7 + Math.random() * 0.5;
      p.s = 0.6 + Math.random() * 1.1;
      p.rot = Math.random() * 6;
      if (--n <= 0) break;
    }
  }

  /** Lo scrigno sale dalla buca. */
  rise() {
    this.riseT = 0;
    this.chest.g.visible = true;
  }

  /** Il coperchio si spalanca e l'oro brilla. */
  open() {
    this.openT = 0;
    for (let i = 0; i < 20; i++) this.spark(true);
  }

  /** Tutto sparisce piano (lo scrigno torna sotto terra, la buca si richiude). */
  end() {
    if (this.active && this.fade < 0) this.fade = 0;
  }

  private spark(burst = false) {
    const p = this.sparkP.find((q) => q.life >= q.max);
    if (!p) return;
    const a = Math.random() * Math.PI * 2;
    const r = burst ? 0.1 : 0.2 + Math.random() * 0.35;
    p.x = Math.cos(a) * r;
    p.z = Math.sin(a) * r;
    p.y = burst ? 0.5 : 0.1 + Math.random() * 0.3;
    const sp = burst ? 1.5 + Math.random() * 1.5 : 0.3;
    p.vx = Math.cos(a) * sp + (burst ? 0 : -Math.sin(a) * 0.6);
    p.vz = Math.sin(a) * sp + (burst ? 0 : Math.cos(a) * 0.6);
    p.vy = burst ? 2 + Math.random() * 2 : 0.8 + Math.random() * 1.2;
    p.life = 0;
    p.max = 0.8 + Math.random() * 0.8;
    p.s = 0.6 + Math.random() * 0.9;
    p.rot = 0;
  }

  update(dt: number) {
    if (!this.active) return;
    const d = this.dummy;
    this.size += (this.sizeTo - this.size) * Math.min(1, dt * 10);
    let fadeK = 1;
    if (this.fade >= 0) {
      this.fade += dt;
      fadeK = Math.max(0, 1 - this.fade / 1.2);
      if (fadeK <= 0) {
        this.active = false;
        this.root.removeFromParent();
        return;
      }
    }
    const s = this.size * fadeK;
    this.hole.scale.setScalar(Math.max(0.01, s));
    this.rim.scale.setScalar(Math.max(0.01, s));
    this.mound.scale.set(Math.max(0.01, s * 1.1), Math.max(0.01, s * 0.8), Math.max(0.01, s));
    // terra in volo: rimbalza una volta e si posa
    for (let i = 0; i < DIRT; i++) {
      const p = this.dirtP[i];
      if (p.life < p.max) {
        p.life += dt;
        p.vy -= 12 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rot += dt * 9;
        if (p.y < 0.03) {
          p.y = 0.03;
          p.vy = Math.abs(p.vy) * 0.25;
          p.vx *= 0.4;
          p.vz *= 0.4;
        }
        const k = 1 - Math.max(0, (p.life - p.max * 0.7) / (p.max * 0.3));
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(p.rot, p.rot * 0.7, 0);
        d.scale.setScalar(p.s * k);
      } else {
        d.position.set(0, -50, 0);
        d.scale.setScalar(0);
      }
      d.updateMatrix();
      this.dirt.setMatrixAt(i, d.matrix);
    }
    this.dirt.instanceMatrix.needsUpdate = true;
    // lo scrigno sale con un piccolo rimbalzo (easeOutBack) e un tremito, poi si posa
    const c = this.chest;
    if (this.riseT >= 0) {
      this.riseT += dt;
      const k = Math.min(1, this.riseT / 1.3);
      const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
      c.g.position.y = -0.55 + back * 0.6 - (1 - fadeK) * 0.6;
      c.g.rotation.z = k < 1 ? Math.sin(this.riseT * 40) * 0.04 * (1 - k) : 0;
      // si schiaccia quando arriva (squash) e torna
      const sq = k >= 1 ? 1 - Math.max(0, 0.12 - (this.riseT - 1.3) * 0.5) * Math.sin((this.riseT - 1.3) * 18) : 1;
      c.g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      this.light.intensity = (2.5 + Math.sin(this.riseT * 7) * 0.6) * fadeK;
      if (fadeK > 0.5 && Math.random() < dt * 30) this.spark();
    }
    if (this.openT >= 0) {
      this.openT += dt;
      // molla smorzata: va oltre e torna
      const want = -1.9;
      const v = (c.hinge.userData.v as number | undefined) ?? 0;
      const nv = (v + (want - c.hinge.rotation.x) * 80 * dt) * Math.max(0, 1 - 8 * dt);
      c.hinge.userData.v = nv;
      c.hinge.rotation.x += nv * dt;
      this.light.intensity = (4 + Math.sin(this.openT * 9) * 1) * fadeK;
    }
    for (let i = 0; i < SPARK; i++) {
      const p = this.sparkP[i];
      if (p.life < p.max) {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 1.2 * dt;
        const k = Math.sin((p.life / p.max) * Math.PI);
        d.position.set(p.x, p.y, p.z);
        d.rotation.set(0, p.life * 6, 0);
        d.scale.setScalar(p.s * k);
      } else {
        d.position.set(0, -50, 0);
        d.scale.setScalar(0);
      }
      d.updateMatrix();
      this.sparks.setMatrixAt(i, d.matrix);
    }
    this.sparks.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Posa dello scavo, sopra l'animazione normale. `ph` è la fase del colpo (0..1):
 * carica alzando la pala (anticipazione, si allunga), affonda di scatto (si schiaccia all'impatto),
 * poi fa leva e butta la terra di lato. `kneel` (0..1) inginocchia l'eroe davanti allo scrigno.
 */
export function digPose(rig: Rig, ph: number, digging: boolean, kneel: number, shovel: THREE.Object3D | null) {
  if (shovel) shovel.visible = digging;
  if (digging) {
    let arm: number;
    let lean: number;
    let sy: number;
    if (ph < 0.45) {
      const k = ph / 0.45;
      const e = k * k * (3 - 2 * k);
      arm = -0.9 - e * 1.2;
      lean = 0.2 - e * 0.35;
      sy = 1 + e * 0.07;
    } else if (ph < 0.6) {
      const k = (ph - 0.45) / 0.15;
      const e = k * k;
      arm = -2.1 + e * 1.75;
      lean = -0.15 + e * 0.75;
      sy = 1.07 - e * 0.17;
    } else {
      const k = (ph - 0.6) / 0.4;
      const e = 1 - (1 - k) * (1 - k);
      arm = -0.35 - e * 0.55;
      lean = 0.6 - e * 0.4;
      sy = 0.9 + e * 0.1;
    }
    if (rig.armR) rig.armR.rotation.x = arm;
    if (rig.armL) rig.armL.rotation.x = arm + 0.25;
    if (rig.armR) rig.armR.rotation.z = 0.25;
    if (rig.armL) rig.armL.rotation.z = -0.35;
    rig.body.rotation.x = lean;
    const side = 1 / Math.sqrt(sy);
    rig.body.scale.set(rig.body.scale.x * side, rig.body.scale.y * sy, rig.body.scale.z * side);
    // gambe larghe e ginocchia un po' piegate
    if (rig.legL) rig.legL.rotation.x = -0.25;
    if (rig.legR) rig.legR.rotation.x = 0.2;
  }
  if (kneel > 0) {
    const e = kneel * kneel * (3 - 2 * kneel);
    if (rig.legL) rig.legL.rotation.x = -1.35 * e;
    if (rig.legR) rig.legR.rotation.x = 0.9 * e;
    rig.body.position.y -= 0.22 * e;
    rig.body.rotation.x = 0.25 * e;
    if (rig.armR) rig.armR.rotation.x = -0.8 * e;
    if (rig.armL) rig.armL.rotation.x = -0.6 * e;
  }
}
