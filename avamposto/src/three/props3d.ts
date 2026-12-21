import * as THREE from 'three';
import { PAL, TEX, toon, worldBox } from './toon';
import { mulberry32 } from '../core/util';

const shadowed = <T extends THREE.Object3D>(o: T, cast = true, recv = true): T => {
  o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = recv; } });
  return o;
};

/** Albero low poly: tronco a 6 lati e chioma a palle sfaccettate che ondeggia nel vento. */
export function makeTree(seed = 1) {
  const r = mulberry32(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 1.4, 6), toon('bark', { map: TEX.bark() }));
  trunk.position.y = 0.7; g.add(trunk);
  const crown = new THREE.Group(); crown.position.y = 1.2; g.add(crown);
  const leaf = toon('leaves', { map: TEX.leaves() });
  const blobs: [number, number, number, number][] = [[0, 0.75, 0, 0.95], [0.5, 0.45, 0.2, 0.62], [-0.45, 0.5, -0.15, 0.66], [0.1, 1.25, -0.1, 0.6]];
  for (const [x, y, z, s] of blobs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s * (0.9 + r() * 0.2), 0), leaf);
    m.position.set(x, y, z); m.rotation.set(r() * 3, r() * 3, r() * 3); crown.add(m);
  }
  shadowed(g);
  const ph = r() * 10;
  return { group: g, update(t: number, wind = 1) {
    crown.rotation.z = Math.sin(t * 1.3 + ph) * 0.05 * wind;
    crown.rotation.x = Math.sin(t * 0.9 + ph * 2) * 0.03 * wind;
  } };
}

/** Muro con altezza vera: mattoni con il bordo superiore più chiaro. */
export function makeWall(len: number, h: number, kind: 'brick' | 'concrete' = 'brick', thick = 0.3) {
  const g = new THREE.Group();
  const mat = kind === 'brick' ? toon('brickwall', { map: TEX.brick() }) : toon('concretewall', { map: TEX.concrete() });
  const w = new THREE.Mesh(worldBox(len, h, thick), mat); w.position.y = h / 2; g.add(w);
  const cap = new THREE.Mesh(worldBox(len + 0.06, 0.08, thick + 0.08), toon('cap', { color: kind === 'brick' ? PAL.mortar : PAL.concreteL }));
  cap.position.y = h + 0.04; g.add(cap);
  return shadowed(g);
}

/** Casa: pareti con porta e finestre, tetto a due falde con tegole rosse e cornicione. */
export function makeHouse(w: number, d: number, h = 2.2) {
  const g = new THREE.Group();
  const wall = toon('plaster', { map: TEX.plaster() });
  const t = 0.22;
  const add = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); g.add(m); return m; };
  // pareti (la frontale ha il vano della porta)
  const doorW = 0.9, doorH = 1.5;
  const side = (w - doorW) / 2;
  add(new THREE.Mesh(worldBox(side, h, t), wall), -w / 2 + side / 2, h / 2, d / 2);
  add(new THREE.Mesh(worldBox(side, h, t), wall), w / 2 - side / 2, h / 2, d / 2);
  add(new THREE.Mesh(worldBox(doorW, h - doorH, t), wall), 0, doorH + (h - doorH) / 2, d / 2);
  add(new THREE.Mesh(worldBox(w, h, t), wall), 0, h / 2, -d / 2);
  add(new THREE.Mesh(worldBox(t, h, d), wall), -w / 2, h / 2, 0);
  add(new THREE.Mesh(worldBox(t, h, d), wall), w / 2, h / 2, 0);
  // zoccolo di cemento in basso
  const base = toon('plinth', { color: PAL.concreteD });
  add(new THREE.Mesh(worldBox(side + 0.02, 0.25, t + 0.04), base), -w / 2 + side / 2, 0.125, d / 2);
  add(new THREE.Mesh(worldBox(side + 0.02, 0.25, t + 0.04), base), w / 2 - side / 2, 0.125, d / 2);
  // porta socchiusa e infissi
  const wood = toon('wood', { map: TEX.wood() });
  const door = new THREE.Group(); door.position.set(-doorW / 2, 0, d / 2 + 0.02);
  const leafM = new THREE.Mesh(worldBox(doorW, doorH, 0.08), wood); leafM.position.set(doorW / 2, doorH / 2, 0); door.add(leafM);
  const knob = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), toon('knob', { color: PAL.metalL })); knob.position.set(doorW - 0.15, 0.8, 0.06); door.add(knob);
  door.rotation.y = -0.6; g.add(door);
  const frame = toon('frame', { color: PAL.woodD }), glass = toon('glass', { color: PAL.glass }), glassL = toon('glassL', { color: PAL.glassL });
  const windowAt = (x: number, z: number, rotY: number) => {
    const wg = new THREE.Group(); wg.position.set(x, 1.25, z); wg.rotation.y = rotY;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.1), frame); wg.add(f);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.1), glass); gl.position.z = 0.02; wg.add(gl);
    const shine = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.1), glassL); shine.position.set(-0.18, 0.06, 0.03); wg.add(shine);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.11), frame); bar.position.z = 0.03; wg.add(bar);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.2), base); sill.position.set(0, -0.4, 0.06); wg.add(sill);
    g.add(wg);
  };
  windowAt(-w / 2 + side / 2, d / 2 + 0.1, 0); windowAt(w / 2 - side / 2, d / 2 + 0.1, 0);
  windowAt(w / 2 + 0.1, 0, Math.PI / 2); windowAt(-w / 2 - 0.1, 0, -Math.PI / 2);
  // pavimento interno di legno
  add(new THREE.Mesh(worldBox(w - t, 0.04, d - t), toon('floorwood', { map: TEX.wood() })), 0, 0.02, 0);
  // tetto a due falde: due lastre inclinate + timpani
  const roof = new THREE.Group(); roof.position.y = h; g.add(roof);
  const rise = Math.min(1.3, d * 0.36), over = 0.3;
  const slope = Math.hypot(d / 2 + over, rise), ang = Math.atan2(rise, d / 2 + over);
  const tiles = toon('roof', { map: TEX.roof() });
  for (const sz of [1, -1]) {
    const s = new THREE.Mesh(worldBox(w + over * 2, 0.14, slope), tiles);
    s.position.set(0, rise / 2, sz * (d / 2 + over) / 2); s.rotation.x = sz * ang; roof.add(s);
  }
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(w + over * 2 + 0.04, 0.12, 0.22), toon('ridge', { color: PAL.roofRedD }));
  ridge.position.y = rise + 0.04; roof.add(ridge);
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  const gableGeo = new THREE.ExtrudeGeometry(tri, { depth: t, bevelEnabled: false });
  for (const sx of [1, -1]) {
    const gm = new THREE.Mesh(gableGeo, toon('gable', { color: PAL.plasterD }));
    gm.rotation.y = Math.PI / 2; gm.position.set(sx > 0 ? w / 2 - t / 2 : -w / 2 - t / 2, 0, 0); roof.add(gm);
  }
  return { group: shadowed(g), roof, door };
}

/** Terreno: lastre sottili con UV in unità mondo (una texture da 16 pixel per casella). */
export function groundSlab(w: number, d: number, mat: THREE.Material, y = 0, h = 0.1) {
  const m = new THREE.Mesh(worldBox(w, h, d), mat);
  m.position.y = y - h / 2; m.receiveShadow = true;
  return m;
}
