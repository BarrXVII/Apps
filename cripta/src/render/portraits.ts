// Ritratti degli eroi per le carte: un piccolo renderer fuori schermo, con cache per eroe e skin.
import * as THREE from 'three';
import { heroById, skinOf } from '../game/heroes';
import { animateRig, buildHero } from './models';
import { pixelateSprite } from './pixel';

let renderer: THREE.WebGLRenderer | null = null;
const cache = new Map<string, string>();
// Piccoli apposta: la carta li ingrandisce a blocchi (pixel art).
const W = 84;
const H = 98;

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
  const r = setup();
  const def = heroById(heroId);
  const skin = skinOf(def, skinId);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#e8ecff', '#4a3a30', 2.3));
  const key1 = new THREE.DirectionalLight('#fff2dd', 3.0);
  key1.position.set(2, 3, 4);
  scene.add(key1);
  const rim = new THREE.DirectionalLight(skin.glow ?? '#9fb4ff', 1.6);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  const rig = buildHero(def, skin);
  animateRig(rig, 0.4, false, 9, 9);
  rig.root.rotation.y = -0.45;
  const h = rig.height;
  scene.add(rig.root);
  const fill = new THREE.DirectionalLight('#c8d4ff', 1.2);
  fill.position.set(-2, 1, 3);
  scene.add(fill);
  // inquadratura stretta: la figura riempie quasi tutto il ritratto
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
  const d = 0.75 + h * 2.05;
  cam.position.set(0.12, h * 0.66, d);
  cam.lookAt(0, h * 0.5, 0);
  r.render(scene, cam);
  const url = pixelateSprite(r.domElement).toDataURL('image/png');
  cache.set(key, url);
  return url;
}
