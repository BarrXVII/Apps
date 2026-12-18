// Modelli low-poly costruiti con forme semplici: eroi (con skin), mostri, boss ed evocazioni.
import * as THREE from 'three';
import type { Extra, HeroDef, Skin, Hat, Weapon } from '../game/heroes';
import type { EnemyDef } from '../game/enemies';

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
  box(w: number, h: number, d: number, color: string, o?: Parameters<Kit['mat']>[1]) {
    return this.mesh(new THREE.BoxGeometry(w, h, d), color, o);
  }
  sph(r: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 10) {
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
      return g;
    }
    case 'arco': {
      const limb = (y: number, flip: number) => {
        const m = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 4, 8, Math.PI * 0.6), k.mat(s.second));
        m.castShadow = true;
        return at(m, 0, y, 0.08, 0, Math.PI / 2, flip > 0 ? Math.PI * 0.2 : Math.PI * 1.2);
      };
      return group(
        limb(-0.12, 1),
        limb(-0.38, -1),
        at(k.box(0.05, 0.12, 0.05, LEATHER), 0, -0.25, 0.08),
        at(k.box(0.008, 0.58, 0.008, '#d8d0c0'), 0, -0.25, -0.06),
        at(k.cone(0.03, 0.06, s.trim, glow, 4), 0, 0.06, 0.08),
      );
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
        at(k.box(0.035, 0.18, 0.035, WOOD), 0, -0.18, 0.04),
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
  }
}

function dagger(k: Kit, s: Skin, blade: string) {
  return group(
    at(k.box(0.045, 0.26, 0.014, blade, METAL), 0, -0.36, 0.05, 0, 0, 0.08),
    at(k.cone(0.023, 0.06, blade, METAL, 4), 0.01, -0.52, 0.05, Math.PI, 0, 0.08),
    at(k.box(0.12, 0.025, 0.04, s.trim, METAL), 0, -0.22, 0.05),
    at(k.box(0.035, 0.09, 0.035, LEATHER), 0, -0.16, 0.05),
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
  return null;
}

// ───────────────────────── cappelli ─────────────────────────

function hat(k: Kit, h: Hat, s: Skin, r: number): THREE.Object3D | null {
  const glow = glowOf(s, 0.9);
  switch (h) {
    case 'nessuno':
      return null;
    case 'elmo':
      return group(
        at(k.sph(r * 1.1, s.trim, METAL, 9), 0, r * 0.2, -r * 0.02),
        at(k.box(r * 2.3, r * 0.25, r * 2.3, shade(s.trim, 0.7), METAL), 0, r * 0.02, 0),
        at(k.box(r * 0.18, r * 0.9, r * 0.3, shade(s.trim, 0.7), METAL), 0, r * 0.2, r * 1.0),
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
      const g = group(at(shell, 0, r * 0.12, -r * 0.18), at(tip, 0, r * 0.75, -r * 0.85, -1.05, 0, 0));
      // ombra dentro il cappuccio
      g.add(at(k.box(r * 1.6, r * 0.35, r * 0.3, shade(s.main, 0.45)), 0, r * 0.75, r * 0.78));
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
        at(k.cyl(r * 1.05, r * 1.05, r * 0.38, s.second), 0, r * 0.38, 0),
        at(k.box(0.05, 0.24, 0.03, s.second), -0.03, r * 0.1, -r * 1.05, 0.5, 0, 0.2),
        at(k.box(0.05, 0.2, 0.03, s.second), 0.04, r * 0.12, -r * 1.05, 0.4, 0, -0.25),
        at(k.box(r * 0.6, r * 0.12, 0.03, s.trim, glow), 0, r * 0.38, r * 1.04),
      );
    case 'corna':
      return group(
        at(k.cone(r * 0.2, r * 0.7, BONE, {}, 5), -r * 0.7, r * 0.85, 0, 0, 0, 0.9),
        at(k.cone(r * 0.13, r * 0.6, s.trim, glow, 5), -r * 1.1, r * 1.35, 0, 0, 0, 0.2),
        at(k.cone(r * 0.2, r * 0.7, BONE, {}, 5), r * 0.7, r * 0.85, 0, 0, 0, -0.9),
        at(k.cone(r * 0.13, r * 0.6, s.trim, glow, 5), r * 1.1, r * 1.35, 0, 0, 0, -0.2),
      );
    case 'cuoco':
      return group(at(k.cyl(r * 0.8, r * 0.75, r * 0.6, '#d8d0c0'), 0, r * 1.05, 0), at(k.sph(r * 0.85, '#d8d0c0', {}, 8), 0, r * 1.5, 0), at(k.box(r * 1.5, r * 0.12, 0.03, '#6a0f14'), 0, r * 0.9, r * 0.74));
    case 'cilindro':
      return group(
        at(k.cyl(r * 1.4, r * 1.4, 0.03, '#141014'), 0, r * 0.75, 0),
        at(k.cyl(r * 0.85, r * 0.8, r * 1.4, '#141014'), 0, r * 1.45, 0),
        at(k.cyl(r * 0.86, r * 0.86, r * 0.2, s.trim, glow), 0, r * 0.95, 0),
        at(k.cyl(r * 0.25, r * 0.25, 0.04, s.glow ?? s.trim, glowOf(s, 1.6)), r * 0.45, r * 0.3, r * 0.85, Math.PI / 2, 0, 0),
      );
    case 'chignon':
      return group(
        at(k.sph(r * 1.06, s.second, {}, 8), 0, r * 0.2, -r * 0.12),
        at(k.sph(r * 0.48, s.second, {}, 8), 0, r * 0.95, -r * 0.55),
        at(k.box(r * 0.08, r * 0.08, r * 1.4, s.trim, glow), 0, r * 1.0, -r * 0.55, 0, 0.6, 0),
        at(k.box(r * 0.5, r * 1.6, r * 0.3, s.second), -r * 0.8, -r * 0.3, -r * 0.3),
        at(k.box(r * 0.5, r * 1.6, r * 0.3, s.second), r * 0.8, -r * 0.3, -r * 0.3),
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
        at(k.box(r * 0.9, r * 0.6, r * 1.1, fur), 0, r * 0.85, r * 0.55),
        at(k.box(r * 0.5, r * 0.35, r * 0.4, shade(fur, 0.6)), 0, r * 0.75, r * 1.2),
        at(k.box(r * 0.2, r * 0.15, r * 0.1, '#0e0c0c'), 0, r * 0.85, r * 1.42),
        at(k.cone(r * 0.25, r * 0.55, fur, {}, 4), -r * 0.5, r * 1.35, r * 0.2, 0, 0, 0.25),
        at(k.cone(r * 0.25, r * 0.55, fur, {}, 4), r * 0.5, r * 1.35, r * 0.2, 0, 0, -0.25),
        at(k.box(r * 0.14, r * 0.1, 0.02, s.eyes ?? '#e0c040', { emissive: s.eyes ?? '#e0c040', ei: 1.4 }), -r * 0.3, r * 1.0, r * 1.1),
        at(k.box(r * 0.14, r * 0.1, 0.02, s.eyes ?? '#e0c040', { emissive: s.eyes ?? '#e0c040', ei: 1.4 }), r * 0.3, r * 1.0, r * 1.1),
        at(k.box(r * 2.1, r * 1.6, r * 0.3, fur), 0, -r * 0.5, -r * 1.0),
      );
    }
    case 'occhialoni':
      return group(
        at(k.cyl(r * 1.04, r * 1.04, r * 0.18, LEATHER), 0, r * 0.3, 0),
        at(k.cyl(r * 0.28, r * 0.28, 0.07, s.trim, METAL), -r * 0.36, r * 0.3, r * 0.9, Math.PI / 2, 0, 0),
        at(k.cyl(r * 0.2, r * 0.2, 0.075, s.glow ?? '#ffb040', { emissive: s.glow ?? '#ffb040', ei: 1.2 }), -r * 0.36, r * 0.3, r * 0.92, Math.PI / 2, 0, 0),
        at(k.cyl(r * 0.28, r * 0.28, 0.07, s.trim, METAL), r * 0.36, r * 0.3, r * 0.9, Math.PI / 2, 0, 0),
        at(k.cyl(r * 0.2, r * 0.2, 0.075, s.glow ?? '#ffb040', { emissive: s.glow ?? '#ffb040', ei: 1.2 }), r * 0.36, r * 0.3, r * 0.92, Math.PI / 2, 0, 0),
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

export function buildHero(def: HeroDef, skin: Skin): Rig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const s = skin;
  const hatKind = s.hat ?? def.hat;

  if (def.build === 'drago') return buildDragon(k, root, body, s, hatKind);
  if (def.build === 'golem') return buildGolem(k, root, body, s);

  const ex = new Set<Extra>([...(def.outfit ?? []), ...(s.extras ?? [])]);
  if (def.cape) ex.add('mantello');
  const big = def.build === 'robusto';
  const tiny = def.build === 'piccolo';
  const armored = big || ex.has('spallacci');
  const sc = tiny ? 0.85 : 1;
  const torsoW = big ? 0.56 : 0.44;
  const legH = big ? 0.34 : 0.4;
  const headR = tiny ? 0.26 : 0.23;
  const torsoH = 0.46;
  const boot = shade(LEATHER, s.main === s.second ? 1 : 1.1);

  // gambe: calzoni, ginocchiera, stivale con risvolto e punta
  const leg = () => {
    const g = group(
      at(k.box(0.15, legH * 0.62, 0.16, s.second), 0, -legH * 0.31, 0),
      at(k.box(0.165, legH * 0.42, 0.185, boot), 0, -legH * 0.79, 0.005),
      at(k.box(0.185, 0.05, 0.2, shade(boot, 1.5)), 0, -legH * 0.58, 0.005),
      at(k.box(0.15, 0.07, 0.09, boot), 0, -legH + 0.035, 0.12),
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
  // petto: corazza a piastre o tunica con la fascia centrale
  if (armored) {
    body.add(at(k.box(torsoW * 0.86, torsoH * 0.48, 0.05, shade(s.main, 1.25), METAL), 0, torsoY + torsoH * 0.18, 0.15));
    body.add(at(k.box(torsoW * 0.2, torsoH * 0.3, 0.055, s.trim, METAL), 0, torsoY + torsoH * 0.18, 0.165));
  } else {
    body.add(at(k.box(0.06, torsoH * 0.9, 0.03, s.trim), 0, torsoY, 0.145));
    body.add(at(k.box(torsoW * 0.5, 0.05, 0.03, s.trim), 0, torsoY + torsoH * 0.38, 0.145));
  }
  // colletto
  body.add(at(k.box(torsoW * 0.7, 0.07, 0.24, shade(s.main, 0.7)), 0, legH + torsoH + 0.01, 0));
  // cintura con fibbia e borsello
  body.add(at(k.box(torsoW + 0.03, 0.075, 0.31, LEATHER), 0, legH + 0.07, 0));
  body.add(at(k.box(0.08, 0.07, 0.03, s.trim, METAL), 0, legH + 0.07, 0.16));
  body.add(at(k.box(0.09, 0.1, 0.07, shade(LEATHER, 1.3)), -torsoW / 2 + 0.03, legH + 0.0, 0.12));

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
      body.add(at(k.box(0.035, 0.025, 0.02, IRON, METAL), -torsoW / 2 + 0.04 + t * (torsoW - 0.08), legH + torsoH - 0.06 - t * (torsoH - 0.14), 0.16, 0, 0, i % 2 ? 0.6 : -0.6));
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
      body.add(at(k.box(w, hh, 0.012, c, { emissive: c, ei: 1.8 }), x, legH + y + 0.08, 0.172));
  }
  if (ex.has('faretra')) {
    const q = group(at(k.cyl(0.06, 0.055, 0.38, LEATHER, {}, 6), 0, 0, 0), at(k.cyl(0.065, 0.065, 0.04, s.trim, METAL, 6), 0, 0.17, 0));
    for (const [x, z] of [
      [-0.02, 0.01],
      [0.02, -0.01],
      [0, 0.025],
    ])
      q.add(at(k.box(0.012, 0.12, 0.03, s.glow ?? '#d8d0c0'), x, 0.25, z));
    body.add(at(q, 0.1, legH + torsoH * 0.6, -0.19, 0, 0, -0.5));
  }

  const shoulderY = legH + torsoH - 0.05;
  const arm = (side: number) => {
    const g = group(
      at(k.box(0.13, 0.12, 0.14, s.main), 0, -0.04, 0),
      at(k.box(0.11, 0.16, 0.12, s.main), 0, -0.16, 0),
      at(k.box(0.125, 0.15, 0.13, shade(s.second, 0.9)), 0, -0.29, 0),
      at(k.box(0.13, 0.035, 0.135, s.trim, armored ? METAL : {}), 0, -0.22, 0),
      at(k.box(0.1, 0.08, 0.1, armored ? IRON : s.skin, armored ? METAL : {}), 0, -0.39, 0),
    );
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
  const w = weapon(k, def.weapon, s);
  at(w, 0, -0.38, 0.05, Math.PI / 2.4, 0, 0);
  armR.add(w);
  const off = offhand(k, def.weapon, s);
  if (off) {
    off.rotation.x = Math.PI / 2.4;
    off.position.y = -0.38;
    armL.add(off);
  }
  body.add(armL, armR);

  if (ex.has('candele')) {
    for (const [x, hh] of [
      [-0.05, 0.1],
      [0.03, 0.07],
    ]) {
      armL.add(at(k.cyl(0.02, 0.02, hh, '#e8e0c8', {}, 5), x, 0.06 + hh / 2, 0));
      armL.add(at(k.cone(0.015, 0.04, '#ffcc55', { emissive: '#ffaa22', ei: 2 }, 4), x, 0.08 + hh, 0));
    }
  }

  // testa: viso con sopracciglia, naso, bocca e occhi (luminosi per alcune skin)
  const head = new THREE.Group();
  at(head, 0, legH + torsoH + headR * 0.88, 0);
  head.add(at(k.cyl(0.07, 0.08, 0.08, s.skin, {}, 6), 0, -headR * 0.85, 0));
  head.add(k.sph(headR, s.skin, {}, 12));
  const eyeMat = s.eyes ? { emissive: s.eyes, ei: 2.2 } : {};
  const eyeC = s.eyes ?? '#140f10';
  for (const x of [-1, 1]) {
    head.add(at(k.box(0.055, 0.035, 0.03, eyeC, eyeMat), x * headR * 0.36, headR * 0.06, headR * 0.9));
    head.add(at(k.box(0.075, 0.02, 0.03, shade(hairColor(s), 0.8)), x * headR * 0.38, headR * 0.3, headR * 0.88, 0, 0, x * -0.3));
  }
  head.add(at(k.box(0.035, 0.05, 0.05, shade(s.skin, 0.85)), 0, -headR * 0.1, headR * 0.98));
  head.add(at(k.box(0.07, 0.014, 0.02, '#3a1e1e'), 0, -headR * 0.42, headR * 0.88));
  if (ex.has('maschera')) head.add(at(k.box(headR * 1.85, headR * 0.75, headR * 0.6, s.second), 0, -headR * 0.42, headR * 0.6));
  if (ex.has('barba')) {
    const beard = hairColor(s);
    head.add(at(k.box(headR * 1.5, headR * 0.7, headR * 0.5, beard), 0, -headR * 0.65, headR * 0.6));
    head.add(at(k.box(headR * 0.7, headR * 0.5, headR * 0.4, beard), 0, -headR * 1.1, headR * 0.6));
  }
  const covered = ['cappuccio', 'elmo', 'elmo-chiuso', 'velo', 'chignon', 'pelle-lupo'].includes(hatKind);
  if (!covered) {
    const hair = s.second === s.main ? '#2a201c' : hairColor(s);
    head.add(at(k.sph(headR * 1.04, hair, {}, 8), 0, headR * 0.25, -headR * 0.15));
    head.add(at(k.box(headR * 1.6, headR * 0.3, headR * 0.5, hair), 0, headR * 0.65, headR * 0.5, -0.2, 0, 0));
    head.add(at(k.box(headR * 0.35, headR * 0.9, headR * 0.4, hair), -headR * 0.9, 0, -headR * 0.05));
    head.add(at(k.box(headR * 0.35, headR * 0.9, headR * 0.4, hair), headR * 0.9, 0, -headR * 0.05));
  }
  const ht = hat(k, hatKind, s, headR);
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

  body.scale.setScalar(sc);
  return { root, body, legL, legR, armL, armR, head, wings, mats: k.mats, height: (legH + torsoH + headR * 2) * sc, hover: 0, kind: 'umano' };
}

function hairColor(s: Skin) {
  return shade(s.second, 0.7);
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
  return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 1.2, hover: 0, kind: 'umano' };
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
  return { root, body, legL, legR, armL, armR, head, wings, mats: k.mats, height: 1.3, hover: 0, kind: 'umano' };
}

// ───────────────────────── mostri ─────────────────────────

export function buildEnemy(def: EnemyDef): Rig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = def.color;
  const a = def.accent;
  const eyes = (head: THREE.Object3D, r: number, color = '#ff3b3b', y = 0.1) => {
    head.add(at(k.sph(r * 0.16, color, { emissive: color, ei: 1.5 }, 6), -r * 0.38, r * y, r * 0.88));
    head.add(at(k.sph(r * 0.16, color, { emissive: color, ei: 1.5 }, 6), r * 0.38, r * y, r * 0.88));
  };

  switch (def.shape) {
    case 'topo':
    case 'boss-ratto': {
      const boss = def.shape === 'boss-ratto';
      const torso = k.sph(0.32, c, {}, 9);
      torso.scale.set(0.9, 0.75, 1.35);
      body.add(at(torso, 0, 0.3, 0));
      const head = group(k.sph(0.2, c, {}, 9));
      head.add(at(k.cone(0.1, 0.22, c, {}, 6), 0, -0.02, 0.22, Math.PI / 2, 0, 0), at(k.sph(0.05, a, {}, 6), 0, -0.02, 0.34));
      head.add(at(k.sph(0.09, a, {}, 6), -0.15, 0.17, 0), at(k.sph(0.09, a, {}, 6), 0.15, 0.17, 0));
      eyes(head, 0.2, '#ff2d2d', 0.2);
      at(head, 0, 0.42, 0.38);
      body.add(head);
      const tail = k.cyl(0.025, 0.01, 0.6, a);
      body.add(at(tail, 0, 0.25, -0.62, -1.2, 0, 0));
      const legs: THREE.Object3D[] = [];
      for (const [x, z] of [
        [-0.18, 0.22],
        [0.18, 0.22],
        [-0.18, -0.22],
        [0.18, -0.22],
      ]) {
        const l = group(at(k.box(0.08, 0.18, 0.08, c), 0, -0.09, 0));
        at(l, x, 0.18, z);
        legs.push(l);
        body.add(l);
      }
      if (boss) {
        head.add(at(hat(k, 'corona', { id: 'x', name: '', rarity: 'comune', main: c, second: c, trim: a, skin: c, glow: a }, 0.2)!, 0, 0.05, 0));
        body.add(at(k.box(0.5, 0.05, 0.6, '#7b1e2b'), 0, 0.52, -0.1));
        body.scale.setScalar(2.4);
      }
      return { root, body, head, extraLegs: legs, mats: k.mats, height: boss ? 1.6 : 0.6, hover: 0, kind: 'quadrupede' };
    }
    case 'scheletro':
    case 'boss-cavaliere': {
      const boss = def.shape === 'boss-cavaliere';
      const archer = def.id === 'arciere';
      const legL = group(at(k.box(0.07, 0.4, 0.07, c), 0, -0.2, 0));
      const legR = legL.clone(true);
      at(legL, -0.1, 0.42, 0);
      at(legR, 0.1, 0.42, 0);
      body.add(legL, legR);
      body.add(at(k.box(0.3, 0.06, 0.16, c), 0, 0.46, 0));
      body.add(at(k.cyl(0.03, 0.03, 0.3, c), 0, 0.62, 0));
      for (let i = 0; i < 3; i++) body.add(at(k.box(0.3 - i * 0.04, 0.035, 0.18, c), 0, 0.68 + i * 0.07, 0));
      const arm = (side: number) => at(group(at(k.box(0.06, 0.4, 0.06, c), 0, -0.2, 0)), side * 0.2, 0.86, 0);
      const armL = arm(-1);
      const armR = arm(1);
      if (archer) {
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 4, 10, Math.PI), k.mat('#7a4e2a'));
        armL.add(at(bow, 0, -0.38, 0.1, 0, Math.PI / 2, Math.PI / 2));
      } else if (boss) {
        armR.add(at(group(at(k.box(0.07, 0.95, 0.02, '#cfd8dc', { rough: 0.3, metal: 0.7 }), 0, -0.4, 0), at(k.box(0.24, 0.05, 0.06, a), 0, 0.08, 0)), 0, -0.4, 0.1, Math.PI / 2.4, 0, 0));
      } else {
        armR.add(at(k.box(0.05, 0.42, 0.02, '#9e9e9e', { rough: 0.4, metal: 0.5 }), 0, -0.5, 0.1, Math.PI / 2.4, 0, 0));
      }
      body.add(armL, armR);
      const head = group(k.sph(0.19, c, {}, 8));
      head.add(at(k.box(0.22, 0.08, 0.16, c), 0, -0.13, 0.05));
      head.add(at(k.sph(0.05, '#111', {}, 6), -0.07, 0.02, 0.15), at(k.sph(0.05, '#111', {}, 6), 0.07, 0.02, 0.15));
      eyes(head, 0.19, boss ? '#ff2244' : '#8fe3ff', 0.1);
      at(head, 0, 1.08, 0);
      body.add(head);
      if (boss) {
        head.add(at(hat(k, 'elmo', { id: 'x', name: '', rarity: 'comune', main: c, second: a, trim: '#6d6d6d', skin: c }, 0.19)!, 0, 0, 0));
        body.add(at(k.box(0.5, 0.8, 0.03, a), 0, 0.6, -0.12, 0.1, 0, 0));
        body.add(at(k.box(0.42, 0.3, 0.22, '#6d6d6d', { rough: 0.35, metal: 0.6 }), 0, 0.76, 0));
        body.scale.setScalar(1.9);
      }
      return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: boss ? 2.2 : 1.2, hover: 0, kind: 'umano' };
    }
    case 'melma': {
      const blob = k.sph(0.45, c, { opacity: 0.82, rough: 0.2, emissive: c, ei: 0.15 }, 12);
      blob.scale.set(1, 0.7, 1);
      body.add(at(blob, 0, 0.3, 0));
      body.add(at(k.sph(0.18, a, { opacity: 0.9 }, 8), 0.08, 0.28, -0.05));
      const head = group();
      at(head, 0, 0.42, 0.3);
      head.add(at(k.sph(0.07, '#ffffff', {}, 6), -0.12, 0, 0.04), at(k.sph(0.07, '#ffffff', {}, 6), 0.12, 0, 0.04));
      head.add(at(k.sph(0.035, '#111', {}, 6), -0.12, 0, 0.1), at(k.sph(0.035, '#111', {}, 6), 0.12, 0, 0.1));
      body.add(head);
      return { root, body, head, mats: k.mats, height: 0.65, hover: 0, kind: 'melma' };
    }
    case 'pipistrello':
    case 'fantasma': {
      if (def.shape === 'fantasma') {
        const m = k.cone(0.36, 0.9, c, { opacity: 0.6, emissive: c, ei: 0.4 }, 10);
        body.add(at(m, 0, 0.45, 0, Math.PI, 0, 0));
        const head = group(k.sph(0.3, c, { opacity: 0.65, emissive: c, ei: 0.4 }, 10));
        eyes(head, 0.3, a === '#3d5a80' ? '#1b263b' : a, 0.05);
        at(head, 0, 0.95, 0);
        body.add(head);
        const armL = at(group(at(k.cone(0.08, 0.4, c, { opacity: 0.6 }, 5), 0, -0.2, 0, Math.PI, 0, 0)), -0.3, 0.75, 0.05);
        const armR = at(group(at(k.cone(0.08, 0.4, c, { opacity: 0.6 }, 5), 0, -0.2, 0, Math.PI, 0, 0)), 0.3, 0.75, 0.05);
        body.add(armL, armR);
        return { root, body, head, armL, armR, mats: k.mats, height: 1.2, hover: 0.35, kind: 'fantasma' };
      }
      const torso = k.sph(0.18, c, {}, 8);
      body.add(at(torso, 0, 0, 0));
      const head = group(k.sph(0.14, c, {}, 8));
      head.add(at(k.cone(0.05, 0.12, c, {}, 4), -0.08, 0.14, 0), at(k.cone(0.05, 0.12, c, {}, 4), 0.08, 0.14, 0));
      eyes(head, 0.14, a, 0.1);
      at(head, 0, 0.12, 0.1);
      body.add(head);
      const wing = (side: number) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, side * 0.55, 0.1, 0.05, side * 0.4, -0.15, -0.15, 0, 0, 0, side * 0.4, -0.15, -0.15, side * 0.15, -0.08, -0.1], 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, flatShading: true }));
        m.castShadow = true;
        return at(group(m), side * 0.12, 0.02, 0);
      };
      const wings = [wing(-1), wing(1)];
      body.add(...wings);
      return { root, body, head, wings, mats: k.mats, height: 0.6, hover: 0.9, kind: 'volante' };
    }
    case 'orco': {
      const legL = group(at(k.box(0.18, 0.36, 0.2, '#5d4037'), 0, -0.18, 0));
      const legR = legL.clone(true);
      at(legL, -0.15, 0.36, 0);
      at(legR, 0.15, 0.36, 0);
      body.add(legL, legR);
      const belly = k.sph(0.36, c, {}, 9);
      belly.scale.set(1.1, 1, 0.9);
      body.add(at(belly, 0, 0.72, 0));
      body.add(at(k.box(0.6, 0.12, 0.5, a), 0, 0.46, 0));
      const arm = (side: number) => at(group(at(k.box(0.16, 0.44, 0.16, c), 0, -0.22, 0), at(k.sph(0.11, c, {}, 6), 0, -0.46, 0)), side * 0.45, 0.98, 0);
      const armL = arm(-1);
      const armR = arm(1);
      armR.add(at(group(at(k.cyl(0.04, 0.05, 0.4, '#6d4c41'), 0, -0.2, 0), at(k.cyl(0.11, 0.07, 0.3, '#5d4037'), 0, -0.48, 0)), 0, -0.45, 0.1, Math.PI / 2.4, 0, 0));
      body.add(armL, armR);
      const head = group(k.sph(0.22, c, {}, 9));
      head.add(at(k.cone(0.04, 0.12, '#fff8e1', {}, 4), -0.08, -0.12, 0.18), at(k.cone(0.04, 0.12, '#fff8e1', {}, 4), 0.08, -0.12, 0.18));
      eyes(head, 0.22, '#ffd166', 0.15);
      at(head, 0, 1.2, 0.08);
      body.add(head);
      return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 1.45, hover: 0, kind: 'umano' };
    }
    case 'sciamano': {
      const legL = group(at(k.box(0.09, 0.26, 0.1, '#4e342e'), 0, -0.13, 0));
      const legR = legL.clone(true);
      at(legL, -0.08, 0.26, 0);
      at(legR, 0.08, 0.26, 0);
      body.add(legL, legR);
      body.add(at(k.cone(0.26, 0.5, '#5e3c58', {}, 7), 0, 0.5, 0));
      const armL = at(group(at(k.box(0.08, 0.26, 0.08, c), 0, -0.13, 0)), -0.18, 0.66, 0);
      const armR = at(group(at(k.box(0.08, 0.26, 0.08, c), 0, -0.13, 0)), 0.18, 0.66, 0);
      armR.add(at(group(at(k.cyl(0.02, 0.02, 0.7, '#6d4c41'), 0, 0, 0), at(k.sph(0.08, a, { emissive: a, ei: 1.3 }, 8), 0, 0.38, 0)), 0, -0.25, 0.05, 0.3, 0, 0));
      body.add(armL, armR);
      const head = group(k.sph(0.2, c, {}, 9));
      head.add(at(k.cone(0.06, 0.3, c, {}, 4), -0.22, 0.02, 0, 0, 0, Math.PI / 2.3), at(k.cone(0.06, 0.3, c, {}, 4), 0.22, 0.02, 0, 0, 0, -Math.PI / 2.3));
      head.add(at(k.box(0.24, 0.2, 0.04, '#d7ccc8'), 0, 0, 0.18));
      eyes(head, 0.2, a, 0.05);
      head.add(at(k.cone(0.06, 0.2, '#ff7043', {}, 4), 0, 0.22, -0.02));
      at(head, 0, 0.94, 0);
      body.add(head);
      return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 1.15, hover: 0, kind: 'umano' };
    }
    case 'ragno':
    case 'boss-ragno': {
      const boss = def.shape === 'boss-ragno';
      const abd = k.sph(0.3, c, {}, 9);
      abd.scale.set(1, 0.85, 1.2);
      body.add(at(abd, 0, 0.35, -0.25));
      body.add(at(k.box(0.12, 0.05, 0.2, a, { emissive: a, ei: 0.6 }), 0, 0.6, -0.25));
      const head = group(k.sph(0.18, c, {}, 8));
      for (let i = 0; i < 4; i++) head.add(at(k.sph(0.03, a, { emissive: a, ei: 1.5 }, 5), -0.09 + i * 0.06, 0.06 + (i % 2) * 0.03, 0.16));
      at(head, 0, 0.3, 0.15);
      body.add(head);
      const legs: THREE.Object3D[] = [];
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const j = i % 4;
        const leg = group(at(k.cyl(0.025, 0.02, 0.5, c), side * 0.22, 0.1, 0, 0, 0, side * 1.1), at(k.cyl(0.02, 0.015, 0.4, c), side * 0.42, -0.12, 0, 0, 0, -side * 0.4));
        at(leg, side * 0.1, 0.32, 0.2 - j * 0.16, 0, side * (j - 1.5) * 0.35, 0);
        legs.push(leg);
        body.add(leg);
      }
      if (boss) {
        head.add(at(hat(k, 'corona', { id: 'x', name: '', rarity: 'comune', main: c, second: c, trim: a, skin: c, glow: a }, 0.18)!, 0, 0, 0));
        body.scale.setScalar(2.6);
      }
      return { root, body, head, extraLegs: legs, mats: k.mats, height: boss ? 1.6 : 0.6, hover: 0, kind: 'ragno' };
    }
    case 'boss-golem': {
      const lava = { emissive: a, ei: 1.6 };
      const legL = group(at(k.box(0.26, 0.4, 0.28, c), 0, -0.2, 0));
      const legR = legL.clone(true);
      at(legL, -0.2, 0.4, 0);
      at(legR, 0.2, 0.4, 0);
      body.add(legL, legR);
      body.add(at(k.mesh(new THREE.DodecahedronGeometry(0.48), c), 0, 0.85, 0));
      body.add(at(k.box(0.5, 0.06, 0.06, a, lava), 0, 0.85, 0.42, 0, 0, 0.4), at(k.box(0.3, 0.05, 0.06, a, lava), 0.1, 1.05, 0.4, 0, 0, -0.5));
      const arm = (side: number) => at(group(at(k.box(0.22, 0.5, 0.22, c), 0, -0.25, 0), at(k.mesh(new THREE.DodecahedronGeometry(0.2), c), 0, -0.56, 0)), side * 0.58, 1.1, 0);
      const armL = arm(-1);
      const armR = arm(1);
      armL.add(at(k.box(0.06, 0.3, 0.06, a, lava), 0, -0.25, 0.12));
      armR.add(at(k.box(0.06, 0.3, 0.06, a, lava), 0, -0.25, 0.12));
      body.add(armL, armR);
      const head = group(k.mesh(new THREE.DodecahedronGeometry(0.2), c));
      eyes(head, 0.2, a, 0.1);
      at(head, 0, 1.42, 0.05);
      body.add(head);
      body.scale.setScalar(1.8);
      return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 2.8, hover: 0, kind: 'umano' };
    }
  }
}

// ───────────────────────── evocazioni ─────────────────────────

export function buildSummon(kind: string): Rig {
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
    const r = buildEnemy({ id: 'alleato', name: '', ai: 'mischia', hp: 1, atk: 1, def: 0, spd: 1, rate: 1, range: 1, radius: 0.3, coins: 0, from: 1, weight: 0, color: '#d9c8ff', accent: '#9b5de5', shape: 'scheletro' });
    for (const m of r.mats) if (m.emissive.getHex() === 0) m.emissive.set('#3c1f66');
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

/** Aggiorna la posa del modello: camminata, attacco, lancio, fluttuazione. */
export function animateRig(rig: Rig, t: number, moving: boolean, atkAnim: number, castAnim: number, speed = 1) {
  const walk = moving ? Math.sin(t * 11 * speed) : 0;
  const atk = atkAnim < 0.28 ? Math.sin((atkAnim / 0.28) * Math.PI) : 0;
  const cast = castAnim < 0.45 ? Math.sin((castAnim / 0.45) * Math.PI) : 0;
  if (rig.legL) rig.legL.rotation.x = walk * 0.6;
  if (rig.legR) rig.legR.rotation.x = -walk * 0.6;
  if (rig.armL) rig.armL.rotation.x = -walk * 0.4 - cast * 2.2;
  if (rig.armR) rig.armR.rotation.x = walk * 0.4 - atk * 1.9 - cast * 2.2;
  if (rig.extraLegs) rig.extraLegs.forEach((l, i) => (l.rotation.x = (moving ? Math.sin(t * 14 + i * 1.7) : 0) * 0.5));
  if (rig.wings) {
    const flap = Math.sin(t * (rig.kind === 'volante' ? 22 : 6)) * (rig.kind === 'volante' ? 0.9 : 0.25);
    rig.wings[0].rotation.z = flap;
    rig.wings[1].rotation.z = -flap;
  }
  const bob = rig.kind === 'melma' ? Math.abs(Math.sin(t * 6)) * 0.12 : moving ? Math.abs(walk) * 0.05 : Math.sin(t * 2) * 0.012;
  rig.body.position.y = rig.hover + bob + (rig.hover ? Math.sin(t * 3) * 0.08 : 0);
  if (rig.kind === 'melma') {
    const sq = 1 + Math.sin(t * 6) * 0.08;
    rig.body.scale.set(1 / sq, sq, 1 / sq);
  }
  rig.body.rotation.x = atk * 0.15;
}
