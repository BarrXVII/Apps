/**
 * Effetti delle abilità: la carica (luce che si raccoglie, cerchio che si stringe,
 * l'incudine che compare e sale sopra la testa) e il rilascio (esplosioni, crepe,
 * schegge di roccia, onde d'urto). Skill usate: natural-motion e game-feel.
 */
import * as THREE from 'three';
import { incudine } from './oggetti-terra';
import { curve, loft } from './forme-corpi';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rig } from './models';
import type { CastPose } from '../game/castfx';
import type { UniqueShape, UniqueStyle } from '../game/uniques';
import type { SwingShape } from '../game/basicatk';
import { backOut, easeInOutSine, easeOutCubic, easeOutQuad, clamp01 } from './motion';
import { arcGeometry, arcTex, columnGeo, discGeo, energyTex, fanTex, flareTex, glowMat, glowSprite, glowTex, jaggedGeo, moonTex, noteTex, puffTex, runeTex, shockTex, spireGeo, streakTex, waveTex } from './fxtex';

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
  /** bolla di esagoni: mentre carica l'eroe è intoccabile */
  bubble: THREE.Mesh;
  /** lampo della bolla quando un colpo ci rimbalza sopra */
  flashT: number;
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
const WHITE = new THREE.Color('#ffffff');
/** il colore schiarito verso il bianco: le onde restano luminose ma non diventano mai solo bianche */
const pale = (c: string, k = 0.45) => '#' + new THREE.Color(c).lerp(WHITE, k).getHexString();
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
    if ((m as THREE.Sprite).isSprite) {
      const mat = (m as THREE.Sprite).material;
      if (!mat.userData.shared) mat.dispose();
    } else if (mesh.isMesh || (m as THREE.Line).isLine) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material as THREE.Material];
      for (const mat of new Set(mats)) if (!mat.userData.shared) mat.dispose();
      if (!mesh.geometry.userData.shared) mesh.geometry.dispose();
    }
  });

/** Percorso spezzato fra due punti, con i gomiti spostati di lato (fulmini e scariche). */
export function jaggedPath(a: THREE.Vector3, b: THREE.Vector3, n: number, jitter: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const dir = new THREE.Vector3().subVectors(b, a);
  // due assi perpendicolari al percorso per spostare i gomiti
  const up = Math.abs(dir.clone().normalize().y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s1 = new THREE.Vector3().crossVectors(dir, up).normalize();
  const s2 = new THREE.Vector3().crossVectors(dir, s1).normalize();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = a.clone().addScaledVector(dir, t);
    if (i > 0 && i < n) {
      // più frastagliato al centro, preciso alle due estremità
      const k = jitter * Math.sin(t * Math.PI) * (0.6 + Math.random() * 0.8);
      p.addScaledVector(s1, (Math.random() - 0.5) * 2 * k).addScaledVector(s2, (Math.random() - 0.5) * 2 * k);
    }
    out.push(p);
  }
  return out;
}

/** Un canale del fulmine: tubo bianco al centro, alone colorato e foschia larga attorno. */
function addChannel(g: THREE.Group, pts: THREE.Vector3[], r: number, color: string) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < pts.length - 1; i++) path.add(new THREE.LineCurve3(pts[i], pts[i + 1]));
  const segs = (pts.length - 1) * 2;
  for (const [rr, c, op] of [
    [r, '#ffffff', 1],
    [r * 2.8, color, 0.75],
    [r * 6.5, color, 0.24],
  ] as [number, string, number][]) {
    const m = add(c, op);
    m.userData.base = op;
    m.side = THREE.FrontSide;
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, segs, rr, 5, false), m));
  }
}

/** L'incudine: base larga, collo stretto, piano con il corno, rune che si scaldano. */
export function buildAnvil(): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#4a4f5a', roughness: 0.45, metalness: 0.7, emissive: '#ff5a00', emissiveIntensity: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2e35', roughness: 0.6, metalness: 0.6, emissive: '#ff5a00', emissiveIntensity: 0 });
  for (const m of [iron, dark]) {
    m.vertexColors = m.flatShading = true;
    m.color.set('#ffffff');
    m.metalness = 0.35;
  }
  const forma = incudine();
  const top = new THREE.Mesh(forma.iron, iron);
  const foot = new THREE.Mesh(forma.dark, dark);
  // rune incise sui fianchi: si accendono durante la carica
  const runeMat = new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0, toneMapped: false });
  for (const s of [-1, 1]) {
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.05), runeMat);
    rune.position.set(0.03, 0.32, s * 0.142);
    if (s < 0) rune.rotation.y = Math.PI;
    g.add(rune);
  }
  for (const m of [foot, top]) {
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

interface Rush {
  g: THREE.Group;
  shield: THREE.Group;
  mats: THREE.MeshBasicMaterial[];
  t: number;
  markT: number;
  x: number;
  z: number;
  face: number;
  color: THREE.Color;
}

/** trama a esagoni per gli scudi di energia: righe chiare, centro quasi trasparente */
let hexTex: THREE.CanvasTexture | null = null;
function hexTexture() {
  if (hexTex) return hexTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = 14;
  const w = Math.sqrt(3) * r;
  for (let row = -1; row < 128 / (r * 1.5) + 1; row++)
    for (let colI = -1; colI < 128 / w + 1; colI++) {
      const cx = colI * w + (row & 1 ? w / 2 : 0);
      const cy = row * r * 1.5;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        const px = cx + Math.cos(a) * (r - 1.5);
        const py = cy + Math.sin(a) * (r - 1.5);
        if (i) g.lineTo(px, py);
        else g.moveTo(px, py);
      }
      g.closePath();
      g.fillStyle = `rgba(255,255,255,${0.06 + ((row * 7 + colI * 3) % 5) * 0.03})`;
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.lineWidth = 2;
      g.stroke();
    }
  hexTex = new THREE.CanvasTexture(c);
  hexTex.wrapS = hexTex.wrapT = THREE.RepeatWrapping;
  hexTex.magFilter = THREE.NearestFilter;
  hexTex.minFilter = THREE.NearestFilter;
  return hexTex;
}

export class SkillFx {
  private hsl = { h: 0, s: 0, l: 0 };
  private rushes = new Map<number, Rush>();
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

  /**
   * Un esemplare di ogni tipo di materiale degli effetti: disegnati una volta all'inizio,
   * la scheda video prepara i loro programmi prima del primo colpo (niente scatti in battaglia).
   */
  warmObjects(): THREE.Object3D[] {
    const geo = new THREE.PlaneGeometry(1, 1);
    const plain = new THREE.Mesh(geo, add('#ffffff', 0.5));
    const hm = add('#ffffff', 0.5);
    hm.map = hexTexture();
    const hex = new THREE.Mesh(geo, hm);
    const chunk = new THREE.Mesh(this.chunkGeo, this.chunkMats[0]);
    const anvil = buildAnvil();
    const basic = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
    return [plain, hex, chunk, anvil, basic];
  }

  // ───────────────────────── carica ─────────────────────────

  startCharge(id: number, skill: string, pose: CastPose, color: string, ult: boolean) {
    this.endCharge(id, false);
    // fronte di luce sfrangiato che si stringe verso i piedi
    const ring = new THREE.Mesh(discGeo(), glowMat(shockTex(), color, 0.8));
    ring.renderOrder = 2;
    this.host.scene.add(ring);
    let rune: THREE.Group | null = null;
    if (pose === 'invoca' || ult) {
      // cerchio runico inciso a due strati che girano in versi opposti
      rune = new THREE.Group();
      const outer = new THREE.Mesh(discGeo(), glowMat(runeTex(), color, 0.9));
      const inner = new THREE.Mesh(discGeo(), glowMat(runeTex(), '#ffffff', 0.45));
      inner.scale.setScalar(0.5);
      inner.position.y = 0.01;
      inner.rotation.y = 0.4;
      rune.add(outer, inner);
      rune.scale.setScalar(0.01);
      this.host.scene.add(rune);
    }
    let anvil: THREE.Group | null = null;
    if (skill === 'incudine') {
      anvil = buildAnvil();
      anvil.scale.setScalar(0.01);
      this.host.scene.add(anvil);
    }
    const bm = add(color, 0);
    bm.map = hexTexture().clone();
    bm.map.needsUpdate = true;
    bm.map.repeat.set(2, 1.5);
    bm.side = THREE.DoubleSide;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bm);
    bubble.renderOrder = 3;
    bubble.scale.setScalar(0.01);
    this.host.scene.add(bubble);
    this.charging.set(id, { id, skill, pose, color: col(color), ring, rune, anvil, spawnT: 0, bubble, flashT: 0 });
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
      c.rune.rotation.y = time * (1.5 + k * 4);
      c.rune.children[1].rotation.y = -time * (4 + k * 8);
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
    // la bolla si gonfia con un rimbalzo, gira piano e respira; un colpo la fa lampeggiare
    const s = rig.root.scale.x;
    const grow = backOut(clamp01(k * 4), 2);
    const breathe = 1 + Math.sin(time * 6) * 0.03;
    c.flashT = Math.max(0, c.flashT - dt);
    const hit = c.flashT / 0.3;
    c.bubble.position.set(x, 0.68 * s + rig.body.position.y * s, z);
    c.bubble.scale.set(0.62 * s * grow * breathe * (1 + hit * 0.12), 0.8 * s * grow * breathe * (1 + hit * 0.12), 0.62 * s * grow * breathe * (1 + hit * 0.12));
    c.bubble.rotation.y = time * 0.8;
    const bm = c.bubble.material as THREE.MeshBasicMaterial;
    bm.opacity = 0.16 + 0.08 * pulse + hit * 0.6;
    bm.color.copy(c.color).lerp(WHITE, 0.35 + hit * 0.6);
    if (bm.map) bm.map.offset.y = time * 0.15;
  }

  /** Un colpo rimbalza sulla bolla di chi carica: lampo, anello e scintille deviate. */
  immune(id: number, x: number, z: number, color: string) {
    const c = this.charging.get(id);
    if (c) c.flashT = 0.3;
    const ring = glowSprite(flareTex(), color, 1, 0.9);
    ring.position.set(x, 0.68, z);
    this.host.scene.add(ring);
    this.fades.push({ obj: ring, t: 0, max: 0.3, fn: (o, k) => {
      o.scale.setScalar(1.2 + easeOutCubic(k) * 1.2);
      setOp(o, 0.9 * (1 - k));
    } });
    this.spray(x, 0.9, z, col('#fff1a8'), 10, 4, 6);
    this.spray(x, 0.9, z, col(color), 8, 3, 4);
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
    // la bolla scoppia: si gonfia in un attimo e svanisce in schegge
    const b = c.bubble;
    const bx = b.position.x, by = b.position.y, bz = b.position.z;
    this.fades.push({ obj: b, t: 0, max: 0.22, fn: (o, k) => {
      o.scale.multiplyScalar(1.07);
      setOp(o, 0.5 * (1 - k));
    } });
    if (b.scale.x > 0.3) this.shards(bx, by, bz, 0, 1, '#' + c.color.getHexString(), 6);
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
      this.sphereFlash(x, 1, z, 1.1, color, 0.3);
    }
    this.signature(_skill, x, z, fx, fz, c, hand);
  }

  /** Il tocco proprio di ogni abilità, sopra gli effetti della posa. */
  private signature(id: string, x: number, z: number, fx: number, fz: number, c: THREE.Color, hand: THREE.Vector3) {
    const h = this.host;
    switch (id) {
      case 'pozione':
      case 'banchetto':
      case 'giardino':
        // spirale di luci che sale attorno all'eroe, petali e bollicine
        this.spiral(x, z, c, 40, 1.1);
        this.petals(x, z, id === 'banchetto' ? ['#ffd166', '#ffe9a8', '#ff9a3c'] : ['#7dff9a', '#ffd1e8', '#fff1a8'], 26, 2.2);
        break;
      case 'benedizione':
      case 'baluardo':
      case 'muro':
      case 'luce':
        this.rays(x, z, c, id === 'luce' || id === 'muro' ? 12 : 8, id === 'luce' ? 4.2 : 2.2);
        this.spiral(x, z, col('#ffffff'), 24, 0.9);
        if (id === 'luce') this.groundRing(x, z, 4.2, '#fff1a8', 0.6);
        break;
      case 'ombra':
      case 'passo-spettrale':
        // fumo d'ombra dove sparisce
        this.smoke(x, z, id === 'ombra' ? '#3a2d6b' : '#6fd3ff', 22);
        break;
      case 'squarcio':
        this.slashLine(x, z, fx, fz, 4.6, '#ff3355');
        break;
      case 'carica':
        // la spinta: il terreno si crepa dietro ai piedi, polvere all'indietro, onda corta
        this.cracks(x - fx * 0.3, z - fz * 0.3, 1.1, '#9fc7ff');
        this.shockWall(x - fx * 0.2, z - fz * 0.2, 1.2, '#bfae92', 0.35);
        this.dust(x, z, -fx, -fz, 26, 3.2);
        this.spray(x, 0.2, z, col('#cfe3ff'), 18, 4, 8);
        this.host.shake(0.25, 0.05);
        break;
      case 'lancia-gelo':
      case 'nova':
      case 'inverno':
        this.iceSpikes(x, z, id === 'inverno' ? 6.5 : id === 'nova' ? 3 : 1.6, id === 'inverno' ? 26 : id === 'nova' ? 14 : 6);
        this.snow(x, z, id === 'inverno' ? 7 : 3, id === 'inverno' ? 70 : 30);
        break;
      case 'padella':
      case 'soffio':
      case 'forma-drago':
        this.fire(x + fx * 0.8, z + fz * 0.8, fx, fz, id === 'forma-drago' ? 60 : 36);
        if (id === 'forma-drago') this.groundBlast(x, z, 3, '#ff7b00', false);
        break;
      case 'razzo':
        this.fire(hand.x, z, fx, fz, 20);
        break;
      case 'tornado':
      case 'vortice':
      case 'lame':
        this.dust(x, z, 0, 0, 20, 4);
        this.spiral(x, z, c, 30, 1.3);
        break;
      case 'sanguisuga':
      case 'sete':
        this.spiral(x, z, col('#c1121f'), 36, 1.2);
        this.smoke(x, z, '#5a0a14', 14);
        break;
      case 'grido':
      case 'branco':
      case 'lupo':
        this.groundRing(x, z, 3.4, '#ffffff', 0.4);
        break;
      case 'lampo':
      case 'catena':
      case 'tempesta':
      case 'mille-fulmini':
        // scariche attorno all'eroe prima che il fulmine parta
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          this.spark(x, 1, z, x + Math.cos(a) * 1.4, 0.1, z + Math.sin(a) * 1.4, c);
        }
        h.shake(0.2, 0.03);
        break;
      case 'risveglio':
      case 'esercito':
        this.smoke(x, z, '#3d5a2a', 16);
        break;
    }
  }

  // ─────────────── oggetti che cadono dal cielo sulle zone ───────────────

  private fallers = new Map<number, THREE.Group>();

  /**
   * Mentre una zona aspetta di esplodere (Stella cadente, Meteora, Bombona, Supernova)
   * dal cielo cade il suo oggetto: tocca terra esattamente quando parte l'esplosione.
   */
  zoneFall(id: number, kind: string, x: number, z: number, r: number, color: string, k: number) {
    let g = this.fallers.get(id);
    if (!g) {
      g = new THREE.Group();
      if (kind === 'stella') {
        // stella: un lampo a quattro punte che ruota dentro un alone
        const halo = glowSprite(glowTex(), color, 2.6, 0.8);
        const star = glowSprite(flareTex(), '#ffffff', 2.2, 1);
        star.userData.spin = 4;
        g.add(halo, star);
      } else if (kind === 'supernova') {
        const core = glowSprite(glowTex(), color, 2.4, 0.9);
        const star = glowSprite(flareTex(), '#ffffff', 2.8, 1);
        star.userData.spin = 6;
        const inner = glowSprite(glowTex(), '#ffffff', 0.9, 1);
        g.add(core, star, inner);
      } else if (color === '#ffb703') {
        // la bombona: nera, con la miccia accesa
        const bomb = new THREE.Mesh(loft([{ p: [0, -0.46, 0], w: 0.3 }, { p: [0, -0.22, 0], w: 0.5 }, { p: [0, 0.05, 0], w: 0.55 }, { p: [0, 0.34, 0], w: 0.43 }, { p: [0, 0.5, 0], w: 0.22 }], '#ffffff', { seg: 14 }), new THREE.MeshStandardMaterial({ color: '#1d1b22', roughness: 0.4, metalness: 0.5, flatShading: true }));
        // collo rivettato, orlo svasato e la miccia attorcigliata
        const cap = new THREE.Mesh(
          mergeGeometries([
            loft([{ p: [0, 0.46, 0], w: 0.21 }, { p: [0, 0.6, 0], w: 0.16 }, { p: [0, 0.64, 0], w: 0.2 }, { p: [0, 0.69, 0], w: 0.19 }], '#ffffff', { seg: 12, b: -0.03 }),
            loft(curve([[0, 0.64, 0], [0.05, 0.72, 0.02], [0, 0.78, 0.04], [0.03, 0.84, 0]], 6).map((q) => ({ p: q, w: 0.028 })), '#ffffff', { seg: 5 }),
            ...[0, 1, 2, 3].map((i) => loft([{ p: [Math.cos(i * 1.57) * 0.18, 0.55, Math.sin(i * 1.57) * 0.18], w: 0.03 }, { p: [Math.cos(i * 1.57) * 0.21, 0.55, Math.sin(i * 1.57) * 0.21], w: 0.02 }], '#ffffff', { seg: 6 })),
          ])!,
          new THREE.MeshStandardMaterial({ color: '#7a6c5c', metalness: 0.5, flatShading: true }),
        );
        const fuse = glowSprite(flareTex(), '#ffd166', 0.6, 1);
        fuse.userData.spin = 9;
        fuse.position.y = 0.84;
        g.add(bomb, cap, fuse);
      } else {
        // meteora: roccia rovente avvolta dal fuoco
        const rock = new THREE.Mesh(jaggedGeo(0.5), new THREE.MeshStandardMaterial({ color: '#3a2a22', emissive: '#ff5a00', emissiveIntensity: 0.8, flatShading: true }));
        rock.scale.setScalar(0.55);
        const fire = glowSprite(glowTex(), '#ff6a00', 2.6, 0.9);
        const heat = glowSprite(flareTex(), '#ffb347', 2.2, 0.7);
        heat.userData.spin = 3;
        g.add(fire, rock, heat);
      }
      g.userData.kind = kind;
      this.host.scene.add(g);
      this.fallers.set(id, g);
    }
    if (kind === 'supernova') {
      // l'energia si raccoglie in un punto: la sfera si stringe e pulsa sempre più forte
      const pulse = 1 + Math.sin(k * k * 60) * 0.08;
      g.position.set(x, 2.2, z);
      g.scale.setScalar(Math.max(0.05, (1.6 - k * 1.2) * pulse));
      g.rotation.y += 0.1;
      for (const ch of g.children) if (ch.userData.spin) (ch as THREE.Sprite).material.rotation += ch.userData.spin * 0.016;
      if (Math.random() < 0.9) {
        const a = Math.random() * Math.PI * 2;
        const rr = r * (0.6 + Math.random() * 0.4);
        this.host.emit({ x: x + Math.cos(a) * rr, y: 0.2 + Math.random() * 2, z: z + Math.sin(a) * rr, vx: -Math.cos(a) * rr * 2.5, vy: 1, vz: -Math.sin(a) * rr * 2.5, life: 0, max: 0.4, size: 0.08, color: col(color), g: 0 });
      }
      return;
    }
    // cade in diagonale e accelera (ease-in): arriva a terra con k = 1
    const e = k * k;
    const h0 = kind === 'stella' ? 11 : 9;
    g.position.set(x - (1 - e) * 4, 0.4 + (1 - e) * h0, z - (1 - e) * 2.5);
    g.rotation.x += 0.2;
    g.rotation.z += 0.13;
    for (const ch of g.children) if (ch.userData.spin) (ch as THREE.Sprite).material.rotation += ch.userData.spin * 0.016;
    // coda di scintille e fumo
    for (let i = 0; i < 3; i++) this.host.emit({ x: g.position.x + (Math.random() - 0.5) * 0.4, y: g.position.y + (Math.random() - 0.5) * 0.4, z: g.position.z + (Math.random() - 0.5) * 0.4, vx: 1.5, vy: 2, vz: 1, life: 0, max: 0.35, size: 0.1 + Math.random() * 0.06, color: col(i === 0 ? '#ffffff' : kind === 'stella' ? color : i === 1 ? '#ff9a3c' : '#6b5d52'), g: 0 });
  }

  zoneEnd(id: number) {
    const g = this.fallers.get(id);
    if (!g) return;
    this.fallers.delete(id);
    this.host.scene.remove(g);
    dispose(g);
  }

  /** Esplosione di una zona: meteora, stella, bomba, onda del terremoto, supernova. */
  detonate(kind: string, x: number, z: number, r: number, color: string, hero: boolean, style?: UniqueStyle) {
    if (style) {
      this.styleImpact(style, color, x, z, r);
      return;
    }
    if (kind === 'lame') {
      // anello di lame che si apre, polvere e una spirale verde
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.slashLine(x, z, Math.sin(a), Math.cos(a), r * 1.1, color);
      }
      this.groundRing(x, z, r * 1.3, color, 0.5);
      this.groundRing(x, z, r * 0.8, '#ffffff', 0.35);
      this.spiral(x, z, col(color), 30, 1.2);
      this.dust(x, z, 0, 0, 22, 4);
      return;
    }
    if (kind === 'palude') {
      // la palude si apre: fango che schizza, tentacoli che escono e si richiudono, nebbia verde
      this.groundRing(x, z, r, color, 0.6);
      this.groundRing(x, z, r * 0.5, '#2a3a1a', 0.9);
      this.tentacles(x, z, r * 0.7, 9);
      this.spray(x, 0.3, z, col('#4a5a2a'), 36, 5, 9);
      this.smoke(x, z, '#5a8a3a', 26);
      this.host.shake(0.25, 0.03);
      return;
    }
    if (kind === 'anime') {
      // le anime volano verso l'eroe: colonna viola, raggi e fumo
      this.host.column(x, z, color);
      this.rays(x, z, col(color), 12, r * 0.8);
      this.spiral(x, z, col('#e0c8ff'), 44, 1.3);
      this.smoke(x, z, '#3a2050', 20);
      this.sphereFlash(x, 1, z, 1.2, color, 0.3);
      return;
    }
    if (kind === 'onda') {
      this.shockWall(x, z, r, '#c2a878', 0.45);
      this.cracks(x, z, r * 0.9, '#ffb35c');
      this.dust(x, z, 0, 0, 20, r * 1.4);
      this.host.shake(0.3, 0.03);
      return;
    }
    if (kind === 'stella') {
      this.groundBlast(x, z, r, color, false);
      this.rays(x, z, col(color), 10, r);
      return;
    }
    if (kind === 'supernova') {
      this.groundBlast(x, z, r * 0.35, color, true);
      this.groundRing(x, z, r, '#ffffff', 0.7);
      this.groundRing(x, z, r * 0.7, color, 0.9);
      this.rays(x, z, col(color), 16, r * 0.8);
      return;
    }
    this.groundBlast(x, z, r, color, hero && r >= 2.5);
  }

  // ───────────────────────── pezzi in più ─────────────────────────

  /** onda di luce a terra larga e lenta: fronte sfrangiato e braci che corrono fuori */
  private groundRing(x: number, z: number, r: number, color: string, max: number) {
    const m = new THREE.Mesh(discGeo(), glowMat(shockTex(), color, 1));
    m.position.set(x, 0.1, z);
    m.rotation.y = Math.random() * Math.PI * 2;
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max, fn: (o, k) => {
      o.scale.setScalar(0.3 + easeOutCubic(k) * r);
      setOp(o, Math.min(1, (1 - k) * 1.5));
    } });
    const c = col(color);
    const n = Math.min(30, Math.round(8 + r * 4));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const sp = (r / max) * (0.8 + Math.random() * 0.4);
      this.host.emit({ x: x + Math.cos(a) * 0.3, y: 0.12, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 0.5 + Math.random(), vz: Math.sin(a) * sp, life: 0, max: max * 0.8, size: 0.035 + Math.random() * 0.03, color: c, g: 2 });
    }
  }

  /** luci che salgono a spirale attorno a un punto */
  private spiral(x: number, z: number, c: THREE.Color, n: number, r: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 6;
      const life = 0.6 + (i / n) * 0.4;
      // velocità tangente: le luci girano mentre salgono
      this.host.emit({ x: x + Math.cos(a) * r, y: 0.1 + (i / n) * 0.4, z: z + Math.sin(a) * r, vx: -Math.sin(a) * 2.2, vy: 2.4 + Math.random(), vz: Math.cos(a) * 2.2, life: 0, max: life, size: 0.06 + Math.random() * 0.03, color: i % 4 ? c : col('#ffffff'), g: 0 });
    }
  }

  private petals(x: number, z: number, cols: string[], n: number, sp: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = sp * (0.4 + Math.random() * 0.6);
      this.host.emit({ x, y: 1, z, vx: Math.cos(a) * s, vy: 2 + Math.random() * 2, vz: Math.sin(a) * s, life: 0, max: 1 + Math.random() * 0.5, size: 0.06 + Math.random() * 0.04, color: col(cols[i % cols.length]), g: 2.5 });
    }
  }

  /** raggi di luce che si alzano tutt'attorno: lame sottili e sfumate, mai barre piene */
  private rays(x: number, z: number, c: THREE.Color, n: number, r: number) {
    const tint = c.clone().lerp(new THREE.Color('#ffffff'), 0.4);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const d = r * (0.3 + Math.random() * 0.7);
      const m = glowSprite(streakTex(), tint, 1, 0.9);
      m.center.set(0.5, 0);
      m.position.set(x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d);
      this.host.scene.add(m);
      const hgt = 2.5 + Math.random() * 2.5;
      const wd = 0.25 + Math.random() * 0.25;
      const delay = Math.random() * 0.2;
      this.fades.push({ obj: m, t: 0, max: 0.7 + delay, fn: (o, k) => {
        const kk = clamp01((k * (0.7 + delay) - delay) / 0.7);
        const up = easeOutCubic(Math.min(1, kk * 3));
        o.scale.set(wd * (1 - kk * 0.7) + 0.001, Math.max(0.01, up * hgt), 1);
        setOp(o, 0.9 * (1 - kk));
      } });
      // una scintilla vola su lungo il raggio
      this.host.emit({ x: m.position.x, y: 0.2, z: m.position.z, vx: 0, vy: 5 + Math.random() * 3, vz: 0, life: 0, max: 0.5, size: 0.05, color: tint, g: 0 });
    }
  }

  /** fumo che si allarga e sale piano */
  private smoke(x: number, z: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 0.6 + Math.random() * 1.6;
      this.host.emit({ x: x + Math.cos(a) * 0.2, y: 0.3 + Math.random() * 0.8, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * s, vy: 0.4 + Math.random() * 0.8, vz: Math.sin(a) * s, life: 0, max: 0.7 + Math.random() * 0.5, size: 0.14 + Math.random() * 0.12, color: col(color), g: -0.3 });
    }
  }

  /** taglio lungo e diritto lasciato da uno scatto: scia di vento con il filo bianco e scintille */
  private slashLine(x: number, z: number, fx: number, fz: number, len: number, color: string) {
    const g = new THREE.Group();
    // la scia è un arco lunghissimo e piatto: stessa texture di vento dei fendenti
    const geo = arcGeometry(0.5, 0.86, 24, -0.25);
    const outer = new THREE.Mesh(geo, glowMat(arcTex(), color, 1));
    const core = new THREE.Mesh(geo, glowMat(arcTex(), '#ffffff', 0.4));
    core.scale.set(1.01, 1.01, 1);
    for (const m of [outer, core]) {
      m.rotation.x = -Math.PI / 2;
      g.add(m);
    }
    // arco di raggio R e ampiezza 0.5: la corda (circa mezzo raggio) segue il percorso dello scatto
    const R = len / 0.5;
    const sx = -fz;
    const sz = fx;
    g.rotation.y = Math.atan2(-fx, -fz);
    g.position.set(x + fx * len * 0.5 - sx * R * 0.93, 0.6, z + fz * len * 0.5 - sz * R * 0.93);
    g.scale.set(R, 1, R);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 0.5, fn: (o, k) => setOp(o, k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7) });
    const c = col(color);
    for (let i = 0; i < 18; i++) {
      const d = Math.random() * len;
      this.host.emit({ x: x + fx * d, y: 0.6, z: z + fz * d, vx: sx * (Math.random() - 0.5) * 3, vy: 0.5 + Math.random() * 1.5, vz: sz * (Math.random() - 0.5) * 3, life: 0, max: 0.35 + Math.random() * 0.3, size: 0.03 + Math.random() * 0.04, color: i % 3 ? c : WHITE, g: 3 });
    }
  }

  private iceSpikes(x: number, z: number, r: number, n: number) {
    const mat = new THREE.MeshStandardMaterial({ color: '#cdeeff', emissive: '#5ab4ff', emissiveIntensity: 0.6, flatShading: true, transparent: true, opacity: 0.95 });
    mat.userData.steady = true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const d = r * (0.35 + Math.random() * 0.65);
      const m = new THREE.Mesh(spireGeo(0.16 + Math.random() * 0.1, 0.9 + Math.random() * 0.8), i === 0 ? mat : mat.clone());
      m.position.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d);
      m.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5);
      this.host.scene.add(m);
      const delay = (d / r) * 0.25;
      this.fades.push({ obj: m, t: 0, max: 1.2 + delay, fn: (o, k) => {
        const tt = k * (1.2 + delay) - delay;
        const up = tt < 0 ? 0 : backOut(Math.min(1, tt / 0.18), 2);
        o.scale.setScalar(Math.max(0.01, up * (tt > 0.85 ? 1 - (tt - 0.85) / 0.35 : 1)));
        o.position.y = -0.1;
      } });
    }
    this.snow(x, z, r, 14);
    this.dust(x, z, 0, 0, 10, 2);
  }

  /** tentacoli di fango che escono dal suolo curvi verso il centro e poi affondano */
  private tentacles(x: number, z: number, r: number, n: number) {
    const mat = new THREE.MeshStandardMaterial({ color: '#3a4a24', emissive: '#2a5a10', emissiveIntensity: 0.4, flatShading: true });
    mat.userData.steady = true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const d = r * (0.6 + Math.random() * 0.4);
      const g = new THREE.Group();
      const segs = 4;
      let prev: THREE.Object3D = g;
      for (let k = 0; k < segs; k++) {
        const seg = new THREE.Mesh(loft([{ p: [0, -0.24, 0], w: 0.08 + (segs - k) * 0.034 }, { p: [0, -0.02, 0.015], w: 0.075 + (segs - k) * 0.034 }, { p: [0, 0.22, 0], w: k === segs - 1 ? 0.012 : 0.08 + (segs - k - 1) * 0.034 }], '#ffffff', { seg: 7, b: k === segs - 1 ? 0.02 : undefined }), mat);
        seg.position.y = k === 0 ? 0.22 : 0.42;
        seg.rotation.x = k === 0 ? 0 : 0.35;
        prev.add(seg);
        prev = seg;
      }
      g.position.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d);
      g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z);
      this.host.scene.add(g);
      const delay = Math.random() * 0.2;
      this.fades.push({ obj: g, t: 0, max: 1.6 + delay, fn: (o, k) => {
        const tt = k * (1.6 + delay) - delay;
        const up = tt < 0 ? 0 : backOut(Math.min(1, tt / 0.25), 2.2);
        const down = tt > 1.1 ? Math.min(1, (tt - 1.1) / 0.45) : 0;
        o.scale.setScalar(Math.max(0.01, up * (1 - down)));
        o.rotation.x = Math.sin(tt * 9) * 0.12;
      } });
    }
  }

  private snow(x: number, z: number, r: number, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * r;
      this.host.emit({ x: x + Math.cos(a) * d, y: 0.2 + Math.random() * 1.5, z: z + Math.sin(a) * d, vx: Math.cos(a) * 1.5, vy: 1 + Math.random() * 1.5, vz: Math.sin(a) * 1.5, life: 0, max: 0.8 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.04, color: col(Math.random() < 0.5 ? '#ffffff' : '#bde0fe'), g: 1 });
    }
  }

  /** getto di fuoco: fiamme gialle al centro, arancio e rosse ai bordi, fumo in coda */
  private fire(x: number, z: number, fx: number, fz: number, n: number) {
    const a0 = Math.atan2(fz, fx);
    for (let i = 0; i < n; i++) {
      const a = a0 + (Math.random() - 0.5) * 0.8;
      const s = 4 + Math.random() * 5;
      const k = Math.random();
      this.host.emit({ x, y: 0.8, z, vx: Math.cos(a) * s, vy: 0.5 + Math.random() * 1.5, vz: Math.sin(a) * s, life: 0, max: 0.3 + Math.random() * 0.3, size: 0.1 + Math.random() * 0.1, color: col(k < 0.3 ? '#fff3b0' : k < 0.7 ? '#ff9a1f' : '#e2381b'), g: -1.5 });
    }
    this.sphereFlash(x, 0.8, z, 0.8, '#ff9a1f', 0.25);
  }

  /** piccola scarica elettrica fra due punti: un filo frastagliato con spessore e un bagliore */
  private spark(ax: number, ay: number, az: number, bx: number, by: number, bz: number, c: THREE.Color) {
    const g = new THREE.Group();
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    addChannel(g, jaggedPath(a, b, 5, a.distanceTo(b) * 0.16), 0.012, '#' + c.getHexString());
    const tip = glowSprite(glowTex(), '#' + c.getHexString(), 0.35, 0.8);
    tip.position.copy(b);
    g.add(tip);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 0.22, fn: (o, k) => setOp(o, k < 0.5 ? 0.6 + Math.random() * 0.4 : 1 - (k - 0.5) * 2) });
  }

  /** Un'evocazione entra in scena: cerchio, colonna e scintille che salgono. */
  summon(x: number, z: number, color: string) {
    this.host.magicCircle(x, z, 1.2, color, 0.7);
    this.host.column(x, z, color);
    this.spiral(x, z, col(color), 20, 0.6);
    this.dust(x, z, 0, 0, 10, 2);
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
    const fire = new THREE.Mesh(discGeo(), glowMat(shockTex(), '#ff6a00', 1));
    fire.position.set(x, 0.09, z);
    // lingue di fuoco che corrono fuori insieme all'onda
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const sp = r * 2 * (0.8 + Math.random() * 0.4);
      this.host.emit({ x: x + Math.cos(a) * 0.4, y: 0.15, z: z + Math.sin(a) * 0.4, vx: Math.cos(a) * sp, vy: 1 + Math.random() * 2, vz: Math.sin(a) * sp, life: 0, max: 0.4 + Math.random() * 0.2, size: 0.07 + Math.random() * 0.05, color: col(i % 3 ? '#ff7a1a' : '#ffd166'), g: -1 });
    }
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

  /**
   * Colpo finale della combo in mischia: la lama spacca il terreno davanti all'eroe.
   * Più piccolo di un'abilità, ma con crepe, zolle, scintille e una lama di luce che resta un attimo.
   */
  meleeFinisher(x: number, z: number, face: number, r: number, color: string) {
    const h = this.host;
    const c = col(color);
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    const px = x + fx * r * 0.65;
    const pz = z + fz * r * 0.65;
    this.sphereFlash(px, 0.35, pz, 0.7, '#ffffff', 0.09);
    this.slashLine(x + fx * 0.3, z + fz * 0.3, fx, fz, r * 1.05, color);
    h.ring(px, pz, r * 0.7, pale(color));
    this.shockWall(px, pz, r * 0.6, '#bfae92', 0.4);
    this.cracks(px, pz, r * 0.5, color);
    for (let i = 0; i < 6; i++) {
      const a = face + (Math.random() - 0.5) * 1.8;
      const sp = 2 + Math.random() * 2.5;
      const m = new THREE.Mesh(this.chunkGeo, this.chunkMats[i % this.chunkMats.length]);
      m.position.set(px, 0.12, pz);
      m.scale.setScalar(0.5 + Math.random() * 0.8);
      h.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.sin(a) * sp, vy: 3 + Math.random() * 3, vz: Math.cos(a) * sp, sx: (Math.random() - 0.5) * 12, sz: (Math.random() - 0.5) * 12, t: 0, max: 1 + Math.random() * 0.3, bounced: false });
    }
    this.cone(px, 0.4, pz, fx, fz, c, 22, 6);
    this.spray(px, 0.3, pz, col('#ffe9a8'), 10, 5, 9);
    this.dust(px, pz, fx, fz, 14, 3);
  }

  /**
   * Onda d'urto dell'attacco base ad area (il martello di Bruno, le bombe di Pip...):
   * anello che si allarga, muro di polvere, sassi che saltano e, sui colpi forti, crepe e lampo.
   */
  areaHit(x: number, z: number, r: number, color: string, big: boolean) {
    const h = this.host;
    const c = col(color);
    h.ring(x, z, r, pale(color));
    h.ring(x, z, r * 0.7, color);
    this.shockWall(x, z, r * 0.95, '#bfae92', big ? 0.45 : 0.32);
    if (big) {
      this.sphereFlash(x, 0.3, z, r * 0.35, '#ffffff', 0.08);
      this.cracks(x, z, r * 0.6, color);
    }
    const n = big ? 8 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const sp = 1.6 + Math.random() * 2;
      const m = new THREE.Mesh(this.chunkGeo, this.chunkMats[i % this.chunkMats.length]);
      m.position.set(x, 0.1, z);
      m.scale.setScalar(0.4 + Math.random() * 0.6);
      h.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 2.5 + Math.random() * 2.5, vz: Math.sin(a) * sp, sx: (Math.random() - 0.5) * 12, sz: (Math.random() - 0.5) * 12, t: 0, max: 0.9 + Math.random() * 0.3, bounced: false });
    }
    this.spray(x, 0.3, z, c, big ? 20 : 10, 4.5, 8);
    this.dust(x, z, 0, 0, big ? 16 : 9, 2.6);
    h.shake(big ? 0.22 : 0.1, 0);
  }

  /** Colpo finale a distanza: anello di energia alla mano e una spirale di luci. */
  rangedFinisher(x: number, z: number, hand: THREE.Vector3, face: number, color: string, magic: boolean) {
    const c = col(color);
    this.sphereFlash(hand.x, hand.y, hand.z, 0.45, color, 0.12);
    this.cone(hand.x, hand.y, hand.z, Math.sin(face), Math.cos(face), c, 18, 7);
    if (magic) {
      this.spiral(x, z, c, 18, 0.9);
      this.groundRing(x, z, 1.8, color, 0.5);
    } else {
      this.dust(x, z, -Math.sin(face), -Math.cos(face), 10, 2.5);
    }
  }

  // ───────────────────────── attacco base di ogni eroe ─────────────────────────

  /** le forme che si appoggiano all'arco classico del fendente (le altre lo sostituiscono) */
  swingKeepsArc(shape: SwingShape) {
    return shape === 'arco' || shape === 'scudo' || shape === 'falce';
  }

  /**
   * La scia dell'attacco base in mischia, diversa per ogni eroe (basicatk.ts):
   * martellate dall'alto, pugnalate a X, affondi, artigli, ventagli, pugni di pietra...
   */
  basicSwing(shape: SwingShape, x: number, z: number, face: number, r: number, color: string, big: boolean, flip: boolean) {
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    const c = col(color);
    const k = big ? 1.35 : 1;
    const px = x + fx * r * 0.75;
    const pz = z + fz * r * 0.75;
    switch (shape) {
      case 'arco':
        break;
      case 'scudo':
        // il secondo colpo è una botta di scudo: lampo di esagoni e schegge davanti
        if (flip && !big) {
          this.sphereFlash(x + fx * 0.8, 0.8, z + fz * 0.8, 0.5, '#ffffff', 0.08);
          this.shards(x + fx * 0.9, 0.8, z + fz * 0.9, fx, fz, color, 4);
          this.cone(x + fx * 0.8, 0.8, z + fz * 0.8, fx, fz, c, 12, 5);
          this.host.ring(x + fx * 0.9, z + fz * 0.9, 0.8, pale(color));
        }
        break;
      case 'schianto':
        // martello dall'alto: arco verticale che cade, poi crepe, polvere e braci dove batte
        this.verticalArc(x, z, face, r * 1.05 * k, color, 0, 0.26);
        this.later(0.07, () => {
          this.cracks(px, pz, 0.6 * k, color);
          this.dust(px, pz, 0, 0, big ? 14 : 8, 1.8);
          this.spray(px, 0.3, pz, col('#ffb35c'), big ? 16 : 9, 3.5, 8);
          this.sphereFlash(px, 0.25, pz, 0.45 * k, color, 0.12);
        });
        break;
      case 'mazza':
        // mazza benedetta dall'alto: l'arco è dorato e dove batte salgono due raggi di luce
        this.verticalArc(x, z, face, r * k, color, 0.15, 0.24);
        this.later(0.06, () => {
          this.rays(px, pz, c, big ? 5 : 2, 0.5 * k);
          this.sphereFlash(px, 0.5, pz, 0.5 * k, '#fff6d0', 0.14);
          this.spray(px, 0.5, pz, col('#fff1a8'), 8, 3, 4);
        });
        break;
      case 'padella':
        // padellata: arco corto dall'alto, stella di "clang" e sbuffi di vapore
        this.verticalArc(x, z, face, r * 0.9 * k, color, flip ? -0.5 : 0.5, 0.2);
        this.later(0.05, () => {
          this.sphereFlash(px, 0.85, pz, 0.6 * k, '#fff3d0', 0.12);
          this.smoke(px, pz, '#d8d0c8', big ? 8 : 4);
          this.spray(px, 0.8, pz, col('#ffd166'), 8, 4, 9);
        });
        break;
      case 'ascia':
        // accettata: arco inclinato pesante e schegge di legno che saltano
        this.verticalArc(x, z, face, r * 1.05 * k, color, flip ? -0.7 : 0.7, 0.26);
        this.later(0.07, () => {
          this.splinters(px, pz, fx, fz, big ? 5 : 3);
          this.dust(px, pz, fx, fz, 6, 1.5);
        });
        break;
      case 'incrocio':
        // due pugnalate a X, la seconda incrociata, e fumo d'ombra dove passano
        this.verticalArc(x + fx * 0.1, z + fz * 0.1, face, r * 0.85 * k, color, flip ? 0.85 : -0.85, 0.16);
        this.smoke(px, pz, '#2a1f4a', big ? 8 : 3);
        this.cone(px, 0.75, pz, fx, fz, c, 6, 4);
        break;
      case 'falce':
        // falciata: una mezzaluna cremisi larghissima che resta un attimo e petali di sangue
        this.crescent(x, z, fx, fz, r * 1.1 * k, color, false);
        this.spray(px, 0.8, pz, col('#c1121f'), big ? 14 : 6, 3, 8);
        break;
      case 'affondo': {
        // estrazione fulminea: un taglio dritto lungo, con scariche che corrono sulla lama
        const len = r * 1.25 * k;
        this.slashLine(x + fx * 0.2, z + fz * 0.2, fx, fz, len, color);
        for (let i = 0; i < (big ? 3 : 2); i++) {
          const d0 = 0.4 + Math.random() * len * 0.5;
          const d1 = d0 + 0.4 + Math.random() * 0.5;
          this.spark(x + fx * d0, 0.75, z + fz * d0, x + fx * d1 + (Math.random() - 0.5) * 0.4, 0.6 + Math.random() * 0.4, z + fz * d1 + (Math.random() - 0.5) * 0.4, c);
        }
        this.dust(x, z, -fx, -fz, 5, 1.6);
        break;
      }
      case 'tridente': {
        // tre punte: tre tagli dritti a ventaglio stretto e spruzzi d'acqua sulle punte
        const len = r * 1.15 * k;
        for (const da of [-0.2, 0, 0.2]) {
          const ax = Math.sin(face + da);
          const az = Math.cos(face + da);
          this.slashLine(x + ax * 0.2, z + az * 0.2, ax, az, len * (da ? 0.85 : 1), color);
          this.spray(x + ax * len, 0.7, z + az * len, col(da ? color : '#ffffff'), 5, 3, 9);
        }
        break;
      }
      case 'artigli': {
        // tre artigli roventi paralleli, uno dopo l'altro, che lasciano lingue di fuoco
        const sx = -fz;
        const sz = fx;
        [-0.22, 0, 0.22].forEach((o, i) =>
          this.later(i * 0.035, () => {
            this.slashLine(x + sx * o - fx * 0.1, z + sz * o - fz * 0.1, fx, fz, r * 1.05 * k, i === 1 ? '#ffd166' : color);
          }),
        );
        this.fire(px, pz, fx, fz, big ? 14 : 7);
        break;
      }
      case 'ventaglio':
        // colpo di ventaglio: un getto a ventaglio dorato e sabbia che vola avanti
        this.fan(x, z, fx, fz, r * 1.1 * k, '#c8802a');
        this.sand(px, pz, 0.6, big ? 22 : 10, fx, fz);
        break;
      case 'pugno':
        // pugno di pietra: un'onda di polvere e sassi corre avanti a cuneo
        this.sphereFlash(x + fx * 0.7, 0.7, z + fz * 0.7, 0.45 * k, color, 0.1);
        this.shockWall(px, pz, r * 0.55 * k, '#bfae92', 0.4);
        this.dust(px, pz, fx, fz, big ? 16 : 10, 2.4);
        this.cone(x + fx * 0.6, 0.5, z + fz * 0.6, fx, fz, c, big ? 18 : 10, 6);
        for (let i = 0; i < (big ? 5 : 3); i++) {
          const a = face + (Math.random() - 0.5) * 0.9;
          const sp = 2.5 + Math.random() * 2;
          const m = new THREE.Mesh(this.chunkGeo, this.chunkMats[i % this.chunkMats.length]);
          m.position.set(x + fx * 0.6, 0.4, z + fz * 0.6);
          m.scale.setScalar(0.5 + Math.random() * 0.6);
          this.host.scene.add(m);
          this.chunks.push({ mesh: m, vx: Math.sin(a) * sp, vy: 2 + Math.random() * 2, vz: Math.cos(a) * sp, sx: (Math.random() - 0.5) * 12, sz: (Math.random() - 0.5) * 12, t: 0, max: 0.9, bounced: false });
        }
        break;
    }
  }

  /**
   * Arco di luce in verticale davanti all'eroe che cala dall'alto verso terra (martello, mazza, ascia).
   * `roll` lo inclina di lato (le pugnalate a X, le accettate di traverso).
   */
  private verticalArc(x: number, z: number, face: number, r: number, color: string, roll: number, max: number) {
    let geo = this.vArcGeo;
    if (!geo) {
      geo = arcGeometry(2.3, 0.55, 32, -0.75);
      // la testa della scia sta in basso: è lì che arriva il colpo
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      geo.userData.shared = true;
      this.vArcGeo = geo;
    }
    const g = new THREE.Group();
    const spinner = new THREE.Group();
    const blade = new THREE.Mesh(geo, glowMat(arcTex(), color, 1));
    const edge = new THREE.Mesh(geo, glowMat(arcTex(), '#ffffff', 0.45));
    edge.scale.setScalar(1.03);
    spinner.add(blade, edge);
    const tilt = new THREE.Group();
    // un filo inclinato anche quando colpisce verso la camera: non diventa mai una riga
    tilt.rotation.x = roll + (roll >= 0 ? 0.3 : -0.3);
    tilt.add(spinner);
    g.add(tilt);
    g.rotation.y = face - Math.PI / 2;
    g.position.set(x, 0.45, z);
    g.scale.setScalar(Math.max(0.8, r));
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max, fn: (_o, k) => {
      // cala con un'accelerazione secca e si ferma contro il terreno
      spinner.rotation.z = 1.6 - easeOutCubic(Math.min(1, k * 1.8)) * 1.1;
      setOp(g, k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55);
    } });
    const c = col(color);
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 1.4 - 0.3;
      const d = r * (0.8 + Math.random() * 0.25);
      this.host.emit({ x: x + Math.sin(face) * Math.cos(a) * d, y: 0.35 + Math.sin(a) * d, z: z + Math.cos(face) * Math.cos(a) * d, vx: Math.sin(face) * 2, vy: -1.5 - Math.random() * 2, vz: Math.cos(face) * 2, life: 0, max: 0.25, size: 0.035 + Math.random() * 0.03, color: i % 3 ? c : WHITE, g: 6 });
    }
  }
  private vArcGeo: THREE.BufferGeometry | null = null;

  /** La firma dell'eroe sul bersaglio di un attacco base: piccola, ma diversa per ogni elemento. */
  basicHit(style: UniqueStyle, color: string, x: number, z: number, fx: number, fz: number, big: boolean) {
    const c = col(color);
    if (big) {
      this.styleBurst(style, color, x, z, 0.9, false, fx, fz);
      this.sphereFlash(x, 0.75, z, 0.6, color, 0.14);
      return;
    }
    switch (style) {
      case 'fuoco':
        for (let i = 0; i < 7; i++) {
          const k = Math.random();
          this.host.emit({ x: x + (Math.random() - 0.5) * 0.4, y: 0.4 + Math.random() * 0.4, z: z + (Math.random() - 0.5) * 0.4, vx: fx + (Math.random() - 0.5), vy: 1.5 + Math.random() * 2, vz: fz + (Math.random() - 0.5), life: 0, max: 0.35 + Math.random() * 0.3, size: 0.07 + Math.random() * 0.06, color: col(k < 0.3 ? '#fff3b0' : k < 0.7 ? '#ff9a1f' : '#e2381b'), g: -2 });
        }
        break;
      case 'acciaio':
        this.cone(x, 0.8, z, fx, fz, col('#e8f0ff'), 8, 5);
        break;
      case 'ombra':
        this.smoke(x, z, '#2a1f4a', 4);
        this.spray(x, 0.8, z, c, 4, 2.5, 2);
        break;
      case 'roccia':
        this.dust(x, z, fx, fz, 5, 1.6);
        this.spray(x, 0.5, z, col('#a08c74'), 6, 3, 10);
        break;
      case 'sacro':
        this.rays(x, z, c, 1, 0.3);
        this.spray(x, 0.8, z, col('#fff1a8'), 6, 2.5, 3);
        break;
      case 'sangue':
        this.cone(x, 0.8, z, fx, fz, col('#c1121f'), 8, 4);
        break;
      case 'fulmine':
        this.spark(x, 1.4, z, x + (Math.random() - 0.5) * 0.6, 0.3, z + (Math.random() - 0.5) * 0.6, c);
        this.spray(x, 0.7, z, WHITE, 5, 4, 10);
        break;
      case 'natura':
        this.petals(x, z, ['#7fd34e', '#ffb3e6', '#fff1a8'], 6, 1.6);
        break;
      case 'sabbia':
        this.sand(x, z, 0.4, 8, fx, fz);
        break;
      case 'acqua':
        this.splash(x, z, 0.4, false, color);
        break;
      case 'vento':
        this.spiral(x, z, WHITE, 6, 0.35);
        break;
      case 'gelo':
        this.snow(x, z, 0.4, 8);
        this.spray(x, 0.8, z, col('#bde0fe'), 5, 3, 6);
        break;
      case 'ossa':
        this.smoke(x, z, '#5a8a4a', 3);
        this.spray(x, 0.8, z, col('#e8e2d0'), 5, 3, 8);
        break;
      case 'suono':
        this.notes(x, z, 1, color, 0.3);
        break;
      case 'stelle':
        this.stars(x, z, 0.3, 1, color);
        break;
      default:
        this.spiral(x, z, c, 6, 0.35);
        this.spray(x, 0.8, z, WHITE, 3, 2.5, 2);
    }
  }

  // ───────────────────────── tecniche uniche ─────────────────────────

  /** fa partire fn dopo `delay` secondi (gli effetti a catena lungo una linea o attorno a un anello) */
  private later(delay: number, fn: () => void) {
    let done = false;
    this.fades.push({ obj: new THREE.Object3D(), t: 0, max: delay + 0.01, fn: (_o, k) => {
      if (!done && k * (delay + 0.01) >= delay) {
        done = true;
        fn();
      }
    } });
  }

  /**
   * Una tecnica unica appena scatenata. La forma decide la geometria (linea, anello, cono, vortice...),
   * l'elemento decide la firma: guglie di roccia, ghiaccio, fulmini dal cielo, rovi, sangue, vuoto...
   */
  unique(e: { id: string; shape: UniqueShape; style: UniqueStyle; color: string; x: number; z: number; tx: number; tz: number; fx: number; fz: number; r: number; n: number; t: number }) {
    const { x, z, fx, fz, r, style, color } = e;
    const c = col(color);
    this.kitFx(e);
    switch (e.shape) {
      case 'linea': {
        const len = Math.max(1, Math.hypot(e.tx - x, e.tz - z));
        this.beam(x + fx * 0.4, z + fz * 0.4, fx, fz, len, color, style);
        // lungo la linea l'elemento esplode a catena, dall'eroe verso la fine
        const steps = Math.max(3, Math.round(len / 1.1));
        for (let i = 1; i <= steps; i++) {
          const d = (i / steps) * len;
          const px = x + fx * d;
          const pz = z + fz * d;
          this.later(i * 0.045, () => this.styleBurst(style, color, px, pz, 0.9, false, fx, fz));
        }
        this.cracks(x + fx * 0.8, z + fz * 0.8, 1.2, color);
        this.host.shake(0.4, 0.06);
        break;
      }
      case 'anello': {
        if (e.id === 'rintocco') this.bell(x, z, r, color);
        // muro di pietra: una corona di menhir esce dal terreno tutta attorno
        if (e.id === 'muro-pietra') this.spikes(x, z, r * 0.95, 14, '#9a8a72', '#3a2a1a', 0.32, 2.1);
        if (e.id === 'tempesta-lame') for (let k = 0; k < 3; k++) this.later(k * 0.12, () => this.crescent(x, z, Math.cos(k * 2.1), Math.sin(k * 2.1), r * 0.9, color, true));
        this.styleBurst(style, color, x, z, 1.6, true, fx, fz);
        this.shockWall(x, z, r, style === 'fulmine' ? '#fff6c0' : '#bfae92', 0.5);
        this.groundRing(x, z, r * 1.1, color, 0.55);
        this.host.ring(x, z, r, '#ffffff');
        const n = style === 'fulmine' ? 10 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const px = x + Math.cos(a) * r * 0.75;
          const pz = z + Math.sin(a) * r * 0.75;
          this.later(0.06 + i * 0.03, () => this.styleBurst(style, color, px, pz, 0.8, false, Math.cos(a), Math.sin(a)));
        }
        this.host.shake(0.5, 0.08);
        break;
      }
      case 'cono': {
        if (e.id === 'fendente-luna') {
          this.crescent(x, z, fx, fz, r, color, false);
          this.later(0.08, () => this.crescent(x, z, fx, fz, r * 0.8, '#ffffff', false));
        }
        this.fan(x, z, fx, fz, r, color);
        this.cone(x + fx * 0.5, 0.7, z + fz * 0.5, fx, fz, c, 60, r * 2);
        if (style === 'fuoco') for (let k = 0; k < 3; k++) this.later(k * 0.06, () => this.fire(x + fx * 0.6, z + fz * 0.6, fx, fz, 40));
        if (style === 'gelo') this.snow(x + fx * r * 0.5, z + fz * r * 0.5, r * 0.6, 50);
        for (let i = 1; i <= 3; i++) {
          const d = (i / 3) * r * 0.85;
          for (const side of [-1, 0, 1]) {
            const a = Math.atan2(fx, fz) + side * 0.42 * (i / 3);
            const px = x + Math.sin(a) * d;
            const pz = z + Math.cos(a) * d;
            this.later(i * 0.07, () => this.styleBurst(style, color, px, pz, 0.8, false, fx, fz));
          }
        }
        this.host.shake(0.45, 0.07);
        break;
      }
      case 'meteora':
      case 'grappolo':
        // il colpo vero arriva con la detonazione; qui il segno sul bersaglio e la mano che lancia
        this.magicCircleAt(e.tx, e.tz, e.shape === 'grappolo' ? 2.8 : r * 1.1, color, 0.55);
        this.cone(x, 1, z, fx, fz, c, 18, 5);
        if (e.id === 'pugno-tomba') this.later(0.5, () => this.stoneFist(e.tx, e.tz, r));
        if (e.id === 'prigione-ghiaccio') this.later(0.5, () => this.iceBlock(e.tx, e.tz, r));
        if (e.id === 'martello-giudizio') this.judgmentHammer(e.tx, e.tz, r, color);
        if (e.id === 'trappola-ghiaccio') this.later(0.5, () => this.iceSpikes(e.tx, e.tz, r, 14));
        break;
      case 'pioggia':
        this.vortex(e.tx, e.tz, r, e.t || 3, color, style);
        this.cone(x, 1, z, fx, fz, c, 16, 5);
        break;
      case 'raffica':
        this.sphereFlash(x + fx * 0.6, 0.9, z + fz * 0.6, 0.6, color, 0.15);
        this.cone(x + fx * 0.6, 0.9, z + fz * 0.6, fx, fz, c, 40, 8);
        this.styleBurst(style, color, x + fx * 0.6, z + fz * 0.6, 0.8, false, fx, fz);
        if (style === 'ombra') this.smoke(x, z, '#2a1f4a', 18);
        break;
      case 'catena':
        this.sphereFlash(x, 1, z, 0.7, color, 0.15);
        this.styleBurst(style, color, e.tx, e.tz, 1, false, fx, fz);
        break;
      case 'aura':
        this.auraFx(x, z, r, color, style, e.id);
        break;
      case 'evoca':
        this.styleBurst(style, color, x, z, 1.4, true, fx, fz);
        this.magicCircleAt(x, z, 2.4, color, 0.9);
        if (style === 'luna') this.moon(x, z, color);
        break;
      case 'scatto':
        this.dust(x, z, -fx, -fz, 26, 3);
        this.cracks(x, z, 0.9, color);
        this.styleBurst(style, color, x, z, 0.9, false, fx, fz);
        this.host.shake(0.25, 0.05);
        break;
      case 'balzo':
        this.dust(x, z, 0, 0, 30, 3);
        this.shockWall(x, z, 1.4, '#bfae92', 0.35);
        if (style === 'fuoco') for (let i = 0; i < 2; i++) this.later(i * 0.08, () => this.fire(x, z, 0, 0, 30));
        this.host.shake(0.25, 0.04);
        break;
    }
  }

  /** atterraggio, mina, meteora di una tecnica unica: esplosione con la firma dell'elemento */
  styleImpact(style: UniqueStyle, color: string, x: number, z: number, r: number) {
    this.groundBlast(x, z, r, color, r >= 2.2);
    this.styleBurst(style, color, x, z, r * 0.8, true, 0, 1);
  }

  /** la firma di ogni elemento: piccola (lungo linee e anelli) o grande (al centro) */
  private styleBurst(style: UniqueStyle, color: string, x: number, z: number, r: number, big: boolean, fx: number, fz: number) {
    const c = col(color);
    const h = this.host;
    switch (style) {
      case 'roccia':
        this.spikes(x, z, r, big ? 9 : 3, '#8a7d6c', '#3a2a1a', 0.22, big ? 1.5 : 1.1);
        this.dust(x, z, 0, 0, big ? 18 : 6, 2.5);
        if (big) this.cracks(x, z, r * 1.2, color);
        break;
      case 'gelo':
        this.iceSpikes(x, z, r, big ? 12 : 4);
        this.snow(x, z, r, big ? 34 : 10);
        break;
      case 'natura':
        this.spikes(x, z, r, big ? 12 : 4, '#4a3a20', '#3a6a1a', 0.1, big ? 1.4 : 1);
        this.petals(x, z, ['#7fd34e', '#ffb3e6', '#fff1a8'], big ? 30 : 8, 2.4);
        break;
      case 'fuoco':
        for (let i = 0; i < (big ? 26 : 9); i++) {
          const a = Math.random() * Math.PI * 2;
          const d = Math.random() * r * 0.6;
          const k = Math.random();
          h.emit({ x: x + Math.cos(a) * d, y: 0.15, z: z + Math.sin(a) * d, vx: Math.cos(a) * 0.8, vy: 2.5 + Math.random() * 3, vz: Math.sin(a) * 0.8, life: 0, max: 0.4 + Math.random() * 0.4, size: 0.1 + Math.random() * 0.1, color: col(k < 0.3 ? '#fff3b0' : k < 0.7 ? '#ff9a1f' : '#e2381b'), g: -2 });
        }
        if (big) this.scorch(x, z, r);
        this.sphereFlash(x, 0.4, z, r * 0.6, '#ff9a1f', 0.25);
        break;
      case 'fulmine': {
        const n = big ? 3 : 1;
        for (let i = 0; i < n; i++) {
          const bx = x + (Math.random() - 0.5) * r;
          const bz = z + (Math.random() - 0.5) * r;
          this.skyBolt(bx, bz, color);
        }
        this.spray(x, 0.3, z, col('#ffffff'), big ? 20 : 8, 5, 10);
        h.ring(x, z, r * 0.8, '#fff6c0');
        break;
      }
      case 'sangue':
        this.spray(x, 0.6, z, col('#c1121f'), big ? 40 : 12, 5, 12);
        this.spray(x, 0.6, z, col('#ff3355'), big ? 16 : 5, 6, 12);
        if (big) this.spiral(x, z, col('#ff3355'), 30, 1.1);
        break;
      case 'vuoto':
        this.implode(x, z, r, color);
        break;
      case 'sacro':
        this.rays(x, z, c, big ? 10 : 3, r);
        if (big) this.spiral(x, z, col('#fff1a8'), 30, 1);
        this.sphereFlash(x, 0.8, z, r * 0.5, '#fff6d0', 0.2);
        break;
      case 'ombra':
        this.smoke(x, z, '#2a1f4a', big ? 30 : 10);
        this.spray(x, 0.8, z, c, big ? 16 : 6, 3, 2);
        break;
      case 'veleno':
        this.smoke(x, z, '#4a7a2a', big ? 26 : 9);
        for (let i = 0; i < (big ? 14 : 5); i++) h.emit({ x: x + (Math.random() - 0.5) * r, y: 0.1, z: z + (Math.random() - 0.5) * r, vx: 0, vy: 0.8 + Math.random(), vz: 0, life: 0, max: 0.9, size: 0.06 + Math.random() * 0.05, color: col('#b6ff5a'), g: -0.4 });
        break;
      case 'vento':
        this.spiral(x, z, col('#ffffff'), big ? 30 : 10, r * 0.8);
        this.dust(x, z, fx, fz, big ? 16 : 6, 3);
        break;
      case 'acciaio':
        this.spray(x, 0.8, z, col('#e8f0ff'), big ? 30 : 12, 6, 10);
        this.shards(x, 0.8, z, fx, fz, color, big ? 10 : 4);
        break;
      case 'ossa':
        this.bones(x, z, big ? 12 : 4);
        this.smoke(x, z, '#5a8a4a', big ? 18 : 6);
        break;
      case 'luna':
      case 'spettro':
        this.spiral(x, z, c, big ? 26 : 8, r * 0.7);
        this.spray(x, 0.8, z, col('#ffffff'), big ? 14 : 5, 3, 2);
        if (big) h.column(x, z, color);
        break;
      case 'acqua':
        this.splash(x, z, r, big, color);
        break;
      case 'suono':
        this.notes(x, z, big ? 10 : 3, color, r);
        this.soundRings(x, z, r * (big ? 1.2 : 0.7), color, big ? 3 : 1);
        break;
      case 'stelle':
        this.stars(x, z, r, big ? 9 : 3, color);
        if (big) this.rays(x, z, c, 6, r * 0.8);
        break;
      case 'sabbia':
        this.sand(x, z, r, big ? 46 : 14, fx, fz);
        if (big) this.cracks(x, z, r, '#e8b060');
        break;
    }
  }

  /** guglie che spuntano dal suolo (roccia, rovi): salgono di scatto, restano un attimo, rientrano */
  private spikes(x: number, z: number, r: number, n: number, colA: string, colB: string, w: number, hgt: number) {
    const mat = new THREE.MeshStandardMaterial({ color: colA, emissive: colB, emissiveIntensity: 0.25, roughness: 0.9, flatShading: true });
    mat.userData.steady = true;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const d = n <= 3 ? Math.random() * r * 0.5 : r * (0.3 + Math.random() * 0.7);
      const m = new THREE.Mesh(spireGeo(w + Math.random() * w, hgt * (0.7 + Math.random() * 0.6)), i ? mat.clone() : mat);
      m.position.set(x + Math.cos(a) * d, 0, z + Math.sin(a) * d);
      m.rotation.set((Math.random() - 0.5) * 0.6, Math.random() * 3, (Math.random() - 0.5) * 0.6);
      m.castShadow = true;
      this.host.scene.add(m);
      const delay = Math.random() * 0.08;
      this.fades.push({ obj: m, t: 0, max: 1.1 + delay, fn: (o, k) => {
        const t = k * (1.1 + delay) - delay;
        const up = t < 0 ? 0 : t < 0.12 ? backOut(t / 0.12, 1.8) : t < 0.8 ? 1 : 1 - (t - 0.8) / 0.3;
        o.scale.set(1, Math.max(0.01, up), 1);
        o.position.y = -0.05;
      } });
    }
  }

  /** fulmine che cade dal cielo e colpisce un punto */
  private skyBolt(x: number, z: number, color: string) {
    const top = new THREE.Vector3(x + (Math.random() - 0.5) * 2.2, 9, z + (Math.random() - 0.5) * 2.2);
    this.lightning(top, new THREE.Vector3(x, 0, z), color, { width: 1, branches: 5, ground: true });
  }

  /**
   * Fulmine vero: un canale frastagliato con spessore (nucleo bianco, alone colorato, foschia),
   * rami che si staccano e si biforcano, bagliori sui gomiti, due "colpi" che si alternano
   * come un fulmine che ricade sullo stesso punto. A terra: lampo, scintille che rimbalzano,
   * bruciatura, onda di polvere e una luce che illumina la scena.
   */
  lightning(from: THREE.Vector3, to: THREE.Vector3, color: string, o: { width?: number; branches?: number; ground?: boolean } = {}) {
    const w = o.width ?? 1;
    const len = from.distanceTo(to);
    const g = new THREE.Group();
    const strikes: THREE.Group[] = [];
    // due varianti del canale: si alternano nei primi istanti (ricaduta del fulmine)
    for (let v = 0; v < 2; v++) {
      const sg = new THREE.Group();
      const main = jaggedPath(from, to, Math.max(6, Math.round(len * 2.2)), len * 0.09);
      addChannel(sg, main, 0.05 * w, color);
      const nb = o.branches ?? Math.round(2 + len * 0.4);
      for (let i = 0; i < nb; i++) {
        const at = 1 + Math.floor(Math.random() * (main.length - 3));
        const p = main[at];
        const dir = new THREE.Vector3().subVectors(main[at + 1], p).normalize();
        dir.add(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.6) * 0.8, (Math.random() - 0.5) * 1.6)).normalize();
        const bl = len * (0.18 + Math.random() * 0.22);
        const end = p.clone().addScaledVector(dir, bl);
        end.y = Math.max(0.15, end.y);
        const br = jaggedPath(p, end, 5, bl * 0.14);
        addChannel(sg, br, 0.026 * w, color);
        // un ramo su due si biforca ancora
        if (Math.random() < 0.5) {
          const q = br[2];
          const d2 = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.4, -0.2, (Math.random() - 0.5) * 1.4)).normalize();
          const e2 = q.clone().addScaledVector(d2, bl * 0.5);
          e2.y = Math.max(0.12, e2.y);
          addChannel(sg, jaggedPath(q, e2, 4, bl * 0.1), 0.016 * w, color);
        }
      }
      // bagliori sui gomiti del canale principale
      for (let i = 1; i < main.length - 1; i += 2) {
        const sp = glowSprite(glowTex(), color, 0.5 * w + Math.random() * 0.3, 0.8);
        sp.position.copy(main[i]);
        sg.add(sp);
      }
      sg.visible = v === 0;
      g.add(sg);
      strikes.push(sg);
    }
    // alone attorno a tutto il fulmine
    const halo = glowSprite(glowTex(), color, len * 0.55, 0.35);
    halo.position.lerpVectors(from, to, 0.5);
    g.add(halo);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 1.0, fn: (_o, k) => {
      if (k < 0.45) {
        // sfarfallio e ricaduta: le due varianti si alternano, l'intensità salta
        const which = Math.random() < 0.5 ? 0 : 1;
        strikes[0].visible = which === 0;
        strikes[1].visible = which === 1;
        setOp(g, 0.55 + Math.random() * 0.45);
      } else {
        strikes[0].visible = true;
        strikes[1].visible = false;
        setOp(g, (1 - (k - 0.45) / 0.55) ** 1.5);
      }
    } });
    // lampo della scena
    this.light.color.set(color);
    this.light.position.set(to.x, 2.5, to.z);
    this.light.distance = 10 + len;
    this.lightPeak = Math.max(this.lightPeak * (1 - this.lightT), 55);
    this.lightT = 0;
    if (!o.ground) {
      this.sphereFlash(to.x, to.y, to.z, 0.45 * w, color, 0.18);
      return;
    }
    // impatto a terra: lampo bianco, stella, bruciatura, polvere, scintille che rimbalzano
    this.sphereFlash(to.x, 0.35, to.z, 0.9 * w, '#ffffff', 0.16);
    this.sphereFlash(to.x, 0.25, to.z, 1.3 * w, color, 0.35);
    this.scorch(to.x, to.z, 1.1 * w);
    this.shockWall(to.x, to.z, 1.6 * w, color, 0.45);
    const c = col(color);
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 4.5;
      this.host.emit({ x: to.x, y: 0.15, z: to.z, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 5, vz: Math.sin(a) * sp, life: 0, max: 0.35 + Math.random() * 0.45, size: 0.03 + Math.random() * 0.04, color: i % 3 ? c : WHITE, g: 14 });
    }
    // archi residui che strisciano a terra attorno al punto colpito
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.6 + Math.random() * 0.8;
      this.later(0.05 + i * 0.06, () => this.spark(to.x, 0.08, to.z, to.x + Math.cos(a) * r, 0.05, to.z + Math.sin(a) * r, c));
    }
    this.host.shake(0.28 * w, 0.03);
  }

  /**
   * Fascio di energia: fili di luce che scorrono lungo il raggio, nucleo bianco che pulsa,
   * bagliore all'uscita e scintille che schizzano via lungo tutto il percorso.
   */
  private beam(x: number, z: number, fx: number, fz: number, len: number, color: string, style: UniqueStyle) {
    const g = new THREE.Group();
    const thick = style === 'roccia' ? 0.22 : 0.34;
    const outer = new THREE.Mesh(columnGeo(thick, thick * 1.35, len), glowMat(energyTex(), color, 1, { vertexColors: true }));
    const core = new THREE.Mesh(columnGeo(thick * 0.35, thick * 0.5, len), glowMat(energyTex(), '#ffffff', 1, { vertexColors: true }));
    for (const m of [outer, core]) {
      m.rotation.x = Math.PI / 2;
      m.position.z = len / 2;
      g.add(m);
    }
    // bagliore a stella dove nasce il raggio
    const tip = glowSprite(flareTex(), color, thick * 7, 1);
    const tipCore = glowSprite(glowTex(), '#ffffff', thick * 3, 1);
    g.add(tip, tipCore);
    g.position.set(x, style === 'roccia' ? 0.25 : 0.85, z);
    g.rotation.y = Math.atan2(fx, fz);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 0.6, fn: (o, k) => {
      // si allunga di scatto, poi si assottiglia e sparisce
      const grow = easeOutCubic(Math.min(1, k * 6));
      o.scale.set(1 - k * 0.8, 1 - k * 0.8, Math.max(0.01, grow));
      outer.rotation.y += 0.3;
      tip.material.rotation += 0.2;
      tip.scale.setScalar(thick * 7 * (1 + Math.sin(k * 40) * 0.2));
      setOp(o, k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7);
    } });
    // scintille che corrono lungo il fascio e schizzano di lato
    const c = col(color);
    const sx = -fz;
    const sz = fx;
    for (let i = 0; i < 26; i++) {
      const d = Math.random() * len;
      const side = (Math.random() - 0.5) * 4;
      this.host.emit({ x: x + fx * d, y: g.position.y, z: z + fz * d, vx: fx * 6 + sx * side, vy: (Math.random() - 0.3) * 3, vz: fz * 6 + sz * side, life: 0, max: 0.25 + Math.random() * 0.3, size: 0.035 + Math.random() * 0.04, color: i % 3 ? c : WHITE, g: 2 });
    }
    if (style === 'fulmine') {
      // scariche che saltano attorno al raggio
      for (let i = 0; i < 6; i++) {
        const d = Math.random() * len;
        const a = x + fx * d;
        const b = z + fz * d;
        this.spark(a, 0.85, b, a + (Math.random() - 0.5) * 1.6, 0.2 + Math.random() * 1.4, b + (Math.random() - 0.5) * 1.6, col(color));
      }
    }
  }

  /** getto a ventaglio: lingue di luce che partono dall'eroe, fronte sfrangiato, braci nel cono */
  private fan(x: number, z: number, fx: number, fz: number, r: number, color: string) {
    const half = 1.05;
    const geo = arcGeometry(half * 2, 0.02, 32);
    // arcGeometry mette u lungo l'arco e v dal centro al bordo: è proprio come è disegnata fanTex
    const m = new THREE.Mesh(geo, glowMat(fanTex(), color, 1));
    // dopo la rotazione su x l'asse y locale punta verso -z: l'angolo va preso con z invertita
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(-fz, fx));
    m.position.set(x, 0.07, z);
    this.host.scene.add(m);
    const edge = new THREE.Mesh(geo, glowMat(fanTex(), '#ffffff', 0.55));
    edge.rotation.copy(m.rotation);
    edge.position.set(x, 0.075, z);
    this.host.scene.add(edge);
    for (const o of [m, edge]) {
      this.fades.push({ obj: o, t: 0, max: 0.55, fn: (ob, k) => {
        ob.scale.setScalar(Math.max(0.01, r * easeOutCubic(Math.min(1, k * 3))));
        setOp(ob, (ob === edge ? 0.55 : 1) * (k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6));
      } });
    }
    this.cone(x + fx * 0.3, 0.5, z + fz * 0.3, fx, fz, col(color), 26, r * 2.4);
  }

  /** cerchio magico a terra (segno sul bersaglio o sotto l'eroe) */
  private magicCircleAt(x: number, z: number, r: number, color: string, max: number) {
    this.host.magicCircle(x, z, r, color, max);
  }

  /** vortice che resta sul bersaglio: anelli che girano, particelle risucchiate; il vuoto ha un nucleo nero */
  private vortex(x: number, z: number, r: number, t: number, color: string, style: UniqueStyle) {
    const g = new THREE.Group();
    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      // bracci del vortice: scie di vento a spirale che girano sempre più strette
      const ring = new THREE.Mesh(arcGeometry(Math.PI * 1.4, 0.7, 40, i * 2.1), glowMat(arcTex(), i === 1 ? '#ffffff' : color, 0.9));
      ring.rotation.x = -Math.PI / 2;
      ring.scale.setScalar(r * (0.45 + i * 0.25));
      ring.position.y = 0.06 + i * 0.01;
      g.add(ring);
      rings.push(ring);
    }
    let core: THREE.Mesh | null = null;
    let disk: THREE.Mesh | null = null;
    if (style === 'acqua' || style === 'sabbia') {
      // gorgo d'acqua o colonna di sabbia: una tromba che gira, più larga in alto, con la texture che scorre
      const tex = waveTex().clone();
      tex.needsUpdate = true;
      tex.repeat.set(3, 1);
      const funnel = new THREE.Mesh(columnGeo(r * (style === 'sabbia' ? 0.8 : 0.6), r * 0.15, style === 'sabbia' ? 3.2 : 1.1), glowMat(tex, style === 'sabbia' ? '#e8c890' : color, style === 'sabbia' ? 0.7 : 0.45, { vertexColors: true }));
      funnel.userData.tex = tex;
      funnel.position.y = style === 'sabbia' ? 1.6 : 0.4;
      if (style === 'acqua') funnel.scale.y = -1;
      g.add(funnel);
      core = funnel;
      const pool = new THREE.Mesh(discGeo(), glowMat(shockTex(), style === 'sabbia' ? '#c8a070' : '#1a6a9a', 0.8));
      pool.scale.setScalar(r * 1.1);
      pool.position.y = 0.05;
      g.add(pool);
    } else if (style === 'stelle') {
      // pezzo di cielo notturno sul terreno: buio morbido con dentro le stelle
      const sky = glowSprite(glowTex(), '#0a1030', r * 2.6, 0.9);
      sky.material.blending = THREE.NormalBlending;
      sky.position.y = 0.1;
      g.add(sky);
    } else if (style === 'vuoto') {
      // buco nero: ombra morbida al centro, disco di luce sfrangiato che gli gira attorno
      const dark = new THREE.SpriteMaterial({ map: glowTex(), color: '#000000', transparent: true, depthWrite: false });
      dark.userData.steady = true;
      const hole = new THREE.Sprite(dark);
      hole.scale.setScalar(1.8);
      core = hole as unknown as THREE.Mesh;
      core.position.y = 1.1;
      disk = new THREE.Mesh(discGeo(), glowMat(shockTex(), color, 1));
      disk.scale.setScalar(1.4);
      disk.position.y = 1.1;
      disk.rotation.x = 0.5;
      g.add(disk, core);
    } else if (style === 'sangue') {
      const pool = new THREE.Mesh(discGeo(), new THREE.MeshBasicMaterial({ map: puffTex(), color: '#7a0010', transparent: true, opacity: 1, depthWrite: false }));
      (pool.material as THREE.MeshBasicMaterial).userData = { base: 1, steady: true };
      pool.scale.setScalar(r * 1.1);
      pool.position.y = 0.045;
      g.add(pool);
    } else if (style === 'luna') {
      // la rete d'argento: fili incrociati
      for (let i = -3; i <= 3; i++)
        for (const rot of [0, Math.PI / 2]) {
          const line = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, 0.16), glowMat(glowTex(), '#e8f0ff', 0.9));
          line.rotation.set(-Math.PI / 2, 0, rot);
          if (rot) line.position.x = (i / 3) * r * 0.8;
          else line.position.z = (i / 3) * r * 0.8;
          line.position.y = 0.08;
          g.add(line);
        }
    }
    g.position.set(x, 0, z);
    g.scale.setScalar(0.01);
    this.host.scene.add(g);
    const c = col(color);
    let em = 0;
    this.fades.push({ obj: g, t: 0, max: t + 0.4, fn: (o, k, dt) => {
      const tt = k * (t + 0.4);
      const open = backOut(Math.min(1, tt / 0.3), 1.5);
      const close = tt > t ? 1 - (tt - t) / 0.4 : 1;
      o.scale.setScalar(Math.max(0.01, open * close));
      rings.forEach((rg, i) => (rg.rotation.z += dt * (3 + i * 1.5) * (i % 2 ? -1 : 1)));
      if (core && disk) {
        disk.rotation.y += dt * 4;
        core.scale.setScalar(1.8 * (1 + Math.sin(tt * 12) * 0.08));
      } else if (core?.userData.tex) {
        core.rotation.y += dt * 6;
        (core.userData.tex as THREE.Texture).offset.x += dt * 1.5;
        (core.userData.tex as THREE.Texture).offset.y -= dt * 0.8;
        if (k >= 1) (core.userData.tex as THREE.Texture).dispose();
      }
      // particelle che spiraleggiano verso il centro
      em += dt;
      while (em > 0.02 && tt < t) {
        em -= 0.02;
        const a = Math.random() * Math.PI * 2;
        const d = r * (0.9 + Math.random() * 0.5);
        const px = x + Math.cos(a) * d;
        const pz = z + Math.sin(a) * d;
        const tang = a + Math.PI / 2;
        this.host.emit({ x: px, y: 0.2 + Math.random() * 1.4, z: pz, vx: (x - px) * 1.8 + Math.cos(tang) * 2, vy: style === 'vuoto' ? 0.8 : 0.2, vz: (z - pz) * 1.8 + Math.sin(tang) * 2, life: 0, max: 0.45, size: 0.05 + Math.random() * 0.05, color: Math.random() < 0.3 ? col('#ffffff') : c, g: 0 });
        if (style === 'sabbia') {
          // tempesta: granelli e sbuffi di sabbia che salgono a spirale fino in alto
          const sa = Math.random() * Math.PI * 2;
          const sd = Math.random() * r;
          const k = Math.random();
          this.host.emit({ x: x + Math.cos(sa) * sd, y: 0.1 + Math.random() * 2.6, z: z + Math.sin(sa) * sd, vx: -Math.sin(sa) * 4, vy: 0.8 + Math.random(), vz: Math.cos(sa) * 4, life: 0, max: 0.6, size: k < 0.3 ? 0.18 + Math.random() * 0.14 : 0.04, color: col(k < 0.3 ? '#c8a070' : k < 0.7 ? '#e8c890' : '#fff0c8'), g: k < 0.3 ? -0.2 : 0.4 });
        } else if (style === 'acqua') {
          const sa = Math.random() * Math.PI * 2;
          this.host.emit({ x: x + Math.cos(sa) * r * 0.9, y: 0.15, z: z + Math.sin(sa) * r * 0.9, vx: -Math.sin(sa) * 3 + (x - px) * 0.6, vy: 1.5 + Math.random() * 2, vz: Math.cos(sa) * 3 + (z - pz) * 0.6, life: 0, max: 0.5, size: 0.05 + Math.random() * 0.04, color: col(Math.random() < 0.4 ? '#ffffff' : '#7ad8ff'), g: 6 });
        } else if (style === 'stelle' && Math.random() < 0.35) {
          // stelle che cadono dentro il pezzo di cielo
          this.stars(x + (Math.random() - 0.5) * r * 1.6, z + (Math.random() - 0.5) * r * 1.6, 0.4, 1, color);
        }
      }
      setOp(o, close);
    } });
    if (style === 'vuoto') this.later(t, () => this.implode(x, z, r * 1.2, color));
  }

  /** il vuoto: una sfera nera che si gonfia, anelli che si stringono verso il centro, poi un lampo */
  private implode(x: number, z: number, r: number, color: string) {
    const darkM = new THREE.SpriteMaterial({ map: glowTex(), color: '#000000', transparent: true, depthWrite: false });
    darkM.userData.steady = true;
    const ball = new THREE.Sprite(darkM);
    ball.position.set(x, 0.9, z);
    this.host.scene.add(ball);
    this.fades.push({ obj: ball, t: 0, max: 0.5, fn: (o, k) => {
      o.scale.setScalar(Math.max(0.01, r * 1.3 * Math.sin(Math.min(1, k * 1.2) * Math.PI)));
    } });
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(discGeo(), glowMat(shockTex(), i ? color : '#ffffff', 1));
      ring.position.set(x, 0.1 + i * 0.3, z);
      this.host.scene.add(ring);
      this.fades.push({ obj: ring, t: 0, max: 0.45 + i * 0.08, fn: (o, k) => {
        o.scale.setScalar(Math.max(0.01, r * 1.4 * (1 - easeOutCubic(k))));
        setOp(o, 0.9 * Math.sin(k * Math.PI));
      } });
    }
    this.later(0.42, () => {
      this.sphereFlash(x, 0.9, z, r * 0.8, color, 0.3);
      this.spray(x, 0.9, z, col('#ffffff'), 30, 7, 2);
      this.spray(x, 0.9, z, col(color), 30, 5, 2);
      this.host.ring(x, z, r * 1.2, color);
      this.host.shake(0.35, 0.05);
    });
  }

  /** campana di luce che scende dal cielo, oscilla e suona: anelli di suono che si allargano */
  private bell(x: number, z: number, r: number, color: string) {
    const g = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: '#c9a227', emissive: color, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.35, flatShading: true, transparent: true });
    gold.userData.steady = true;
    gold.side = THREE.DoubleSide;
    // campana fusa: labbro spesso, gola che si apre, fasce in rilievo, corona con i quattro manici
    const body = new THREE.Mesh(
      mergeGeometries([
        loft([{ p: [0, -0.84, 0], w: 1.02 }, { p: [0, -0.8, 0], w: 1.16 }, { p: [0, -0.68, 0], w: 1.12 }, { p: [0, -0.5, 0], w: 0.94 }, { p: [0, -0.46, 0], w: 0.97 }, { p: [0, -0.38, 0], w: 0.93 }, { p: [0, -0.34, 0], w: 0.86 }, { p: [0, 0.1, 0], w: 0.68 }, { p: [0, 0.48, 0], w: 0.6 }, { p: [0, 0.52, 0], w: 0.64 }, { p: [0, 0.6, 0], w: 0.62 }, { p: [0, 0.66, 0], w: 0.54 }, { p: [0, 0.88, 0], w: 0.36 }, { p: [0, 0.98, 0], w: 0.14 }], '#ffffff', { seg: 18, a: null, b: 0.03 }),
        ...[0, 1].map((i) => { const c = Math.cos(i * 1.57), q = Math.sin(i * 1.57); return loft(curve([[-0.24 * c, 0.9, -0.24 * q], [-0.2 * c, 1.2, -0.2 * q], [0, 1.32, 0], [0.2 * c, 1.2, 0.2 * q], [0.24 * c, 0.9, 0.24 * q]], 10).map((p) => ({ p, w: 0.06 })), '#ffffff', { seg: 6, side: [q, 0, c] }); }),
      ])!,
      gold,
    );
    const clapper = new THREE.Mesh(loft([{ p: [0, 0.5, 0], w: 0.03 }, { p: [0, -0.3, 0], w: 0.045 }, { p: [0, -0.42, 0], w: 0.15 }, { p: [0, -0.58, 0], w: 0.2 }, { p: [0, -0.76, 0], w: 0.11 }], '#ffffff', { seg: 9 }), gold);
    clapper.position.y = -0.18;
    g.add(body, clapper);
    g.position.set(x, 7, z);
    this.host.scene.add(g);
    let rang = false;
    this.fades.push({ obj: g, t: 0, max: 1.5, fn: (o, k) => {
      const t = k * 1.5;
      // scende in fretta, si ferma sopra l'eroe con un rimbalzo, oscilla mentre suona, poi svanisce verso l'alto
      if (t < 0.25) o.position.y = 7 - easeOutQuad(t / 0.25) * 4.4;
      else o.position.y = 2.6 + Math.sin((t - 0.25) * 10) * 0.08 * Math.max(0, 1 - (t - 0.25) * 1.5);
      o.rotation.z = t > 0.25 ? Math.sin((t - 0.25) * 14) * 0.35 * Math.max(0, 1 - (t - 0.25)) : 0;
      if (!rang && t > 0.28) {
        rang = true;
        for (let i = 0; i < 4; i++) {
          this.later(i * 0.13, () => {
            const ring = new THREE.Mesh(discGeo(), glowMat(shockTex(), i % 2 ? '#ffffff' : color, 1));
            ring.position.set(x, 2.2 - i * 0.5, z);
            this.host.scene.add(ring);
            this.fades.push({ obj: ring, t: 0, max: 0.6, fn: (ob, kk) => {
              ob.scale.setScalar(0.8 + easeOutCubic(kk) * r * 1.2);
              ob.position.y = Math.max(0.15, 2.2 - i * 0.5 - kk * 1.5);
              setOp(ob, 0.9 * (1 - kk));
            } });
            this.host.ring(x, z, r * (0.6 + i * 0.15), color);
          });
        }
      }
      gold.opacity = t > 1.1 ? 1 - (t - 1.1) / 0.4 : 1;
    } });
  }

  /** pugno di pietra gigante che esce dal suolo e ricade */
  private stoneFist(x: number, z: number, r: number) {
    // un pugno di roccia viva: spuntoni storti che erompono insieme, con vene di lava accese
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: '#7a6e60', roughness: 0.95, flatShading: true, emissive: '#ff7a2a', emissiveIntensity: 0.12 });
    mat.userData.steady = true;
    const lavaMat = new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.8, flatShading: true, emissive: '#ff6a10', emissiveIntensity: 1.4 });
    lavaMat.userData.steady = true;
    const spires = 7;
    for (let i = 0; i < spires; i++) {
      const center = i === 0;
      const a = (i / (spires - 1)) * Math.PI * 2;
      const d = center ? 0 : 0.45 + Math.random() * 0.25;
      const h = center ? 2.6 : 1.2 + Math.random() * 1.1;
      const w = center ? 0.7 : 0.32 + Math.random() * 0.2;
      const rock = new THREE.Mesh(jaggedGeo(0.45), i % 3 === 2 ? lavaMat : mat);
      rock.scale.set(w, h / 2, w * (0.8 + Math.random() * 0.4));
      rock.position.set(Math.cos(a) * d, h / 2 - 0.2, Math.sin(a) * d);
      rock.rotation.set(Math.sin(a) * d * 0.7, Math.random() * 3, -Math.cos(a) * d * 0.7);
      g.add(rock);
    }
    g.scale.setScalar(r / 2);
    g.position.set(x, -3, z);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 1.3, fn: (o, k) => {
      const t = k * 1.3;
      o.position.y = t < 0.15 ? -3 + backOut(t / 0.15, 1.4) * 3 : t < 0.9 ? Math.sin((t - 0.15) * 8) * 0.04 : -(t - 0.9) * 7;
      lavaMat.emissiveIntensity = 1.4 * (1 - k * 0.6) + Math.sin(t * 20) * 0.2;
    } });
    this.spray(x, 0.3, z, col('#8a7d6c'), 30, 6, 12);
    this.spray(x, 0.6, z, col('#ff9a3d'), 18, 5, 8);
    this.dust(x, z, 0, 0, 24, 3.5);
  }

  /** gabbia di cristalli di ghiaccio che spunta attorno al bersaglio, resta e si frantuma */
  private iceBlock(x: number, z: number, r: number) {
    const mat = new THREE.MeshStandardMaterial({ color: '#cdeeff', emissive: '#5ab4ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.8, roughness: 0.15, metalness: 0.1, flatShading: true });
    mat.userData.steady = true;
    const g = new THREE.Group();
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const d = r * (0.25 + Math.random() * 0.25);
      const h = 0.9 + Math.random() * 1.2;
      const cr = new THREE.Mesh(jaggedGeo(0.3), mat);
      cr.scale.set(0.16 + Math.random() * 0.1, h / 2, 0.16 + Math.random() * 0.1);
      cr.position.set(Math.cos(a) * d, h / 2 - 0.1, Math.sin(a) * d);
      // i cristalli si piegano verso il centro, come una gabbia che si chiude
      cr.rotation.set(-Math.sin(a) * 0.35, Math.random() * 3, Math.cos(a) * 0.35);
      g.add(cr);
    }
    const heart = glowSprite(glowTex(), '#9fd8ff', r * 1.4, 0.6);
    heart.position.y = 0.8;
    g.add(heart);
    g.position.set(x, 0, z);
    g.scale.set(1, 0.01, 1);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 2.4, fn: (o, k) => {
      const t = k * 2.4;
      o.scale.set(1, Math.max(0.01, t < 0.14 ? backOut(t / 0.14, 1.6) : 1), 1);
      mat.opacity = t > 2.1 ? 0.8 * (1 - (t - 2.1) / 0.3) : 0.8;
      heart.material.opacity = (0.45 + Math.sin(t * 6) * 0.15) * (t > 2.1 ? 1 - (t - 2.1) / 0.3 : 1);
    } });
    this.snow(x, z, r, 16);
    this.later(2.1, () => {
      this.shards(x, 1, z, 0, 1, '#bde0fe', 18);
      this.snow(x, z, r, 30);
    });
  }

  /**
   * mezzaluna di luce che spazza davanti all'eroe (o gli gira attorno): parte stretta, si apre
   * con un'accelerazione e lascia una scia, poi si dissolve — anticipazione, colpo, coda.
   */
  private crescent(x: number, z: number, fx: number, fz: number, r: number, color: string, spin: boolean) {
    const g = new THREE.Group();
    const geo = arcGeometry(2.4, 0.62, 40, -1.2);
    const blade = new THREE.Mesh(geo, glowMat(arcTex(), color, 1));
    const core = new THREE.Mesh(geo, glowMat(arcTex(), '#ffffff', 0.4));
    core.scale.set(1.02, 1.02, 1);
    core.position.z = 0.01;
    g.add(blade, core);
    g.rotation.set(-Math.PI / 2, 0, Math.atan2(-fz, fx));
    g.position.set(x, 0.8, z);
    this.host.scene.add(g);
    const base = g.rotation.z;
    this.fades.push({ obj: g, t: 0, max: 0.55, fn: (o, k) => {
      const e = easeOutCubic(Math.min(1, k * 2.4));
      o.scale.setScalar(Math.max(0.01, r * (0.35 + 0.65 * e)));
      o.rotation.z = base + (spin ? k * Math.PI * 3 : (e - 0.5) * 1.1);
      o.position.y = 0.8 + Math.sin(k * Math.PI) * 0.2;
      setOp(o, k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5);
    } });
    for (let i = 0; i < 16; i++) {
      const a = Math.atan2(fz, fx) + (Math.random() - 0.5) * 2.2;
      const d = r * (0.6 + Math.random() * 0.4);
      this.host.emit({ x: x + Math.cos(a) * d, y: 0.8, z: z + Math.sin(a) * d, vx: Math.cos(a) * 2.5, vy: 0.8 + Math.random(), vz: Math.sin(a) * 2.5, life: 0, max: 0.4 + Math.random() * 0.3, size: 0.07 + Math.random() * 0.05, color: col(i % 3 ? color : '#ffffff'), g: -1 });
    }
  }

  /**
   * martello del giudizio: un martello d'oro enorme compare in cielo sopra il bersaglio, si alza
   * un attimo (anticipazione), poi cade in picchiata e schianta il suolo quando arriva il danno.
   */
  private judgmentHammer(x: number, z: number, r: number, color: string) {
    const gold = new THREE.MeshStandardMaterial({ color: '#c98f2e', emissive: '#ffb83a', emissiveIntensity: 0.22, metalness: 0.7, roughness: 0.35, flatShading: true });
    gold.userData.steady = true;
    const g = new THREE.Group();
    // testa del martello di profilo: facce svasate, smussate, con le punte che si allargano
    const prof = new THREE.Shape();
    prof.moveTo(-0.6, -0.36);
    prof.lineTo(-0.42, -0.26);
    prof.lineTo(0.42, -0.26);
    prof.lineTo(0.6, -0.36);
    prof.lineTo(0.6, 0.36);
    prof.lineTo(0.42, 0.26);
    prof.lineTo(-0.42, 0.26);
    prof.lineTo(-0.6, 0.36);
    prof.closePath();
    const headGeo = new THREE.ExtrudeGeometry(prof, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
    headGeo.translate(0, 0, -0.22);
    const head = new THREE.Mesh(headGeo, gold);
    // fascia di rune accese al centro della testa
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10, 1, true), glowMat(runeTex(), '#fff1a8', 1));
    band.rotation.z = Math.PI / 2;
    const handle = new THREE.Mesh(loft(Array.from({ length: 13 }, (_, i) => ({ p: [0, 0.25 + i * 0.125, 0] as const, w: i > 2 && i < 10 ? (i % 2 ? 0.075 : 0.058) : 0.09 - (i > 9 ? 0.01 : 0) })), '#ffffff', { seg: 8 }), gold);
    const pommel = new THREE.Mesh(jaggedGeo(0.15), gold);
    pommel.scale.setScalar(0.13);
    pommel.position.y = 1.78;
    const glow = glowSprite(glowTex(), '#fff6c0', 2.2, 0.6);
    const flare = glowSprite(flareTex(), '#ffe9a0', 2.6, 0.8);
    g.add(head, band, handle, pommel, glow, flare);
    g.position.set(x, 3.4, z);
    this.host.scene.add(g);
    this.host.column(x, z, color);
    const T = 0.5;
    this.fades.push({ obj: g, t: 0, max: T + 0.5, fn: (o, k) => {
      const t = k * (T + 0.5);
      if (t < 0.18) {
        // si solleva e si carica all'indietro
        const a = t / 0.18;
        o.position.y = 3.4 + easeOutCubic(a) * 0.7;
        o.rotation.z = -0.9 * easeOutCubic(a);
      } else if (t < T) {
        // picchiata: accelera fino a terra ruotando in avanti
        const a = (t - 0.18) / (T - 0.18);
        o.position.y = Math.max(0.3, 4.1 - a * a * 4.1);
        o.rotation.z = -0.9 + a * a * 0.9;
      } else {
        o.position.y = 0.3;
        o.rotation.z = 0;
        o.scale.set(1.1, 0.88, 1.1);
        setOp(o, 1 - (t - T) / 0.5);
      }
      glow.scale.setScalar(2.2 * (1 + Math.sin(t * 30) * 0.08));
      flare.material.rotation = t * 3;
      // scia di scintille dorate mentre piomba
      if (t > 0.18 && t < T) this.host.emit({ x: x + (Math.random() - 0.5) * 0.6, y: o.position.y + 0.3, z: z + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5), vy: 3, vz: (Math.random() - 0.5), life: 0, max: 0.4, size: 0.05, color: col('#ffe28a'), g: 0 });
    } });
    this.later(T - 0.04, () => {
      this.rays(x, z, col('#fff1a8'), 12, r * 1.4);
      this.cracks(x, z, r * 1.3, color);
      this.shockWall(x, z, r * 1.4, '#fff6c0', 0.5);
      this.dust(x, z, 0, 0, 26, 3.5);
      this.host.shake(0.7, 0.12);
    });
  }

  /** luna piena che sorge dietro l'evocatrice, con l'alone che respira e polvere di stelle */
  private moon(x: number, z: number, color: string) {
    const g = new THREE.Group();
    const m = glowSprite(moonTex(), '#ffffff', 2.8, 1);
    m.material.blending = THREE.NormalBlending;
    const halo = glowSprite(glowTex(), color, 4.4, 0.55);
    g.add(halo, m);
    g.position.set(x, 1, z - 1.5);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 1.6, fn: (o, k) => {
      o.position.y = 1 + easeOutCubic(Math.min(1, k * 2)) * 2.6;
      halo.scale.setScalar(4.4 * (1 + Math.sin(k * 20) * 0.06));
      setOp(o, k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
      if (Math.random() < 0.5) this.host.emit({ x: x + (Math.random() - 0.5) * 2.4, y: o.position.y + (Math.random() - 0.5) * 2, z: z - 1.4, vx: 0, vy: -0.6, vz: 0.4, life: 0, max: 0.8, size: 0.04, color: col('#e8f0ff'), g: 0 });
    } });
  }

  /** ossa che saltano fuori dal terreno */
  private bones(x: number, z: number, n: number) {
    const mat = new THREE.MeshStandardMaterial({ color: '#e8e2d0', roughness: 0.8, flatShading: true });
    mat.userData.steady = true;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.chunkGeo, mat);
      m.scale.set(0.5, 0.5, 1.8);
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 2.5;
      m.position.set(x, 0.2, z);
      this.host.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 3 + Math.random() * 3, vz: Math.sin(a) * sp, sx: (Math.random() - 0.5) * 16, sz: (Math.random() - 0.5) * 16, t: 0, max: 1.2, bounced: false });
    }
  }

  /** aura: colonna, spirale e raggi; scudo a esagoni se protegge, cerchio di rune se potenzia */
  private auraFx(x: number, z: number, r: number, color: string, style: UniqueStyle, id: string) {
    const c = col(color);
    this.host.column(x, z, color);
    this.spiral(x, z, c, 36, 1.1);
    this.styleBurst(style, color, x, z, Math.max(1.2, r * 0.6), true, 0, 1);
    this.shockWall(x, z, r, '#ffffff', 0.45);
    this.groundRing(x, z, r * 1.1, color, 0.6);
    // cupola di energia a esagoni che si chiude sull'eroe e svanisce
    const tex = hexTexture().clone();
    tex.needsUpdate = true;
    tex.repeat.set(6, 3);
    const mat = add(color, 0.55);
    mat.map = tex;
    mat.userData.base = 0.55;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.25, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    dome.position.set(x, 0, z);
    this.host.scene.add(dome);
    this.fades.push({ obj: dome, t: 0, max: 0.9, fn: (o, k) => {
      o.scale.setScalar(Math.max(0.01, backOut(Math.min(1, k * 3), 1.8)));
      tex.offset.y += 0.02;
      setOp(o, k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5);
      if (k >= 1) tex.dispose();
    } });
    if (id === 'aureola') {
      const halo = new THREE.Mesh(discGeo(), glowMat(shockTex(), '#fff1a8', 1));
      halo.scale.setScalar(0.6);
      halo.position.set(x, 2.3, z);
      this.host.scene.add(halo);
      this.fades.push({ obj: halo, t: 0, max: 1.4, fn: (o, k) => {
        o.position.y = 2.3 + Math.sin(k * 8) * 0.05;
        o.scale.setScalar(0.6 * backOut(Math.min(1, k * 4), 2));
        o.rotation.y = k * 6;
        setOp(o, k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
      } });
      this.petals(x, z, ['#fff1a8', '#ffffff', '#ffe28a'], 26, 2);
    }
    this.host.shake(0.3, 0.04);
  }

  // ───────────────────────── carica con lo scudo ─────────────────────────

  /**
   * Thorne si butta avanti dietro uno scudo di energia: una cupola curva a esagoni che lo segue,
   * vento che gli scivola ai lati, solchi luminosi a terra, scintille dai piedi.
   */
  shieldRush(id: number, x: number, z: number, face: number, dt: number, color = '#9fc7ff') {
    let r = this.rushes.get(id);
    if (!r) {
      const g = new THREE.Group();
      const shield = new THREE.Group();
      const tex = hexTexture().clone();
      tex.needsUpdate = true;
      tex.repeat.set(3, 1.5);
      const face1 = add(color, 0.55);
      face1.map = tex;
      const face2 = add('#ffffff', 0.25);
      // la cupola: un pezzo di cilindro davanti all'eroe, più un velo interno
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 1.6, 24, 4, true, -1.15, 2.3), face1);
      outer.position.y = 0.8;
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.02, 1.4, 20, 1, true, -1.0, 2.0), face2);
      inner.position.y = 0.75;
      // bordi accesi in alto e in basso
      const rimMat = add('#ffffff', 0.95);
      const rimTop = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.06, 24, 1, true, -1.15, 2.3), rimMat);
      rimTop.position.y = 1.6;
      const rimBot = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.08, 24, 1, true, -1.15, 2.3), rimMat);
      rimBot.position.y = 0.02;
      // stemma al centro dello scudo: due anelli e un rombo che girano
      const emblem = new THREE.Group();
      const ringA = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), glowMat(runeTex(), '#ffffff', 0.95));
      const ringB = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glowMat(runeTex(), color, 0.8));
      const gem = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), glowMat(flareTex(), '#ffffff', 1));
      emblem.add(ringA, ringB, gem);
      emblem.position.set(0, 0.85, 1.13);
      shield.add(outer, inner, rimTop, rimBot, emblem);
      g.add(shield);
      g.userData = { emblem, ringA, gem, tex };
      this.host.scene.add(g);
      r = { g, shield, mats: [face1, face2, rimMat], t: 0, markT: 0, x, z, face, color: col(color) };
      for (const m of r.mats) m.userData.base = m.opacity;
      this.rushes.set(id, r);
    }
    r.t += dt;
    r.x = x;
    r.z = z;
    r.face = face;
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    r.g.position.set(x, 0, z);
    r.g.rotation.y = face;
    // entra con un rimbalzo, poi pulsa e vibra per la velocità
    const inK = backOut(Math.min(1, r.t / 0.12), 2);
    const wob = 1 + Math.sin(r.t * 55) * 0.025;
    r.shield.scale.set(inK * wob, inK * (1 + Math.sin(r.t * 40) * 0.03), inK);
    const ud = r.g.userData as { emblem: THREE.Group; ringA: THREE.Mesh; gem: THREE.Mesh; tex: THREE.Texture };
    ud.ringA.rotation.z += dt * 9;
    ud.gem.rotation.y += dt * 14;
    ud.tex.offset.x -= dt * 0.8;
    setOp(r.shield, 0.85 + Math.sin(r.t * 30) * 0.15);
    // vento che scivola ai lati dello scudo e scintille sul fronte
    const sx = -fz;
    const sz = fx;
    for (let i = 0; i < 3; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const y = 0.2 + Math.random() * 1.4;
      this.host.emit({ x: x + fx * 1.05 + sx * side * (0.7 + Math.random() * 0.4), y, z: z + fz * 1.05 + sz * side * (0.7 + Math.random() * 0.4), vx: -fx * 9 + sx * side * 2.5, vy: 0, vz: -fz * 9 + sz * side * 2.5, life: 0, max: 0.16, size: 0.035, color: Math.random() < 0.5 ? col('#ffffff') : r.color, g: 0 });
    }
    if (Math.random() < 0.6) this.host.emit({ x: x + fx * 1.15 + sx * (Math.random() - 0.5) * 1.6, y: 0.1 + Math.random() * 1.5, z: z + fz * 1.15 + sz * (Math.random() - 0.5) * 1.6, vx: fx * 2 + (Math.random() - 0.5) * 3, vy: Math.random() * 2, vz: fz * 2 + (Math.random() - 0.5) * 3, life: 0, max: 0.2, size: 0.05, color: col('#e8f4ff'), g: 4 });
    // solchi a terra: due strisce scure con un filo di luce, polvere e scintille dai piedi
    r.markT += dt;
    if (r.markT > 0.035) {
      r.markT = 0;
      for (const side of [-0.18, 0.18]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.6), new THREE.MeshBasicMaterial({ map: puffTex(), color: '#241c16', transparent: true, opacity: 1, depthWrite: false }));
        (m.material as THREE.MeshBasicMaterial).userData = { base: 1, steady: true };
        m.rotation.set(-Math.PI / 2, 0, -face);
        m.position.set(x + sx * side, 0.047, z + sz * side);
        m.renderOrder = 1;
        this.host.scene.add(m);
        this.fades.push({ obj: m, t: 0, max: 1.6, fn: (o, k) => setOp(o, 1 - k * k) });
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.7), glowMat(glowTex(), color, 0.9));
        glow.rotation.set(-Math.PI / 2, 0, -face);
        glow.position.set(x + sx * side, 0.05, z + sz * side);
        this.host.scene.add(glow);
        this.fades.push({ obj: glow, t: 0, max: 0.45, fn: (o, k) => setOp(o, 0.9 * (1 - k)) });
      }
      this.host.emit({ x: x - fx * 0.2, y: 0.1, z: z - fz * 0.2, vx: -fx * 2 + (Math.random() - 0.5), vy: 0.6 + Math.random(), vz: -fz * 2 + (Math.random() - 0.5), life: 0, max: 0.6, size: 0.12 + Math.random() * 0.08, color: col('#a89880'), g: 0.3 });
      this.host.emit({ x, y: 0.08, z, vx: -fx * 4 + (Math.random() - 0.5) * 3, vy: 1.5 + Math.random() * 2, vz: -fz * 4 + (Math.random() - 0.5) * 3, life: 0, max: 0.3, size: 0.04, color: col('#ffd27a'), g: 9 });
    }
  }

  hasRush(id: number) {
    return this.rushes.has(id);
  }

  /** fine della carica: lo scudo si frantuma in schegge esagonali che volano avanti, polvere di frenata */
  endRush(id: number) {
    const r = this.rushes.get(id);
    if (!r) return;
    this.rushes.delete(id);
    this.host.scene.remove(r.g);
    (r.g.userData.tex as THREE.Texture).dispose();
    dispose(r.g);
    const fx = Math.sin(r.face);
    const fz = Math.cos(r.face);
    const cx = r.x + fx * 1.0;
    const cz = r.z + fz * 1.0;
    this.shards(cx, 0.8, cz, fx, fz, '#' + r.color.getHexString(), 22);
    this.sphereFlash(cx, 0.8, cz, 0.9, '#ffffff', 0.12);
    this.dust(r.x, r.z, fx, fz, 24, 2.5);
    this.groundRing(cx, cz, 1.6, '#' + r.color.getHexString(), 0.4);
    this.host.shake(0.3, 0.04);
  }

  /** un nemico travolto dallo scudo: lampo, anello verticale d'urto, schegge, scintille e sassi */
  shieldImpact(x: number, z: number, fx: number, fz: number, color = '#9fc7ff') {
    const c = col(color);
    this.sphereFlash(x, 0.8, z, 0.8, '#ffffff', 0.1);
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowMat(shockTex(), color, 1));
    ring.position.set(x, 0.8, z);
    ring.rotation.y = Math.atan2(fx, fz);
    this.host.scene.add(ring);
    this.fades.push({ obj: ring, t: 0, max: 0.32, fn: (o, k) => {
      o.scale.setScalar(0.4 + easeOutCubic(k) * 2.2);
      o.position.x = x + fx * k * 0.8;
      o.position.z = z + fz * k * 0.8;
      setOp(o, 0.95 * (1 - k));
    } });
    this.shards(x, 0.8, z, fx, fz, color, 8);
    this.cone(x, 0.8, z, fx, fz, c, 26, 7);
    this.spray(x, 0.6, z, col('#ffe9a8'), 12, 5, 10);
    this.cracks(x, z, 0.9, color);
    for (let i = 0; i < 5; i++) {
      const a = Math.atan2(fz, fx) + (Math.random() - 0.5) * 1.6;
      const sp = 2 + Math.random() * 2.5;
      const m = new THREE.Mesh(this.chunkGeo, this.chunkMats[i % this.chunkMats.length]);
      m.position.set(x, 0.15, z);
      m.scale.setScalar(0.5 + Math.random() * 0.7);
      this.host.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 3 + Math.random() * 3, vz: Math.sin(a) * sp, sx: (Math.random() - 0.5) * 12, sz: (Math.random() - 0.5) * 12, t: 0, max: 1 + Math.random() * 0.3, bounced: false });
    }
    this.host.shake(0.35, 0.07);
  }

  /** schegge piatte di energia (esagoni) che volano, girano e cadono */
  private shards(x: number, y: number, z: number, fx: number, fz: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      // scheggia storta: un triangolo irregolare, come vetro che si rompe
      const sz = 0.1 + Math.random() * 0.12;
      const tri = new THREE.BufferGeometry();
      tri.setAttribute('position', new THREE.Float32BufferAttribute([0, sz, 0, -sz * (0.3 + Math.random() * 0.6), -sz * (0.4 + Math.random() * 0.5), 0, sz * (0.3 + Math.random() * 0.6), -sz * (0.2 + Math.random() * 0.6), 0], 3));
      const m = new THREE.Mesh(tri, add(i % 3 ? color : '#ffffff', 0.95));
      m.position.set(x + (Math.random() - 0.5) * 1.2, y + (Math.random() - 0.5) * 1, z + (Math.random() - 0.5) * 1.2);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      const a = Math.atan2(fz, fx) + (Math.random() - 0.5) * 2.2;
      const sp = 2.5 + Math.random() * 4;
      const v = { x: Math.cos(a) * sp, y: 1.5 + Math.random() * 3, z: Math.sin(a) * sp, r: (Math.random() - 0.5) * 20 };
      this.host.scene.add(m);
      this.fades.push({ obj: m, t: 0, max: 0.7 + Math.random() * 0.4, fn: (o, k, dt) => {
        v.y -= 9 * dt;
        o.position.x += v.x * dt;
        o.position.y = Math.max(0.05, o.position.y + v.y * dt);
        o.position.z += v.z * dt;
        o.rotation.x += v.r * dt;
        o.rotation.y += v.r * 0.7 * dt;
        setOp(o, 0.95 * (1 - k * k));
      } });
    }
  }

  // ───────────────────────── pezzi ─────────────────────────

  /** lampo di luce: un bagliore morbido con le punte a stella che ruotano */
  private sphereFlash(x: number, y: number, z: number, r: number, color: string, max: number) {
    const g = new THREE.Group();
    const soft = glowSprite(glowTex(), color, 0.01, 1);
    const star = glowSprite(flareTex(), color, 0.01, 1);
    star.material.rotation = Math.random() * Math.PI;
    g.add(soft, star);
    g.position.set(x, y, z);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max, fn: (_o, k) => {
      const e = easeOutCubic(Math.min(1, k * 1.6));
      soft.scale.setScalar(Math.max(0.01, r * 2.6 * e));
      star.scale.setScalar(Math.max(0.01, r * 3.4 * e));
      star.material.rotation += 0.05;
      setOp(g, (1 - k) ** 2);
    } });
  }

  /** muro di polvere che si allarga dal centro: sbuffi che rotolano fuori e un fronte di luce */
  private shockWall(x: number, z: number, r: number, color: string, max: number) {
    const n = Math.min(40, Math.round(14 + r * 7));
    const c = col(color).lerp(col('#a89880'), 0.6);
    // colori spenti: il sistema delle particelle li disegna come sbuffi di polvere
    c.getHSL(this.hsl);
    c.setHSL(this.hsl.h, Math.min(0.3, this.hsl.s), Math.min(0.68, this.hsl.l));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      const sp = (r / max) * (0.7 + Math.random() * 0.4);
      this.host.emit({ x: x + Math.cos(a) * 0.3, y: 0.15 + Math.random() * 0.2, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 0.4 + Math.random() * 0.6, vz: Math.sin(a) * sp, life: 0, max: max * (1 + Math.random() * 0.5), size: 0.16 + Math.random() * 0.12, color: c, g: 0.4 });
    }
    this.groundRing(x, z, r, color, max);
  }

  /** cupola di luce: un bagliore che si gonfia e una corona di scintille che sale */
  private dome(x: number, z: number, r: number, color: string) {
    const glow = glowSprite(glowTex(), color, 0.01, 0.7);
    glow.position.set(x, r * 0.4, z);
    this.host.scene.add(glow);
    this.fades.push({ obj: glow, t: 0, max: 0.5, fn: (o, k) => {
      o.scale.setScalar(Math.max(0.01, r * 2.6 * backOut(Math.min(1, k * 2.5), 1.6)));
      setOp(o, 0.7 * (1 - k));
    } });
    this.spiral(x, z, col(color), 24, r * 0.8);
  }

  /** macchia bruciata a terra che sbiadisce piano */
  private scorch(x: number, z: number, r: number) {
    // bruciatura dal bordo irregolare (stessa texture degli sbuffi di fumo)
    const m = new THREE.Mesh(discGeo(), new THREE.MeshBasicMaterial({ map: puffTex(), color: '#000000', transparent: true, opacity: 1, depthWrite: false }));
    m.material.userData.base = 1;
    m.material.userData.steady = true;
    m.rotation.y = Math.random() * Math.PI * 2;
    m.position.set(x, 0.045, z);
    m.scale.setScalar(r);
    m.renderOrder = 1;
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max: 2.6, fn: (o, k) => setOp(o, k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4) });
  }

  /** crepe che partono dal centro: linee spezzate incandescenti che si raffreddano */
  private cracks(x: number, z: number, r: number, color: string) {
    const g = new THREE.Group();
    // segmenti sfumati e sovrapposti: una crepa che arde, non strisce piene
    const hot = glowMat(glowTex(), '#ffd27a', 1);
    const warm = glowMat(glowTex(), color, 1);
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
        const seg = new THREE.Mesh(new THREE.PlaneGeometry(l * 1.3, w * 2.6), s < 2 ? hot : warm);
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

  // ───────────────────────── firme dei nuovi eroi ─────────────────────────

  /** effetti unici per le mosse dei nuovi eroi, sopra a quelli della forma */
  private kitFx(e: { id: string; color: string; x: number; z: number; tx: number; tz: number; fx: number; fz: number; r: number; n: number }) {
    const { x, z, fx, fz, r, color } = e;
    switch (e.id) {
      case 'onda-risacca':
      case 'colpo-marea':
        this.waveFront(x, z, fx, fz, r, color, e.id === 'colpo-marea' ? 0.5 : 0.75);
        break;
      case 'maremoto':
        this.tidalWave(x, z, r, color);
        this.later(0.15, () => this.tidalWave(x, z, r * 0.7, '#9fe7ff'));
        break;
      case 'zampillo':
      case 'geyser':
        // il getto parte quando esplode la zona: qui solo il gorgoglio a terra
        this.later(e.id === 'zampillo' ? 0.45 : 0.4, () => this.geyser(e.tx, e.tz, e.id === 'zampillo' ? 1.6 : 2.6, color));
        break;
      case 'tronco-rotante':
        this.rollingLog(x, z, fx, fz, Math.hypot(e.tx - x, e.tz - z));
        break;
      case 'caduta-quercia':
        this.fallingOak(x, z, e.tx, e.tz, r);
        break;
      case 'scheggia':
        this.splinters(x + fx * 0.8, z + fz * 0.8, fx, fz, 16);
        break;
      case 'ballata-ferro':
      case 'serenata':
        this.notes(x, z, 14, color, 1.4);
        break;
      case 'crescendo':
        this.notes(x, z, 26, color, r * 0.8);
        for (let i = 0; i < 5; i++) this.later(i * 0.1, () => this.soundRings(x, z, r * (0.5 + i * 0.15), i % 2 ? '#ffffff' : color, 1, true));
        break;
      case 'accordo':
      case 'nota-stridula':
        this.notes(x + fx * 0.6, z + fz * 0.6, 6, color, 0.5);
        break;
      case 'salva-catapulta':
        for (let i = 0; i < Math.max(1, e.n || 8); i++) {
          const a = (i / 8) * Math.PI * 2 + Math.random() * 0.5;
          const d = i === 0 ? 0 : 1.3 + Math.random() * 1.2;
          this.boulder(x - fx * 6, z - fz * 6, e.tx + Math.cos(a) * d, e.tz + Math.sin(a) * d, 0.45 + i * 0.18);
        }
        break;
      case 'dardo-esplosivo':
        this.boulder(x, z, e.tx, e.tz, 0.45, true);
        break;
      case 'quadrello':
        this.shards(x + fx, 0.9, z + fz, fx, fz, '#e8ecff', 6);
        break;
      case 'costellazione':
        this.constellation(e.tx, e.tz, 2.4, color, 6);
        break;
      case 'cometa':
        this.comet(x, z, fx, fz, Math.hypot(e.tx - x, e.tz - z), color);
        break;
      case 'stella-cadente':
        this.fallingStar(e.tx, e.tz, color, 0.45);
        break;
      case 'orbita':
        this.planets(x, z, r, color);
        break;
      case 'turbine-sabbia':
        this.sand(x, z, r, 60, 0, 0);
        this.spiral(x, z, col('#ffe0a0'), 30, r * 0.7);
        break;
      case 'lama-duna':
        this.sand(x + fx * r * 0.5, z + fz * r * 0.5, r * 0.6, 30, fx, fz);
        break;
      case 'passo-miraggio':
        this.sand(x, z, 1, 40, 0, 0);
        break;
      case 'colonna-sabbia':
        this.later(0.45, () => this.sandPillar(e.tx, e.tz, r));
        break;
      case 'kraken':
        this.kraken(x, z, r, color);
        break;
      case 'muro-acqua':
        this.tidalWave(x, z, r, color);
        break;
      case 'raggio-solare':
        this.sunFlare(x + fx * 0.8, 1, z + fz * 0.8, color, 1.2);
        break;
      case 'sole-nascente':
        this.risingSun(e.tx, e.tz, r, color);
        break;
      case 'freccia-alba':
        this.sunFlare(x + fx * 0.6, 1, z + fz * 0.6, color, 0.7);
        break;
    }
  }

  /** schizzi d'acqua: gocce che salgono e ricadono, anello di schiuma e spruzzo bianco */
  private splash(x: number, z: number, r: number, big: boolean, color: string) {
    const n = big ? 46 : 14;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1 + Math.random() * 2.5 * (big ? 1.3 : 0.8);
      const k = Math.random();
      this.host.emit({ x: x + Math.cos(a) * 0.2, y: 0.15, z: z + Math.sin(a) * 0.2, vx: Math.cos(a) * sp, vy: 3 + Math.random() * (big ? 5 : 3), vz: Math.sin(a) * sp, life: 0, max: 0.6 + Math.random() * 0.4, size: 0.04 + Math.random() * 0.05, color: col(k < 0.35 ? '#ffffff' : k < 0.7 ? '#9fe7ff' : color), g: 11 });
    }
    this.groundRing(x, z, r, '#bfefff', big ? 0.6 : 0.4);
    if (big) {
      this.groundRing(x, z, r * 0.6, color, 0.5);
      this.sphereFlash(x, 0.5, z, r * 0.5, '#dff8ff', 0.2);
    }
  }

  /** onda che avanza a ventaglio: una cresta d'acqua curva che si alza, corre e si rompe in schiuma */
  private waveFront(x: number, z: number, fx: number, fz: number, r: number, color: string, max: number) {
    const tex = waveTex().clone();
    tex.needsUpdate = true;
    const arc = 1.6;
    const geo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -arc / 2, arc);
    geo.translate(0, 0.5, 0);
    const m = new THREE.Mesh(geo, glowMat(tex, color, 0.85));
    m.position.set(x, 0, z);
    m.rotation.y = Math.atan2(fx, fz);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max, fn: (o, k, dt) => {
      const d = 0.4 + easeOutCubic(k) * r;
      const hgt = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 1.3 + 0.05;
      o.scale.set(d, hgt, d);
      tex.offset.x += dt * 2;
      setOp(o, 0.85 * (1 - k * k));
      // schiuma sulla cresta
      if (Math.random() < 0.8) {
        const a = Math.atan2(fx, fz) + (Math.random() - 0.5) * arc;
        this.host.emit({ x: x + Math.sin(a) * d, y: hgt, z: z + Math.cos(a) * d, vx: Math.sin(a) * 2, vy: 1 + Math.random() * 2, vz: Math.cos(a) * 2, life: 0, max: 0.5, size: 0.05 + Math.random() * 0.05, color: col(Math.random() < 0.6 ? '#ffffff' : '#9fe7ff'), g: 8 });
      }
      if (k >= 1) tex.dispose();
    } });
    this.splash(x + fx * r * 0.7, z + fz * r * 0.7, r * 0.4, false, color);
  }

  /** muro d'acqua che si alza tutt'attorno, si allarga e ricade in una pioggia di gocce */
  private tidalWave(x: number, z: number, r: number, color: string) {
    const tex = waveTex().clone();
    tex.needsUpdate = true;
    tex.repeat.set(4, 1);
    const geo = new THREE.CylinderGeometry(1, 1.15, 1, 48, 1, true);
    geo.translate(0, 0.5, 0);
    // cresta irregolare: l'onda è più alta in alcuni punti, come acqua vera che si gonfia
    const pos = geo.attributes.position;
    const seed = Math.random() * 10;
    for (let i = 0; i < pos.count; i++)
      if (pos.getY(i) > 0.5) {
        const a = Math.atan2(pos.getZ(i), pos.getX(i));
        pos.setY(i, 0.75 + 0.25 * Math.sin(a * 5 + seed) + 0.15 * Math.sin(a * 11 + seed * 2));
        pos.setX(i, pos.getX(i) * 0.9);
        pos.setZ(i, pos.getZ(i) * 0.9);
      }
    const m = new THREE.Mesh(geo, glowMat(tex, color, 0.9));
    m.position.set(x, 0, z);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max: 1.1, fn: (o, k, dt) => {
      const d = 0.5 + easeOutCubic(k) * r;
      const hgt = k < 0.35 ? backOut(k / 0.35, 1.6) * 2.4 : 2.4 * (1 - (k - 0.35) / 0.65) ** 1.5;
      o.scale.set(d, Math.max(0.02, hgt), d);
      tex.offset.x += dt * 1.2;
      tex.offset.y = -k * 0.3;
      setOp(o, k < 0.6 ? 0.9 : 0.9 * (1 - (k - 0.6) / 0.4));
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        this.host.emit({ x: x + Math.cos(a) * d, y: hgt * (0.6 + Math.random() * 0.4), z: z + Math.sin(a) * d, vx: Math.cos(a) * 2.5, vy: 1.5 + Math.random() * 2.5, vz: Math.sin(a) * 2.5, life: 0, max: 0.6, size: 0.05 + Math.random() * 0.06, color: col(Math.random() < 0.5 ? '#ffffff' : '#7ad8ff'), g: 9 });
      }
      if (k >= 1) tex.dispose();
    } });
    this.groundRing(x, z, r * 1.1, '#bfefff', 0.9);
    this.host.shake(0.45, 0.06);
  }

  /** geyser: getto d'acqua bollente che sale di colpo, si apre in alto e ricade in gocce e vapore */
  private geyser(x: number, z: number, hgt: number, color: string) {
    const tex = waveTex().clone();
    tex.needsUpdate = true;
    tex.repeat.set(2, 1);
    const jet = new THREE.Mesh(columnGeo(0.42, 0.22, 1), glowMat(tex, color, 0.9, { vertexColors: true }));
    jet.position.set(x, 0, z);
    this.host.scene.add(jet);
    this.fades.push({ obj: jet, t: 0, max: 0.8, fn: (o, k, dt) => {
      const up = k < 0.25 ? backOut(k / 0.25, 1.8) : 1 - Math.max(0, (k - 0.55) / 0.45);
      o.scale.set(1 + Math.sin(k * 30) * 0.06, Math.max(0.02, up * hgt), 1 + Math.cos(k * 27) * 0.06);
      o.position.y = (up * hgt) / 2;
      tex.offset.y -= dt * 4;
      setOp(o, 0.9 * (1 - Math.max(0, (k - 0.6) / 0.4)));
      if (k < 0.6)
        for (let i = 0; i < 3; i++) {
          const a = Math.random() * Math.PI * 2;
          this.host.emit({ x, y: up * hgt, z, vx: Math.cos(a) * (1 + Math.random() * 2), vy: 2 + Math.random() * 3, vz: Math.sin(a) * (1 + Math.random() * 2), life: 0, max: 0.7, size: 0.05 + Math.random() * 0.05, color: col(Math.random() < 0.5 ? '#ffffff' : '#9fe7ff'), g: 10 });
        }
      if (k >= 1) tex.dispose();
    } });
    this.smoke(x, z, '#d8eef8', 10);
    this.splash(x, z, 1.2, true, color);
  }

  /** note musicali che salgono ondeggiando, ognuna del colore della canzone */
  private notes(x: number, z: number, n: number, color: string, r: number) {
    for (let i = 0; i < n; i++) {
      const sp = glowSprite(noteTex(i % 2), i % 3 ? color : '#ffffff', 0.5, 1);
      sp.material.blending = THREE.NormalBlending;
      const a = Math.random() * Math.PI * 2;
      const d = Math.random() * r;
      const sx = x + Math.cos(a) * d;
      const sz = z + Math.sin(a) * d;
      const delay = Math.random() * 0.3;
      const sway = Math.random() * Math.PI * 2;
      sp.position.set(sx, 0.6, sz);
      this.host.scene.add(sp);
      this.fades.push({ obj: sp, t: 0, max: 1.3 + delay, fn: (o, k) => {
        const t = Math.max(0, k * (1.3 + delay) - delay);
        o.position.set(sx + Math.sin(t * 6 + sway) * 0.25, 0.6 + t * 1.9, sz + Math.cos(t * 5 + sway) * 0.1);
        o.scale.setScalar(Math.max(0.01, 0.5 * backOut(Math.min(1, t * 4), 2)));
        (o as THREE.Sprite).material.rotation = Math.sin(t * 8 + sway) * 0.35;
        setOp(o, t <= 0 ? 0 : t > 0.9 ? Math.max(0, 1 - (t - 0.9) / 0.4) : 1);
      } });
    }
  }

  /** onde sonore: anelli che si allargano a terra e, se alte, anche in verticale attorno all'eroe */
  private soundRings(x: number, z: number, r: number, color: string, n: number, tall = false) {
    for (let i = 0; i < n; i++) {
      this.later(i * 0.08, () => {
        this.groundRing(x, z, r, i % 2 ? '#ffffff' : color, 0.5);
        if (!tall) return;
        const ring = new THREE.Mesh(discGeo(), glowMat(shockTex(), color, 0.9));
        ring.position.set(x, 1, z);
        ring.rotation.x = Math.PI / 2 - 0.25;
        this.host.scene.add(ring);
        this.fades.push({ obj: ring, t: 0, max: 0.55, fn: (o, k) => {
          o.scale.setScalar(0.5 + easeOutCubic(k) * r * 1.3);
          setOp(o, 0.9 * (1 - k));
        } });
      });
    }
  }

  /** stelle che si accendono, brillano e svaniscono: punte a quattro raggi e un alone */
  private stars(x: number, z: number, r: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = n === 1 ? 0 : Math.random() * r;
      const sx = x + Math.cos(a) * d;
      const sz = z + Math.sin(a) * d;
      const y0 = 0.4 + Math.random() * 1.6;
      const star = glowSprite(flareTex(), i % 3 ? color : '#ffffff', 0.01, 1);
      const halo = glowSprite(glowTex(), color, 0.01, 0.5);
      const g = new THREE.Group();
      g.add(halo, star);
      g.position.set(sx, y0, sz);
      this.host.scene.add(g);
      const size = 0.35 + Math.random() * 0.5;
      const delay = Math.random() * 0.25;
      this.fades.push({ obj: g, t: 0, max: 0.8 + delay, fn: (o, k) => {
        const t = clamp01((k * (0.8 + delay) - delay) / 0.8);
        const tw = t < 0.2 ? backOut(t / 0.2, 2.2) : 1 - (t - 0.2) / 0.8;
        star.scale.setScalar(Math.max(0.01, size * tw * (1 + Math.sin(t * 40) * 0.15)));
        halo.scale.setScalar(Math.max(0.01, size * 1.8 * tw));
        star.material.rotation = t * 2;
        o.position.y = y0 - t * 0.3;
        setOp(o, t <= 0 ? 0 : 1);
      } });
    }
  }

  /** costellazione: stelle sul bersaglio unite da fili di luce che si disegnano uno dopo l'altro */
  private constellation(x: number, z: number, r: number, color: string, n: number) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.6;
      const d = i === 0 ? 0 : r * (0.5 + Math.random() * 0.5);
      pts.push(new THREE.Vector3(x + Math.cos(a) * d, 2.2 + Math.random() * 0.8, z + Math.sin(a) * d));
    }
    pts.forEach((p, i) => this.later(i * 0.07, () => this.stars(p.x, p.z, 0, 1, color)));
    // fili di luce con spessore fra una stella e l'altra, che si accendono uno dopo l'altro
    const g = new THREE.Group();
    const links: THREE.Group[] = [];
    for (let i = 0; i < n - 1; i++) {
      const lg = new THREE.Group();
      addChannel(lg, jaggedPath(pts[i], pts[i + 1], 3, 0.04), 0.014, color);
      lg.visible = false;
      g.add(lg);
      links.push(lg);
    }
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 1.2, fn: (o, k) => {
      const shown = Math.min(n - 1, Math.floor(k * 3 * n));
      links.forEach((l, i) => (l.visible = i < shown));
      setOp(o, k < 0.7 ? 0.85 + Math.sin(k * 60) * 0.15 : 1 - (k - 0.7) / 0.3);
    } });
    this.magicCircleAt(x, z, r, color, 0.9);
  }

  /** stella cadente: una scia di luce che piomba dall'alto sul bersaglio */
  private fallingStar(x: number, z: number, color: string, time: number) {
    const head = new THREE.Group();
    head.add(glowSprite(glowTex(), color, 1.1, 0.8), glowSprite(flareTex(), '#ffffff', 0.9, 1));
    const sx = x - 3;
    const sy = 7;
    head.position.set(sx, sy, z);
    this.host.scene.add(head);
    this.fades.push({ obj: head, t: 0, max: time, fn: (o, k) => {
      const e = k * k;
      o.position.set(sx + (x - sx) * e, sy * (1 - e) + 0.3, z);
      this.host.emit({ x: o.position.x, y: o.position.y, z, vx: (Math.random() - 0.5) * 0.6, vy: 0.4, vz: (Math.random() - 0.5) * 0.6, life: 0, max: 0.4, size: 0.07, color: col(Math.random() < 0.5 ? '#ffffff' : color), g: 0 });
    } });
  }

  /** cometa: testa incandescente che corre radente lungo la linea, coda di stelle e scia bruciata */
  private comet(x: number, z: number, fx: number, fz: number, len: number, color: string) {
    const head = new THREE.Group();
    const core = glowSprite(flareTex(), '#ffffff', 1.6, 1);
    head.add(glowSprite(glowTex(), color, 2.6, 0.9), core);
    head.position.set(x, 1.1, z);
    this.host.scene.add(head);
    const time = 0.55;
    this.fades.push({ obj: head, t: 0, max: time + 0.2, fn: (o, k) => {
      const t = Math.min(1, (k * (time + 0.2)) / time);
      const d = easeInOutSine(t) * len;
      o.position.set(x + fx * d, 1.1 + Math.sin(t * Math.PI) * 0.4, z + fz * d);
      core.material.rotation += 0.3;
      setOp(o, t >= 1 ? 1 - (k * (time + 0.2) - time) / 0.2 : 1);
      for (let i = 0; i < 4; i++)
        this.host.emit({ x: o.position.x + (Math.random() - 0.5) * 0.4, y: o.position.y + (Math.random() - 0.5) * 0.4, z: o.position.z + (Math.random() - 0.5) * 0.4, vx: -fx * (2 + Math.random() * 3), vy: Math.random() * 0.8, vz: -fz * (2 + Math.random() * 3), life: 0, max: 0.5 + Math.random() * 0.4, size: 0.06 + Math.random() * 0.08, color: col(i === 0 ? '#ffffff' : i === 1 ? '#ffe9a0' : color), g: 0 });
      if (Math.random() < 0.3) this.stars(o.position.x, o.position.z, 0.6, 1, color);
    } });
    for (let i = 1; i <= 6; i++) this.later((i / 6) * time, () => this.scorch(x + fx * (i / 6) * len, z + fz * (i / 6) * len, 0.9));
    this.later(time, () => {
      this.sphereFlash(x + fx * len, 1, z + fz * len, 1.4, color, 0.3);
      this.stars(x + fx * len, z + fz * len, 1.5, 10, color);
    });
    this.host.shake(0.5, 0.08);
  }

  /** pianeti di luce che girano attorno all'eroe allargandosi, poi esplodono uno a uno */
  private planets(x: number, z: number, r: number, color: string) {
    const n = 5;
    const g = new THREE.Group();
    const balls: THREE.Group[] = [];
    for (let i = 0; i < n; i++) {
      const b = new THREE.Group();
      b.add(glowSprite(glowTex(), i % 2 ? '#ffffff' : color, 0.9, 0.9), glowSprite(flareTex(), color, 0.6, 1));
      g.add(b);
      balls.push(b);
    }
    g.position.set(x, 0, z);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 0.75, fn: (_o, k) => {
      balls.forEach((b, i) => {
        const a = (i / n) * Math.PI * 2 + k * 9;
        const d = 0.6 + easeOutCubic(k) * r * 0.8;
        b.position.set(Math.cos(a) * d, 0.9 + Math.sin(k * 10 + i) * 0.2, Math.sin(a) * d);
        if (Math.random() < 0.5) this.host.emit({ x: x + b.position.x, y: b.position.y, z: z + b.position.z, vx: 0, vy: 0.3, vz: 0, life: 0, max: 0.35, size: 0.06, color: col(color), g: 0 });
      });
    } });
    for (let i = 0; i < n; i++)
      this.later(0.7, () => {
        const a = (i / n) * Math.PI * 2 + 0.75 * 9;
        const d = 0.6 + r * 0.8;
        this.sphereFlash(x + Math.cos(a) * d, 0.9, z + Math.sin(a) * d, 0.8, color, 0.25);
        this.stars(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.8, 3, color);
      });
  }

  /** sabbia: granelli dorati e sbuffi che rotolano via, a ventaglio se c'è una direzione */
  private sand(x: number, z: number, r: number, n: number, fx: number, fz: number) {
    const dir = fx || fz ? Math.atan2(fz, fx) : null;
    for (let i = 0; i < n; i++) {
      const a = dir === null ? Math.random() * Math.PI * 2 : dir + (Math.random() - 0.5) * 1.4;
      const sp = 1.5 + Math.random() * 3.5;
      const k = Math.random();
      const puff = k < 0.3;
      this.host.emit({ x: x + (Math.random() - 0.5) * r * 0.6, y: 0.1 + Math.random() * 0.5, z: z + (Math.random() - 0.5) * r * 0.6, vx: Math.cos(a) * sp, vy: puff ? 0.6 + Math.random() : 1.5 + Math.random() * 3, vz: Math.sin(a) * sp, life: 0, max: puff ? 0.9 + Math.random() * 0.5 : 0.5 + Math.random() * 0.4, size: puff ? 0.18 + Math.random() * 0.16 : 0.035 + Math.random() * 0.03, color: col(puff ? '#c8a070' : k < 0.7 ? '#f0c878' : '#fff0c8'), g: puff ? -0.2 : 7 });
    }
  }

  /** colonna di sabbia che erompe dal terreno, gira e si sfalda */
  private sandPillar(x: number, z: number, r: number) {
    const tex = waveTex().clone();
    tex.needsUpdate = true;
    tex.repeat.set(3, 1);
    const m = new THREE.Mesh(columnGeo(r * 0.75, r * 0.45, 1), glowMat(tex, '#f0c878', 0.85, { vertexColors: true }));
    m.position.set(x, 0, z);
    this.host.scene.add(m);
    this.fades.push({ obj: m, t: 0, max: 1, fn: (o, k, dt) => {
      const up = k < 0.2 ? backOut(k / 0.2, 1.8) : 1;
      o.scale.set(1, Math.max(0.02, up * 4), 1);
      o.position.y = up * 2;
      o.rotation.y += dt * 8;
      tex.offset.y -= dt * 3;
      setOp(o, 0.85 * (1 - Math.max(0, (k - 0.5) / 0.5)));
      if (k > 0.4) this.sand(x, z, r, 3, 0, 0);
      if (k >= 1) tex.dispose();
    } });
    this.sand(x, z, r, 50, 0, 0);
    this.cracks(x, z, r, '#e8b060');
  }

  /** tronco che rotola in linea retta: corteccia, cerchi chiari alle estremità, foglie e polvere */
  private rollingLog(x: number, z: number, fx: number, fz: number, len: number) {
    const bark = new THREE.MeshStandardMaterial({ color: '#6a4a2a', roughness: 1, flatShading: true });
    const ring = new THREE.MeshStandardMaterial({ color: '#d8b880', roughness: 0.9, flatShading: true });
    bark.userData.steady = ring.userData.steady = true;
    // corteccia a costole irregolari, due monconi di ramo e le facce tagliate coi cerchi
    const log = new THREE.Mesh(
      mergeGeometries([
        loft([-1.08, -0.72, -0.3, 0.12, 0.55, 0.85, 1.08].map((y, i) => ({ p: [0, y, 0] as const, w: 0.44 + Math.sin(i * 2.3) * 0.035, f: 0.05 + (i % 2) * 0.02 })), '#ffffff', { seg: 18, folds: 7, a: 0, b: 0 }),
        loft([{ p: [0.36, 0.3, 0], w: 0.13 }, { p: [0.62, 0.42, 0.05], w: 0.09 }], '#ffffff', { seg: 7 }),
        loft([{ p: [-0.3, -0.5, 0.2], w: 0.11 }, { p: [-0.5, -0.4, 0.36], w: 0.075 }], '#ffffff', { seg: 7 }),
      ])!,
      bark,
    );
    const cerchi = new THREE.Mesh(mergeGeometries([-1, 1].flatMap((q) => [0.37, 0.25, 0.12].map((w, i) => loft([{ p: [0, q * (1.075 + i * 0.012), 0], w }, { p: [0, q * (1.095 + i * 0.012), 0], w: w * 0.97 }], '#ffffff', { seg: 14, b: 0 }))))!, ring);
    log.add(cerchi);
    log.castShadow = true;
    const g = new THREE.Group();
    g.add(log);
    log.rotation.z = Math.PI / 2;
    g.position.set(x, 0.45, z);
    g.rotation.y = Math.atan2(fx, fz) + Math.PI / 2;
    this.host.scene.add(g);
    const time = 0.7;
    this.fades.push({ obj: g, t: 0, max: time + 0.25, fn: (o, k) => {
      const t = Math.min(1, (k * (time + 0.25)) / time);
      const d = t * len;
      o.position.set(x + fx * d, 0.45 + Math.abs(Math.sin(t * 14)) * 0.08, z + fz * d);
      log.rotation.y = -d / 0.44;
      o.scale.setScalar(t >= 1 ? Math.max(0.01, 1 - (k * (time + 0.25) - time) / 0.25) : 1);
      if (Math.random() < 0.7) this.dust(o.position.x, o.position.z, -fx, -fz, 2, 1.5);
      if (Math.random() < 0.3) this.petals(o.position.x, o.position.z, ['#5a8a2a', '#8ab84a', '#c8a04a'], 2, 1.5);
    } });
  }

  /** schegge di legno che volano via davanti all'ascia */
  private splinters(x: number, z: number, fx: number, fz: number, n: number) {
    const mat = new THREE.MeshStandardMaterial({ color: '#c8a070', roughness: 0.9, flatShading: true });
    mat.userData.steady = true;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.chunkGeo, mat);
      m.scale.set(0.25, 0.25, 1.4);
      const a = Math.atan2(fz, fx) + (Math.random() - 0.5) * 1.6;
      const sp = 2 + Math.random() * 3;
      m.position.set(x, 0.7, z);
      this.host.scene.add(m);
      this.chunks.push({ mesh: m, vx: Math.cos(a) * sp, vy: 2 + Math.random() * 3, vz: Math.sin(a) * sp, sx: (Math.random() - 0.5) * 20, sz: (Math.random() - 0.5) * 20, t: 0, max: 0.9, bounced: false });
    }
    this.petals(x, z, ['#5a8a2a', '#8ab84a'], 8, 2);
  }

  /** una quercia intera spunta dietro al bersaglio, scricchiola e crolla sopra di lui */
  private fallingOak(hx: number, hz: number, x: number, z: number, r: number) {
    const tree = new THREE.Group();
    const bark = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 1, flatShading: true, transparent: true });
    const leafA = new THREE.MeshStandardMaterial({ color: '#3a7a2a', roughness: 0.9, flatShading: true, transparent: true });
    const leafB = new THREE.MeshStandardMaterial({ color: '#5a9a3a', roughness: 0.9, flatShading: true, transparent: true });
    for (const m of [bark, leafA, leafB]) m.userData.steady = true;
    // tronco nodoso con le radici e tre rami che nascono dal legno, in una forma sola
    const trunk = new THREE.Mesh(
      mergeGeometries([
        loft([[0, 0.62, 0.12], [0.25, 0.46, 0.09], [0.9, 0.38, 0.05], [1.8, 0.34, 0.05], [2.7, 0.33, 0.04], [3.5, 0.28, 0.03], [4.2, 0.2, 0]].map(([y, w, f], i) => ({ p: [Math.sin(i * 1.4) * 0.05, y, Math.cos(i * 1.9) * 0.04] as const, w, f })), '#ffffff', { seg: 15, folds: 5 }),
        ...([[0.95, 3.35, 0.2, 2.5], [-0.95, 3.8, -0.1, 2.9], [0.55, 4.2, 0.4, 3.2], [-0.2, 4.1, -0.7, 3.1]] as const).map(([bx, by, bz, y0]) => loft(curve([[0, y0, 0], [bx * 0.5, y0 + (by - y0) * 0.35, bz * 0.5], [bx, by, bz]], 4).map((p, i) => ({ p, w: 0.17 - i * 0.03 })), '#ffffff', { seg: 6 })),
      ])!,
      bark,
    );
    tree.add(trunk);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const crown = new THREE.Mesh(jaggedGeo(0.3, i * 31), i % 2 ? leafA : leafB);
      const s = 0.9 + Math.random() * 0.6;
      crown.scale.setScalar(s);
      crown.position.set(Math.cos(a) * 1.0, 4.4 + Math.sin(i * 2.3) * 0.5, Math.sin(a) * 1.0);
      crown.castShadow = true;
      tree.add(crown);
    }
    const top = new THREE.Mesh(jaggedGeo(0.3, 99), leafB);
    top.scale.setScalar(1.5);
    top.position.y = 4.9;
    tree.add(top);
    trunk.castShadow = true;
    // la quercia cade dalla parte opposta all'eroe, verso il bersaglio
    let dx = x - hx;
    let dz = z - hz;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l;
    dz /= l;
    const pivot = new THREE.Group();
    pivot.position.set(x - dx * 3.3, 0, z - dz * 3.3);
    pivot.rotation.y = Math.atan2(dx, dz);
    tree.scale.setScalar(0.72);
    pivot.add(tree);
    this.host.scene.add(pivot);
    let landed = false;
    this.fades.push({ obj: pivot, t: 0, max: 1.8, fn: (_o, k) => {
      const t = k * 1.8;
      // spunta dal terreno con un rimbalzo, trema, poi crolla accelerando fino a terra
      const grow = backOut(Math.min(1, t / 0.18), 1.6) * 0.72;
      tree.scale.set(grow, Math.max(0.01, grow), grow);
      const fall = t < 0.2 ? 0 : t < 0.5 ? Math.sin(t * 60) * 0.03 : Math.min(1, ((t - 0.5) / 0.32) ** 2);
      tree.rotation.x = fall * (Math.PI / 2 - 0.08);
      if (!landed && t >= 0.82) {
        landed = true;
        // foglie che esplodono basse e ricadono: niente particelle che volano contro la camera
        const leaves = ['#3a7a2a', '#5a9a3a', '#8ab84a', '#c8a04a'];
        for (let i = 0; i < 46; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 1 + Math.random() * 3.5;
          this.host.emit({ x: x + Math.cos(a) * 0.6, y: 0.6 + Math.random() * 0.8, z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * sp, vy: 0.8 + Math.random() * 1.6, vz: Math.sin(a) * sp, life: 0, max: 0.9 + Math.random() * 0.6, size: 0.05 + Math.random() * 0.03, color: col(leaves[i % 4]), g: 3 });
        }
        this.splinters(x, z, dx, dz, 14);
        this.shockWall(x, z, r, '#9a8a6a', 0.6);
        this.cracks(x, z, r, '#c8a070');
        this.dust(x, z, 0, 0, 40, 5);
        this.host.shake(0.8, 0.12);
      }
      const fade = t > 1.15 ? Math.max(0, 1 - (t - 1.15) / 0.5) : 1;
      bark.opacity = leafA.opacity = leafB.opacity = fade;
    } });
  }

  /** masso infuocato lanciato ad arco: cade sul punto quando esplode la zona */
  private boulder(sx: number, sz: number, x: number, z: number, time: number, small = false) {
    // roccia scura con le crepe accese: il fuoco è nell'alone e nella scia, non nel sasso
    const mat = new THREE.MeshStandardMaterial({ color: small ? '#3a3a40' : '#4a4038', emissive: '#ff5a00', emissiveIntensity: 0.12, roughness: 0.95, flatShading: true });
    mat.userData.steady = true;
    const g = new THREE.Group();
    const rock = new THREE.Mesh(jaggedGeo(0.35), mat);
    rock.scale.setScalar(small ? 0.16 : 0.3);
    rock.castShadow = true;
    g.add(glowSprite(glowTex(), '#ff8a1f', small ? 0.5 : 1.1, 0.55), rock);
    g.position.set(sx, 1.2, sz);
    this.host.scene.add(g);
    const peak = small ? 1.5 : 3.5;
    this.fades.push({ obj: g, t: 0, max: time, fn: (o, k) => {
      o.position.set(sx + (x - sx) * k, 1.2 * (1 - k) + Math.sin(k * Math.PI) * peak + 0.2, sz + (z - sz) * k);
      rock.rotation.x += 0.2;
      rock.rotation.z += 0.13;
      // scia di fuoco e fumo
      const p = o.position;
      this.host.emit({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 0.5, vy: 0.5, vz: (Math.random() - 0.5) * 0.5, life: 0, max: 0.35, size: small ? 0.06 : 0.14, color: col(Math.random() < 0.5 ? '#ffb000' : '#ff5a1a'), g: -1 });
      if (!small && Math.random() < 0.5) this.host.emit({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0.4, vz: 0, life: 0, max: 0.8, size: 0.2, color: col('#5a5048'), g: -0.3 });
    } });
  }

  /** il Kraken: tentacoli giganti che erompono in cerchio dall'acqua, sferzano e rientrano */
  private kraken(x: number, z: number, r: number, color: string) {
    const skin = new THREE.MeshStandardMaterial({ color: '#2a4a6a', emissive: color, emissiveIntensity: 0.25, roughness: 0.6, flatShading: true });
    const belly = new THREE.MeshStandardMaterial({ color: '#d8a8b8', roughness: 0.7, flatShading: true });
    skin.userData.steady = belly.userData.steady = true;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
      const d = r * (0.55 + Math.random() * 0.35);
      const g = new THREE.Group();
      const segs = 6;
      let prev: THREE.Object3D = g;
      const parts: THREE.Object3D[] = [];
      for (let k = 0; k < segs; k++) {
        const w = 0.34 - k * 0.05;
        const w1 = k === segs - 1 ? 0.016 : w - 0.05;
        const seg = new THREE.Mesh(loft([{ p: [0, -0.31, 0], w, d: w * 0.9 }, { p: [0, -0.05, -0.02], w: (w + w1) * 0.53, d: (w + w1) * 0.46 }, { p: [0, 0.3, 0], w: w1, d: w1 * 0.9 }], '#ffffff', { seg: 9 }), skin);
        seg.position.y = k === 0 ? 0.31 : 0.58;
        seg.castShadow = true;
        // ventose chiare sul lato interno
        // due file di ventose a coppa, più piccole verso la punta
        const sucker = new THREE.Mesh(mergeGeometries([-0.18, 0.02, 0.2].flatMap((y) => [-1, 1].map((q) => { const f = 1 - (y + 0.31) * 0.28; const r = Math.max(0.018, w * 0.2 * f); return loft([{ p: [q * w * 0.32, y, w * 0.72 * f], w: r }, { p: [q * w * 0.36, y, w * 0.72 * f + r * 0.9], w: r * 1.12 }], '#ffffff', { seg: 7, b: -r * 0.4 }); })))!, belly);
        seg.add(sucker);
        prev.add(seg);
        parts.push(seg);
        prev = seg;
      }
      g.position.set(x + Math.cos(a) * d, -0.1, z + Math.sin(a) * d);
      g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z);
      this.host.scene.add(g);
      const delay = i * 0.05 + Math.random() * 0.08;
      const phase = Math.random() * Math.PI * 2;
      this.fades.push({ obj: g, t: 0, max: 1.9 + delay, fn: (o, k) => {
        const t = k * (1.9 + delay) - delay;
        const up = t < 0 ? 0 : backOut(Math.min(1, t / 0.3), 2);
        const down = t > 1.4 ? Math.min(1, (t - 1.4) / 0.5) : 0;
        o.scale.setScalar(Math.max(0.01, up * (1 - down) * 1.25));
        // il tentacolo si arriccia verso il centro e sferza
        parts.forEach((p, j) => (p.rotation.x = j ? 0.18 + Math.sin(t * 5 + phase + j * 0.6) * 0.22 + (t > 0.35 && t < 0.6 ? 0.25 : 0) : 0));
      } });
      this.later(delay + 0.05, () => this.splash(g.position.x, g.position.z, 1, true, color));
    }
    this.groundRing(x, z, r * 1.15, '#1a5a8a', 1);
    this.later(0.35, () => this.host.shake(0.7, 0.1));
  }

  /** riflesso di luce solare: stella abbagliante con raggi lunghi */
  private sunFlare(x: number, y: number, z: number, color: string, size: number) {
    const g = new THREE.Group();
    const a = glowSprite(flareTex(), '#ffffff', 0.01, 1);
    const b = glowSprite(flareTex(), color, 0.01, 1);
    b.material.rotation = Math.PI / 4;
    g.add(glowSprite(glowTex(), color, size * 2, 0.7), a, b);
    g.position.set(x, y, z);
    this.host.scene.add(g);
    this.fades.push({ obj: g, t: 0, max: 0.45, fn: (o, k) => {
      const e = backOut(Math.min(1, k * 3), 2);
      a.scale.set(size * 3 * e, size * 0.8 * e, 1);
      b.scale.set(size * 2 * e, size * 2 * e, 1);
      setOp(o, (1 - k) ** 1.5);
    } });
  }

  /** un piccolo sole scende dal cielo sul bersaglio: corona che ruota, raggi, e l'aria che trema */
  private risingSun(x: number, z: number, r: number, color: string) {
    const g = new THREE.Group();
    const halo = glowSprite(glowTex(), '#ff9a1f', 4, 0.8);
    const core = glowSprite(glowTex(), '#fff8d0', 1.6, 1);
    const crown1 = glowSprite(flareTex(), color, 3.2, 0.9);
    const crown2 = glowSprite(flareTex(), '#ffffff', 2.4, 0.8);
    g.add(halo, crown1, crown2, core);
    g.position.set(x, 9, z);
    this.host.scene.add(g);
    this.magicCircleAt(x, z, r, color, 0.6);
    this.fades.push({ obj: g, t: 0, max: 0.55, fn: (o, k) => {
      o.position.y = 9 - easeOutQuad(k) * 8.2;
      crown1.material.rotation += 0.08;
      crown2.material.rotation -= 0.11;
      const pulse = 1 + Math.sin(k * 40) * 0.08;
      halo.scale.setScalar(4 * pulse);
      for (let i = 0; i < 4; i++) {
        const a = Math.random() * Math.PI * 2;
        this.host.emit({ x: x + Math.cos(a) * 0.8, y: o.position.y, z: z + Math.sin(a) * 0.8, vx: Math.cos(a) * 2, vy: 1.5, vz: Math.sin(a) * 2, life: 0, max: 0.5, size: 0.1, color: col(i % 2 ? '#ffe066' : '#ff7a1a'), g: -1 });
      }
    } });
    this.later(0.55, () => {
      this.rays(x, z, col(color), 16, r);
      this.host.column(x, z, color);
      this.sphereFlash(x, 1, z, r * 0.8, '#fff3b0', 0.4);
      this.scorch(x, z, r);
      this.host.shake(0.9, 0.12);
    });
  }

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
    for (const r of this.rushes.values()) {
      this.host.scene.remove(r.g);
      dispose(r.g);
    }
    this.rushes.clear();
    for (const c of this.chunks) this.host.scene.remove(c.mesh);
    for (const f of this.fades) {
      this.host.scene.remove(f.obj);
      dispose(f.obj);
    }
    this.chunks = [];
    this.fades = [];
    for (const id of [...this.fallers.keys()]) this.zoneEnd(id);
    this.lightT = 1;
    this.light.intensity = 0;
  }
}
