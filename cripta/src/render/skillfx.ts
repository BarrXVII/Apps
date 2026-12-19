/**
 * Effetti delle abilità: la carica (luce che si raccoglie, cerchio che si stringe,
 * l'incudine che compare e sale sopra la testa) e il rilascio (esplosioni, crepe,
 * schegge di roccia, onde d'urto). Skill usate: natural-motion e game-feel.
 */
import * as THREE from 'three';
import type { Rig } from './models';
import type { CastPose } from '../game/castfx';
import { backOut, easeInOutSine, easeOutCubic, easeOutQuad, clamp01 } from './motion';

export interface FxParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size: number;
  color: THREE.Color;
  g?: number;
}

export interface FxHost {
  scene: THREE.Scene;
  emit(p: FxParticle): void;
  ring(x: number, z: number, r: number, color: string): void;
  magicCircle(x: number, z: number, r: number, color: string, max?: number): void;
  column(x: number, z: number, color: string): void;
  /** trauma della camera e piccolo zoom in avanti */
  shake(trauma: number, punch?: number): void;
}

interface Charging {
  id: number;
  skill: string;
  pose: CastPose;
  color: THREE.Color;
  /** anello a terra che si stringe verso l'eroe */
  ring: THREE.Mesh;
  /** cerchio runico che cresce sotto gli incantesimi */
  rune: THREE.Group | null;
  anvil: THREE.Group | null;
  spawnT: number;
}

interface Chunk {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  sx: number;
  sz: number;
  t: number;
  max: number;
  bounced: boolean;
}

interface Fade {
  obj: THREE.Object3D;
  t: number;
  max: number;
  /** come cambia nel tempo: k va da 0 a 1 */
  fn: (obj: THREE.Object3D, k: number, dt: number) => void;
}

const col = (c: string) => new THREE.Color(c);
const add = (color: THREE.ColorRepresentation, opacity = 1) => {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  // gli effetti a terra non devono tremare con l'aggancio dei vertici anni '90
  m.userData.steady = true;
  return m;
};
const setOp = (o: THREE.Object3D, op: number) =>
  o.traverse((m) => {
    const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (mat && 'opacity' in mat) mat.opacity = op * ((mat.userData.base as number | undefined) ?? 1);
  });
const dispose = (o: THREE.Object3D) =>
  o.traverse((m) => {
    const mesh = m as THREE.Mesh;
    if (mesh.isMesh) {
      const mat = mesh.material as THREE.Material;
      if (!mat.userData.shared) mat.dispose();
      if (!mesh.geometry.userData.shared) mesh.geometry.dispose();
    }
  });

/** L'incudine: base larga, collo stretto, piano con il corno, rune che si scaldano. */
export function buildAnvil(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#4a4f5a', roughness: 0.45, metalness: 0.7, emissive: '#ff5a00', emissiveIntensity: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2e35', roughness: 0.6, metalness: 0.6, emissive: '#ff5a00', emissiveIntensity: 0 });
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.34), dark);
  foot.position.y = 0.05;
  const waist = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.2), iron);
  waist.position.y = 0.18;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.13, 0.28), iron);
  top.position.set(0.04, 0.32, 0);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 6), iron);
  horn.rotation.z = Math.PI / 2;
  horn.position.set(-0.38, 0.33, 0);
  // rune incise sui fianchi: si accendono durante la carica
  const runeMat = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0, toneMapped: false });
  for (const s of [-1, 1]) {
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.05), runeMat);
    rune.position.set(0.04, 0.32, s * 0.142);
    if (s < 0) rune.rotation.y = Math.PI;
    g.add(rune);
  }
  for (const m of [foot, waist, top, horn]) {
    m.castShadow = true;
    g.add(m);
  }
  g.userData = { mats: [iron, dark], rune: runeMat };
  return g;
}

function heatAnvil(a: THREE.Group, k: number) {
  const ud = a.userData as { mats: THREE.MeshStandardMaterial[]; rune: THREE.MeshBasicMaterial };
  for (const m of ud.mats) m.emissiveIntensity = k * 0.32;
  ud.rune.opacity = Math.min(1, k * 1.4);
}

export class SkillFx {
  private charging = new Map<number, Charging>();
  private chunks: Chunk[] = [];
  private fades: Fade[] = [];
  private chunkGeo = new THREE.DodecahedronGeometry(0.1, 0);
  private chunkMats = ['#6f655a', '#8a7d6c', '#4d463f', '#a08c74'].map((c) => {
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true });
    m.userData.shared = true;
    return m;
  });
  /** una sola luce per le esplosioni, sempre in scena: aggiungerne di nuove ricompila gli shader */
  private light = new THREE.PointLight('#ff8a1f', 0, 12, 2);
  private lightT = 1;
  private lightPeak = 0;

  constructor(private host: FxHost) {
    this.chunkGeo.userData.shared = true;
    host.scene.add(this.light);
  }

  // ───────────────────────── carica ─────────────────────────

  startCharge(id: number, skill: string, pose: CastPose, color: string, ult: boolean) {
    this.endCharge(id, false);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), add(color, 0.8));
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 2;
    this.host.scene.add(ring);
    let rune: THREE.Group | null = null;
    if (pose === 'invoca' || ult) {
      rune = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), add(color, 0.8));
      const inner = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.65, 6), add(color, 0.8));
      const tri1 = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.72, 3), add(color, 0.8));
      const tri2 = new THREE.Mesh(new THREE.RingGeometry(0.66, 0.72, 3), add(color, 0.8));
      tri2.rotation.z = Math.PI;
      for (const m of [outer, inner, tri1, tri2]) rune.add(m);
      rune.rotation.x = -Math.PI / 2;
      rune.scale.setScalar(0.01);
      this.host.scene.add(rune);
    }
    let anvil: THREE.Group | null = null;
    if (skill === 'incudine') {
      anvil = buildAnvil();
      anvil.scale.setScalar(0.01);
      this.host.scene.add(anvil);
    }
    this.charging.set(id, { id, skill, pose, color: col(color), ring, rune, anvil, spawnT: 0 });
  }

  /** Ogni fotogramma mentre l'eroe carica: k va da 0 a 1. */
  updateCharge(id: number, rig: Rig, x: number, z: number, face: number, k: number, dt: number, time: number) {
    const c = this.charging.get(id);
    if (!c) return;
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    // l'anello parte largo e si chiude sull'eroe: quando tocca i piedi, parte il colpo
    const rr = 2.2 - easeInOutSine(k) * 1.6;
    c.ring.position.set(x, 0.07, z);
    c.ring.scale.setScalar(rr);
    (c.ring.material as THREE.MeshBasicMaterial).opacity = 0.25 + k * 0.7;
    if (c.rune) {
      c.rune.position.set(x, 0.06, z);
      c.rune.scale.setScalar(backOut(clamp01(k * 1.6), 1.4) * (c.pose === 'invoca' ? 1.7 : 1.4));
      c.rune.rotation.z = time * (1.5 + k * 4);
      setOp(c.rune, 0.85);
    }
    // luci che arrivano da fuori e si raccolgono sull'eroe, sempre più fitte
    c.spawnT += dt * (18 + k * 50);
    while (c.spawnT > 1) {
      c.spawnT -= 1;
      const a = Math.random() * Math.PI * 2;
      const r = 1.3 + Math.random() * 1.2;
      const life = 0.32 + Math.random() * 0.12;
      const ty = 0.7 + (c.pose === 'invoca' ? 0.6 : 0);
      const sy = 0.1 + Math.random() * 1.4;
      this.host.emit({ x: x + Math.cos(a) * r, y: sy, z: z + Math.sin(a) * r, vx: (-Math.cos(a) * r) / life, vy: (ty - sy) / life, vz: (-Math.sin(a) * r) / life, life: 0, max: life, size: 0.05 + Math.random() * 0.04 + k * 0.03, color: Math.random() < 0.25 ? col('#ffffff') : c.color, g: 0 });
    }
    // polvere che si solleva dai piedi verso la fine della carica
    if (k > 0.5 && Math.random() < k * 0.6) {
      const a = Math.random() * Math.PI * 2;
      this.host.emit({ x: x + Math.cos(a) * 0.4, y: 0.05, z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * 1.5, vy: 0.3 + Math.random() * 0.5, vz: Math.sin(a) * 1.5, life: 0, max: 0.4, size: 0.08, color: col('#a89880'), g: 0.5 });
    }
    // bagliore sul corpo dell'eroe, che pulsa sempre più veloce
    const pulse = 0.5 + 0.5 * Math.sin(time * (8 + k * 22));
    for (const m of rig.mats) {
      m.emissive.copy(c.color);
      m.emissiveIntensity = k * k * (0.08 + pulse * 0.18);
    }
    if (c.anvil) this.placeAnvil(c.anvil, rig, x, z, fx, fz, face, k, dt);
  }

  /**
   * L'incudine: esce dal suolo davanti all'eroe tra le scintille, poi lui la afferra
   * e la porta sopra la testa mentre salta. Si scalda sempre di più.
   */
  private placeAnvil(a: THREE.Group, rig: Rig, x: number, z: number, fx: number, fz: number, face: number, k: number, dt: number) {
    const grab = clamp01(k / 0.22);
    const lift = backOut(clamp01((k - 0.22) / 0.33), 1.2);
    const s = rig.root.scale.x;
    if (k < 0.22) {
      // emerge dalla terra, con un rimbalzo
      const e = backOut(grab, 1.8);
      a.scale.setScalar(Math.max(0.01, e * 1.15 * s));
      a.position.set(x + fx * 0.6 * s, -0.35 * (1 - e), z + fz * 0.6 * s);
      a.rotation.set(0, face + Math.PI / 2, 0);
      if (Math.random() < 0.8) {
        const ang = Math.random() * Math.PI * 2;
        this.host.emit({ x: a.position.x + Math.cos(ang) * 0.3, y: 0.1, z: a.position.z + Math.sin(ang) * 0.3, vx: Math.cos(ang) * 2, vy: 2 + Math.random() * 2, vz: Math.sin(ang) * 2, life: 0, max: 0.35, size: 0.04, color: col('#ffb347'), g: 9 });
      }
    } else {
      // dalle mani davanti in basso fino sopra la testa (segue il salto del corpo)
      const fwd = (0.6 - lift * 0.55) * s;
      const y = (0.35 + lift * (rig.height + 0.15)) * s + rig.body.position.y * s;
      a.scale.setScalar(1.15 * s);
      a.position.set(x + fx * fwd, y, z + fz * fwd);
      // si inclina all'indietro sopra la testa, pronta a cadere
      a.rotation.set(0, face + Math.PI / 2, -0.35 * lift + (k > 0.85 ? (k - 0.85) * 3 : 0));
    }
    heatAnvil(a, easeOutQuad(clamp01((k - 0.25) / 0.75)));
    // scintille che cadono dall'incudine rovente
    if (k > 0.3 && Math.random() < 0.5 + k * 0.5) {
      this.host.emit({ x: a.position.x + (Math.random() - 0.5) * 0.5, y: a.position.y + 0.2, z: a.position.z + (Math.random() - 0.5) * 0.5, vx: (Math.random() - 0.5) * 1.5, vy: Math.random() * 1.5, vz: (Math.random() - 0.5) * 1.5, life: 0, max: 0.4, size: 0.035, color: col(Math.random() < 0.5 ? '#ffd27a' : '#ff7b1f'), g: 9 });
    }
    void dt;
  }

  /** Fine della carica: toglie anello e cerchio; l'incudine resta per lo schianto. */
  endCharge(id: number, keepAnvil = true): THREE.Group | null {
    const c = this.charging.get(id);
    if (!c) return null;
    this.charging.delete(id);
    this.host.scene.remove(c.ring);
    dispose(c.ring);
    if (c.rune) {
      // il cerchio runico si allarga e svanisce
      this.fades.push({ obj: c.rune, t: 0, max: 0.35, fn: (o, k) => {
        o.scale.multiplyScalar(1 + 0.06);
        setOp(o, 0.85 * (1 - k));
      } });
    }
    if (c.anvil && !keepAnvil) {
      this.host.scene.remove(c.anvil);
      dispose(c.anvil);
      return null;
    }
    return c.anvil;
  }

  isCharging(id: number) {
    return this.charging.has(id);
  }

  // ───────────────────────── rilascio ─────────────────────────

  release(id: number, pose: CastPose, _skill: string, x: number, z: number, face: number, color: string, ult: boolean, hand: THREE.Vector3) {
    const anvil = this.endCharge(id);
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    const big = ult ? 1.6 : 1;
    const c = col(color);
    const h = this.host;
    switch (pose) {
      case 'schianto':
        if (anvil) this.dropAnvil(anvil, x + fx * 0.9, z + fz * 0.9, face);
        else this.groundBlast(x + fx * 0.5, z + fz * 0.5, 2.6 * big, color, ult);
        break;
      case 'invoca':
        h.magicCircle(x, z, 2 * big, color, 0.8);
        h.column(x, z, color);
        this.sphereFlash(hand.x, Math.max(1, hand.y), hand.z, 0.7 * big, color, 0.3);
        this.spray(hand.x, Math.max(1, hand.y), hand.z, c, 22 * big, 5, 0);
        h.shake(0.18 * big, 0.03 * big);
        break;
      case 'tiro':
        this.sphereFlash(hand.x + fx * 0.4, Math.max(0.8, hand.y), hand.z + fz * 0.4, 0.45 * big, color, 0.18);
        this.cone(hand.x, Math.max(0.8, hand.y), hand.z, fx, fz, c, 18 * big, 9);
        this.dust(x - fx * 0.3, z - fz * 0.3, -fx, -fz, 8, 2);
        h.ring(x, z, 1.4 * big, color);
        h.shake(0.15 * big, 0.02);
        break;
      case 'lancio':
        this.sphereFlash(hand.x + fx * 0.3, Math.max(0.9, hand.y), hand.z + fz * 0.3, 0.5 * big, color, 0.2);
        this.cone(x + fx * 0.6, 1, z + fz * 0.6, fx, fz, c, 20 * big, 8);
        this.dust(x - fx * 0.2, z - fz * 0.2, -fx, -fz, 6, 1.5);
        h.shake(0.14 * big, 0.02);
        break;
      case 'scatto':
        this.dust(x, z, -fx, -fz, 16, 3.5);
        h.ring(x, z, 1.5 * big, color);
        this.spray(x, 0.5, z, c, 12, 3, 4);
        h.shake(0.15, 0.02);
        break;
      case 'soffio':
        this.sphereFlash(x + fx * 0.5, 0.9, z + fz * 0.5, 0.6, color, 0.2);
        this.cone(x + fx * 0.5, 0.9, z + fz * 0.5, fx, fz, c, 24, 7);
        h.shake(0.12, 0.02);
        break;
      case 'ruggito':
        // onda d'urto del grido: due anelli e un muro di polvere
        h.ring(x, z, 2.6 * big, '#ffffff');
        h.ring(x, z, 3.6 * big, color);
        this.shockWall(x, z, 3.2 * big, '#cbb898', 0.5);
        this.spray(x, 1.2, z, c, 24 * big, 4, 2);
        h.shake(0.35 * big, 0.05);
        break;
      case 'guardia':
        h.ring(x, z, 1.8 * big, color);
        this.dome(x, z, 1.1 * big, color);
        this.spray(x, 0.8, z, c, 16, 3, 2);
        h.shake(0.2 * big, 0.03);
        break;
      case 'turbine':
        h.ring(x, z, 2 * big, color);
        h.ring(x, z, 1.2 * big, '#ffffff');
        this.dust(x, z, 0, 0, 18, 3.5);
        h.shake(0.18 * big, 0.03);
        break;
    }
    if (ult) {
      // le supreme hanno sempre una colonna di luce e un lampo in più
      h.column(x, z, color);
      this.sphereFlash(x, 1, z, 1.6, color, 0.35);
    }
  }

  /** L'incudine cade a terra davanti all'eroe e ci resta piantata, rovente, poi sprofonda. */
  private dropAnvil(a: THREE.Group, x: number, z: number, face: number) {
    a.position.set(x, -0.08, z);
    a.rotation.set(0.12, face + Math.PI / 2, 0.08);
    heatAnvil(a, 1.4);
    const s0 = a.scale.x;
    this.fades.push({ obj: a, t: 0, max: 1.5, fn: (o, k) => {
      const g = o as THREE.Group;
      // schiacciata dall'urto, torna di forma con un rimbalzo
      const sq = k < 0.12 ? 1 - 0.25 * Math.sin((k / 0.12) * Math.PI) : 1;
      g.scale.set(s0 / Math.sqrt(sq), s0 * sq, s0 / Math.sqrt(sq));
      heatAnvil(g, 1.4 * (1 - easeOutQuad(clamp01(k / 0.8))));
      // poi sprofonda nella terra
      g.position.y = -0.08 - (k > 0.7 ? easeInOutSine((k - 0.7) / 0.3) * 0.7 : 0);
      if (k < 0.6 && Math.random() < 0.3) this.host.emit({ x: g.position.x + (Math.random() - 0.5) * 0.5, y: 0.5, z: g.position.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 0.8, vz: 0, life: 0, max: 0.8, size: 0.1, color: col('#6b6259'), g: -0.4 });
    } });
  }

  /** L'esplosione del Colpo d'incudine. */
  anvilImpact(x: number, z: number, r: number) {
    this.groundBlast(x, z, r, '#ff8a1f', true);
    // anello di fuoco che corre sul terreno
    const fire = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 48), add('#ff6a00', 0.9));
    fire.rotation.x = -Math.PI / 2;
    fire.position.set(x, 0.09, z);
    this.host.scene.add(fire);
    this.fades.push({ obj: fire, t: 0, max: 0.55, fn: (o, k) => {
      o.scale.setScalar(0.3 + easeOutCubic(k) * r * 1.15);
      setOp(o, 0.9 * (1 - k));
    } });
  }

  /**
   * Schianto a terra generico: lampo, palla di fuoco, onde d'urto, muro di polvere,
   * crepe incandescenti, sassi che volano e ricadono, scintille e braci.
   */
  groundBlast(x: number, z: number, r: number, color: string, heavy: boolean) {
    const h = this.host;
    const c = col(color);
    // lampo bianco e palla di fuoco
    this.sphereFlash(x, 0.4, z, r * 0.3, '#ffffff', 0.1);
    this.sphereFlash(x, 0.3, z, r * 0.55, color, 0.38);
    // onde d'urto
    h.ring(x, z, r, '#ffffff');
    h.ring(x, z, r * 1.25, color);
    this.shockWall(x, z, r * 1.1, '#bfae92', 0.55);
    // bruciatura e crepe
    this.scorch(x, z, r * 0.8);
    this.cracks(x, z, r * 0.95, color);
    // sassi e zolle che saltano via
    const n = heavy ? 18 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.35;
      const sp = 2.5 + Math.random() * 3.5;
      const m = new THREE.Mesh(this.chunkGeo, this.chunkMats[i % this.chunkMats.length]);
      m.castShadow = true;
      m.position.set(x + Math.cos(a) * 0.3, 0.15, z + Math.sin(a) * 0.3);
      m.scale.setScalar(0.6 + Math.random() * 1.4);
      h.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 4 + Math.random() * 4.5, vz: Math.sin(a) * sp, sx: (Math.random() - 0.5) * 14, sz: (Math.random() - 0.5) * 14, t: 0, max: 1.4 + Math.random() * 0.4, bounced: false });
    }
    // scintille veloci, braci che salgono lente, polvere bassa
    this.spray(x, 0.4, z, c, heavy ? 60 : 34, 7, 9);
    this.spray(x, 0.4, z, col('#ffe9a8'), heavy ? 22 : 12, 9, 9);
    for (let i = 0; i < (heavy ? 22 : 12); i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * r * 0.7;
      h.emit({ x: x + Math.cos(a) * d, y: 0.2, z: z + Math.sin(a) * d, vx: (Math.random() - 0.5) * 0.6, vy: 0.8 + Math.random() * 1.4, vz: (Math.random() - 0.5) * 0.6, life: 0, max: 1 + Math.random() * 0.8, size: 0.04 + Math.random() * 0.03, color: col(Math.random() < 0.5 ? '#ff9a3c' : '#ffd166'), g: -0.3 });
    }
    this.dust(x, z, 0, 0, heavy ? 30 : 18, 4.5);
    h.shake(heavy ? 0.75 : 0.45, heavy ? 0.12 : 0.06);
    // luce dell'esplosione sul terreno e sui personaggi vicini
    this.light.color.set(color);
    this.light.position.set(x, 1.2, z);
    this.light.distance = r * 4;
    this.lightPeak = heavy ? 60 : 35;
    this.lightT = 0;
  }

  // ───────────────────────── pezzi ─────────────────────────

  private sphereFlash(x: number, y: number, z: number, r: number, color: string, max: number) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), add(color, 0.9));
    m.position.set(x, y, z);
    m.scale.setScalar(0.01);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max, fn: (o, k) => {
      o.scale.setScalar(Math.max(0.01, r * easeOutCubic(Math.min(1, k * 1.6))));
      setOp(o, 0.9 * (1 - k) ** 1.5);
    } });
  }

  /** muro di polvere che si allarga dal centro (cilindro aperto) */
  private shockWall(x: number, z: number, r: number, color: string, max: number) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.6, 32, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(x, 0.3, z);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max, fn: (o, k) => {
      const e = easeOutCubic(k);
      o.scale.set(0.3 + e * r, 1 - k * 0.6, 0.3 + e * r);
      o.position.y = 0.3 * (1 - k * 0.6);
      setOp(o, 0.5 * (1 - k));
    } });
  }

  private dome(x: number, z: number, r: number, color: string) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), add(color, 0.45));
    m.position.set(x, 0, z);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max: 0.5, fn: (o, k) => {
      o.scale.setScalar(r * backOut(Math.min(1, k * 2.5), 1.6));
      setOp(o, 0.45 * (1 - k));
    } });
  }

  /** macchia bruciata a terra che sbiadisce piano */
  private scorch(x: number, z: number, r: number) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: '#1c1612', transparent: true, opacity: 0.55, depthWrite: false }));
    m.material.userData.base = 0.55;
    m.material.userData.steady = true;
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    m.scale.setScalar(r);
    m.renderOrder = 1;
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max: 2.6, fn: (o, k) => setOp(o, k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4) });
  }

  /** crepe che partono dal centro: linee spezzate incandescenti che si raffreddano */
  private cracks(x: number, z: number, r: number, color: string) {
    const g = new THREE.Group();
    const hot = add('#ffd27a', 1);
    const warm = add(color, 1);
    const n = 9;
    for (let i = 0; i < n; i++) {
      let a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      let px = 0;
      let pz = 0;
      const len = r * (0.6 + Math.random() * 0.5);
      const segs = 4;
      for (let s = 0; s < segs; s++) {
        a += (Math.random() - 0.5) * 0.7;
        const l = len / segs;
        const nx = px + Math.cos(a) * l;
        const nz = pz + Math.sin(a) * l;
        const w = 0.09 * (1 - s / segs) + 0.025;
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(l, w), s < 2 ? hot : warm);
        seg.rotation.set(-Math.PI / 2, 0, -a);
        seg.position.set((px + nx) / 2, 0, (pz + nz) / 2);
        g.add(seg);
        px = nx;
        pz = nz;
      }
    }
    g.position.set(x, 0.055, z);
    g.scale.setScalar(0.01);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 1.6, fn: (o, k) => {
      // si aprono di scatto, restano accese, poi si spengono
      o.scale.setScalar(Math.max(0.01, easeOutCubic(Math.min(1, k * 7))));
      setOp(o, k < 0.35 ? 1 : 1 - easeInOutSine((k - 0.35) / 0.65));
    } });
  }

  /** scintille in tutte le direzioni */
  private spray(x: number, y: number, z: number, c: THREE.Color, n: number, sp: number, g: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = sp * (0.35 + Math.random() * 0.65);
      this.host.emit({ x, y, z, vx: Math.cos(a) * s, vy: 1 + Math.random() * sp * 0.8, vz: Math.sin(a) * s, life: 0, max: 0.3 + Math.random() * 0.35, size: 0.04 + Math.random() * 0.05, color: c, g });
    }
  }

  /** getto a cono in avanti */
  private cone(x: number, y: number, z: number, fx: number, fz: number, c: THREE.Color, n: number, sp: number) {
    const a0 = Math.atan2(fz, fx);
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - 0.5) * 0.9;
      const s = sp * (0.5 + Math.random() * 0.5);
      this.host.emit({ x, y, z, vx: Math.cos(a) * s, vy: (Math.random() - 0.3) * 2, vz: Math.sin(a) * s, life: 0, max: 0.22 + Math.random() * 0.2, size: 0.05 + Math.random() * 0.04, color: Math.random() < 0.3 ? col('#ffffff') : c, g: 2 });
    }
  }

  /** nuvola di polvere bassa che si allarga (o va in una direzione) */
  private dust(x: number, z: number, dx: number, dz: number, n: number, sp: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = sp * (0.4 + Math.random() * 0.6);
      this.host.emit({ x: x + Math.cos(a) * 0.2, y: 0.08 + Math.random() * 0.1, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * s + dx * sp, vy: 0.2 + Math.random() * 0.7, vz: Math.sin(a) * s + dz * sp, life: 0, max: 0.6 + Math.random() * 0.4, size: 0.1 + Math.random() * 0.1, color: col(Math.random() < 0.5 ? '#a89880' : '#8c7e6a'), g: 0.3 });
    }
  }

  // ───────────────────────── fotogramma ─────────────────────────

  update(dt: number) {
    for (const c of this.chunks) {
      c.t += dt;
      c.vy -= 16 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.sx * dt;
      c.mesh.rotation.z += c.sz * dt;
      if (c.mesh.position.y < 0.06) {
        c.mesh.position.y = 0.06;
        if (!c.bounced && c.vy < -2) {
          // un rimbalzo basso, poi si fermano rotolando
          c.vy = -c.vy * 0.35;
          c.vx *= 0.5;
          c.vz *= 0.5;
          c.sx *= 0.5;
          c.sz *= 0.5;
          c.bounced = true;
          this.host.emit({ x: c.mesh.position.x, y: 0.08, z: c.mesh.position.z, vx: 0, vy: 0.5, vz: 0, life: 0, max: 0.35, size: 0.07, color: col('#9a8c78'), g: 0.5 });
        } else {
          c.vy = 0;
          c.vx *= 0.85;
          c.vz *= 0.85;
          c.sx *= 0.85;
          c.sz *= 0.85;
        }
      }
      // alla fine si rimpiccioliscono e spariscono
      const k = c.t / c.max;
      if (k > 0.75) c.mesh.scale.multiplyScalar(1 - dt * 5);
    }
    this.chunks = this.chunks.filter((c) => {
      if (c.t < c.max) return true;
      this.host.scene.remove(c.mesh);
      return false;
    });
    for (const f of this.fades) {
      f.t += dt;
      f.fn(f.obj, Math.min(1, f.t / f.max), dt);
    }
    this.fades = this.fades.filter((f) => {
      if (f.t < f.max) return true;
      this.host.scene.remove(f.obj);
      dispose(f.obj);
      return false;
    });
    this.lightT = Math.min(1, this.lightT + dt / 0.45);
    this.light.intensity = this.lightPeak * (1 - this.lightT) ** 2;
  }

  clear() {
    for (const id of [...this.charging.keys()]) this.endCharge(id, false);
    for (const c of this.chunks) this.host.scene.remove(c.mesh);
    for (const f of this.fades) {
      this.host.scene.remove(f.obj);
      dispose(f.obj);
    }
    this.chunks = [];
    this.fades = [];
    this.lightT = 1;
    this.light.intensity = 0;
  }
}
