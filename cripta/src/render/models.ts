// Modelli low-poly costruiti con forme semplici: eroi (con skin), mostri, boss ed evocazioni.
import * as THREE from 'three';
import type { HeroDef, Skin, Hat, Weapon } from '../game/heroes';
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

// ───────────────────────── armi ─────────────────────────

function weapon(k: Kit, w: Weapon, s: Skin): THREE.Object3D {
  const metal = { rough: 0.35, metal: 0.6 };
  const glow = s.glow ? { emissive: s.glow, ei: 0.8 } : {};
  switch (w) {
    case 'martello':
      return group(at(k.cyl(0.03, 0.03, 0.6, '#6b4a2f'), 0, -0.25, 0), at(k.box(0.26, 0.16, 0.16, s.trim, { ...metal, ...glow }), 0, -0.55, 0));
    case 'arco': {
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 4, 12, Math.PI), k.mat(s.second));
      bow.castShadow = true;
      return group(at(bow, 0, -0.25, 0.08, 0, Math.PI / 2, Math.PI / 2));
    }
    case 'spada-scudo':
      return group(at(k.box(0.05, 0.5, 0.02, '#d8dee9', metal), 0, -0.4, 0.05), at(k.box(0.14, 0.04, 0.05, s.trim), 0, -0.15, 0.05));
    case 'bastone-fiori':
      return group(at(k.cyl(0.025, 0.025, 0.8, '#7a5230'), 0, -0.2, 0), at(k.sph(0.08, s.trim, glow), 0, 0.22, 0), at(k.sph(0.05, '#ffffff'), 0.07, 0.18, 0.03));
    case 'pugnali':
      return group(at(k.box(0.04, 0.28, 0.02, '#cfd8e3', metal), 0, -0.3, 0.05));
    case 'bastone-vento':
      return group(at(k.cyl(0.025, 0.025, 0.9, '#8d6e63'), 0, -0.2, 0), at(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 4, 10), k.mat(s.trim, glow)), 0, 0.3, 0));
    case 'pugni':
      return group(at(k.box(0.26, 0.24, 0.26, s.second, glow), 0, -0.32, 0));
    case 'lancia':
      return group(at(k.cyl(0.02, 0.02, 1.0, '#6d4c41'), 0, -0.2, 0), at(k.cone(0.05, 0.16, '#e0e0e0', metal), 0, 0.37, 0));
    case 'chiave':
      return group(at(k.box(0.05, 0.42, 0.05, '#b0bec5', metal), 0, -0.3, 0), at(k.box(0.16, 0.06, 0.05, '#b0bec5', metal), 0, -0.52, 0));
    case 'mazza-sacra':
      return group(at(k.cyl(0.03, 0.03, 0.5, '#5d4037'), 0, -0.25, 0), at(k.sph(0.12, s.trim, { ...metal, ...glow }, 6), 0, -0.52, 0));
    case 'falce':
      return group(
        at(k.cyl(0.025, 0.025, 0.9, '#2b2b2b'), 0, -0.2, 0),
        at(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 3, 10, Math.PI * 0.9), k.mat('#e5e5e5', metal)), 0.15, 0.22, 0, 0, 0, 0.4),
      );
    case 'bastone-ghiaccio':
      return group(at(k.cyl(0.025, 0.025, 0.9, '#cfd8dc'), 0, -0.2, 0), at(k.mesh(new THREE.OctahedronGeometry(0.11), '#a8dcff', { emissive: '#5ab4ff', ei: 0.7 }), 0, 0.32, 0));
    case 'katana':
      return group(at(k.box(0.035, 0.62, 0.015, '#eceff1', metal), 0, -0.45, 0.05), at(k.box(0.1, 0.03, 0.06, s.trim), 0, -0.13, 0.05));
    case 'padella':
      return group(at(k.cyl(0.02, 0.02, 0.3, '#3e2723'), 0, -0.2, 0), at(k.cyl(0.17, 0.15, 0.05, '#37474f', metal), 0, -0.42, 0.05, Math.PI / 2, 0, 0));
    case 'scettro-ossa':
      return group(at(k.cyl(0.025, 0.025, 0.9, '#e8e2d0'), 0, -0.2, 0), at(k.sph(0.1, '#efe9dd'), 0, 0.3, 0), at(k.sph(0.035, s.trim, { emissive: s.trim, ei: 1 }), 0, 0.3, 0.08));
    case 'globo':
      return group(at(k.sph(0.13, s.trim, { emissive: s.glow ?? s.trim, ei: 1, opacity: 0.85 }), 0, -0.25, 0.1));
    case 'artigli':
      return group(at(k.cone(0.05, 0.18, '#f5f5f5'), 0, -0.25, 0.05, Math.PI, 0, 0));
  }
}

function offhand(k: Kit, w: Weapon, s: Skin): THREE.Object3D | null {
  if (w === 'spada-scudo') {
    const sh = group(at(k.box(0.36, 0.44, 0.06, s.second), 0, 0, 0), at(k.box(0.12, 0.12, 0.07, s.trim, { rough: 0.3, metal: 0.6 }), 0, 0.02, 0.01));
    return at(sh, 0, -0.32, 0.12);
  }
  if (w === 'pugnali') return at(k.box(0.04, 0.28, 0.02, '#cfd8e3', { rough: 0.3, metal: 0.6 }), 0, -0.3, 0.05);
  if (w === 'pugni') return at(k.box(0.26, 0.24, 0.26, s.second, s.glow ? { emissive: s.glow, ei: 0.8 } : {}), 0, -0.32, 0);
  if (w === 'artigli') return at(k.cone(0.05, 0.18, '#f5f5f5'), 0, -0.25, 0.05, Math.PI, 0, 0);
  return null;
}

// ───────────────────────── cappelli ─────────────────────────

function hat(k: Kit, h: Hat, s: Skin, r: number): THREE.Object3D | null {
  const glow = s.glow ? { emissive: s.glow, ei: 0.9 } : {};
  switch (h) {
    case 'nessuno':
      return null;
    case 'elmo':
      return group(at(k.sph(r * 1.08, s.trim, { rough: 0.35, metal: 0.6 }, 8), 0, r * 0.15, 0), at(k.box(r * 0.2, r * 0.6, r * 0.2, s.second), 0, r * 1.05, 0));
    case 'cappuccio': {
      const shell = k.sph(r * 1.12, s.main, {}, 9);
      const tip = k.cone(r * 0.55, r * 1.1, s.main, {}, 6);
      return group(at(shell, 0, r * 0.08, -r * 0.2), at(tip, 0, r * 0.7, -r * 0.75, -1.0, 0, 0));
    }
    case 'cappello-mago':
      return group(at(k.cyl(r * 1.5, r * 1.5, 0.04, s.second), 0, r * 0.75, 0), at(k.cone(r * 0.85, r * 2.4, s.second, {}, 7), 0, r * 1.9, -0.03, -0.15, 0, 0), at(k.sph(0.04, s.trim, glow), 0, r * 3.0, -0.15));
    case 'corona': {
      const g = group(at(k.cyl(r * 0.85, r * 0.8, r * 0.45, s.trim, { rough: 0.25, metal: 0.8, ...glow }, 8), 0, r * 0.95, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(at(k.cone(r * 0.16, r * 0.4, s.trim, { rough: 0.25, metal: 0.8 }, 4), Math.sin(a) * r * 0.8, r * 1.35, Math.cos(a) * r * 0.8));
      }
      return g;
    }
    case 'bandana':
      return group(at(k.cyl(r * 1.03, r * 1.03, r * 0.35, s.second), 0, r * 0.35, 0), at(k.box(0.05, 0.2, 0.05, s.second), 0, r * 0.2, -r * 1.05, 0.5, 0, 0));
    case 'corna':
      return group(at(k.cone(r * 0.18, r * 0.8, s.trim, glow, 5), -r * 0.6, r * 0.95, 0, 0, 0, 0.5), at(k.cone(r * 0.18, r * 0.8, s.trim, glow, 5), r * 0.6, r * 0.95, 0, 0, 0, -0.5));
    case 'cuoco':
      return group(at(k.cyl(r * 0.8, r * 0.75, r * 0.6, '#ffffff'), 0, r * 1.05, 0), at(k.sph(r * 0.85, '#ffffff', {}, 8), 0, r * 1.5, 0));
    case 'chignon':
      return group(at(k.sph(r * 1.04, s.second, {}, 8), 0, r * 0.18, -r * 0.12), at(k.sph(r * 0.45, s.second, {}, 8), 0, r * 0.9, -r * 0.5));
    case 'velo':
      return group(at(k.sph(r * 1.1, s.second, {}, 8), 0, r * 0.15, -r * 0.1), at(k.box(r * 1.9, r * 1.6, 0.04, s.second), 0, -r * 0.3, -r * 0.75));
    case 'orecchie':
      return group(at(k.cone(r * 0.32, r * 0.6, s.main, {}, 4), -r * 0.6, r * 0.95, 0, 0, 0, 0.3), at(k.cone(r * 0.32, r * 0.6, s.main, {}, 4), r * 0.6, r * 0.95, 0, 0, 0, -0.3));
    case 'occhialoni':
      return group(
        at(k.cyl(r * 1.02, r * 1.02, r * 0.18, '#4e342e'), 0, r * 0.3, 0),
        at(k.cyl(r * 0.26, r * 0.26, 0.06, s.trim, { emissive: s.glow ?? s.trim, ei: 0.4 }), -r * 0.35, r * 0.3, r * 0.9, Math.PI / 2, 0, 0),
        at(k.cyl(r * 0.26, r * 0.26, 0.06, s.trim, { emissive: s.glow ?? s.trim, ei: 0.4 }), r * 0.35, r * 0.3, r * 0.9, Math.PI / 2, 0, 0),
      );
    case 'piume':
      return group(
        at(k.cyl(r * 1.02, r * 1.02, r * 0.25, s.second), 0, r * 0.45, 0),
        at(k.cone(r * 0.12, r * 1.0, s.trim, glow, 4), 0, r * 1.0, -r * 0.6, -0.4, 0, 0),
        at(k.cone(r * 0.1, r * 0.8, s.main, {}, 4), r * 0.3, r * 0.95, -r * 0.6, -0.4, 0, -0.3),
      );
    case 'aureola':
      return group(at(new THREE.Mesh(new THREE.TorusGeometry(r * 0.75, 0.025, 4, 16), k.mat(s.trim, { emissive: s.glow ?? s.trim, ei: 1.4 })), 0, r * 1.45, 0, Math.PI / 2, 0, 0));
    case 'cresta': {
      const g = new THREE.Group();
      for (let i = 0; i < 4; i++) g.add(at(k.cone(r * 0.16, r * 0.5, s.second, {}, 4), 0, r * 0.95 - i * r * 0.15, -i * r * 0.38, -0.6, 0, 0));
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

  const big = def.build === 'robusto';
  const tiny = def.build === 'piccolo';
  const sc = tiny ? 0.85 : 1;
  const torsoW = big ? 0.56 : 0.44;
  const legH = big ? 0.34 : 0.4;
  const headR = tiny ? 0.27 : 0.24;

  const legL = group(at(k.box(0.15, legH, 0.16, s.second), 0, -legH / 2, 0), at(k.box(0.17, 0.08, 0.22, '#3b2f2a'), 0, -legH + 0.04, 0.03));
  const legR = legL.clone(true);
  at(legL, -0.11, legH, 0);
  at(legR, 0.11, legH, 0);
  body.add(legL, legR);

  const torsoH = 0.46;
  const torso = k.box(torsoW, torsoH, 0.3, s.main);
  at(torso, 0, legH + torsoH / 2, 0);
  body.add(torso);
  body.add(at(k.box(torsoW + 0.02, 0.07, 0.32, s.trim), 0, legH + 0.06, 0));
  if (big) body.add(at(k.box(torsoW * 0.7, 0.2, 0.05, s.trim), 0, legH + 0.28, 0.16));

  const shoulderY = legH + torsoH - 0.05;
  const armGeo = (side: number) => {
    const arm = group(at(k.box(0.12, 0.36, 0.13, s.main), 0, -0.18, 0), at(k.sph(0.075, s.skin), 0, -0.38, 0));
    at(arm, side * (torsoW / 2 + 0.07), shoulderY, 0);
    return arm;
  };
  const armR = armGeo(1);
  const armL = armGeo(-1);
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

  const head = new THREE.Group();
  at(head, 0, legH + torsoH + headR * 0.85, 0);
  head.add(k.sph(headR, s.skin, {}, 12));
  const eye = (x: number) => at(k.sph(0.035, '#1a1a1a', {}, 6), x, headR * 0.1, headR * 0.92);
  head.add(eye(-headR * 0.35), eye(headR * 0.35));
  if (hatKind !== 'cappuccio' && hatKind !== 'elmo' && hatKind !== 'velo' && hatKind !== 'chignon') {
    head.add(at(k.sph(headR * 1.02, s.second === s.main ? '#3b2f2a' : hairColor(s), {}, 8), 0, headR * 0.25, -headR * 0.15));
  }
  const ht = hat(k, hatKind, s, headR);
  if (ht) head.add(ht);
  body.add(head);

  if (def.cape) {
    const cape = k.box(torsoW * 0.95, 0.62, 0.03, s.second);
    at(cape, 0, legH + 0.2, -0.18, 0.12, 0, 0);
    body.add(cape);
  }
  if (s.glow) {
    const aura = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 24), new THREE.MeshBasicMaterial({ color: s.glow, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.03;
    root.add(aura);
  }

  body.scale.setScalar(sc);
  return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: (legH + torsoH + headR * 2) * sc, hover: 0, kind: 'umano' };
}

function hairColor(s: Skin) {
  const c = new THREE.Color(s.second);
  c.multiplyScalar(0.7);
  return '#' + c.getHexString();
}

function buildGolem(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin): Rig {
  const glow = { emissive: s.trim, ei: 1.2 };
  const legL = group(at(k.box(0.22, 0.36, 0.24, s.second), 0, -0.18, 0));
  const legR = legL.clone(true);
  at(legL, -0.17, 0.36, 0);
  at(legR, 0.17, 0.36, 0);
  body.add(legL, legR);
  body.add(at(k.box(0.7, 0.55, 0.44, s.main), 0, 0.66, 0));
  body.add(at(k.box(0.16, 0.16, 0.05, s.trim, glow), 0, 0.7, 0.23));
  const arm = (side: number) => {
    const a = group(at(k.box(0.2, 0.42, 0.2, s.main), 0, -0.2, 0), at(k.box(0.3, 0.26, 0.3, s.second), 0, -0.48, 0));
    return at(a, side * 0.47, 0.88, 0);
  };
  const armL = arm(-1);
  const armR = arm(1);
  body.add(armL, armR);
  const head = group(at(k.box(0.3, 0.24, 0.28, s.main), 0, 0, 0), at(k.box(0.2, 0.05, 0.02, s.trim, glow), 0, 0.02, 0.15));
  at(head, 0, 1.06, 0.04);
  body.add(head);
  for (const [x, y] of [
    [-0.25, 0.85],
    [0.2, 0.5],
  ])
    body.add(at(k.box(0.12, 0.1, 0.12, s.second), x, y, 0.2));
  return { root, body, legL, legR, armL, armR, head, mats: k.mats, height: 1.2, hover: 0, kind: 'umano' };
}

function buildDragon(k: Kit, root: THREE.Group, body: THREE.Group, s: Skin, hatKind: Hat): Rig {
  const glow = s.glow ? { emissive: s.glow, ei: 0.6 } : {};
  const legL = group(at(k.box(0.16, 0.28, 0.18, s.main), 0, -0.14, 0), at(k.box(0.2, 0.06, 0.24, s.trim), 0, -0.27, 0.04));
  const legR = legL.clone(true);
  at(legL, -0.15, 0.28, 0);
  at(legR, 0.15, 0.28, 0);
  body.add(legL, legR);
  const belly = k.sph(0.34, s.main, {}, 10);
  belly.scale.set(1, 1.1, 0.95);
  body.add(at(belly, 0, 0.6, 0));
  const front = k.sph(0.24, s.second, {}, 8);
  front.scale.set(1, 1.2, 0.5);
  body.add(at(front, 0, 0.58, 0.18));
  const tail = group(at(k.cone(0.14, 0.6, s.main, {}, 6), 0, 0, -0.3, -Math.PI / 2.3, 0, 0), at(k.cone(0.08, 0.14, s.trim, glow, 4), 0, 0.12, -0.62, -0.9, 0, 0));
  at(tail, 0, 0.4, -0.15);
  body.add(tail);
  const wing = (side: number) => {
    const wgeo = new THREE.BufferGeometry();
    wgeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, side * 0.55, 0.35, -0.1, side * 0.45, -0.15, -0.15], 3));
    wgeo.computeVertexNormals();
    const m = new THREE.Mesh(wgeo, new THREE.MeshStandardMaterial({ color: s.second, side: THREE.DoubleSide, flatShading: true, emissive: new THREE.Color(s.glow ?? '#000'), emissiveIntensity: s.glow ? 0.3 : 0 }));
    m.castShadow = true;
    return at(group(m), side * 0.18, 0.78, -0.2);
  };
  const wings = [wing(-1), wing(1)];
  body.add(...wings);
  const armL = group(at(k.box(0.1, 0.22, 0.1, s.main), 0, -0.1, 0));
  const armR = armL.clone(true);
  at(armL, -0.3, 0.68, 0.12);
  at(armR, 0.3, 0.68, 0.12);
  const claw = weapon(k, 'artigli', s);
  claw.position.y = -0.1;
  armR.add(claw);
  body.add(armL, armR);
  const head = new THREE.Group();
  at(head, 0, 1.05, 0.06);
  head.add(k.sph(0.27, s.main, {}, 10));
  head.add(at(k.box(0.26, 0.16, 0.24, s.main), 0, -0.07, 0.24));
  head.add(at(k.sph(0.045, '#ffffff', {}, 6), -0.13, 0.06, 0.22), at(k.sph(0.045, '#ffffff', {}, 6), 0.13, 0.06, 0.22));
  head.add(at(k.sph(0.025, '#111111', {}, 6), -0.13, 0.06, 0.26), at(k.sph(0.025, '#111111', {}, 6), 0.13, 0.06, 0.26));
  head.add(at(k.cone(0.05, 0.22, s.trim, glow, 5), -0.14, 0.26, -0.08, -0.5, 0, 0.2), at(k.cone(0.05, 0.22, s.trim, glow, 5), 0.14, 0.26, -0.08, -0.5, 0, -0.2));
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
