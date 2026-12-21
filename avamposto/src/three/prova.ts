import * as THREE from 'three';
import { PixelView } from './pixelview';
import { Chibi } from './chibi';
import { makeTree, makeWall, makeHouse, groundSlab } from './props3d';
import { TEX, toon } from './toon';

/**
 * Pagina di prova della fase 1: un sopravvissuto e due zombie che camminano e si
 * attaccano, su un pezzo di terreno con un muro, una casa e degli alberi.
 */
const params = new URLSearchParams(location.search);
const view = new PixelView(document.body, Number(params.get('rows') || 220));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#4a4640');

// --- luce: sole del pomeriggio da sinistra, cielo che riempie le ombre
const hemi = new THREE.HemisphereLight('#c4cad8', '#6a5a40', 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d0', 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 50 });
sun.shadow.bias = -0.0015;
scene.add(sun, sun.target);

// --- terreno
const grass = toon('grass', { map: TEX.grass() });
scene.add(groundSlab(44, 44, grass));
const dirt = groundSlab(6, 4, toon('dirt', { map: TEX.dirt() }), 0.01); dirt.position.x = -7; dirt.position.z = -1.5; scene.add(dirt);
const road = groundSlab(44, 2, toon('road', { map: TEX.road() }), 0.015); road.position.z = 7; scene.add(road);
const road2 = groundSlab(44, 1, toon('asphalt', { map: TEX.asphalt() }), 0.015); road2.position.z = 8.5; scene.add(road2);
const walk = groundSlab(44, 1.2, toon('sidewalk', { map: TEX.sidewalk() }), 0.12, 0.2); walk.position.z = 5.4; scene.add(walk);
// sassi e ciuffi d'erba: piccoli rilievi
const tuftGeo = new THREE.ConeGeometry(0.08, 0.22, 4), tuftMat = toon('tuft', { color: '#55622e' });
const rockGeo = new THREE.DodecahedronGeometry(0.14, 0), rockMat = toon('rock', { color: '#8a8478' });
const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, 120), rocks = new THREE.InstancedMesh(rockGeo, rockMat, 20);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let i = 0; i < 120; i++) { const x = (rnd() - 0.5) * 30, z = (rnd() - 0.5) * 18 - 4; tufts.setMatrixAt(i, m4.compose(v.set(x, 0.1, z), q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)), sc.setScalar(0.7 + rnd() * 0.8))); }
for (let i = 0; i < 20; i++) { const x = (rnd() - 0.5) * 30, z = (rnd() - 0.5) * 18 - 4; rocks.setMatrixAt(i, m4.compose(v.set(x, 0.05, z), q.setFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, 0)), sc.set(1 + rnd(), 0.6, 1 + rnd()))); }
tufts.castShadow = rocks.castShadow = true; tufts.receiveShadow = rocks.receiveShadow = true;
scene.add(tufts, rocks);

// --- muro alto, muretto, casa, alberi
const wallHi = makeWall(6, 1.6, 'brick'); wallHi.position.set(-4, 0, -6.5); scene.add(wallHi);
const wallLo = makeWall(4, 0.7, 'brick'); wallLo.position.set(-3, 0, 2.2); scene.add(wallLo);
const house = makeHouse(5.5, 4.5); house.group.position.set(5.5, 0, -5.5); scene.add(house.group);
const trees = [makeTree(3), makeTree(8), makeTree(13)];
trees[0].group.position.set(-9, 0, 3); trees[1].group.position.set(10, 0, 1.5); trees[2].group.position.set(-1, 0, -9);
for (const t of trees) scene.add(t.group);

// --- personaggi
interface Agent { c: Chibi; x: number; z: number; yaw: number; hp: number; respawn: number; speed: number }
const surv: Agent = { c: new Chibi({ kind: 'survivor', seed: 4 }), x: 0, z: 0, yaw: 0, hp: 999, respawn: 0, speed: 2.4 };
const zombies: Agent[] = [
  { c: new Chibi({ kind: 'zombie', seed: 11 }), x: -6, z: -3, yaw: 0, hp: 3, respawn: 0, speed: 1.05 },
  { c: new Chibi({ kind: 'zombie', seed: 29, shirt: '#c8c0b0' }), x: 6, z: 2, yaw: 0, hp: 3, respawn: 0, speed: 0.9 },
];
for (const a of [surv, ...zombies]) scene.add(a.c.root);
const route: [number, number][] = [[-5, 0], [3, 0.5], [3, 3.5], [-6, 3.6]];
let wp = 0;

// --- tempo: hit-stop e scossa della telecamera (in tempo reale)
let hitStopUntil = 0, trauma = 0;
function feedback(tier: 'small' | 'medium' | 'large') {
  const now = performance.now() / 1000;
  if (tier !== 'small') hitStopUntil = Math.max(hitStopUntil, now + (tier === 'large' ? 0.11 : 0.06));
  trauma = Math.min(1, trauma + (tier === 'large' ? 0.7 : tier === 'medium' ? 0.35 : 0.12));
}

const turn = (a: Agent, tx: number, tz: number, dt: number) => {
  const want = Math.atan2(tx - a.x, tz - a.z);
  let d = want - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  a.yaw += d * (1 - Math.exp(-10 * dt));
  return Math.abs(d);
};
const moveToward = (a: Agent, tx: number, tz: number, dt: number, stopAt: number) => {
  const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
  const facing = turn(a, tx, tz, dt);
  if (d <= stopAt) return 0;
  const sp = a.speed * (facing > 1.2 ? 0.3 : 1);
  const step = Math.min(d - stopAt, sp * dt);
  a.x += (dx / d) * step; a.z += (dz / d) * step;
  return step / dt;
};

function simulate(dt: number) {
  // sopravvissuto: pattuglia e colpisce lo zombie più vicino
  const alive = zombies.filter((z) => z.c.deadT < 0);
  let near: Agent | null = null, nd = 1e9;
  for (const z of alive) { const d = Math.hypot(z.x - surv.x, z.z - surv.z); if (d < nd) { nd = d; near = z; } }
  let sSpeed = 0;
  if (near && nd < 3.2) {
    if (nd > 1.25 && !surv.c.attacking) sSpeed = moveToward(surv, near.x, near.z, dt, 1.2);
    else {
      const f = turn(surv, near.x, near.z, dt);
      const target = near;
      if (f < 0.4) surv.c.attack(() => {
        if (target.c.deadT >= 0 || Math.hypot(target.x - surv.x, target.z - surv.z) > 1.7) return;
        target.hp--; feedback(target.hp <= 0 ? 'large' : 'medium');
        if (target.hp <= 0) { target.c.die(); target.respawn = 2.8; } else target.c.hit(1);
        // spinta all'indietro dello zombie
        const d = Math.hypot(target.x - surv.x, target.z - surv.z) || 1;
        target.x += ((target.x - surv.x) / d) * 0.35; target.z += ((target.z - surv.z) / d) * 0.35;
      });
    }
  } else if (!surv.c.attacking) {
    const [tx, tz] = route[wp];
    sSpeed = moveToward(surv, tx, tz, dt, 0.1);
    if (Math.hypot(tx - surv.x, tz - surv.z) < 0.3) wp = (wp + 1) % route.length;
  }
  surv.c.root.position.set(surv.x, 0, surv.z); surv.c.root.rotation.y = surv.yaw;
  surv.c.update(dt, sSpeed);

  // zombie: inseguono e attaccano; restano separati tra loro
  for (const z of zombies) {
    let zs = 0;
    if (z.c.deadT >= 0) {
      z.respawn -= dt;
      if (z.respawn <= 0) { const a = Math.random() * Math.PI * 2; z.x = surv.x + Math.cos(a) * 7; z.z = surv.z + Math.sin(a) * 5; z.hp = 3; z.c.revive(); }
    } else {
      const d = Math.hypot(surv.x - z.x, surv.z - z.z);
      if (d > 1.05 && !z.c.attacking) zs = moveToward(z, surv.x, surv.z, dt, 1.0);
      else { turn(z, surv.x, surv.z, dt); z.c.attack(() => { if (Math.hypot(surv.x - z.x, surv.z - z.z) < 1.6) { surv.c.hit(0.7); feedback('small'); } }); }
      for (const o of zombies) if (o !== z && o.c.deadT < 0) {
        const dx = z.x - o.x, dz = z.z - o.z, dd = Math.hypot(dx, dz);
        if (dd < 0.8 && dd > 0.001) { z.x += (dx / dd) * (0.8 - dd) * 0.5; z.z += (dz / dd) * (0.8 - dd) * 0.5; }
      }
    }
    z.c.root.position.set(z.x, 0, z.z); z.c.root.rotation.y = z.yaw;
    z.c.update(dt, zs);
  }
}

// --- telecamera: vista dall'alto inclinata, segue con morbidezza e guarda un po' avanti
const close = params.get('close');
const cam = new THREE.PerspectiveCamera(close ? Number(close) : 25, 1, 1, 80);
const camPos = new THREE.Vector3(surv.x, 0, surv.z);
const OFFSET = new THREE.Vector3(0, 9.2, 12);
function updateCamera(dtReal: number, dt: number) {
  const ahead = surv.c.attacking ? 0.4 : 1.2;
  const tx = surv.x + Math.sin(surv.yaw) * ahead, tz = surv.z + Math.cos(surv.yaw) * ahead;
  const k = 1 - Math.exp(-3.5 * dt);
  camPos.x += (tx - camPos.x) * k; camPos.z += (tz - camPos.z) * k;
  trauma = Math.max(0, trauma - 1.4 * dtReal);
  const sh = trauma * trauma, tt = performance.now() / 1000;
  cam.position.set(camPos.x + OFFSET.x + Math.sin(tt * 47) * 0.25 * sh, OFFSET.y + Math.sin(tt * 61) * 0.18 * sh, camPos.z + OFFSET.z);
  cam.lookAt(camPos.x, 0.9, camPos.z);
  // l'ombra segue la telecamera così copre sempre la parte visibile
  sun.position.set(camPos.x - 7, 12, camPos.z + 5);
  sun.target.position.set(camPos.x, 0, camPos.z);
}

// --- ciclo
const timer = new THREE.Timer(); timer.connect(document);
let simT = 0;
function frame(dtReal: number) {
  const now = performance.now() / 1000;
  const scale = now < hitStopUntil ? 0.05 : 1;
  const dt = dtReal * scale;
  simT += dt;
  simulate(dt);
  for (const t of trees) t.update(simT);
  house.door.rotation.y = -0.6 - Math.sin(simT * 0.7) * 0.25; // la porta cigola nel vento
  updateCamera(dtReal, dt);
  view.render(scene, cam);
}
// avanzamento rapido per gli screenshot: ?t=secondi
const skip = Number(params.get('t') || 0);
for (let i = 0; i < skip * 60; i++) frame(1 / 60);
view.renderer.setAnimationLoop(() => {
  timer.update();
  frame(Math.min(Math.max(timer.getDelta(), 0), 0.1));
});
if (params.get('debug')) view.setDebug(Number(params.get('debug')));
Object.assign(window, { renderer: view.renderer, scene, __prova: { surv, zombies, frame } });
