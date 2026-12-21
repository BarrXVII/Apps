// Ritratti degli eroi per le carte: un piccolo renderer fuori schermo, con cache per eroe e skin.
import * as THREE from 'three';
import { heroById, skinOf } from '../game/heroes';
import { animateRig, buildEnemy, buildHero, type Rig } from './models';
import { ENEMY_BY_ID } from '../game/enemies';
import { pixelateSprite } from './pixel';
import { retroizeScene } from './retro';

let renderer: THREE.WebGLRenderer | null = null;
const cache = new Map<string, string>();
// Piccoli apposta: la carta li ingrandisce a blocchi (pixel art).
const W = 128;
const H = 150;

function setup() {
  if (renderer) return renderer;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.45;
  return renderer;
}

export function portrait(heroId: string, skinId = 'base'): string {
  const key = `${heroId}:${skinId}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const def = heroById(heroId);
  const skin = skinOf(def, skinId);
  const url = snap(buildHero(def, skin), skin.glow ?? '#9fb4ff');
  cache.set(key, url);
  return url;
}

/** Il volto di un mostro per il medaglione del bestiario: chi sta in piedi si vede a mezzo busto. */
export function enemyFace(id: string): string {
  const key = `volto:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const def = ENEMY_BY_ID[id];
  const rig = buildEnemy(def);
  const url = snap(rig, def.accent, true, rig.kind === 'umano' && !!rig.head);
  cache.set(key, url);
  return url;
}

/** Ritratto di un mostro o boss (per il bestiario e i controlli). */
export function enemyPortrait(id: string): string {
  const key = `mostro:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const def = ENEMY_BY_ID[id];
  const url = snap(buildEnemy(def), def.accent, true);
  cache.set(key, url);
  return url;
}

function snap(rig: Rig, rimColor: string, fit = false, busto = false): string {
  const r = setup();
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#e8ecff', '#4a3a30', 2.3));
  const key1 = new THREE.DirectionalLight('#fff2dd', 3.0);
  key1.position.set(2, 3, 4);
  scene.add(key1);
  const rim = new THREE.DirectionalLight(rimColor, 1.6);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  animateRig(rig, 0.4, false, 9, 9);
  rig.root.rotation.y = -0.45;
  scene.add(rig.root);
  let h = rig.height + rig.hover;
  let cy = h * 0.5;
  let cx = 0;
  if (busto) {
    rig.root.updateMatrixWorld(true);
    const p = rig.head!.getWorldPosition(new THREE.Vector3());
    h = rig.height * 0.36;
    cx = p.x;
    cy = p.y - rig.height * 0.01;
  } else if (fit) {
    // i mostri larghi (ragni, pipistrelli) vengono inquadrati per intero
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = box.getSize(new THREE.Vector3());
    h = Math.max(size.y, size.x * 0.95, size.z * 0.6);
    cy = (box.min.y + box.max.y) / 2;
  }
  const fill = new THREE.DirectionalLight('#c8d4ff', 1.2);
  fill.position.set(-2, 1, 3);
  scene.add(fill);
  // inquadratura stretta: la figura riempie quasi tutto il ritratto
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
  const d = 0.75 + h * 2.05;
  cam.position.set(cx + 0.12, cy + h * 0.16, d + (busto ? rig.height * 0.12 : 0));
  cam.lookAt(cx, cy, 0);
  retroizeScene(scene);
  r.render(scene, cam);
  return pixelateSprite(r.domElement).toDataURL('image/png');
}
