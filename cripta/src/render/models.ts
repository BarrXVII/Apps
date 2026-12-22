// Modelli low-poly costruiti con forme semplici: eroi (con skin), mostri, boss ed evocazioni.
import * as THREE from 'three';
import { buildGranchio } from './granchio';
import { retroSnap } from './retro';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Extra, HeroDef, Skin, Hat, Weapon, HairStyle } from '../game/heroes';
import type { EnemyDef } from '../game/enemies';
import type { GearDef } from '../game/gear';
import { swing, recoilCurve, easeOutCubic, easeOutQuad, easeInQuad, easeInOutSine, backOut, clamp01 } from './motion';

export interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  legL?: THREE.Object3D;
  legR?: THREE.Object3D;
  armL?: THREE.Object3D;
  armR?: THREE.Object3D;
  head?: THREE.Object3D;
  wings?: THREE.Object3D[];
  extraLegs?: THREE.Object3D[];
  mats: THREE.MeshStandardMaterial[];
  height: number;
  hover: number;
  kind: 'umano' | 'quadrupede' | 'melma' | 'volante' | 'ragno' | 'torretta' | 'fantasma';
  /** mandibola che si apre (morso, risata, ringhio) */
  jaw?: THREE.Object3D;
  /** mantelli, stracci e catene che ondeggiano col movimento */
  sway?: THREE.Object3D[];
  /** segmenti di coda che scodinzolano */
  wag?: THREE.Object3D[];
  /** gruppi che ruotano su sé stessi (rune, bolle, braci) */
  spin?: THREE.Object3D[];
  /** materiali luminosi che pulsano */
  pulse?: THREE.MeshStandardMaterial[];
  /** stile dell'attacco */
  style?: AttackStyle;
  /** punta dell'arma nello spazio del braccio destro: da qui parte la scia dei colpi */
  tip?: THREE.Vector3;
  /** peso (1 = un eroe): chi pesa parte e si ferma piano, chi è leggero scatta */
  mass?: number;
  /** faccia di dolore (occhi strizzati, bocca aperta): si vede per un attimo quando viene colpito */
  pain?: THREE.Object3D;
}

export type AttackStyle = 'fendente' | 'affondo' | 'tiro' | 'incanto' | 'schianto' | 'morso' | 'artiglio';

/**
 * Scatola con gli spigoli smussati: 24 vertici, 44 triangoli. Con l'ombreggiatura piatta lo
 * smusso dà ai pezzi un bordo di luce (non sembrano più mattoncini incollati) e le normali
 * morbide fanno gonfiare il contorno scuro senza crepe sugli angoli.
 */
function chamferBox(w: number, h: number, d: number, c: number): THREE.BufferGeometry {
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const pos: number[] = [];
  // per ogni angolo tre vertici: sulla faccia x, sulla faccia y e sulla faccia z
  const vi = (sx: number, sy: number, sz: number, axis: number) => ((((sx > 0 ? 1 : 0) * 2 + (sy > 0 ? 1 : 0)) * 2 + (sz > 0 ? 1 : 0)) * 3 + axis);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        pos.push(sx * hx, sy * (hy - c), sz * (hz - c));
        pos.push(sx * (hx - c), sy * hy, sz * (hz - c));
        pos.push(sx * (hx - c), sy * (hy - c), sz * hz);
      }
  const polys: number[][] = [];
  const S = [-1, 1];
  const corner = (a: number, sa: number, b: number, sb: number, cc: number, sc: number, axis: number) => {
    const v = [0, 0, 0];
    v[a] = sa;
    v[b] = sb;
    v[cc] = sc;
    return vi(v[0], v[1], v[2], axis);
  };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, cc = (a + 2) % 3;
    for (const sa of S) polys.push([corner(a, sa, b, -1, cc, -1, a), corner(a, sa, b, 1, cc, -1, a), corner(a, sa, b, 1, cc, 1, a), corner(a, sa, b, -1, cc, 1, a)]);
    // spigoli paralleli all'asse a
    for (const sb of S) for (const sc of S) polys.push([corner(a, -1, b, sb, cc, sc, b), corner(a, -1, b, sb, cc, sc, cc), corner(a, 1, b, sb, cc, sc, cc), corner(a, 1, b, sb, cc, sc, b)]);
  }
  for (const sx of S) for (const sy of S) for (const sz of S) polys.push([vi(sx, sy, sz, 0), vi(sx, sy, sz, 1), vi(sx, sy, sz, 2)]);
  const idx: number[] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (const p of polys)
    for (let i = 1; i < p.length - 1; i++) {
      let t = [p[0], p[i], p[i + 1]];
      A.fromArray(pos, t[0] * 3);
      B.fromArray(pos, t[1] * 3);
      C.fromArray(pos, t[2] * 3);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      // solido convesso centrato nell'origine: la normale deve puntare verso l'esterno
      if (n.dot(A.add(B).add(C)) < 0) t = [t[0], t[2], t[1]];
      idx.push(...t);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

class Kit {
  mats: THREE.MeshStandardMaterial[] = [];
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  mat(color: string, o: { emissive?: string; ei?: number; opacity?: number; rough?: number; metal?: number } = {}) {
    const key = `${color}|${o.emissive ?? ''}|${o.ei ?? 0}|${o.opacity ?? 1}|${o.rough ?? 0.8}|${o.metal ?? 0}`;
    let m = this.cache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: o.rough ?? 0.8,
        metalness: o.metal ?? 0,
        flatShading: true,
        emissive: new THREE.Color(o.emissive ?? '#000000'),
        emissiveIntensity: o.ei ?? 1,
        transparent: (o.opacity ?? 1) < 1,
        opacity: o.opacity ?? 1,
      });
      m.userData.baseEmissive = m.emissive.clone();
      m.userData.baseEI = m.emissiveIntensity;
      this.cache.set(key, m);
      this.mats.push(m);
    }
    return m;
  }
  mesh(geo: THREE.BufferGeometry, color: string, o?: Parameters<Kit['mat']>[1]) {
    const m = new THREE.Mesh(geo, this.mat(color, o));
    m.castShadow = true;
    return m;
  }
  /** contatore dei pezzi: dà a ognuno uno spessore appena diverso (vedi `box`) */
  private nBox = 0;
  box(w: number, h: number, d: number, color: string, o?: Parameters<Kit['mat']>[1]) {
    // due pezzi con una faccia sullo stesso piano tremolano (z-fighting) mentre l'eroe si muove:
    // ognuno è più grosso di 0,6–3 mm, a turno, così le facce non coincidono mai esattamente
    const e = 0.0006 * (((this.nBox++ * 3) % 5) + 1);
    // i pezzi grandi hanno gli spigoli smussati; i dettagli minuti restano scatole semplici
    const m = Math.min(w, h, d);
    const geo = m >= 0.045 ? chamferBox(w + e, h + e, d + e, Math.min(0.03, m * 0.2)) : new THREE.BoxGeometry(w + e, h + e, d + e);
    return this.mesh(geo, color, o);
  }
  sph(r: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 12) {
    return this.mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), color, o);
  }
  cyl(rt: number, rb: number, h: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 8) {
    return this.mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, o);
  }
  cone(r: number, h: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 8) {
    return this.mesh(new THREE.ConeGeometry(r, h, seg), color, o);
  }
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

function group(...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  for (const c of children) g.add(c);
  return g;
}

/** Un'asta dritta (box) da un punto all'altro: per corde, stanghette, archi fatti a segmenti. */
function seg(k: Kit, a: THREE.Vector3, b: THREE.Vector3, t: number, color: string, o?: Parameters<Kit['mat']>[1]) {
  const m = k.box(t, t, a.distanceTo(b) + t * 0.8, color, o);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
  return m;
}

// ───────────────────────── colori ─────────────────────────

function shade(c: string, f: number) {
  const col = new THREE.Color(c);
  col.multiplyScalar(f);
  return '#' + col.getHexString();
}

const IRON = '#4a4d55';
const LEATHER = '#2e221c';
const BONE = '#d8ccb0';
const WOOD = '#3a2a1e';
const METAL = { rough: 0.35, metal: 0.65 };

function glowOf(s: Skin, ei = 1) {
  return s.glow ? { emissive: s.glow, ei } : {};
}

// ───────────────────────── armi ─────────────────────────

function weapon(k: Kit, w: Weapon, s: Skin): THREE.Object3D {
  const glow = glowOf(s, 0.9);
  const blade = s.glow ? shade(s.trim, 0.9) : '#b8bec8';
  switch (w) {
    case 'nessuna':
      return new THREE.Group();
    case 'martello': {
      // mazza da forgia: manico fasciato, testa di ferro con punta e fascia runica
      const g = group(
        at(k.cyl(0.028, 0.028, 0.66, WOOD), 0, -0.25, 0),
        at(k.box(0.07, 0.12, 0.07, LEATHER), 0, 0.02, 0),
        at(k.box(0.3, 0.17, 0.17, IRON, METAL), 0, -0.58, 0),
        at(k.box(0.06, 0.19, 0.19, s.trim, { ...METAL, ...glow }), -0.08, -0.58, 0),
        at(k.box(0.06, 0.19, 0.19, s.trim, { ...METAL, ...glow }), 0.08, -0.58, 0),
        at(k.cone(0.06, 0.14, IRON, METAL, 4), 0.21, -0.58, 0, 0, 0, -Math.PI / 2),
      );
      // faccia battente annerita dal fuoco e spigoli lucidati dall'uso (due toni: luce e ombra)
      g.add(at(k.box(0.02, 0.15, 0.15, '#26282e', METAL), -0.155, -0.58, 0));
      for (const y of [-0.495, -0.665]) g.add(at(k.box(0.3, 0.012, 0.172, '#7a7e88', METAL), 0, y, 0));
      // borchie sulla fascia e fasciatura di cuoio a spirale sul manico
      for (const z of [-0.06, 0.06]) g.add(at(k.box(0.025, 0.025, 0.02, '#c8b48a', METAL), 0, -0.58, z + (z > 0 ? 0.03 : -0.03)));
      for (let i = 0; i < 4; i++) g.add(at(k.box(0.064, 0.016, 0.064, shade(LEATHER, 1.35)), 0, -0.06 - i * 0.07, 0, 0, i * 0.4, 0.25));
      return g;
    }
    case 'arco': {
      // l'impugnatura sta nella mano; i flettenti curvano in avanti e tornano indietro fino alle punte,
      // dove si lega la corda: niente pezzi staccati
      const g = new THREE.Group();
      const V = (y: number, z: number) => new THREE.Vector3(0, y, z);
      const cy = -0.06;
      g.add(at(k.box(0.05, 0.13, 0.05, LEATHER), 0, cy, 0.08));
      for (const sy of [1, -1]) {
        const pts = [V(cy + sy * 0.05, 0.08), V(cy + sy * 0.15, 0.085), V(cy + sy * 0.24, 0.05), V(cy + sy * 0.29, -0.05)];
        for (let i = 0; i < pts.length - 1; i++) g.add(seg(k, pts[i], pts[i + 1], 0.034 - i * 0.005, s.second));
        g.add(at(k.box(0.03, 0.03, 0.03, s.trim, METAL), 0, cy + sy * 0.29, -0.05));
      }
      g.add(at(k.box(0.008, 0.58, 0.008, '#d8d0c0'), 0, cy, -0.05));
      g.add(at(k.cone(0.03, 0.06, s.trim, glow, 4), 0, cy + 0.33, -0.05));
      return g;
    }
    case 'spada-scudo':
      return group(
        at(k.box(0.06, 0.52, 0.02, blade, METAL), 0, -0.45, 0.05),
        at(k.box(0.015, 0.44, 0.025, shade(blade, 0.6)), 0, -0.43, 0.05),
        at(k.cone(0.04, 0.08, blade, METAL, 4), 0, -0.75, 0.05, Math.PI, 0, 0),
        at(k.box(0.2, 0.04, 0.06, s.trim, METAL), 0, -0.18, 0.05),
        at(k.box(0.04, 0.12, 0.04, LEATHER), 0, -0.1, 0.05),
        at(k.sph(0.035, s.trim, { ...METAL, ...glow }, 6), 0, -0.03, 0.05),
      );
    case 'bastone-fiori': {
      const g = group(at(k.cyl(0.024, 0.03, 0.86, WOOD), 0, -0.2, 0), at(k.cyl(0.02, 0.02, 0.3, WOOD), 0.05, 0.15, 0, 0, 0, -0.35));
      // fiore nero con il cuore che brilla
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(at(k.cone(0.04, 0.12, s.trim, {}, 4), Math.sin(a) * 0.06, 0.3, Math.cos(a) * 0.06, Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9));
      }
      g.add(at(k.sph(0.045, s.glow ?? '#e8d870', { emissive: s.glow ?? '#e8d870', ei: 1.3 }, 6), 0, 0.31, 0));
      g.add(at(k.box(0.05, 0.08, 0.02, '#3e5a2a'), -0.04, 0.0, 0.02, 0, 0, 0.6));
      return g;
    }
    case 'pugnali':
      return dagger(k, s, blade);
    case 'bastone-vento': {
      const g = group(at(k.cyl(0.024, 0.024, 0.95, WOOD), 0, -0.18, 0));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 4, 10, Math.PI * 1.6), k.mat(s.trim, { ...METAL, ...glow }));
      g.add(at(ring, 0, 0.38, 0, 0, 0, Math.PI * 0.7));
      g.add(at(k.sph(0.045, s.glow ?? s.trim, { emissive: s.glow ?? s.trim, ei: 1.2 }, 6), 0, 0.38, 0));
      for (const x of [-0.06, 0.06]) g.add(at(k.box(0.012, 0.12, 0.012, BONE), x, 0.22, 0), at(k.box(0.03, 0.03, 0.03, s.trim), x, 0.15, 0));
      return g;
    }
    case 'pugni':
      return group(at(k.box(0.26, 0.24, 0.26, s.second, glow), 0, -0.32, 0), at(k.box(0.27, 0.05, 0.27, s.trim, glowOf(s, 1.2)), 0, -0.24, 0));
    case 'lancia':
      return group(
        at(k.cyl(0.02, 0.02, 1.05, WOOD), 0, -0.18, 0),
        at(k.cone(0.05, 0.22, blade, METAL, 4), 0, 0.45, 0),
        at(k.box(0.16, 0.03, 0.03, blade, METAL), 0, 0.33, 0),
        at(k.box(0.05, 0.1, 0.015, s.trim, glow), 0.03, 0.26, 0.02, 0, 0, -0.2),
        at(k.box(0.04, 0.06, 0.04, LEATHER), 0, 0.3, 0),
      );
    case 'chiave': {
      const g = group(at(k.box(0.05, 0.46, 0.05, IRON, METAL), 0, -0.3, 0), at(k.box(0.18, 0.06, 0.06, IRON, METAL), 0, -0.55, 0), at(k.box(0.05, 0.1, 0.06, IRON, METAL), 0.07, -0.6, 0));
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 4, 8), k.mat(s.trim, { ...METAL, ...glow }));
      g.add(at(gear, 0, -0.06, 0, Math.PI / 2, 0, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(at(k.box(0.03, 0.03, 0.03, s.trim, METAL), Math.cos(a) * 0.1, -0.06, Math.sin(a) * 0.1));
      }
      return g;
    }
    case 'mazza-sacra': {
      const g = group(at(k.cyl(0.028, 0.028, 0.52, WOOD), 0, -0.25, 0), at(k.sph(0.11, shade(s.trim, 0.8), { ...METAL, ...glow }, 7), 0, -0.56, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(at(k.cone(0.03, 0.1, IRON, METAL, 4), Math.cos(a) * 0.12, -0.56, Math.sin(a) * 0.12, 0, -a, Math.PI / 2));
      }
      g.add(at(k.cone(0.03, 0.1, IRON, METAL, 4), 0, -0.7, 0, Math.PI, 0, 0));
      return g;
    }
    case 'falce':
      return group(
        at(k.cyl(0.024, 0.024, 1.0, '#1e1a1c'), 0, -0.16, 0),
        at(k.box(0.06, 0.05, 0.06, s.trim, METAL), 0, 0.3, 0),
        at(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 3, 12, Math.PI * 0.75), k.mat(blade, { ...METAL, ...glow })), 0.2, 0.22, 0, 0, 0, 0.55),
        at(k.box(0.03, 0.08, 0.03, s.trim), 0, 0.36, 0),
      );
    case 'bastone-ghiaccio': {
      const g = group(at(k.cyl(0.024, 0.024, 0.95, '#8aa0b0'), 0, -0.18, 0));
      const ice = { emissive: s.glow ?? '#5ab4ff', ei: 0.9 };
      g.add(at(k.mesh(new THREE.OctahedronGeometry(0.11), shade(s.trim, 1), ice), 0, 0.4, 0));
      g.add(at(k.cone(0.035, 0.18, s.trim, ice, 4), 0.07, 0.36, 0, 0, 0, -0.7), at(k.cone(0.035, 0.16, s.trim, ice, 4), -0.07, 0.34, 0, 0, 0, 0.7));
      return g;
    }
    case 'katana':
      return group(
        at(k.box(0.035, 0.66, 0.014, blade, METAL), 0, -0.48, 0.05),
        at(k.box(0.01, 0.6, 0.016, s.glow ?? '#ffffff', glowOf(s, 1.5)), 0.012, -0.47, 0.05),
        at(k.cyl(0.06, 0.06, 0.02, s.trim, METAL, 8), 0, -0.14, 0.05),
        at(k.box(0.04, 0.16, 0.04, LEATHER), 0, -0.05, 0.05),
      );
    case 'padella':
      // la mannaia della cuoca dei dannati
      return group(
        at(k.box(0.035, 0.28, 0.035, WOOD), 0, -0.13, 0.03),
        at(k.box(0.2, 0.26, 0.025, blade, METAL), 0.06, -0.4, 0.04),
        at(k.box(0.2, 0.03, 0.03, shade(blade, 0.6)), 0.06, -0.27, 0.04),
        at(k.box(0.06, 0.08, 0.03, '#6a0f14'), 0.12, -0.5, 0.05),
      );
    case 'scettro-ossa': {
      const g = group(at(k.cyl(0.022, 0.022, 0.95, BONE), 0, -0.18, 0));
      for (let i = 0; i < 5; i++) g.add(at(k.box(0.06, 0.03, 0.06, BONE), 0, -0.4 + i * 0.12, 0));
      const skull = group(k.sph(0.1, BONE, {}, 8), at(k.box(0.12, 0.06, 0.1, BONE), 0, -0.07, 0.02));
      const eye = s.glow ?? s.trim;
      skull.add(at(k.box(0.035, 0.035, 0.02, eye, { emissive: eye, ei: 2 }), -0.035, 0.0, 0.09), at(k.box(0.035, 0.035, 0.02, eye, { emissive: eye, ei: 2 }), 0.035, 0.0, 0.09));
      g.add(at(skull, 0, 0.35, 0));
      g.add(at(k.cone(0.03, 0.14, '#16141e', {}, 3), -0.1, 0.42, -0.02, 0, 0, 0.9), at(k.cone(0.03, 0.14, '#16141e', {}, 3), 0.1, 0.42, -0.02, 0, 0, -0.9));
      return g;
    }
    case 'globo': {
      const c = s.glow ?? s.trim;
      const g = group(at(k.sph(0.12, c, { emissive: c, ei: 1.1, opacity: 0.85 }, 8), 0, -0.25, 0.1));
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.012, 3, 14), k.mat(s.trim, { emissive: c, ei: 0.8 }));
      const r2 = r1.clone();
      g.add(at(r1, 0, -0.25, 0.1, 1.1, 0.3, 0), at(r2, 0, -0.25, 0.1, -0.5, 1.2, 0));
      return g;
    }
    case 'artigli':
      return group(
        at(k.cone(0.03, 0.16, BONE, {}, 4), -0.04, -0.24, 0.05, Math.PI, 0, 0.15),
        at(k.cone(0.03, 0.18, BONE, {}, 4), 0, -0.25, 0.06, Math.PI, 0, 0),
        at(k.cone(0.03, 0.16, BONE, {}, 4), 0.04, -0.24, 0.05, Math.PI, 0, -0.15),
      );
    case 'tridente': {
      // asta lunga con anelli, tre rebbi a uncino e una perla che brilla alla base
      const c = s.glow ?? s.trim;
      const g = group(at(k.cyl(0.022, 0.026, 1.12, shade(s.second, 1.4)), 0, -0.14, 0));
      for (const y of [-0.5, -0.2, 0.18]) g.add(at(k.cyl(0.032, 0.032, 0.035, s.trim, METAL, 8), 0, y, 0));
      g.add(at(k.cyl(0.03, 0.06, 0.08, s.trim, METAL, 6), 0, 0.42, 0));
      g.add(at(k.box(0.24, 0.035, 0.035, s.trim, METAL), 0, 0.47, 0));
      for (const x of [-0.11, 0, 0.11]) {
        const len = x === 0 ? 0.26 : 0.2;
        g.add(at(k.cyl(0.014, 0.018, len, blade, METAL, 5), x, 0.47 + len / 2, 0));
        g.add(at(k.cone(0.03, 0.09, blade, { ...METAL, ...glow }, 4), x, 0.47 + len + 0.04, 0));
        // uncino sul retro dei rebbi esterni
        if (x) g.add(at(k.cone(0.016, 0.06, blade, METAL, 3), x + Math.sign(x) * 0.025, 0.47 + len - 0.03, 0, 0, 0, -Math.sign(x) * 2.4));
      }
      g.add(at(k.sph(0.04, c, { emissive: c, ei: 1.4 }, 8), 0, 0.42, 0.035));
      return g;
    }
    case 'ascia': {
      // ascia da boscaiolo: manico curvo fasciato, lama a mezzaluna con filo chiaro e sperone dietro
      const sh = new THREE.Shape();
      sh.moveTo(0, 0.07);
      sh.quadraticCurveTo(0.12, 0.15, 0.2, 0.2);
      sh.quadraticCurveTo(0.27, 0.02, 0.2, -0.18);
      sh.quadraticCurveTo(0.12, -0.12, 0, -0.06);
      sh.lineTo(0, 0.07);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6 });
      geo.translate(0, 0, -0.015);
      const head = k.mesh(geo, blade, METAL);
      const edge = new THREE.Shape();
      edge.moveTo(0.2, 0.2);
      edge.quadraticCurveTo(0.27, 0.02, 0.2, -0.18);
      edge.quadraticCurveTo(0.24, 0.02, 0.2, 0.2);
      const eg = new THREE.ExtrudeGeometry(edge, { depth: 0.044, bevelEnabled: false, curveSegments: 6 });
      eg.translate(0, 0, -0.022);
      return group(
        at(k.cyl(0.026, 0.03, 0.78, WOOD), 0, -0.22, 0, 0, 0, 0.05),
        at(k.box(0.06, 0.16, 0.06, LEATHER), 0, 0.02, 0),
        at(k.box(0.07, 0.12, 0.07, IRON, METAL), 0, -0.6, 0),
        at(head, 0.02, -0.6, 0),
        at(k.mesh(eg, s.glow ?? '#e8ecf0', { ...METAL, ...glow }), 0.02, -0.6, 0),
        at(k.cone(0.04, 0.12, IRON, METAL, 4), -0.08, -0.6, 0, 0, 0, Math.PI / 2),
        at(k.box(0.075, 0.03, 0.075, s.trim, METAL), 0, -0.52, 0),
      );
    }
    case 'liuto': {
      // cassa a goccia, rosa intagliata, manico con le chiavi piegate all'indietro e corde tese
      const prof: THREE.Vector2[] = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        prof.push(new THREE.Vector2(Math.sin(t * Math.PI) * (0.16 - t * 0.06) + 0.001, -t * 0.42));
      }
      const bodyGeo = new THREE.LatheGeometry(prof, 12);
      bodyGeo.scale(1, 1, 0.45);
      const body = k.mesh(bodyGeo, shade(s.second, 1.6), {});
      const g = group(
        at(body, 0, -0.18, -0.02),
        at(k.cyl(0.05, 0.05, 0.012, '#120a06', {}, 12), 0, -0.36, 0.05, Math.PI / 2, 0, 0),
        at(k.cyl(0.056, 0.056, 0.008, s.trim, glow, 12), 0, -0.36, 0.045, Math.PI / 2, 0, 0),
        at(k.box(0.05, 0.36, 0.03, WOOD), 0, 0.0, 0.02),
        at(k.box(0.06, 0.12, 0.03, shade(WOOD, 0.8)), 0, 0.22, -0.01, -0.5, 0, 0),
        at(k.box(0.12, 0.025, 0.04, s.trim, METAL), 0, -0.5, 0.05),
      );
      for (let i = 0; i < 4; i++) g.add(at(k.box(0.003, 0.62, 0.003, '#f0e8d0'), -0.015 + i * 0.01, -0.2, 0.045));
      for (let i = 0; i < 3; i++) for (const x of [-0.04, 0.04]) g.add(at(k.cyl(0.008, 0.008, 0.04, BONE, {}, 4), x, 0.18 + i * 0.035, -0.02 - i * 0.02, 0, 0, Math.PI / 2));
      return g;
    }
    case 'balestra': {
      // calcio di legno con staffa, archi d'acciaio piegati, corda tesa e quadrello incoccato
      const limb = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 4, 12, Math.PI * 0.62), k.mat(s.trim, { ...METAL, ...glow }));
      limb.castShadow = true;
      return group(
        at(k.box(0.06, 0.5, 0.06, WOOD), 0, -0.2, 0.04),
        at(k.box(0.07, 0.12, 0.09, shade(WOOD, 0.8)), 0, 0.02, 0.0),
        at(k.box(0.05, 0.08, 0.05, LEATHER), 0, -0.05, -0.02),
        at(limb, 0, -0.48, 0.13, Math.PI / 2, 0, Math.PI * 0.69),
        at(k.box(0.36, 0.004, 0.004, '#d8d0c0'), 0, -0.33, 0.04),
        at(k.box(0.012, 0.32, 0.012, WOOD), 0, -0.45, 0.08),
        at(k.cone(0.022, 0.06, s.glow ?? blade, { ...METAL, ...glow }, 4), 0, -0.63, 0.08, Math.PI, 0, 0),
        at(k.box(0.05, 0.05, 0.03, IRON, METAL), 0, -0.47, 0.08),
      );
    }
    case 'ventaglio': {
      // ventaglio da guerra: stecche d'acciaio a raggiera e seta dipinta, punte affilate
      const c = s.glow ?? s.trim;
      const g = group(at(k.cyl(0.03, 0.03, 0.05, s.trim, METAL, 8), 0, -0.14, 0, Math.PI / 2, 0, 0));
      const silk = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.36, 12, 1, Math.PI * 0.22, Math.PI * 0.56), k.mat(s.main, { ...glowOf(s, 0.35) }));
      silk.material.side = THREE.DoubleSide;
      g.add(at(silk, 0, -0.14, 0.01, 0, 0, Math.PI));
      const stripe = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.31, 12, 1, Math.PI * 0.22, Math.PI * 0.56), k.mat(c, { emissive: c, ei: 0.8 }));
      stripe.material.side = THREE.DoubleSide;
      g.add(at(stripe, 0, -0.14, 0.015, 0, 0, Math.PI));
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 1.22 + (i / 6) * Math.PI * 0.56;
        g.add(at(k.box(0.014, 0.38, 0.012, '#c8ccd4', METAL), Math.cos(a) * 0.19, -0.14 + Math.sin(a) * 0.19, 0.02, 0, 0, a - Math.PI / 2));
        g.add(at(k.cone(0.014, 0.05, blade, { ...METAL, ...glow }, 3), Math.cos(a) * 0.39, -0.14 + Math.sin(a) * 0.39, 0.02, 0, 0, a - Math.PI / 2));
      }
      return g;
    }
  }
}

function dagger(k: Kit, s: Skin, blade: string) {
  return group(
    at(k.box(0.045, 0.26, 0.014, blade, METAL), 0, -0.26, 0.05, 0, 0, 0.08),
    at(k.cone(0.023, 0.06, blade, METAL, 4), 0.01, -0.42, 0.05, Math.PI, 0, 0.08),
    at(k.box(0.12, 0.025, 0.04, s.trim, METAL), 0, -0.125, 0.05),
    // l'impugnatura sale dentro il pugno
    at(k.box(0.035, 0.12, 0.035, LEATHER), 0, -0.055, 0.05),
  );
}

function offhand(k: Kit, w: Weapon, s: Skin): THREE.Object3D | null {
  if (w === 'spada-scudo') {
    // scudo a goccia con bordo, umbone e teschio
    const sh = group(
      at(k.box(0.38, 0.34, 0.05, s.second), 0, 0.04, 0),
      at(k.cone(0.27, 0.22, s.second, {}, 4), 0, -0.22, 0, Math.PI, Math.PI / 4, 0),
      at(k.box(0.4, 0.04, 0.06, s.trim, METAL), 0, 0.2, 0.01),
      at(k.box(0.04, 0.5, 0.06, s.trim, METAL), 0, -0.02, 0.01),
      at(k.sph(0.07, BONE, {}, 7), 0, 0.03, 0.04),
      at(k.box(0.02, 0.02, 0.02, s.glow ?? '#120c0c', glowOf(s, 2)), -0.025, 0.04, 0.1),
      at(k.box(0.02, 0.02, 0.02, s.glow ?? '#120c0c', glowOf(s, 2)), 0.025, 0.04, 0.1),
    );
    return at(sh, 0, -0.32, 0.13);
  }
  if (w === 'pugnali') return dagger(k, s, s.glow ? shade(s.trim, 0.9) : '#b8bec8');
  if (w === 'pugni') return at(k.box(0.26, 0.24, 0.26, s.second, glowOf(s, 0.8)), 0, -0.32, 0);
  if (w === 'artigli') return weapon(k, 'artigli', s);
  if (w === 'ventaglio') return at(weapon(k, 'ventaglio', s), 0, -0.05, 0);
  return null;
}

// ───────────────────────── cappelli ─────────────────────────

/** La "calotta" della testa (capelli o cranio): centro e raggio, nelle coordinate della testa. */
interface Shell {
  c: THREE.Vector3;
  R: number;
}

/** Mette un pezzo sulla calotta: appoggiato alla superficie nella direzione `dir`, con la faccia +z verso l'esterno. */
function onShell<T extends THREE.Object3D>(o: T, sh: Shell, dir: THREE.Vector3, lift = 0): T {
  const d = dir.clone().normalize();
  o.position.copy(sh.c).addScaledVector(d, sh.R + lift);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
  return o;
}

/** Una stanghetta, un laccio o una ciocca che corre sulla calotta da una direzione all'altra, a segmenti. */
function alongShell(k: Kit, g: THREE.Object3D, sh: Shell, from: THREE.Vector3, to: THREE.Vector3, lift: number, thick: number, color: string, n = 4) {
  const a = from.clone().normalize();
  const b = to.clone().normalize();
  let prev = sh.c.clone().addScaledVector(a, sh.R + lift);
  for (let i = 1; i <= n; i++) {
    const d = a.clone().lerp(b, i / n).normalize();
    const p = sh.c.clone().addScaledVector(d, sh.R + lift);
    const len = p.distanceTo(prev);
    const seg = k.box(thick, thick, len + thick * 0.9, color);
    seg.position.copy(p).add(prev).multiplyScalar(0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.clone().sub(prev).normalize());
    g.add(seg);
    prev = p;
  }
}

function hat(k: Kit, h: Hat, s: Skin, r: number, shell?: Shell): THREE.Object3D | null {
  const glow = glowOf(s, 0.9);
  switch (h) {
    case 'nessuno':
      return null;
    case 'elmo':
      return group(
        at(k.sph(r * 1.1, s.trim, METAL, 9), 0, r * 0.42, -r * 0.12),
        at(k.cyl(r * 1.16, r * 1.16, r * 0.16, shade(s.trim, 0.7), { ...METAL }, 12), 0, r * 0.58, -r * 0.05),
        at(k.box(r * 0.12, r * 0.42, r * 0.12, shade(s.trim, 0.7), METAL), 0, r * 0.42, r * 1.02),
        at(k.box(r * 0.25, r * 0.7, r * 1.3, s.second), 0, r * 1.25, -r * 0.1),
      );
    case 'elmo-chiuso': {
      // elmo chiuso con la fessura per gli occhi (che brillano se la skin ha gli occhi luminosi)
      const g = group(
        at(k.box(r * 2.2, r * 2.3, r * 2.2, s.trim, METAL), 0, r * 0.15, 0),
        at(k.box(r * 2.3, r * 0.2, r * 2.3, shade(s.trim, 0.6), METAL), 0, r * 1.25, 0),
        at(k.box(r * 1.6, r * 0.18, 0.02, s.eyes ?? '#08080a', s.eyes ? { emissive: s.eyes, ei: 2.2 } : {}), 0, r * 0.25, r * 1.11),
        at(k.box(r * 0.15, r * 1.0, 0.02, shade(s.trim, 0.5)), 0, -r * 0.35, r * 1.11),
      );
      for (const x of [-1, 1]) g.add(at(k.cone(r * 0.2, r * 0.9, s.trim, METAL, 4), x * r * 1.1, r * 1.1, 0, 0, 0, -x * 0.9));
      return g;
    }
    case 'cappuccio': {
      const shell = k.sph(r * 1.18, s.main, {}, 9);
      shell.scale.set(1, 1.08, 1);
      const tip = k.cone(r * 0.6, r * 1.3, s.main, {}, 5);
      const g = group(at(shell, 0, r * 0.16, -r * 0.4), at(tip, 0, r * 0.8, -r * 1.05, -1.05, 0, 0));
      // orlo del cappuccio sopra la fronte
      g.add(at(k.box(r * 1.7, r * 0.22, r * 0.3, shade(s.main, 0.7)), 0, r * 0.86, r * 0.62, -0.25, 0, 0));
      g.add(at(k.box(r * 2.0, r * 0.2, r * 1.5, s.trim), 0, -r * 0.75, -r * 0.2));
      return g;
    }
    case 'cappello-mago':
      return group(
        at(k.cyl(r * 1.65, r * 1.65, 0.035, s.second), 0, r * 0.75, 0),
        at(k.cyl(r * 0.92, r * 0.95, r * 0.25, s.trim, glow), 0, r * 0.9, 0),
        at(k.cone(r * 0.88, r * 1.5, s.second, {}, 7), 0, r * 1.7, -r * 0.05, -0.12, 0, 0),
        at(k.cone(r * 0.45, r * 1.1, s.second, {}, 6), 0, r * 2.55, -r * 0.55, -0.9, 0, 0),
        at(k.sph(0.035, s.trim, glowOf(s, 1.4)), 0, r * 2.75, -r * 1.05),
      );
    case 'corona': {
      const g = group(at(k.cyl(r * 0.9, r * 0.85, r * 0.4, s.trim, { rough: 0.25, metal: 0.8, ...glow }, 8), 0, r * 0.95, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(at(k.cone(r * 0.14, r * 0.55, s.trim, { rough: 0.25, metal: 0.8 }, 4), Math.sin(a) * r * 0.82, r * 1.4, Math.cos(a) * r * 0.82));
      }
      g.add(at(k.box(r * 0.25, r * 0.25, 0.04, s.glow ?? '#7a1020', glowOf(s, 1.6)), 0, r * 0.95, r * 0.88));
      return g;
    }
    case 'corona-spine': {
      const g = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.95, r * 0.12, 4, 10), k.mat('#1e1a1a'));
      g.add(at(ring, 0, r * 0.85, 0, Math.PI / 2, 0, 0));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(at(k.cone(r * 0.09, r * (i % 2 ? 0.45 : 0.75), i % 2 ? '#2a2222' : s.trim, i % 2 ? {} : glow, 3), Math.sin(a) * r * 0.95, r * 1.2, Math.cos(a) * r * 0.95, Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3));
      }
      return g;
    }
    case 'bandana':
      return group(
        at(k.cyl(r * 1.05, r * 1.05, r * 0.3, s.second), 0, r * 0.64, -r * 0.02),
        at(k.box(0.05, 0.24, 0.03, s.second), -0.03, r * 0.1, -r * 1.05, 0.5, 0, 0.2),
        at(k.box(0.05, 0.2, 0.03, s.second), 0.04, r * 0.12, -r * 1.05, 0.4, 0, -0.25),
        at(k.box(r * 0.6, r * 0.12, 0.03, s.trim, glow), 0, r * 0.64, r * 0.82),
      );
    case 'corna':
      return group(
        at(k.cone(r * 0.2, r * 0.7, BONE, {}, 5), -r * 0.7, r * 0.85, 0, 0, 0, 0.9),
        at(k.cone(r * 0.13, r * 0.6, s.trim, glow, 5), -r * 1.1, r * 1.35, 0, 0, 0, 0.2),
        at(k.cone(r * 0.2, r * 0.7, BONE, {}, 5), r * 0.7, r * 0.85, 0, 0, 0, -0.9),
        at(k.cone(r * 0.13, r * 0.6, s.trim, glow, 5), r * 1.1, r * 1.35, 0, 0, 0, -0.2),
      );
    case 'cuoco':
    {
      const g = group(at(k.cyl(r * 0.92, r * 0.95, r * 0.36, '#d8d0c0', {}, 10), 0, r * 0.82, -r * 0.04), at(k.cyl(r * 0.94, r * 0.94, r * 0.1, '#6a0f14', {}, 10), 0, r * 0.72, -r * 0.04));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const puff = k.sph(r * 0.5, i % 2 ? '#e6dfd0' : '#d0c8b6', {}, 7);
        puff.scale.set(1, 0.8, 1);
        g.add(at(puff, Math.sin(a) * r * 0.5, r * 1.24, Math.cos(a) * r * 0.5 - r * 0.04));
      }
      g.add(at(k.sph(r * 0.55, '#e6dfd0', {}, 7), 0, r * 1.42, -r * 0.04));
      return g;
    }
    case 'cilindro':
      return group(
        at(k.cyl(r * 1.4, r * 1.4, 0.03, '#141014'), 0, r * 0.75, 0),
        at(k.cyl(r * 0.85, r * 0.8, r * 1.4, '#141014'), 0, r * 1.45, 0),
        at(k.cyl(r * 0.86, r * 0.86, r * 0.2, s.trim, glow), 0, r * 0.95, 0),
        at(k.cyl(r * 0.25, r * 0.25, 0.04, s.glow ?? s.trim, glowOf(s, 1.6)), r * 0.45, r * 0.3, r * 0.85, Math.PI / 2, 0, 0),
      );
    case 'chignon':
      // i capelli (calotta e crocchia) li disegna già la testa, col colore dell'eroe:
      // qui solo lo spillone che attraversa la crocchia e il nastro alla sua base
      return group(
        at(k.box(r * 0.08, r * 0.08, r * 1.3, s.trim, glow), 0, r * 0.98, -r * 0.55, 0, 0.6, 0),
        at(k.sph(r * 0.08, s.trim, glow, 8), -r * 0.36, r * 0.98, -r * 1.05),
        at(k.cyl(r * 0.4, r * 0.44, r * 0.12, s.second, {}, 12), 0, r * 0.74, -r * 0.5, -0.6, 0, 0),
      );
    case 'velo':
      return group(
        at(k.sph(r * 1.12, s.second, {}, 8), 0, r * 0.15, -r * 0.1),
        at(k.box(r * 2.0, r * 2.0, 0.04, s.second), 0, -r * 0.45, -r * 0.8),
        at(k.box(r * 1.9, r * 0.2, r * 0.3, s.trim, glow), 0, r * 0.75, r * 0.55),
        at(k.box(r * 0.3, r * 1.6, 0.03, s.second), -r * 1.05, -r * 0.2, r * 0.1),
        at(k.box(r * 0.3, r * 1.6, 0.03, s.second), r * 1.05, -r * 0.2, r * 0.1),
      );
    case 'orecchie':
      return group(
        at(k.cone(r * 0.34, r * 0.7, s.main, {}, 4), -r * 0.62, r * 1.0, 0, 0, 0, 0.3),
        at(k.cone(r * 0.18, r * 0.4, shade(s.main, 1.6), {}, 4), -r * 0.62, r * 0.95, r * 0.1, 0, 0, 0.3),
        at(k.cone(r * 0.34, r * 0.7, s.main, {}, 4), r * 0.62, r * 1.0, 0, 0, 0, -0.3),
        at(k.cone(r * 0.18, r * 0.4, shade(s.main, 1.6), {}, 4), r * 0.62, r * 0.95, r * 0.1, 0, 0, -0.3),
      );
    case 'pelle-lupo': {
      // la testa del lupo come cappuccio, con il muso sopra la fronte
      const fur = s.main;
      return group(
        at(k.sph(r * 1.15, fur, {}, 8), 0, r * 0.25, -r * 0.2),
        at(k.box(r * 0.9, r * 0.5, r * 1.0, fur), 0, r * 1.04, r * 0.36),
        at(k.box(r * 0.5, r * 0.32, r * 0.36, shade(fur, 0.6)), 0, r * 0.96, r * 0.98),
        at(k.box(r * 0.2, r * 0.15, r * 0.1, '#0e0c0c'), 0, r * 1.06, r * 1.18),
        at(k.cone(r * 0.25, r * 0.55, fur, {}, 4), -r * 0.5, r * 1.35, r * 0.2, 0, 0, 0.25),
        at(k.cone(r * 0.25, r * 0.55, fur, {}, 4), r * 0.5, r * 1.35, r * 0.2, 0, 0, -0.25),
        at(k.box(r * 0.14, r * 0.1, 0.02, s.eyes ?? '#e0c040', { emissive: s.eyes ?? '#e0c040', ei: 1.4 }), -r * 0.3, r * 1.2, r * 0.87),
        at(k.box(r * 0.14, r * 0.1, 0.02, s.eyes ?? '#e0c040', { emissive: s.eyes ?? '#e0c040', ei: 1.4 }), r * 0.3, r * 1.2, r * 0.87),
        at(k.box(r * 2.1, r * 1.6, r * 0.3, fur), 0, -r * 0.5, -r * 1.0),
      );
    }
    case 'occhiali': {
      // occhiali da vista alzati sulla testa: le lenti poggiano sulla calotta (capelli o cranio) sopra la fronte,
      // inclinate come lei, e le stanghette corrono sui capelli fino sopra le orecchie
      const sh: Shell = shell ?? { c: new THREE.Vector3(0, 0, 0), R: r };
      const frame = s.specs ?? s.trim;
      const g = new THREE.Group();
      const lensM = new THREE.MeshStandardMaterial({ color: '#cfe8ff', transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2 });
      const lw = r * 0.5;
      const lh = r * 0.32;
      const el = 0.88; // quanto in alto sulla testa: angolo sopra l'orizzonte
      const dirAt = (x: number) => new THREE.Vector3(x, Math.sin(el), Math.cos(el));
      for (const x of [-1, 1]) {
        const lens = new THREE.Group();
        lens.add(new THREE.Mesh(new THREE.BoxGeometry(lw, lh, 0.012), lensM));
        // montatura: quattro bordi attorno alla lente
        lens.add(at(k.box(lw + 0.03, 0.022, 0.02, frame), 0, lh / 2 + 0.006, 0));
        lens.add(at(k.box(lw + 0.03, 0.018, 0.02, frame), 0, -lh / 2 - 0.004, 0));
        for (const sx of [-1, 1]) lens.add(at(k.box(0.02, lh + 0.02, 0.02, frame), sx * (lw / 2 + 0.006), 0, 0));
        // la lente segue la curva della testa: un po' girata verso l'esterno
        g.add(onShell(lens, sh, dirAt(x * 0.36), 0.012));
      }
      // ponte sul naso degli occhiali, al centro
      g.add(onShell(k.box(r * 0.2, 0.02, 0.02, frame), sh, dirAt(0), 0.014));
      // stanghette: dal bordo esterno delle lenti giù lungo i capelli fino sopra le orecchie
      for (const x of [-1, 1]) alongShell(k, g, sh, dirAt(x * 0.68), new THREE.Vector3(x * 0.95, 0.12, -0.32), 0.01, 0.022, frame, 5);
      return g;
    }
    case 'parka': {
      // cappuccio del parka: guscio imbottito dietro la testa e una corona di pelliccia folta
      // attorno al viso, a ciuffi chiari e scuri come una vera pelliccia di volpe
      const shell = k.sph(r * 1.2, s.main, {}, 10);
      shell.scale.set(1.04, 1.06, 1.05);
      const g = group(at(shell, 0, r * 0.12, -r * 0.3));
      // cucitura centrale e imbottitura del guscio
      g.add(at(k.box(r * 0.08, r * 1.5, r * 0.08, shade(s.main, 0.6)), 0, r * 0.95, -r * 0.55, -0.9, 0, 0));
      g.add(at(k.box(r * 2.2, r * 1.3, r * 0.4, s.main), 0, -r * 0.55, -r * 0.95));
      const furs = [s.trim, shade(s.trim, 1.3), shade(s.trim, 0.75), '#efe2c4', shade(s.trim, 1.1), '#3a2a1c'];
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const cx = Math.cos(a);
        const cy = Math.sin(a);
        // l'apertura è più alta che larga e scende fin sotto il mento
        const rx = r * 1.14;
        const ry = r * (cy > 0 ? 1.16 : 1.5);
        const len = r * (cy < -0.3 ? 0.38 : 0.5 + ((i * 7) % 5) * 0.07);
        const c = furs[(i * 5) % furs.length];
        const tuft = k.cone(r * 0.2, len, c, {}, 5);
        // il ciuffo punta verso l'esterno e un po' in avanti
        g.add(at(tuft, cx * rx, cy * ry + r * 0.05, r * 0.62, -0.35 * cy, 0.35 * cx, -a + Math.PI / 2));
        if (i % 2 === 0) g.add(at(k.sph(r * 0.2, shade(c, 0.9), {}, 5), cx * rx * 0.96, cy * ry * 0.96 + r * 0.05, r * 0.52));
        // punte scure sparse, come la pelliccia della foto
        if (i % 4 === 1) g.add(at(k.cone(r * 0.08, len * 0.6, '#2a1e14', {}, 4), cx * (rx + len * 0.55), cy * (ry + len * 0.55) + r * 0.05, r * 0.66, 0, 0, -a + Math.PI / 2));
      }
      // seconda fila più folta dietro, così di lato il cappuccio sembra gonfio
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        g.add(at(k.sph(r * 0.26, furs[(i * 3) % 5], {}, 5), Math.cos(a) * r * 1.22, Math.sin(a) * r * (Math.sin(a) < 0 ? 1.5 : 1.3) + r * 0.05, r * 0.32));
      }
      return g;
    }
    case 'occhialoni':
      return group(
        at(k.cyl(r * 1.04, r * 1.04, r * 0.16, LEATHER), 0, r * 0.66, 0),
        at(k.cyl(r * 0.26, r * 0.26, 0.07, s.trim, METAL), -r * 0.34, r * 0.68, r * 0.78, Math.PI / 2 - 0.5, 0, 0),
        at(k.cyl(r * 0.18, r * 0.18, 0.075, s.glow ?? '#ffb040', { emissive: s.glow ?? '#ffb040', ei: 1.2 }), -r * 0.34, r * 0.69, r * 0.8, Math.PI / 2 - 0.5, 0, 0),
        at(k.cyl(r * 0.26, r * 0.26, 0.07, s.trim, METAL), r * 0.34, r * 0.68, r * 0.78, Math.PI / 2 - 0.5, 0, 0),
        at(k.cyl(r * 0.18, r * 0.18, 0.075, s.glow ?? '#ffb040', { emissive: s.glow ?? '#ffb040', ei: 1.2 }), r * 0.34, r * 0.69, r * 0.8, Math.PI / 2 - 0.5, 0, 0),
      );
    case 'piume':
      return group(
        at(k.cyl(r * 1.04, r * 1.04, r * 0.28, s.second), 0, r * 0.45, 0),
        at(k.cone(r * 0.13, r * 1.3, '#141218', {}, 4), 0, r * 1.1, -r * 0.6, -0.5, 0, 0),
        at(k.cone(r * 0.11, r * 1.0, s.trim, glow, 4), r * 0.3, r * 1.0, -r * 0.6, -0.5, 0, -0.35),
        at(k.cone(r * 0.11, r * 1.0, s.main, {}, 4), -r * 0.3, r * 1.0, -r * 0.6, -0.5, 0, 0.35),
      );
    case 'aureola':
      // aureola spezzata
      return group(at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.8, 0.026, 4, 14, Math.PI * 1.65), k.mat(s.trim, { emissive: s.glow ?? s.trim, ei: 1.6 })), 0, r * 1.5, -r * 0.2, Math.PI / 2, 0, 0.6));
    case 'cresta': {
      const g = new THREE.Group();
      for (let i = 0; i < 5; i++) g.add(at(k.cone(r * 0.17, r * 0.55, s.second, glowOf(s, 0.4), 4), 0, r * 0.95 - i * r * 0.12, -i * r * 0.36, -0.6, 0, 0));
      return g;
    }
  }
}

// ───────────────────────── eroi ─────────────────────────

const WEAPON_STYLE: Record<Weapon, AttackStyle> = {
  martello: 'schianto',
  arco: 'tiro',
  'spada-scudo': 'fendente',
  'bastone-fiori': 'incanto',
  pugnali: 'artiglio',
  'bastone-vento': 'incanto',
  pugni: 'artiglio',
  lancia: 'affondo',
  chiave: 'fendente',
  'mazza-sacra': 'schianto',
  falce: 'fendente',
  'bastone-ghiaccio': 'incanto',
  katana: 'fendente',
  padella: 'schianto',
  'scettro-ossa': 'incanto',
  globo: 'incanto',
  artigli: 'artiglio',
  tridente: 'affondo',
  ascia: 'schianto',
  liuto: 'incanto',
  balestra: 'tiro',
  ventaglio: 'fendente',
  nessuna: 'artiglio',
};

/** Aspetto di un'arma trovata nel mondo: quale modello e di che colore brilla. */
export interface WeaponLook {
  look: Weapon;
  glow?: string;
  trim?: string;
  /** grado ed elemento dati alla forgia */
  forge?: { lv: number; el?: string };
}

/** colore di ogni elemento della forgia (lo stesso di ELEM_INFO in game/forge.ts) */
export const ELEM_GLOW: Record<string, string> = { fuoco: '#ff6a1a', ghiaccio: '#7cd0ff', fulmine: '#ffe14a', veleno: '#7dff5a' };

/**
 * L'arma forgiata si vede: a ogni grado il metallo è più lucido e la luce più accesa; dal +1
 * le rune le girano attorno (una in più a ogni grado), e con un elemento nell'elsa brilla
 * il suo nucleo. Restituisce l'anello di rune da far girare (va in `rig.spin`).
 */
function forgeDeco(k: Kit, w: THREE.Object3D, look: WeaponLook | undefined): THREE.Object3D | null {
  const f = look?.forge;
  if (!f || (f.lv <= 0 && !f.el)) return null;
  const lv = Math.max(0, Math.min(5, f.lv));
  const elc = f.el ? ELEM_GLOW[f.el] : undefined;
  if (lv > 0) {
    // metallo più lucido e luce più forte: ogni materiale dell'arma diventa una copia ritoccata
    const swap = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    w.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      if (!src.isMeshStandardMaterial) return;
      let c = swap.get(src);
      if (!c) {
        c = src.clone();
        c.roughness = Math.max(0.15, src.roughness - 0.06 * lv);
        c.metalness = Math.min(1, src.metalness + 0.05 * lv);
        if (src.emissive.getHex() !== 0) c.emissiveIntensity = src.emissiveIntensity * (1 + 0.22 * lv);
        else if (lv >= 3) {
          // dal +3 anche il ferro si scalda: un riflesso del colore della forgia
          c.emissive.set(elc ?? '#ffcf8a');
          c.emissiveIntensity = 0.06 * (lv - 2);
        }
        c.userData.baseEmissive = c.emissive.clone();
        c.userData.baseEI = c.emissiveIntensity;
        k.mats.push(c);
        swap.set(src, c);
      }
      m.material = c;
    });
  }
  // dove sta la lama: il centro e la lunghezza dell'arma (costruita lungo -y)
  w.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const inv = new THREE.Matrix4().copy(w.matrixWorld).invert();
  const v = new THREE.Vector3();
  w.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    const mw = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(mw));
  });
  const minY = box.min.y;
  const runeCol = elc ?? '#ffe9a0';
  if (f.el && elc) {
    // nucleo dell'elemento nell'elsa: una gemma accesa con un alone del suo colore
    w.add(at(k.mesh(new THREE.OctahedronGeometry(0.05, 0), elc, { emissive: elc, ei: 2.4 }), 0, -0.06, 0.035));
    w.add(at(k.mesh(new THREE.OctahedronGeometry(0.03, 0), '#ffffff', { emissive: elc, ei: 3 }), 0, -0.06, -0.035));
  }
  if (lv <= 0) return null;
  const ring = new THREE.Group();
  const n = Math.min(6, lv + 1);
  const rr = 0.11 + 0.01 * lv;
  const geo = new THREE.OctahedronGeometry(0.04, 0);
  geo.scale(0.6, 1.3, 0.35);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = k.mesh(geo, runeCol, { emissive: runeCol, ei: 2.2 });
    // ogni runa a un'altezza un po' diversa: girando disegnano una spirale lungo la lama
    r.position.set(Math.cos(a) * rr, (i % 2 ? 0.05 : -0.05) * (lv >= 3 ? 1 : 0), Math.sin(a) * rr);
    r.rotation.y = -a;
    ring.add(r);
  }
  ring.position.y = minY * 0.62;
  w.add(ring);
  return ring;
}

/** Solo l'arma, per gli altari e le schede. */
export function buildWeapon(w: WeaponLook): { obj: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; runes: THREE.Object3D | null } {
  const k = new Kit();
  const s: Skin = { id: 'arma', name: '', rarity: 'comune', main: '#3a2a1e', second: '#5a4030', trim: w.trim ?? '#c9a227', skin: '#000', glow: w.glow };
  const g = new THREE.Group();
  const wp = weapon(k, w.look, s);
  g.add(wp);
  const runes = forgeDeco(k, wp, w);
  const off = offhand(k, w.look, s);
  if (off && w.look === 'spada-scudo') g.add(at(off, 0.3, 0, -0.1));
  return { obj: g, mats: k.mats, runes };
}

function buildHeroRaw(def: HeroDef, skin: Skin, arma?: WeaponLook, gear: readonly GearDef[] = []): Rig {
  const k = new Kit();
  const worn = new Map(gear.map((g) => [g.slot, g]));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const s = skin;
  const hatKind = s.hat ?? def.hat;

  if (def.build === 'drago') return dressBeast(k, worn, buildDragon(k, root, body, s, hatKind));
  if (def.build === 'golem') return dressBeast(k, worn, buildGolem(k, root, body, s));

  const ex = new Set<Extra>([...(def.outfit ?? []), ...(s.extras ?? [])]);
  const sway: THREE.Object3D[] = [];
  if (def.cape) ex.add('mantello');
  const big = def.build === 'robusto';
  const tiny = def.build === 'piccolo';
  const armored = big || ex.has('spallacci');
  const sc = tiny ? 0.85 : 1;
  const torsoW = big ? 0.56 : 0.44;
  const legH = (big ? 0.34 : 0.4) * (def.tall ?? 1);
  // gli abitanti (skin "npc") hanno la faccia "da lontano": testa e occhi più grandi, tratti più marcati,
  // perché il gioco si vede dall'alto e a bassa risoluzione
  const readable = s.id === 'npc';
  const headR = (tiny ? 0.3 : 0.27) * (readable ? 1.12 : 1);
  const torsoH = 0.46;
  const boot = shade(LEATHER, s.main === s.second ? 1 : 1.1);

  // gambe: calzoni, ginocchiera, stivale con risvolto e punta
  const leg = () => {
    const g = group(
      at(k.box(0.15, legH * 0.62, 0.16, s.second), 0, -legH * 0.31, 0),
      at(k.box(0.165, legH * 0.42, 0.185, boot), 0, -legH * 0.79, 0.005),
      at(k.box(0.185, 0.05, 0.2, shade(boot, 1.5)), 0, -legH * 0.58, 0.005),
      at(k.box(0.15, 0.07, 0.09, boot), 0, -legH + 0.035, 0.12),
      // toppa sul ginocchio e laccio dello stivale
      at(k.box(0.1, 0.07, 0.02, shade(s.second, 0.75)), 0, -legH * 0.45, 0.085),
      at(k.box(0.17, 0.02, 0.19, shade(boot, 0.6)), 0, -legH * 0.8, 0.005),
      // suola scura che sporge appena, tacco dietro e punta lucida: il piede si legge da ogni lato
      at(k.box(0.172, 0.026, 0.262, shade(boot, 0.45)), 0, -legH + 0.01, 0.044),
      at(k.box(0.15, 0.05, 0.05, shade(boot, 0.55)), 0, -legH + 0.03, -0.072),
      at(k.box(0.12, 0.03, 0.05, shade(boot, 1.35)), 0, -legH + 0.058, 0.142),
      // piega dei calzoni sopra lo stivale e cucitura laterale
      at(k.box(0.157, 0.035, 0.166, shade(s.second, 0.82)), 0, -legH * 0.6 + 0.03, 0),
      at(k.box(0.012, legH * 0.5, 0.012, shade(s.second, 0.65)), 0.078, -legH * 0.3, 0),
    );
    if (armored) g.add(at(k.box(0.11, 0.09, 0.04, s.trim, METAL), 0, -legH * 0.55, 0.095));
    return g;
  };
  const legL = leg();
  const legR = leg();
  at(legL, -0.11, legH, 0);
  at(legR, 0.11, legH, 0);
  body.add(legL, legR);

  const torsoY = legH + torsoH / 2;
  body.add(at(k.box(torsoW, torsoH, 0.28, s.main), 0, torsoY, 0));
  // luce e ombra sul busto: i fianchi più scuri, la linea delle spalle più chiara, la cucitura sulla schiena
  for (const x of [-1, 1]) body.add(at(k.box(0.012, torsoH * 0.86, 0.236, shade(s.main, 0.78)), x * (torsoW / 2 + 0.005), torsoY - torsoH * 0.04, 0));
  body.add(at(k.box(torsoW * 0.94, 0.03, 0.252, shade(s.main, 1.18)), 0, torsoY + torsoH / 2 + 0.008, -0.004));
  body.add(at(k.box(0.014, torsoH * 0.8, 0.012, shade(s.main, 0.66)), 0, torsoY, -0.146));
  // petto: ogni eroe ha il suo taglio d'abito
  const zf = 0.145;
  const top = torsoY + torsoH / 2;
  const chest = def.chest ?? (armored ? 'cotta' : 'giaco');
  switch (chest) {
    case 'grembiule': {
      // grembiule di cuoio bruciacchiato, dal petto alle ginocchia, con le bretelle
      const ap = new THREE.Group();
      const apC = shade(LEATHER, 1.7);
      const len = torsoH * 0.85 + legH * 0.75;
      ap.add(at(k.box(torsoW * 0.78, len, 0.03, apC), 0, -len / 2, 0));
      ap.add(at(k.box(torsoW * 0.4, 0.09, 0.035, shade(apC, 0.8)), 0, -len * 0.62, 0.005));
      for (const [x, y] of [
        [-0.08, 0.3],
        [0.1, 0.55],
        [-0.04, 0.8],
      ])
        ap.add(at(k.box(0.05, 0.035, 0.036, '#1a100c'), x, -len * y, 0.004));
      at(ap, 0, top - 0.04, zf + 0.02);
      body.add(ap);
      sway.push(ap);
      for (const x of [-1, 1]) body.add(at(k.box(0.04, torsoH * 0.5, 0.3, apC), x * torsoW * 0.32, top - torsoH * 0.2, 0));
      break;
    }
    case 'cotta': {
      // maglia di ferro a file sfalsate e tabarda con l'emblema
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 6; i++) body.add(at(k.box(0.05, 0.035, 0.02, r % 2 ? IRON : shade(IRON, 1.3), METAL), -torsoW * 0.42 + i * torsoW * 0.168 + (r % 2) * 0.03, top - 0.05 - r * 0.06, zf));
      const tab = group(at(k.box(torsoW * 0.5, torsoH * 0.75, 0.025, s.second), 0, -torsoH * 0.375, 0));
      tab.add(at(k.box(0.04, 0.16, 0.03, s.trim), 0, -0.16, 0.005), at(k.box(0.12, 0.04, 0.03, s.trim), 0, -0.12, 0.005));
      at(tab, 0, top - 0.17, zf + 0.012);
      body.add(tab);
      if (armored) body.add(at(k.box(torsoW * 0.86, 0.06, 0.05, shade(s.main, 1.25), METAL), 0, top - 0.02, zf));
      break;
    }
    case 'giaco': {
      // giubba di cuoio con due bandoliere incrociate, fibbie e tasche
      body.add(at(k.box(torsoW * 0.92, torsoH * 0.7, 0.02, shade(s.main, 0.8)), 0, torsoY - torsoH * 0.1, zf));
      for (const x of [-1, 1]) {
        body.add(at(k.box(0.045, torsoH * 1.15, 0.025, LEATHER), 0, torsoY, zf + 0.012, 0, 0, x * 0.62));
        body.add(at(k.box(0.04, 0.04, 0.03, s.trim, METAL), x * 0.07, torsoY + 0.08, zf + 0.02));
        body.add(at(k.box(0.05, 0.06, 0.035, shade(LEATHER, 1.4)), x * 0.12, torsoY - 0.1, zf + 0.02));
      }
      break;
    }
    case 'corsetto': {
      // corpetto stretto con lacci a zig-zag e colletto arricciato
      body.add(at(k.box(torsoW * 0.66, torsoH * 0.62, 0.025, shade(s.second, 0.7)), 0, torsoY - torsoH * 0.12, zf));
      for (let i = 0; i < 5; i++) body.add(at(k.box(0.07, 0.014, 0.03, s.trim), 0, torsoY - 0.2 + i * 0.05, zf + 0.012, 0, 0, i % 2 ? 0.5 : -0.5));
      for (let i = 0; i < 6; i++) {
        const t = -Math.PI * 0.6 + (i / 5) * Math.PI * 1.2;
        body.add(at(k.sph(0.04, s.trim, {}, 5), Math.sin(t) * torsoW * 0.34, top + 0.02, Math.cos(t) * 0.11 + 0.02));
      }
      break;
    }
    case 'saio': {
      // saio con la pettorina bianca, il cordone e la croce
      body.add(at(k.box(torsoW * 0.8, torsoH * 0.36, 0.025, '#e6e0d2'), 0, top - torsoH * 0.18, zf));
      body.add(at(k.box(0.035, 0.12, 0.03, s.trim, { ...METAL, ...glowOf(s, 0.8) }), 0, torsoY - 0.06, zf + 0.012), at(k.box(0.09, 0.03, 0.03, s.trim, { ...METAL, ...glowOf(s, 0.8) }), 0, torsoY - 0.03, zf + 0.012));
      body.add(at(k.cyl(0.012, 0.012, 0.3, '#cfc2a2', {}, 4), torsoW * 0.3, legH - 0.1, zf + 0.02));
      body.add(at(k.box(0.035, 0.035, 0.035, '#cfc2a2'), torsoW * 0.3, legH - 0.26, zf + 0.02));
      break;
    }
    case 'veste-rune': {
      // veste con il collo alto e una fascia di rune luminose
      const rc = s.glow ?? s.trim;
      body.add(at(k.box(torsoW * 0.9, 0.16, 0.06, shade(s.main, 0.75)), 0, top + 0.06, -0.1));
      body.add(at(k.box(0.06, torsoH * 1.1, 0.025, s.second), 0, torsoY, zf + 0.004, 0, 0, 0.55));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.025, 0.025, 0.03, rc, { emissive: rc, ei: 1.8 }), -0.08 + i * 0.08, torsoY + 0.12 - i * 0.12, zf + 0.008));
      break;
    }
    case 'pelli': {
      // pelli cucite con una collana di zanne
      for (const [x, y, r] of [
        [-0.1, 0.05, 0.09],
        [0.1, -0.06, 0.1],
        [0.0, -0.14, 0.08],
      ])
        body.add(at(k.sph(r, shade(s.second, 1.3), {}, 6), x, torsoY + y, zf - r * 0.5));
      for (let i = 0; i < 5; i++) {
        const t = -0.9 + i * 0.45;
        body.add(at(k.cone(0.018, 0.07, BONE, {}, 4), Math.sin(t) * 0.13, top - 0.06 - Math.cos(t) * 0.05, zf + 0.014, Math.PI, 0, 0));
      }
      // il laccio di cuoio da cui pendono le zanne, che gira attorno al collo
      for (let i = 0; i < 6; i++) {
        const t0 = -1.15 + i * 0.46;
        const t1 = t0 + 0.46;
        const P = (t: number) => new THREE.Vector3(Math.sin(t) * 0.14, top - 0.025 - Math.cos(t) * 0.05, zf + 0.012);
        body.add(seg(k, P(t0), P(t1), 0.014, LEATHER));
      }
      break;
    }
    case 'kimono': {
      // risvolti incrociati a V e l'obi annodato
      for (const x of [-1, 1]) body.add(at(k.box(0.07, torsoH * 0.85, 0.025, s.trim), x * 0.05, torsoY + 0.03, zf, 0, 0, x * 0.42));
      body.add(at(k.box(torsoW + 0.04, 0.1, 0.31, s.second), 0, legH + 0.1, 0));
      body.add(at(k.box(0.08, 0.08, 0.04, shade(s.second, 1.3)), torsoW * 0.25, legH + 0.1, zf + 0.02), at(k.box(0.04, 0.14, 0.02, s.second), torsoW * 0.27, legH, zf + 0.02, 0, 0, 0.3));
      break;
    }
    case 'cappotto': {
      // cappotto a doppio petto con le code dietro e un ingranaggio d'ottone
      for (const x of [-1, 1]) for (let i = 0; i < 3; i++) body.add(at(k.sph(0.018, s.trim, METAL, 4), x * 0.06, torsoY + 0.12 - i * 0.1, zf + 0.01));
      body.add(at(k.box(0.025, torsoH * 0.9, 0.02, shade(s.main, 0.6)), 0, torsoY, zf));
      const tails = group(at(k.box(torsoW * 0.9, legH * 0.85, 0.03, s.main), 0, -legH * 0.42, 0));
      at(tails, 0, legH + 0.04, -0.15);
      body.add(tails);
      sway.push(tails);
      body.add(at(k.cyl(0.04, 0.04, 0.02, '#c9a227', METAL, 10), -torsoW * 0.28, top - 0.1, zf + 0.004, Math.PI / 2, 0, 0));
      break;
    }
    case 'felpa': {
      // felpa: zip che scende fino all'orlo, taschino, cappuccio floscio dietro il collo,
      // collo del colore di trim (il pile blu di Fabio, i lacci bianchi della felpa di Antonella)
      const dk = shade(s.main, 0.7);
      body.add(at(k.box(0.02, torsoH * 0.98, 0.02, '#8a8a90', METAL), 0.012, torsoY, zf + 0.004));
      body.add(at(k.box(0.035, 0.05, 0.025, '#b8bec8', METAL), 0.012, top - 0.1, zf + 0.012));
      // tasca a marsupio
      body.add(at(k.box(torsoW * 0.7, torsoH * 0.28, 0.02, dk), 0, torsoY - torsoH * 0.26, zf + 0.006));
      body.add(at(k.box(torsoW * 0.68, 0.018, 0.024, shade(s.main, 0.5)), 0, torsoY - torsoH * 0.13, zf + 0.012));
      // collo e cappuccio dietro
      body.add(at(k.box(torsoW * 0.66, 0.07, 0.24, s.trim), 0, top + 0.015, -0.01));
      body.add(at(k.box(torsoW * 0.62, 0.16, 0.08, dk), 0, top - 0.04, -0.17, 0.3, 0, 0));
      // risvolti del collo sul davanti, ai lati della zip
      for (const x of [-1, 1]) body.add(at(k.box(0.09, 0.08, 0.03, s.trim), x * 0.07, top - 0.02, zf + 0.012, 0, 0, x * 0.5));
      // lacci bianchi del cappuccio
      if (ex.has('lacci')) for (const x of [-1, 1]) body.add(at(k.box(0.018, torsoH * 0.55, 0.012, '#ece8e0'), x * 0.055, top - torsoH * 0.28, zf + 0.016));
      // stemma: toppa piccola sul petto, oppure (con i lacci) un grande disegno bianco al centro
      const bc = s.badge ?? s.trim;
      if (ex.has('lacci')) {
        for (const x of [-1, 1]) {
          body.add(at(k.box(0.07, 0.02, 0.02, bc), x * 0.06, torsoY + 0.06, zf + 0.01));
          body.add(at(k.box(0.02, 0.08, 0.02, bc), x * 0.03 + x * 0.06, torsoY + 0.03, zf + 0.01));
          body.add(at(k.box(0.07, 0.02, 0.02, bc), x * 0.06, torsoY, zf + 0.01));
        }
        body.add(at(k.box(torsoW * 0.62, 0.035, 0.02, bc), 0, torsoY - 0.07, zf + 0.01));
      } else {
        body.add(at(k.box(0.09, 0.1, 0.02, '#ece8e0'), torsoW * 0.26, top - 0.11, zf + 0.008));
        body.add(at(k.box(0.09, 0.05, 0.022, bc), torsoW * 0.26, top - 0.18, zf + 0.012));
      }
      // orlo a coste
      body.add(at(k.box(torsoW + 0.02, 0.05, 0.3, shade(s.main, 0.8)), 0, legH + 0.03, 0));
      break;
    }
    case 'piumino': {
      // parka imbottito: trapuntature orizzontali, zip, tasche e l'orlo che scende sui fianchi
      const dk = shade(s.main, 0.62);
      for (let i = 0; i < 4; i++) body.add(at(k.box(torsoW + 0.02, 0.018, 0.3, dk), 0, top - 0.08 - i * 0.1, 0));
      body.add(at(k.box(0.022, torsoH * 0.95, 0.02, shade(s.main, 1.6)), 0.015, torsoY, zf + 0.004));
      body.add(at(k.box(0.05, 0.03, 0.025, '#b8bec8', METAL), 0.015, top - 0.08, zf + 0.01));
      for (const x of [-1, 1]) {
        body.add(at(k.box(0.11, 0.022, 0.03, dk), x * torsoW * 0.27, torsoY - 0.1, zf + 0.006));
        body.add(at(k.box(0.02, 0.02, 0.025, '#b8bec8', METAL), x * torsoW * 0.27, torsoY - 0.07, zf + 0.012));
      }
      // la giacca copre i fianchi
      const hem = group(at(k.box(torsoW + 0.03, 0.16, 0.31, s.main), 0, -0.08, 0), at(k.box(torsoW + 0.035, 0.025, 0.315, dk), 0, -0.15, 0));
      at(hem, 0, legH + 0.02, 0);
      body.add(hem);
      // collo alto
      body.add(at(k.box(torsoW * 0.7, 0.08, 0.26, shade(s.main, 0.85)), 0, top + 0.02, -0.01));
      break;
    }
    case 'regale': {
      // farsetto regale con catene d'oro e medaglione
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 7; j++) {
          const t = -1 + (j / 6) * 2;
          body.add(at(k.box(0.035, 0.022, 0.02, '#c9a227', METAL), t * torsoW * 0.36, top - 0.08 - i * 0.07 - (1 - t * t) * 0.07, zf + 0.002));
        }
      const gem = s.glow ?? '#b0203a';
      body.add(at(k.cyl(0.05, 0.05, 0.02, '#c9a227', METAL, 10), 0, top - 0.25, zf + 0.004, Math.PI / 2, 0, 0), at(k.box(0.035, 0.035, 0.03, gem, { emissive: gem, ei: 1.6 }), 0, top - 0.25, zf + 0.016));
      break;
    }
  }
  // colletto
  body.add(at(k.box(torsoW * 0.7, 0.07, 0.24, shade(s.main, 0.7)), 0, legH + torsoH + 0.01, 0));
  // cintura con fibbia e borsello
  body.add(at(k.box(torsoW + 0.03, 0.075, 0.31, LEATHER), 0, legH + 0.07, 0));
  body.add(at(k.box(0.08, 0.07, 0.03, s.trim, METAL), 0, legH + 0.07, 0.16));
  body.add(at(k.box(0.045, 0.035, 0.026, shade(LEATHER, 0.7)), 0, legH + 0.07, 0.167));
  body.add(at(k.box(0.012, 0.05, 0.02, s.trim, METAL), 0, legH + 0.07, 0.18));
  body.add(at(k.box(0.09, 0.1, 0.07, shade(LEATHER, 1.3)), -torsoW / 2 + 0.03, legH + 0.0, 0.127));
  body.add(at(k.box(0.095, 0.045, 0.075, shade(LEATHER, 1.05)), -torsoW / 2 + 0.03, legH + 0.04, 0.13));
  body.add(at(k.box(0.018, 0.018, 0.015, s.trim, METAL), -torsoW / 2 + 0.03, legH + 0.03, 0.17));

  if (ex.has('tabarro')) {
    body.add(at(k.box(torsoW * 0.5, 0.3, 0.03, s.second), 0, legH - 0.1, 0.16));
    body.add(at(k.box(torsoW * 0.5, 0.04, 0.035, s.trim), 0, legH - 0.24, 0.165));
    body.add(at(k.box(torsoW * 0.6, 0.28, 0.03, s.second), 0, legH - 0.08, -0.16));
  }
  if (ex.has('gonna')) {
    // veste lunga: copre le gambe, i piedi restano visibili quando cammina
    body.add(at(k.cyl(torsoW * 0.5, torsoW * 0.78, legH * 0.92, s.main, {}, 8), 0, legH * 0.52, 0));
    body.add(at(k.cyl(torsoW * 0.79, torsoW * 0.8, 0.05, s.trim, {}, 8), 0, legH * 0.08, 0));
  }
  if (ex.has('teschi')) {
    for (const x of [-0.12, 0.13]) {
      const sk = group(k.sph(0.045, BONE, {}, 6), at(k.box(0.05, 0.03, 0.04, BONE), 0, -0.035, 0.01));
      sk.add(at(k.box(0.015, 0.015, 0.01, '#120c0c'), -0.015, 0.0, 0.042), at(k.box(0.015, 0.015, 0.01, '#120c0c'), 0.015, 0.0, 0.042));
      body.add(at(sk, x, legH + 0.01, 0.17));
    }
  }
  if (ex.has('fiale')) {
    const cols = [s.glow ?? '#6aff8a', '#c83a5a', '#8a5aff'];
    cols.forEach((c, i) => body.add(at(k.box(0.035, 0.07, 0.035, c, { emissive: c, ei: 0.9 }), torsoW / 2 - 0.02 - i * 0.05, legH + 0.0, 0.15)));
  }
  if (ex.has('libro')) {
    body.add(at(k.box(0.13, 0.16, 0.05, '#2a1418'), torsoW / 2 + 0.02, legH - 0.04, 0.05, 0, 0, 0.15));
    body.add(at(k.box(0.03, 0.06, 0.055, s.trim, METAL), torsoW / 2 + 0.02, legH - 0.04, 0.06, 0, 0, 0.15));
  }
  if (ex.has('catene')) {
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      body.add(at(k.box(0.035, 0.025, 0.02, IRON, METAL), -torsoW / 2 + 0.04 + t * (torsoW - 0.08), legH + torsoH - 0.06 - t * (torsoH - 0.14), zf + 0.004, 0, 0, i % 2 ? 0.6 : -0.6));
    }
  }
  if (ex.has('rune')) {
    const c = s.glow ?? s.trim;
    for (const [x, y, w, hh] of [
      [-0.07, 0.12, 0.025, 0.09],
      [0.07, 0.12, 0.025, 0.09],
      [0, 0.2, 0.1, 0.022],
      [0, 0.06, 0.022, 0.07],
    ])
      body.add(at(k.box(w, hh, 0.014, c, { emissive: c, ei: 1.8 }), x, legH + y + 0.08, zf + 0.004));
  }
  if (ex.has('borsa')) {
    // borsa a tracolla: cinghia nera di traverso con le borchie d'argento e la borsetta sul fianco
    const len = Math.hypot(torsoW * 0.8, torsoH * 1.05);
    const ang = Math.atan2(torsoW * 0.8, torsoH * 1.05);
    const mid = legH + torsoH * 0.5;
    body.add(at(k.box(0.04, len, 0.02, '#141212'), 0, mid, zf + 0.022, 0, 0, ang));
    for (let i = 0; i < 4; i++) {
      const t = (i + 0.5) / 4 - 0.5;
      body.add(at(k.sph(0.012, '#d8dce4', METAL, 4), -Math.sin(ang) * len * t, mid + Math.cos(ang) * len * t, zf + 0.035));
    }
    body.add(at(k.box(0.04, torsoH * 0.9, 0.02, '#141212'), torsoW / 2 + 0.01, mid, -0.02, 0, 0, -0.2));
    const bag = group(at(k.box(0.16, 0.13, 0.06, '#181414'), 0, 0, 0), at(k.box(0.165, 0.05, 0.065, '#221c1c'), 0, 0.045, 0.002), at(k.box(0.03, 0.025, 0.02, '#d8dce4', METAL), 0, 0.02, 0.035));
    at(bag, -torsoW / 2 - 0.03, legH - 0.02, 0.06, 0, 0.3, 0);
    body.add(bag);
  }
  if (ex.has('faretra')) {
    const q = group(at(k.cyl(0.06, 0.055, 0.38, LEATHER, {}, 6), 0, 0, 0), at(k.cyl(0.065, 0.065, 0.04, s.trim, METAL, 6), 0, 0.176, 0));
    for (const [x, z] of [
      [-0.02, 0.01],
      [0.02, -0.01],
      [0, 0.025],
    ]) {
      q.add(at(k.box(0.012, 0.2, 0.012, WOOD), x, 0.27, z));
      // impennaggio a due colori: si vede sopra la spalla anche col mantello
      q.add(at(k.box(0.006, 0.08, 0.031, s.glow ?? '#d8d0c0'), x, 0.34, z));
      q.add(at(k.box(0.031, 0.08, 0.006, shade(s.trim, 0.8)), x, 0.34, z));
    }
    q.add(at(k.box(0.125, 0.03, 0.125, s.trim, METAL), 0, -0.17, 0));
    for (let i = 0; i < 3; i++) q.add(at(k.box(0.005, 0.025, 0.004, '#c8b890'), 0, -0.08 + i * 0.09, 0.061));
    body.add(at(q, 0.1, legH + torsoH * 0.62, -0.23, -0.12, 0, -0.5));
  }

  const shoulderY = legH + torsoH - 0.05;
  const puffy = chest === 'piumino' || chest === 'felpa';
  const arm = (side: number) => {
    const g = group(
      // giunto della spalla arrotondato: quando il braccio oscilla non si apre una fessura col busto
      at(k.sph(0.074, s.main, {}, 12), 0, -0.03, 0),
      at(k.box(0.13, 0.12, 0.14, s.main), 0, -0.04, 0),
      at(k.box(0.11, 0.16, 0.12, s.main), 0, -0.16, 0),
      at(k.box(0.125, 0.15, 0.13, puffy ? s.main : shade(s.second, 0.9)), 0, -0.29, 0),
      at(k.box(0.13, 0.035, 0.135, puffy ? shade(s.main, 0.62) : s.trim, armored ? METAL : {}), 0, -0.22, 0),
      at(k.box(0.1, 0.08, 0.1, armored ? IRON : s.skin, armored ? METAL : {}), 0, -0.39, 0),
      // pollice e cucitura della spalla
      at(k.box(0.035, 0.05, 0.04, armored ? IRON : shade(s.skin, 0.92), armored ? METAL : {}), -side * 0.055, -0.37, 0.04),
      at(k.box(0.135, 0.02, 0.145, shade(s.main, 0.7)), 0, -0.09, 0),
      // dita: nocche più chiare e tre solchi, così la mano non è un cubetto
      at(k.box(0.104, 0.02, 0.06, armored ? shade(IRON, 1.3) : shade(s.skin, 1.06), armored ? METAL : {}), 0, -0.37, 0.024),
      at(k.box(0.006, 0.04, 0.008, armored ? '#1c1c20' : shade(s.skin, 0.72)), -0.025, -0.41, 0.051),
      at(k.box(0.006, 0.04, 0.008, armored ? '#1c1c20' : shade(s.skin, 0.72)), 0, -0.41, 0.051),
      at(k.box(0.006, 0.04, 0.008, armored ? '#1c1c20' : shade(s.skin, 0.72)), 0.025, -0.41, 0.051),
    );
    if (puffy) {
      // polsino a coste della manica imbottita
      g.add(at(k.box(0.115, 0.05, 0.125, shade(s.main, 0.8)), 0, -0.345, 0));
    } else if (!armored) {
      // bracciale di cuoio con la borchia
      g.add(at(k.box(0.118, 0.06, 0.128, LEATHER), 0, -0.32, 0));
      g.add(at(k.box(0.03, 0.03, 0.02, s.trim, METAL), 0, -0.32, 0.068));
    }
    if (ex.has('spallacci')) {
      g.add(at(k.box(0.21, 0.07, 0.21, s.trim, METAL), side * 0.02, 0.04, 0, 0, 0, -side * 0.35));
      g.add(at(k.box(0.18, 0.06, 0.18, shade(s.trim, 0.7), METAL), side * 0.04, -0.01, 0, 0, 0, -side * 0.45));
    }
    if (ex.has('spine')) {
      for (const z of [-0.06, 0.06]) g.add(at(k.cone(0.03, 0.14, BONE, {}, 4), side * 0.06, 0.12, z, 0, 0, -side * 0.5));
    }
    return at(g, side * (torsoW / 2 + 0.07), shoulderY, 0);
  };
  const armR = arm(1);
  const armL = arm(-1);
  // un'arma trovata nel mondo prende il posto di quella di serie
  const wKind = arma?.look ?? def.weapon;
  const ws: Skin = arma ? { ...s, glow: arma.glow, trim: arma.trim ?? s.trim } : s;
  const w = weapon(k, wKind, ws);
  // le armi sono costruite con la lama verso -y: ruotandole di -75° la lama punta in avanti, non dietro la schiena
  at(w, 0, -0.38, 0.05, -Math.PI / 2.4, 0, 0);
  armR.add(w);
  // il punto dell'arma più lontano dalla spalla: la sua scia disegna il fendente
  const tip = new THREE.Vector3(0, -0.8, 0);
  {
    w.updateMatrixWorld(true);
    let best = -1;
    const v = new THREE.Vector3();
    w.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        const d = v.length();
        if (d > best) (best = d), tip.copy(v);
      }
    });
  }
  // l'arma forgiata: più lucente, con le rune che girano e il nucleo dell'elemento
  const runes = forgeDeco(k, w, arma);
  const off = offhand(k, wKind, ws);
  if (off) {
    // lo scudo resta dritto con la faccia in avanti; pugnale e artigli seguono la mano come l'arma
    off.rotation.x = wKind === 'spada-scudo' ? 0 : -Math.PI / 2.4;
    off.position.y = -0.38;
    armL.add(off);
  }
  body.add(armL, armR);

  if (ex.has('candele')) {
    for (const [x, hh] of [
      [-0.05, 0.1],
      [0.03, 0.07],
    ]) {
      armL.add(at(k.cyl(0.02, 0.02, hh, '#e8e0c8', {}, 5), x, 0.015 + hh / 2, 0));
      armL.add(at(k.cone(0.015, 0.04, '#ffcc55', { emissive: '#ffaa22', ei: 2 }, 4), x, 0.03 + hh, 0));
    }
  }

  const face = new Set(def.face ?? []);
  // testa: grande (stile chibi) con occhi grandi, iride colorata, sopracciglia spesse e bocca leggibile.
  // Ogni eroe ha i suoi capelli (forma e colore) e il colore degli occhi: si riconosce anche da lontano.
  const look = def.look ?? LOOKS[def.id] ?? { hair: 'corti' as HairStyle, color: hairColor(s), iris: '#4a3020' };
  const head = new THREE.Group();
  at(head, 0, legH + torsoH + headR * 0.86, 0);
  head.add(at(k.cyl(0.07, 0.085, 0.1, s.skin, {}, 6), 0, -headR * 0.85, 0));
  const skull = k.sph(headR, s.skin, {}, 14);
  skull.scale.set(1.04, 0.98, 1);
  head.add(skull);
  // punto sulla superficie della testa: i pezzi del viso stanno appoggiati sopra, non dentro
  const surf = (x: number, y: number) => Math.sqrt(Math.max(0, headR * headR - x * x - y * y));
  // sotto la maschera (naso, bocca, guance) non si disegna niente: spunterebbe attraverso la stoffa
  const masked = ex.has('maschera');
  const onFace = (o: THREE.Object3D, x: number, y: number, lift = 0.004, rz = 0) => {
    if (masked && y < -headR * 0.1) return;
    // il pezzo si gira come la superficie della testa in quel punto: occhi e bocca restano
    // appoggiati anche visti di tre quarti, invece di sporgere come targhette piatte
    head.add(at(o, x, y, surf(x, y) + lift, -Math.asin(Math.max(-0.9, Math.min(0.9, y / headR))) * 0.85, Math.asin(Math.max(-0.9, Math.min(0.9, x / headR))) * 0.85, rz));
  };
  const hairC = look.color;
  const angry = face.has('cicatrice') || face.has('benda');
  const ex0 = headR * 0.4;
  const ey0 = headR * 0.0;
  const ew = headR * (readable ? 0.46 : 0.4);
  const eh = headR * (readable ? 0.58 : 0.5);
  for (const x of [-1, 1]) {
    const exx = x * ex0;
    if (face.has('benda') && x < 0) continue;
    if (s.eyes) {
      // occhi luminosi: tutto l'occhio brilla, con una pupilla a fessura più chiara
      onFace(k.box(ew, eh * 0.8, 0.03, s.eyes, { emissive: s.eyes, ei: 2.4 }), exx, ey0, -0.002);
      onFace(k.box(ew * 0.25, eh * 0.6, 0.02, '#ffffff', { emissive: '#ffffff', ei: 1.2 }), exx, ey0, 0.012);
    } else {
      // bianco, iride, pupilla e riflesso
      onFace(k.box(ew, eh, 0.03, '#f4efe6'), exx, ey0, -0.006);
      onFace(k.box(ew * (readable ? 0.74 : 0.66), eh * (readable ? 0.82 : 0.74), 0.02, readable ? shade(look.iris, 0.7) : look.iris), exx - x * ew * 0.08, ey0 - eh * 0.06, 0.008);
      onFace(k.box(ew * (readable ? 0.44 : 0.34), eh * (readable ? 0.52 : 0.4), 0.02, '#0c0808'), exx - x * ew * 0.08, ey0 - eh * 0.08, 0.016);
      onFace(k.box(ew * (readable ? 0.26 : 0.2), ew * (readable ? 0.26 : 0.2), 0.02, '#ffffff', { emissive: '#ffffff', ei: readable ? 1.2 : 0.8 }), exx + x * ew * 0.12, ey0 + eh * 0.18, 0.022);
    }
    // palpebra superiore scura: dà forma all'occhio
    onFace(k.box(ew * 1.12, eh * 0.16, 0.025, '#1e1412'), exx, ey0 + eh * 0.5, 0.004, x * -0.08);
    if (face.has('trucco')) onFace(k.box(ew * 0.3, eh * 0.14, 0.02, '#1e1412'), exx + x * ew * 0.6, ey0 + eh * 0.56, 0.004, x * 0.5);
    // sopracciglia spesse, inclinate se il personaggio è un duro
    onFace(k.box(ew * 1.05, headR * (readable ? 0.12 : 0.08), 0.03, shade(hairC, readable ? 0.55 : 0.75)), exx, headR * (readable ? 0.44 : 0.4), 0.006, x * (angry ? 0.28 : -0.12));
    // guance e orecchie
    onFace(k.box(headR * 0.24, headR * 0.1, 0.015, '#' + new THREE.Color(s.skin).lerp(new THREE.Color('#e05a5a'), 0.4).getHexString()), x * headR * 0.56, -headR * 0.26, -0.002);
    head.add(at(k.box(0.045, 0.09, 0.07, shade(s.skin, 0.92)), x * headR * 1.0, -headR * 0.02, 0));
  }
  // naso e bocca (un piccolo sorriso)
  onFace(k.box(headR * 0.14, headR * 0.16, 0.04, shade(s.skin, 0.86)), 0, -headR * 0.16, 0.004);
  const lip = face.has('trucco') ? '#8a1838' : '#5a2222';
  if (face.has('sorriso')) {
    // gran sorriso a bocca aperta con i denti, angoli all'insù e guance piene
    onFace(k.box(headR * 0.46, headR * 0.16, 0.02, '#3a1416'), 0, -headR * 0.45, 0.002);
    onFace(k.box(headR * 0.4, headR * 0.07, 0.02, '#f6f2ea'), 0, -headR * 0.41, 0.008);
    for (const x of [-1, 1]) {
      onFace(k.box(headR * 0.12, headR * 0.06, 0.02, lip), x * headR * 0.25, -headR * 0.38, 0.006, x * 0.6);
      onFace(k.box(headR * 0.2, headR * 0.12, 0.02, '#' + new THREE.Color(s.skin).lerp(new THREE.Color('#e86a6a'), 0.35).getHexString()), x * headR * 0.5, -headR * 0.3, 0.004);
      // occhi socchiusi dalla risata
      onFace(k.box(ew * 1.05, eh * 0.18, 0.02, shade(s.skin, 0.9)), x * ex0, ey0 - eh * 0.42, 0.024, x * 0.12);
    }
  } else {
    const mw = readable ? 1.35 : 1;
    onFace(k.box(headR * 0.3 * mw, headR * 0.07 * mw, 0.02, readable ? '#3e1414' : lip), 0, -headR * 0.44, 0.002);
    for (const x of [-1, 1]) onFace(k.box(headR * 0.1 * mw, headR * 0.06 * mw, 0.02, readable ? '#3e1414' : lip), x * headR * 0.17 * mw, -headR * 0.4, 0.002, x * (angry ? -0.4 : 0.5));
  }
  // ── faccia di dolore: sopra quella normale, nascosta finché non arriva un colpo ──
  const pain = new THREE.Group();
  pain.visible = false;
  if (hatKind !== 'elmo-chiuso') {
    const onPain = (o: THREE.Object3D, x: number, y: number, lift: number, rz = 0) => {
      if (masked && y < -headR * 0.1) return;
      pain.add(at(o, x, y, surf(x, y) + lift, -Math.asin(Math.max(-0.9, Math.min(0.9, y / headR))) * 0.85, Math.asin(Math.max(-0.9, Math.min(0.9, x / headR))) * 0.85, rz));
    };
    const lid = shade(s.skin, 0.94);
    const line = '#1e1412';
    for (const x of [-1, 1]) {
      if (face.has('benda') && x < 0) continue;
      const exx = x * ex0;
      // palpebre chiuse sopra l'occhio, strizzate a ">  <"
      onPain(k.box(ew * 1.18, eh * 1.12, 0.02, lid), exx, ey0, 0.03);
      for (const d of [-1, 1]) onPain(k.box(ew * 0.72, headR * 0.075, 0.02, line), exx + x * ew * 0.08, ey0 + d * eh * 0.17, 0.036, d * x * 0.42);
      // sopracciglia alzate e strette verso il centro: dolore, non rabbia
      onPain(k.box(ew * 1.03, headR * (readable ? 0.117 : 0.087), 0.021, shade(hairC, readable ? 0.55 : 0.75)), exx - x * ew * 0.06, headR * 0.478, 0.043, x * -0.44);
      // guance arrossate
      onPain(k.box(headR * 0.26, headR * 0.11, 0.015, '#' + new THREE.Color(s.skin).lerp(new THREE.Color('#e05a5a'), 0.6).getHexString()), x * headR * 0.56, -headR * 0.26, 0.012);
    }
    // bocca spalancata in una smorfia, coi denti stretti
    onPain(k.box(headR * 0.537, headR * 0.243, 0.021, '#3a1416'), 0, -headR * 0.46, 0.031);
    onPain(k.box(headR * 0.433, headR * 0.06, 0.02, '#f6f2ea'), 0, -headR * 0.39, 0.037);
    onPain(k.box(headR * 0.427, headR * 0.05, 0.02, '#f6f2ea'), 0, -headR * 0.54, 0.037);
    for (const x of [-1, 1]) onPain(k.box(headR * 0.1, headR * 0.06, 0.02, lip), x * headR * 0.28, -headR * 0.52, 0.034, x * -0.5);
  }
  head.add(pain);
  if (face.has('cicatrice')) {
    const sc = shade(s.skin, 0.5);
    onFace(k.box(0.02, headR * 0.9, 0.02, sc), headR * 0.42, headR * 0.05, 0.012, 0.45);
    for (const y of [-0.14, 0.06, 0.24]) onFace(k.box(0.045, 0.012, 0.02, sc), headR * 0.42 - y * 0.45 * headR, headR * y, 0.016, -0.9);
  }
  if (face.has('pittura')) {
    const pc = s.glow ?? '#8a1a1a';
    for (const x of [-1, 1]) for (const dy of [0, 0.12]) onFace(k.box(headR * 0.3, headR * 0.06, 0.02, pc, s.glow ? { emissive: pc, ei: 1.4 } : {}), x * headR * 0.48, -headR * (0.22 + dy), 0.008, x * 0.2);
  }
  if (face.has('benda')) {
    onFace(k.box(ew * 1.25, eh * 1.15, 0.035, '#0d0809'), -ex0, ey0, 0.006);
    head.add(at(k.box(headR * 2.2, 0.024, headR * 2.15, '#0d0809'), 0, headR * 0.24, 0, 0, 0, 0.3));
  }
  if (face.has('baffi')) {
    const hc = shade(hairC, 0.9);
    onFace(k.box(headR * 0.5, headR * 0.12, 0.035, hc), 0, -headR * 0.3, 0.01);
    for (const x of [-1, 1]) onFace(k.box(headR * 0.22, headR * 0.09, 0.03, hc), x * headR * 0.32, -headR * 0.38, 0.008, x * 0.6);
  }
  if (face.has('barbetta')) {
    // barba corta brizzolata: puntini sul mento, sulle guance e baffetti
    const bc = shade(hairC, 1.15);
    for (const [x, y] of [[-0.5, -0.3], [-0.38, -0.5], [-0.2, -0.62], [0, -0.66], [0.2, -0.62], [0.38, -0.5], [0.5, -0.3], [-0.6, -0.12], [0.6, -0.12], [-0.12, -0.78], [0.12, -0.78]] as const)
      onFace(k.box(headR * 0.13, headR * 0.1, 0.02, bc), x * headR, y * headR, 0.006);
    onFace(k.box(headR * 0.44, headR * 0.07, 0.02, bc), 0, -headR * 0.32, 0.01);
  }
  if (face.has('orecchini')) for (const x of [-1, 1]) head.add(at(k.sph(0.022, '#d8dce4', METAL, 5), x * headR * 1.02, -headR * 0.18, 0.02));
  if (face.has('rughe')) for (const y of [0.5, 0.58]) onFace(k.box(headR * 0.5, 0.01, 0.02, shade(s.skin, 0.7)), 0, headR * y, 0.004);
  if (ex.has('maschera')) {
    // maschera di stoffa che fascia naso e mento seguendo la testa (non un blocco davanti alla faccia)
    const mk = (r: number, t0: number, t1: number, col: string) => {
      const m = k.mesh(new THREE.SphereGeometry(r, 18, 4, Math.PI / 2 - 1.75, 3.5, t0, t1 - t0), col);
      m.scale.set(1.04, 0.98, 1);
      head.add(m);
    };
    mk(headR * 1.045, 1.72, 2.75, s.second);
    mk(headR * 1.06, 1.68, 1.8, shade(s.second, 1.5));
  }
  if (ex.has('barba')) {
    // barba sotto la bocca, baffi a parte: si vedono naso e sorriso
    head.add(at(k.box(headR * 1.5, headR * 0.5, headR * 0.5, hairC), 0, -headR * 0.82, headR * 0.56));
    head.add(at(k.box(headR * 0.8, headR * 0.42, headR * 0.4, hairC), 0, -headR * 1.18, headR * 0.56));
    for (const x of [-1, 1]) head.add(at(k.box(headR * 0.36, headR * 0.12, 0.04, shade(hairC, 1.15)), x * headR * 0.2, -headR * 0.33, headR * 0.93, 0, 0, x * -0.25));
    head.add(at(k.box(headR * 0.4, headR * 0.06, 0.03, shade(hairC, 1.5)), 0, -headR * 0.72, headR * 0.82));
  }
  // capelli
  const helm = worn.get('elmo');
  const covered = ['cappuccio', 'elmo', 'elmo-chiuso', 'velo', 'chignon', 'pelle-lupo', 'parka'].includes(hatKind) || (!!helm && !helm.id.startsWith('corona'));
  const closed = hatKind === 'elmo-chiuso' || hatKind === 'elmo';
  const hi = shade(hairC, 1.5);
  const style: HairStyle = hatKind === 'chignon' ? 'chignon' : look.hair;
  // calotta dei capelli: ci poggiano sopra occhiali e cappelli
  const hairShell: Shell = style === 'rasati' ? { c: new THREE.Vector3(0, headR * 0.1, -headR * 0.1), R: headR * 1.04 } : { c: new THREE.Vector3(0, headR * 0.14, -headR * 0.12), R: headR * 1.07 };
  const bald = covered && !(hatKind === 'chignon' && !helm);
  if (!covered || (hatKind === 'chignon' && !helm)) {
    if (style !== 'rasati') {
      // calotta larga come il cranio (che è un po' schiacciato ai lati)
      const cap = at(k.sph(hairShell.R, hairC, {}, 18), hairShell.c.x, hairShell.c.y, hairShell.c.z);
      cap.scale.set(1.04, 1, 1);
      head.add(cap);
      // frangia a ciocche affusolate che scendono aderenti alla fronte (non alette che sporgono)
      for (const [x, ln, tw] of [[-0.62, 0.42, 0.25], [-0.3, 0.5, 0.1], [0.02, 0.46, -0.05], [0.34, 0.5, -0.12], [0.62, 0.4, -0.25]] as const) {
        const d = new THREE.Vector3(x, 0.62, 0.78).normalize();
        const base = hairShell.c.clone().addScaledVector(d, hairShell.R - 0.004);
        // tangente alla calotta, verso il basso e in avanti
        const tan = new THREE.Vector3(0, -1, 0).addScaledVector(d, d.y).normalize();
        const len = headR * ln;
        const lock = k.cone(headR * 0.24, len, hairC, {}, 4);
        // asse della ciocca lungo la tangente (punta in giù), lato piatto sulla testa
        lock.scale.set(1, 1, 0.45);
        lock.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(tan, d), tan, d));
        lock.position.copy(base).addScaledVector(tan, len * 0.42).addScaledVector(d, 0.004);
        lock.rotateOnWorldAxis(d, tw);
        head.add(lock);
      }
      // riflesso di luce sui capelli
      head.add(onShell(k.box(headR * 0.62, headR * 0.07, 0.012, hi), hairShell, new THREE.Vector3(-0.2, 0.92, 0.42), 0.002));
    } else {
      // capelli rasati: una calotta corta che copre anche la nuca, con l'attaccatura alta sulla fronte
      const cap = at(k.sph(hairShell.R, hairC, {}, 18), hairShell.c.x, hairShell.c.y, hairShell.c.z);
      cap.scale.set(1.04, 1, 1);
      head.add(cap);
    }
    if (style === 'lunghi') {
      // la massa dietro: un volume arrotondato che esce da sotto la calotta e scende sulla schiena,
      // con le punte in fondo (prima era una lastra con gli spigoli che bucavano i capelli)
      const back = new THREE.Group();
      at(back, 0, headR * 0.2, -headR * 0.6);
      const mass = at(k.sph(headR, hairC, {}, 14), 0, -headR * 0.8, -headR * 0.14);
      mass.scale.set(0.92, 1.1, 0.34);
      back.add(mass);
      for (let i = 0; i < 5; i++) back.add(at(k.cone(headR * 0.2, headR * 0.42, i % 2 ? hairC : shade(hairC, 0.85), {}, 4), -headR * 0.56 + i * headR * 0.28, -headR * 1.86 + Math.abs(i - 2) * headR * 0.1, -headR * 0.14, Math.PI, Math.PI / 4, 0));
      head.add(back);
      sway.push(back);
      for (const x of [-1, 1]) head.add(at(k.box(headR * 0.4, headR * 1.7, headR * 0.4, hairC), x * headR * 0.92, -headR * 0.55, headR * 0.05));
    } else if (style === 'coda') {
      const tail = new THREE.Group();
      at(tail, 0, headR * 0.5, -headR * 0.95);
      tail.add(at(k.cyl(0.05, 0.05, 0.05, s.trim, {}, 6), 0, 0, 0, Math.PI / 2, 0, 0));
      tail.add(at(k.cone(headR * 0.42, headR * 2.1, hairC, {}, 7), 0, -headR * 1.0, -0.04, Math.PI, 0, 0));
      head.add(tail);
      sway.push(tail);
    } else if (style === 'spinosi') {
      for (const [x, y, z, rx, rz] of [[0, 1.0, -0.1, -0.5, 0], [-0.5, 0.85, -0.1, -0.4, 0.6], [0.5, 0.85, -0.1, -0.4, -0.6], [-0.3, 0.7, -0.7, -1.3, 0.4], [0.3, 0.7, -0.7, -1.3, -0.4], [0, 0.4, -0.95, -1.8, 0], [-0.85, 0.5, -0.3, -0.6, 1.1], [0.85, 0.5, -0.3, -0.6, -1.1]] as const)
        head.add(at(k.cone(headR * 0.3, headR * 0.9, hairC, {}, 5), x * headR, y * headR, z * headR, rx, 0, rz));
    } else if (style === 'ricci') {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const yy = i % 2 ? 0.55 : 0.2;
        // i riccioli davanti al viso lo coprirebbero: lì restano solo quelli alti, sulla fronte
        if (Math.sin(a) > 0.35 && Math.abs(Math.cos(a)) < 0.8 && i % 2 === 0) continue;
        head.add(at(k.sph(headR * 0.3, i % 3 ? hairC : hi, {}, 6), Math.cos(a) * headR * 0.95, headR * yy + Math.sin(i) * 0.02, Math.sin(a) * headR * 0.9 - headR * 0.15));
      }
      head.add(at(k.sph(headR * 0.4, hairC, {}, 6), 0, headR * 1.0, -headR * 0.1));
    } else if (style === 'selvaggi') {
      for (const [x, y, z, rx, rz] of [[-0.95, 0.35, -0.2, 0, 0.9], [0.95, 0.35, -0.2, 0, -0.9], [-0.7, 0.85, -0.3, -0.3, 0.6], [0.7, 0.85, -0.3, -0.3, -0.6], [0, 0.9, -0.6, -1.0, 0], [-0.4, 0.1, -0.95, -1.6, 0.3], [0.4, 0.1, -0.95, -1.6, -0.3]] as const)
        head.add(at(k.box(headR * 0.34, headR * 0.8, headR * 0.26, hairC), x * headR, y * headR, z * headR, rx, 0, rz));
    } else if (style === 'chignon') {
      head.add(at(k.sph(headR * 0.5, hairC, {}, 8), 0, headR * 0.95, -headR * 0.55));
      head.add(at(k.cyl(headR * 0.36, headR * 0.36, 0.04, s.trim, {}, 8), 0, headR * 0.8, -headR * 0.5, -0.6, 0, 0));
    }
  } else if (!closed) {
    // sotto il cappuccio o il velo esce una frangia (e i capelli lunghi davanti)
    if (look.hair === 'ricci') {
      // riccioli che scappano dal cappuccio: sulla fronte e giù lungo le guance
      for (const [x, y, z, rr] of [[-0.5, 0.7, 0.62, 0.22], [-0.15, 0.82, 0.62, 0.24], [0.22, 0.8, 0.62, 0.22], [0.55, 0.66, 0.6, 0.2], [-0.82, 0.3, 0.5, 0.2], [0.84, 0.32, 0.48, 0.2], [-0.86, -0.08, 0.42, 0.18], [0.88, -0.05, 0.4, 0.17]] as const)
        head.add(at(k.sph(headR * rr, Math.round(x * 10) % 3 ? hairC : hi, {}, 6), x * headR, y * headR, z * headR));
    } else
      for (const [x, rz] of [[-0.42, 0.3], [0.05, 0], [0.45, -0.35]] as const)
        head.add(at(k.box(headR * 0.4, headR * 0.26, headR * 0.25, hairC), x * headR, headR * 0.72, headR * 0.66, -0.4, 0, rz));
    if (look.hair === 'lunghi')
      for (const x of [-1, 1]) head.add(at(k.box(headR * 0.3, headR * 1.5, headR * 0.3, hairC), x * headR * 1.02, -headR * 0.55, headR * 0.12));
  }
  // con un elmo indossato il cappello di serie lascia il posto all'elmo
  const ht = worn.has('elmo') ? null : hat(k, hatKind, s, headR, bald ? { c: new THREE.Vector3(0, 0, 0), R: headR * 1.02 } : hairShell);
  if (ht) head.add(ht);
  body.add(head);

  if (ex.has('pelliccia')) {
    const fur = s.main === s.second ? '#4a4038' : shade(s.second, 1.6);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.75 + (i / 6) * Math.PI * 1.5;
      body.add(at(k.sph(0.075, fur, {}, 6), Math.sin(a) * torsoW * 0.48, legH + torsoH + 0.02, Math.cos(a) * 0.12 - 0.02));
    }
  }
  let wings: THREE.Object3D[] | undefined;
  if (ex.has('mantello')) {
    // mantello a brandelli: strisce di lunghezza diversa, con la fodera e il fermaglio
    const cape = new THREE.Group();
    const n = 5;
    const cw = torsoW * 1.05;
    for (let i = 0; i < n; i++) {
      const len = 0.62 + ((i * 37) % 5) * 0.035 - (i === 0 || i === n - 1 ? 0.06 : 0);
      cape.add(at(k.box(cw / n + 0.005, len, 0.025, s.second), -cw / 2 + (i + 0.5) * (cw / n), -len / 2, 0));
    }
    cape.add(at(k.box(cw, 0.05, 0.03, s.trim), 0, -0.02, 0.005));
    at(cape, 0, legH + torsoH + 0.02, -0.17, 0.14, 0, 0);
    body.add(cape);
    sway.push(cape);
    body.add(at(k.box(0.06, 0.06, 0.03, s.trim, { ...METAL, ...glowOf(s, 1) }), 0, legH + torsoH - 0.02, 0.15));
  }
  if (ex.has('ali-ossa')) {
    const c = s.glow ?? s.trim;
    const wing = (side: number) => {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) g.add(at(k.cyl(0.012, 0.016, 0.42 - i * 0.07, BONE, {}, 4), side * (0.12 + i * 0.03), 0.12 - i * 0.08, 0, 0, 0, -side * (0.9 + i * 0.35)));
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, side * 0.36, 0.28, 0, side * 0.38, -0.02, 0, 0, 0, 0, side * 0.38, -0.02, 0, side * 0.22, -0.2, 0], 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.55, emissive: new THREE.Color(c), emissiveIntensity: 0.6, flatShading: true }));
      g.add(m);
      return at(g, side * 0.08, legH + torsoH - 0.08, -0.18);
    };
    wings = [wing(-1), wing(1)];
    body.add(...wings);
  }
  if (s.glow) {
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 24), new THREE.MeshBasicMaterial({ color: s.glow, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    root.add(aura);
  }

  if (worn.size) dressGear(k, worn, { head, body, armL, armR, legL, legR, headR, legH, torsoW, torsoH, torsoY, shoulderY, sway });

  body.scale.setScalar(sc);
  const pulse = k.mats.filter((m) => m.emissiveIntensity >= 1.5 && m.emissive.getHex() !== 0);
  return { root, body, legL, legR, armL, armR, head, wings, sway, spin: runes ? [runes] : undefined, pulse, mats: k.mats, height: (legH + torsoH + headR * 2) * sc, hover: 0, kind: 'umano', style: WEAPON_STYLE[wKind], tip, pain: pain.children.length ? pain : undefined };
}


/** capelli e occhi di ogni eroe: restano gli stessi con ogni skin, così il viso si riconosce */
const LOOKS: Record<string, { hair: HairStyle; color: string; iris: string }> = {
  bruno: { hair: 'corti', color: '#4a2a18', iris: '#5a3a1a' },
  lia: { hair: 'coda', color: '#c4572a', iris: '#2f7a3a' },
  tobia: { hair: 'rasati', color: '#2e2018', iris: '#3a5a8a' },
  nina: { hair: 'chignon', color: '#e2b85a', iris: '#4a8ad0' },
  grigio: { hair: 'lunghi', color: '#9a9aa2', iris: '#6a7a8a' },
  selene: { hair: 'lunghi', color: '#dcdcf0', iris: '#7a4ad0' },
  mira: { hair: 'selvaggi', color: '#6a2c1a', iris: '#c08a20' },
  pip: { hair: 'ricci', color: '#e0843a', iris: '#3a7a4a' },
  ada: { hair: 'lunghi', color: '#f0dca0', iris: '#3a8ac8' },
  vesper: { hair: 'lunghi', color: '#1e1420', iris: '#a01a3a' },
  orso: { hair: 'selvaggi', color: '#6e4a28', iris: '#4a6a8a' },
  kaito: { hair: 'spinosi', color: '#1c1c2e', iris: '#c89a20' },
  fiamma: { hair: 'ricci', color: '#d84a22', iris: '#6a3a1a' },
  corvo: { hair: 'lunghi', color: '#26262e', iris: '#5a2a7a' },
  astra: { hair: 'lunghi', color: '#a8baff', iris: '#3a5ad0' },
  nerea: { hair: 'coda', color: '#2a6a7a', iris: '#2aa8c8' },
  brando: { hair: 'selvaggi', color: '#7a3a1a', iris: '#4a6a2a' },
  cassio: { hair: 'ricci', color: '#3a2418', iris: '#8a5a20' },
  dagna: { hair: 'coda', color: '#d86a2a', iris: '#4a7aa8' },
  sirio: { hair: 'lunghi', color: '#e8e8f0', iris: '#e8e0c0' },
  zaira: { hair: 'lunghi', color: '#1a1008', iris: '#c88a20' },
  thalassa: { hair: 'lunghi', color: '#1a7a8a', iris: '#3ad8ff' },
  elios: { hair: 'corti', color: '#f0d070', iris: '#e8a020' },
};

function hairColor(s: Skin) {
  return shade(s.second, 0.7);
}

/** Golem e drago non hanno il corpo umano: i pezzi si adattano alla forma delle loro parti. */
function dressBeast(k: Kit, worn: Map<string, GearDef>, rig: Rig): Rig {
  if (!worn.size) return rig;
  rig.root.updateMatrixWorld(true);
  // scatola di una parte nelle sue coordinate
  // scatola di una parte nelle sue coordinate; con main=true solo il suo pezzo più grande
  // (senza corna, ali o braccia attaccate)
  const boxOf = (o: THREE.Object3D, main = false) => {
    const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
    const all = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
    if (!main) return all;
    let best: THREE.Box3 | null = null;
    let vol = 0;
    for (const c of o.children) {
      if (!(c as THREE.Mesh).isMesh) continue;
      const b = new THREE.Box3().setFromObject(c).applyMatrix4(inv);
      const s = b.getSize(new THREE.Vector3());
      if (s.x * s.y * s.z > vol) (vol = s.x * s.y * s.z), (best = b);
    }
    return best ?? all;
  };
  const glow = (g: GearDef) => (g.rarity === 'epica' || g.rarity === 'leggendaria' ? { ...METAL, emissive: g.trim, ei: 1 } : METAL);
  const elmo = worn.get('elmo');
  const head = rig.head;
  if (elmo && head) {
    const b = boxOf(head, true);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    const r = Math.max(sz.x, sz.z) * 0.5;
    if (elmo.id.startsWith('corona')) {
      head.add(at(k.cyl(r * 0.7, r * 0.75, r * 0.25, elmo.color, METAL, 10), c.x, b.max.y + r * 0.08, c.z));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        head.add(at(k.cone(r * 0.1, r * 0.35, elmo.trim, glow(elmo), 4), c.x + Math.sin(a) * r * 0.68, b.max.y + r * 0.35, c.z + Math.cos(a) * r * 0.68));
      }
    } else {
      const dome = k.mesh(new THREE.SphereGeometry(r * 0.85, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5), elmo.color, METAL);
      head.add(at(dome, c.x, b.max.y - sz.y * 0.3, c.z));
      head.add(at(k.cyl(r * 0.88, r * 0.9, r * 0.12, elmo.trim, glow(elmo), 10), c.x, b.max.y - sz.y * 0.3, c.z));
    }
  }
  const arm = worn.get('armatura');
  if (arm) {
    const b = boxOf(rig.body, true);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    // placca sul petto con la gemma e la cinghia
    rig.body.add(at(k.box(sz.x * 0.5, sz.y * 0.26, 0.05, arm.color, METAL), c.x, c.y + sz.y * 0.12, b.max.z - sz.z * 0.08));
    rig.body.add(at(k.box(sz.x * 0.56, 0.05, 0.06, arm.trim, glow(arm)), c.x, c.y - 0.01, b.max.z - sz.z * 0.06));
    rig.body.add(at(k.sph(0.05, arm.trim, { emissive: arm.trim, ei: 1.2 }, 6), c.x, c.y + sz.y * 0.13, b.max.z - sz.z * 0.04));
  }
  const band = (g: GearDef, parts: THREE.Object3D[], low: number) => {
    for (const o of parts) {
      const b = boxOf(o);
      const sz = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      o.add(at(k.box(sz.x * 1.08, Math.max(0.06, sz.y * 0.18), sz.z * 1.08, g.color, METAL), c.x, b.min.y + sz.y * low, c.z));
      o.add(at(k.box(sz.x * 1.12, 0.03, sz.z * 1.12, g.trim, glow(g)), c.x, b.min.y + sz.y * (low + 0.1), c.z));
    }
  };
  const gl = worn.get('guanti');
  if (gl) band(gl, [rig.armL, rig.armR].filter((o): o is THREE.Object3D => !!o), 0.12);
  const st = worn.get('stivali');
  if (st) band(st, [rig.legL, rig.legR].filter((o): o is THREE.Object3D => !!o), 0.08);
  const ring = worn.get('anello');
  const hand = rig.armR;
  if (ring && hand) {
    const b = boxOf(hand);
    const c = b.getCenter(new THREE.Vector3());
    hand.add(at(k.sph(0.045, ring.trim, { emissive: ring.trim, ei: 1.6 }, 6), c.x, b.min.y + 0.12, b.max.z));
  }
  rig.mats = k.mats;
  rig.pulse = k.mats.filter((m) => m.emissiveIntensity >= 1.5 && m.emissive.getHex() !== 0);
  return rig;
}

function buildGolem(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin): Rig {
  // golem di lapidi: lastre con croci e nomi incisi, crepe che brillano, catene
  const glow = { emissive: s.trim, ei: 1.4 };
  const leg = () => group(at(k.box(0.22, 0.36, 0.24, s.second), 0, -0.18, 0), at(k.box(0.26, 0.1, 0.3, shade(s.second, 0.8)), 0, -0.32, 0.03));
  const legL = leg();
  const legR = leg();
  at(legL, -0.17, 0.36, 0);
  at(legR, 0.17, 0.36, 0);
  body.add(legL, legR);
  body.add(at(k.box(0.7, 0.55, 0.44, s.main), 0, 0.66, 0));
  // bacino: lega il busto alle gambe (prima tra i due c'era una fessura)
  body.add(at(k.box(0.5, 0.12, 0.34, shade(s.second, 0.9)), 0, 0.37, 0));
  // lapide sul petto con la croce che brilla
  body.add(at(k.box(0.36, 0.42, 0.06, shade(s.main, 1.25)), 0, 0.68, 0.23));
  body.add(at(k.cyl(0.18, 0.18, 0.06, shade(s.main, 1.25), {}, 8), 0, 0.89, 0.23, Math.PI / 2, 0, 0));
  body.add(at(k.box(0.05, 0.26, 0.02, s.trim, glow), 0, 0.72, 0.265), at(k.box(0.16, 0.05, 0.02, s.trim, glow), 0, 0.78, 0.265));
  for (const y of [0.55, 0.51]) body.add(at(k.box(0.22, 0.015, 0.015, shade(s.main, 0.6)), 0, y, 0.265));
  // crepe luminose
  body.add(at(k.box(0.025, 0.2, 0.02, s.trim, glow), -0.28, 0.62, 0.22, 0, 0, 0.4), at(k.box(0.025, 0.16, 0.02, s.trim, glow), 0.27, 0.8, 0.22, 0, 0, -0.5));
  // spalle di pietra con le catene
  const arm = (side: number) => {
    const a = group(
      at(k.box(0.28, 0.2, 0.3, shade(s.main, 1.1)), side * 0.02, 0.02, 0),
      at(k.box(0.2, 0.42, 0.2, s.main), 0, -0.2, 0),
      at(k.box(0.3, 0.26, 0.3, s.second), 0, -0.48, 0),
      at(k.box(0.31, 0.05, 0.31, s.trim, glowOf(s, 1.2)), 0, -0.4, 0),
    );
    for (let i = 0; i < 4; i++) a.add(at(k.box(0.04, 0.03, 0.02, IRON, METAL), side * 0.11, -0.1 - i * 0.06, 0.1, 0, 0, i % 2 ? 0.5 : -0.5));
    return at(a, side * 0.47, 0.88, 0);
  };
  const armL = arm(-1);
  const armR = arm(1);
  body.add(armL, armR);
  const head = group(
    at(k.box(0.3, 0.26, 0.28, s.main), 0, 0, 0),
    at(k.box(0.34, 0.06, 0.32, shade(s.main, 0.7)), 0, 0.14, 0),
    at(k.box(0.22, 0.05, 0.02, s.trim, glow), 0, 0.02, 0.15),
    at(k.box(0.05, 0.05, 0.02, s.trim, glow), -0.06, 0.02, 0.155),
    at(k.box(0.05, 0.05, 0.02, s.trim, glow), 0.06, 0.02, 0.155),
  );
  at(head, 0, 1.07, 0.04);
  body.add(head);
  for (const [x, y] of [
    [-0.25, 0.85],
    [0.2, 0.47],
    [0.28, 0.98],
  ])
    body.add(at(k.box(0.12, 0.1, 0.12, s.second), x, y, 0.2));
  if (s.glow) for (const x of [-0.2, 0.15]) body.add(at(k.box(0.14, 0.04, 0.1, shade(s.glow, 0.6)), x, 0.95, 0.12));
  return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 1.2, hover: 0, kind: 'umano', style: 'schianto' };
}

/**
 * Armature e accessori addosso all'eroe: ogni pezzo si attacca alla sua parte del corpo (testa,
 * busto, braccia, gambe) e si muove con lei. Colori del pezzo; i più rari hanno il bordo che brilla.
 */
function dressGear(
  k: Kit,
  worn: Map<string, GearDef>,
  d: { head: THREE.Object3D; body: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; legL: THREE.Object3D; legR: THREE.Object3D; headR: number; legH: number; torsoW: number; torsoH: number; torsoY: number; shoulderY: number; sway: THREE.Object3D[] },
) {
  const rare = (g: GearDef) => g.rarity === 'epica' || g.rarity === 'leggendaria';
  // metallo o stoffa/cuoio, a seconda del pezzo
  const soft = (g: GearDef) => /cuoio|cappuccio|giubba|manto|stivali-palude|stivali-sabbia|arciere|ranger|spettro/.test(g.id);
  const mainOf = (g: GearDef) => (soft(g) ? { rough: 0.85 } : METAL);
  const trimOf = (g: GearDef) => (rare(g) ? { ...METAL, emissive: g.trim, ei: g.rarity === 'leggendaria' ? 1.3 : 0.8 } : METAL);
  const { headR: r, torsoW: tw, torsoH: th, legH } = d;

  const elmo = worn.get('elmo');
  if (elmo) {
    const h = new THREE.Group();
    if (elmo.id.startsWith('corona')) {
      // corona: cerchio d'oro con le punte e una gemma davanti
      h.add(at(k.cyl(r * 0.92, r * 0.95, r * 0.28, elmo.color, METAL, 10), 0, r * 0.72, 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        h.add(at(k.cone(r * 0.12, r * 0.4, i % 2 ? elmo.color : elmo.trim, i % 2 ? METAL : trimOf(elmo), 4), Math.sin(a) * r * 0.88, r * 1.02, Math.cos(a) * r * 0.88));
      }
      h.add(at(k.sph(r * 0.11, elmo.trim, { emissive: elmo.trim, ei: 1.4 }, 6), 0, r * 0.74, r * 0.95));
    } else if (soft(elmo)) {
      // cappuccio di stoffa: copre testa e nuca, con l'orlo sul viso
      const hood = k.mesh(new THREE.SphereGeometry(r * 1.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), elmo.color, mainOf(elmo));
      hood.rotation.x = -0.35;
      h.add(at(hood, 0, r * 0.05, -r * 0.08));
      h.add(at(k.cyl(r * 0.92, r * 1.0, r * 0.12, elmo.trim, mainOf(elmo), 10), 0, -r * 0.18, r * 0.22, 0.55, 0, 0));
      h.add(at(k.cone(r * 0.3, r * 0.55, elmo.color, mainOf(elmo), 5), 0, r * 0.55, -r * 1.0, -1.1, 0, 0));
    } else {
      // elmo di metallo: calotta, tesa, cresta e nasale
      const dome = k.mesh(new THREE.SphereGeometry(r * 1.13, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), elmo.color, mainOf(elmo));
      h.add(at(dome, 0, r * 0.06, 0));
      h.add(at(k.cyl(r * 1.17, r * 1.2, r * 0.13, elmo.trim, trimOf(elmo), 12), 0, -r * 0.13, 0));
      h.add(at(k.box(r * 0.16, r * 0.3, r * 1.9, elmo.trim, trimOf(elmo)), 0, r * 1.12, 0));
      h.add(at(k.box(r * 0.13, r * 0.5, r * 0.1, elmo.color, METAL), 0, -r * 0.32, r * 1.12));
      // paraorecchie
      for (const x of [-1, 1]) h.add(at(k.box(r * 0.12, r * 0.55, r * 0.6, elmo.color, METAL), x * r * 1.08, -r * 0.4, -r * 0.05));
      if (rare(elmo)) for (const x of [-1, 1]) h.add(at(k.cone(r * 0.12, r * 0.5, elmo.trim, trimOf(elmo), 4), x * r * 0.95, r * 0.75, 0, 0, 0, -x * 0.7));
    }
    d.head.add(h);
  }

  const arm = worn.get('armatura');
  if (arm) {
    const y = d.torsoY + 0.02;
    const zf = 0.155;
    const m = mainOf(arm);
    if (soft(arm)) {
      // stoffa o cuoio: mantello sulla schiena che ondeggia, risvolti a V e fascia in vita
      const cape = new THREE.Group();
      at(cape, 0, d.shoulderY + 0.02, -zf + 0.01);
      cape.add(at(k.box(tw * 1.15, th * 1.55, 0.035, shade(arm.color, 0.85), m), 0, -th * 0.76, -0.02, 0.08, 0, 0));
      cape.add(at(k.box(tw * 1.18, 0.05, 0.05, arm.trim, trimOf(arm)), 0, -th * 1.52, -0.08, 0.08, 0, 0));
      d.body.add(cape);
      d.sway.push(cape);
      for (const x of [-1, 1]) d.body.add(at(k.box(tw * 0.2, th * 0.78, 0.03, arm.color, m), x * tw * 0.27, y + 0.02, zf + 0.005, 0, 0, x * 0.32));
      d.body.add(at(k.box(tw * 1.06, 0.075, 0.33, arm.trim, trimOf(arm)), 0, y - th * 0.36, 0));
      d.body.add(at(k.box(0.06, 0.07, 0.03, shade(arm.trim, 1.3), METAL), 0, y - th * 0.36, zf + 0.03));
      d.body.add(at(k.box(tw * 0.62, 0.06, 0.32, arm.trim, trimOf(arm)), 0, y + th * 0.41, 0));
    } else {
      // metallo: pettorale e schiena sopra l'abito, con le lamine e la cintura del colore del bordo
      d.body.add(at(k.box(tw * 0.98, th * 0.72, 0.05, arm.color, m), 0, y + th * 0.04, zf));
      d.body.add(at(k.box(tw * 0.98, th * 0.72, 0.05, shade(arm.color, 0.8), m), 0, y + th * 0.04, -zf));
      d.body.add(at(k.box(tw * 1.06, 0.06, 0.34, arm.trim, trimOf(arm)), 0, y - th * 0.38, 0));
      for (let i = 0; i < 3; i++) d.body.add(at(k.box(tw * (0.86 - i * 0.12), 0.025, 0.02, shade(arm.color, 1.35), m), 0, y + th * 0.24 - i * th * 0.17, zf + 0.03));
      d.body.add(at(k.box(tw * 0.55, 0.05, 0.3, arm.trim, trimOf(arm)), 0, y + th * 0.41, 0));
      d.body.add(at(k.sph(0.04, arm.trim, { emissive: arm.trim, ei: rare(arm) ? 1.5 : 0.5 }, 6), 0, y + th * 0.06, zf + 0.04));
    }
    // spallacci sulle braccia
    for (const [a, side] of [[d.armL, -1], [d.armR, 1]] as const) {
      const pad = k.mesh(new THREE.SphereGeometry(0.115, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5), arm.color, m);
      a.add(at(pad, side * 0.015, 0.0, 0, 0, 0, -side * 0.3));
      a.add(at(k.box(0.2, 0.025, 0.2, arm.trim, trimOf(arm)), side * 0.015, -0.01, 0, 0, 0, -side * 0.3));
    }
  }

  const gl = worn.get('guanti');
  if (gl) {
    for (const [a, side] of [[d.armL, -1], [d.armR, 1]] as const) {
      a.add(at(k.box(0.125, 0.1, 0.13, gl.color, mainOf(gl)), 0, -0.385, 0));
      a.add(at(k.box(0.14, 0.06, 0.145, gl.trim, trimOf(gl)), 0, -0.315, 0));
      a.add(at(k.box(0.04, 0.05, 0.045, gl.color, mainOf(gl)), -side * 0.06, -0.37, 0.045));
    }
  }

  const st = worn.get('stivali');
  if (st) {
    for (const leg of [d.legL, d.legR]) {
      leg.add(at(k.box(0.18, legH * 0.46, 0.2, st.color, mainOf(st)), 0, -legH * 0.77, 0.005));
      leg.add(at(k.box(0.2, 0.05, 0.215, st.trim, trimOf(st)), 0, -legH * 0.55, 0.005));
      leg.add(at(k.box(0.165, 0.075, 0.11, st.color, mainOf(st)), 0, -legH + 0.04, 0.12));
      leg.add(at(k.box(0.19, 0.025, 0.25, shade(st.color, 0.5)), 0, -legH + 0.012, 0.05));
    }
  }

  const ring = worn.get('anello');
  if (ring) {
    // l'anello alla mano dell'arma: una gemma che brilla
    const band = k.mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 10), ring.color, METAL);
    d.armR.add(at(band, 0, -0.375, 0.005, Math.PI / 2, 0, 0));
    d.armR.add(at(k.sph(0.025, ring.trim, { emissive: ring.trim, ei: 1.6 }, 6), 0.0, -0.375, 0.065));
  }
}

function buildDragon(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin, hatKind: Hat): Rig {
  const glow = glowOf(s, 0.6);
  const eye = s.eyes ?? '#ffd070';
  const leg = () => group(at(k.box(0.16, 0.28, 0.18, s.main), 0, -0.14, 0), at(k.box(0.2, 0.06, 0.24, s.trim), 0, -0.27, 0.04), at(k.cone(0.025, 0.07, BONE, {}, 4), -0.05, -0.27, 0.17, Math.PI / 2, 0, 0), at(k.cone(0.025, 0.07, BONE, {}, 4), 0.05, -0.27, 0.17, Math.PI / 2, 0, 0));
  const legL = leg();
  const legR = leg();
  at(legL, -0.15, 0.28, 0);
  at(legR, 0.15, 0.28, 0);
  body.add(legL, legR);
  const belly = k.sph(0.34, s.main, {}, 10);
  belly.scale.set(1, 1.1, 0.95);
  body.add(at(belly, 0, 0.6, 0));
  // piastre del ventre
  for (let i = 0; i < 4; i++) body.add(at(k.box(0.3 - i * 0.03, 0.05, 0.06, s.second), 0, 0.42 + i * 0.1, 0.29 - Math.abs(i - 1.5) * 0.02));
  // spine sulla schiena
  for (let i = 0; i < 4; i++) body.add(at(k.cone(0.05, 0.14, s.trim, glow, 4), 0, 0.92 - i * 0.12, -0.18 - i * 0.06, -0.6, 0, 0));
  const tail = group(at(k.cone(0.14, 0.6, s.main, {}, 6), 0, 0, -0.3, -Math.PI / 2.3, 0, 0), at(k.cone(0.09, 0.16, s.trim, glowOf(s, 1.2), 4), 0, 0.12, -0.62, -0.9, 0, 0));
  at(tail, 0, 0.4, -0.15);
  body.add(tail);
  const wing = (side: number) => {
    const wgeo = new THREE.BufferGeometry();
    wgeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, side * 0.6, 0.4, -0.1, side * 0.5, -0.15, -0.15, 0, 0, 0, side * 0.5, -0.15, -0.15, side * 0.25, -0.25, -0.1], 3));
    wgeo.computeVertexNormals();
    const m = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({ color: s.second, side: THREE.DoubleSide, flatShading: true, emissive: new THREE.Color(s.glow ?? '#000'), emissiveIntensity: s.glow ? 0.35 : 0 }));
    m.castShadow = true;
    const g = group(m, at(k.cyl(0.018, 0.02, 0.7, s.main, {}, 4), side * 0.3, 0.2, -0.05, 0, 0, -side * 0.98));
    g.add(at(k.cone(0.025, 0.08, BONE, {}, 4), side * 0.6, 0.42, -0.1));
    return at(g, side * 0.18, 0.78, -0.2);
  };
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const armL = group(at(k.box(0.1, 0.22, 0.1, s.main), 0, -0.1, 0));
  const armR = group(at(k.box(0.1, 0.22, 0.1, s.main), 0, -0.1, 0));
  at(armL, -0.3, 0.68, 0.12);
  at(armR, 0.3, 0.68, 0.12);
  const claw = weapon(k, 'artigli', s);
  claw.position.y = -0.1;
  armR.add(claw);
  const claw2 = weapon(k, 'artigli', s);
  claw2.position.y = -0.1;
  armL.add(claw2);
  body.add(armL, armR);
  const head = new THREE.Group();
  at(head, 0, 1.05, 0.06);
  head.add(k.sph(0.27, s.main, {}, 10));
  head.add(at(k.box(0.26, 0.15, 0.26, s.main), 0, -0.06, 0.25));
  head.add(at(k.box(0.22, 0.05, 0.22, s.second), 0, -0.14, 0.26));
  for (const x of [-0.07, 0.07]) head.add(at(k.cone(0.015, 0.05, BONE, {}, 3), x, -0.15, 0.36, Math.PI, 0, 0));
  head.add(at(k.box(0.09, 0.05, 0.02, eye, { emissive: eye, ei: 2.2 }), -0.13, 0.06, 0.24, 0, 0, -0.25), at(k.box(0.09, 0.05, 0.02, eye, { emissive: eye, ei: 2.2 }), 0.13, 0.06, 0.24, 0, 0, 0.25));
  head.add(at(k.box(0.1, 0.03, 0.03, s.trim), -0.13, 0.12, 0.23, 0, 0, -0.35), at(k.box(0.1, 0.03, 0.03, s.trim), 0.13, 0.12, 0.23, 0, 0, 0.35));
  head.add(at(k.cone(0.05, 0.3, BONE, {}, 5), -0.15, 0.27, -0.12, -0.8, 0, 0.25), at(k.cone(0.05, 0.3, BONE, {}, 5), 0.15, 0.27, -0.12, -0.8, 0, -0.25));
  const ht = hat(k, hatKind === 'cresta' ? 'cresta' : hatKind, s, 0.27);
  if (ht) head.add(ht);
  body.add(head);
  return { root, body, legL, legR, armL, armR, head, wings, wag: [tail], mats: k.mats, height: 1.3, hover: 0, kind: 'umano', style: 'artiglio' };
}

// ───────────────────────── mostri ─────────────────────────

/** Modelli dei mostri che stanno in un file loro (Barrù: render/barru.ts): la forma → chi lo costruisce. */
export const ENEMY_BUILDERS: Record<string, (def: EnemyDef) => Rig> = {};

function buildEnemyRaw(def: EnemyDef): Rig {
  if (def.shape === 'granchio') return buildGranchio(def);
  const extra = ENEMY_BUILDERS[def.shape];
  if (extra) return extra(def);
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = def.color;
  const a = def.accent;
  const sway: THREE.Object3D[] = [];
  const wag: THREE.Object3D[] = [];
  const spin: THREE.Object3D[] = [];
  const pulse: THREE.MeshStandardMaterial[] = [];
  /** materiale luminoso che pulsa (occhi, rune, lava) */
  const P = (col: string, ei = 2.2) => {
    const o = { emissive: col, ei };
    pulse.push(k.mat(col, o));
    return o;
  };
  const done = (r: Omit<Rig, 'root' | 'body' | 'mats'>): Rig => ({
    root,
    body,
    mats: k.mats,
    sway,
    wag,
    spin,
    pulse: [...new Set(pulse)],
    ...r,
  });

  /** coda a segmenti che si muove come una frusta */
  const tail = (parent: THREE.Object3D, n: number, len: number, r0: number, col: string, x: number, y: number, z: number, rx: number) => {
    let prev = parent;
    for (let i = 0; i < n; i++) {
      const r1 = r0 * (1 - (i / n) * 0.75);
      const r2 = r0 * (1 - ((i + 1) / n) * 0.75);
      const seg = group(at(k.cyl(r2, r1, len, col, {}, 5), 0, -len / 2, 0));
      if (i === 0) at(seg, x, y, z, rx, 0, 0);
      else at(seg, 0, -len, 0, -0.12, 0, 0);
      prev.add(seg);
      prev = seg;
      wag.push(seg);
    }
  };
  /** strisce di stoffa a brandelli che ondeggiano */
  const rags = (parent: THREE.Object3D, n: number, w: number, len: number, col: string, x: number, y: number, z: number, rx = 0) => {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const l = len * (0.75 + (((i * 53) % 7) / 7) * 0.4);
      const strip = group(at(k.box(w / n + 0.006, l, 0.02, i % 2 ? col : shade(col, 0.82)), 0, -l / 2, 0));
      at(strip, -w / 2 + (i + 0.5) * (w / n), 0, 0, 0.02 * (i % 3), 0, 0);
      sway.push(strip);
      g.add(strip);
    }
    parent.add(at(g, x, y, z, rx, 0, 0));
    return g;
  };
  /** teschio con orbite, denti e mandibola mobile */
  const skull = (r: number, col: string, eyeCol: string) => {
    const g = new THREE.Group();
    const cr = k.sph(r, col, {}, 10);
    cr.scale.set(0.95, 1, 1.08);
    g.add(cr);
    g.add(at(k.box(r * 1.25, r * 0.5, r * 0.95, col), 0, -r * 0.55, r * 0.22));
    for (const x of [-1, 1]) {
      g.add(at(k.box(r * 0.46, r * 0.4, r * 0.2, '#0d0809'), x * r * 0.36, -r * 0.08, r * 0.95));
      g.add(at(k.box(r * 0.2, r * 0.2, r * 0.1, eyeCol, P(eyeCol, 2.8)), x * r * 0.36, -r * 0.08, r * 1.04));
    }
    g.add(at(k.box(r * 0.18, r * 0.22, r * 0.1, '#0d0809'), 0, -r * 0.42, r * 1.0));
    for (let i = 0; i < 5; i++) g.add(at(k.box(r * 0.15, r * 0.16, r * 0.06, shade(col, 1.12)), -r * 0.4 + i * r * 0.2, -r * 0.8, r * 0.86));
    const jaw = group(at(k.box(r * 1.1, r * 0.22, r * 0.85, shade(col, 0.92)), 0, -r * 0.11, r * 0.32));
    for (let i = 0; i < 4; i++) jaw.add(at(k.box(r * 0.14, r * 0.14, r * 0.06, shade(col, 1.12)), -r * 0.3 + i * r * 0.2, r * 0.04, r * 0.74));
    at(jaw, 0, -r * 0.84, 0);
    g.add(jaw);
    return { g, jaw };
  };
  /** cassa toracica: colonna, sterno e quattro paia di costole */
  const ribcage = (w: number, col: string) => {
    const g = new THREE.Group();
    g.add(at(k.box(0.05, 0.4, 0.05, col), 0, 0, -0.07));
    g.add(at(k.box(0.05, 0.24, 0.03, col), 0, 0.05, 0.1));
    for (let i = 0; i < 4; i++) {
      const ww = w - i * 0.035;
      const yy = 0.14 - i * 0.075;
      for (const x of [-1, 1]) {
        g.add(at(k.box(ww * 0.42, 0.03, 0.03, col), x * ww * 0.24, yy, 0.08, 0, x * 0.45, 0));
        g.add(at(k.box(0.03, 0.03, 0.15, col), x * ww * 0.47, yy, 0.0));
        g.add(at(k.box(ww * 0.4, 0.03, 0.03, col), x * ww * 0.26, yy, -0.07, 0, -x * 0.35, 0));
      }
    }
    return g;
  };
  /** arto ossuto: omero, gomito, avambraccio e mano */
  const boneArm = (col: string, len = 0.2) => {
    const g = group(at(k.cyl(0.026, 0.022, len, col, {}, 5), 0, -len / 2, 0), at(k.sph(0.035, col, {}, 6), 0, -len, 0), at(k.cyl(0.022, 0.018, len, col, {}, 5), 0, -len * 1.5, 0.02));
    g.add(at(k.box(0.06, 0.06, 0.04, col), 0, -len * 2 - 0.02, 0.03));
    for (const x of [-0.02, 0, 0.02]) g.add(at(k.box(0.012, 0.05, 0.012, col), x, -len * 2 - 0.07, 0.04));
    return g;
  };
  const boneLeg = (col: string, len = 0.21) =>
    group(
      at(k.cyl(0.032, 0.026, len, col, {}, 5), 0, -len / 2, 0),
      at(k.sph(0.04, col, {}, 6), 0, -len, 0.01),
      at(k.cyl(0.026, 0.02, len, col, {}, 5), 0, -len * 1.5, 0),
      at(k.box(0.07, 0.035, 0.13, col), 0, -len * 2, 0.04),
    );
  const quadLegs = (col: string, paw: string, pts: [number, number][], h: number, w = 0.08) => {
    const legs: THREE.Object3D[] = [];
    for (const [x, z] of pts) {
      const l = group(at(k.box(w, h * 0.6, w * 1.1, col), 0, -h * 0.3, 0), at(k.box(w * 0.8, h * 0.45, w * 0.8, shade(col, 0.8)), 0, -h * 0.75, 0.01), at(k.box(w * 1.1, 0.04, w * 1.4, paw), 0, -h + 0.02, 0.03));
      at(l, x, h, z);
      legs.push(l);
      body.add(l);
    }
    return legs;
  };
  /** testa di ratto: muso, baffi, incisivi, orecchie rosa */
  const ratHead = (fur: string, pink: string, eye: string) => {
    const head = new THREE.Group();
    const cr = k.sph(0.17, fur, {}, 10);
    cr.scale.set(1, 0.9, 1.1);
    head.add(cr);
    const dark = shade(fur, 0.6);
    const light = shade(fur, 1.32);
    // calotta di pelo scuro sul cranio e cresta scura lungo il muso (luce sotto, ombra sopra)
    const cap = k.sph(0.13, dark, {}, 8);
    cap.scale.set(1.05, 0.62, 1.2);
    head.add(at(cap, 0, 0.085, -0.035));
    head.add(at(k.cone(0.115, 0.28, fur, {}, 7), 0, -0.03, 0.22, Math.PI / 2, 0, 0));
    head.add(at(k.box(0.05, 0.026, 0.2, dark), 0, 0.03, 0.19, 0.39, 0, 0));
    head.add(at(k.sph(0.035, pink, {}, 6), 0, -0.02, 0.36));
    for (const x of [-1, 1]) head.add(at(k.box(0.012, 0.012, 0.012, '#1a0c0e'), x * 0.013, -0.03, 0.39));
    for (const x of [-1, 1]) for (const rz of [-0.18, 0.12]) head.add(at(k.box(0.2, 0.008, 0.008, '#d8d0c0'), x * 0.12, -0.04, 0.29, 0, x * 0.35, rz));
    // due incisivi gialli e affilati
    for (const x of [-1, 1]) head.add(at(k.box(0.022, 0.07, 0.018, '#efe2a6'), x * 0.0125, -0.1, 0.28));
    for (const x of [-1, 1]) {
      const ear = group(at(k.cyl(0.085, 0.085, 0.02, fur, {}, 8), 0, 0, 0, Math.PI / 2, 0, 0), at(k.cyl(0.055, 0.055, 0.025, pink, {}, 8), 0, 0, 0.006, Math.PI / 2, 0, 0));
      // un orecchio morsicato: tacca scura sul bordo
      if (x > 0) ear.add(at(k.box(0.035, 0.035, 0.03, dark), 0.06, 0.06, 0, 0, 0, 0.6));
      head.add(at(ear, x * 0.12, 0.14, -0.03, -0.2, x * 0.45, 0));
      // occhio luminoso in un'orbita scura, sopracciglio aggrottato verso il muso
      head.add(at(k.box(0.072, 0.052, 0.02, '#120a0a'), x * 0.085, 0.04, 0.155, 0, 0, x * 0.25));
      head.add(at(k.box(0.05, 0.035, 0.035, eye, P(eye, 2.8)), x * 0.085, 0.04, 0.16, 0, 0, x * 0.25));
      head.add(at(k.box(0.08, 0.026, 0.04, dark), x * 0.085, 0.078, 0.15, 0, 0, x * 0.45));
      // ciuffi di pelo chiaro sulle guance
      head.add(at(k.cone(0.045, 0.11, light, {}, 4), x * 0.15, -0.05, 0.04, 0, 0, x * 1.9));
    }
    const jaw = group(at(k.box(0.1, 0.035, 0.15, shade(fur, 0.7)), 0, 0, 0.08));
    // gola rossa, mento chiaro e incisivi di sotto
    jaw.add(at(k.box(0.08, 0.012, 0.12, '#6a1a22'), 0, 0.021, 0.08), at(k.box(0.085, 0.02, 0.1, light), 0, -0.022, 0.07));
    for (const x of [-1, 1]) jaw.add(at(k.box(0.018, 0.04, 0.014, '#efe2a6'), x * 0.011, 0.03, 0.148));
    at(jaw, 0, -0.1, 0.1);
    head.add(jaw);
    return { head, jaw };
  };
  /** zampa di ragno a tre segmenti */
  const spiderLeg = (side: number, col: string, hair: string, s: number) => {
    const g = new THREE.Group();
    const a1 = group(at(k.cyl(0.03 * s, 0.026 * s, 0.34 * s, col, {}, 5), 0, 0.17 * s, 0));
    at(a1, 0, 0, 0, 0, 0, -side * 1.05);
    const a2 = group(at(k.cyl(0.026 * s, 0.02 * s, 0.36 * s, col, {}, 5), 0, 0.18 * s, 0), at(k.sph(0.034 * s, hair, {}, 5), 0, 0, 0));
    at(a2, 0, 0.34 * s, 0, 0, 0, -side * 1.4);
    const a3 = group(at(k.cone(0.02 * s, 0.26 * s, shade(col, 0.7), {}, 4), 0, 0.13 * s, 0));
    // anello chiaro al ginocchio e uncino scuro in punta
    a3.add(at(k.cyl(0.024 * s, 0.024 * s, 0.03 * s, hair, {}, 5), 0, 0.01 * s, 0), at(k.cone(0.008 * s, 0.05 * s, '#140c10', {}, 3), 0, 0.27 * s, 0));
    at(a3, 0, 0.36 * s, 0, 0, 0, -side * 0.4);
    a2.add(a3);
    // setole irte anche sullo stinco
    for (let i = 0; i < 2; i++) a2.add(at(k.box(0.01 * s, 0.055 * s, 0.01 * s, hair), side * 0.024 * s, 0.1 * s + i * 0.12 * s, 0, 0, 0, side * 0.7));
    a1.add(a2);
    a1.add(at(k.cyl(0.036 * s, 0.034 * s, 0.04 * s, shade(col, 0.6), {}, 5), 0, 0.02 * s, 0));
    for (let i = 0; i < 3; i++) a1.add(at(k.box(0.012 * s, 0.06 * s, 0.012 * s, hair), side * 0.03 * s, 0.08 * s + i * 0.09 * s, 0, 0, 0, side * 0.6));
    g.add(a1);
    return g;
  };

  switch (def.shape) {
    case 'boss-barru':
      throw new Error('Barrù si costruisce in render/barru.ts');
    // ─────────── Lupo grigio: muso lungo, criniera irta, coda folta ───────────
    case 'lupo': {
      // lupo: petto profondo e vita stretta, dorso scuro e ventre chiaro, collare di pelo a punte,
      // sopracciglia aggrottate, zanne e gengive, zampe con artigli, coda a tre segmenti che segue in ritardo
      const dark = shade(c, 0.62);
      const darker = shade(c, 0.45);
      const light = shade(c, 1.28);
      const belly = shade(c, 1.5);
      const chest = k.sph(0.24, c, {}, 9);
      chest.scale.set(0.82, 0.95, 1.05);
      body.add(at(chest, 0, 0.52, 0.18));
      body.add(at(k.box(0.26, 0.22, 0.42, c), 0, 0.52, -0.08));
      const hips = k.sph(0.18, c, {}, 8);
      hips.scale.set(0.95, 0.95, 1.1);
      body.add(at(hips, 0, 0.53, -0.3));
      // sella scura sul dorso e ventre chiaro sotto (due toni: luce e ombra)
      body.add(at(k.box(0.22, 0.05, 0.62, darker), 0, 0.665, -0.04));
      body.add(at(k.box(0.2, 0.06, 0.4, belly), 0, 0.38, 0.02));
      body.add(at(k.box(0.18, 0.22, 0.12, belly), 0, 0.48, 0.38));
      // collare di pelo a strati attorno al collo + cresta sulla schiena
      for (let i = 0; i < 9; i++) {
        const an = (i / 8 - 0.5) * 2.6;
        body.add(at(k.cone(0.055, 0.17, i % 2 ? dark : c, {}, 4), Math.sin(an) * 0.17, 0.6 + Math.cos(an) * 0.08, 0.3, -0.9 + Math.cos(an) * 0.2, 0, -Math.sin(an) * 0.9));
      }
      for (let i = 0; i < 6; i++) body.add(at(k.cone(0.045, 0.15 - i * 0.012, darker, {}, 4), i % 2 ? 0.04 : -0.04, 0.69, 0.2 - i * 0.1, -1.1, 0, i % 2 ? -0.2 : 0.2));
      // cicatrici di vecchie battaglie sul fianco
      for (const z of [0.02, -0.06]) body.add(at(k.box(0.012, 0.012, 0.13, '#c79a8a'), 0.135, 0.57 + z * 0.4, z, 0, 0, 0.5));
      const head = new THREE.Group();
      const skull = k.box(0.25, 0.22, 0.24, c);
      head.add(skull);
      head.add(at(k.box(0.27, 0.06, 0.2, dark), 0, 0.1, -0.02));
      // muso che si stringe verso il naso
      head.add(at(k.box(0.15, 0.1, 0.2, light), 0, -0.035, 0.2));
      head.add(at(k.box(0.11, 0.07, 0.08, light), 0, -0.04, 0.32));
      head.add(at(k.box(0.07, 0.05, 0.05, '#141012'), 0, -0.01, 0.37));
      head.add(at(k.box(0.13, 0.02, 0.18, '#7a2830'), 0, -0.09, 0.22));
      for (const x of [-1, 1]) {
        // orecchie con l'interno rosato
        const ear = group(at(k.cone(0.065, 0.17, dark, {}, 4), 0, 0.08, 0), at(k.cone(0.035, 0.1, '#b0787a', {}, 3), 0, 0.06, 0.02));
        head.add(at(ear, x * 0.085, 0.12, -0.04, -0.25, 0, x * 0.18));
        // occhi luminosi sotto sopracciglia aggrottate (inclinate verso il naso)
        head.add(at(k.box(0.055, 0.035, 0.03, a, P(a, 3)), x * 0.068, 0.035, 0.125));
        head.add(at(k.box(0.085, 0.03, 0.05, darker), x * 0.07, 0.07, 0.125, 0, 0, x * 0.42));
        // zanne di sopra
        head.add(at(k.cone(0.014, 0.06, '#f4ecd6', {}, 3), x * 0.045, -0.115, 0.29, Math.PI, 0, 0));
        // guance di pelo chiaro
        head.add(at(k.cone(0.05, 0.12, light, {}, 4), x * 0.13, -0.05, 0.03, 0, 0, x * 1.9));
      }
      const jaw = group(at(k.box(0.13, 0.045, 0.24, dark), 0, 0, 0.11), at(k.box(0.11, 0.015, 0.2, '#7a2830'), 0, 0.025, 0.11));
      for (const x of [-0.04, 0.04]) jaw.add(at(k.cone(0.012, 0.05, '#f4ecd6', {}, 3), x, 0.045, 0.2));
      at(jaw, 0, -0.12, 0.07);
      head.add(jaw);
      at(head, 0, 0.67, 0.46, 0.08, 0, 0);
      body.add(head);
      // coda folta a tre segmenti: ognuno segue il precedente in ritardo (overlap)
      let prev: THREE.Object3D = body;
      for (let i = 0; i < 3; i++) {
        const r0 = 0.085 - i * 0.018;
        const len = 0.17;
        const seg = group(at(k.cyl(r0 * 0.8, r0, len, i === 2 ? light : c, {}, 6), 0, -len / 2, 0));
        if (i === 2) seg.add(at(k.cone(r0 * 0.8, 0.1, belly, {}, 6), 0, -len - 0.04, 0, Math.PI, 0, 0));
        if (i === 0) at(seg, 0, 0.62, -0.42, 2.1, 0, 0);
        else at(seg, 0, -len, 0, -0.2, 0, 0);
        prev.add(seg);
        prev = seg;
        wag.push(seg);
      }
      const legs = quadLegs(c, dark, [
        [-0.12, 0.26],
        [0.12, 0.26],
        [-0.12, -0.28],
        [0.12, -0.28],
      ], 0.36, 0.09);
      // spalle e cosce muscolose, artigli chiari sulle zampe
      legs.forEach((l, i) => {
        l.add(at(k.sph(0.075, i < 2 ? c : dark, {}, 6), 0, -0.02, 0));
        for (const x of [-0.03, 0, 0.03]) l.add(at(k.cone(0.01, 0.035, '#e8dcc4', {}, 3), x, -0.345, 0.085, Math.PI / 2, 0, 0));
      });
      return done({ head, jaw, extraLegs: legs, height: 0.85, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    // ─────────── Cinghiale zannuto: gobba di setole, zanne ricurve ───────────
    case 'cinghiale': {
      const dark = shade(c, 0.6);
      const bristle = '#2a1e16';
      const torso = k.sph(0.36, c, {}, 9);
      torso.scale.set(0.95, 0.9, 1.35);
      body.add(at(torso, 0, 0.5, -0.02));
      // gobba più scura sulle spalle e ventre chiaro sotto
      const hump = k.sph(0.3, shade(c, 0.74), {}, 8);
      hump.scale.set(0.82, 0.72, 1.05);
      body.add(at(hump, 0, 0.64, 0.12));
      const belly = k.sph(0.26, shade(c, 1.3), {}, 8);
      belly.scale.set(0.9, 0.55, 1.3);
      body.add(at(belly, 0, 0.3, 0.02));
      for (let i = 0; i < 8; i++) body.add(at(k.cone(0.05, 0.2 + (i < 3 ? 0.05 : 0), i % 3 ? bristle : shade(bristle, 1.6), {}, 4), (i % 2 ? 0.05 : -0.05), 0.88 - Math.abs(i - 2) * 0.03, 0.3 - i * 0.09, -0.4, 0, (i % 2 ? -0.2 : 0.2)));
      // cicatrice ricucita sul fianco destro, graffi di artiglio su quello sinistro
      body.add(at(k.box(0.02, 0.018, 0.2, '#c89a84'), 0.336, 0.55, -0.04, 0.45, 0.06, 0));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.024, 0.05, 0.008, '#1a120c'), 0.338, 0.59 - i * 0.04, 0.03 - i * 0.07, 0.45, 0.06, 0));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.018, 0.014, 0.16, '#8a3a2a'), -0.318, 0.6 - i * 0.05, -0.12 + i * 0.02, -0.5, -0.1, 0));
      // freccia spezzata ancora conficcata nella schiena
      body.add(at(k.cyl(0.01, 0.01, 0.24, WOOD, {}, 4), -0.08, 0.86, -0.22, -0.5, 0, 0.35));
      body.add(at(k.box(0.05, 0.06, 0.006, '#d8d0b8'), -0.122, 0.96, -0.28, -0.5, 0, 0.35), at(k.box(0.006, 0.06, 0.05, '#a83a2a'), -0.122, 0.96, -0.28, -0.5, 0, 0.35));
      const head = new THREE.Group();
      head.add(k.box(0.3, 0.28, 0.3, c));
      head.add(at(k.box(0.31, 0.07, 0.24, shade(c, 0.72)), 0, 0.12, -0.03));
      head.add(at(k.box(0.2, 0.18, 0.18, shade(c, 1.15)), 0, -0.05, 0.2));
      // grugno tondo con le narici
      head.add(at(k.cyl(0.085, 0.095, 0.05, '#d89a8a', {}, 7), 0, -0.05, 0.31, Math.PI / 2, 0, 0));
      for (const x of [-1, 1]) head.add(at(k.box(0.03, 0.04, 0.02, '#3a1a16'), x * 0.035, -0.05, 0.338));
      for (let i = 0; i < 3; i++) head.add(at(k.cone(0.03, 0.12, i === 1 ? shade(bristle, 1.6) : bristle, {}, 4), (i - 1) * 0.05, 0.19, -0.02 - i * 0.04, -0.5, 0, (i - 1) * -0.3));
      for (const x of [-1, 1]) {
        // occhietti rossi incassati sotto un sopracciglio di setole aggrottato
        head.add(at(k.box(0.065, 0.055, 0.02, '#140a08'), x * 0.1, 0.06, 0.151));
        head.add(at(k.box(0.04, 0.035, 0.03, '#ff3a2a', P('#ff3a2a', 2.8)), x * 0.1, 0.055, 0.155));
        head.add(at(k.box(0.12, 0.04, 0.06, bristle), x * 0.1, 0.1, 0.15, 0, 0, x * 0.38));
        head.add(at(k.cone(0.05, 0.12, dark, {}, 4), x * 0.1, 0.17, -0.06, -0.4, 0, x * 0.3));
        head.add(at(k.cone(0.028, 0.08, '#b07a6a', {}, 4), x * 0.1, 0.165, -0.035, -0.4, 0, x * 0.3));
      }
      const jaw = group(at(k.box(0.16, 0.05, 0.14, dark), 0, 0, 0.06));
      // zanne ricurve: escono dalla mandibola e piegano all'indietro
      for (const x of [-1, 1]) {
        const t1 = group(at(k.cyl(0.018, 0.032, 0.12, a, {}, 5), 0, 0.06, 0));
        const t2 = group(at(k.cone(0.018, 0.12, shade(a, 1.06), {}, 5), 0, 0.06, 0));
        at(t2, 0, 0.12, 0, -0.85, 0, 0);
        t1.add(t2);
        jaw.add(at(t1, x * 0.11, 0.0, 0.11, 0.55, 0, -x * 0.5));
        jaw.add(at(k.cone(0.01, 0.035, '#e8dcc0', {}, 3), x * 0.035, 0.035, 0.11));
      }
      at(jaw, 0, -0.14, 0.1);
      head.add(jaw);
      at(head, 0, 0.54, 0.48, 0.25, 0, 0);
      body.add(head);
      tail(body, 4, 0.08, 0.02, dark, 0, 0.58, -0.48, 1.9);
      const legs = quadLegs(dark, '#1e1612', [
        [-0.17, 0.26],
        [0.17, 0.26],
        [-0.17, -0.28],
        [0.17, -0.28],
      ], 0.26, 0.1);
      // zoccoli spaccati in due
      for (const l of legs) l.add(at(k.box(0.014, 0.046, 0.05, '#0a0806'), 0, -0.236, 0.11));
      return done({ head, jaw, extraLegs: legs, height: 0.9, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    // ─────────── Annegato: gonfio, verdastro, alghe e catena alla caviglia ───────────
    case 'annegato': {
      const skin = c;
      const rag = '#4a4a3a';
      const legL = group(at(k.box(0.14, 0.26, 0.15, rag), 0, -0.13, 0), at(k.box(0.13, 0.18, 0.14, skin), 0, -0.34, 0), at(k.box(0.15, 0.06, 0.2, shade(skin, 0.7)), 0, -0.44, 0.03));
      const legR = legL.clone(true);
      // catena con una palla di ferro trascinata
      legL.add(at(k.box(0.17, 0.04, 0.17, IRON, METAL), 0, -0.36, 0), at(k.sph(0.09, IRON, METAL, 7), -0.05, -0.4, -0.3));
      for (let i = 0; i < 3; i++) {
        const t0 = i / 3, t1 = (i + 1) / 3;
        const P0 = new THREE.Vector3(-0.05 * t0, -0.36 - 0.06 * t0 - Math.sin(t0 * Math.PI) * 0.03, -0.08 - 0.15 * t0);
        const P1 = new THREE.Vector3(-0.05 * t1, -0.36 - 0.06 * t1 - Math.sin(t1 * Math.PI) * 0.03, -0.08 - 0.15 * t1);
        legL.add(seg(k, P0, P1, 0.025, IRON, METAL));
      }
      at(legL, -0.12, 0.46, 0);
      at(legR, 0.12, 0.46, 0);
      body.add(legL, legR);
      const belly = k.sph(0.3, skin, {}, 9);
      belly.scale.set(1, 1.05, 0.9);
      body.add(at(belly, 0, 0.78, 0.02));
      body.add(at(k.box(0.36, 0.14, 0.26, rag), 0, 0.5, 0.01));
      rags(body, 6, 0.5, 0.36, rag, 0, 0.98, 0.18, -0.08);
      // alghe che pendono
      for (let i = 0; i < 4; i++) body.add(at(k.box(0.03, 0.26, 0.02, a), -0.2 + i * 0.13, 0.9, 0.27 - (i % 2) * 0.05, 0, 0, (i - 1.5) * 0.2));
      // fianchi gonfi in ombra, vene scure e cirripedi incrostati sulla pancia
      for (const x of [-1, 1]) {
        const side = k.sph(0.17, shade(skin, 0.72), {}, 7);
        side.scale.set(0.55, 1.3, 0.95);
        body.add(at(side, x * 0.215, 0.76, -0.02));
      }
      for (const [x, y, z, rz] of [[0.14, 0.7, 0.251, 0.6], [0.2, 0.82, 0.221, -0.3], [-0.16, 0.66, 0.227, -0.5]]) body.add(at(k.box(0.012, 0.11, 0.012, '#3a5a5a'), x, y, z, 0, 0, rz));
      const barnacle = (p: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number, r = 1) => p.add(at(group(at(k.cyl(0.018 * r, 0.03 * r, 0.03 * r, '#cfc8b0', {}, 6), 0, 0, 0), at(k.cyl(0.01 * r, 0.01 * r, 0.032 * r, '#3a3428', {}, 5), 0, 0.002, 0)), x, y, z, rx, 0, rz));
      barnacle(body, -0.12, 0.6, 0.221, 1.2, 0.3);
      barnacle(body, -0.08, 0.56, 0.208, 1.3, 0.2, 0.8);
      barnacle(body, 0.2, 0.95, 0.165, 0.7, -0.8);
      // granchietto aggrappato alla spalla
      const crab = group(at(k.box(0.07, 0.025, 0.055, '#c84a2a'), 0, 0, 0));
      for (const x of [-1, 1]) {
        crab.add(at(k.box(0.025, 0.02, 0.03, '#e05a32'), x * 0.045, 0.005, 0.035, 0, x * 0.4, 0));
        crab.add(at(k.box(0.006, 0.02, 0.006, '#141014'), x * 0.015, 0.02, 0.022));
        for (const z of [-0.012, 0.012]) crab.add(at(k.box(0.03, 0.006, 0.006, '#a83a22'), x * 0.045, -0.008, z, 0, 0, x * 0.5));
      }
      const arm = (side: number) => {
        const g = group(at(k.box(0.12, 0.3, 0.12, skin), 0, -0.15, 0), at(k.box(0.1, 0.26, 0.1, shade(skin, 0.9)), 0, -0.4, 0.03), at(k.box(0.12, 0.08, 0.12, shade(skin, 0.75)), 0, -0.56, 0.05));
        // dita gonfie e palmate con unghie verdastre
        for (const x of [-0.035, 0, 0.035]) g.add(at(k.box(0.03, 0.08, 0.03, shade(skin, 0.82)), x, -0.63, 0.07), at(k.cone(0.01, 0.025, '#4a5a3a', {}, 3), x, -0.68, 0.075, Math.PI, 0, 0));
        // alga avvolta al polso e cirripedi sulla spalla
        g.add(at(k.box(0.125, 0.03, 0.125, a), 0, -0.48, 0.03, 0, 0, side * 0.15));
        barnacle(g, side * 0.06, 0.0, 0.03, 0, -side * 0.9, 0.9);
        g.add(at(k.cone(0.014, 0.05, '#bfe8f0', { opacity: 0.6, emissive: '#6ac8e0', ei: 0.6 }, 4), 0.02, -0.72, 0.07, Math.PI, 0, 0));
        return at(g, side * 0.34, 1.0, 0.04);
      };
      const armL = arm(-1);
      const armR = arm(1);
      armR.add(at(crab, 0.01, 0.016, 0.0, 0, 0.3, 0));
      body.add(armL, armR);
      const head = new THREE.Group();
      const hd = k.sph(0.19, skin, {}, 9);
      hd.scale.set(1.05, 0.95, 1);
      head.add(hd);
      for (const x of [-1, 1]) head.add(at(k.sph(0.05, '#e8f0d8', P('#c8ffe0', 1.6), 6), x * 0.07, 0.02, 0.15));
      // borse livide sotto gli occhi, palpebre gonfie e cadenti
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.08, 0.025, 0.04, shade(skin, 0.6)), x * 0.07, -0.03, 0.17, 0, 0, -x * 0.15));
        head.add(at(k.box(0.09, 0.03, 0.05, shade(skin, 1.12)), x * 0.07, 0.065, 0.158, 0, 0, x * 0.35));
      }
      head.add(at(k.box(0.12, 0.03, 0.03, '#1a1410'), 0, -0.09, 0.17));
      // amo arrugginito piantato nella guancia, con il filo
      head.add(at(group(at(k.box(0.008, 0.04, 0.008, '#8a6a4a', METAL), 0, 0, 0), at(k.box(0.025, 0.008, 0.008, '#8a6a4a', METAL), 0.009, -0.02, 0), at(k.box(0.003, 0.18, 0.003, '#d8d8c8'), 0, 0.11, -0.02, 0.3, 0, 0)), 0.14, -0.06, 0.12, 0, 0, -0.3));
      barnacle(head, -0.1, 0.12, 0.1, 0.6, 0.6, 0.8);
      for (let i = 0; i < 5; i++) head.add(at(k.box(0.025, 0.2, 0.025, '#2e3a2a'), -0.12 + i * 0.06, 0.04, -0.12, 0.3, 0, 0));
      const jaw = group(at(k.box(0.14, 0.05, 0.1, shade(skin, 0.8)), 0, 0, 0.06));
      // denti marci e storti
      for (const [x, h] of [[-0.04, 0.03], [-0.005, 0.02], [0.035, 0.035]]) jaw.add(at(k.box(0.018, h, 0.012, '#b8b08a'), x, 0.025 + h / 2, 0.1, 0, 0, x * 3));
      at(jaw, 0, -0.14, 0.06);
      head.add(jaw);
      at(head, 0, 1.2, 0.06, 0.2, 0, 0.15);
      body.add(head);
      // gocce d'acqua che colano dalle mani e dall'orlo, e bolle che salgono attorno
      for (const [x, y, z] of [[-0.18, 0.56, 0.2], [0.15, 0.58, 0.21]]) body.add(at(k.cone(0.014, 0.05, '#bfe8f0', { opacity: 0.6, emissive: '#6ac8e0', ei: 0.6 }, 4), x, y, z, Math.PI, 0, 0));
      const bubbles = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        bubbles.add(at(k.sph(0.02 + (i % 2) * 0.012, '#d8f4ff', { opacity: 0.45, emissive: '#6ac8e0', ei: 0.8 }, 5), Math.sin(t) * 0.42, 0.8 + (i % 3) * 0.25, Math.cos(t) * 0.38));
      }
      spin.push(bubbles);
      body.add(bubbles);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.4, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Rospo velenoso: largo, bitorzoluto, sacca gonfia ───────────
    case 'rospo': {
      const dark = shade(c, 0.6);
      const belly = '#d8d0a0';
      const torso = k.sph(0.36, c, {}, 10);
      torso.scale.set(1.15, 0.7, 1.0);
      body.add(at(torso, 0, 0.3, 0));
      body.add(at(k.sph(0.26, belly, {}, 8), 0, 0.22, 0.12));
      // striscia chiara lungo la spina e chiazze scure sul dorso
      const stripe = k.sph(0.36, shade(c, 1.35), {}, 10);
      stripe.scale.set(0.14, 0.72, 0.98);
      body.add(at(stripe, 0, 0.3, -0.004));
      for (const [x, z, r] of [[-0.2, -0.08, 0.1], [0.22, -0.02, 0.09], [0.08, -0.22, 0.08]]) {
        const sp = k.sph(r, dark, {}, 7);
        sp.scale.set(1.2, 0.35, 1);
        body.add(at(sp, x, 0.3 + 0.252 * Math.sqrt(Math.max(0, 1 - (x / 0.414) ** 2 - (z / 0.36) ** 2)) - 0.012, z));
      }
      // bitorzoli velenosi luminosi
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4;
        body.add(at(k.sph(0.04 + (i % 4) * 0.008, i % 3 ? shade(c, 0.75) : a, i % 3 ? {} : { emissive: a, ei: 1.2 }, 5), Math.sin(t) * 0.28, 0.44 + (i % 2) * 0.04, Math.cos(t) * 0.2 - 0.04));
      }
      const head = new THREE.Group();
      // muso largo e piatto con le narici
      const snout = k.sph(0.2, c, {}, 9);
      snout.scale.set(1.3, 0.5, 1);
      head.add(at(snout, 0, 0.0, 0.06));
      for (const x of [-1, 1]) head.add(at(k.box(0.025, 0.012, 0.02, '#1a2008'), x * 0.05, 0.085, 0.21));
      head.add(at(k.box(0.38, 0.022, 0.05, shade(c, 0.7)), 0, -0.012, 0.21));
      for (const x of [-1, 1]) {
        // occhi sporgenti: palla gialla luminosa, pupilla orizzontale, palpebra aggrottata
        head.add(at(k.sph(0.09, c, {}, 7), x * 0.15, 0.08, 0));
        head.add(at(k.sph(0.06, '#ffd000', P('#ffd000', 2.4), 7), x * 0.15, 0.09, 0.045));
        head.add(at(k.box(0.06, 0.014, 0.012, '#140a00'), x * 0.15, 0.09, 0.104));
        const lid = k.sph(0.096, dark, {}, 7);
        lid.scale.set(1.05, 0.36, 1.02);
        head.add(at(lid, x * 0.15, 0.148, -0.01, 0.12, 0, x * 0.28));
        // ghiandole del veleno dietro gli occhi
        const gland = k.sph(0.07, a, P(a, 1.3), 6);
        gland.scale.set(0.8, 0.55, 1.4);
        head.add(at(gland, x * 0.22, 0.05, -0.12));
      }
      const jaw = group(at(k.box(0.42, 0.05, 0.22, dark), 0, 0, 0.08));
      // gola gonfia chiara sotto, lingua rosa dentro, gocce di veleno dal labbro
      const throat = k.sph(0.12, shade(belly, 1.04), {}, 7);
      throat.scale.set(1.35, 0.55, 1.05);
      jaw.add(at(throat, 0, -0.05, 0.06));
      const tongue = k.sph(0.07, '#f2a0a0', {}, 6);
      tongue.scale.set(1, 0.4, 1.4);
      jaw.add(at(tongue, 0, 0.02, 0.1));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.014, 0.05, a, P(a, 2.4), 4), x * 0.12, -0.045, 0.17, Math.PI, 0, 0));
      at(jaw, 0, -0.04, 0.06);
      head.add(jaw);
      at(head, 0, 0.42, 0.2);
      body.add(head);
      const legs = quadLegs(dark, c, [
        [-0.26, 0.2],
        [0.26, 0.2],
        [-0.3, -0.18],
        [0.3, -0.18],
      ], 0.16, 0.1);
      // dita palmate sulle zampe davanti
      for (const l of legs.slice(0, 2)) for (let i = 0; i < 3; i++) l.add(at(k.box(0.026, 0.022, 0.08, shade(c, 1.1)), (i - 1) * 0.04, -0.148, 0.13, 0, (i - 1) * 0.4, 0));
      // bolle di veleno che gli girano attorno
      const bubbles = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2;
        bubbles.add(at(k.sph(0.03 + (i % 2) * 0.015, a, P(a, 1.8), 6), Math.sin(t) * 0.52, 0.35 + (i % 2) * 0.16, Math.cos(t) * 0.52));
      }
      spin.push(bubbles);
      body.add(bubbles);
      return done({ head, jaw, extraLegs: legs, height: 0.65, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    // ─────────── Ghoul: magro, gobbo, artigli lunghi ───────────
    case 'ghoul': {
      const skin = c;
      const legL = group(at(k.box(0.09, 0.26, 0.1, skin), 0, -0.13, 0), at(k.box(0.08, 0.2, 0.08, shade(skin, 0.8)), 0, -0.34, -0.03), at(k.box(0.11, 0.04, 0.18, shade(skin, 0.7)), 0, -0.44, 0.04));
      // ginocchio ossuto e unghie nere sulle dita dei piedi
      legL.add(at(k.sph(0.045, shade(skin, 1.1), {}, 6), 0, -0.25, 0.025));
      for (const x of [-0.03, 0, 0.03]) legL.add(at(k.cone(0.01, 0.04, '#1a1410', {}, 3), x, -0.44, 0.14, Math.PI / 2, 0, 0));
      const legR = legL.clone(true);
      at(legL, -0.11, 0.46, 0);
      at(legR, 0.11, 0.46, 0);
      body.add(legL, legR);
      body.add(at(k.box(0.3, 0.12, 0.2, '#3a2e26'), 0, 0.5, 0));
      rags(body, 4, 0.3, 0.2, '#3a2e26', 0, 0.48, 0.1);
      // cintura di corda sfilacciata col nodo
      body.add(at(k.box(0.316, 0.032, 0.216, '#5a4a32'), 0, 0.555, 0), at(k.box(0.04, 0.04, 0.03, '#4a3a26'), 0.08, 0.55, 0.11));
      // busto curvo in avanti, costole in vista
      const chest = group(at(k.box(0.32, 0.36, 0.2, skin), 0, 0.18, 0));
      for (let i = 0; i < 4; i++) chest.add(at(k.box(0.26, 0.02, 0.02, shade(skin, 0.7)), 0, 0.1 + i * 0.06, 0.11));
      // petto in luce sopra le costole, ferita ricucita sulla pancia
      chest.add(at(k.box(0.24, 0.06, 0.03, shade(skin, 1.15)), 0, 0.33, 0.095));
      chest.add(at(k.box(0.16, 0.014, 0.012, '#4a1a1a'), 0.03, 0.05, 0.104, 0, 0, 0.5));
      for (let i = 0; i < 4; i++) chest.add(at(k.box(0.008, 0.04, 0.008, '#d8ccb0'), -0.025 + i * 0.037, 0.022 + i * 0.019, 0.108, 0, 0, 0.5));
      // vertebre sporgenti lungo la gobba e scapole in ombra
      for (let i = 0; i < 4; i++) chest.add(at(k.cone(0.03, 0.07, shade(skin, 0.85), {}, 4), 0, 0.05 + i * 0.09, -0.115, -Math.PI / 2, 0, 0));
      for (const x of [-1, 1]) chest.add(at(k.box(0.1, 0.12, 0.03, shade(skin, 0.72)), x * 0.085, 0.26, -0.105, 0, x * 0.2, 0));
      at(chest, 0, 0.56, 0, 0.45, 0, 0);
      body.add(chest);
      const claws = (g: THREE.Object3D) => {
        for (const x of [-0.03, 0, 0.03]) g.add(at(k.cone(0.014, 0.14, '#1a1410', {}, 3), x, -0.56, 0.06, Math.PI + 0.4, 0, 0));
        // spalla nodosa, gomito appuntito e nocche gonfie
        g.add(at(k.sph(0.05, shade(skin, 0.9), {}, 6), 0, -0.01, 0), at(k.cone(0.025, 0.07, shade(skin, 1.1), {}, 4), 0, -0.28, -0.045, -Math.PI / 2 - 0.3, 0, 0));
        g.add(at(k.box(0.075, 0.03, 0.04, shade(skin, 0.75)), 0, -0.52, 0.05));
        return g;
      };
      const arm = (side: number) => at(claws(group(at(k.box(0.07, 0.3, 0.07, skin), 0, -0.15, 0), at(k.box(0.06, 0.24, 0.06, shade(skin, 0.85)), 0, -0.4, 0.04))), side * 0.19, 0.86, 0.12);
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(k.box(0.2, 0.22, 0.22, skin));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.06, 0.05, 0.02, '#0d0809'), x * 0.05, 0.03, 0.11));
        head.add(at(k.box(0.03, 0.03, 0.02, a, P(a, 3)), x * 0.05, 0.03, 0.12));
        head.add(at(k.cone(0.04, 0.12, skin, {}, 3), x * 0.12, 0.06, -0.02, 0, 0, -x * 1.2));
        // arcata aggrottata, zigomo sporgente, zanna di sopra
        head.add(at(k.box(0.085, 0.03, 0.04, shade(skin, 0.62)), x * 0.05, 0.072, 0.112, 0, 0, x * 0.4));
        head.add(at(k.box(0.05, 0.03, 0.03, shade(skin, 1.18)), x * 0.068, -0.02, 0.106));
        head.add(at(k.cone(0.012, 0.06, '#e8dcc0', {}, 3), x * 0.035, -0.125, 0.157, Math.PI, 0, 0));
        // ciocche di capelli radi e unti che pendono dietro
        head.add(at(k.box(0.016, 0.16, 0.016, '#2a2622'), x * 0.06, -0.03, -0.116, 0.15, 0, x * 0.1));
      }
      head.add(at(k.box(0.12, 0.03, 0.15, '#2a2622'), 0.02, 0.112, -0.03));
      for (const x of [-1, 1]) head.add(at(k.box(0.016, 0.024, 0.01, '#0d0809'), x * 0.014, -0.03, 0.113));
      const jaw = group(at(k.box(0.16, 0.05, 0.14, shade(skin, 0.8)), 0, 0, 0.04));
      for (let i = 0; i < 4; i++) jaw.add(at(k.cone(0.012, 0.05, '#e8dcc0', {}, 3), -0.045 + i * 0.03, 0.04, 0.1));
      // gola rossa e bava che pende
      jaw.add(at(k.box(0.13, 0.012, 0.1, '#5a1a1a'), 0, 0.027, 0.04));
      jaw.add(at(k.cone(0.01, 0.09, '#c8d8b0', { opacity: 0.6 }, 4), 0.05, -0.06, 0.1, Math.PI, 0, 0));
      at(jaw, 0, -0.13, 0.04);
      head.add(jaw);
      at(head, 0, 0.98, 0.28);
      body.add(head);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.15, hover: 0, kind: 'umano', style: 'artiglio' });
    }

    // ─────────── Diavoletto di brace: corna, ali a membrana, coda a punta ───────────
    case 'diavoletto': {
      const horn = '#2a1410';
      /** scioglie un gruppo fermo nel genitore, così i suoi pezzi si fondono con gli altri */
      const flat = (g: THREE.Object3D, parent: THREE.Object3D) => {
        g.updateMatrix();
        for (const ch of [...g.children]) {
          ch.applyMatrix4(g.matrix);
          parent.add(ch);
        }
      };
      const torso = k.sph(0.16, c, {}, 9);
      torso.scale.set(1, 1.2, 0.9);
      body.add(torso);
      // pancia di brace con le crepe incandescenti e il dorso più scuro
      body.add(at(k.sph(0.1, a, P(a, 1.6), 7), 0, -0.02, 0.08));
      const back = k.sph(0.15, shade(c, 0.7), {}, 8);
      back.scale.set(0.95, 1.1, 0.7);
      body.add(at(back, 0, 0.02, -0.05));
      // braccine ossute con gli artigli protese in avanti
      for (const x of [-1, 1]) {
        const arm = group(at(k.cyl(0.03, 0.024, 0.12, c, {}, 5), 0, -0.06, 0), at(k.cyl(0.024, 0.018, 0.1, shade(c, 0.82), {}, 5), 0, -0.16, 0.025, 0.3, 0, 0));
        for (const dx of [-0.012, 0.012]) arm.add(at(k.cone(0.01, 0.05, horn, {}, 3), dx, -0.23, 0.05, Math.PI + 0.5, 0, 0));
        flat(at(arm, x * 0.15, 0.08, 0.02, -0.7, 0, x * 0.35), body);
        // gambette con lo zoccolo
        flat(at(group(at(k.cyl(0.032, 0.022, 0.12, shade(c, 0.85), {}, 5), 0, -0.06, 0), at(k.cyl(0.026, 0.03, 0.04, horn, {}, 5), 0, -0.13, 0.01)), x * 0.07, -0.15, 0.0, 0.25, 0, x * 0.15), body);
      }
      const head = new THREE.Group();
      head.add(k.sph(0.13, c, {}, 9));
      for (const x of [-1, 1]) {
        // corna ricurve a due pezzi
        const h1 = group(at(k.cyl(0.024, 0.042, 0.09, horn, {}, 5), 0, 0.045, 0));
        h1.add(at(k.cone(0.024, 0.11, '#140806', {}, 5), 0, 0.14, -0.02, -0.4, 0, 0));
        flat(at(h1, x * 0.08, 0.09, -0.02, -0.25, 0, -x * 0.45), head);
        // occhi gialli con la pupilla a fessura, sopracciglia aggrottate
        head.add(at(k.box(0.045, 0.035, 0.03, '#fff06a', P('#fff06a', 3)), x * 0.05, 0.02, 0.115));
        head.add(at(k.box(0.008, 0.03, 0.01, '#2a0a00'), x * 0.05, 0.02, 0.134));
        head.add(at(k.box(0.07, 0.022, 0.03, '#4a0e08'), x * 0.05, 0.055, 0.112, 0, 0, x * 0.45));
        head.add(at(k.cone(0.035, 0.1, c, {}, 4), x * 0.13, 0.02, 0, 0, 0, -x * 1.3));
        head.add(at(k.cone(0.01, 0.035, '#fff8ec', {}, 3), x * 0.03, -0.062, 0.122, Math.PI, 0, 0));
      }
      // ciuffo di fiamma tra le corna
      const crest = group(at(k.cone(0.045, 0.14, '#ff6a1a', P('#ff6a1a', 2.2), 5), 0, 0.07, 0), at(k.cone(0.025, 0.09, '#fff2a8', P('#fff2a8', 3), 5), 0, 0.05, 0.012));
      at(crest, 0, 0.11, -0.02, -0.3, 0, 0);
      sway.push(crest);
      head.add(crest);
      const jaw = group(at(k.box(0.1, 0.025, 0.06, '#2a0a06'), 0, 0, 0.04));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.01, 0.035, '#fff8ec', {}, 3), x * 0.03, 0.025, 0.066));
      at(jaw, 0, -0.07, 0.07);
      head.add(jaw);
      at(head, 0, 0.2, 0.04);
      body.add(head);
      const wing = (side: number) => {
        const g = new THREE.Group();
        const pos = [0, 0, 0, side * 0.45, 0.22, -0.06, side * 0.42, -0.1, -0.06, 0, 0, 0, side * 0.42, -0.1, -0.06, side * 0.16, -0.16, -0.03];
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        const mem = k.mat('#5a140c', { emissive: '#ff4a10', ei: 0.25 });
        mem.side = THREE.DoubleSide;
        const m = new THREE.Mesh(geo, mem);
        m.castShadow = true;
        g.add(m);
        // ossa dell'ala lungo i bordi e l'artiglio in cima
        const O = new THREE.Vector3(0, 0, 0);
        g.add(seg(k, O, new THREE.Vector3(side * 0.45, 0.22, -0.06), 0.024, horn));
        g.add(seg(k, O, new THREE.Vector3(side * 0.42, -0.1, -0.06), 0.016, horn));
        g.add(at(k.cone(0.014, 0.07, '#140806', {}, 3), side * 0.47, 0.25, -0.06, 0, 0, -side * 0.5));
        return at(g, side * 0.1, 0.08, -0.06);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      // coda a frusta con la punta a vanga
      let prev: THREE.Object3D = body;
      for (let i = 0; i < 5; i++) {
        const len = 0.08;
        const r1 = 0.025 * (1 - (i / 5) * 0.75);
        const r2 = 0.025 * (1 - ((i + 1) / 5) * 0.75);
        const s = group(at(k.cyl(r2, r1, len, c, {}, 5), 0, -len / 2, 0));
        if (i === 0) at(s, 0, -0.12, -0.1, 2.4, 0, 0);
        else at(s, 0, -len, 0, -0.12, 0, 0);
        prev.add(s);
        prev = s;
        wag.push(s);
      }
      const spade = k.cone(0.045, 0.09, horn, {}, 4);
      spade.scale.z = 0.3;
      prev.add(at(spade, 0, -0.11, 0, Math.PI, 0, 0));
      // braci che girano attorno
      const orbit = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        orbit.add(at(k.mesh(new THREE.OctahedronGeometry(0.025 + (i % 2) * 0.012, 0), a, P(a, 3)), Math.sin(t) * 0.3, (i % 3) * 0.08, Math.cos(t) * 0.3));
      }
      spin.push(orbit);
      body.add(orbit);
      return done({ head, jaw, wings, height: 0.6, hover: 0.9, kind: 'volante', style: 'artiglio' });
    }

    // ─────────── Golem di roccia: massi impilati con crepe di lava ───────────
    case 'golem-roccia': {
      const rock = c;
      const lava = (ei = 2.2) => P(a, ei);
      const moss = '#4e6a34';
      const dode = (r: number, col: string) => k.mesh(new THREE.DodecahedronGeometry(r), col);
      const legL = group(at(k.box(0.24, 0.3, 0.26, shade(rock, 0.85)), 0, -0.15, 0), at(k.box(0.28, 0.12, 0.32, shade(rock, 0.7)), 0, -0.36, 0.03));
      // dita del piede a sassi e una vena di lava sullo stinco
      for (const x of [-0.07, 0.07]) legL.add(at(k.box(0.1, 0.08, 0.08, shade(rock, 0.6)), x, -0.38, 0.2));
      legL.add(at(k.box(0.03, 0.14, 0.02, a, lava(2)), 0.04, -0.14, 0.134, 0, 0, 0.3));
      const legR = legL.clone(true);
      at(legL, -0.2, 0.44, 0);
      at(legR, 0.2, 0.44, 0);
      body.add(legL, legR);
      const torso = dode(0.46, rock);
      torso.scale.set(1.15, 0.95, 0.85);
      body.add(at(torso, 0, 0.92, 0));
      body.add(at(k.box(0.56, 0.16, 0.36, shade(rock, 0.8)), 0, 0.47, 0));
      // lastre di pietra più chiare sul petto, come una corazza
      for (const x of [-1, 1]) {
        const slab = dode(0.15, shade(rock, 1.18));
        slab.scale.set(1.0, 0.75, 0.42);
        body.add(at(slab, x * 0.18, 1.14, 0.31, -0.15, x * 0.3, x * 0.1));
      }
      // crepe di lava sul petto
      for (let i = 0; i < 4; i++) body.add(at(k.box(0.04, 0.22, 0.03, a, lava()), -0.16 + i * 0.11, 0.86 + (i % 2) * 0.06, 0.38, 0, 0, (i - 1.5) * 0.4));
      body.add(at(dode(0.16, shade(rock, 1.15)), -0.3, 1.3, -0.1));
      body.add(at(dode(0.12, shade(rock, 0.9)), 0.28, 1.32, -0.12));
      // muschio sulle spalle e spuntoni di roccia lungo la schiena
      for (const x of [-1, 1]) {
        const m = k.sph(0.11, moss, {}, 6);
        m.scale.set(1.2, 0.45, 1);
        body.add(at(m, x * 0.3, 1.38, -0.02));
      }
      for (let i = 0; i < 3; i++) body.add(at(k.cone(0.07, 0.22, shade(rock, 0.75), {}, 5), (i - 1) * 0.16, 1.12 - Math.abs(i - 1) * 0.08, -0.36, -1.2, 0, (i - 1) * -0.3));
      const arm = (side: number) => {
        const g = group(at(dode(0.17, shade(rock, 0.95)), 0, -0.12, 0), at(k.box(0.2, 0.3, 0.2, rock), 0, -0.38, 0.02), at(dode(0.2, shade(rock, 0.8)), 0, -0.62, 0.04));
        g.add(at(k.box(0.03, 0.18, 0.03, a, lava(2)), side * 0.08, -0.4, 0.1));
        // runa incisa che arde sulla spalla
        g.add(at(k.box(0.025, 0.09, 0.02, a, lava(2.6)), side * 0.04, -0.1, 0.165), at(k.box(0.07, 0.022, 0.02, a, lava(2.6)), side * 0.04, -0.08, 0.166, 0, 0, side * 0.5));
        // dita a sassi sotto il pugno
        for (let i = 0; i < 3; i++) g.add(at(k.box(0.07, 0.1, 0.08, shade(rock, 0.7)), (i - 1) * 0.08, -0.8, 0.1, 0.3, 0, 0));
        return at(g, side * 0.56, 1.14, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(dode(0.17, shade(rock, 1.05)));
      // fronte sporgente sopra gli occhi infossati, bocca a crepa che arde
      head.add(at(k.box(0.27, 0.07, 0.11, shade(rock, 0.72)), 0, 0.07, 0.11, 0.35, 0, 0));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.08, 0.05, 0.02, '#120c0a'), x * 0.06, 0.0, 0.142));
        head.add(at(k.box(0.06, 0.035, 0.03, a, P(a, 3)), x * 0.06, 0.0, 0.15));
      }
      head.add(at(k.box(0.11, 0.022, 0.03, a, lava(2.6)), 0, -0.08, 0.135, 0, 0, 0.12));
      head.add(at(k.box(0.16, 0.07, 0.1, shade(rock, 0.85)), 0, -0.12, 0.08));
      const tuft = k.sph(0.08, moss, {}, 6);
      tuft.scale.set(1.2, 0.5, 1);
      head.add(at(tuft, -0.04, 0.15, -0.03));
      at(head, 0, 1.42, 0.14);
      body.add(head);
      return done({ legL, legR, armL, armR, head, height: 1.7, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Topo di cripta: gobbo, spelacchiato, coda nuda ───────────
    case 'topo': {
      const dark = shade(c, 0.6);
      const torso = k.sph(0.3, c, {}, 10);
      torso.scale.set(0.82, 0.78, 1.3);
      body.add(at(torso, 0, 0.33, -0.03));
      const belly = k.sph(0.2, shade(c, 1.35), {}, 8);
      belly.scale.set(0.9, 0.6, 1.25);
      body.add(at(belly, 0, 0.22, 0.04));
      for (let i = 0; i < 7; i++) body.add(at(k.cone(0.04, 0.15, dark, {}, 4), i % 2 ? 0.05 : -0.05, 0.6 - Math.abs(i - 2) * 0.025, 0.25 - i * 0.09, -0.6, 0, i % 2 ? -0.3 : 0.3));
      // ferita e costole scoperte su un fianco
      body.add(at(k.box(0.02, 0.1, 0.16, '#6a1a1a'), 0.25, 0.34, -0.06));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.025, 0.1, 0.02, '#e8dcc0'), 0.26, 0.34, -0.12 + i * 0.05));
      // dorso di pelo scuro e spelacchiato, collare di pelo irto dietro la testa
      const saddle = k.sph(0.24, shade(c, 0.48), {}, 8);
      saddle.scale.set(0.72, 0.36, 1.22);
      body.add(at(saddle, 0, 0.5, -0.06));
      for (let i = 0; i < 7; i++) {
        const an = (i / 6 - 0.5) * 2.4;
        body.add(at(k.cone(0.04, 0.12, i % 2 ? dark : c, {}, 4), Math.sin(an) * 0.17, 0.42 + Math.cos(an) * 0.1, 0.27, -1.1 + Math.cos(an) * 0.2, 0, -Math.sin(an) * 0.9));
      }
      // vecchie cicatrici sull'altro fianco e pustole di peste che pulsano
      for (const y of [0.36, 0.3]) body.add(at(k.box(0.012, 0.012, 0.12, '#c79a8a'), -0.244, y, -0.02 + (y - 0.33) * 0.8, 0.5, 0, 0));
      for (const [x, y, z] of [[-0.12, 0.55, -0.2], [0.1, 0.48, -0.3], [-0.04, 0.585, 0.05]]) body.add(at(k.sph(0.026, '#c8e04a', P('#a8d02a', 1.3), 5), x, y, z));
      const { head, jaw } = ratHead(c, a, '#ff2a2a');
      at(head, 0, 0.42, 0.37, 0.15, 0, 0);
      body.add(head);
      tail(body, 8, 0.1, 0.035, a, 0, 0.3, -0.38, 1.25);
      const legs = quadLegs(c, a, [
        [-0.16, 0.22],
        [0.16, 0.22],
        [-0.17, -0.22],
        [0.17, -0.22],
      ], 0.2);
      // spalle e cosce in ombra, unghie chiare sulle zampe
      legs.forEach((l, i) => {
        l.add(at(k.sph(0.06, i < 2 ? c : dark, {}, 6), 0, -0.01, 0));
        for (const x of [-0.025, 0, 0.025]) l.add(at(k.cone(0.008, 0.03, '#e8dcc4', {}, 3), x, -0.18, 0.095, Math.PI / 2, 0, 0));
      });
      return done({ head, jaw, extraLegs: legs, height: 0.6, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    // ─────────── Re dei Ratti: ratto gigante in piedi, corona e scettro ───────────
    case 'boss-ratto': {
      const dark = shade(c, 0.6);
      const legL = group(at(k.box(0.16, 0.24, 0.18, c), 0, -0.12, 0), at(k.box(0.12, 0.18, 0.12, dark), 0, -0.32, -0.03), at(k.box(0.15, 0.05, 0.24, a), 0, -0.42, 0.04));
      const legR = legL.clone(true);
      at(legL, -0.14, 0.44, 0);
      at(legR, 0.14, 0.44, 0);
      body.add(legL, legR);
      const torso = k.sph(0.36, c, {}, 11);
      torso.scale.set(1.05, 1.0, 0.9);
      body.add(at(torso, 0, 0.78, 0));
      const belly = k.sph(0.27, shade(c, 1.35), {}, 9);
      belly.scale.set(1, 1, 0.6);
      body.add(at(belly, 0, 0.72, 0.16));
      // mantello regale e collare d'ermellino
      rags(body, 7, 0.7, 0.75, '#5a0f1e', 0, 1.06, -0.24, 0.18);
      for (let i = 0; i < 9; i++) {
        const t = -Math.PI * 0.8 + (i / 8) * Math.PI * 1.6;
        body.add(at(k.sph(0.065, i % 3 ? '#e8e0d0' : '#1a1416', {}, 6), Math.sin(t) * 0.3, 1.06, Math.cos(t) * 0.2 - 0.02));
      }
      // collana di code annodate
      for (let i = 0; i < 5; i++) body.add(at(k.cyl(0.018, 0.01, 0.2, a, {}, 4), -0.16 + i * 0.08, 0.92, 0.26, 0.2, 0, (i - 2) * 0.25));
      // medaglione d'oro con la gemma, cintura di cuoio con la fibbia sotto la pancia
      body.add(at(k.cyl(0.065, 0.065, 0.02, a, METAL, 8), 0, 0.84, 0.33, Math.PI / 2, 0, 0), at(k.box(0.045, 0.045, 0.03, '#ff2a2a', P('#ff2a2a', 2.6)), 0, 0.84, 0.345, 0, 0, Math.PI / 4));
      const belt = k.cyl(0.272, 0.292, 0.08, LEATHER, {}, 9);
      belt.scale.set(1, 1, 0.88);
      body.add(at(belt, 0, 0.52, 0));
      body.add(at(k.box(0.11, 0.09, 0.03, a, METAL), 0, 0.52, 0.283), at(k.box(0.05, 0.04, 0.02, LEATHER), 0, 0.52, 0.296));
      // cresta di aculei scuri lungo la schiena
      for (let i = 0; i < 5; i++) {
        const y = 1.04 - i * 0.12;
        body.add(at(k.cone(0.05, 0.2 - i * 0.02, shade(c, 0.4), {}, 4), i % 2 ? 0.05 : -0.05, y, -0.324 * Math.sqrt(1 - ((y - 0.78) / 0.36) ** 2) - 0.05, -1.1, 0, i % 2 ? -0.25 : 0.25));
      }
      // artigli dei piedi
      for (const l of [legL, legR]) for (const x of [-0.045, 0, 0.045]) l.add(at(k.cone(0.016, 0.07, '#efe2a6', {}, 4), x, -0.43, 0.18, Math.PI / 2, 0, 0));
      const arm = (side: number) => {
        const g = group(at(k.box(0.13, 0.3, 0.13, c), 0, -0.15, 0), at(k.box(0.11, 0.22, 0.11, dark), 0, -0.38, 0.02), at(k.box(0.12, 0.06, 0.12, a), 0, -0.5, 0.03));
        for (const x of [-0.035, 0, 0.035]) g.add(at(k.cone(0.015, 0.08, '#efe2a6', {}, 4), x, -0.56, 0.07, 0.6, 0, 0));
        // spallaccio di ferro bordato d'oro con un aculeo
        g.add(at(k.box(0.22, 0.08, 0.22, '#3a3238', METAL), side * 0.02, 0.03, 0, 0, 0, -side * 0.3));
        g.add(at(k.box(0.235, 0.025, 0.235, a, METAL), side * 0.025, -0.005, 0, 0, 0, -side * 0.3));
        g.add(at(k.cone(0.035, 0.14, '#8a8a92', METAL, 4), side * 0.07, 0.12, 0, 0, 0, -side * 0.4));
        // bracciale d'oro sul polso
        g.add(at(k.box(0.125, 0.04, 0.125, a, METAL), 0, -0.44, 0.02));
        return at(g, side * 0.4, 1.0, 0.02);
      };
      const armL = arm(-1);
      const armR = arm(1);
      // scettro con un teschio di ratto e una gemma
      const sc = group(at(k.cyl(0.025, 0.025, 0.9, '#3a2a1e'), 0, 0, 0), at(k.sph(0.08, BONE, {}, 7), 0, 0.5, 0), at(k.box(0.06, 0.06, 0.06, a, P(a, 2.4)), 0, 0.6, 0));
      for (const x of [-1, 1]) sc.add(at(k.box(0.02, 0.02, 0.02, '#ff2a2a', P('#ff2a2a', 3)), x * 0.03, 0.51, 0.07));
      // anelli d'oro, punte che serrano la gemma e incisivi del teschio
      for (const y of [0.4, 0.15, -0.2]) sc.add(at(k.cyl(0.035, 0.035, 0.03, a, METAL, 6), 0, y, 0));
      for (let i = 0; i < 4; i++) sc.add(at(k.cone(0.015, 0.09, a, METAL, 4), Math.sin(i * 1.57) * 0.05, 0.6, Math.cos(i * 1.57) * 0.05, Math.cos(i * 1.57) * 0.4, 0, -Math.sin(i * 1.57) * 0.4));
      sc.add(at(k.box(0.03, 0.04, 0.015, '#efe2a6'), 0, 0.43, 0.065));
      armR.add(at(sc, 0, -0.5, 0.08, Math.PI / 2.6, 0, 0));
      body.add(armL, armR);
      const { head, jaw } = ratHead(c, '#e8a0a0', '#ff2a2a');
      head.scale.setScalar(1.5);
      head.add(at(hat(k, 'corona', { id: 'x', name: '', rarity: 'comune', main: c, second: c, trim: a, skin: c, glow: a }, 0.17)!, 0, 0.05, -0.02));
      // cicatrice che attraversa l'occhio sinistro
      head.add(at(k.box(0.014, 0.11, 0.014, '#d8a0a0'), -0.088, 0.04, 0.172, 0, 0, 0.35));
      at(head, 0, 1.22, 0.1, 0.1, 0, 0);
      body.add(head);
      tail(body, 9, 0.14, 0.05, '#e8a0a0', 0, 0.5, -0.28, 1.35);
      // nube di miasmi pestilenti che gira attorno al re
      const miasma = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        miasma.add(at(k.sph(0.022 + (i % 3) * 0.008, '#b8ff5a', P('#9aff3a', 2), 5), Math.sin(t) * 0.55, 0.5 + (i % 3) * 0.28, Math.cos(t) * 0.5));
      }
      spin.push(miasma);
      body.add(miasma);
      body.scale.setScalar(1.6);
      return done({ legL, legR, armL, armR, head, jaw, height: 2.3, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Scheletro guerriero: spada arrugginita e scudo spaccato ───────────
    case 'scheletro': {
      const legL = boneLeg(c);
      const legR = boneLeg(c);
      at(legL, -0.09, 0.46, 0);
      at(legR, 0.09, 0.46, 0);
      body.add(legL, legR);
      body.add(at(k.box(0.26, 0.08, 0.13, c), 0, 0.47, 0));
      body.add(at(k.box(0.04, 0.16, 0.04, c), 0, 0.57, -0.06));
      body.add(at(ribcage(0.3, c), 0, 0.75, 0));
      rags(body, 3, 0.24, 0.24, a, 0, 0.47, 0.08, -0.05);
      rags(body, 3, 0.24, 0.2, a, 0, 0.47, -0.08, 0.05);
      body.add(at(k.box(0.3, 0.05, 0.16, LEATHER), 0, 0.5, 0));
      // fibbia di ferro, borsello e bandoliera di traverso sulle costole
      body.add(at(k.box(0.06, 0.05, 0.02, '#8a6a3a', METAL), 0, 0.5, 0.088), at(k.box(0.025, 0.02, 0.015, '#2a1c12'), 0, 0.5, 0.1));
      body.add(at(k.box(0.08, 0.09, 0.05, shade(LEATHER, 1.3)), 0.12, 0.44, 0.07));
      body.add(at(k.box(0.04, 0.5, 0.02, LEATHER), 0, 0.73, 0.128, 0, 0, 0.62));
      // anima azzurra che arde dentro la cassa toracica
      body.add(at(k.sph(0.045, '#bff0ff', P('#7fd8ff', 2.6), 6), 0, 0.77, 0.0));
      // ginocchiere arrugginite
      for (const l of [legL, legR]) l.add(at(k.box(0.075, 0.06, 0.04, '#6a4a32', METAL), 0, -0.21, 0.045), at(k.cone(0.018, 0.05, '#5a3a22', METAL, 4), 0, -0.21, 0.075, Math.PI / 2, 0, 0));
      const armL = at(boneArm(c), -0.2, 0.92, 0);
      const armR = at(boneArm(c), 0.2, 0.92, 0);
      // spallaccio arrugginito a due lame con i ribattini
      armL.add(at(k.box(0.16, 0.06, 0.16, '#6a4a32', METAL), -0.02, 0.03, 0, 0, 0, 0.35));
      armL.add(at(k.box(0.14, 0.04, 0.15, '#7a5a3a', METAL), -0.035, -0.02, 0, 0, 0, 0.5));
      armL.add(at(k.cone(0.03, 0.1, '#6a4a32', METAL, 4), -0.05, 0.09, 0, 0, 0, 0.5));
      for (const z of [-0.05, 0.05]) armL.add(at(k.box(0.018, 0.018, 0.018, '#c0a070', METAL), -0.01, 0.066, z));
      // fasciatura di cuoio sull'avambraccio della spada
      armR.add(at(k.cyl(0.032, 0.032, 0.09, LEATHER, {}, 5), 0, -0.3, 0.02));
      // spada scheggiata
      const sword = group(at(k.box(0.06, 0.48, 0.02, '#8a7a6a', { rough: 0.5, metal: 0.6 }), 0, -0.28, 0), at(k.box(0.03, 0.06, 0.025, '#5a3a22', METAL), 0.02, -0.38, 0), at(k.box(0.18, 0.035, 0.04, '#4a3a2a', METAL), 0, -0.03, 0), at(k.cyl(0.018, 0.018, 0.11, LEATHER, {}, 5), 0, 0.04, 0));
      // tacche sul filo, chiazze di ruggine e pomolo
      for (const y of [-0.16, -0.31, -0.44]) sword.add(at(k.box(0.02, 0.025, 0.026, '#2a2420'), -0.03, y, 0, 0, 0, 0.7));
      sword.add(at(k.box(0.035, 0.07, 0.024, '#6a3a1e'), 0.008, -0.22, 0), at(k.sph(0.025, '#4a3a2a', METAL, 5), 0, 0.11, 0));
      armR.add(at(sword, 0, -0.45, 0.06, Math.PI / 2.3, 0, 0));
      // scudo tondo di legno con un pezzo mancante
      const shield = group(at(k.cyl(0.2, 0.2, 0.035, '#4a3420', {}, 9), 0, 0, 0, Math.PI / 2, 0, 0), at(k.cyl(0.21, 0.21, 0.02, '#3a3a40', METAL, 9), 0, 0, -0.01, Math.PI / 2, 0, 0), at(k.sph(0.05, '#6a6a72', METAL, 6), 0, 0, 0.03));
      shield.add(at(k.box(0.1, 0.12, 0.05, '#0d0809'), 0.14, 0.12, 0.0, 0, 0, 0.6));
      shield.add(at(k.box(0.3, 0.02, 0.04, '#2a1c12'), 0, -0.05, 0.02, 0, 0, 0.2));
      // assi di legno in due toni, ribattini sul bordo e graffi d'artiglio
      shield.add(at(k.box(0.12, 0.34, 0.02, '#5a4028'), -0.07, 0, 0.012));
      for (let i = 0; i < 6; i++) shield.add(at(k.box(0.02, 0.02, 0.02, '#8a8a92', METAL), Math.sin(i * 1.05 + 0.3) * 0.18, Math.cos(i * 1.05 + 0.3) * 0.18, 0.02));
      for (let i = 0; i < 3; i++) shield.add(at(k.box(0.012, 0.13, 0.012, '#1a120c'), -0.05 + i * 0.035, 0.02, 0.024, 0, 0, -0.4));
      armL.add(at(shield, -0.05, -0.36, 0.1));
      body.add(armL, armR);
      const { g: head, jaw } = skull(0.15, c, '#7fd8ff');
      // arcate sopraccigliari aggrottate e una crepa sul cranio
      for (const x of [-1, 1]) head.add(at(k.box(0.075, 0.022, 0.04, shade(c, 0.78)), x * 0.055, 0.03, 0.137, 0, 0, x * 0.42));
      const crack = [new THREE.Vector3(0.03, 0.135, 0.063), new THREE.Vector3(0.06, 0.09, 0.112), new THREE.Vector3(0.045, 0.055, 0.14)];
      for (let i = 0; i < 2; i++) head.add(seg(k, crack[i], crack[i + 1], 0.008, '#3a3228'));
      // fiammella fredda che sfugge dalle orbite
      for (const x of [-1, 1]) head.add(at(k.cone(0.014, 0.06, '#bff0ff', P('#7fd8ff', 2.4), 4), x * 0.06, 0.02, 0.15, -0.5, 0, -x * 0.3));
      body.add(at(k.cyl(0.025, 0.025, 0.1, c, {}, 5), 0, 1.0, -0.02));
      at(head, 0, 1.12, 0, 0.1, 0, 0);
      body.add(head);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.3, hover: 0, kind: 'umano', style: 'fendente' });
    }

    // ─────────── Arciere d'ossa: cappuccio verde muschio, arco ricurvo, faretra ───────────
    case 'arciere': {
      const cloak = a;
      const legL = boneLeg(c);
      const legR = boneLeg(c);
      at(legL, -0.09, 0.46, 0);
      at(legR, 0.09, 0.46, 0);
      body.add(legL, legR);
      body.add(at(k.box(0.26, 0.08, 0.13, c), 0, 0.47, 0));
      body.add(at(k.box(0.05, 0.1, 0.05, c), 0, 0.53, -0.05));
      body.add(at(ribcage(0.28, c), 0, 0.75, 0));
      // mantellina sulle spalle e mantello lungo a brandelli
      body.add(at(k.cyl(0.18, 0.26, 0.2, cloak, {}, 8), 0, 0.92, 0));
      rags(body, 6, 0.46, 0.8, cloak, 0, 0.98, -0.16, 0.15);
      body.add(at(k.box(0.06, 0.06, 0.03, '#9a8a5a', METAL), 0, 0.98, 0.17));
      // faretra con frecce dalla punta verde
      const q = group(at(k.cyl(0.06, 0.055, 0.42, LEATHER, {}, 6), 0, 0, 0));
      for (const [x, z] of [
        [-0.02, 0.01],
        [0.025, -0.01],
        [0, 0.025],
      ])
        q.add(at(k.box(0.012, 0.14, 0.03, '#7dff6a', P('#7dff6a', 1.2)), x, 0.27, z));
      // bocca della faretra rinforzata, fasce di ferro e penne scure sulle frecce
      q.add(at(k.cyl(0.066, 0.066, 0.03, shade(LEATHER, 0.6), {}, 6), 0, 0.2, 0));
      for (const y of [0.05, -0.12]) q.add(at(k.cyl(0.064, 0.064, 0.02, IRON, METAL, 6), 0, y, 0));
      for (const [x, z] of [[-0.02, 0.01], [0.025, -0.01], [0, 0.025]]) q.add(at(k.cone(0.018, 0.05, '#1a2014', {}, 3), x, 0.31, z));
      body.add(at(q, 0.1, 0.82, -0.18, 0, 0, -0.45));
      // cinghia della faretra di traverso sul petto
      body.add(at(k.box(0.04, 0.52, 0.02, LEATHER), 0, 0.74, 0.128, 0, 0, -0.62));
      // cintura con la fibbia e un pugnale d'osso al fianco
      body.add(at(k.box(0.3, 0.05, 0.16, LEATHER), 0, 0.5, 0), at(k.box(0.05, 0.045, 0.02, '#9a8a5a', METAL), 0, 0.5, 0.088));
      const dag = group(at(k.cyl(0.014, 0.014, 0.07, LEATHER, {}, 4), 0, 0.03, 0), at(k.box(0.06, 0.015, 0.02, '#9a8a5a', METAL), 0, -0.01, 0), at(k.cone(0.02, 0.14, BONE, {}, 4), 0, -0.09, 0, Math.PI, 0, 0));
      body.add(at(dag, -0.16, 0.46, 0.06, 0, 0, 0.25));
      // anima verde che arde nelle costole
      body.add(at(k.sph(0.042, '#c8ffb8', P('#7dff6a', 2.4), 6), 0, 0.77, 0.0));
      // fasce di stoffa sugli stinchi
      for (const l of [legL, legR]) for (const y of [-0.27, -0.33]) l.add(at(k.cyl(0.034, 0.032, 0.035, y < -0.3 ? shade(cloak, 0.7) : cloak, {}, 5), 0, y, 0, 0.12, 0, 0));
      const armL = at(boneArm(c), -0.2, 0.92, 0);
      const armR = at(boneArm(c), 0.2, 0.92, 0);
      // parabraccio di cuoio sull'avambraccio dell'arco
      armL.add(at(k.cyl(0.034, 0.03, 0.12, LEATHER, {}, 6), 0, -0.3, 0.02), at(k.box(0.012, 0.11, 0.02, '#9a8a5a', METAL), 0, -0.3, 0.054));
      // arco ricurvo con corda
      const bow = group();
      for (const s of [-1, 1]) {
        bow.add(at(k.box(0.03, 0.3, 0.035, '#3a2416'), 0, s * 0.16, 0.03, s * 0.28, 0, 0));
        bow.add(at(k.box(0.025, 0.1, 0.03, '#3a2416'), 0, s * 0.33, -0.04, -s * 0.5, 0, 0));
        // puntali d'osso e rune verdi incise sui flettenti
        bow.add(at(k.cone(0.018, 0.07, BONE, {}, 4), 0, s * 0.4, -0.075, s > 0 ? -0.5 : Math.PI + 0.5, 0, 0));
        bow.add(at(k.box(0.01, 0.06, 0.012, '#7dff6a', P('#7dff6a', 1.8)), 0, s * 0.17, 0.05, s * 0.28, 0, 0));
      }
      bow.add(at(k.box(0.006, 0.7, 0.006, '#cfc6aa'), 0, 0, -0.08));
      bow.add(at(k.box(0.04, 0.08, 0.045, LEATHER), 0, 0, 0.03));
      armL.add(at(bow, 0, -0.44, 0.06, Math.PI / 2.3, 0, 0));
      body.add(armL, armR);
      const { g: head, jaw } = skull(0.14, c, '#7dff6a');
      for (const x of [-1, 1]) head.add(at(k.box(0.07, 0.02, 0.038, shade(c, 0.75)), x * 0.051, 0.028, 0.128, 0, 0, x * 0.42));
      // cappuccio: guscio aperto davanti
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8, Math.PI * 0.2, Math.PI * 1.6), k.mat(cloak));
      hood.castShadow = true;
      hood.rotation.y = Math.PI;
      hood.scale.set(1, 1.15, 1.1);
      head.add(at(hood, 0, 0.02, -0.01, 0, Math.PI / 2, 0));
      head.add(at(k.cone(0.07, 0.2, cloak, {}, 5), 0, 0.12, -0.15, -1.1, 0, 0));
      body.add(at(k.cyl(0.025, 0.025, 0.1, c, {}, 5), 0, 1.0, -0.02));
      at(head, 0, 1.12, 0);
      body.add(head);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.32, hover: 0, kind: 'umano', style: 'tiro' });
    }

    // ─────────── Melma: ossa che galleggiano dentro, gocce che colano ───────────
    case 'melma': {
      const blob = k.sph(0.46, c, { opacity: 0.62, rough: 0.15, emissive: c, ei: 0.25 }, 14);
      blob.scale.set(1, 0.72, 1);
      body.add(at(blob, 0, 0.32, 0));
      const top = k.sph(0.26, shade(c, 1.2), { opacity: 0.55, rough: 0.1, emissive: c, ei: 0.3 }, 10);
      body.add(at(top, 0.05, 0.55, -0.04));
      // ossa e teschio inghiottiti
      const inner = new THREE.Group();
      const sk = skull(0.11, '#cfc2a2', a);
      inner.add(at(sk.g, 0.06, 0.06, 0.05, 0.4, 0.5, 0.3));
      inner.add(at(k.cyl(0.02, 0.02, 0.32, '#cfc2a2', {}, 5), -0.14, -0.02, -0.06, 0.5, 0, 1.1));
      inner.add(at(k.sph(0.04, '#cfc2a2', {}, 5), -0.27, 0.05, -0.12));
      inner.add(at(k.box(0.1, 0.03, 0.03, '#8a8a90', METAL), 0.15, -0.08, -0.15, 0, 0.6, 0.3));
      // un'elsa spezzata, una moneta d'oro e un paio di costole digerite a metà
      inner.add(at(k.cyl(0.035, 0.035, 0.01, '#e8c04a', METAL, 7), -0.08, -0.1, 0.16, 1.1, 0, 0.4));
      inner.add(at(k.box(0.12, 0.025, 0.03, '#5a4a3a', METAL), 0.2, 0.05, 0.02, 0, 0.3, 1.2), at(k.cyl(0.015, 0.015, 0.08, LEATHER, {}, 4), 0.22, 0.1, 0.02, 0, 0.3, 0.2));
      for (let i = 0; i < 2; i++) inner.add(at(k.box(0.012, 0.012, 0.16, '#cfc2a2'), -0.05 + i * 0.05, 0.08, -0.18, 0, 0.4, 0.5));
      at(inner, 0, 0.3, 0);
      spin.push(inner);
      body.add(inner);
      // gocce e bolle
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        body.add(at(k.cone(0.05, 0.14, c, { opacity: 0.7, emissive: c, ei: 0.3 }, 5), Math.sin(t) * 0.38, 0.08, Math.cos(t) * 0.38, Math.PI, 0, 0));
      }
      const bubbles = new THREE.Group();
      for (let i = 0; i < 5; i++) bubbles.add(at(k.sph(0.03 + (i % 3) * 0.015, shade(c, 1.5), { opacity: 0.8, emissive: c, ei: 0.8 }, 5), Math.sin(i * 2.4) * 0.25, 0.5 + (i % 2) * 0.12, Math.cos(i * 2.4) * 0.25));
      spin.push(bubbles);
      body.add(bubbles);
      // pozza di melma più scura che si allarga sotto, e riflessi chiari in cima
      body.add(at(k.cyl(0.52, 0.56, 0.04, shade(c, 0.55), { opacity: 0.75, rough: 0.1, emissive: c, ei: 0.15 }, 12), 0, 0.02, 0));
      for (let i = 0; i < 5; i++) {
        const t = i * 1.3 + 0.4;
        body.add(at(k.sph(0.05 + (i % 2) * 0.03, shade(c, 1.45), { opacity: 0.6, rough: 0.05, emissive: c, ei: 0.5 }, 6), Math.sin(t) * 0.3, 0.52 + (i % 2) * 0.04, Math.cos(t) * 0.28 - 0.04));
      }
      // bocca spalancata e due occhi giallo veleno
      const head = new THREE.Group();
      head.add(at(k.box(0.22, 0.09, 0.05, shade(c, 0.25)), 0, -0.08, 0.0));
      // labbra di melma scura, zanne sopra e sotto, lingua viola penzolante
      head.add(at(k.box(0.26, 0.025, 0.06, shade(c, 0.5)), 0, -0.025, 0.004), at(k.box(0.24, 0.025, 0.06, shade(c, 0.5)), 0, -0.135, 0.004));
      for (let i = 0; i < 4; i++) head.add(at(k.cone(0.018, 0.05, '#e8e0c0', {}, 3), -0.075 + i * 0.05, -0.05, 0.02, Math.PI, 0, 0));
      for (let i = 0; i < 3; i++) head.add(at(k.cone(0.016, 0.045, '#e8e0c0', {}, 3), -0.05 + i * 0.05, -0.11, 0.022));
      const tongue = k.sph(0.04, '#9a3a6a', {}, 6);
      tongue.scale.set(1, 0.35, 1.5);
      head.add(at(tongue, 0.02, -0.125, 0.05, 0.45, 0, 0));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.06, 0.05, 0.04, '#ffe14d', P('#ffe14d', 2.6)), x * 0.1, 0.06, 0.02, 0, 0, x * 0.3));
        // pupilla a fessura e cresta di melma aggrottata sopra l'occhio
        head.add(at(k.box(0.014, 0.042, 0.01, '#1a1400'), x * 0.1, 0.06, 0.043, 0, 0, x * 0.3));
        head.add(at(k.box(0.09, 0.03, 0.05, shade(c, 0.55)), x * 0.1, 0.11, 0.02, 0, 0, x * 0.5));
      }
      // bava che cola dalla bocca
      for (const x of [-0.08, 0.06]) head.add(at(k.cone(0.012, 0.1, shade(c, 1.3), { opacity: 0.7, emissive: c, ei: 0.4 }, 4), x, -0.19, 0.03, Math.PI, 0, 0));
      at(head, 0, 0.4, 0.42);
      body.add(head);
      return done({ head, height: 0.75, hover: 0, kind: 'melma', style: 'morso' });
    }

    // ─────────── Pipistrello vampiro: ali con le dita, zanne, orecchie enormi ───────────
    case 'pipistrello': {
      const torso = k.sph(0.17, c, {}, 9);
      torso.scale.set(1, 1.15, 0.9);
      body.add(at(torso, 0, 0, 0));
      body.add(at(k.sph(0.12, shade(c, 1.4), {}, 7), 0, -0.02, 0.07));
      const head = new THREE.Group();
      head.add(k.sph(0.13, c, {}, 9));
      for (const x of [-1, 1]) {
        head.add(at(k.cone(0.07, 0.24, c, {}, 4), x * 0.09, 0.17, -0.02, 0, 0, -x * 0.25));
        head.add(at(k.cone(0.04, 0.16, a, {}, 4), x * 0.09, 0.16, 0.01, 0, 0, -x * 0.25));
        head.add(at(k.box(0.045, 0.04, 0.03, a, P(a, 3)), x * 0.055, 0.03, 0.115));
        head.add(at(k.cone(0.014, 0.07, '#f4ecd6', {}, 4), x * 0.03, -0.09, 0.1, Math.PI, 0, 0));
      }
      head.add(at(k.box(0.06, 0.04, 0.05, shade(c, 0.6)), 0, -0.02, 0.13));
      // foglia nasale da vampiro con le narici, sopracciglia aggrottate, ciuffo scuro sulla fronte
      head.add(at(k.cone(0.028, 0.07, shade(c, 0.45), {}, 4), 0, 0.03, 0.15, -0.25, 0, 0));
      for (const x of [-1, 1]) head.add(at(k.box(0.012, 0.012, 0.01, '#140a10'), x * 0.012, -0.02, 0.158));
      for (const x of [-1, 1]) head.add(at(k.box(0.06, 0.02, 0.03, shade(c, 0.45)), x * 0.055, 0.065, 0.11, 0, 0, x * 0.5));
      for (let i = 0; i < 3; i++) head.add(at(k.cone(0.025, 0.08, shade(c, 0.55), {}, 4), (i - 1) * 0.035, 0.12, 0.02, -0.5, 0, (1 - i) * 0.3));
      const jaw = group(at(k.box(0.08, 0.025, 0.06, '#2a0a12'), 0, 0, 0.03));
      // canini di sotto e labbro scuro
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.01, 0.04, '#f4ecd6', {}, 3), x * 0.025, 0.025, 0.05));
      jaw.add(at(k.box(0.085, 0.015, 0.05, shade(c, 0.6)), 0, -0.018, 0.03));
      at(jaw, 0, -0.07, 0.08);
      head.add(jaw);
      at(head, 0, 0.17, 0.06);
      body.add(head);
      // collare di pelo irto attorno al collo e dorso in ombra
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        body.add(at(k.cone(0.04, 0.1, i % 2 ? shade(c, 1.25) : shade(c, 0.8), {}, 4), Math.sin(t) * 0.13, 0.13, Math.cos(t) * 0.11, Math.cos(t) * 0.9 - 0.2, 0, -Math.sin(t) * 0.9));
      }
      const back = k.sph(0.13, shade(c, 0.55), {}, 7);
      back.scale.set(1, 1.1, 0.6);
      body.add(at(back, 0, 0.0, -0.088));
      const wing = (side: number) => {
        const g = new THREE.Group();
        const pts = [
          [0, 0.05],
          [0.6, 0.18],
          [0.72, -0.12],
          [0.48, -0.25],
          [0.24, -0.2],
          [0.05, -0.12],
        ];
        const pos: number[] = [];
        for (let i = 1; i < pts.length - 1; i++) pos.push(0, 0, 0, side * pts[i][0], pts[i][1], -0.04 * i, side * pts[i + 1][0], pts[i + 1][1], -0.04 * (i + 1));
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        const mem = k.mat(shade(c, 0.75));
        mem.side = THREE.DoubleSide;
        const m = new THREE.Mesh(geo, mem);
        m.castShadow = true;
        g.add(m);
        // dita ossute della membrana
        for (let i = 1; i < 4; i++) {
          const [x, y] = pts[i];
          const len = Math.hypot(x, y);
          g.add(at(k.cyl(0.012, 0.008, len, shade(c, 0.5), {}, 4), side * x * 0.5, y * 0.5, -0.04 * i * 0.5, 0, 0, -Math.atan2(side * x, y)));
        }
        g.add(at(k.cone(0.015, 0.06, '#f4ecd6', {}, 4), side * 0.6, 0.22, -0.04));
        // nocche d'osso e uncini alle punte delle dita, braccio muscoloso alla radice
        for (let i = 1; i < 4; i++) g.add(at(k.cone(0.012, 0.05, shade(c, 0.35), {}, 3), side * pts[i][0], pts[i][1], -0.04 * i, 0, 0, -Math.atan2(side * pts[i][0], pts[i][1])));
        g.add(at(k.cyl(0.03, 0.022, 0.2, shade(c, 0.7), {}, 5), side * 0.1, 0.03, -0.01, 0, 0, -side * 1.35));
        return at(g, side * 0.12, 0.06, -0.02);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      for (const x of [-1, 1]) {
        body.add(at(k.cone(0.02, 0.12, shade(c, 0.6), {}, 4), x * 0.06, -0.2, -0.02, Math.PI, 0, 0));
        // zampette con tre artigli ricurvi
        for (const dx of [-0.018, 0, 0.018]) body.add(at(k.cone(0.007, 0.04, '#e8dcc4', {}, 3), x * 0.06 + dx, -0.27, 0.0, Math.PI - 0.5, 0, 0));
      }
      return done({ head, jaw, wings, height: 0.6, hover: 0.95, kind: 'volante', style: 'morso' });
    }

    // ─────────── Orco: zanne, crocchia, spallaccio chiodato, mazza ferrata ───────────
    case 'orco': {
      const skin = c;
      const legL = group(at(k.box(0.2, 0.22, 0.22, '#3a2a20'), 0, -0.11, 0), at(k.box(0.19, 0.16, 0.2, skin), 0, -0.28, 0), at(k.box(0.24, 0.1, 0.3, '#4a3a2e'), 0, -0.38, 0.04));
      legL.add(at(k.box(0.26, 0.06, 0.26, '#6a5a4a'), 0, -0.24, 0));
      const legR = legL.clone(true);
      at(legL, -0.17, 0.42, 0);
      at(legR, 0.17, 0.42, 0);
      body.add(legL, legR);
      // perizoma di cuoio e cintura con teschio
      body.add(at(k.box(0.62, 0.13, 0.44, a), 0, 0.48, 0));
      rags(body, 3, 0.3, 0.24, shade(a, 0.8), 0, 0.44, 0.22);
      body.add(at(k.box(0.12, 0.1, 0.05, BONE), 0, 0.5, 0.23));
      body.add(at(k.box(0.03, 0.03, 0.02, '#0d0809'), -0.03, 0.51, 0.26), at(k.box(0.03, 0.03, 0.02, '#0d0809'), 0.03, 0.51, 0.26));
      const belly = k.sph(0.38, skin, {}, 10);
      belly.scale.set(1.12, 1.0, 0.85);
      body.add(at(belly, 0, 0.8, 0));
      body.add(at(k.box(0.5, 0.26, 0.3, shade(skin, 1.12)), 0, 0.96, 0.08));
      // pettorali in luce, fianchi in ombra, ombelico: il busto ha volume anche da lontano
      for (const x of [-1, 1]) {
        body.add(at(k.box(0.21, 0.13, 0.06, shade(skin, 1.22)), x * 0.12, 1.0, 0.22));
        const side = k.sph(0.2, shade(skin, 0.72), {}, 7);
        side.scale.set(0.5, 1.2, 0.9);
        body.add(at(side, x * 0.34, 0.78, -0.02));
      }
      body.add(at(k.box(0.04, 0.04, 0.02, shade(skin, 0.6)), 0, 0.74, 0.32));
      // fibbia di ferro con i ribattini e una zanna appesa
      body.add(at(k.box(0.15, 0.13, 0.04, IRON, METAL), 0.2, 0.49, 0.22));
      for (const [x, y] of [[-0.05, 0.04], [0.05, 0.04], [-0.05, -0.04], [0.05, -0.04]]) body.add(at(k.box(0.02, 0.02, 0.015, '#c0b090', METAL), 0.2 + x, 0.49 + y, 0.245));
      body.add(at(k.cone(0.025, 0.11, BONE, {}, 4), -0.22, 0.4, 0.23, Math.PI, 0, 0.2));
      // cinghia di traverso e cicatrici
      body.add(at(k.box(0.09, 0.82, 0.04, LEATHER), 0, 0.82, 0.3, 0, 0, 0.75));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.12, 0.018, 0.02, '#8a3a2a'), 0.18, 0.72 + i * 0.05, 0.3, 0, 0, -0.4));
      const arm = (side: number) => {
        const g = group(at(k.box(0.2, 0.28, 0.2, skin), 0, -0.14, 0), at(k.box(0.22, 0.12, 0.22, LEATHER), 0, -0.32, 0), at(k.box(0.17, 0.2, 0.17, skin), 0, -0.44, 0.02), at(k.sph(0.12, shade(skin, 0.9), {}, 7), 0, -0.58, 0.03));
        // bicipite in luce, cuciture sul bracciale, nocche fasciate
        g.add(at(k.box(0.12, 0.14, 0.06, shade(skin, 1.18)), 0, -0.13, 0.09));
        for (let i = 0; i < 3; i++) g.add(at(k.box(0.23, 0.012, 0.012, '#c8b890'), 0, -0.28 - i * 0.035, 0.113));
        g.add(at(k.box(0.2, 0.05, 0.12, '#cdbf9a'), 0, -0.62, 0.07));
        return at(g, side * 0.5, 1.08, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      // spallaccio con chiodi
      armL.add(at(k.box(0.3, 0.1, 0.3, '#4a4d55', METAL), -0.03, 0.06, 0, 0, 0, 0.3));
      for (const z of [-0.08, 0.08]) armL.add(at(k.cone(0.035, 0.16, '#9a9aa0', METAL, 4), -0.08, 0.16, z, 0, 0, 0.3));
      armL.add(at(k.box(0.31, 0.03, 0.31, shade(IRON, 0.7), METAL), -0.03, 0.0, 0, 0, 0, 0.3));
      // dall'altra parte un teschio di bestia come spallaccio, con due corna
      armR.add(at(k.box(0.26, 0.12, 0.26, BONE), 0.03, 0.06, 0, 0, 0, -0.3));
      for (const z of [-0.07, 0.07]) armR.add(at(k.cone(0.03, 0.18, '#e8dcc0', {}, 4), 0.1, 0.17, z, 0, 0, -0.5));
      armR.add(at(k.box(0.05, 0.04, 0.02, '#0d0809'), 0.03, 0.06, 0.135), at(k.box(0.05, 0.04, 0.02, '#0d0809'), 0.1, 0.03, 0.12));
      // mazza ferrata
      const club = group(at(k.cyl(0.045, 0.06, 0.5, '#4a3220'), 0, -0.25, 0), at(k.cyl(0.13, 0.09, 0.38, '#3a2618', {}, 7), 0, -0.6, 0));
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        club.add(at(k.cone(0.03, 0.1, '#8a8a92', METAL, 4), Math.sin(t) * 0.12, -0.55 - (i % 2) * 0.14, Math.cos(t) * 0.12, Math.cos(t) * 1.57, 0, -Math.sin(t) * 1.57));
      }
      club.add(at(k.box(0.27, 0.04, 0.04, '#5a5a60', METAL), 0, -0.45, 0));
      armR.add(at(club, 0, -0.55, 0.1, -Math.PI / 2.4, 0, 0));
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(k.sph(0.22, skin, {}, 10));
      // arcata sopraccigliare pesante, aggrottata verso il naso
      for (const x of [-1, 1]) head.add(at(k.box(0.15, 0.06, 0.1, shade(skin, 0.7)), x * 0.085, 0.085, 0.16, 0.15, 0, x * 0.3));
      // narici
      head.add(at(k.box(0.025, 0.02, 0.02, '#0d0809'), -0.025, -0.06, 0.25), at(k.box(0.025, 0.02, 0.02, '#0d0809'), 0.025, -0.06, 0.25));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.06, 0.04, 0.03, '#ffcc33', P('#ffcc33', 2.4)), x * 0.08, 0.03, 0.2));
        head.add(at(k.cone(0.06, 0.12, skin, {}, 4), x * 0.23, 0.04, -0.02, 0, 0, -x * 1.3));
      }
      head.add(at(k.box(0.09, 0.08, 0.08, shade(skin, 0.85)), 0, -0.04, 0.21));
      const jaw = group(at(k.box(0.3, 0.1, 0.2, shade(skin, 0.95)), 0, -0.04, 0.08));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.04, 0.17, '#f0e6c8', {}, 4), x * 0.1, 0.1, 0.16, -0.12, 0, -x * 0.12));
      for (const x of [-0.035, 0.035]) jaw.add(at(k.box(0.025, 0.03, 0.02, '#e0d4b4'), x, 0.03, 0.18));
      at(jaw, 0, -0.12, 0.03);
      head.add(jaw);
      // crocchia di capelli neri
      head.add(at(k.sph(0.08, '#141014', {}, 6), 0, 0.22, -0.06), at(k.cone(0.05, 0.16, '#141014', {}, 5), 0, 0.32, -0.08));
      head.add(at(k.box(0.06, 0.03, 0.06, '#9a7a3a', METAL), 0, 0.26, -0.07));
      at(head, 0, 1.3, 0.12);
      body.add(head);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.6, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Sciamano goblin: maschera di cranio cornuto, bastone e rune orbitanti ───────────
    case 'sciamano': {
      const skin = c;
      const legL = group(at(k.box(0.08, 0.14, 0.09, skin), 0, -0.07, 0), at(k.box(0.1, 0.1, 0.12, '#3a2a20'), 0, -0.19, 0.02));
      const legR = legL.clone(true);
      at(legL, -0.08, 0.25, 0);
      at(legR, 0.08, 0.25, 0);
      body.add(legL, legR);
      // tunica di pelli e mantello di piume
      body.add(at(k.cyl(0.18, 0.28, 0.44, '#3e2a3a', {}, 8), 0, 0.46, 0));
      rags(body, 7, 0.52, 0.5, '#2a1a28', 0, 0.68, -0.14, 0.12);
      for (let i = 0; i < 8; i++) {
        const t = -Math.PI * 0.85 + (i / 7) * Math.PI * 1.7;
        body.add(at(k.cone(0.04, 0.16, i % 2 ? '#1a1418' : a, i % 2 ? {} : { emissive: a, ei: 0.4 }, 4), Math.sin(t) * 0.2, 0.62, Math.cos(t) * 0.16, Math.PI, 0, Math.sin(t) * 0.4));
      }
      // collana di ossicini
      for (let i = 0; i < 5; i++) body.add(at(k.box(0.025, 0.05, 0.02, BONE), -0.1 + i * 0.05, 0.6 - Math.abs(i - 2) * 0.02, 0.19));
      // cintura di corda con un sacchetto di erbe e una testa rimpicciolita appesa al fianco
      body.add(at(k.cyl(0.216, 0.228, 0.04, '#6a5a3a', {}, 8), 0, 0.55, 0));
      body.add(at(k.box(0.07, 0.08, 0.05, '#5a4630'), 0.17, 0.48, 0.12, 0, -0.5, 0), at(k.box(0.03, 0.02, 0.055, '#c8b070'), 0.17, 0.525, 0.12, 0, -0.5, 0));
      const shrunk = group(at(k.sph(0.045, shade(skin, 0.55), {}, 6), 0, 0, 0), at(k.box(0.04, 0.05, 0.04, '#141014'), 0, 0.035, -0.012));
      for (const x of [-1, 1]) shrunk.add(at(k.box(0.012, 0.006, 0.01, '#141014'), x * 0.016, 0.006, 0.042));
      for (let i = 0; i < 3; i++) shrunk.add(at(k.box(0.004, 0.016, 0.008, '#c8b890'), -0.01 + i * 0.01, -0.018, 0.042));
      shrunk.add(at(k.cyl(0.004, 0.004, 0.08, '#cfc6aa', {}, 3), 0, 0.08, 0));
      body.add(at(shrunk, -0.21, 0.43, 0.08, 0, 0.4, 0));
      // dita adunche sulle mani e unghie sui piedi
      const claws = (g: THREE.Object3D) => {
        for (const x of [-0.02, 0, 0.02]) g.add(at(k.cone(0.008, 0.045, '#1a1410', {}, 3), x, -0.315, 0.04, Math.PI + 0.4, 0, 0));
        g.add(at(k.cyl(0.042, 0.042, 0.03, BONE, {}, 6), 0, -0.22, 0));
        return g;
      };
      for (const l of [legL, legR]) for (const x of [-0.03, 0.03]) l.add(at(k.cone(0.012, 0.04, '#d8ccb0', {}, 3), x, -0.22, 0.085, Math.PI / 2, 0, 0));
      const armL = at(claws(group(at(k.box(0.07, 0.24, 0.07, '#3e2a3a'), 0, -0.12, 0), at(k.box(0.06, 0.06, 0.06, skin), 0, -0.27, 0.02))), -0.2, 0.66, 0);
      const armR = at(claws(group(at(k.box(0.07, 0.24, 0.07, '#3e2a3a'), 0, -0.12, 0), at(k.box(0.06, 0.06, 0.06, skin), 0, -0.27, 0.02))), 0.2, 0.66, 0);
      // bastone nodoso con il globo e i feticci appesi
      const staff = group(at(k.cyl(0.02, 0.028, 0.9, '#3a2618', {}, 5), 0, 0.1, 0), at(k.cone(0.06, 0.12, '#3a2618', {}, 4), 0, 0.58, 0, Math.PI, 0, 0));
      staff.add(at(k.sph(0.08, a, P(a, 2.8), 8), 0, 0.64, 0));
      for (const x of [-1, 1]) {
        staff.add(at(k.cyl(0.004, 0.004, 0.14, '#cfc6aa', {}, 3), x * 0.06, 0.48, 0));
        staff.add(at(k.box(0.035, 0.035, 0.035, BONE), x * 0.06, 0.4, 0));
        // due zanne ricurve che stringono il globo
        staff.add(at(group(at(k.cone(0.022, 0.12, BONE, {}, 4), 0, 0.06, 0), at(k.cone(0.014, 0.08, BONE, {}, 4), -x * 0.02, 0.14, 0, 0, 0, x * 0.7)), x * 0.05, 0.58, 0, 0, 0, -x * 0.25));
      }
      // fasce di cuoio e una piuma appesa
      for (const y of [0.3, -0.1]) staff.add(at(k.cyl(0.027, 0.03, 0.05, LEATHER, {}, 5), 0, y, 0));
      staff.add(at(k.box(0.025, 0.1, 0.008, a), 0.03, 0.22, 0.02, 0, 0, -0.3));
      armR.add(at(staff, 0, -0.28, 0.06, 0.25, 0, 0));
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(k.sph(0.17, skin, {}, 9));
      for (const x of [-1, 1]) {
        head.add(at(k.cone(0.05, 0.3, skin, {}, 4), x * 0.22, 0.02, -0.02, 0, 0, -x * 1.25));
        // orecchio in ombra dietro, due anelli d'oro al lobo
        head.add(at(k.cone(0.03, 0.2, shade(skin, 0.7), {}, 3), x * 0.2, 0.015, -0.035, 0, 0, -x * 1.25));
        head.add(at(k.cyl(0.022, 0.022, 0.01, '#e8c04a', METAL, 6), x * 0.17, -0.02, 0.0, 0, 0, Math.PI / 2));
      }
      // maschera: cranio di bestia con corna ricurve
      const mask = group(at(k.box(0.24, 0.22, 0.1, BONE), 0, 0, 0), at(k.box(0.14, 0.12, 0.12, BONE), 0, -0.12, 0.04));
      for (const x of [-1, 1]) {
        mask.add(at(k.box(0.07, 0.06, 0.02, '#0d0809'), x * 0.06, 0.03, 0.05));
        mask.add(at(k.box(0.03, 0.03, 0.02, a, P(a, 3)), x * 0.06, 0.03, 0.06));
        const horn = group(at(k.cone(0.045, 0.22, '#3a2e26', {}, 5), 0, 0.11, 0), at(k.cone(0.03, 0.18, '#2a201a', {}, 5), 0, 0.26, -0.06, -0.8, 0, 0));
        mask.add(at(horn, x * 0.12, 0.1, -0.02, 0, 0, -x * 0.6));
      }
      mask.add(at(k.box(0.03, 0.1, 0.02, '#a01818'), 0, 0.02, 0.06));
      // zanne del muso, strisce di pittura di guerra sulle guance e una crepa
      for (let i = 0; i < 4; i++) mask.add(at(k.cone(0.012, 0.05, '#efe6cc', {}, 3), -0.045 + i * 0.03, -0.19, 0.08, Math.PI, 0, 0));
      for (const x of [-1, 1]) for (const y of [-0.04, -0.07]) mask.add(at(k.box(0.05, 0.012, 0.012, '#a01818'), x * 0.085, y, 0.052, 0, 0, x * 0.25));
      mask.add(at(k.box(0.008, 0.07, 0.01, '#3a2e26'), -0.09, 0.05, 0.053, 0, 0, 0.5));
      mask.add(at(k.box(0.13, 0.025, 0.11, shade(BONE, 0.7)), 0, 0.085, 0.01));
      head.add(at(mask, 0, 0.02, 0.14));
      at(head, 0, 0.86, 0.04, 0.1, 0, 0);
      body.add(head);
      // rune che girano attorno
      const orbit = new THREE.Group();
      // ogni runa è un glifo a tratti (non un rettangolo), con una scintilla che la segue
      const glyphs: [number, number, number, number][][] = [
        [[0, 0, 0.012, 0.1], [0.02, 0.025, 0.012, 0.05], [0.02, -0.005, 0.012, 0.05]],
        [[-0.018, 0, 0.012, 0.1], [0.018, 0, 0.012, 0.1], [0, 0, 0.05, 0.012]],
        [[0, 0, 0.012, 0.1], [0, 0.02, 0.05, 0.012], [0, -0.025, 0.04, 0.012]],
      ];
      for (let i = 0; i < 3; i++) {
        const t = (i / 3) * Math.PI * 2;
        const rune = new THREE.Group();
        for (const [gx, gy, w, h] of glyphs[i]) rune.add(at(k.box(w, h, 0.012, a, P(a, 2.6)), gx, gy, 0, 0, 0, w < h && gx !== 0 ? 0.35 * Math.sign(gx) : 0));
        orbit.add(at(rune, Math.sin(t) * 0.42, 0.7 + (i % 2) * 0.12, Math.cos(t) * 0.42, 0, t, 0));
        orbit.add(at(k.sph(0.016, '#f0d8ff', P(a, 3), 4), Math.sin(t - 0.35) * 0.42, 0.66 + (i % 2) * 0.12, Math.cos(t - 0.35) * 0.42));
      }
      spin.push(orbit);
      body.add(orbit);
      return done({ legL, legR, armL, armR, head, height: 1.15, hover: 0, kind: 'umano', style: 'incanto' });
    }

    // ─────────── Ragno delle volte / Regina delle Volte ───────────
    case 'ragno':
    case 'boss-ragno': {
      const boss = def.shape === 'boss-ragno';
      const hair = shade(c, 1.6);
      const abd = k.sph(0.32, c, {}, 11);
      abd.scale.set(1, 0.85, 1.25);
      body.add(at(abd, 0, 0.38, -0.32));
      // clessidra rossa e peli
      body.add(at(k.box(0.12, 0.05, 0.08, a, P(a, 1.2)), 0, 0.64, -0.24), at(k.box(0.05, 0.05, 0.12, a, P(a, 1.2)), 0, 0.65, -0.34), at(k.box(0.12, 0.05, 0.08, a, P(a, 1.2)), 0, 0.62, -0.44));
      for (let i = 0; i < 10; i++) {
        const t = (i / 10) * Math.PI * 2;
        body.add(at(k.cone(0.02, 0.09, hair, {}, 3), Math.sin(t) * 0.28, 0.42 + Math.cos(t * 2) * 0.1, -0.32 + Math.cos(t) * 0.36, Math.cos(t) * 0.8, 0, -Math.sin(t) * 0.8));
      }
      body.add(at(k.cone(0.06, 0.12, shade(c, 0.7), {}, 5), 0, 0.3, -0.72, -1.9, 0, 0));
      // chevron chiari dietro la clessidra
      for (let i = 0; i < 3; i++) {
        const z = -0.52 - i * 0.07;
        const y = 0.38 + 0.272 * Math.sqrt(Math.max(0, 1 - ((z + 0.32) / 0.4) ** 2));
        for (const x of [-1, 1]) body.add(at(k.box(0.09 - i * 0.02, 0.02, 0.03, hair), x * 0.04, y - 0.004, z, -0.5 - i * 0.2, x * 0.6, 0));
      }
      const thorax = k.sph(0.2, c, {}, 9);
      thorax.scale.set(1, 0.75, 1.1);
      body.add(at(thorax, 0, 0.34, 0.04));
      // scudo chitinoso più chiaro sul torace con il solco centrale
      const plate = k.sph(0.15, shade(c, 1.35), {}, 8);
      plate.scale.set(1, 0.5, 1.15);
      body.add(at(plate, 0, 0.4, 0.04));
      body.add(at(k.box(0.012, 0.012, 0.2, shade(c, 0.5)), 0, 0.477, 0.04));
      const head = new THREE.Group();
      head.add(k.sph(0.13, c, {}, 8));
      // arcate scure sopra gli occhi grandi
      for (const x of [-1, 1]) head.add(at(k.box(0.06, 0.018, 0.03, shade(c, 0.5)), x * 0.05, 0.085, 0.112, 0, 0, x * 0.4));
      // pedipalpi pelosi ai lati delle zanne
      for (const x of [-1, 1]) head.add(at(group(at(k.cyl(0.018, 0.014, 0.1, c, {}, 4), 0, -0.05, 0), at(k.sph(0.022, hair, {}, 5), 0, -0.1, 0)), x * 0.09, -0.04, 0.09, -0.6, 0, x * 0.3));
      // otto occhi a grappolo
      const eyes: [number, number, number][] = [
        [-0.05, 0.05, 0.055],
        [0.05, 0.05, 0.055],
        [-0.025, 0.09, 0.03],
        [0.025, 0.09, 0.03],
        [-0.09, 0.02, 0.03],
        [0.09, 0.02, 0.03],
        [-0.07, 0.08, 0.025],
        [0.07, 0.08, 0.025],
      ];
      for (const [x, y, r] of eyes) head.add(at(k.box(r, r, 0.03, '#ff2a2a', P('#ff2a2a', 2.8)), x, y, 0.12));
      // cheliceri con le zanne
      const jaw = new THREE.Group();
      for (const x of [-1, 1]) jaw.add(at(group(at(k.box(0.06, 0.1, 0.06, shade(c, 0.8)), 0, -0.05, 0), at(k.cone(0.02, 0.09, '#d8ccb0', {}, 4), 0, -0.13, 0.02, Math.PI - 0.3, 0, 0), at(k.box(0.05, 0.02, 0.05, shade(c, 1.3)), 0, -0.01, 0.012), at(k.sph(0.008, a, P(a, 2.6), 4), 0, -0.18, 0.038)), x * 0.045, 0, 0));
      at(jaw, 0, -0.06, 0.1);
      head.add(jaw);
      at(head, 0, 0.36, 0.26);
      body.add(head);
      const legs: THREE.Object3D[] = [];
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const j = i % 4;
        const leg = spiderLeg(side, c, hair, 1);
        at(leg, side * 0.12, 0.36, 0.16 - j * 0.12, 0, side * (j - 1.4) * 0.38, 0);
        legs.push(leg);
        body.add(leg);
      }
      if (boss) {
        // corona di spine d'osso, sacche di uova che pulsano
        for (let i = 0; i < 7; i++) {
          const t = -Math.PI * 0.7 + (i / 6) * Math.PI * 1.4;
          head.add(at(k.cone(0.025, 0.14 + (i === 3 ? 0.08 : 0), BONE, {}, 4), Math.sin(t) * 0.1, 0.13, Math.cos(t) * 0.06 - 0.02, -0.2, 0, -Math.sin(t) * 0.4));
        }
        for (const [x, z] of [
          [-0.22, -0.5],
          [0.24, -0.42],
          [0.05, -0.62],
        ]) {
          body.add(at(k.sph(0.09, '#e8e0c8', { opacity: 0.85, emissive: a, ei: 0.35 }, 7), x, 0.5, z));
        }
        for (let i = 0; i < 4; i++) body.add(at(k.box(0.02, 0.02, 0.3, a, P(a, 1.8)), -0.15 + i * 0.1, 0.55, -0.3, 0.2, (i - 1.5) * 0.25, 0));
        // aculei d'osso sul dorso dell'addome, gemma sulla corona e zanne più lunghe
        for (let i = 0; i < 4; i++) {
          const z = -0.18 - i * 0.12;
          const y = 0.38 + 0.272 * Math.sqrt(Math.max(0, 1 - ((z + 0.32) / 0.4) ** 2));
          for (const x of [-1, 1]) body.add(at(k.cone(0.03, 0.14 - i * 0.015, BONE, {}, 4), x * 0.13, y - 0.04, z, -0.3, 0, -x * 0.7));
        }
        head.add(at(k.box(0.04, 0.04, 0.03, a, P(a, 3)), 0, 0.2, 0.0, 0, 0, Math.PI / 4));
        for (const x of [-1, 1]) jaw.add(at(k.cone(0.016, 0.07, BONE, {}, 4), x * 0.045, -0.2, 0.05, Math.PI - 0.5, 0, 0));
        // sciame di scintille velenose che gira attorno alla regina
        const motes = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2;
          motes.add(at(k.sph(0.014 + (i % 2) * 0.006, a, P(a, 2.6), 4), Math.sin(t) * 0.48, 0.3 + (i % 3) * 0.12, Math.cos(t) * 0.48 - 0.12));
        }
        spin.push(motes);
        body.add(motes);
        body.scale.setScalar(2.4);
      }
      return done({ head, jaw, extraLegs: legs, height: boss ? 1.6 : 0.6, hover: 0, kind: 'ragno', style: 'morso' });
    }

    // ─────────── Anima errante: veste a brandelli, cappuccio vuoto, catene ───────────
    case 'fantasma': {
      const ghost = { opacity: 0.62, emissive: c, ei: 0.45 };
      body.add(at(k.cyl(0.22, 0.3, 0.5, c, ghost, 9), 0, 0.72, 0));
      // la veste si sfilaccia in strisce che ondeggiano
      const robe = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const t = (i / 9) * Math.PI * 2;
        const l = 0.45 + ((i * 37) % 5) * 0.06;
        const strip = group(at(k.box(0.15, l, 0.03, i % 2 ? c : shade(c, 0.8), ghost), 0, -l / 2, 0));
        at(strip, Math.sin(t) * 0.27, 0.5, Math.cos(t) * 0.27, 0, t, 0);
        sway.push(strip);
        robe.add(strip);
      }
      body.add(robe);
      // coda di nebbia che sfuma sotto la veste
      body.add(at(k.cone(0.2, 0.42, shade(c, 0.85), { opacity: 0.4, emissive: c, ei: 0.5 }, 7), 0, 0.3, 0, Math.PI, 0, 0));
      // cordone annodato in vita e anima luminosa che si vede attraverso la veste
      body.add(at(k.cyl(0.285, 0.29, 0.035, shade(c, 0.55), ghost, 9), 0, 0.62, 0));
      for (const x of [-0.05, 0.04]) body.add(at(k.box(0.025, 0.18, 0.025, shade(c, 0.55), ghost), x, 0.53, 0.3, 0, 0, x * 2));
      body.add(at(k.sph(0.07, '#e8fbff', P('#9fe6ff', 2.4), 6), 0, 0.82, 0));
      // catena di ferro avvolta di traverso sul petto con un lucchetto
      for (let i = 0; i < 7; i++) {
        const u = i / 6 - 0.5;
        const x = u * 0.36, y = 0.8 - u * 0.3, rr = 0.22 + (0.97 - y) * 0.16;
        body.add(at(k.box(0.035, 0.06, 0.02, i % 2 ? '#4a4d55' : '#3a3d45', METAL), x, y, Math.sqrt(rr * rr - x * x) + 0.008, 0, Math.asin(x / rr), 0.7 + (i % 2) * Math.PI / 2));
      }
      body.add(at(k.box(0.07, 0.07, 0.03, '#6a5a3a', METAL), 0.02, 0.74, 0.27), at(k.cyl(0.022, 0.022, 0.014, '#4a4d55', METAL, 6), 0.02, 0.785, 0.266, 0, 0, Math.PI / 2), at(k.box(0.012, 0.022, 0.01, '#141014'), 0.02, 0.735, 0.287));
      const head = new THREE.Group();
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, Math.PI * 0.25, Math.PI * 1.5), k.mat(c, ghost));
      hood.scale.set(1, 1.2, 1.1);
      head.add(at(hood, 0, 0, 0, 0, Math.PI / 2, 0));
      head.add(at(k.sph(0.19, '#05060c', {}, 8), 0, -0.02, 0.02));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.05, 0.035, 0.03, '#d6f4ff', P('#9fe6ff', 3.2)), x * 0.07, 0.0, 0.2, 0, 0, x * 0.2));
        // sopracciglio di luce aggrottato e lacrime di luce che colano
        head.add(at(k.box(0.06, 0.012, 0.02, '#d6f4ff', P('#9fe6ff', 2.6)), x * 0.075, 0.045, 0.195, 0, 0, x * 0.5));
        head.add(at(k.box(0.012, 0.07, 0.012, '#9fe6ff', P('#9fe6ff', 2)), x * 0.08, -0.06, 0.196));
        // brandelli del cappuccio che pendono ai lati del viso
        head.add(at(k.cone(0.04, 0.16, shade(c, 0.85), ghost, 4), x * 0.17, -0.2, 0.1, Math.PI, 0, x * 0.15));
      }
      head.add(at(k.cone(0.09, 0.22, c, ghost, 5), 0, 0.18, -0.14, -1.0, 0, 0));
      const jaw = group(at(k.box(0.08, 0.1, 0.02, '#000000'), 0, 0, 0));
      at(jaw, 0, -0.1, 0.2);
      head.add(jaw);
      at(head, 0, 1.1, 0.02);
      body.add(head);
      const arm = (side: number) => {
        const g = group(at(k.cyl(0.07, 0.11, 0.38, c, ghost, 6), 0, -0.19, 0));
        for (const x of [-0.03, 0, 0.03]) g.add(at(k.box(0.014, 0.13, 0.014, '#e8e6f0'), x, -0.43, 0.03, 0.3, 0, 0));
        // catena spezzata alla manetta
        g.add(at(k.cyl(0.075, 0.075, 0.05, '#3a3d45', METAL, 7), 0, -0.32, 0));
        let prev: THREE.Object3D = g;
        for (let i = 0; i < 4; i++) {
          const link = group(at(k.box(0.035, 0.06, 0.02, '#4a4d55', METAL), 0, -0.03, 0, 0, i % 2 ? Math.PI / 2 : 0, 0));
          at(link, i === 0 ? side * 0.07 : 0, i === 0 ? -0.34 : -0.06, 0);
          prev.add(link);
          prev = link;
          sway.push(link);
        }
        return at(g, side * 0.3, 0.92, 0.04);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      // fuochi fatui intorno
      const orbit = new THREE.Group();
      // fuochi fatui con la scia: una fiammella a goccia che punta verso l'alto
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2;
        const wisp = group(at(k.sph(0.04 - (i % 2) * 0.012, '#d6f4ff', P('#9fe6ff', 3), 5), 0, 0, 0), at(k.cone(0.03 - (i % 2) * 0.008, 0.1, '#9fe6ff', { opacity: 0.55, emissive: '#9fe6ff', ei: 2 }, 5), 0, 0.06, 0));
        orbit.add(at(wisp, Math.sin(t) * 0.5, 0.75 + (i % 3) * 0.22, Math.cos(t) * 0.5));
      }
      spin.push(orbit);
      body.add(orbit);
      return done({ head, jaw, armL, armR, height: 1.3, hover: 0.3, kind: 'fantasma', style: 'artiglio' });
    }

    // ─────────── Cavaliere d'Ossa: elmo cornuto, spadone, mantello rosso ───────────
    case 'boss-cavaliere': {
      // Vigilio, il Re Senza Sepolcro, usa la stessa sagoma: acciaio livido, mantello d'anime e corona rovesciata
      const king = def.id === 'boss-vigilio';
      const steel = king ? '#2a2638' : '#2e2f36';
      const legL = group(at(k.box(0.13, 0.22, 0.14, steel, METAL), 0, -0.11, 0), at(k.box(0.15, 0.08, 0.16, '#6a6a72', METAL), 0, -0.23, 0.02), at(k.box(0.12, 0.18, 0.13, steel, METAL), 0, -0.34, 0), at(k.box(0.14, 0.06, 0.22, steel, METAL), 0, -0.44, 0.04));
      // aculeo sulla ginocchiera, schiniere a lame e scarpa appuntita
      legL.add(at(k.cone(0.03, 0.1, '#8a8a92', METAL, 4), 0, -0.23, 0.13, Math.PI / 2, 0, 0));
      legL.add(at(k.box(0.135, 0.025, 0.145, '#4a4b54', METAL), 0, -0.05, 0), at(k.box(0.125, 0.025, 0.136, '#4a4b54', METAL), 0, -0.3, 0));
      legL.add(at(k.cone(0.04, 0.08, steel, METAL, 4), 0, -0.45, 0.18, Math.PI / 2, Math.PI / 4, 0));
      const legR = legL.clone(true);
      at(legL, -0.11, 0.46, 0);
      at(legR, 0.11, 0.46, 0);
      body.add(legL, legR);
      // tabarda rossa davanti e dietro
      rags(body, 3, 0.3, 0.42, a, 0, 0.62, 0.13);
      rags(body, 3, 0.3, 0.38, a, 0, 0.62, -0.13);
      body.add(at(k.box(0.44, 0.44, 0.26, steel, METAL), 0, 0.8, 0));
      body.add(at(k.box(0.36, 0.26, 0.05, '#3e3f48', METAL), 0, 0.86, 0.14));
      // emblema col teschio
      body.add(at(k.box(0.1, 0.1, 0.03, BONE), 0, 0.88, 0.17), at(k.box(0.025, 0.025, 0.02, a, P(a, 2.4)), -0.025, 0.9, 0.19), at(k.box(0.025, 0.025, 0.02, a, P(a, 2.4)), 0.025, 0.9, 0.19));
      body.add(at(k.box(0.48, 0.07, 0.3, LEATHER), 0, 0.6, 0), at(k.box(0.08, 0.07, 0.04, '#9a7a3a', METAL), 0, 0.6, 0.16));
      body.add(at(k.box(0.38, 0.12, 0.24, '#3e3f48', METAL), 0, 0.51, 0));
      // lama addominale sotto il pettorale, graffi d'artiglio e ribattini sul petto
      body.add(at(k.box(0.4, 0.06, 0.045, '#4a4b54', METAL), 0, 0.69, 0.13));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.11, 0.008, 0.008, '#9a9ea8', METAL), -0.1 + i * 0.025, 0.96 - i * 0.03, 0.168, 0, 0, -0.6));
      for (const x of [-0.15, 0.15]) for (const y of [0.76, 0.96]) body.add(at(k.box(0.018, 0.018, 0.015, '#9a7a3a', METAL), x, y, 0.168));
      // gorgiera alta con una corona di punte dietro la nuca
      body.add(at(k.cyl(0.13, 0.17, 0.08, '#3e3f48', METAL, 7), 0, 1.03, -0.01));
      for (let i = 0; i < 5; i++) {
        const t = (i / 4 - 0.5) * 2.2;
        body.add(at(k.cone(0.032, 0.24 - Math.abs(i - 2) * 0.035, '#8a8a92', METAL, 4), Math.sin(t) * 0.17, 1.07, -Math.cos(t) * 0.14 - 0.04, -0.6 * Math.cos(t), 0, -Math.sin(t) * 0.6));
      }
      // mantello lacero
      rags(body, 7, 0.62, 0.95, king ? '#14202a' : '#3a060c', 0, 1.02, -0.18, 0.12);
      const arm = (side: number) => {
        const g = group(at(k.box(0.12, 0.2, 0.12, steel, METAL), 0, -0.12, 0), at(k.box(0.11, 0.2, 0.11, steel, METAL), 0, -0.32, 0.02), at(k.box(0.13, 0.08, 0.13, '#5a5a62', METAL), 0, -0.45, 0.03));
        g.add(at(k.box(0.26, 0.1, 0.24, '#3e3f48', METAL), side * 0.03, 0.02, 0, 0, 0, -side * 0.35));
        for (const z of [-0.07, 0.07]) g.add(at(k.cone(0.035, 0.18, '#8a8a92', METAL, 4), side * 0.08, 0.13, z, 0, 0, -side * 0.45));
        // seconda lama dello spallaccio, bordo rosso cupo e ribattini
        g.add(at(k.box(0.22, 0.06, 0.21, '#4a4b54', METAL), side * 0.06, -0.06, 0, 0, 0, -side * 0.55));
        g.add(at(k.box(0.27, 0.02, 0.25, a, METAL), side * 0.03, -0.025, 0, 0, 0, -side * 0.35));
        for (const z of [-0.08, 0.08]) g.add(at(k.box(0.02, 0.02, 0.02, '#9a7a3a', METAL), side * 0.0, 0.07, z));
        // gomitiera a punta e dita del guanto ad artiglio
        g.add(at(k.cone(0.025, 0.08, '#8a8a92', METAL, 4), 0, -0.22, -0.07, -Math.PI / 2, 0, 0));
        for (const x of [-0.04, 0, 0.04]) g.add(at(k.cone(0.014, 0.08, '#5a5a62', METAL, 4), x, -0.52, 0.07, Math.PI - 0.3, 0, 0));
        return at(g, side * 0.3, 1.0, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      // spadone con la gemma rossa
      const sword = group(at(k.box(0.09, 1.0, 0.025, '#b8bec8', { rough: 0.3, metal: 0.75 }), 0, -0.55, 0), at(k.box(0.025, 0.85, 0.03, '#5a5e66', METAL), 0, -0.5, 0));
      sword.add(at(k.cone(0.045, 0.12, '#b8bec8', METAL, 4), 0, -1.1, 0, Math.PI, 0, 0));
      sword.add(at(k.box(0.36, 0.05, 0.06, '#2a2a30', METAL), 0, -0.04, 0));
      for (const x of [-1, 1]) sword.add(at(k.cone(0.03, 0.08, '#2a2a30', METAL, 4), x * 0.19, -0.02, 0, 0, 0, -x * 1.2));
      sword.add(at(k.box(0.06, 0.06, 0.07, a, P(a, 3)), 0, -0.04, 0));
      sword.add(at(k.cyl(0.025, 0.025, 0.2, LEATHER, {}, 5), 0, 0.08, 0), at(k.sph(0.04, '#2a2a30', METAL, 6), 0, 0.2, 0));
      // rune incandescenti lungo la scanalatura, su entrambe le facce della lama
      for (const z of [-1, 1]) for (let i = 0; i < 3; i++) sword.add(at(k.box(0.022, 0.07, 0.008, '#ff2244', P('#ff2244', 2.4)), 0, -0.25 - i * 0.22, z * 0.018, 0, 0, i % 2 ? 0.5 : -0.5));
      armR.add(at(sword, 0, -0.46, 0.08, Math.PI / 2.3, 0, 0));
      body.add(armL, armR);
      const { g: head, jaw } = skull(0.14, BONE, '#ff2244');
      // occhi di brace che bruciano nell'apertura dell'elmo, con le fiammelle
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.05, 0.026, 0.02, '#ffd0d8', P('#ff2244', 3)), x * 0.05, -0.01, 0.16, 0, 0, x * 0.3));
        head.add(at(k.cone(0.016, 0.07, '#ff6a7a', P('#ff2244', 2.6), 4), x * 0.06, 0.03, 0.155, -0.4, 0, -x * 0.35));
      }
      // elmo chiuso a T con le corna
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8, Math.PI * 0.3, Math.PI * 1.4), k.mat(steel, METAL));
      helm.castShadow = true;
      head.add(at(helm, 0, 0.02, 0, 0, Math.PI / 2, 0));
      head.add(at(k.box(0.06, 0.24, 0.02, steel, METAL), 0, 0.0, 0.19));
      head.add(at(k.box(0.3, 0.04, 0.2, steel, METAL), 0, 0.12, 0.04));
      for (const x of [-1, 1]) {
        const horn = group(at(k.cone(0.05, 0.22, '#1a1410', {}, 5), 0, 0.1, 0), at(k.cone(0.03, 0.16, BONE, {}, 5), 0, 0.26, 0.04, 0.7, 0, 0));
        head.add(at(horn, x * 0.17, 0.1, -0.02, 0, 0, -x * 0.9));
        // ribattini dorati sulla fascia della fronte
        for (const z of [0.0, 0.1]) head.add(at(k.box(0.02, 0.02, 0.02, '#9a7a3a', METAL), x * 0.13, 0.12, z));
      }
      // cresta d'acciaio sul colmo dell'elmo
      head.add(at(k.box(0.025, 0.08, 0.26, '#4a4b54', METAL), 0, 0.2, -0.04, -0.15, 0, 0));
      body.add(at(k.cyl(0.06, 0.08, 0.08, steel, METAL, 6), 0, 1.05, 0));
      at(head, 0, 1.18, 0.02);
      body.add(head);
      // braci rosse che volteggiano attorno al cavaliere
      const embers = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        embers.add(at(k.cone(0.018, 0.05, '#ff6a3a', P('#ff2244', 2.6), 4), Math.sin(t) * 0.55, 0.45 + (i % 3) * 0.3, Math.cos(t) * 0.5));
      }
      spin.push(embers);
      body.add(embers);
      if (king) {
        // corona rovesciata d'oro vecchio che fluttua sopra l'elmo, con le punte in giù
        const crown = new THREE.Group();
        for (let i = 0; i < 7; i++) {
          const an = (i / 7) * Math.PI * 2;
          crown.add(at(k.cone(0.035, 0.12, '#b8963a', { ...METAL, emissive: '#5a4210', ei: 0.6 }, 4), Math.cos(an) * 0.17, 0, Math.sin(an) * 0.17, Math.PI, 0, 0));
        }
        crown.add(at(k.cyl(0.18, 0.18, 0.04, '#9a7a2a', METAL, 10), 0, 0.06, 0));
        head.add(at(crown, 0, 0.42, 0));
        spin.push(crown);
        // sette anime (le catene spezzate) che gli girano attorno
        const souls = new THREE.Group();
        for (let i = 0; i < 7; i++) {
          const an = (i / 7) * Math.PI * 2;
          souls.add(at(k.sph(0.05, a, P(a, 3), 5), Math.cos(an) * 0.6, 0.7 + Math.sin(i * 1.7) * 0.25, Math.sin(an) * 0.6));
        }
        spin.push(souls);
        body.add(souls);
      }
      body.scale.setScalar(1.75);
      return done({ legL, legR, armL, armR, head, jaw, height: 2.3, hover: 0, kind: 'umano', style: 'fendente' });
    }

    // ─────────── Cuore di Lava: rocce con crepe incandescenti e nucleo fuso ───────────
    // ─────────── Ares, il Gatto di Brace: un gatto rosso tigrato vero (zenzero, strisce morbide,
    // muso crema, occhi nocciola), con fiammelle sulla schiena, sulle orecchie e in punta alla coda ───────────
    case 'boss-ares': {
      const fur = '#d9853b';
      const stripe = '#b0602a';
      const light = '#efbf86';
      const cream = '#f6dcb4';
      const fire = (ei = 2.4) => P(a, ei);
      const ember = (ei = 3) => P('#ff5a14', ei);
      const flame = (h: number, w: number) =>
        group(
          at(k.cone(w, h, '#ff6a1a', fire(2.2), 5), 0, h / 2, 0),
          at(k.cone(w * 0.7, h * 0.75, a, fire(2.8), 5), 0, h * 0.4, 0.01),
          at(k.cone(w * 0.4, h * 0.45, '#fff2a8', P('#fff2a8', 3.2), 5), 0, h * 0.25, 0.02),
        );
      // corpo acquattato da gatto: busto lungo e morbido, petto chiaro, strisce tigrate leggere
      const torso = k.sph(0.4, fur, {}, 12);
      torso.scale.set(0.92, 0.82, 1.4);
      body.add(at(torso, 0, 0.55, -0.06));
      const chest = k.sph(0.27, light, {}, 10);
      chest.scale.set(0.9, 1, 0.8);
      body.add(at(chest, 0, 0.58, 0.34));
      // ciuffi di pelo morbido sul petto, a strati
      for (let i = 0; i < 3; i++) body.add(at(k.cone(0.07 - i * 0.012, 0.16, i % 2 ? cream : light, {}, 5), (i - 1) * 0.09, 0.42 - Math.abs(i - 1) * 0.03, 0.5 - Math.abs(i - 1) * 0.04, Math.PI - 0.5, 0, (i - 1) * 0.3));
      for (let i = 0; i < 6; i++) {
        const z = 0.3 - i * 0.14;
        for (const x of [-1, 1]) {
          if (i % 2) continue;
          // strisce tigrate a punta, che si assottigliano verso la pancia
          const st = k.cone(0.04, 0.24, '#b8642c', {}, 4);
          st.scale.set(0.3, 1, 1);
          body.add(at(st, x * 0.348, 0.64, z - 0.05, 0.35 + Math.PI, 0, -x * 0.3));
        }
        body.add(at(k.box(0.2, 0.02, 0.05, stripe), 0, 0.885 - Math.abs(i - 2.5) * 0.02, z));
      }
      // fiammelle lungo la schiena e sulle spalle, che ondeggiano
      for (let i = 0; i < 5; i++) {
        const f = flame(0.16 + (i % 2) * 0.06, 0.05);
        at(f, (i % 2 ? 0.07 : -0.07), 0.86, 0.2 - i * 0.15, -0.25, 0, (i % 2 ? -0.15 : 0.15));
        sway.push(f);
        body.add(f);
      }
      for (const x of [-1, 1]) {
        const f = flame(0.2, 0.06);
        at(f, x * 0.28, 0.82, 0.26, -0.2, 0, -x * 0.4);
        sway.push(f);
        body.add(f);
      }
      // la testa: tonda e larga, orecchie grandi, la "M" sulla fronte, muso e mento crema
      const head = new THREE.Group();
      const skull = k.sph(0.28, fur, {}, 12);
      skull.scale.set(1.12, 0.96, 1);
      head.add(skull);
      for (const x of [-1, 1]) {
        const cheek = k.sph(0.12, light, {}, 9);
        cheek.scale.set(1.1, 0.8, 0.8);
        head.add(at(cheek, x * 0.15, -0.11, 0.16));
        // orecchie grandi e dritte, interno rosa chiaro con i ciuffetti, fiammella in punta
        head.add(at(k.cone(0.12, 0.28, fur, {}, 4), x * 0.17, 0.28, -0.02, -0.08, Math.PI / 4, x * 0.22));
        head.add(at(k.cone(0.075, 0.18, '#f2c2b0', {}, 4), x * 0.168, 0.26, 0.025, -0.08, Math.PI / 4, x * 0.22));
        head.add(at(k.box(0.012, 0.08, 0.012, '#fff4e0'), x * 0.16, 0.25, 0.05, 0, 0, x * 0.3));
        const tip = flame(0.12, 0.03);
        at(tip, x * 0.22, 0.42, -0.02, 0, 0, x * 0.25);
        sway.push(tip);
        head.add(tip);
        // occhi nocciola-verdi con la pupilla tonda e grande, un riflesso di luce e il contorno scuro
        head.add(at(k.sph(0.068, '#2a1a0e', {}, 8), x * 0.115, 0.03, 0.235));
        head.add(at(k.sph(0.06, '#8f9a58', { emissive: '#6a8a2a', ei: 0.45 }, 8), x * 0.115, 0.03, 0.25));
        head.add(at(k.sph(0.036, '#140a06', {}, 8), x * 0.115, 0.03, 0.29));
        head.add(at(k.sph(0.012, '#ffffff', P('#ffffff', 2), 5), x * 0.115 + 0.02, 0.05, 0.31));
        // palpebra di pelo appena calata: lo sguardo resta tenero ma si fa deciso
        head.add(at(k.box(0.13, 0.032, 0.05, fur), x * 0.115, 0.088, 0.268, 0.35, 0, x * 0.28));
        // baffi sopra gli occhi
        head.add(at(k.box(0.006, 0.12, 0.006, '#fffaf0'), x * 0.15, 0.17, 0.25, -0.4, 0, -x * 0.5));
        // collare di pelo arruffato sulle guance
        for (let j = 0; j < 2; j++) head.add(at(k.cone(0.06, 0.15, j ? light : fur, {}, 4), x * (0.27 + j * 0.01), -0.08 - j * 0.07, 0.04 + j * 0.02, 0, 0, -x * (1.9 + j * 0.3)));
        // punti dei baffi sul muso
        for (const dy of [-0.095, -0.12]) head.add(at(k.box(0.012, 0.012, 0.012, '#9a5a30'), x * 0.06, dy, 0.32));
        // strisce sulle guance
        for (const dy of [0, -0.05]) head.add(at(k.box(0.1, 0.022, 0.02, stripe), x * 0.25, -0.02 + dy, 0.12, 0, x * 0.6, x * 0.2));
        // tanti baffi bianchi lunghi
        for (let j = 0; j < 4; j++) {
          const dy = -0.07 - j * 0.022;
          head.add(at(k.box(0.36, 0.006, 0.006, '#fffaf0'), x * 0.33, dy, 0.24, 0, x * (0.2 + j * 0.06), x * (0.1 - j * 0.08)));
        }
      }
      // la "M" del soriano sulla fronte
      for (const [x, rz] of [[-0.07, 0.35], [-0.025, -0.35], [0.025, 0.35], [0.07, -0.35]] as const) head.add(at(k.box(0.014, 0.075, 0.012, stripe), x, 0.15, 0.262, 0.25, 0, rz));
      head.add(at(k.box(0.018, 0.07, 0.012, stripe), 0, 0.235, 0.225, 0.7, 0, 0));
      const muzzle = k.sph(0.1, cream, {}, 9);
      muzzle.scale.set(1.35, 0.8, 0.9);
      head.add(at(muzzle, 0, -0.11, 0.24));
      // naso rosa a triangolo
      head.add(at(k.cone(0.035, 0.04, '#e89a9a', {}, 3), 0, -0.065, 0.33, Math.PI, 0, 0));
      // la bocca a "w" da gatto sotto il naso
      head.add(at(k.box(0.008, 0.03, 0.008, '#5a2a1a'), 0, -0.098, 0.331));
      for (const x of [-1, 1]) head.add(at(k.box(0.038, 0.008, 0.008, '#5a2a1a'), x * 0.018, -0.115, 0.329, 0, 0, -x * 0.5));
      // la bocca si apre per il ruggito: zanne e la gola che brucia
      const jaw = group(at(k.box(0.13, 0.045, 0.1, cream), 0, 0, 0.05), at(k.box(0.08, 0.02, 0.07, a, ember(3.2)), 0, 0.03, 0.05));
      for (const x of [-0.04, 0.04]) jaw.add(at(k.cone(0.014, 0.062, '#fff8ec', {}, 3), x, 0.05, 0.09));
      at(jaw, 0, -0.18, 0.2);
      head.add(jaw);
      at(head, 0, 0.98, 0.48, 0.1, 0, 0);
      body.add(head);
      // la coda tigrata, ad arco, con la punta che arde
      let prev: THREE.Object3D = body;
      for (let i = 0; i < 6; i++) {
        const len = 0.17;
        const r1 = 0.075 * (1 - i * 0.08);
        const seg = group(at(k.cyl(r1 * 0.9, r1, len, i % 2 ? stripe : fur, {}, 6), 0, len / 2, 0));
        if (i === 0) at(seg, 0, 0.66, -0.6, -0.9, 0, 0);
        else at(seg, 0, len, 0, 0.28, 0, 0);
        prev.add(seg);
        prev = seg;
        wag.push(seg);
      }
      const torch = flame(0.36, 0.1);
      at(torch, 0, 0.15, 0);
      sway.push(torch);
      prev.add(torch);
      // zampe con i cuscinetti chiari e gli artigli che brillano di brace
      const legs = quadLegs(fur, light, [
        [-0.2, 0.32],
        [0.2, 0.32],
        [-0.2, -0.34],
        [0.2, -0.34],
      ], 0.42, 0.12);
      for (const l of legs) {
        l.add(at(k.box(0.13, 0.04, 0.05, stripe), 0, -0.16, 0.0));
        for (const x of [-0.035, 0, 0.035]) l.add(at(k.cone(0.01, 0.05, '#fff2c8', P('#ffb347', 2.2), 3), x, -0.4, 0.1, Math.PI / 2, 0, 0));
      }
      // braci e scintille che gli girano attorno
      const embers = new THREE.Group();
      for (let i = 0; i < 7; i++) {
        const t = (i / 7) * Math.PI * 2;
        const e = k.mesh(new THREE.OctahedronGeometry(0.03 + (i % 3) * 0.01, 0), i % 2 ? '#ffb347' : '#ff6a1a', ember(3));
        embers.add(at(e, Math.sin(t) * 0.8, 0.4 + (i % 4) * 0.22, Math.cos(t) * 0.8));
      }
      spin.push(embers);
      body.add(embers);
      body.scale.setScalar(2.1);
      return done({ head, jaw, extraLegs: legs, height: 2.6, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    case 'boss-golem': {
      const lava = (ei = 2) => P(a, ei);
      const rock = (r: number, col = c) => k.mesh(new THREE.DodecahedronGeometry(r), col);
      const legL = group(at(rock(0.18), 0, -0.12, 0), at(rock(0.16, shade(c, 0.8)), 0, -0.32, 0.02), at(k.box(0.3, 0.1, 0.34, shade(c, 0.7)), 0, -0.42, 0.04));
      legL.add(at(k.box(0.04, 0.2, 0.04, a, lava()), 0, -0.2, 0.15));
      // dita del piede che colano lava
      for (const x of [-0.08, 0.08]) legL.add(at(k.box(0.07, 0.06, 0.06, a, lava()), x, -0.44, 0.22));
      const legR = legL.clone(true);
      at(legL, -0.22, 0.46, 0);
      at(legR, 0.22, 0.46, 0);
      body.add(legL, legR);
      const torso = rock(0.5);
      torso.scale.set(1.1, 1, 0.85);
      body.add(at(torso, 0, 0.95, 0));
      // nucleo fuso nel petto e crepe
      body.add(at(k.sph(0.17, '#ffd28a', lava(3.2), 8), 0, 1.0, 0.33));
      body.add(at(k.box(0.3, 0.34, 0.06, '#1a0d08'), 0, 1.0, 0.3));
      for (const [x, y, rz, l] of [
        [-0.2, 0.8, 0.5, 0.34],
        [0.24, 0.78, -0.6, 0.3],
        [0.18, 1.2, 0.3, 0.26],
        [-0.22, 1.16, -0.4, 0.3],
        [0, 0.66, 0, 0.2],
      ])
        body.add(at(k.box(0.045, l, 0.05, a, lava(2.2)), x, y, 0.36, 0, 0, rz));
      // costole di ossidiana che artigliano il nucleo
      for (const side of [-1, 1]) for (const y of [0.9, 1.1]) body.add(at(k.cone(0.045, 0.22, '#140c10', { rough: 0.2, metal: 0.3 }, 4), side * 0.18, y, 0.42, 0, -side * 0.35, side * (Math.PI / 2 + (y > 1 ? 0.25 : -0.25))));
      // crepe di lava anche sulla schiena
      for (const [x, y, rz] of [[-0.18, 0.86, 0.5], [0.2, 0.92, -0.4], [0.02, 0.72, 0.1]]) body.add(at(k.box(0.045, 0.28, 0.05, a, lava(2.2)), x, y, -0.36, 0, 0, rz));
      // spuntoni di ossidiana lungo la schiena
      for (let i = 0; i < 3; i++) body.add(at(k.cone(0.08, 0.36 - Math.abs(i - 1) * 0.08, '#140c10', { rough: 0.2, metal: 0.3 }, 4), (i - 1) * 0.2, 1.2 - Math.abs(i - 1) * 0.1, -0.36, -1.1, 0, (i - 1) * -0.35));
      // massi sulle spalle e punte di ossidiana
      for (const side of [-1, 1]) {
        body.add(at(rock(0.22, shade(c, 0.8)), side * 0.46, 1.32, -0.04));
        for (let i = 0; i < 3; i++) body.add(at(k.cone(0.06, 0.24, '#140c10', { rough: 0.2, metal: 0.3 }, 4), side * (0.38 + i * 0.08), 1.5 + (i === 1 ? 0.06 : 0), -0.1 + i * 0.06, 0, 0, -side * (0.3 + i * 0.2)));
      }
      const arm = (side: number) => {
        const g = group(at(rock(0.17), 0, -0.14, 0), at(rock(0.15, shade(c, 0.85)), 0, -0.38, 0.02), at(rock(0.24), 0, -0.64, 0.04));
        g.add(at(k.box(0.05, 0.3, 0.05, a, lava()), 0, -0.3, 0.14));
        for (let i = 0; i < 3; i++) g.add(at(k.box(0.06, 0.06, 0.06, a, lava(2.6)), -0.08 + i * 0.08, -0.82, 0.12));
        // nocche chiodate di ossidiana
        for (let i = 0; i < 3; i++) g.add(at(k.cone(0.04, 0.16, '#140c10', { rough: 0.2, metal: 0.3 }, 4), -0.09 + i * 0.09, -0.6, 0.27, Math.PI / 2, 0, 0));
        return at(g, side * 0.66, 1.2, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(rock(0.2));
      // fronte di ossidiana aggrottata sopra gli occhi
      head.add(at(k.box(0.3, 0.06, 0.1, '#140c10', { rough: 0.2, metal: 0.3 }), 0, 0.09, 0.15, 0.35, 0, 0));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.07, 0.04, 0.04, '#ffee88', lava(3.4)), x * 0.08, 0.03, 0.18, 0, 0, x * 0.3));
        // corna grandi a due pezzi, piegate in avanti
        const h1 = group(at(k.cyl(0.04, 0.065, 0.2, '#140c10', { rough: 0.2, metal: 0.3 }, 5), 0, 0.1, 0));
        h1.add(at(k.cone(0.04, 0.24, '#2a1a1e', { rough: 0.2, metal: 0.3 }, 5), 0, 0.3, 0.04, 0.5, 0, 0));
        at(h1, x * 0.15, 0.13, -0.02, -0.25, 0, -x * 0.7).updateMatrix();
        for (const ch of [...h1.children]) {
          ch.applyMatrix4(h1.matrix);
          head.add(ch);
        }
        head.add(at(k.cone(0.016, 0.06, '#140c10', { rough: 0.2, metal: 0.3 }, 3), x * 0.05, -0.085, 0.17, Math.PI, 0, 0));
      }
      const jaw = group(at(k.box(0.22, 0.08, 0.14, shade(c, 0.8)), 0, -0.04, 0.06), at(k.box(0.16, 0.03, 0.1, a, lava(2.6)), 0, 0.01, 0.08));
      // zanne di ossidiana e lava che cola dal mento
      for (const x of [-0.07, 0, 0.07]) jaw.add(at(k.cone(0.018, x ? 0.08 : 0.05, '#140c10', { rough: 0.2, metal: 0.3 }, 3), x, 0.03, 0.115));
      for (const x of [-0.05, 0.06]) jaw.add(at(k.cone(0.016, 0.08, '#ffb347', lava(3), 4), x, -0.11, 0.1, Math.PI, 0, 0));
      at(jaw, 0, -0.1, 0.06);
      head.add(jaw);
      at(head, 0, 1.52, 0.12);
      body.add(head);
      // braci che girano
      const embers = new THREE.Group();
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2;
        embers.add(at(k.box(0.05, 0.05, 0.05, '#ffb347', lava(3)), Math.sin(t) * 0.75, 0.6 + i * 0.25, Math.cos(t) * 0.75));
        // massi strappati al suolo che fluttuano nell'aura di calore
        embers.add(at(rock(0.06 + (i % 2) * 0.02, shade(c, 1.2)), Math.sin(t + 0.8) * 0.9, 0.35 + (i % 3) * 0.4, Math.cos(t + 0.8) * 0.9));
      }
      // anello di rune di fuoco attorno alla vita
      const runes = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        runes.add(at(k.box(0.05, 0.1, 0.012, a, lava(2.8)), Math.sin(t) * 0.62, 0, Math.cos(t) * 0.62, 0, t, i % 2 ? 0.5 : 0));
      }
      at(runes, 0, 0.62, 0);
      spin.push(runes);
      body.add(runes);
      spin.push(embers);
      body.add(embers);
      body.scale.setScalar(1.65);
      return done({ legL, legR, armL, armR, head, jaw, height: 2.9, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Goblin minatore: orecchie a punta, elmetto con la candela, piccone ───────────
    // ─────────── Troll delle caverne / Re Troll: gobbo, braccia lunghe, clava, muschio sulla schiena ───────────
    case 'goblin':
    case 'troll':
    case 'boss-troll': {
      const goblin = def.shape === 'goblin';
      const boss = def.shape === 'boss-troll';
      const skin = c;
      const skinD = shade(c, 0.78);
      const cloth = goblin ? '#5a4030' : '#4a3a2a';
      const leg = () =>
        group(
          at(k.box(0.14, 0.22, 0.15, cloth), 0, -0.11, 0),
          at(k.box(0.12, 0.2, 0.13, skinD), 0, -0.3, 0.01),
          at(k.box(0.17, 0.07, 0.24, '#2a1c12'), 0, -0.42, 0.05),
          // ginocchiera di cuoio e fasce attorno alla caviglia
          at(k.box(0.13, 0.08, 0.06, goblin ? '#7a5a38' : '#3a2a1c'), 0, -0.2, 0.08),
          at(k.box(0.136, 0.03, 0.146, shade(cloth, 1.25)), 0, -0.35, 0.01),
        );
      const legL = leg();
      const legR = leg();
      at(legL, -0.14, 0.46, 0);
      at(legR, 0.14, 0.46, 0);
      body.add(legL, legR);
      // busto: gobbo in avanti, pancia, cintura con la fibbia
      const torso = k.sph(0.3, skin, {}, 10);
      torso.scale.set(1.05, 1.05, 0.85);
      body.add(at(torso, 0, 0.82, 0.02));
      body.add(at(k.cyl(0.28, 0.3, 0.12, cloth, {}, 10), 0, 0.6, 0));
      // calzoni: dalla cintura alle cosce (prima tra le gambe e il busto si vedeva il vuoto)
      body.add(at(k.box(0.42, 0.14, 0.24, shade(cloth, 0.9)), 0, 0.5, 0.01));
      body.add(at(k.box(0.09, 0.08, 0.04, '#c9a24a', { metal: 0.6, rough: 0.3 }), 0, 0.6, 0.29));
      body.add(at(k.box(0.05, 0.04, 0.02, '#2a1c12'), 0, 0.6, 0.31));
      // pancia più chiara e una toppa cucita sui calzoni
      const belly = k.sph(0.22, shade(skin, 1.14), {}, 8);
      belly.scale.set(1.05, 0.8, 0.6);
      body.add(at(belly, 0, 0.78, 0.17));
      body.add(at(k.box(0.1, 0.08, 0.02, shade(cloth, 1.35)), 0.11, 0.5, 0.13));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.006, 0.03, 0.006, '#d8c8a0'), 0.07 + i * 0.04, 0.54, 0.142));
      if (!goblin) {
        // schiena muschiosa con funghetti e sassi incastrati
        for (let i = 0; i < 7; i++) body.add(at(k.sph(0.08 + (i % 3) * 0.02, i % 2 ? '#4a7a3a' : '#5a8a48', {}, 6), -0.18 + (i % 4) * 0.12, 0.96 + Math.floor(i / 4) * 0.12, -0.2));
        body.add(at(k.mesh(new THREE.DodecahedronGeometry(0.08), '#6a6460'), 0.12, 1.05, -0.24));
        body.add(at(k.cone(0.05, 0.05, '#e84a3a', {}, 6), -0.1, 1.12, -0.24));
        // collana di denti e cicatrici sul petto
        const onChest = (x: number, y: number) => new THREE.Vector3(x, y, 0.02 + 0.255 * Math.sqrt(Math.max(0, 1 - (x / 0.315) ** 2 - ((y - 0.82) / 0.315) ** 2)) + 0.012);
        let prevP: THREE.Vector3 | null = null;
        for (let i = 0; i < 5; i++) {
          const p = onChest((i - 2) * 0.075, 0.96 - (i - 2) ** 2 * 0.014);
          body.add(at(k.cone(0.018, i === 2 ? 0.1 : 0.07, '#efe6cc', {}, 3), p.x, p.y - 0.035, p.z + 0.006, Math.PI + 0.25, 0, 0));
          if (prevP) body.add(seg(k, prevP, p, 0.012, '#3a2414'));
          prevP = p;
        }
        for (let i = 0; i < 2; i++) body.add(at(k.box(0.15, 0.016, 0.02, '#8a4a3a'), -0.08 + i * 0.05, 0.85 - i * 0.05, 0.285, 0, 0, 0.6));
        // perizoma a brandelli davanti
        rags(body, 3, 0.24, 0.2, shade(cloth, 1.1), 0, 0.55, 0.26);
      } else {
        // bretelle e borsa degli attrezzi
        for (const x of [-0.12, 0.12]) body.add(at(k.box(0.04, 0.4, 0.02, '#3a2414'), x, 0.85, 0.27));
        body.add(at(k.box(0.14, 0.12, 0.08, '#6a4a2a'), -0.24, 0.62, 0.16));
        body.add(at(k.box(0.15, 0.04, 0.09, '#4a3018'), -0.24, 0.69, 0.16), at(k.box(0.03, 0.03, 0.02, '#c9a24a', { metal: 0.6, rough: 0.3 }), -0.24, 0.66, 0.205));
        for (const x of [-0.12, 0.12]) for (let i = 0; i < 2; i++) body.add(at(k.box(0.02, 0.006, 0.006, '#d8c8a0'), x, 0.78 + i * 0.12, 0.282));
      }
      const arm = (side: number) => {
        const g = group(at(k.sph(0.09, skin, {}, 7), 0, -0.02, 0), at(k.box(0.11, 0.3, 0.11, skin), 0, -0.2, 0), at(k.box(0.1, 0.28, 0.1, skinD), 0, -0.46, 0.02), at(k.sph(0.08, skin, {}, 7), 0, -0.62, 0.03));
        // polsiera di corda e tre dita tozze
        g.add(at(k.cyl(0.066, 0.066, 0.05, goblin ? '#5a3a20' : '#8a7a5a', {}, 6), 0, -0.52, 0.02));
        for (let i = 0; i < 3; i++) g.add(at(k.box(0.03, 0.06, 0.035, skinD), (i - 1) * 0.04, -0.7, 0.07, 0.3, 0, 0));
        return at(g, side * 0.34, 1.0, 0.04);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      if (goblin) {
        // spallaccio di cuoio rivettato
        armL.add(at(k.box(0.17, 0.06, 0.17, '#6a4a2a'), -0.02, 0.06, 0, 0, 0, 0.3));
        for (const z of [-0.05, 0.05]) armL.add(at(k.box(0.02, 0.02, 0.02, '#c9a24a', { metal: 0.6, rough: 0.3 }), -0.05, 0.1, z, 0, 0, 0.3));
      } else if (boss) {
        // il re: spallaccio con un teschio, mantello di pelliccia, bracciali chiodati
        armL.add(at(k.box(0.22, 0.08, 0.22, '#3a2a1c'), -0.02, 0.07, 0, 0, 0, 0.3));
        armL.add(at(k.sph(0.07, BONE, {}, 7), -0.08, 0.15, 0.02), at(k.box(0.025, 0.025, 0.02, '#1a0e08'), -0.1, 0.16, 0.085), at(k.box(0.025, 0.025, 0.02, '#1a0e08'), -0.055, 0.16, 0.085));
        for (const s of [armL, armR]) for (const x of [-1, 1]) s.add(at(k.cone(0.02, 0.07, '#d8d0c0', {}, 4), x * 0.07, -0.48, 0.02, 0, 0, -x * Math.PI / 2));
        rags(body, 5, 0.56, 0.62, '#5a4232', 0, 1.06, -0.24, 0.12);
        body.add(at(k.box(0.6, 0.08, 0.1, '#7a6a52'), 0, 1.07, -0.2));
      }
      // arma: piccone del minatore o clava di pietra
      let tip: THREE.Vector3;
      if (goblin) {
        armR.add(at(k.cyl(0.02, 0.02, 0.6, '#5a3a20', {}, 5), 0, -0.6, 0.14, Math.PI / 2, 0, 0));
        // testa del piccone: due punte ricurve d'acciaio su un collare
        armR.add(at(k.box(0.07, 0.07, 0.07, '#5a5a62', { metal: 0.7, rough: 0.3 }), 0, -0.6, 0.42));
        for (const x of [-1, 1]) armR.add(at(k.cone(0.03, 0.2, x > 0 ? '#9a9aa2' : '#7a7a82', { metal: 0.7, rough: 0.3 }, 5), x * 0.12, -0.615, 0.42, 0, 0, -x * (Math.PI / 2 + 0.22)));
        tip = new THREE.Vector3(0.18, -0.6, 0.42);
      } else {
        const club = group(at(k.cyl(0.04, 0.06, 0.55, '#5a3a20', {}, 6), 0, 0.27, 0), at(k.mesh(new THREE.DodecahedronGeometry(0.16), '#7a7068'), 0, 0.6, 0));
        for (let i = 0; i < 4; i++) club.add(at(k.cone(0.03, 0.1, '#e8e0c8', {}, 4), Math.cos(i * 1.6) * 0.14, 0.62 + (i % 2) * 0.06, Math.sin(i * 1.6) * 0.14, Math.sin(i * 1.6) * 1.2, 0, -Math.cos(i * 1.6) * 1.2));
        armR.add(at(club, 0, -0.64, 0.06, Math.PI / 2 + 0.2, 0, 0));
        tip = new THREE.Vector3(0, -0.64, 0.7);
      }
      const head = new THREE.Group();
      const skull = k.sph(goblin ? 0.17 : 0.19, skin, {}, 10);
      skull.scale.set(1.05, 0.95, 1);
      head.add(skull);
      // occhi gialli luminosi, sopracciglia, naso a patata
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.075, 0.06, 0.03, '#1a140c'), x * 0.07, 0.03, goblin ? 0.142 : 0.153));
        head.add(at(k.sph(0.035, '#fff4a0', P(a, 2.6), 6), x * 0.07, 0.03, goblin ? 0.15 : 0.16));
        head.add(at(k.box(0.09, 0.03, 0.04, shade(skin, 0.62)), x * 0.07, 0.075, 0.165, 0, 0, x * 0.35));
        head.add(at(k.cone(0.03, goblin ? 0.17 : 0.06, shade(skin, 0.7), {}, 4), x * 0.17, 0.035, 0.028, 0, 0, -x * (Math.PI / 2 - 0.25)));
        // orecchie: lunghe e a punta nei goblin, piccole nei troll
        head.add(at(k.cone(0.05, goblin ? 0.26 : 0.1, skin, {}, 4), x * 0.18, 0.04, -0.02, 0, 0, -x * (Math.PI / 2 - 0.25)));
      }
      head.add(at(k.sph(goblin ? 0.05 : 0.07, skinD, {}, 7), 0, -0.02, 0.18));
      // porro sul naso
      head.add(at(k.sph(0.016, shade(skin, 0.6), {}, 5), 0.03, 0.0, goblin ? 0.226 : 0.246));
      const jaw = group(at(k.box(goblin ? 0.16 : 0.2, 0.06, 0.1, skinD), 0, 0, 0.04));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.02, goblin ? 0.04 : 0.09, '#f4ecd6', {}, 4), x * (goblin ? 0.04 : 0.07), 0.06, 0.08));
      // denti storti in mezzo
      for (const x of [-0.015, 0.02]) jaw.add(at(k.box(0.018, 0.022, 0.012, '#e0d4b0'), x, 0.035, 0.088, 0, 0, x * 8));
      at(jaw, 0, -0.1, 0.1);
      head.add(jaw);
      if (goblin) {
        // elmetto da minatore con la candela accesa
        const helm = k.sph(0.18, '#8a6a3a', { metal: 0.4, rough: 0.5 }, 10);
        helm.scale.set(1, 0.6, 1);
        head.add(at(helm, 0, 0.09, -0.01));
        head.add(at(k.cyl(0.025, 0.025, 0.08, '#f2ead8', {}, 6), 0, 0.2, 0.08));
        head.add(at(k.cone(0.025, 0.07, '#ffd23f', P('#ffb04a', 3), 6), 0, 0.27, 0.08));
        // tesa dell'elmetto, rivetti e il piattino della candela
        head.add(at(k.cyl(0.198, 0.198, 0.02, '#6a4a28', { metal: 0.4, rough: 0.5 }, 10), 0, 0.085, -0.01));
        for (const x of [-1, 1]) head.add(at(k.box(0.02, 0.02, 0.02, '#c9a24a', { metal: 0.6, rough: 0.3 }), x * 0.1, 0.14, 0.11));
        head.add(at(k.cyl(0.045, 0.04, 0.02, '#8a8a92', { metal: 0.7, rough: 0.3 }, 6), 0, 0.165, 0.08));
        // orecchino d'ottone
        head.add(at(k.mesh(new THREE.TorusGeometry(0.022, 0.006, 4, 8), '#c9a24a', { metal: 0.6, rough: 0.3 }), -0.25, -0.02, 0.0, 0, Math.PI / 2, 0));
      } else if (boss) {
        // corona di sassi e ossa del re troll
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2;
          head.add(at(k.cone(0.04, 0.12 + (i % 2) * 0.06, i % 2 ? '#e8e0c8' : a, i % 2 ? {} : P(a, 1.4), 4), Math.sin(t) * 0.14, 0.17, Math.cos(t) * 0.14));
        }
      }
      at(head, 0, goblin ? 1.18 : 1.2, 0.12);
      body.add(head);
      if (!goblin) body.scale.setScalar(boss ? 2.1 : 1.45);
      return done({ legL, legR, armL, armR, head, jaw, height: goblin ? 1.35 : boss ? 2.9 : 2, hover: 0, kind: 'umano', style: goblin ? 'fendente' : 'schianto', tip });
    }

    // ─────────── Cristallo vivente / Colosso di Cristallo: corpo di prismi che brillano e ruotano ───────────
    case 'cristallino':
    case 'boss-cristallo': {
      const boss = def.shape === 'boss-cristallo';
      const glass = (col: string, ei = 1.2) => ({ ...P(col, ei), rough: 0.15, metal: 0.2 });
      const prism = (r: number, h: number, col: string, ei = 1.2) => {
        const m = k.mesh(new THREE.OctahedronGeometry(r, 0), col, glass(col, ei));
        m.scale.y = h / r / 2;
        return m;
      };
      if (!boss) {
        // un grappolo di cristalli che fluttua, con un nucleo che pulsa e schegge in orbita
        body.add(at(prism(0.22, 0.8, c, 1.4), 0, 0.75, 0));
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * Math.PI * 2;
          body.add(at(prism(0.1, 0.45, i % 2 ? a : c, 1.1), Math.sin(t) * 0.18, 0.6, Math.cos(t) * 0.18, Math.cos(t) * 0.5, 0, -Math.sin(t) * 0.5));
        }
        body.add(at(k.sph(0.09, '#ffffff', P('#ffffff', 3), 8), 0, 0.64, 0.12));
        const orbit = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const t = (i / 4) * Math.PI * 2;
          orbit.add(at(prism(0.05, 0.16, a, 2), Math.sin(t) * 0.42, 0.75 + (i % 2) * 0.12, Math.cos(t) * 0.42));
        }
        spin.push(orbit);
        body.add(orbit);
        // schegge scure più interne: danno profondità al grappolo
        for (const x of [-1, 1]) body.add(at(prism(0.08, 0.38, shade(c, 0.5), 0.4), x * 0.1, 0.72, -0.12, -0.35, 0, -x * 0.45));
        // sassi strappati alla roccia madre, sospesi sotto i cristalli
        for (const [x, y, z, r] of [[-0.12, 0.3, 0.02, 0.08], [0.13, 0.26, -0.03, 0.07], [0, 0.18, -0.1, 0.06]]) body.add(at(k.mesh(new THREE.DodecahedronGeometry(r), shade('#4a4250', 1 + x)), x, y, z));
        // alone di rune che gira sotto il grappolo
        const halo = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2;
          halo.add(at(k.box(0.06, 0.012, 0.025, i % 2 ? a : c, P(i % 2 ? a : c, 2.6)), Math.sin(t) * 0.3, 0, Math.cos(t) * 0.3, 0, t, 0));
        }
        at(halo, 0, 0.4, 0);
        spin.push(halo);
        body.add(halo);
        // un volto freddo inciso nel cristallo: occhi a fessura e sopracciglia di scheggia
        const head = new THREE.Group();
        for (const x of [-1, 1]) {
          head.add(at(k.box(0.06, 0.026, 0.02, a, P(a, 3.4)), x * 0.05, -0.26, 0.128, 0, x * 0.78, x * 0.25));
          head.add(at(k.box(0.07, 0.02, 0.02, shade(c, 0.4), { rough: 0.15, metal: 0.2 }), x * 0.052, -0.226, 0.132, 0, x * 0.78, x * 0.45));
        }
        body.add(at(head, 0, 1.1, 0));
        return done({ head, height: 1.3, hover: 0.25, kind: 'fantasma', style: 'incanto' });
      }
      // il colosso: gambe di roccia con vene di cristallo, busto di prismi, braccia a spuntoni
      const rock = (r: number) => k.mesh(new THREE.DodecahedronGeometry(r), '#4a4250');
      const leg = () => group(at(rock(0.17), 0, -0.12, 0), at(rock(0.15), 0, -0.32, 0.02), at(prism(0.06, 0.24, c, 1.6), 0.08, -0.2, 0.12), at(k.box(0.28, 0.1, 0.32, '#3a3442'), 0, -0.42, 0.04), at(prism(0.04, 0.14, a, 2), -0.07, -0.36, 0.18, 0.5, 0, 0));
      const legL = leg();
      const legR = leg();
      at(legL, -0.22, 0.46, 0);
      at(legR, 0.22, 0.46, 0);
      body.add(legL, legR);
      const torso = rock(0.46);
      torso.scale.set(1.1, 1, 0.85);
      body.add(at(torso, 0, 0.95, 0));
      // cristalli che spuntano da spalle e schiena
      for (let i = 0; i < 9; i++) {
        const t = -1.2 + (i / 8) * 2.4;
        body.add(at(prism(0.09 + (i % 3) * 0.03, 0.5 + (i % 3) * 0.2, i % 2 ? a : c, 1.5), Math.sin(t) * 0.42, 1.28 + Math.cos(t) * 0.12, -0.18 - (i % 2) * 0.08, -0.4, 0, -Math.sin(t) * 0.6));
      }
      // il cuore: una gemma che pulsa nel petto
      body.add(at(prism(0.16, 0.36, '#ffffff', 3), 0, 1.0, 0.36));
      // rune incise attorno al cuore e vene di cristallo nella roccia
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2 + Math.PI / 4;
        body.add(at(k.box(0.05, 0.025, 0.02, a, P(a, 2.6)), Math.sin(t) * 0.24, 1.0 + Math.cos(t) * 0.24, 0.335, 0, 0, -t));
      }
      for (const [x, y, rz] of [[-0.28, 0.78, 0.6], [0.3, 0.84, -0.5], [-0.2, 1.24, -0.3]]) body.add(at(k.box(0.035, 0.24, 0.03, c, P(c, 1.8)), x, y, 0.28, 0, 0, rz));
      body.add(at(k.box(0.62, 0.12, 0.42, '#3a3442'), 0, 0.56, 0));
      const arm = (side: number) => {
        const g = group(at(rock(0.15), 0, -0.12, 0), at(rock(0.14), 0, -0.36, 0.02));
        // l'avambraccio è un enorme cristallo
        g.add(at(prism(0.16, 0.7, c, 1.6), 0, -0.72, 0.04));
        // nocche di cristallo attorno al polso e uno spallaccio di roccia
        for (let i = 0; i < 3; i++) {
          const t = (i / 3) * Math.PI * 2;
          g.add(at(prism(0.05, 0.22, i ? a : c, 1.8), Math.sin(t) * 0.12, -0.5, 0.04 + Math.cos(t) * 0.12, Math.cos(t) * 0.6, 0, -Math.sin(t) * 0.6));
        }
        g.add(at(rock(0.2), side * 0.04, 0.04, 0));
        return at(g, side * 0.64, 1.2, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(rock(0.18));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.08, 0.06, 0.02, '#120e16'), x * 0.07, 0.02, 0.16));
        head.add(at(k.box(0.06, 0.04, 0.03, '#ffffff', P(a, 3.4)), x * 0.07, 0.02, 0.17));
        // sopracciglia di roccia aggrottate e due zanne di cristallo
        head.add(at(k.box(0.1, 0.035, 0.05, '#2a2430'), x * 0.07, 0.07, 0.16, 0.2, 0, x * 0.4));
        head.add(at(prism(0.02, 0.09, a, 2.2), x * 0.04, -0.11, 0.165));
      }
      head.add(at(k.box(0.13, 0.026, 0.02, '#120e16'), 0, -0.075, 0.162));
      head.add(at(k.box(0.18, 0.07, 0.1, '#3a3442'), 0, -0.12, 0.08));
      head.add(at(prism(0.07, 0.4, a, 2), 0, 0.26, 0));
      for (const x of [-1, 1]) head.add(at(prism(0.05, 0.28, c, 1.6), x * 0.12, 0.2, -0.02, 0, 0, -x * 0.5));
      at(head, 0, 1.5, 0.1);
      body.add(head);
      const shards = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        shards.add(at(prism(0.06, 0.2, i % 2 ? a : c, 2.4), Math.sin(t) * 0.85, 0.7 + (i % 3) * 0.3, Math.cos(t) * 0.85));
      }
      spin.push(shards);
      body.add(shards);
      body.scale.setScalar(1.7);
      return done({ legL, legR, armL, armR, head, height: 2.9, hover: 0, kind: 'umano', style: 'schianto', tip: new THREE.Vector3(0, -1.0, 0.1) });
    }

    // ─────────── Verme scavatore / Grande Verme: anelli carnosi, bocca a petali piena di denti ───────────
    case 'verme':
    case 'boss-verme': {
      const boss = def.shape === 'boss-verme';
      const n = boss ? 7 : 5;
      const plate = shade(c, 0.62);
      // il corpo esce dal terreno: anelli sempre più piccoli verso l'alto, piegati in avanti
      for (let i = 0; i < n; i++) {
        const r = 0.3 - i * 0.025;
        const y = 0.12 + i * 0.2;
        const z = i * i * 0.012;
        const seg = k.sph(r, i % 2 ? c : shade(c, 0.86), {}, 9);
        seg.scale.set(1, 0.7, 1);
        body.add(at(seg, 0, y, z));
        body.add(at(k.cyl(r * 1.02, r * 1.02, 0.03, shade(c, 0.65), {}, 9), 0, y + 0.08, z));
        // ventre più chiaro e liscio sul davanti
        const bel = k.sph(r * 0.62, shade(c, 1.28), {}, 7);
        bel.scale.set(1.1, 0.7, 0.5);
        body.add(at(bel, 0, y, z + r * 0.72));
        if (boss) {
          // il grande verme ha placche di corazza con un aculeo sul dorso
          if (i % 2 === 0 && i > 0) {
            const pl = k.sph(r * 0.85, plate, { rough: 0.5 }, 7);
            pl.scale.set(1.15, 0.55, 0.6);
            body.add(at(pl, 0, y + 0.02, z - r * 0.55));
            body.add(at(k.cone(0.06, 0.26, shade(a, 0.9), {}, 4), 0, y + 0.06, z - r * 1.02, -1.2, 0, 0));
          }
        } else {
          // setole rigide ai lati di ogni anello
          for (const x of [-1, 1]) body.add(at(k.cone(0.018, 0.09, shade(c, 0.45), {}, 3), x * r * 1.02, y + 0.02, z - 0.04, 0, 0, -x * 1.9));
        }
      }
      // terra smossa alla base
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        body.add(at(k.mesh(new THREE.DodecahedronGeometry(0.1), i % 2 ? '#8a6a4a' : '#6e543a'), Math.sin(t) * 0.36, 0.04, Math.cos(t) * 0.36));
      }
      const head = new THREE.Group();
      head.add(k.sph(0.26, shade(c, 1.05), {}, 10));
      // grappoli di occhietti luminosi ai lati della testa
      for (const x of [-1, 1]) for (let j = 0; j < 3; j++) head.add(at(k.sph(0.022 + (j === 0 ? 0.01 : 0), a, P(a, 2.8), 5), x * (0.2 + j * 0.02), 0.1 + (j === 1 ? 0.05 : 0) - (j === 2 ? 0.02 : 0), 0.1 - j * 0.05));
      // labbro carnoso più scuro attorno alla bocca
      head.add(at(k.cyl(0.17, 0.2, 0.05, shade(c, 0.7), {}, 9), 0, 0, 0.2, Math.PI / 2, 0, 0));
      // bocca a petali che si apre (la mandibola), con due anelli di denti e la gola che brilla
      const jaw = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        const petal = k.cone(0.1, 0.26, shade(c, 0.9), {}, 5);
        jaw.add(at(petal, Math.sin(t) * 0.14, 0.02, 0.22 + Math.cos(t) * 0.0, Math.PI / 2 + Math.cos(t) * 0.5, 0, -Math.sin(t) * 0.5));
        jaw.add(at(k.cone(0.02, 0.07, '#f4ecd6', {}, 3), Math.sin(t) * 0.09, Math.cos(t) * 0.09, 0.24, -Math.PI / 2, 0, 0));
        const t2 = t + Math.PI / 5;
        jaw.add(at(k.cone(0.014, 0.05, '#e0d0b0', {}, 3), Math.sin(t2) * 0.05, Math.cos(t2) * 0.05, 0.23, -Math.PI / 2, 0, 0));
      }
      jaw.add(at(k.sph(0.08, '#ffb04a', P(a, 2.4), 8), 0, 0, 0.2));
      // bava che cola dalla bocca
      jaw.add(at(k.cone(0.016, 0.1, a, P(a, 2), 4), 0.06, -0.12, 0.3, Math.PI, 0, 0));
      head.add(jaw);
      at(head, 0, 0.12 + n * 0.2, n * n * 0.014);
      body.add(head);
      wag.push(head);
      if (boss) body.scale.setScalar(2.4);
      return done({ head, jaw, height: boss ? 3.4 : 1.45, hover: 0, kind: 'melma', style: 'morso' });
    }

    // ─────────── Scorpione delle dune: corazza a placche, chele, coda segmentata col pungiglione ───────────
    case 'scorpione':
    case 'boss-scorpione': {
      const boss = def.shape === 'boss-scorpione';
      const dark = shade(c, 0.6);
      const light = shade(c, 1.25);
      // corazza: placche sovrapposte, ognuna col bordo chiaro
      for (let i = 0; i < 5; i++) {
        const pl = k.sph(0.2 - i * 0.012, i % 2 ? c : shade(c, 0.9), {}, 8);
        pl.scale.set(1.35, 0.55, 0.75);
        body.add(at(pl, 0, 0.3, 0.2 - i * 0.14));
        body.add(at(k.box(0.36 - i * 0.03, 0.025, 0.04, light), 0, 0.4, 0.26 - i * 0.14));
        // spina dorsale su ogni placca e uncini sui fianchi
        body.add(at(k.cone(0.026, 0.09 - i * 0.006, dark, {}, 4), 0, 0.43, 0.2 - i * 0.14 - 0.03, -0.45, 0, 0));
        for (const x of [-1, 1]) body.add(at(k.cone(0.022, 0.07, shade(c, 0.5), {}, 4), x * (0.265 - i * 0.016), 0.31, 0.2 - i * 0.14, 0, 0, -x * 1.35));
      }
      // graffi e crepe sul carapace
      body.add(at(k.box(0.012, 0.012, 0.16, shade(c, 0.45)), 0.1, 0.395, 0.1, 0, 0.35, 0), at(k.box(0.012, 0.012, 0.12, shade(c, 0.45)), -0.12, 0.385, -0.16, 0, -0.5, 0));
      body.add(at(k.box(0.012, 0.012, 0.07, shade(c, 0.45)), 0.135, 0.39, 0.03, 0, -0.6, 0));
      const head = new THREE.Group();
      const hd = k.sph(0.16, c, {}, 9);
      hd.scale.set(1.2, 0.6, 1);
      head.add(hd);
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.04, 0.035, 0.03, a, P(a, 3)), x * 0.05, 0.06, 0.13));
        head.add(at(k.box(0.025, 0.025, 0.02, a, P(a, 2.6)), x * 0.1, 0.05, 0.1));
        // arcata cattiva sopra gli occhi e cheliceri uncinati ai lati della bocca
        head.add(at(k.box(0.075, 0.018, 0.035, shade(c, 0.4)), x * 0.055, 0.088, 0.125, 0.25, 0, x * 0.4));
        head.add(at(k.cone(0.022, 0.09, shade(c, 0.45), {}, 4), x * 0.07, -0.03, 0.15, Math.PI / 2 + 0.5, 0, -x * 0.35));
      }
      // occhi mediani sulla cima della testa
      for (const x of [-1, 1]) head.add(at(k.box(0.022, 0.018, 0.022, a, P(a, 3.4)), x * 0.018, 0.096, 0.05));
      const jaw = new THREE.Group();
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.02, 0.08, dark, {}, 4), x * 0.04, 0, 0.04, Math.PI / 2 + 0.3, 0, 0));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.009, 0.04, '#f0e2b0', {}, 3), x * 0.018, -0.008, 0.06, Math.PI / 2 + 0.6, 0, 0));
      at(jaw, 0, -0.04, 0.12);
      head.add(jaw);
      at(head, 0, 0.3, 0.38);
      body.add(head);
      // chele: braccio a due pezzi e pinza che si apre
      const claw = (side: number) => {
        const g = group(at(k.cyl(0.04, 0.035, 0.3, c, {}, 6), 0, 0, 0.15, Math.PI / 2, 0, 0));
        const fore = group(at(k.cyl(0.035, 0.05, 0.22, light, {}, 6), 0, 0, 0.11, Math.PI / 2, 0, 0));
        const pinch = k.sph(0.08, c, {}, 8);
        pinch.scale.set(0.8, 0.7, 1.3);
        fore.add(at(pinch, 0, 0, 0.27));
        fore.add(at(k.cone(0.035, 0.16, dark, {}, 4), side * 0.035, 0, 0.42, Math.PI / 2, 0, -side * 0.25));
        fore.add(at(k.cone(0.03, 0.13, dark, {}, 4), -side * 0.03, 0, 0.4, Math.PI / 2, 0, side * 0.35));
        // dentelli seghettati dentro la pinza, cresta di spine sopra e giuntura scura
        for (let i = 0; i < 3; i++) fore.add(at(k.cone(0.01, 0.035, '#f0e2b0', {}, 3), side * 0.012, 0, 0.36 + i * 0.03, 0, 0, side * 1.5));
        for (let i = 0; i < 3; i++) fore.add(at(k.cone(0.015, 0.05, shade(c, 0.45), {}, 4), 0, 0.05, 0.2 + i * 0.06, -0.4, 0, 0));
        fore.add(at(k.sph(0.045, shade(c, 0.5), {}, 6), 0, 0, 0));
        at(fore, 0, 0, 0.3, 0, -side * 0.7, 0);
        g.add(fore);
        g.add(at(k.cone(0.018, 0.07, shade(c, 0.45), {}, 4), 0, 0.04, 0.16, -0.3, 0, 0));
        return at(g, side * 0.18, 0.3, 0.32, 0, side * 0.5, 0);
      };
      const armL = claw(-1);
      const armR = claw(1);
      body.add(armL, armR);
      // coda: sei segmenti che salgono ad arco sopra la schiena
      // ogni segmento parte dal fondo della sua sfera e il successivo si innesta dentro la cima:
      // la coda resta un pezzo unico anche dove si assottiglia
      let prev: THREE.Object3D = body;
      let prevLen = 0;
      for (let i = 0; i < 6; i++) {
        const r = 0.08 - i * 0.006;
        const seg = group(at(k.sph(r, i % 2 ? c : shade(c, 0.88), {}, 7), 0, r, 0));
        seg.add(at(k.box(0.12 - i * 0.01, 0.02, 0.03, light), 0, r + 0.02, 0.03));
        // uncino sul dorso di ogni segmento
        seg.add(at(k.cone(0.018, 0.06, dark, {}, 4), 0, r * 1.1, r * 0.92, Math.PI / 2 - 0.3, 0, 0));
        if (i === 0) at(seg, 0, 0.36, -0.48, -0.9, 0, 0);
        else at(seg, 0, prevLen, 0, -0.42, 0, 0);
        prev.add(seg);
        prev = seg;
        prevLen = 2 * r - 0.014;
        wag.push(seg);
      }
      const sting = group(at(k.sph(0.07, a, P(a, 1.4), 7), 0, 0.06, 0), at(k.cone(0.03, 0.18, '#1a0e08', { rough: 0.3, metal: 0.4 }, 5), 0, 0.12, 0.08, 1.1, 0, 0));
      // goccia di veleno luminosa sulla punta e venature sul bulbo
      sting.add(at(k.sph(0.02, a, P(a, 3.4), 5), 0, 0.17, 0.18));
      for (const x of [-1, 1]) sting.add(at(k.box(0.012, 0.08, 0.012, shade(a, 1.2), P(a, 2.2)), x * 0.05, 0.06, 0.035, 0.3, 0, x * 0.2));
      at(sting, 0, prevLen - 0.01, 0);
      prev.add(sting);
      const legs: THREE.Object3D[] = [];
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const j = i % 4;
        const leg = spiderLeg(side, c, dark, 0.8);
        at(leg, side * 0.14, 0.28, 0.16 - j * 0.14, 0, side * (j - 1.5) * 0.35, 0);
        legs.push(leg);
        body.add(leg);
      }
      if (boss) {
        // corona d'oro sulla testa, placche intarsiate di gemme e polvere che gli gira attorno
        for (let i = 0; i < 5; i++) head.add(at(k.cone(0.025, 0.1 + (i === 2 ? 0.06 : 0), '#ffd23f', { metal: 0.6, rough: 0.3 }, 4), -0.08 + i * 0.04, 0.1, 0.02));
        for (let i = 0; i < 4; i++) body.add(at(k.box(0.05, 0.05, 0.05, '#4ae8ff', P('#4ae8ff', 2)), (i % 2 ? 0.08 : -0.08), 0.42, 0.12 - i * 0.14));
        const sand = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const t = (i / 6) * Math.PI * 2;
          sand.add(at(k.box(0.04, 0.04, 0.04, '#f0d890', { emissive: '#ffd23f', ei: 0.8 }), Math.sin(t) * 0.7, 0.15 + (i % 3) * 0.12, Math.cos(t) * 0.7));
        }
        spin.push(sand);
        body.add(sand);
        body.scale.setScalar(2.5);
      }
      return done({ head, jaw, armL, armR, extraLegs: legs, height: boss ? 1.5 : 0.6, hover: 0, kind: 'ragno', style: 'artiglio' });
    }

    // ─────────── Mummia: bende a strisce che penzolano, occhi azzurri, amuleto ───────────
    case 'mummia': {
      const band = c;
      const bandD = shade(c, 0.78);
      const wrap = (w: number, h: number, d: number) => {
        const g = new THREE.Group();
        const n = Math.max(2, Math.round(h / 0.05));
        for (let i = 0; i < n; i++) g.add(at(k.box(w + (i % 2) * 0.012, h / n + 0.004, d + (i % 2) * 0.012, i % 2 ? band : bandD), 0, -h / 2 + (i + 0.5) * (h / n), 0, 0, (i % 3) * 0.05, 0));
        return g;
      };
      const leg = () => group(at(wrap(0.1, 0.28, 0.11), 0, -0.14, 0), at(wrap(0.09, 0.2, 0.09), 0, -0.36, -0.02), at(k.box(0.11, 0.05, 0.17, bandD), 0, -0.46, 0.03));
      const legL = leg();
      const legR = leg();
      at(legL, -0.1, 0.48, 0);
      at(legR, 0.1, 0.48, 0);
      body.add(legL, legR);
      body.add(at(wrap(0.3, 0.42, 0.2), 0, 0.72, 0));
      body.add(at(k.box(0.28, 0.06, 0.2, bandD), 0, 0.5, 0));
      // bende sciolte che penzolano
      rags(body, 4, 0.28, 0.3, band, 0, 0.6, 0.11);
      rags(body, 3, 0.2, 0.36, bandD, 0, 0.9, -0.11);
      body.add(at(k.box(0.08, 0.1, 0.03, '#c9a227', { metal: 0.6, rough: 0.3 }), 0, 0.8, 0.12));
      body.add(at(k.box(0.04, 0.04, 0.03, a, P(a, 2.4)), 0, 0.8, 0.135));
      const GOLD = '#c9a227';
      const LAPIS = '#1f3a6a';
      /** incolla i pezzi di un gruppo direttamente nel genitore, così si fondono in un'unica mesh */
      const flat = (parent: THREE.Object3D, g: THREE.Object3D) => {
        parent.add(g);
        parent.updateMatrixWorld(true);
        for (const ch of [...g.children]) parent.attach(ch);
        parent.remove(g);
      };
      // collare usekh d'oro e lapislazzuli sulle spalle
      body.add(at(k.cyl(0.2, 0.21, 0.034, GOLD, { metal: 0.6, rough: 0.35 }, 8), 0, 0.925, 0.0));
      body.add(at(k.cyl(0.165, 0.175, 0.03, LAPIS, {}, 8), 0, 0.94, 0.0));
      for (let i = 0; i < 5; i++) body.add(at(k.box(0.035, 0.05, 0.02, i % 2 ? LAPIS : GOLD, i % 2 ? {} : { metal: 0.6, rough: 0.35 }), -0.1 + i * 0.05, 0.88, 0.148 - Math.abs(i - 2) * 0.012, -0.25, 0, 0));
      // cintura con fibbia e perizoma di lino a righe
      body.add(at(k.box(0.1, 0.06, 0.02, GOLD, { metal: 0.6, rough: 0.35 }), 0, 0.5, 0.107));
      body.add(at(k.box(0.1, 0.15, 0.014, shade(band, 1.08)), 0, 0.4, 0.112), at(k.box(0.1, 0.022, 0.016, LAPIS), 0, 0.38, 0.114));
      // bende strappate di traverso, punti di cucitura e uno squarcio che lascia uscire luce
      body.add(at(k.box(0.34, 0.03, 0.016, shade(band, 0.6)), 0.0, 0.66, 0.111, 0, 0, 0.55));
      for (let i = 0; i < 4; i++) body.add(at(k.box(0.008, 0.035, 0.01, '#3a2a1a'), -0.08 + i * 0.05, 0.62 + i * 0.028, 0.121, 0, 0, 0.55));
      body.add(at(k.box(0.05, 0.08, 0.012, '#120c08'), -0.09, 0.76, 0.112), at(k.box(0.028, 0.05, 0.012, a, P(a, 2)), -0.09, 0.76, 0.116));
      const arm = (side: number) => {
        const g = group(at(wrap(0.08, 0.3, 0.08), 0, -0.15, 0), at(wrap(0.07, 0.24, 0.07), 0, -0.4, 0.03));
        // spallaccio di bende più scure, bracciale d'oro e dita ossute ad artiglio
        g.add(at(k.box(0.12, 0.05, 0.11, bandD), 0, 0.0, 0.0, 0, 0, side * 0.2));
        g.add(at(k.cyl(0.05, 0.05, 0.04, GOLD, { metal: 0.6, rough: 0.35 }, 6), 0, -0.34, 0.03));
        for (const x of [-0.025, 0, 0.025]) g.add(at(k.cone(0.012, 0.07, '#5a4a38', {}, 3), x, -0.55, 0.035, Math.PI, 0, 0));
        rags(g, 2, 0.06, 0.16, band, 0, -0.45, 0.04);
        return at(g, side * 0.21, 0.9, 0.04, -0.9, 0, 0);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(wrap(0.22, 0.24, 0.22));
      head.add(at(k.box(0.18, 0.04, 0.02, '#120c08'), 0, 0.03, 0.115));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.045, 0.03, 0.02, a, P(a, 3.2)), x * 0.05, 0.03, 0.125));
        head.add(at(k.box(0.018, 0.016, 0.01, '#f4ffff', P(a, 4.5)), x * 0.05, 0.03, 0.137));
        // sopracciglia di bende aggrottate
        head.add(at(k.box(0.075, 0.022, 0.03, shade(band, 0.55)), x * 0.052, 0.066, 0.126, 0, 0, x * 0.32));
        // nemes: copricapo a righe oro e lapislazzuli che scende sulle spalle
        const flap = new THREE.Group();
        for (let i = 0; i < 5; i++) flap.add(at(k.box(0.05, 0.046, 0.1 - i * 0.006, i % 2 ? GOLD : LAPIS, i % 2 ? { metal: 0.6, rough: 0.35 } : {}), 0, -i * 0.045, 0));
        flat(head, at(flap, x * 0.142, 0.06, -0.005, 0, 0, x * 0.12));
      }
      head.add(at(k.box(0.25, 0.035, 0.25, GOLD, { metal: 0.6, rough: 0.35 }), 0, 0.098, 0));
      head.add(at(k.box(0.21, 0.05, 0.21, LAPIS), 0, 0.137, -0.008));
      // ureo: il cobra sulla fronte con l'occhio acceso
      head.add(at(k.cone(0.022, 0.09, GOLD, { metal: 0.6, rough: 0.35 }, 5), 0, 0.15, 0.13, -0.2, 0, 0));
      head.add(at(k.box(0.016, 0.014, 0.012, a, P(a, 3)), 0, 0.16, 0.145));
      const jaw = group(at(k.box(0.12, 0.03, 0.02, '#120c08'), 0, 0, 0.115));
      // denti marci che spuntano dalle bende
      for (const x of [-0.04, -0.012, 0.03]) jaw.add(at(k.cone(0.009, 0.03, BONE, {}, 3), x, 0.004, 0.122, Math.PI, 0, 0));
      at(jaw, 0, -0.06, 0);
      head.add(jaw);
      at(head, 0, 1.08, 0.03);
      body.add(head);
      // collo bendato: la testa non galleggia sopra il busto
      body.add(at(wrap(0.11, 0.08, 0.11), 0, 0.95, 0.02));
      // scarabei e polvere di tomba che le girano attorno
      const tomb = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        if (i % 2) {
          tomb.add(at(k.box(0.03, 0.03, 0.03, a, P(a, 2.4)), Math.sin(t) * 0.42, 0.55 + (i % 3) * 0.2, Math.cos(t) * 0.42));
        } else {
          const sc = group(at(k.sph(0.04, '#1e3a2a', { metal: 0.5, rough: 0.3 }, 6), 0, 0, 0), at(k.box(0.012, 0.012, 0.05, GOLD, { metal: 0.6, rough: 0.35 }), 0, 0.03, 0));
          sc.children[0].scale.set(0.8, 0.55, 1.15);
          flat(tomb, at(sc, Math.sin(t) * 0.42, 0.5 + (i % 3) * 0.22, Math.cos(t) * 0.42, 0, t + Math.PI / 2, 0));
        }
      }
      spin.push(tomb);
      body.add(tomb);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.25, hover: 0, kind: 'umano', style: 'artiglio' });
    }

    // ─────────── Avvoltoio: ali larghe a penne, collo spelacchiato, collare di piume ───────────
    case 'avvoltoio': {
      const dark = shade(c, 0.55);
      const SKIN = '#c89080';
      /** incolla i pezzi di un gruppo direttamente nel genitore, così si fondono in un'unica mesh */
      const flat = (parent: THREE.Object3D, g: THREE.Object3D) => {
        parent.add(g);
        parent.updateMatrixWorld(true);
        for (const ch of [...g.children]) parent.attach(ch);
        parent.remove(g);
      };
      const TALON = '#2a2018';
      const torso = k.sph(0.2, c, {}, 9);
      torso.scale.set(1, 0.9, 1.3);
      body.add(torso);
      // petto a scaglie di piume chiare, schiena scura con penne arruffate
      for (let i = 0; i < 3; i++) body.add(at(k.cone(0.06 - i * 0.008, 0.1, shade(c, 1.3 - i * 0.08), {}, 5), 0, 0.03 - i * 0.07, 0.235 - i * 0.02 - (i === 2 ? 0.02 : 0), Math.PI - 0.3, 0, 0));
      for (let i = 0; i < 5; i++) body.add(at(k.cone(0.035, 0.11, dark, {}, 4), (i % 2 ? 0.05 : -0.05), 0.15 - i * 0.012, 0.02 - i * 0.07, -1.3, 0, (i % 2 ? -0.2 : 0.2)));
      // collare di piume chiare a due giri
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        body.add(at(k.cone(0.04, 0.12, a, {}, 4), Math.sin(t) * 0.12, 0.1, 0.16 + Math.cos(t) * 0.05, -1.2, 0, 0));
      }
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2 + 0.4;
        body.add(at(k.cone(0.03, 0.09, shade(a, 0.78), {}, 4), Math.sin(t) * 0.08, 0.14, 0.15 + Math.cos(t) * 0.035, -1.0, 0, 0));
      }
      const head = new THREE.Group();
      head.add(at(k.cyl(0.035, 0.045, 0.16, SKIN, {}, 6), 0, 0.06, 0, 0.5, 0, 0));
      // pieghe di pelle nuda sul collo
      for (const s of [-1, 1]) head.add(at(k.cyl(0.047, 0.049, 0.014, shade(SKIN, 0.78), {}, 6), 0, 0.06 + s * 0.035, s * 0.019, 0.5, 0, 0));
      head.add(at(k.sph(0.07, '#d8a090', {}, 8), 0, 0.14, 0.05));
      for (const z of [0.0, 0.04]) head.add(at(k.box(0.07, 0.012, 0.012, shade(SKIN, 0.72)), 0, 0.205 - (z ? 0.006 : 0), z));
      head.add(at(k.cone(0.03, 0.1, '#e8d8a0', {}, 4), 0, 0.12, 0.13, Math.PI / 2 + 0.5, 0, 0));
      // becco a uncino con la punta scura e bargiglio rosso sotto
      head.add(at(k.cone(0.014, 0.045, '#3a2a18', {}, 4), 0, 0.088, 0.178, Math.PI + 0.4, 0, 0));
      head.add(at(k.cone(0.02, 0.06, '#b0303a', {}, 5), 0, 0.075, 0.095, Math.PI, 0, 0));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.036, 0.03, 0.02, '#1a0c0a'), x * 0.04, 0.16, 0.098));
        head.add(at(k.box(0.025, 0.02, 0.02, '#ff3a2a', P('#ff3a2a', 2.8)), x * 0.04, 0.16, 0.101));
        // arcata sopracciliare torva
        head.add(at(k.box(0.055, 0.018, 0.035, shade(SKIN, 0.5)), x * 0.036, 0.183, 0.098, 0.2, 0, x * 0.35));
      }
      const jaw = group(at(k.cone(0.02, 0.06, '#c8b880', {}, 4), 0, 0, 0.03, Math.PI / 2 + 0.8, 0, 0));
      at(jaw, 0, 0.1, 0.12);
      head.add(jaw);
      at(head, 0, 0.12, 0.22);
      body.add(head);
      const wing = (side: number) => {
        const g = new THREE.Group();
        g.add(at(k.box(0.36, 0.04, 0.22, c), side * 0.18, 0, 0));
        // copritrici chiare sopra l'osso dell'ala
        for (let i = 0; i < 4; i++) g.add(at(k.box(0.09, 0.02, 0.12, i % 2 ? shade(c, 1.18) : shade(c, 1.06)), side * (0.05 + i * 0.085), 0.026, 0.02, 0.12, side * 0.05, 0));
        // secondarie che pendono dietro
        for (let i = 0; i < 4; i++) g.add(at(k.box(0.085, 0.022, 0.22, i % 2 ? shade(c, 0.78) : shade(c, 0.9)), side * (0.05 + i * 0.08), -0.008, -0.17, 0, side * 0.06 * i, 0));
        // penne remiganti a ventaglio con le punte scure
        for (let i = 0; i < 6; i++) {
          const len = 0.3 + i * 0.02;
          const f = group(at(k.box(0.07, 0.025, len, i % 2 ? shade(c, 0.75) : c), 0, 0, 0), at(k.box(0.074, 0.029, 0.08, shade(c, 0.42)), 0, 0, len / 2 - 0.035));
          flat(g, at(f, side * (0.36 + i * 0.06), -0.005, -0.04 - i * 0.02, 0, side * (0.15 + i * 0.08), 0));
        }
        g.add(at(k.box(0.3, 0.03, 0.06, a), side * 0.18, 0.02, 0.1));
        // artiglio sul polso dell'ala
        g.add(at(k.cone(0.014, 0.06, TALON, {}, 4), side * 0.37, 0.02, 0.135, Math.PI / 2, 0, 0));
        return at(g, side * 0.12, 0.05, 0);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      // coda a ventaglio con le punte scure
      for (let i = 0; i < 4; i++) {
        const f = group(at(k.box(0.05, 0.02, 0.2, shade(c, 0.8)), 0, 0, 0), at(k.box(0.054, 0.024, 0.06, shade(c, 0.42)), 0, 0, -0.075));
        flat(body, at(f, -0.075 + i * 0.05, -0.02, -0.32, 0.2, (i - 1.5) * 0.18, 0));
      }
      // zampe: coscia piumata, stinco nudo e quattro artigli a uncino
      for (const x of [-1, 1]) {
        const th = k.sph(0.06, shade(c, 0.72), {}, 6);
        th.scale.set(0.9, 1.1, 1);
        body.add(at(th, x * 0.08, -0.13, 0.04));
        body.add(at(k.cyl(0.016, 0.02, 0.1, '#8a7a70', {}, 5), x * 0.08, -0.21, 0.05));
        for (const dx of [-0.022, 0, 0.022]) body.add(at(k.cone(0.011, 0.06, TALON, {}, 4), x * 0.08 + dx, -0.265, 0.07, Math.PI / 2 + 0.7, 0, -dx * 6));
        body.add(at(k.cone(0.01, 0.045, TALON, {}, 4), x * 0.08, -0.262, 0.03, -Math.PI / 2 - 0.7, 0, 0));
      }
      return done({ head, jaw, wings, height: 0.6, hover: 1.05, kind: 'volante', style: 'artiglio' });
    }

    // ─────────── Yeti: pelliccia a ciuffi, faccia azzurra, braccia lunghe, ghiaccioli sulla schiena ───────────
    case 'yeti': {
      const fur = c;
      const furD = shade(c, 0.82);
      const tufts = (g: THREE.Object3D, n: number, rx: number, ry: number, rz: number, y: number) => {
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          g.add(at(k.cone(0.05, 0.12, i % 2 ? fur : furD, {}, 4), Math.sin(t) * rx, y + (i % 3) * ry, Math.cos(t) * rz, Math.cos(t) * 0.6, 0, -Math.sin(t) * 0.6));
        }
      };
      const leg = () => {
        const g = group(at(k.box(0.22, 0.28, 0.24, fur), 0, -0.14, 0), at(k.box(0.2, 0.18, 0.22, furD), 0, -0.34, 0.01), at(k.box(0.26, 0.07, 0.32, '#6a8aa0'), 0, -0.44, 0.05));
        // unghie nere sulle dita dei piedi e ciuffo sulla caviglia
        for (const x of [-0.08, 0, 0.08]) g.add(at(k.cone(0.022, 0.07, '#1a2a3a', {}, 3), x, -0.455, 0.23, Math.PI / 2 + 0.2, 0, 0));
        tufts(g, 5, 0.12, 0.02, 0.13, -0.27);
        return g;
      };
      const legL = leg();
      const legR = leg();
      at(legL, -0.2, 0.46, 0);
      at(legR, 0.2, 0.46, 0);
      body.add(legL, legR);
      body.add(at(k.box(0.58, 0.16, 0.36, furD), 0, 0.5, 0));
      const torso = k.sph(0.46, fur, {}, 10);
      torso.scale.set(1.05, 1, 0.85);
      body.add(at(torso, 0, 0.98, 0));
      tufts(body, 14, 0.44, 0.06, 0.38, 0.86);
      // pancia azzurrina e ghiaccioli lungo la schiena
      const belly = k.sph(0.3, '#c8dce8', {}, 8);
      belly.scale.set(1, 1.1, 0.5);
      body.add(at(belly, 0, 0.92, 0.2));
      // tre graffi di artiglio sulla pancia e chiazza di pelo scuro sulla schiena
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.022, 0.2, 0.024, '#5a7a90'), -0.06 + i * 0.06, 0.95 - i * 0.02, 0.338 - Math.abs(i - 1) * 0.01, -0.12, 0, 0.45));
      const back = k.sph(0.32, shade(fur, 0.7), {}, 8);
      back.scale.set(1, 0.9, 0.5);
      body.add(at(back, 0, 1.06, -0.2));
      // aura di gelo: fiocchi che gli turbinano attorno
      const frostRing = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        frostRing.add(at(k.box(0.045, 0.045, 0.045, '#ffffff', { emissive: '#bfe8ff', ei: 1.4 }), Math.sin(t) * 0.82, 0.5 + (i % 3) * 0.4, Math.cos(t) * 0.82, t, t, 0));
      }
      spin.push(frostRing);
      body.add(frostRing);
      for (let i = 0; i < 5; i++) body.add(at(k.cone(0.05, 0.22 + (i % 2) * 0.08, a, { emissive: a, ei: 0.6, opacity: 0.85 }, 5), -0.2 + i * 0.1, 1.38 - Math.abs(i - 2) * 0.04, -0.28, -0.5, 0, (i - 2) * 0.2));
      const arm = (side: number) => {
        const g = group(at(k.box(0.2, 0.36, 0.2, fur), 0, -0.18, 0), at(k.box(0.18, 0.32, 0.18, furD), 0, -0.5, 0.03), at(k.box(0.24, 0.16, 0.22, '#6a8aa0'), 0, -0.74, 0.05));
        for (const x of [-0.07, 0, 0.07]) g.add(at(k.cone(0.02, 0.09, '#1a2a3a', {}, 3), x, -0.84, 0.1, Math.PI + 0.3, 0, 0));
        // nocche ruvide e spallaccio di ghiaccio cristallizzato
        for (const x of [-0.07, 0, 0.07]) g.add(at(k.box(0.05, 0.04, 0.04, '#4a6a80'), x, -0.7, 0.155));
        for (let i = 0; i < 3; i++) g.add(at(k.cone(0.04 - i * 0.008, 0.2 - i * 0.04, a, { emissive: a, ei: 0.6, opacity: 0.85 }, 5), side * (0.03 + i * 0.05), 0.06 + (i === 1 ? 0.03 : 0), -0.04 + i * 0.05, -0.2, 0, -side * (0.4 + i * 0.25)));
        tufts(g, 6, 0.1, 0.05, 0.1, -0.2);
        return at(g, side * 0.56, 1.24, 0.04);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      const head = new THREE.Group();
      head.add(k.sph(0.22, fur, {}, 9));
      tufts(head, 9, 0.2, 0.04, 0.18, 0.08);
      const face = k.sph(0.15, '#6a8aa0', {}, 8);
      face.scale.set(1, 0.9, 0.5);
      head.add(at(face, 0, -0.02, 0.15));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.07, 0.055, 0.02, '#1a2a3a'), x * 0.06, 0.03, 0.214));
        head.add(at(k.box(0.05, 0.04, 0.03, '#e8fbff', P(a, 3)), x * 0.06, 0.03, 0.22));
        // arcata sopracciliare pesante e aggrottata
        head.add(at(k.box(0.1, 0.045, 0.06, '#3e5a6e'), x * 0.058, 0.08, 0.21, 0.15, 0, x * 0.38));
        // corna ricurve a due pezzi con un anello più scuro
        head.add(at(k.cone(0.04, 0.14, '#e8e0c8', {}, 4), x * 0.17, 0.14, 0, 0, 0, -x * 0.7));
        head.add(at(k.cone(0.026, 0.11, '#f4ecd6', {}, 4), x * 0.218, 0.235, -0.005, 0, 0, -x * 0.1));
        head.add(at(k.cyl(0.03, 0.034, 0.02, '#a89a80', {}, 5), x * 0.195, 0.165, 0, 0, 0, -x * 0.7));
        // zanne superiori che scendono sul labbro
        head.add(at(k.cone(0.02, 0.08, '#f4ecd6', {}, 3), x * 0.055, -0.08, 0.215, Math.PI, 0, 0));
      }
      // naso schiacciato con le narici
      head.add(at(k.box(0.06, 0.05, 0.04, '#5a7a90'), 0, -0.02, 0.222));
      for (const x of [-1, 1]) head.add(at(k.box(0.014, 0.014, 0.01, '#14202a'), x * 0.015, -0.035, 0.243));
      const jaw = group(at(k.box(0.16, 0.06, 0.08, '#4a6a80'), 0, 0, 0.03));
      for (const x of [-0.05, 0.05]) jaw.add(at(k.cone(0.024, 0.09, '#f4ecd6', {}, 3), x, 0.06, 0.06));
      jaw.add(at(k.box(0.12, 0.03, 0.04, '#3e5a6e'), 0, -0.035, 0.05));
      at(jaw, 0, -0.1, 0.13);
      head.add(jaw);
      at(head, 0, 1.5, 0.12);
      body.add(head);
      return done({ legL, legR, armL, armR, head, jaw, height: 1.8, hover: 0, kind: 'umano', style: 'schianto' });
    }

    // ─────────── Fungo ambulante: cappello a pois luminosi, lamelle, gambo con faccia ───────────
    case 'fungo': {
      const stem = k.cyl(0.18, 0.24, 0.38, '#e8dcc8', {}, 9);
      body.add(at(stem, 0, 0.22, 0));
      // anello sul gambo e piedini a radice
      body.add(at(k.cyl(0.24, 0.22, 0.05, '#d8c8b0', {}, 9), 0, 0.34, 0));
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2;
        body.add(at(k.cone(0.05, 0.16, '#c8b898', {}, 4), Math.sin(t) * 0.2, 0.04, Math.cos(t) * 0.2, Math.cos(t) * 1.2, 0, -Math.sin(t) * 1.2));
      }
      // venature e crepe scure lungo il gambo (dietro e ai lati, la faccia resta pulita)
      for (let i = 0; i < 4; i++) {
        const t = 1.3 + i * 1.2;
        body.add(at(k.box(0.018, 0.2, 0.02, '#a8987e'), Math.sin(t) * 0.208, 0.2, Math.cos(t) * 0.208, 0.05, t, (i % 2 ? 0.25 : -0.2)));
      }
      // braccine-radice ai lati del gambo con le dita a uncino
      for (const x of [-1, 1]) {
        body.add(at(k.cyl(0.03, 0.045, 0.16, '#c8b898', {}, 5), x * 0.24, 0.22, 0.04, 0, 0, x * 0.9));
        for (const dz of [-0.025, 0.025]) body.add(at(k.cone(0.016, 0.07, '#8a7a60', {}, 4), x * 0.32, 0.17, 0.04 + dz, 0, 0, x * 2.4));
      }
      // funghetto figlio cresciuto su una radice
      body.add(at(k.cyl(0.015, 0.02, 0.06, '#e8dcc8', {}, 5), 0.2, 0.06, -0.14));
      const baby = k.sph(0.04, c, {}, 6);
      baby.scale.set(1, 0.6, 1);
      body.add(at(baby, 0.2, 0.095, -0.14));
      const cap = k.sph(0.42, c, {}, 12);
      cap.scale.set(1, 0.55, 1);
      body.add(at(cap, 0, 0.5, 0));
      // cupola più chiara in cima (luce) e bordo scuro sotto (ombra)
      const capTop = k.sph(0.34, shade(c, 1.18), {}, 10);
      capTop.scale.set(1, 0.5, 1);
      body.add(at(capTop, 0, 0.6, 0));
      body.add(at(k.cyl(0.405, 0.38, 0.05, shade(c, 0.62), {}, 12), 0, 0.455, 0));
      // macchie scure sul bordo del cappello
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2 + 0.9;
        const m = k.sph(0.06, shade(c, 0.7), {}, 6);
        m.scale.set(1, 0.5, 1);
        body.add(at(m, Math.sin(t) * 0.37, 0.56, Math.cos(t) * 0.37, Math.cos(t) * 0.9, 0, -Math.sin(t) * 0.9));
      }
      // lamelle sotto il cappello
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        body.add(at(k.box(0.02, 0.04, 0.3, shade(c, 0.55)), Math.sin(t) * 0.2, 0.42, Math.cos(t) * 0.2, 0, t, 0));
      }
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2 + 0.3;
        const r = i % 2 ? 0.2 : 0.32;
        body.add(at(k.sph(0.05 + (i % 3) * 0.01, a, P(a, 1.8), 6), Math.sin(t) * r, 0.62 + (i % 2 ? 0.06 : 0), Math.cos(t) * r));
      }
      const head = new THREE.Group();
      for (const x of [-1, 1]) head.add(at(k.box(0.05, 0.06, 0.03, '#1a0e1a'), x * 0.07, 0.04, 0), at(k.box(0.025, 0.03, 0.02, a, P(a, 3)), x * 0.07, 0.05, 0.015));
      // sopracciglia arrabbiate e bocca a denti storti
      for (const x of [-1, 1]) head.add(at(k.box(0.07, 0.018, 0.03, '#6a4a5a'), x * 0.07, 0.085, 0.008, 0, 0, x * 0.4));
      head.add(at(k.box(0.12, 0.04, 0.03, '#2a1428'), 0, -0.05, 0));
      for (const x of [-0.035, 0.0, 0.035]) head.add(at(k.cone(0.011, 0.03, '#f4ecd6', {}, 3), x, -0.038, 0.017, Math.PI, 0, 0));
      for (const x of [-1, 1]) head.add(at(k.box(0.035, 0.02, 0.01, '#d89aa8'), x * 0.11, -0.01, -0.025, 0, x * 0.5, 0));
      at(head, 0, 0.24, 0.2);
      body.add(head);
      // spore che girano sopra il cappello
      const spores = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        const r = i % 2 ? 0.48 : 0.35;
        spores.add(at(k.box(0.03, 0.03, 0.03, a, P(a, 2.4)), Math.sin(t) * r, 0.78 + (i % 3) * 0.08, Math.cos(t) * r, t, t, 0));
      }
      spin.push(spores);
      body.add(spores);
      return done({ head, height: 0.85, hover: 0, kind: 'melma', style: 'morso' });
    }

    // ─────────── Falena delle spore: ali larghe con gli occhi disegnati, antenne piumate ───────────
    case 'falena': {
      const torso = k.cyl(0.07, 0.05, 0.36, shade(c, 0.8), {}, 7);
      body.add(at(torso, 0, 0, -0.04, Math.PI / 2, 0, 0));
      for (let i = 0; i < 4; i++) body.add(at(k.cyl(0.075 - i * 0.008, 0.07 - i * 0.008, 0.05, i % 2 ? c : a, i % 2 ? {} : P(a, 0.8), 7), 0, 0, -0.12 - i * 0.06, Math.PI / 2, 0, 0));
      // collare di pelo
      body.add(at(k.sph(0.09, '#d8d0e8', {}, 7), 0, 0.01, 0.1));
      // ciuffi di pelo arruffato sul collare
      for (let i = 0; i < 5; i++) {
        const t = -1.2 + i * 0.6;
        body.add(at(k.cone(0.03, 0.09, i % 2 ? '#d8d0e8' : '#b8b0cc', {}, 4), Math.sin(t) * 0.07, 0.06 + Math.cos(t) * 0.02, 0.07, -0.5, 0, -Math.sin(t) * 0.9));
      }
      // pungiglione in fondo all'addome
      body.add(at(k.cone(0.03, 0.08, shade(c, 0.5), {}, 5), 0, 0, -0.33, -Math.PI / 2, 0, 0));
      // sei zampette sottili ripiegate sotto il torace
      for (const z of [0.08, 0.03, -0.03]) for (const x of [-1, 1]) {
        body.add(at(k.cyl(0.007, 0.007, 0.1, shade(c, 0.45), {}, 3), x * 0.06, -0.06, z, 0, 0, x * 0.9));
        body.add(at(k.cone(0.007, 0.08, shade(c, 0.45), {}, 3), x * 0.1, -0.12, z + 0.01, Math.PI, 0, -x * 0.25));
      }
      const head = new THREE.Group();
      head.add(k.sph(0.07, shade(c, 0.7), {}, 8));
      for (const x of [-1, 1]) {
        head.add(at(k.sph(0.035, '#1a0e2a', { emissive: a, ei: 0.8 }, 6), x * 0.05, 0.01, 0.04));
        // pupilla accesa e sopracciglio peloso aggrottato
        head.add(at(k.sph(0.014, a, P(a, 3.2), 5), x * 0.062, 0.018, 0.066));
        head.add(at(k.box(0.045, 0.012, 0.02, '#d8d0e8'), x * 0.042, 0.052, 0.058, 0, 0, x * 0.45));
        const ant = group(at(k.cyl(0.006, 0.006, 0.18, '#d8d0e8', {}, 3), 0, 0.09, 0));
        for (let i = 0; i < 4; i++) ant.add(at(k.box(0.05, 0.006, 0.01, '#d8d0e8'), x * 0.02, 0.06 + i * 0.03, 0, 0, 0, x * 0.4));
        head.add(at(ant, x * 0.03, 0.05, 0.02, 0.3, 0, x * 0.4));
      }
      const jaw = group(at(k.box(0.03, 0.02, 0.02, '#2a1a2a'), 0, 0, 0.02));
      // mandibole a falce
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.008, 0.04, '#e8e0c0', {}, 3), x * 0.016, -0.018, 0.03, Math.PI, 0, x * 0.5));
      at(jaw, 0, -0.05, 0.05);
      head.add(jaw);
      at(head, 0, 0.02, 0.18);
      body.add(head);
      const wing = (side: number) => {
        const g = new THREE.Group();
        const mk = (pts: [number, number][], col: string, y: number) => {
          const pos: number[] = [];
          for (let i = 1; i < pts.length - 1; i++) pos.push(0, 0, 0, side * pts[i][0], y, pts[i][1], side * pts[i + 1][0], y, pts[i + 1][1]);
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          geo.computeVertexNormals();
          const m = k.mat(col);
          m.side = THREE.DoubleSide;
          const mesh = new THREE.Mesh(geo, m);
          mesh.castShadow = true;
          return mesh;
        };
        g.add(mk([[0, 0], [0.2, 0.22], [0.5, 0.2], [0.58, 0.02], [0.4, -0.08], [0, -0.04]], c, 0));
        g.add(mk([[0, -0.04], [0.32, -0.1], [0.38, -0.28], [0.18, -0.32], [0, -0.16]], shade(c, 0.8), -0.004));
        // gli "occhi" sulle ali e il bordo chiaro
        g.add(at(k.sph(0.06, '#1a0e2a', {}, 7), side * 0.34, 0.012, 0.08), at(k.sph(0.035, a, P(a, 2.2), 6), side * 0.34, 0.02, 0.08));
        g.add(at(k.box(0.5, 0.008, 0.02, '#e8e0f0'), side * 0.3, 0.008, 0.19, 0, side * 0.08, 0));
        // pupilla bianca nell'occhio dell'ala
        g.add(at(k.sph(0.014, '#ffffff', P(a, 1.6), 5), side * 0.34, 0.05, 0.08));
        // nervature scure che partono dalla radice
        for (const [x, z] of [[0.2, 0.21], [0.48, 0.18], [0.56, 0.02], [0.34, -0.2]] as [number, number][]) {
          const len = Math.hypot(x, z) * 0.92;
          g.add(at(k.box(0.01, 0.01, len, shade(c, 0.5)), side * x * 0.46, z < 0 ? -0.004 : 0, z * 0.46, 0, Math.atan2(side * x, z), 0));
        }
        // macchie scure sul bordo
        for (const [x, z] of [[0.55, 0.06], [0.44, 0.2], [0.33, -0.27]] as [number, number][]) {
          const m = k.sph(0.035, shade(c, 0.4), {}, 6);
          m.scale.set(1, 0.2, 1);
          g.add(at(m, side * x, z < 0 ? -0.004 : 0, z));
        }
        // ocello piccolo e coda allungata dell'ala posteriore, con la punta che brilla
        g.add(at(k.sph(0.028, '#1a0e2a', {}, 6), side * 0.22, 0.0, -0.2), at(k.sph(0.015, a, P(a, 2.2), 5), side * 0.22, 0.016, -0.2));
        g.add(at(k.box(0.035, 0.008, 0.18, shade(c, 0.6)), side * 0.2, -0.004, -0.38, 0, side * 0.2, 0));
        g.add(at(k.sph(0.022, a, P(a, 2.2), 5), side * 0.22, -0.004, -0.47));
        return at(g, side * 0.05, 0.03, 0);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      // polvere di spore che le danza attorno
      const dust = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        dust.add(at(k.box(0.025, 0.025, 0.025, a, P(a, 2.4)), Math.sin(t) * 0.5, -0.1 + (i % 3) * 0.12, Math.cos(t) * 0.5, t, t, 0));
      }
      spin.push(dust);
      body.add(dust);
      return done({ head, jaw, wings, height: 0.55, hover: 1.1, kind: 'volante', style: 'morso' });
    }

    // ─────────── Wyrm di Brina: drago serpentino di ghiaccio, ali a cristalli, collo lungo ───────────
    case 'boss-wyrm': {
      const ice = c;
      const iceD = shade(c, 0.7);
      const frost = { emissive: a, ei: 0.5 } as const;
      // corpo lungo a segmenti, con creste di cristallo
      const torso = k.sph(0.4, ice, {}, 11);
      torso.scale.set(0.9, 0.8, 1.35);
      body.add(at(torso, 0, 0.62, 0));
      const belly = k.sph(0.3, '#e8f4ff', {}, 9);
      belly.scale.set(0.9, 0.6, 1.3);
      body.add(at(belly, 0, 0.5, 0.06));
      for (let i = 0; i < 6; i++) body.add(at(k.cone(0.06, 0.24 - Math.abs(i - 2) * 0.03, '#e8fbff', { ...frost, opacity: 0.9 }, 4), 0, 0.98 - Math.abs(i - 2) * 0.04, 0.34 - i * 0.14, -0.3, 0, 0));
      // crepe di brina luminose sui fianchi e cristalli sulle spalle
      for (const x of [-1, 1]) {
        for (let i = 0; i < 3; i++) body.add(at(k.box(0.016, 0.11, 0.022, '#e8fbff', P(a, 1.6)), x * 0.352, 0.66 - i * 0.07, 0.1 - i * 0.06, 0, 0, x * (i % 2 ? 0.6 : -0.5)));
        for (let i = 0; i < 3; i++) body.add(at(k.cone(0.035 - i * 0.006, 0.2 - i * 0.04, '#e8fbff', { ...frost, opacity: 0.9 }, 4), x * (0.12 + i * 0.06), 0.88 - i * 0.05, 0.25, -0.3, 0, -x * (0.5 + i * 0.3)));
      }
      tail(body, 8, 0.2, 0.18, ice, 0, 0.6, -0.5, 1.75);
      // lama di cristallo sulla punta della coda, con due alette
      const tip = wag[wag.length - 1];
      tip.add(at(k.cone(0.06, 0.3, '#e8fbff', { ...frost, opacity: 0.92 }, 4), 0, -0.34, 0, Math.PI, 0, 0));
      for (const x of [-1, 1]) tip.add(at(k.cone(0.03, 0.14, '#e8fbff', { ...frost, opacity: 0.92 }, 4), x * 0.05, -0.2, 0, Math.PI, 0, x * 0.6));
      // collo lungo che si alza, testa con corna di ghiaccio
      const neck = group();
      for (let i = 0; i < 4; i++) {
        neck.add(at(k.sph(0.16 - i * 0.012, i % 2 ? ice : iceD, {}, 8), 0, 0.16 + i * 0.15, 0.08 + i * 0.07));
        // spina di cristallo dietro e placca chiara sulla gola
        neck.add(at(k.cone(0.04, 0.16, '#e8fbff', { ...frost, opacity: 0.9 }, 4), 0, 0.2 + i * 0.15, -0.06 + i * 0.07, -1.0, 0, 0));
        neck.add(at(k.box(0.1 - i * 0.01, 0.07, 0.04, shade(ice, 1.35)), 0, 0.13 + i * 0.15, 0.2 + i * 0.07 - i * 0.012, 0.4, 0, 0));
      }
      at(neck, 0, 0.72, 0.38, 0, 0, 0);
      body.add(neck);
      const head = new THREE.Group();
      const skullW = k.box(0.28, 0.22, 0.36, ice);
      head.add(skullW);
      head.add(at(k.box(0.2, 0.12, 0.26, shade(ice, 1.12)), 0, -0.04, 0.26));
      for (const x of [-1, 1]) {
        head.add(at(k.box(0.06, 0.04, 0.04, '#e8fbff', P(a, 3.2)), x * 0.1, 0.06, 0.18));
        head.add(at(k.cone(0.045, 0.34, '#e8fbff', { ...frost, opacity: 0.92 }, 5), x * 0.1, 0.2, -0.12, -0.9, 0, x * 0.35));
        head.add(at(k.cone(0.03, 0.18, '#e8fbff', { ...frost, opacity: 0.92 }, 4), x * 0.16, 0.08, -0.08, -0.4, 0, x * 0.9));
        // orbita scura, arcata a cresta e narici
        head.add(at(k.box(0.08, 0.06, 0.02, '#0a1a2a'), x * 0.1, 0.06, 0.184));
        head.add(at(k.box(0.11, 0.04, 0.13, iceD), x * 0.1, 0.115, 0.13, -0.2, 0, x * 0.32));
        head.add(at(k.box(0.035, 0.018, 0.02, '#0a1a2a'), x * 0.05, -0.005, 0.395, 0, 0, x * 0.3));
        // denti superiori lungo il muso
        for (let i = 0; i < 4; i++) head.add(at(k.cone(0.014, 0.05 + (i === 0 ? 0.03 : 0), '#ffffff', {}, 3), x * 0.085, -0.115, 0.36 - i * 0.06, Math.PI, 0, 0));
      }
      // corona di ghiaccioli dietro la testa
      for (let i = 0; i < 3; i++) head.add(at(k.cone(0.035, 0.22 - Math.abs(i - 1) * 0.06, '#e8fbff', { ...frost, opacity: 0.92 }, 4), (i - 1) * 0.07, 0.12, -0.17, -1.2, 0, (i - 1) * 0.3));
      const jaw = group(at(k.box(0.18, 0.06, 0.3, iceD), 0, 0, 0.14));
      for (let i = 0; i < 4; i++) for (const x of [-1, 1]) jaw.add(at(k.cone(0.015, 0.06, '#ffffff', {}, 3), x * 0.07, 0.05, 0.06 + i * 0.07));
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.02, 0.1, '#e8fbff', { ...frost, opacity: 0.9 }, 4), x * 0.05, -0.06, 0.12, Math.PI + 0.4, 0, 0));
      at(jaw, 0, -0.12, 0.06);
      head.add(jaw);
      at(head, 0, 1.4, 0.72, 0.2, 0, 0);
      body.add(head);
      // quattro zampe artigliate
      const legs = quadLegs(ice, '#c8e8ff', [
        [-0.28, 0.3],
        [0.28, 0.3],
        [-0.28, -0.32],
        [0.28, -0.32],
      ], 0.42, 0.12);
      // tre artigli di ghiaccio su ogni zampa
      for (const l of legs) for (const x of [-0.04, 0, 0.04]) l.add(at(k.cone(0.018, 0.08, '#ffffff', {}, 4), x, -0.4, 0.14, Math.PI / 2 + 0.3, 0, 0));
      // ali: membrana di ghiaccio sottile con nervature di cristallo
      const wing = (side: number) => {
        const g = new THREE.Group();
        const pts: [number, number][] = [[0, 0.1], [0.5, 0.5], [1.0, 0.36], [0.9, -0.1], [0.62, -0.2], [0.3, -0.14], [0.05, -0.1]];
        const pos: number[] = [];
        for (let i = 1; i < pts.length - 1; i++) pos.push(0, 0, 0, side * pts[i][0], pts[i][1], -0.05 * i, side * pts[i + 1][0], pts[i + 1][1], -0.05 * (i + 1));
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.computeVertexNormals();
        const mem = k.mat('#bfe8ff', { opacity: 0.6, emissive: a, ei: 0.35 });
        mem.side = THREE.DoubleSide;
        g.add(new THREE.Mesh(geo, mem));
        for (let i = 1; i < 5; i++) {
          const [x, y] = pts[i];
          const len = Math.hypot(x, y);
          g.add(at(k.cyl(0.02, 0.012, len, '#e8fbff', frost, 4), side * x * 0.5, y * 0.5, -0.05 * i * 0.5, 0, 0, -Math.atan2(side * x, y)));
          // uncino di cristallo in punta a ogni dito dell'ala
          if (i < 4) g.add(at(k.cone(0.022, 0.12, '#ffffff', frost, 4), side * x, y, -0.05 * i, 0, 0, -Math.atan2(side * x, y)));
        }
        return at(g, side * 0.22, 0.9, 0.1);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      // fiocchi di neve che gli girano attorno
      const snow = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2;
        snow.add(at(k.box(0.05, 0.05, 0.05, '#ffffff', { emissive: '#bfe8ff', ei: 1.4 }), Math.sin(t) * 0.95, 0.4 + (i % 4) * 0.25, Math.cos(t) * 0.95));
        // secondo giro più largo di schegge di ghiaccio che brillano
        if (i % 2) snow.add(at(k.cone(0.03, 0.1, '#e8fbff', P(a, 1.8), 4), Math.sin(t + 0.4) * 1.25, 0.7 + (i % 3) * 0.3, Math.cos(t + 0.4) * 1.25, t, 0, t));
      }
      spin.push(snow);
      body.add(snow);
      body.scale.setScalar(2.1);
      return done({ head, jaw, wings, extraLegs: legs, height: 2.8, hover: 0, kind: 'quadrupede', style: 'morso' });
    }

    // ─────────── Madre delle Spore: fungo gigantesco con un volto, radici-braccia, spore che piovono ───────────
    case 'boss-spore': {
      const stem = '#e0d0c0';
      /** incolla i pezzi di un gruppo direttamente nel genitore, così si fondono in un'unica mesh */
      const flat = (parent: THREE.Object3D, g: THREE.Object3D) => {
        parent.add(g);
        parent.updateMatrixWorld(true);
        for (const ch of [...g.children]) parent.attach(ch);
        parent.remove(g);
      };
      const legL = group(at(k.cyl(0.12, 0.16, 0.42, '#8a7a68', {}, 6), 0, -0.2, 0), at(k.cone(0.1, 0.2, '#6a5a48', {}, 5), 0, -0.44, 0.05, Math.PI, 0, 0));
      // dita di radice che si aggrappano al suolo
      legL.add(at(k.cone(0.045, 0.2, '#5a4a38', {}, 4), 0, -0.43, 0.15, Math.PI / 2 + 0.35, 0, 0));
      for (const x of [-1, 1]) legL.add(at(k.cone(0.035, 0.16, '#5a4a38', {}, 4), x * 0.12, -0.43, 0.03, 0.2, 0, x * (Math.PI / 2 + 0.35)));
      const legR = legL.clone(true);
      at(legL, -0.24, 0.46, 0);
      at(legR, 0.24, 0.46, 0);
      body.add(legL, legR);
      const trunk = k.cyl(0.32, 0.42, 0.7, stem, {}, 10);
      body.add(at(trunk, 0, 0.8, 0));
      // volto scavato nel gambo
      for (const x of [-1, 1]) {
        body.add(at(k.box(0.12, 0.1, 0.04, '#1a0e1a'), x * 0.12, 0.98, 0.33));
        body.add(at(k.box(0.06, 0.05, 0.03, a, P(a, 3.2)), x * 0.12, 0.98, 0.35));
        body.add(at(k.box(0.025, 0.022, 0.012, '#ffffff', P(a, 4.5)), x * 0.12, 0.98, 0.368));
        // arcate di corteccia aggrottate sopra gli occhi
        body.add(at(k.box(0.17, 0.045, 0.06, '#6a5a48'), x * 0.12, 1.065, 0.335, 0.2, 0, x * 0.35));
      }
      // vene luminose e crepe che corrono sul gambo (dietro e ai lati del volto)
      for (let i = 0; i < 5; i++) {
        const t = 1.0 + i * 1.07;
        const r = 0.385 - (i % 2) * 0.03;
        body.add(at(k.box(0.024, 0.26, 0.022, i % 2 ? '#a89880' : a, i % 2 ? {} : P(a, 1.6)), Math.sin(t) * r, 0.72 + (i % 2) * 0.16, Math.cos(t) * r, 0.08, t, i % 2 ? 0.35 : -0.25));
      }
      // funghetti che le crescono addosso, con il puntino che brilla
      const shroom = (sz: number) => {
        const cp = k.sph(sz, c, {}, 6);
        cp.scale.set(1, 0.55, 1);
        return group(at(k.cyl(sz * 0.3, sz * 0.4, sz * 1.4, '#e8dcc8', {}, 5), 0, sz * 0.7, 0), at(cp, 0, sz * 1.4, 0), at(k.sph(sz * 0.28, a, P(a, 2), 4), 0, sz * 1.62, 0));
      };
      for (const [t, y, sz] of [[1.9, 0.68, 0.08], [-2.3, 0.92, 0.07], [3.0, 0.6, 0.09], [-1.6, 0.62, 0.06]]) {
        const r = 0.42 - ((y - 0.45) / 0.7) * 0.1 - 0.01;
        flat(body, at(shroom(sz), Math.sin(t) * r, y, Math.cos(t) * r, 0, t - Math.PI / 2, -1.07));
      }
      const head = new THREE.Group();
      at(head, 0, 1.0, 0.3);
      body.add(head);
      const jaw = group(at(k.box(0.26, 0.1, 0.05, '#1a0e1a'), 0, 0, 0));
      for (let i = 0; i < 5; i++) jaw.add(at(k.cone(0.018, 0.06, '#e8e0c0', {}, 3), -0.1 + i * 0.05, 0.06, 0.01, Math.PI, 0, 0));
      // zanne di legno che salgono dalla mandibola
      for (const x of [-1, 1]) jaw.add(at(k.cone(0.024, 0.12, '#d8ccb0', {}, 4), x * 0.12, -0.0, 0.03, 0, 0, -x * 0.2));
      at(jaw, 0, 0.76, 0.34);
      body.add(jaw);
      // cappello enorme a pois luminosi, lamelle, frangia che penzola
      const cap = k.sph(0.82, c, {}, 14);
      cap.scale.set(1, 0.48, 1);
      body.add(at(cap, 0, 1.32, 0));
      // cupola chiara in cima, bordo d'ombra sotto e verruche sul cappello
      const capTop = k.sph(0.66, shade(c, 1.16), {}, 12);
      capTop.scale.set(1, 0.48, 1);
      body.add(at(capTop, 0, 1.46, 0));
      body.add(at(k.cyl(0.77, 0.73, 0.06, shade(c, 0.55), {}, 14), 0, 1.2, 0));
      for (let i = 0; i < 7; i++) {
        const t = (i / 7) * Math.PI * 2 + 0.5;
        const m = k.sph(0.11, shade(c, 0.68), {}, 6);
        m.scale.set(1, 0.45, 1);
        body.add(at(m, Math.sin(t) * 0.74, 1.4, Math.cos(t) * 0.74, Math.cos(t) * 0.9, 0, -Math.sin(t) * 0.9));
      }
      for (let i = 0; i < 18; i++) {
        const t = (i / 18) * Math.PI * 2;
        body.add(at(k.box(0.03, 0.06, 0.55, shade(c, 0.5)), Math.sin(t) * 0.38, 1.18, Math.cos(t) * 0.38, 0, t, 0));
      }
      for (let i = 0; i < 14; i++) {
        const t = (i / 14) * Math.PI * 2 + 0.2;
        const r = i % 2 ? 0.42 : 0.66;
        body.add(at(k.sph(0.07 + (i % 3) * 0.02, a, P(a, 1.8), 6), Math.sin(t) * r, 1.52 + (i % 2 ? 0.1 : 0) - r * 0.1, Math.cos(t) * r));
      }
      rags(body, 8, 1.3, 0.3, shade(c, 0.7), 0, 1.16, 0.62);
      // braccia di radici con le dita a spirale
      const arm = (side: number) => {
        const g = group(at(k.cyl(0.08, 0.11, 0.4, '#7a6a58', {}, 6), 0, -0.2, 0), at(k.cyl(0.06, 0.08, 0.36, '#6a5a48', {}, 6), 0, -0.52, 0.06));
        for (let i = 0; i < 4; i++) g.add(at(k.cone(0.025, 0.2, '#5a4a38', {}, 4), (i - 1.5) * 0.04, -0.76, 0.1, Math.PI + 0.3, 0, (i - 1.5) * 0.3));
        g.add(at(k.sph(0.06, a, P(a, 2), 6), 0, -0.4, 0.1));
        // spine sul lato esterno e un funghetto sulla spalla
        for (let i = 0; i < 3; i++) g.add(at(k.cone(0.03, 0.12, '#4a3a28', {}, 4), side * 0.085, -0.12 - i * 0.16, 0.02, 0, 0, -side * 1.2));
        flat(g, at(shroom(0.06), side * 0.07, -0.06, -0.02, 0, side > 0 ? 0 : Math.PI, -1.07));
        return at(g, side * 0.5, 1.02, 0.06);
      };
      const armL = arm(-1);
      const armR = arm(1);
      body.add(armL, armR);
      // nube di spore che le gira attorno
      const spores = new THREE.Group();
      for (let i = 0; i < 10; i++) {
        const t = (i / 10) * Math.PI * 2;
        spores.add(at(k.box(0.05, 0.05, 0.05, a, P(a, 2.6)), Math.sin(t) * 1.05, 0.5 + (i % 5) * 0.28, Math.cos(t) * 1.05));
        // secondo anello di spore più minute, più largo e sfalsato
        if (i % 2) spores.add(at(k.box(0.035, 0.035, 0.035, a, P(a, 2.2)), Math.sin(t + 0.3) * 1.35, 0.9 + (i % 3) * 0.3, Math.cos(t + 0.3) * 1.35, t, t, 0));
      }
      spin.push(spores);
      body.add(spores);
      body.scale.setScalar(1.75);
      return done({ legL, legR, armL, armR, head, jaw, height: 3.0, hover: 0, kind: 'umano', style: 'schianto' });
    }
  }
}

// ───────────────────────── evocazioni ─────────────────────────

function buildSummonRaw(kind: string): Rig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  if (kind === 'torretta') {
    body.add(at(k.cyl(0.32, 0.38, 0.25, '#5d6d7e', { metal: 0.5, rough: 0.4 }), 0, 0.12, 0));
    const head = group(at(k.box(0.36, 0.26, 0.36, '#e9c46a'), 0, 0, 0), at(k.cyl(0.06, 0.06, 0.4, '#264653'), 0, 0, 0.28, Math.PI / 2, 0, 0), at(k.sph(0.05, '#00f5d4', { emissive: '#00f5d4', ei: 1.5 }, 6), 0, 0.15, 0.1));
    at(head, 0, 0.42, 0);
    body.add(head);
    return { root, body, head, mats: k.mats, height: 0.6, hover: 0, kind: 'torretta' };
  }
  if (kind === 'scheletro') {
    const r = buildEnemyRaw({ id: 'alleato', name: '', ai: 'mischia', hp: 1, atk: 1, def: 0, spd: 1, rate: 1, range: 1, radius: 0.3, coins: 0, from: 1, weight: 0, color: '#d9c8ff', accent: '#9b5de5', shape: 'scheletro' });
    for (const m of r.mats)
      if (m.emissive.getHex() === 0) {
        m.emissive.set('#3c1f66');
        m.userData.baseEmissive = m.emissive.clone();
      }
    return r;
  }
  const feroce = kind === 'lupo-feroce';
  const c = feroce ? '#3a3a46' : '#9aa5b1';
  const torso = k.sph(0.26, c, {}, 9);
  torso.scale.set(0.8, 0.8, 1.5);
  body.add(at(torso, 0, 0.42, 0));
  const head = group(k.sph(0.17, c, {}, 8));
  head.add(at(k.cone(0.09, 0.2, c, {}, 5), 0, -0.03, 0.18, Math.PI / 2, 0, 0));
  head.add(at(k.cone(0.05, 0.14, c, {}, 4), -0.09, 0.17, -0.02), at(k.cone(0.05, 0.14, c, {}, 4), 0.09, 0.17, -0.02));
  const ec = feroce ? '#ff3355' : '#7cf7ff';
  head.add(at(k.sph(0.03, ec, { emissive: ec, ei: 2 }, 5), -0.07, 0.04, 0.14), at(k.sph(0.03, ec, { emissive: ec, ei: 2 }, 5), 0.07, 0.04, 0.14));
  at(head, 0, 0.6, 0.38);
  body.add(head);
  body.add(at(k.cone(0.06, 0.4, c, {}, 5), 0, 0.5, -0.45, -1.1, 0, 0));
  const legs: THREE.Object3D[] = [];
  for (const [x, z] of [
    [-0.12, 0.22],
    [0.12, 0.22],
    [-0.12, -0.22],
    [0.12, -0.22],
  ]) {
    const l = group(at(k.box(0.08, 0.3, 0.08, c), 0, -0.15, 0));
    at(l, x, 0.3, z);
    legs.push(l);
    body.add(l);
  }
  if (feroce) body.scale.setScalar(1.25);
  return { root, body, head, extraLegs: legs, mats: k.mats, height: 0.8, hover: 0, kind: 'quadrupede' };
}

/** Stato del movimento di un modello tra un fotogramma e l'altro (molle, fase del passo). */
interface MotionState {
  lt: number;
  dt: number;
  /** fase del passo (radianti), avanza con la strada fatta */
  ph: number;
  /** 0 fermo → 1 in cammino, morbido */
  mv: number;
  /** 0 camminata → 1 corsa */
  stride: number;
  lean: number;
  leanV: number;
  /** ritardo dopo una curva (mantelli, code, inclinazione) */
  turn: number;
  turnV: number;
  yaw: number;
  px: number;
  pz: number;
  wasMoving: boolean;
  /** secondi di smorfia di dolore rimasti */
  pain: number;
  hop: number;
  sq: number;
  sqV: number;
}

/** Peso del modello: dalla taglia, il martello pesa di più, chi vola è leggero. */
function massOf(rig: Rig): number {
  if (rig.mass) return rig.mass;
  let m = rig.kind === 'volante' || rig.kind === 'fantasma' ? 0.6 : Math.min(3, Math.max(0.6, rig.height / 1.3));
  if (rig.style === 'schianto') m *= 1.25;
  return (rig.mass = m);
}

/** Molla a passo fisso (1/120 s): si comporta uguale a 30 o a 120 fps. */
function springStep(x: number, v: number, target: number, k: number, c: number, dt: number): [number, number] {
  const n = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    v += (k * (target - x) - c * v) * h;
    x += v * h;
  }
  return [x, v];
}

function motionState(rig: Rig, t: number, moving: boolean, speed: number): MotionState {
  const ud = rig.body.userData as { ms?: MotionState };
  const r = rig.root;
  let s = ud.ms;
  if (!s) s = ud.ms = { lt: t, dt: 0, ph: 0, mv: moving ? 1 : 0, stride: 0, lean: 0, leanV: 0, turn: 0, turnV: 0, yaw: r.rotation.y, px: r.position.x, pz: r.position.z, wasMoving: moving, pain: 0, hop: 0, sq: 0, sqV: 0 };
  const dt = Math.min(0.05, Math.max(0, t - s.lt));
  s.lt = t;
  s.dt = dt;
  const mass = massOf(rig);
  // velocità vera (dalla posizione); dove il modello non si sposta (anteprime) si usa quella nominale
  const moved = Math.hypot(r.position.x - s.px, r.position.z - s.pz);
  s.px = r.position.x;
  s.pz = r.position.z;
  const real = dt > 0 && moved < 1.5 ? moved / dt : 0;
  const v = moving ? (real > 0.2 ? real : 3.2 * speed) : 0;
  // chi pesa accelera e frena piano, chi è leggero scatta (avvicinamento esponenziale, non dipende dagli fps)
  const lam = 11 / mass;
  s.mv += ((moving ? 1 : 0) - s.mv) * (1 - Math.exp(-lam * dt));
  s.stride += (Math.min(1, v / 6) - s.stride) * (1 - Math.exp(-6 * dt));
  // un ciclo (due passi) ogni ~1.6 altezze di strada: il piede resta dove tocca
  const cycle = Math.max(0.9, rig.height * 1.6);
  const vEff = moving ? v : 3.2 * speed * s.mv;
  s.ph += (vEff / cycle) * Math.PI * 2 * dt;
  if (s.ph > 1e4) s.ph -= Math.PI * 2 * 1000;
  // frenata: il busto va avanti per inerzia e poi si assesta oltre la posa
  if (s.wasMoving && !moving) s.leanV += 1.6 / Math.sqrt(mass);
  // partenza: un attimo indietro, poi in avanti
  if (!s.wasMoving && moving) s.leanV -= 0.7 / Math.sqrt(mass);
  s.wasMoving = moving;
  [s.lean, s.leanV] = springStep(s.lean, s.leanV, s.mv * (0.06 + 0.07 * s.stride), 150 / mass, 11 / Math.sqrt(mass), dt);
  // curva: mantelli e code restano indietro, il corpo si inclina verso l'interno
  let dy = r.rotation.y - s.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  s.yaw = r.rotation.y;
  const yawRate = dt > 0 ? Math.max(-12, Math.min(12, dy / dt)) : 0;
  [s.turn, s.turnV] = springStep(s.turn, s.turnV, yawRate * 0.022, 90, 9, dt);
  s.turn = Math.max(-0.35, Math.min(0.35, s.turn));
  return s;
}

/** Schiacciamento all'atterraggio: positivo per un attimo quando si tocca terra dopo un salto. */
function landing(s: MotionState, hop: number, dt: number): number {
  const fall = dt > 0 ? (s.hop - hop) / dt : 0;
  if (s.hop > 0.03 && hop <= 0.005 && fall > 0) s.sqV += Math.min(3, fall * 1.1);
  s.hop = hop;
  [s.sq, s.sqV] = springStep(s.sq, s.sqV, 0, 260, 13, dt);
  return Math.max(-0.08, Math.min(0.2, s.sq));
}

type Base = { px: number; py: number; pz: number; rx: number; ry: number; rz: number; s: number };
/** posa di riposo, salvata la prima volta che il modello viene animato */
function base(o: THREE.Object3D): Base {
  return (o.userData.b ??= { px: o.position.x, py: o.position.y, pz: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x }) as Base;
}

/**
 * Aggiorna la posa del modello: respiro, camminata, attacco (diverso per arma o mostro),
 * incantesimo, contraccolpo quando viene colpito, mantelli e code, luci che pulsano.
 */
/**
 * `castPose` e `charge` guidano le abilità: charge va da 0 a 1 mentre l'eroe si carica
 * (-1 se non sta caricando); dopo il rilascio castAnim conta i secondi del movimento che segue.
 */
export function animateRig(rig: Rig, t: number, moving: boolean, atkAnim: number, castAnim: number, speed = 1, hit = 0, combo = 1, castPose: string | null = null, charge = -1, tell = -1) {
  // il colpo finale della combo dura di più; il martello è più lento perché pesa
  const style = rig.style ?? 'fendente';
  const heavy = style === 'schianto';
  const atkLen = (combo === 3 ? 0.6 : 0.42) * (heavy ? 1.12 : 1);
  const ms = motionState(rig, t, moving, speed);
  const dt = ms.dt;
  // il passo segue la strada fatta davvero (piedi che non scivolano); mv sale e scende morbido
  const mv = ms.mv;
  const walk = Math.sin(ms.ph) * mv;
  const stride = ms.stride;
  const ap = atkAnim < atkLen ? atkAnim / atkLen : 1;
  // Il danno arriva quando premi: la carica è un guizzo di pochi fotogrammi, poi il colpo
  // parte di scatto e la posa torna a riposo con calma (follow-through).
  const windup = heavy ? 0.18 : 0.12;
  const strikeLen = 0.24;
  const { antic, atk, snap } = swing(ap, windup, strikeLen);
  // env: quanto la posa d'attacco pesa sulla posa di riposo (sale subito, scende piano)
  const env = ap >= 1 ? 0 : ap < windup ? easeInOutSine(ap / windup) : ap < windup + strikeLen ? 1 : 1 - easeInOutSine((ap - windup - strikeLen) / (1 - windup - strikeLen));
  // sw: avanzamento della traiettoria dell'arma, da inizio a fine colpo
  const sw = ap < windup ? 0 : ap < windup + strikeLen ? easeOutQuad((ap - windup) / strikeLen) : 1;
  /** valore che va da `a` (carica) a `b` (fine colpo) e poi torna a riposo */
  const arc = (a: number, b: number) => env * (a + (b - a) * sw);
  // salto dei colpi finali: sale durante la carica, atterra col colpo
  const jump = (h: number, until = 0.5) => (ap < until ? Math.sin((ap / until) * Math.PI) * h : 0);
  const cp = castAnim / 0.4;
  // incantesimo: le braccia scattano in alto con un rimbalzo, poi si abbassano piano
  const cast = castPose || charge >= 0 ? 0 : cp < 1 ? (cp < 0.22 ? backOut(cp / 0.22, 1.4) : 1 - easeInOutSine((cp - 0.22) / 0.78)) : 0;
  const breath = Math.sin(t * 2.4);
  // scatto all'indietro e piccolo rimbalzo oltre la posa di riposo
  const recoil = hit > 0 ? recoilCurve(1 - hit / 0.15) : 0;
  // il colpo resta in faccia un po' più del contraccolpo: abbastanza da leggerlo
  if (hit > 0) ms.pain = 0.5;
  else ms.pain = Math.max(0, ms.pain - ms.dt);
  const hurt = ms.pain > 0 ? Math.min(1, ms.pain / 0.15) : 0;
  if (rig.pain) rig.pain.visible = ms.pain > 0;
  // tempo trascorso dall'ultimo fotogramma di questo modello (per le molle)
  const ud = rig.body.userData as { cape?: number; capeV?: number };

  // gamba avanti dritta, quella dietro spinge: l'ampiezza cresce con la velocità (camminata → corsa)
  const legAmp = 0.5 + 0.28 * stride;
  if (rig.legL) rig.legL.rotation.x = walk * legAmp;
  if (rig.legR) rig.legR.rotation.x = -walk * legAmp;

  // braccia: oscillano camminando, a riposo si muovono col respiro
  // le braccia seguono le gambe in ritardo (overlap) e si allargano un po' correndo
  const armWalk = Math.sin(ms.ph - 0.35) * mv * (0.4 + 0.25 * stride);
  const still = 1 - mv;
  let lx = -armWalk - cast * 2.3 + ms.lean * 1.2;
  let rx = armWalk - cast * 2.3 + ms.lean * 1.2;
  let lz = still * (0.06 + breath * 0.035) + mv * 0.05 * stride + cast * 0.35;
  let rz = -still * (0.06 + breath * 0.035) - mv * 0.05 * stride - cast * 0.35;
  // busto in avanti correndo; fermandosi oscilla (molla), girandosi si inclina nella curva
  let lean = -cast * 0.12 + ms.lean;
  // spalle che ruotano contro le anche a ogni passo
  let twist = rig.kind === 'umano' ? Math.sin(ms.ph) * mv * 0.09 : 0;
  let push = 0;
  let hop = cast > 0 ? Math.max(0, cast) * 0.06 : 0;
  let side = 0;
  let roll = 0;
  let headLunge = 0;
  let headShake = 0;
  let jawOpen = 0;
  // gambe in affondo: il piede avanti si piega quando il colpo arriva
  let stance = 0;
  if (ap < 1) {
    switch (style) {
      case 'fendente': {
        if (combo === 3) {
          // giravolta completa con la lama tesa, con un saltello e un passo avanti
          const e = ap < 0.08 ? 0 : easeOutCubic((ap - 0.08) / 0.62);
          rx += arc(-1.2, -1.5);
          rz += arc(-0.2, -1.2);
          lx += arc(-0.4, -0.9);
          twist = ap < 0.08 ? -(ap / 0.08) * 0.4 : -0.4 + e * (Math.PI * 2 + 0.4);
          hop = jump(0.22, 0.6);
          push = env * 0.24;
          lean = env * 0.22;
          stance = env;
        } else if (combo === 2) {
          // rovescio orizzontale: la lama passa da sinistra a destra davanti al petto
          rx += arc(-1.5, -1.3);
          rz += arc(1.3, -1.2);
          lx += arc(-0.3, 0.3);
          twist = arc(0.55, -0.65);
          side = arc(-0.06, 0.08);
          lean = env * 0.12;
          push = env * 0.08;
        } else {
          // fendente dall'alto in diagonale: dalla spalla destra al fianco sinistro
          rx += arc(-2.1, 0.55);
          rz += arc(-0.35, 0.45);
          lx += arc(0.2, -0.4);
          twist = arc(-0.35, 0.45);
          lean = arc(-0.08, 0.2);
          push = env * 0.1;
          stance = env * 0.6;
        }
        break;
      }
      case 'affondo': {
        // la lancia arretra appena e poi si distende tutta in avanti
        const reach = combo === 3 ? 0.55 : combo === 2 ? 0.34 : 0.26;
        rx += arc(-0.7, -1.65);
        lx += arc(-0.5, -1.2);
        rz += combo === 2 ? arc(0.4, -0.2) : 0;
        push = arc(-0.1, reach);
        lean = arc(-0.12, combo === 3 ? 0.5 : 0.32);
        twist = combo === 2 ? arc(-0.4, 0.45) : combo === 3 ? arc(0.3, -0.25) : arc(0.2, -0.15);
        hop = combo === 3 ? jump(0.32, 0.55) : 0;
        stance = env;
        break;
      }
      case 'tiro': {
        // tende l'arco (il braccio destro tira la corda) e lo rilascia con uno scatto
        const draw = ap < windup + strikeLen * 0.6 ? 1 : 0;
        lx += env * -1.6;
        rx += env * (draw ? -1.35 : -1.05);
        rz += env * (draw ? 0.75 : 0.2);
        lean = -snap * 0.12 + env * 0.04;
        twist = env * 0.35;
        if (combo === 2) side = arc(0, 0.14) * (1 - sw * 0.3);
        if (combo === 3) {
          // salto all'indietro e tre frecce a ventaglio
          hop = jump(0.3, 0.6);
          push = arc(0, -0.25);
          lean = -env * 0.2;
          lx += env * -0.3;
          rx += env * -0.3;
        }
        break;
      }
      case 'incanto': {
        if (combo === 3) {
          // alza entrambe le braccia, poi le spinge avanti: un'esplosione di luce
          rx += arc(-2.4, -1.3);
          lx += arc(-2.4, -1.3);
          lz += arc(0.6, 0.1);
          rz += arc(-0.6, -0.1);
          lean = arc(-0.25, 0.22);
          hop = jump(0.18, 0.5);
          push = env * 0.1;
        } else if (combo === 2) {
          // il bastone disegna un arco orizzontale
          rx += arc(-1.4, -1.6);
          rz += arc(0.9, -0.9);
          lx += env * -0.6;
          twist = arc(0.45, -0.5);
          lean = env * 0.08;
        } else {
          // punta il bastone avanti di scatto
          rx += arc(-1.0, -2.0);
          lx += arc(-0.4, -0.9);
          lean = arc(-0.12, 0.14);
          push = env * 0.06;
        }
        break;
      }
      case 'schianto': {
        if (combo === 2) {
          // colpo di lato a due mani: tutto il corpo gira con l'arma
          rx += arc(-1.3, -1.1);
          lx += arc(-1.1, -0.9);
          rz += arc(1.1, -1.0);
          twist = arc(0.8, -0.7);
          lean = env * 0.16;
          side = arc(-0.08, 0.08);
          stance = env * 0.7;
        } else {
          // dall'alto, con tutto il peso; il finale salta e schianta il suolo
          const big = combo === 3;
          rx += arc(-2.6, big ? 0.7 : 0.45);
          lx += arc(-2.4, big ? 0.6 : 0.35);
          lean = arc(-0.2, big ? 0.42 : 0.3);
          push = env * (big ? 0.2 : 0.12);
          hop = big ? jump(0.4, windup + strikeLen) : jump(0.06, windup + strikeLen);
          stance = env;
        }
        break;
      }
      case 'morso': {
        if (combo === 2) {
          // morde e scuote la testa
          headLunge = env * 0.9 - antic * 0.5;
          jawOpen = Math.max(env, antic);
          headShake = env * Math.sin(ap * 40) * 0.35;
          lean = env * 0.2;
          push = env * 0.14;
        } else {
          // la testa arretra a bocca aperta, poi scatta (il finale è un balzo)
          headLunge = atk - antic * 0.6;
          jawOpen = Math.max(atk, antic);
          lean = atk * 0.25;
          push = atk * (combo === 3 ? 0.4 : 0.18);
          hop = combo === 3 ? jump(0.3, 0.55) : 0;
        }
        break;
      }
      case 'artiglio': {
        // due graffi incrociati; il finale li fa insieme con una piroetta
        const r = combo === 2 ? 0 : 1;
        const both = combo === 3;
        if (r || both) {
          rx += arc(-2.0, 0.2);
          rz += arc(-0.5, 0.6);
        }
        if (!r || both) {
          lx += arc(-2.0, 0.2);
          lz += arc(0.5, -0.6);
        }
        twist = both ? (ap < 0.08 ? 0 : easeOutCubic((ap - 0.08) / 0.6) * Math.PI * 2) : arc(r ? -0.4 : 0.4, r ? 0.45 : -0.45);
        lean = env * 0.22;
        push = env * (both ? 0.25 : 0.12);
        hop = both ? jump(0.2, 0.55) : 0;
        roll = both ? 0 : arc(r ? 0.08 : -0.08, r ? -0.1 : 0.1);
        break;
      }
    }
  }
  // ── abilità: carica lenta e leggibile, poi il rilascio di scatto e un ritorno morbido ──
  /** schiacciato (<0) o allungato (>0) per la carica, a volume costante */
  let castSq = 0;
  const REL = 0.55;
  if (charge >= 0 || (castPose && castAnim < REL)) {
    const c = charge >= 0 ? clamp01(charge) : 1;
    const r = charge >= 0 ? -1 : castAnim / REL;
    // rel: 1 appena rilasciato, poi scende piano a 0 (follow-through)
    const rel = r < 0 ? 0 : 1 - easeInOutSine(r);
    // tremito che cresce verso la fine della carica: l'energia sta per esplodere
    const quiver = charge >= 0 ? Math.sin(t * 70) * c * c * 0.05 : 0;
    const k = (a: number, b: number) => clamp01((c - a) / (b - a));
    switch (castPose) {
      case 'schianto': {
        if (r < 0) {
          // 1) si china a prendere l'incudine  2) la solleva sopra la testa  3) salta  4) ricade
          const grab = easeInOutSine(k(0, 0.22));
          const lift = backOut(k(0.22, 0.55), 1.2);
          const air = k(0.6, 1);
          lx = rx = -0.5 * grab * (1 - lift) - 3.05 * lift + quiver;
          lz = 0.25 * lift;
          rz = -0.25 * lift;
          lean = 0.45 * grab * (1 - lift) - 0.3 * lift + 0.2 * easeInQuad(air);
          stance = grab * (1 - lift);
          castSq = -0.16 * grab * (1 - lift) + 0.1 * lift * (1 - air) - (c > 0.5 && c < 0.6 ? 0.08 : 0);
          // sale veloce e ricade accelerando: tocca terra proprio al rilascio
          hop = air < 0.55 ? easeOutQuad(air / 0.55) * 0.8 : (1 - easeInQuad((air - 0.55) / 0.45)) * 0.8;
          twist = -0.15 * lift;
        } else {
          // schianto: braccia giù di colpo davanti, corpo piegato e schiacciato, poi si rialza
          lx = rx = -0.85 * rel - 0.1;
          lz = 0.15 * rel;
          rz = -0.15 * rel;
          lean = 0.55 * rel;
          stance = rel;
          castSq = -0.22 * (r < 0.25 ? 1 - r / 0.25 : 0) + 0.04 * Math.sin(clamp01(r) * Math.PI) * (r > 0.25 ? 1 : 0);
          hop = 0;
        }
        break;
      }
      case 'tiro': {
        if (r < 0) {
          // tende l'arco: un braccio avanti, l'altro tira indietro fino alla guancia
          const draw = easeInOutSine(k(0, 0.8));
          lx = -1.55 * draw + quiver;
          rx = -1.5 * draw;
          rz = -0.5 * draw;
          twist = -0.55 * draw;
          lean = -0.1 * draw;
          stance = draw * 0.8;
          castSq = -0.06 * draw;
        } else {
          // scocca: il busto scatta in avanti, la mano vola indietro per il rinculo
          lx = -1.5 * rel;
          rx = -0.9 * rel;
          rz = 0.4 * rel;
          twist = 0.3 * rel;
          lean = -0.18 * rel;
          push = -0.12 * rel;
          stance = rel * 0.7;
          castSq = 0.06 * rel;
        }
        break;
      }
      case 'invoca': {
        if (r < 0) {
          // braccia lente al cielo, il corpo si solleva e galleggia
          const up = easeInOutSine(k(0, 0.75));
          lx = rx = -2.9 * up + quiver;
          lz = 0.55 * up;
          rz = -0.55 * up;
          lean = -0.22 * up;
          hop = 0.28 * easeInOutSine(k(0.2, 1)) + Math.sin(t * 5) * 0.03 * up;
          castSq = 0.06 * up;
          twist = Math.sin(t * 3) * 0.06 * up;
        } else {
          // spinge l'incantesimo in avanti con tutte e due le mani
          lx = rx = -1.65 * rel;
          lz = 0.2 * rel;
          rz = -0.2 * rel;
          lean = 0.28 * rel;
          push = 0.16 * rel;
          hop = 0.28 * (1 - easeOutQuad(clamp01(r * 2.5)));
          stance = rel * 0.8;
          castSq = r < 0.2 ? 0.1 * (1 - r / 0.2) : 0;
        }
        break;
      }
      case 'scatto': {
        if (r < 0) {
          // si comprime come una molla, braccia indietro
          const crouch = easeInOutSine(k(0, 0.7));
          lx = rx = 0.95 * crouch;
          lean = 0.6 * crouch;
          stance = crouch;
          castSq = -0.2 * crouch + quiver * 0.5;
          hop = -0.08 * crouch;
        } else {
          castSq = 0.1 * rel;
          lean = 0.3 * rel;
        }
        break;
      }
      case 'soffio': {
        if (r < 0) {
          // prende fiato: petto in fuori, testa e busto all'indietro
          const inhale = easeInOutSine(k(0, 0.85));
          lean = -0.4 * inhale;
          lx = rx = -0.6 * inhale;
          lz = 0.9 * inhale;
          rz = -0.9 * inhale;
          castSq = 0.09 * inhale + quiver * 0.4;
        } else {
          lean = 0.35 * rel;
          push = 0.12 * rel;
          lx = rx = -0.4 * rel;
          castSq = -0.08 * rel;
        }
        break;
      }
      case 'ruggito': {
        if (r < 0) {
          // si raccoglie, pugni stretti al petto
          const hunch = easeInOutSine(k(0, 0.8));
          lean = 0.45 * hunch;
          lx = rx = -0.5 * hunch;
          lz = -0.35 * hunch;
          rz = 0.35 * hunch;
          stance = hunch * 0.6;
          castSq = -0.14 * hunch + quiver * 0.6;
        } else {
          // esplode verso il cielo a braccia larghe
          lean = -0.35 * rel;
          lx = rx = -1.9 * rel;
          lz = 1.2 * rel;
          rz = -1.2 * rel;
          hop = 0.2 * Math.sin(clamp01(r * 2) * Math.PI);
          castSq = 0.12 * rel;
          headShake = Math.sin(t * 45) * 0.12 * rel;
        }
        break;
      }
      case 'lancio': {
        if (r < 0) {
          // il braccio fa girare il colpo dietro la spalla, sempre più veloce
          const spin = easeInQuad(c) * Math.PI * 3;
          rx = -1.6 - Math.sin(spin) * 1.3;
          rz = -0.4 - Math.cos(spin) * 0.3;
          lx = -0.9 * easeInOutSine(k(0, 0.4));
          twist = -0.6 * easeInOutSine(k(0, 0.6));
          lean = -0.12 * c;
          stance = c * 0.7;
          castSq = -0.05 * c;
        } else {
          // lancia: braccio teso avanti, busto che segue
          rx = -1.6 * rel;
          rz = 0.3 * rel;
          lx = 0.4 * rel;
          twist = 0.5 * rel;
          lean = 0.3 * rel;
          push = 0.18 * rel;
          stance = rel;
          castSq = 0.07 * rel;
        }
        break;
      }
      case 'guardia': {
        if (r < 0) {
          const g = easeInOutSine(k(0, 0.6));
          lx = rx = -1.4 * g;
          lz = -0.6 * g;
          rz = 0.6 * g;
          lean = 0.2 * g;
          stance = g;
          castSq = -0.12 * g + quiver * 0.4;
        } else {
          lx = rx = -1.4 * rel;
          lz = 0.8 * rel;
          rz = -0.8 * rel;
          push = 0.1 * rel;
          castSq = 0.08 * rel;
        }
        break;
      }
      case 'turbine': {
        if (r < 0) {
          // si attorciglia all'indietro: la molla si carica
          const coil = easeInOutSine(k(0, 0.85));
          twist = -1.3 * coil;
          rx = -1.2 * coil;
          rz = -1 * coil;
          lx = -0.6 * coil;
          lean = 0.25 * coil;
          stance = coil;
          castSq = -0.12 * coil;
        } else {
          twist = -1.3 + easeOutCubic(clamp01(r * 1.4)) * (Math.PI * 2 + 1.3);
          rx = -1.2 * rel;
          rz = -1.3 * rel;
          hop = 0.18 * Math.sin(clamp01(r * 1.6) * Math.PI);
          castSq = 0.05 * rel;
        }
        break;
      }
    }
  }
  // affondo delle gambe: la destra avanti piegata, la sinistra indietro tesa
  // ── mostri: la carica prima del colpo si vede (anticipazione) e trema quando sta per partire ──
  if (tell >= 0 && ap >= 1) {
    const e = easeInOutSine(clamp01(tell / 0.75));
    const q = Math.sin(t * 62) * clamp01((tell - 0.55) / 0.45) ** 2 * 0.06;
    switch (style) {
      case 'morso':
        // si abbassa e tira indietro la testa, bocca spalancata
        headLunge = -0.7 * e;
        jawOpen = e;
        lean = -0.16 * e + q;
        push = -0.08 * e;
        castSq = -0.14 * e;
        stance = e;
        break;
      case 'artiglio':
        lx = -2.0 * e + q;
        rx = -2.0 * e - q;
        lz = 0.5 * e;
        rz = -0.5 * e;
        lean = -0.12 * e;
        castSq = -0.08 * e;
        stance = e;
        break;
      case 'affondo':
        rx = -0.7 * e + q;
        lx = -0.5 * e;
        push = -0.12 * e;
        lean = -0.14 * e;
        twist = 0.25 * e;
        stance = e;
        break;
      case 'tiro':
      case 'incanto':
        lx = -1.3 * e + q;
        rx = -1.4 * e;
        rz = 0.5 * e;
        lean = -0.1 * e;
        twist = 0.3 * e;
        break;
      case 'schianto':
        // l'arma sale sopra la testa con tutto il peso spostato indietro
        rx = -2.6 * e + q;
        lx = -2.4 * e + q;
        lean = -0.24 * e;
        twist = -0.2 * e;
        castSq = 0.06 * e;
        stance = e;
        break;
      default:
        rx = -2.1 * e + q;
        lx = 0.2 * e;
        rz = -0.35 * e;
        lean = -0.1 * e;
        twist = -0.4 * e;
        stance = e * 0.6;
    }
    if (rig.kind === 'quadrupede') {
      // a quattro zampe: si acquatta sulle zampe dietro
      lean = -0.2 * e + q;
      castSq = -0.16 * e;
    }
  }
  if (stance > 0 && !moving) {
    if (rig.legL) rig.legL.rotation.x += stance * 0.45;
    if (rig.legR) rig.legR.rotation.x -= stance * 0.55;
  }
  if (rig.armL) {
    rig.armL.rotation.x = lx;
    rig.armL.rotation.z = lz;
  }
  if (rig.armR) {
    rig.armR.rotation.x = rx;
    rig.armR.rotation.z = rz;
  }
  if (rig.extraLegs) {
    const quad = rig.kind === 'quadrupede';
    rig.extraLegs.forEach((l, i) => {
      const ph = quad ? (i === 0 || i === 3 ? 0 : Math.PI) : i * 1.7;
      const idle = rig.kind === 'ragno' ? Math.sin(t * 3 + i * 2.1) * 0.06 : 0;
      const gait = rig.kind === 'ragno' ? ms.ph * 1.3 + ph : ms.ph + ph;
      l.rotation.x = Math.sin(gait) * mv * (0.45 + 0.2 * stride) + idle * still + (rig.kind === 'ragno' ? atk * 0.25 * (i % 4 < 2 ? -1 : 0) : 0);
    });
  }
  if (rig.wings) {
    const fly = rig.kind === 'volante';
    const flap = Math.sin(t * (fly ? 18 : 5)) * (fly ? 0.85 : 0.22) + (fly ? atk * 0.6 : cast * 0.5);
    rig.wings[0].rotation.z = flap;
    rig.wings[1].rotation.z = -flap;
  }
  // testa: si guarda attorno da ferma, scatta in avanti per mordere
  if (rig.head) {
    const b = base(rig.head);
    // la testa guarda dove va: compensa il dondolio delle spalle, da ferma si guarda attorno
    rig.head.rotation.y = b.ry + still * Math.sin(t * 0.7) * 0.22 - twist * 0.6 * mv + headShake - ms.turn * 0.5 + hurt * Math.sin(t * 38) * 0.08;
    rig.head.rotation.x = b.rx + mv * (0.05 - ms.lean * 0.6) + still * Math.sin(t * 1.1) * 0.05 - cast * 0.25 + recoil * -0.3;
    rig.head.position.z = b.pz + headLunge * 0.14;
  }
  if (rig.jaw) {
    const b = base(rig.jaw);
    const chatter = Math.max(0, Math.sin(t * 3.3)) * 0.12 + (moving ? Math.max(0, Math.sin(t * 9)) * 0.1 : 0);
    rig.jaw.rotation.x = b.rx + chatter + Math.max(jawOpen, hurt) * 0.7 + atk * 0.25;
  }
  if (rig.sway) {
    // follow-through: mantelli e code inseguono il corpo con una molla e oltrepassano un po' la posa
    // nelle abilità il mantello vola: indietro quando l'eroe spinge in avanti, su quando salta,
    // e freme mentre l'energia si accumula
    const target = mv * (0.2 + 0.18 * stride) + atk * 0.3 + Math.max(0, recoil) * 0.4 + ms.lean * 1.4 + Math.abs(push) * 1.8 + Math.abs(hop) * 0.6 + (charge >= 0 ? Math.sin(t * 22) * 0.1 * clamp01(charge) + 0.15 * clamp01(charge) : 0);
    let x = ud.cape ?? target;
    let v = ud.capeV ?? 0;
    for (let s = 0, n = Math.ceil(dt / (1 / 120)); s < n; s++) {
      const h = dt / n;
      v += (140 * (target - x) - 9 * v) * h;
      x += v * h;
    }
    ud.cape = x;
    ud.capeV = v;
    rig.sway.forEach((o, i) => {
      const b = base(o);
      const flutter = mv * Math.sin(t * 13 + i * 1.3) * 0.12 + still * Math.sin(t * 2.1 + i * 0.8) * 0.07;
      // le parti più lontane arrivano un po' dopo (overlap)
      o.rotation.x = b.rx + flutter + x * (1 + i * 0.15);
      // girandosi il mantello resta indietro e poi raggiunge il corpo
      o.rotation.z = b.rz - ms.turn * (0.5 + i * 0.12);
    });
  }
  if (rig.wag) {
    rig.wag.forEach((o, i) => {
      const b = base(o);
      // ogni segmento della coda arriva un po' dopo il precedente
      o.rotation.z = b.rz + Math.sin(t * (3 + 7 * mv) - i * 0.7) * (0.14 + 0.14 * mv) - ms.turn * (0.6 + i * 0.35);
    });
  }
  if (rig.spin) rig.spin.forEach((o, i) => (o.rotation.y = t * (1.4 + i * 0.5)));
  if (rig.pulse) {
    const k = 0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * 4.2));
    for (const m of rig.pulse) if (m.emissive.equals(m.userData.baseEmissive as THREE.Color)) m.emissiveIntensity = (m.userData.baseEI as number) * k;
  }

  // corpo: respiro, saltello del passo, fluttuazione, inclinazione d'attacco e contraccolpo
  const bb = base(rig.body);
  // il corpo sale a metà passo e scende quando il piede tocca: due volte per ciclo
  const bob = rig.kind === 'melma' ? Math.abs(Math.sin(t * 6)) * 0.12 : Math.abs(Math.sin(ms.ph)) * mv * (0.035 + 0.04 * stride) * (rig.kind === 'quadrupede' ? 0.7 : 1);
  // atterraggio: quando il salto finisce il corpo si schiaccia e rimbalza (molla, volume costante)
  const land = landing(ms, hop, dt);
  rig.body.position.y = rig.hover + bob + (rig.hover ? Math.sin(t * 3) * 0.08 : 0) + hop;
  rig.body.position.z = push - recoil * 0.12;
  // da fermo il peso passa piano da un piede all'altro
  rig.body.position.x = side + still * Math.sin(t * 0.9) * 0.012;
  if (rig.kind === 'melma') {
    const sq = 1 + Math.sin(t * 6) * 0.08 + atk * 0.15;
    rig.body.scale.set(bb.s / sq, bb.s * sq, bb.s / sq);
  } else {
    // squash & stretch col volume conservato: si accuccia caricando, si allunga nel colpo,
    // si schiaccia quando viene colpito e appena appoggia il piede camminando
    const br = 1 + breath * (moving ? 0.008 : 0.02);
    const footfall = (1 - Math.abs(Math.sin(ms.ph))) ** 4 * 0.035 * mv;
    const sy = br * (1 - antic * 0.07 + snap * 0.08 - Math.max(0, recoil) * 0.08 - footfall + castSq - land);
    const sxz = 1 / Math.sqrt(sy / br);
    rig.body.scale.set(bb.s * sxz, bb.s * sy, bb.s * sxz);
  }
  // a quattro zampe il galoppo fa beccheggiare il corpo
  const gallop = rig.kind === 'quadrupede' ? Math.sin(ms.ph * 2) * 0.05 * mv * stride : 0;
  rig.body.rotation.x = lean - recoil * 0.35 + gallop;
  rig.body.rotation.y = twist;
  // anche che dondolano a ogni passo; in curva ci si inclina verso l'interno
  rig.body.rotation.z = (rig.kind === 'fantasma' ? Math.sin(t * 1.3) * 0.08 : rig.kind === 'umano' ? Math.sin(ms.ph) * 0.045 * mv : 0) + roll + ms.turn * 0.35 + still * Math.sin(t * 0.9 + 1) * 0.012;
}

/**
 * Contorno scuro di un pixel attorno ai personaggi (tecnica "inverted hull"): una copia del
 * modello gonfiata lungo le normali e vista dal dietro. Stacca eroi e mostri dal terreno e
 * rende le sagome ordinate. Aggancia i vertici alla stessa griglia del modello, così il bordo
 * non scivola rispetto al corpo.
 */
const outlineMat = (() => {
  const m = new THREE.MeshBasicMaterial({ color: '#140c0a', side: THREE.BackSide });
  m.userData.steady = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.retroSnap = retroSnap;
    sh.vertexShader =
      'uniform vec2 retroSnap;\n' +
      sh.vertexShader
        .replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.014;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          {
            vec2 ndc = gl_Position.xy / gl_Position.w;
            ndc = floor(ndc * retroSnap + 0.5) / retroSnap;
            gl_Position.xy = ndc * gl_Position.w;
          }`,
        );
  };
  m.customProgramCacheKey = () => 'contorno';
  return m;
})();

function outline(rig: Rig): Rig {
  const add: [THREE.Object3D, THREE.Mesh][] = [];
  rig.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.userData.contorno) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    // solo i pezzi pieni: niente vetri, ali trasparenti, aure e luci
    if (Array.isArray(mat) || !mat.isMeshStandardMaterial || mat.transparent || mat.side === THREE.DoubleSide || m.geometry.morphAttributes.position) return;
    const hull = new THREE.Mesh(m.geometry, outlineMat);
    hull.userData.contorno = true;
    hull.castShadow = false;
    hull.receiveShadow = false;
    add.push([m, hull]);
  });
  for (const [m, hull] of add) m.add(hull);
  return rig;
}

export function buildHero(def: HeroDef, skin: Skin, arma?: WeaponLook, gear?: readonly GearDef[]): Rig {
  return outline(compactRig(buildHeroRaw(def, skin, arma, gear)));
}
export function buildEnemy(def: EnemyDef): Rig {
  return outline(compactRig(buildEnemyRaw(def)));
}
export function buildSummon(kind: string): Rig {
  return compactRig(buildSummonRaw(kind));
}

/**
 * Un personaggio è fatto di un centinaio di pezzi (occhi, pupille, sopracciglia, fibbie...):
 * su telefono ogni pezzo è una chiamata di disegno. Qui i pezzi fermi attaccati alla stessa
 * parte del corpo si fondono in una mesh sola, con il colore nei vertici. Le parti che si
 * animano (braccia, gambe, testa, mantello, coda, rune) restano separate e si muovono come prima.
 */
function compactRig(rig: Rig): Rig {
  if ((globalThis as { __noCompact?: boolean }).__noCompact) return rig;
  const keep = new Set<THREE.Object3D>([rig.root, rig.body]);
  for (const o of [rig.legL, rig.legR, rig.armL, rig.armR, rig.head, rig.jaw, rig.pain, ...(rig.wings ?? []), ...(rig.extraLegs ?? []), ...(rig.sway ?? []), ...(rig.wag ?? []), ...(rig.spin ?? [])]) if (o) keep.add(o);
  const pulse = new Set(rig.pulse ?? []);
  const own = new Set(rig.mats);
  const vcMats = new Map<string, THREE.MeshStandardMaterial>();
  const parents: THREE.Object3D[] = [];
  rig.root.traverse((o) => parents.push(o));
  for (const parent of parents) {
    const groups = new Map<string, THREE.Mesh[]>();
    for (const c of parent.children) {
      const m = c as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.children.length || keep.has(m) || !m.visible) continue;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (Array.isArray(mat) || !mat.isMeshStandardMaterial || mat.map || m.geometry.morphAttributes.position) continue;
      const vc = own.has(mat) && !pulse.has(mat);
      const key = vc ? `vc|${mat.emissive.getHex()}|${mat.emissiveIntensity}|${mat.opacity}|${mat.roughness}|${mat.metalness}|${mat.side}|${mat.flatShading}` : mat.uuid;
      let list = groups.get(key);
      if (!list) groups.set(key, (list = []));
      list.push(m);
    }
    for (const [key, list] of groups) {
      if (list.length < 2) continue;
      const vc = key.startsWith('vc|');
      const allIndexed = list.every((m) => m.geometry.index);
      const geos = list.map((m) => {
        m.updateMatrix();
        let g = m.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
        if (!allIndexed && g.index) g = g.toNonIndexed();
        g.clearGroups();
        g.applyMatrix4(m.matrix);
        // un pezzo specchiato (scala negativa) ha i triangoli girati: si rimettono nel verso giusto
        if (m.matrix.determinant() < 0) flipWinding(g);
        if (vc) {
          const col = (m.material as THREE.MeshStandardMaterial).color;
          const n = g.attributes.position.count;
          const arr = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            arr[i * 3] = col.r;
            arr[i * 3 + 1] = col.g;
            arr[i * 3 + 2] = col.b;
          }
          g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        }
        return g;
      });
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      let mat: THREE.MeshStandardMaterial;
      if (vc) {
        const src = list[0].material as THREE.MeshStandardMaterial;
        let vm = vcMats.get(key);
        if (!vm) {
          vm = src.clone();
          vm.color.set('#ffffff');
          vm.vertexColors = true;
          vm.userData = { baseEmissive: src.emissive.clone(), baseEI: src.emissiveIntensity };
          vcMats.set(key, vm);
        }
        mat = vm;
      } else mat = list[0].material as THREE.MeshStandardMaterial;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.renderOrder = list[0].renderOrder;
      for (const m of list) parent.remove(m);
      parent.add(mesh);
    }
  }
  // l'elenco dei materiali (per lampi, bagliori e tinte) diventa quello davvero in uso
  const used = new Set<THREE.MeshStandardMaterial>();
  rig.root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && (own.has(m) || [...vcMats.values()].includes(m))) used.add(m);
  });
  rig.mats = [...used];
  return rig;
}

function flipWinding(g: THREE.BufferGeometry) {
  if (g.index) {
    const ix = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    g.index.needsUpdate = true;
    return;
  }
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    const s = a.itemSize;
    const arr = a.array as Float32Array;
    for (let i = 0; i < a.count; i += 3) {
      for (let k = 0; k < s; k++) {
        const t = arr[(i + 1) * s + k];
        arr[(i + 1) * s + k] = arr[(i + 2) * s + k];
        arr[(i + 2) * s + k] = t;
      }
    }
    a.needsUpdate = true;
  }
}

// --- talenti e compagni ---
// I compagni animali (render/pets.ts) si costruiscono con gli stessi attrezzi dei mostri.
export { Kit, at, group, outline, compactRig };
