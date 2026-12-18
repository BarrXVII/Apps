// La vista 3D: dungeon, personaggi, proiettili, zone, raccoglibili ed effetti. Legge lo stato del World e lo disegna.
import * as THREE from 'three';
import { FLOOR, PILLAR, WALL, tileAt, type DungeonData } from '../game/dungeon';
import type { GameEvent, Unit, World, Projectile, Zone, Pickup } from '../game/combat';
import { ENEMY_BY_ID } from '../game/enemies';
import { heroById, skinOf, RARITY_COLOR, type HeroDef } from '../game/heroes';
import { animateRig, buildEnemy, buildHero, buildSummon, type Rig } from './models';
import { PixelPipeline, pixelTextures, texColor } from './pixel';

interface UnitView {
  rig: Rig;
  bar?: THREE.Group;
  barFill?: THREE.Mesh;
  tint: string;
  face: number;
  /** secondi da quando è comparso: i mostri emergono dal pavimento */
  born: number;
  stars?: THREE.Group;
  bubble?: THREE.Mesh;
}

interface Particle {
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
}

interface Floater {
  el: HTMLDivElement;
  x: number;
  y: number;
  z: number;
  t: number;
  max: number;
}

const MAX_PARTICLES = 400;
const TORCH_LIGHTS = 5;

export class GameView {
  renderer: THREE.WebGLRenderer;
  private pixel: PixelPipeline;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 80);
  private overlay: HTMLElement;
  private time = 0;

  // luci
  private hemi = new THREE.HemisphereLight('#9fb4ff', '#2a2018', 1.1);
  private sun = new THREE.DirectionalLight('#ffe7c2', 1.4);
  private heroLight = new THREE.PointLight('#ffb766', 14, 10, 1.3);
  private torchLights: THREE.PointLight[] = [];

  // dungeon
  private level = new THREE.Group();
  private torches: { x: number; z: number; flame: THREE.Mesh; phase: number }[] = [];
  private stairs = new THREE.Group();
  private stairsGlow: THREE.Mesh | null = null;
  private seal: THREE.Mesh | null = null;

  // entità
  private units = new Map<number, UnitView>();
  private dying: { rig: Rig; t: number }[] = [];
  private projs = new Map<number, THREE.Object3D>();
  private zones = new Map<number, THREE.Group>();
  private picks = new Map<number, THREE.Object3D>();
  private heroRing: THREE.Mesh;
  private heroArrow: THREE.Mesh;

  // effetti
  private particles: Particle[] = [];
  private pMesh: THREE.InstancedMesh;
  private bolts: { line: THREE.Line; t: number }[] = [];
  private rings: { mesh: THREE.Mesh; t: number; max: number; r: number }[] = [];
  private floaters: Floater[] = [];
  private trauma = 0;
  private camTarget = new THREE.Vector3();

  // hub
  private hub = new THREE.Group();
  private hubRigs: Rig[] = [];
  mode: 'hub' | 'gioco' = 'hub';

  private tmp = new THREE.Vector3();
  private dummy = new THREE.Object3D();

  constructor(canvas: HTMLCanvasElement, overlay: HTMLElement) {
    this.overlay = overlay;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.pixel = new PixelPipeline(this.renderer);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene.add(this.hemi, this.sun, this.sun.target, this.heroLight);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -14;
    sc.right = 14;
    sc.top = 14;
    sc.bottom = -14;
    sc.near = 1;
    sc.far = 40;
    this.sun.shadow.bias = -0.0015;
    this.sun.shadow.normalBias = 0.03;
    for (let i = 0; i < TORCH_LIGHTS; i++) {
      const l = new THREE.PointLight('#ffb766', 0, 7, 1.4);
      this.torchLights.push(l);
      this.scene.add(l);
    }

    this.scene.add(this.level, this.hub);

    const pGeo = new THREE.BoxGeometry(1, 1, 1);
    this.pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), MAX_PARTICLES);
    this.pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.pMesh.count = 0;
    this.pMesh.frustumCulled = false;
    this.scene.add(this.pMesh);

    this.heroRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    this.heroRing.rotation.x = -Math.PI / 2;
    this.heroArrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }));
    this.heroArrow.rotation.x = Math.PI / 2;
    this.scene.add(this.heroRing, this.heroArrow);
    this.heroRing.visible = this.heroArrow.visible = false;

    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.pixel.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ───────────────────────── hub ─────────────────────────

  showHub(team: { def: HeroDef; skin: string }[]) {
    this.mode = 'hub';
    this.clearGame();
    this.level.clear();
    this.hub.clear();
    this.hubRigs = [];
    this.scene.background = new THREE.Color('#0e0c16');
    this.scene.fog = new THREE.Fog('#0e0c16', 10, 26);
    const tex = pixelTextures();
    const floorMat = new THREE.MeshStandardMaterial({ color: '#2a2535', roughness: 0.9, flatShading: true });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.2, 40), floorMat);
    floor.position.y = -0.1;
    floor.receiveShadow = true;
    this.hub.add(floor);
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.05, 0.95), new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.9, flatShading: true }), 400);
    let n = 0;
    for (let x = -8; x <= 8; x++)
      for (let z = -8; z <= 8; z++) {
        if (x * x + z * z > 64) continue;
        this.dummy.position.set(x, 0.02, z);
        this.dummy.rotation.set(0, ((x * 7 + z * 13) & 3) * (Math.PI / 2), 0);
        this.dummy.updateMatrix();
        tiles.setMatrixAt(n, this.dummy.matrix);
        tiles.setColorAt(n, new THREE.Color().setHSL(0.72, 0.14, 0.21 + ((x + z) & 1) * 0.04 + Math.random() * 0.03));
        n++;
      }
    tiles.count = n;
    tiles.receiveShadow = true;
    this.hub.add(tiles);
    this.dummy.rotation.set(0, 0, 0);
    // pilastri e torce sullo sfondo
    for (const x of [-4.5, 4.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4, 8), new THREE.MeshStandardMaterial({ map: tex.pillar, color: texColor('#4a4358'), flatShading: true }));
      p.position.set(x, 2, -3.2);
      p.castShadow = true;
      this.hub.add(p);
      const flame = this.flame('#ffb766');
      flame.position.set(x, 2.6, -2.65);
      this.hub.add(flame);
      this.torches.push({ x, z: -2.6, flame, phase: Math.random() * 10 });
    }
    const slots = [-1.6, 0, 1.6];
    team.forEach((m, i) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 10), new THREE.MeshStandardMaterial({ map: tex.cap, color: texColor('#544b66'), flatShading: true }));
      ped.position.set(slots[i], 0.15, i === 1 ? 0.3 : 0);
      ped.receiveShadow = ped.castShadow = true;
      this.hub.add(ped);
      const ringColor = RARITY_COLOR[m.def.rarity];
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.035, 4, 24), new THREE.MeshBasicMaterial({ color: ringColor, toneMapped: false }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(slots[i], 0.31, ped.position.z);
      this.hub.add(ring);
      const rig = buildHero(m.def, skinOf(m.def, m.skin));
      rig.root.position.set(slots[i], 0.3, ped.position.z);
      rig.root.rotation.y = -slots[i] * 0.18;
      this.hub.add(rig.root);
      this.hubRigs.push(rig);
    });
    this.sun.position.set(3, 9, 7);
    this.sun.target.position.set(0, 0, 0);
    this.heroLight.position.set(0, 3, 3.5);
    this.heroLight.intensity = 30;
    this.sun.intensity = 2.2;
    this.heroLight.color.set('#ffc98a');
    this.hemi.intensity = 1.6;
  }

  // ───────────────────────── partita ─────────────────────────

  private clearGame() {
    for (const v of this.units.values()) {
      this.disposeRig(v.rig);
      this.dropExtras(v);
    }
    this.units.clear();
    for (const o of this.projs.values()) this.scene.remove(o);
    this.projs.clear();
    for (const o of this.zones.values()) this.scene.remove(o);
    this.zones.clear();
    for (const o of this.picks.values()) this.scene.remove(o);
    this.picks.clear();
    for (const d of this.dying) this.disposeRig(d.rig);
    this.dying = [];
    for (const b of this.bolts) this.scene.remove(b.line);
    this.bolts = [];
    for (const r of this.rings) this.scene.remove(r.mesh);
    this.rings = [];
    this.particles = [];
    for (const f of this.floaters) f.el.remove();
    this.floaters = [];
    this.torches = [];
    this.heroRing.visible = this.heroArrow.visible = false;
  }

  private dropExtras(v: UnitView) {
    v.bar?.removeFromParent();
    v.stars?.removeFromParent();
    v.bubble?.removeFromParent();
  }

  private disposeRig(rig: Rig) {
    rig.root.removeFromParent();
  }

  setDungeon(d: DungeonData) {
    this.mode = 'gioco';
    this.clearGame();
    this.hub.clear();
    this.hubRigs = [];
    this.level.clear();
    const th = d.theme;
    this.scene.background = new THREE.Color(th.fog);
    this.scene.fog = new THREE.Fog(th.fog, 12, 30);
    this.hemi.intensity = 1.15;
    this.sun.intensity = 1.5;
    this.heroLight.color.set(th.light);
    this.heroLight.intensity = 16;

    let floors = 0;
    let walls = 0;
    let pillars = 0;
    const isEdgeWall = (x: number, y: number) => {
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (tileAt(d, x + ox, y + oy) !== WALL) return true;
      return false;
    };
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        const t = tileAt(d, x, y);
        if (t === FLOOR || t === PILLAR) floors++;
        if (t === PILLAR) pillars++;
        if (t === WALL && isEdgeWall(x, y)) walls++;
      }
    const tex = pixelTextures();
    const floorMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.2, 1), new THREE.MeshStandardMaterial({ map: tex.floor, roughness: 0.92, flatShading: true }), floors);
    const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.3, 1), new THREE.MeshStandardMaterial({ map: tex.brick, roughness: 0.95, flatShading: true }), walls);
    const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 0.12, 1.02), new THREE.MeshStandardMaterial({ map: tex.cap, color: texColor(th.wallTop), roughness: 0.9, flatShading: true }), walls);
    const pillarMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.42, 1.9, 8), new THREE.MeshStandardMaterial({ map: tex.pillar, color: texColor(th.wallTop), roughness: 0.9, flatShading: true }), Math.max(1, pillars));
    floorMesh.receiveShadow = true;
    wallMesh.receiveShadow = wallMesh.castShadow = true;
    capMesh.receiveShadow = true;
    pillarMesh.castShadow = pillarMesh.receiveShadow = true;
    const c1 = texColor(th.floor);
    const c2 = texColor(th.floor2);
    const col = new THREE.Color();
    let fi = 0;
    let wi = 0;
    let pi = 0;
    let seed = d.floor * 977;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        const t = tileAt(d, x, y);
        if (t === FLOOR || t === PILLAR) {
          this.dummy.position.set(x + 0.5, -0.1, y + 0.5);
          this.dummy.rotation.set(0, Math.floor(rnd() * 4) * (Math.PI / 2), 0);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          floorMesh.setMatrixAt(fi, this.dummy.matrix);
          col.copy((x + y) & 1 ? c1 : c2).multiplyScalar(0.94 + rnd() * 0.12);
          floorMesh.setColorAt(fi++, col);
          this.dummy.rotation.set(0, 0, 0);
        }
        if (t === PILLAR) {
          this.dummy.position.set(x + 0.5, 0.95, y + 0.5);
          this.dummy.updateMatrix();
          pillarMesh.setMatrixAt(pi++, this.dummy.matrix);
        }
        if (t === WALL && isEdgeWall(x, y)) {
          const hgt = 1 + rnd() * 0.12;
          this.dummy.position.set(x + 0.5, 0.65 * hgt, y + 0.5);
          this.dummy.scale.set(1, hgt, 1);
          this.dummy.updateMatrix();
          wallMesh.setMatrixAt(wi, this.dummy.matrix);
          col.copy(texColor(th.wall, 1.5)).multiplyScalar(0.92 + rnd() * 0.16);
          wallMesh.setColorAt(wi, col);
          this.dummy.position.set(x + 0.5, 1.3 * hgt + 0.06, y + 0.5);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          capMesh.setMatrixAt(wi++, this.dummy.matrix);
        }
      }
    this.level.add(floorMesh, wallMesh, capMesh);
    if (pillars) this.level.add(pillarMesh);

    // Detriti, ossa e funghi qua e là
    const debris = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.09), new THREE.MeshStandardMaterial({ color: th.wallTop, flatShading: true }), 300);
    let di = 0;
    for (let y = 0; y < d.h && di < 300; y++)
      for (let x = 0; x < d.w && di < 300; x++) {
        if (tileAt(d, x, y) !== FLOOR || rnd() > 0.07) continue;
        this.dummy.position.set(x + 0.2 + rnd() * 0.6, 0.02, y + 0.2 + rnd() * 0.6);
        this.dummy.rotation.set(rnd() * 3, rnd() * 3, 0);
        const s = 0.6 + rnd() * 1.2;
        this.dummy.scale.set(s, s * 0.6, s);
        this.dummy.updateMatrix();
        debris.setMatrixAt(di++, this.dummy.matrix);
      }
    debris.count = di;
    debris.receiveShadow = true;
    this.level.add(debris);

    // Torce
    for (const t of d.torches) {
      const x = t.x + 0.5 + t.nx * 0.56;
      const z = t.y + 0.5 + t.ny * 0.56;
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.34, 5), new THREE.MeshStandardMaterial({ color: '#4e342e' }));
      stick.position.set(x, 0.95, z);
      stick.rotation.set(t.ny * 0.4, 0, -t.nx * 0.4);
      const flame = this.flame(th.light);
      flame.position.set(x + t.nx * 0.07, 1.2, z + t.ny * 0.07);
      this.level.add(stick, flame);
      this.torches.push({ x, z, flame, phase: rnd() * 10 });
    }

    // Scale
    this.stairs = new THREE.Group();
    const sx = d.stairs.x + 0.5;
    const sz = d.stairs.y + 0.5;
    const hole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.4), new THREE.MeshBasicMaterial({ color: '#020203' }));
    hole.position.set(0, 0.005, 0);
    this.stairs.add(hole);
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: th.wallTop, flatShading: true }));
      st.position.set(0, -0.03 - i * 0.1, -0.45 + i * 0.3);
      this.stairs.add(st);
    }
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 4, 4), new THREE.MeshStandardMaterial({ color: th.wallTop, flatShading: true }));
    frame.rotation.set(Math.PI / 2, 0, Math.PI / 4);
    frame.position.y = 0.05;
    this.stairs.add(frame);
    this.stairsGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.6, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#7cf7ff', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    this.stairsGlow.position.y = 0.8;
    this.stairs.add(this.stairsGlow);
    if (d.boss) {
      this.seal = new THREE.Mesh(new THREE.CircleGeometry(0.9, 6), new THREE.MeshBasicMaterial({ color: '#ff3355', transparent: true, opacity: 0.7, toneMapped: false }));
      this.seal.rotation.x = -Math.PI / 2;
      this.seal.position.y = 0.06;
      this.stairs.add(this.seal);
    } else this.seal = null;
    this.stairs.position.set(sx, 0, sz);
    this.level.add(this.stairs);

    this.camTarget.set(d.start.x + 0.5, 0, d.start.y + 0.5);
  }

  private flame(color: string): THREE.Mesh {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), new THREE.MeshBasicMaterial({ color: '#fff6d5', toneMapped: false }));
    core.position.y = -0.03;
    m.add(core);
    return m;
  }

  // ───────────────────────── eventi ─────────────────────────

  consume(events: GameEvent[]) {
    for (const e of events) {
      switch (e.k) {
        case 'danno':
          this.floatText(e.x, 1.4, e.z, e.heal ? `+${e.amount}` : `${e.amount}`, e.heal ? 'heal' : e.team === 'eroi' ? 'hurt' : e.crit ? 'crit' : 'dmg');
          if (!e.heal) this.burst(e.x, 0.7, e.z, e.team === 'eroi' ? '#ff5d5d' : '#ffe0a3', e.crit ? 9 : 4, 2.5);
          break;
        case 'testo':
          this.floatText(e.x, 1.9, e.z, e.text, 'info', e.color);
          break;
        case 'boom':
          this.ring(e.x, e.z, e.r, e.color);
          this.burst(e.x, 0.4, e.z, e.color, Math.min(40, 8 + e.r * 6), 2 + e.r * 1.4);
          break;
        case 'fulmine':
          this.bolt(e.pts, e.color);
          break;
        case 'morte':
          this.burst(e.x, 0.5, e.z, e.color, e.boss ? 80 : 16, e.boss ? 7 : 3.5);
          break;
        case 'scuoti':
          this.trauma = Math.min(1, this.trauma + e.amount);
          break;
      }
    }
  }

  private floatText(x: number, y: number, z: number, text: string, kind: string, color?: string) {
    if (this.floaters.length > 40) {
      const old = this.floaters.shift();
      old?.el.remove();
    }
    const el = document.createElement('div');
    el.className = `floater ${kind}`;
    el.textContent = text;
    if (color) el.style.color = color;
    this.overlay.appendChild(el);
    this.floaters.push({ el, x: x + (Math.random() - 0.5) * 0.4, y, z, t: 0, max: kind === 'info' ? 1.1 : 0.8 });
  }

  private burst(x: number, y: number, z: number, color: string, n: number, speed: number) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.6);
      this.particles.push({ x, y, z, vx: Math.cos(a) * s, vy: 1.5 + Math.random() * speed, vz: Math.sin(a) * s, life: 0, max: 0.35 + Math.random() * 0.4, size: 0.06 + Math.random() * 0.07, color: c });
    }
  }

  private ring(x: number, z: number, r: number, color: string) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.08, z);
    this.scene.add(m);
    this.rings.push({ mesh: m, t: 0, max: 0.45, r });
  }

  private bolt(pts: [number, number][], color: string) {
    const v: THREE.Vector3[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[i + 1];
      const vertical = Math.abs(bz - az) > 4 && Math.abs(bx - ax) < 1;
      for (let s = 0; s <= 6; s++) {
        const t = s / 6;
        const j = s === 0 || s === 6 ? 0 : 0.25;
        if (vertical) v.push(new THREE.Vector3(ax + (Math.random() - 0.5) * j, 0.6 + t * 7, az + (Math.random() - 0.5) * j));
        else v.push(new THREE.Vector3(ax + (bx - ax) * t + (Math.random() - 0.5) * j, 0.7 + (Math.random() - 0.5) * j, az + (bz - az) * t + (Math.random() - 0.5) * j));
      }
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color, transparent: true, toneMapped: false }));
    this.scene.add(line);
    this.bolts.push({ line, t: 0 });
  }

  // ───────────────────────── fotogramma ─────────────────────────

  frame(dt: number, world: World | null) {
    this.time += dt;
    if (this.mode === 'hub') this.frameHub(dt);
    else if (world) this.frameGame(dt, world);
    this.updateFx(dt);
    this.pixel.render(this.scene, this.camera);
    this.updateFloaters(dt);
  }

  private frameHub(dt: number) {
    const t = this.time;
    this.hubRigs.forEach((r, i) => {
      animateRig(r, t + i, false, 9, 9);
      r.root.rotation.y = Math.sin(t * 0.5 + i) * 0.35;
    });
    for (const tr of this.torches) {
      const f = 1 + Math.sin(t * 13 + tr.phase) * 0.12 + Math.sin(t * 7.3 + tr.phase) * 0.08;
      tr.flame.scale.set(f, f * 1.1, f);
    }
    const aspect = this.camera.aspect;
    // Le tre statue devono stare tutte nell'inquadratura, anche in verticale.
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hHalf = Math.atan(Math.tan(vfov / 2) * aspect);
    const dist = Math.max(6.2, 2.6 / Math.tan(hHalf));
    this.camera.position.set(Math.sin(t * 0.1) * 0.4, 1.6 + dist * 0.12, dist);
    this.camera.lookAt(0, aspect < 0.8 ? 0.2 - dist * 0.03 : 0.75, 0);
    void dt;
  }

  private frameGame(dt: number, w: World) {
    const h = w.hero;
    const t = this.time;

    // Camera dall'alto, un po' inclinata; si allontana sugli schermi stretti.
    this.camTarget.x += (h.x - this.camTarget.x) * Math.min(1, dt * 7);
    this.camTarget.z += (h.z - this.camTarget.z) * Math.min(1, dt * 7);
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hHalf = Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const distance = Math.min(24, Math.max(11.5, 8.6 / (2 * Math.tan(hHalf))));
    const elev = (55 * Math.PI) / 180;
    const shake = this.trauma * this.trauma * 0.45;
    this.camera.position.set(
      this.camTarget.x + (Math.random() - 0.5) * shake,
      Math.sin(elev) * distance + (Math.random() - 0.5) * shake,
      this.camTarget.z + Math.cos(elev) * distance,
    );
    this.camera.lookAt(this.camTarget.x, 0.5, this.camTarget.z);
    this.trauma = Math.max(0, this.trauma - dt * 1.6);

    // Luci che seguono l'eroe
    this.sun.position.set(h.x - 5, 12, h.z + 6);
    this.sun.target.position.set(h.x, 0, h.z);
    this.heroLight.position.set(h.x, 2.4, h.z + 0.4);
    const sorted = this.torches
      .map((tr) => ({ tr, d: (tr.x - h.x) ** 2 + (tr.z - h.z) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, TORCH_LIGHTS);
    this.torchLights.forEach((l, i) => {
      const s = sorted[i];
      if (!s || s.d > 260) {
        l.intensity = 0;
        return;
      }
      l.position.set(s.tr.x, 1.4, s.tr.z);
      l.color.copy((s.tr.flame.material as THREE.MeshBasicMaterial).color);
      l.intensity = 7 * (1 + Math.sin(t * 13 + s.tr.phase) * 0.08 + Math.sin(t * 7.7 + s.tr.phase) * 0.06);
    });
    for (const tr of this.torches) {
      const f = 1 + Math.sin(t * 13 + tr.phase) * 0.14 + Math.sin(t * 7.3 + tr.phase) * 0.1;
      tr.flame.scale.set(f, f * 1.15, f);
    }

    // Scale
    if (this.stairsGlow) {
      this.stairsGlow.visible = w.stairsOpen;
      (this.stairsGlow.material as THREE.MeshBasicMaterial).opacity = 0.14 + Math.sin(t * 3) * 0.06;
      this.stairsGlow.rotation.y = t * 0.6;
    }
    if (this.seal) this.seal.visible = !w.stairsOpen;

    // Unità
    const seen = new Set<number>();
    for (const u of w.units) {
      if (u.dead) continue;
      seen.add(u.id);
      let v = this.units.get(u.id);
      if (!v) {
        v = this.makeUnitView(u, w);
        this.units.set(u.id, v);
      }
      this.syncUnit(v, u, dt, w);
    }
    for (const [id, v] of this.units) {
      if (seen.has(id)) continue;
      this.units.delete(id);
      this.dropExtras(v);
      v.rig.root.rotation.order = 'YXZ';
      this.dying.push({ rig: v.rig, t: 0 });
    }
    // morte: crolla all'indietro (chi vola precipita), poi sprofonda nel pavimento
    for (const d of this.dying) {
      d.t += dt;
      const r = d.rig;
      const fall = Math.min(1, d.t / 0.35);
      const ease = 1 - (1 - fall) * (1 - fall);
      if (r.hover > 0) r.body.position.y = Math.max(0.1, r.hover * (1 - ease));
      r.root.rotation.x = -ease * (r.kind === 'umano' || r.kind === 'fantasma' ? 1.45 : 0.4);
      r.root.rotation.z = r.kind === 'quadrupede' || r.kind === 'ragno' ? ease * 2.6 : 0;
      if (r.legL) r.legL.rotation.x = ease * 0.5;
      if (r.armL) r.armL.rotation.x = -ease * 1.8;
      if (r.armR) r.armR.rotation.x = -ease * 1.5;
      if (d.t > 0.45) r.root.position.y -= dt * 1.2;
      if (d.t > 0.6) r.root.scale.setScalar(Math.max(0.001, r.root.scale.x * (1 - dt * 6)));
    }
    this.dying = this.dying.filter((d) => {
      if (d.t < 0.85) return true;
      this.disposeRig(d.rig);
      return false;
    });

    // Anello sotto l'eroe
    const slot = w.team[w.active];
    this.heroRing.visible = this.heroArrow.visible = !h.dead;
    this.heroRing.position.set(h.x, 0.04, h.z);
    (this.heroRing.material as THREE.MeshBasicMaterial).color.set(RARITY_COLOR[slot.def.rarity]);
    this.heroRing.scale.setScalar(h.scale);
    this.heroArrow.position.set(h.x + Math.sin(h.face) * 0.8 * h.scale, 0.06, h.z + Math.cos(h.face) * 0.8 * h.scale);
    this.heroArrow.rotation.set(Math.PI / 2, 0, -h.face + Math.PI);
    this.heroArrow.rotation.order = 'YXZ';
    this.heroArrow.rotation.set(-Math.PI / 2, h.face, 0);

    this.syncProjectiles(w.projectiles, dt);
    this.syncZones(w.zones);
    this.syncPickups(w.pickups);
  }

  private makeUnitView(u: Unit, w: World): UnitView {
    let rig: Rig;
    if (u.kind === 'eroe') {
      const s = w.team[u.slot];
      const def = heroById(s.def.id);
      rig = buildHero(def, skinOf(def, s.skin));
    } else if (u.kind === 'evocato') rig = buildSummon(u.defId);
    else rig = buildEnemy(ENEMY_BY_ID[u.defId]);
    rig.root.position.set(u.x, 0, u.z);
    rig.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    this.scene.add(rig.root);
    const v: UnitView = { rig, tint: '', face: u.face, born: u.kind === 'eroe' ? 1 : 0 };
    if (u.team === 'mostri' && !u.boss) {
      const bar = new THREE.Group();
      // cornice di bronzo, fondo nero e sangue
      const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.15), new THREE.MeshBasicMaterial({ color: '#6b5537', depthTest: false, toneMapped: false }));
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.09), new THREE.MeshBasicMaterial({ color: '#0a0506', depthTest: false, toneMapped: false }));
      const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.06), new THREE.MeshBasicMaterial({ color: '#d0202e', depthTest: false, toneMapped: false }));
      bg.position.z = 0.001;
      fill.position.z = 0.002;
      frame.renderOrder = 10;
      bg.renderOrder = 11;
      fill.renderOrder = 12;
      bar.add(frame, bg, fill);
      bar.visible = false;
      this.scene.add(bar);
      v.bar = bar;
      v.barFill = fill;
    }
    return v;
  }

  private syncUnit(v: UnitView, u: Unit, dt: number, w: World) {
    const rig = v.rig;
    v.born += dt;
    // comparsa: emerge dal pavimento con un piccolo rimbalzo
    const rise = Math.min(1, v.born / 0.4);
    rig.root.position.set(u.x, rise < 1 ? -(1 - rise) * (1 - rise) * rig.height * 0.8 : 0, u.z);
    // rotazione morbida
    let da = u.face - v.face;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    v.face += da * Math.min(1, dt * 14);
    rig.root.rotation.y = v.face;
    const sc = u.scale;
    const cur = rig.root.scale.x;
    rig.root.scale.setScalar(cur + (sc - cur) * Math.min(1, dt * 6));
    const frozen = u.freeze > 0;
    animateRig(rig, frozen ? 0 : this.time + u.id * 0.37, u.moving && !frozen, u.atkAnim, u.castAnim, u.kind === 'eroe' ? 1 : 0.8 + (u.spd / 5) * 0.4, u.hitFlash);

    // Colore di stato: colpito, congelato, in fiamme, sotto incantesimo
    let tint = '';
    if (u.hitFlash > 0) tint = '#ffffff';
    else if (frozen) tint = '#5ab4ff';
    else if (u.burn > 0) tint = Math.sin(this.time * 20) > 0 ? '#ff5a00' : '';
    else if (u.bleed > 0) tint = '#8b0000';
    else if (u.state === 'carica-mira') tint = '#ff2222';
    if (tint !== v.tint) {
      v.tint = tint;
      for (const m of rig.mats) {
        if (tint) {
          m.emissive.set(tint);
          m.emissiveIntensity = tint === '#ffffff' ? 0.9 : 0.6;
        } else {
          m.emissive.copy(m.userData.baseEmissive as THREE.Color);
          m.emissiveIntensity = m.userData.baseEI as number;
        }
      }
    }

    // Barra della vita dei mostri
    if (v.bar && v.barFill) {
      const show = u.hp < u.maxHp;
      v.bar.visible = show;
      if (show) {
        v.bar.position.set(u.x, rig.height * u.scale + 0.35 + rig.hover, u.z);
        v.bar.quaternion.copy(this.camera.quaternion);
        const k = Math.max(0, u.hp / u.maxHp);
        v.barFill.scale.x = Math.max(0.001, k);
        v.barFill.position.x = -0.33 * (1 - k);
      }
    }

    // Stelline dello stordimento
    if (u.stun > 0) {
      if (!v.stars) {
        v.stars = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), new THREE.MeshBasicMaterial({ color: '#ffe066', toneMapped: false }));
          s.position.set(Math.cos((i / 3) * Math.PI * 2) * 0.3, 0, Math.sin((i / 3) * Math.PI * 2) * 0.3);
          v.stars.add(s);
        }
        this.scene.add(v.stars);
      }
      v.stars.visible = true;
      v.stars.position.set(u.x, rig.height * u.scale + 0.2, u.z);
      v.stars.rotation.y = this.time * 6;
    } else if (v.stars) v.stars.visible = false;

    // Scudo
    if (u.shield > 0) {
      if (!v.bubble) {
        v.bubble = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe28a', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
        this.scene.add(v.bubble);
      }
      v.bubble.visible = true;
      v.bubble.position.set(u.x, 0.6 * u.scale, u.z);
      v.bubble.scale.setScalar(u.scale * (1 + Math.sin(this.time * 5) * 0.03));
    } else if (v.bubble) v.bubble.visible = false;

    // Canalizzazioni: fiato di fuoco e lame
    if (u.channel) {
      if (u.channel.kind === 'soffio' && Math.random() < 0.9) {
        const a = u.face + (Math.random() - 0.5) * 0.9;
        const s = 6 + Math.random() * 3;
        this.particles.push({ x: u.x + Math.sin(u.face) * 0.4, y: 0.9 * u.scale, z: u.z + Math.cos(u.face) * 0.4, vx: Math.sin(a) * s, vy: Math.random(), vz: Math.cos(a) * s, life: 0, max: 0.4, size: 0.12 + Math.random() * 0.1, color: new THREE.Color(Math.random() < 0.5 ? '#ff7b00' : '#ffd000') });
      } else if (u.channel.kind === 'lame') {
        rig.root.rotation.y = this.time * 25;
        if (Math.random() < 0.6) this.burst(u.x, 0.6, u.z, '#cfd8e3', 1, 4);
      }
    }
    void w;
  }

  private syncProjectiles(ps: Projectile[], dt: number) {
    const seen = new Set<number>();
    for (const p of ps) {
      seen.add(p.id);
      let o = this.projs.get(p.id);
      if (!o) {
        o = this.makeProjectile(p);
        this.projs.set(p.id, o);
        this.scene.add(o);
      }
      o.position.set(p.x, p.kind === 'tornado' ? 0.1 : 0.75, p.z);
      o.rotation.y = Math.atan2(p.vx, p.vz);
      if (p.kind === 'tornado') o.children[0].rotation.y += dt * 20;
      if (p.kind === 'stella' || p.kind === 'magia' || p.kind === 'fuoco' || p.kind === 'dardo') {
        if (Math.random() < 0.5) this.particles.push({ x: p.x, y: 0.75, z: p.z, vx: 0, vy: 0.3, vz: 0, life: 0, max: 0.25, size: 0.07, color: new THREE.Color(p.color) });
      }
    }
    for (const [id, o] of this.projs) {
      if (seen.has(id)) continue;
      this.scene.remove(o);
      this.projs.delete(id);
    }
  }

  private makeProjectile(p: Projectile): THREE.Object3D {
    const g = new THREE.Group();
    const basic = (c: string, opacity = 1) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: opacity < 1, opacity });
    switch (p.kind) {
      case 'freccia':
      case 'osso': {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4), new THREE.MeshStandardMaterial({ color: p.kind === 'osso' ? '#e8e2d0' : '#8d6e63' }));
        shaft.rotation.x = Math.PI / 2;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), basic(p.kind === 'osso' ? '#f1e9d2' : '#e0e0e0'));
        tip.rotation.x = Math.PI / 2;
        tip.position.z = 0.34;
        g.add(shaft, tip);
        break;
      }
      case 'tornado': {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#cae9ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
        c.rotation.x = Math.PI;
        c.position.y = 0.7;
        g.add(c);
        break;
      }
      case 'pugno':
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.36), new THREE.MeshStandardMaterial({ color: '#8b8c89', emissive: '#7ae7ff', emissiveIntensity: 0.4, flatShading: true })));
        break;
      case 'gelo': {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 5), new THREE.MeshStandardMaterial({ color: '#cdeeff', emissive: '#5ab4ff', emissiveIntensity: 0.9, flatShading: true }));
        c.rotation.x = Math.PI / 2;
        g.add(c);
        break;
      }
      default: {
        const s = new THREE.Mesh(new THREE.SphereGeometry(p.r, 8, 6), basic(p.color));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.8, 8, 6), basic(p.color, 0.3));
        g.add(s, halo);
      }
    }
    return g;
  }

  private syncZones(zs: Zone[]) {
    const seen = new Set<number>();
    for (const z of zs) {
      seen.add(z.id);
      let g = this.zones.get(z.id);
      if (!g) {
        g = this.makeZone(z);
        this.zones.set(z.id, g);
        this.scene.add(g);
      }
      const warn = g.userData.warn as THREE.Mesh;
      const fill = g.userData.fill as THREE.Mesh;
      const area = g.userData.area as THREE.Mesh;
      const total = g.userData.delay as number;
      if (z.delay > 0) {
        warn.visible = fill.visible = true;
        area.visible = false;
        const k = total > 0 ? 1 - z.delay / total : 1;
        fill.scale.setScalar(Math.max(0.01, k));
        (fill.material as THREE.MeshBasicMaterial).opacity = 0.25 + k * 0.25;
      } else {
        warn.visible = fill.visible = false;
        area.visible = !z.once;
        (area.material as THREE.MeshBasicMaterial).opacity = 0.22 + Math.sin(this.time * 6) * 0.06;
        if (z.kind === 'pioggia' && Math.random() < 0.8) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * z.r;
          this.particles.push({ x: z.x + Math.cos(a) * r, y: 4, z: z.z + Math.sin(a) * r, vx: 0, vy: -16, vz: 0, life: 0, max: 0.24, size: 0.06, color: new THREE.Color('#eef6c8') });
        }
        if ((z.kind === 'lava' || z.kind === 'giardino') && Math.random() < 0.3) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * z.r;
          this.particles.push({ x: z.x + Math.cos(a) * r, y: 0.1, z: z.z + Math.sin(a) * r, vx: 0, vy: 1.4, vz: 0, life: 0, max: 0.6, size: 0.08, color: new THREE.Color(z.color) });
        }
      }
    }
    for (const [id, g] of this.zones) {
      if (seen.has(id)) continue;
      this.scene.remove(g);
      this.zones.delete(id);
    }
  }

  private makeZone(z: Zone): THREE.Group {
    const g = new THREE.Group();
    g.position.set(z.x, 0.06, z.z);
    const hostile = z.team === 'mostri';
    const wc = hostile ? '#ff3b3b' : z.color;
    const mk = (geo: THREE.BufferGeometry, color: string, opacity: number) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    const warn = mk(new THREE.RingGeometry(z.r * 0.94, z.r, 40), wc, 0.85);
    const fill = mk(new THREE.CircleGeometry(z.r, 40), wc, 0.3);
    const area = mk(new THREE.CircleGeometry(z.r, 40), z.color, 0.25);
    fill.position.y = 0.005;
    g.add(warn, fill, area);
    g.userData = { warn, fill, area, delay: z.delay };
    if (z.kind === 'ragnatela') {
      for (let i = 0; i < 6; i++) {
        const l = mk(new THREE.PlaneGeometry(z.r * 2, 0.03), '#f0f0ff', 0.6);
        l.rotation.z = (i / 6) * Math.PI;
        l.position.y = 0.01;
        g.add(l);
      }
    }
    return g;
  }

  private syncPickups(ps: Pickup[]) {
    const seen = new Set<number>();
    for (const p of ps) {
      seen.add(p.id);
      let o = this.picks.get(p.id);
      if (!o) {
        o = this.makePickup(p);
        this.picks.set(p.id, o);
        this.scene.add(o);
      }
      if (p.kind === 'forziere') {
        const lid = o.userData.lid as THREE.Object3D;
        lid.rotation.x += ((p.open ? -1.9 : 0) - lid.rotation.x) * 0.2;
        continue;
      }
      const hop = p.t < 0.35 ? Math.sin((Math.max(0, p.t) / 0.35) * Math.PI) * 0.6 : 0;
      o.position.set(p.x, 0.3 + hop + Math.sin(this.time * 4 + p.id) * 0.06, p.z);
      o.rotation.y = this.time * 3 + p.id;
    }
    for (const [id, o] of this.picks) {
      if (seen.has(id)) continue;
      this.scene.remove(o);
      this.picks.delete(id);
    }
  }

  private makePickup(p: Pickup): THREE.Object3D {
    if (p.kind === 'moneta') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#b8860b', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }));
      m.rotation.x = Math.PI / 2;
      const g = new THREE.Group();
      g.add(m);
      return g;
    }
    if (p.kind === 'cibo') {
      const g = new THREE.Group();
      const meat = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#c2642d', emissive: '#5a2a0a', emissiveIntensity: 0.5, flatShading: true }));
      meat.scale.set(1, 0.85, 1.25);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.24, 5), new THREE.MeshStandardMaterial({ color: '#fff8e1' }));
      bone.rotation.x = Math.PI / 2;
      bone.position.z = -0.22;
      g.add(meat, bone);
      return g;
    }
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#8d5a2b', flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: '#ffd23f', metalness: 0.6, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.36, 0.48), wood);
    base.position.y = 0.18;
    base.castShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.5), gold);
    band.position.y = 0.3;
    const lid = new THREE.Group();
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.48), wood);
    lidMesh.position.set(0, 0.08, 0.24);
    const lock = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.04), gold);
    lock.position.set(0, 0, 0.49);
    lid.add(lidMesh, lock);
    lid.position.set(0, 0.36, -0.24);
    g.add(base, band, lid);
    g.userData.lid = lid;
    g.position.set(p.x, 0, p.z);
    g.rotation.y = Math.PI;
    return g;
  }

  private updateFx(dt: number) {
    // particelle
    let n = 0;
    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.max) continue;
      p.vy -= 9 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.03, p.y + p.vy * dt);
      p.z += p.vz * dt;
      p.vx *= 0.96;
      p.vz *= 0.96;
      const k = 1 - p.life / p.max;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.rotation.set(p.life * 5, p.life * 4, 0);
      this.dummy.scale.setScalar(p.size * (0.4 + k * 0.6));
      this.dummy.updateMatrix();
      this.pMesh.setMatrixAt(n, this.dummy.matrix);
      this.pMesh.setColorAt(n, p.color);
      n++;
      alive.push(p);
    }
    this.particles = alive;
    this.pMesh.count = n;
    this.pMesh.instanceMatrix.needsUpdate = true;
    if (this.pMesh.instanceColor) this.pMesh.instanceColor.needsUpdate = true;

    for (const r of this.rings) {
      r.t += dt;
      const k = r.t / r.max;
      r.mesh.scale.setScalar(Math.max(0.01, r.r * (0.3 + k * 0.7)));
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
    }
    this.rings = this.rings.filter((r) => {
      if (r.t < r.max) return true;
      this.scene.remove(r.mesh);
      return false;
    });
    for (const b of this.bolts) {
      b.t += dt;
      (b.line.material as THREE.LineBasicMaterial).opacity = 1 - b.t / 0.3;
    }
    this.bolts = this.bolts.filter((b) => {
      if (b.t < 0.3) return true;
      this.scene.remove(b.line);
      return false;
    });
  }

  private updateFloaters(dt: number) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.floaters = this.floaters.filter((f) => {
      f.t += dt;
      if (f.t >= f.max) {
        f.el.remove();
        return false;
      }
      this.tmp.set(f.x, f.y + f.t * 1.2, f.z).project(this.camera);
      const x = (this.tmp.x * 0.5 + 0.5) * w;
      const y = (-this.tmp.y * 0.5 + 0.5) * h;
      const k = f.t / f.max;
      f.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${k < 0.15 ? 0.6 + k * 4 : 1})`;
      f.el.style.opacity = String(k > 0.7 ? (1 - k) / 0.3 : 1);
      return true;
    });
  }
}
