// Anteprima 3D dell'eroe nella schermata dell'equipaggiamento: un piccolo renderer a parte,
// disegnato a bassa risoluzione e ingrandito a pixel netti come il resto del gioco.
import * as THREE from 'three';
import { buildHero, buildWeapon, animateRig, type Rig } from './models';
import type { Weapon } from '../game/heroes';
import { skinOf, type HeroDef } from '../game/heroes';
import { ARMA_BY_ID } from '../game/weapons';
import type { GearDef } from '../game/gear';

export interface HeroPreview {
  canvas: HTMLCanvasElement;
  show(def: HeroDef, skin: string, arma?: string, gear?: readonly GearDef[]): void;
  /** un piccolo salto di gioia quando indossa qualcosa */
  cheer(color: string): void;
  dispose(): void;
}

export function heroPreview(w = 104, hgt = 132): HeroPreview | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'eq-3d';
  canvas.width = w;
  canvas.height = hgt;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(w, hgt, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, w / hgt, 0.1, 30);
  cam.position.set(0, 1.45, 4.5);
  cam.lookAt(0, 0.95, 0);
  scene.add(new THREE.HemisphereLight('#c8d4ff', '#3a2a20', 1.25));
  const key = new THREE.DirectionalLight('#fff0d8', 2.1);
  key.position.set(2.5, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fb4ff', 1.2);
  rim.position.set(-3, 2.5, -2.5);
  scene.add(rim);
  // piedistallo di pietra con un anello di rune che gira piano
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.22, 12), new THREE.MeshStandardMaterial({ color: '#4a4258', roughness: 0.9, flatShading: true }));
  ped.position.y = -0.11;
  scene.add(ped);
  const runes = new THREE.Group();
  const runeMat = new THREE.MeshBasicMaterial({ color: '#b98cff', toneMapped: false });
  for (let i = 0; i < 10; i++) {
    const r = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), runeMat);
    const a = (i / 10) * Math.PI * 2;
    r.position.set(Math.cos(a) * 0.98, 0.02, Math.sin(a) * 0.98);
    runes.add(r);
  }
  scene.add(runes);
  // scintille che salgono quando indossa un pezzo
  const sparkGeo = new THREE.OctahedronGeometry(0.045, 0);
  const sparks: { m: THREE.Mesh; v: THREE.Vector3; life: number }[] = [];
  let rig: Rig | null = null;
  let t = 0;
  let jump = 0;
  let raf = 0;
  let last = performance.now();
  const dropRig = () => {
    if (!rig) return;
    scene.remove(rig.root);
    rig.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const m of rig.mats) m.dispose();
    rig = null;
  };
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    runes.rotation.y += dt * 0.6;
    if (rig) {
      jump = Math.max(0, jump - dt * 2.2);
      const hop = Math.sin(jump * Math.PI) * 0.35;
      rig.root.position.y = hop;
      // gira lento per mostrarsi da tutti i lati, con una pausa davanti
      rig.root.rotation.y = Math.sin(t * 0.55) * 0.9;
      animateRig(rig, t, false, 9, jump > 0 ? 0.25 * (1 - jump) : 9);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life -= dt;
      s.v.y -= dt * 1.2;
      s.m.position.addScaledVector(s.v, dt);
      s.m.rotation.y += dt * 6;
      s.m.scale.setScalar(Math.max(0.01, s.life / 0.9));
      if (s.life <= 0) {
        scene.remove(s.m);
        (s.m.material as THREE.Material).dispose();
        sparks.splice(i, 1);
      }
    }
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    canvas,
    show(def, skin, arma, gear) {
      dropRig();
      const a = arma ? ARMA_BY_ID[arma] : undefined;
      rig = buildHero(def, skinOf(def, skin), a && a.cls === def.attack ? a : undefined, gear);
      rig.root.scale.setScalar(1.2);
      scene.add(rig.root);
    },
    cheer(color) {
      jump = 1;
      for (let i = 0; i < 18; i++) {
        const m = new THREE.Mesh(sparkGeo, new THREE.MeshBasicMaterial({ color, toneMapped: false }));
        const a = Math.random() * Math.PI * 2;
        const r = 0.3 + Math.random() * 0.4;
        m.position.set(Math.cos(a) * r, 0.3 + Math.random() * 1.4, Math.sin(a) * r);
        scene.add(m);
        sparks.push({ m, v: new THREE.Vector3(Math.cos(a) * 0.6, 1.2 + Math.random() * 1.4, Math.sin(a) * 0.6), life: 0.6 + Math.random() * 0.4 });
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      dropRig();
      for (const s of sparks) (s.m.material as THREE.Material).dispose();
      sparkGeo.dispose();
      runeMat.dispose();
      ped.geometry.dispose();
      (ped.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export interface WeaponPreview {
  canvas: HTMLCanvasElement;
  dispose(): void;
}

/**
 * L'arma appena trovata, in 3D: sospesa su un bagliore del suo colore, gira piano su se stessa e
 * oscilla come se galleggiasse, con scintille che salgono. Stesso stile a pixel netti del gioco.
 */
export function weaponPreview(a: { look: Weapon; glow?: string; trim?: string }, rarityColor: string, w = 128, hgt = 128): WeaponPreview | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'arma-3d';
  canvas.width = w;
  canvas.height = hgt;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  const glow = a.glow ?? rarityColor;
  renderer.setPixelRatio(1);
  renderer.setSize(w, hgt, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, w / hgt, 0.1, 30);
  cam.position.set(0, 0.2, 3.6);
  cam.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight('#d8e0ff', '#3a2a20', 1.3));
  const key = new THREE.DirectionalLight('#fff0d8', 2.4);
  key.position.set(2, 3, 3);
  scene.add(key);
  const tint = new THREE.PointLight(glow, 6, 4, 1.6);
  tint.position.set(0, -0.6, 0.8);
  scene.add(tint);
  // alone morbido del colore dell'arma dietro di lei
  const haloTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, '#ffffffcc');
    grad.addColorStop(0.35, '#ffffff55');
    grad.addColorStop(1, '#ffffff00');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
    return t;
  })();
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, color: glow, transparent: true, depthWrite: false, toneMapped: false });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(2.4);
  halo.position.z = -0.6;
  scene.add(halo);
  const { obj, mats } = buildWeapon(a);
  const holder = new THREE.Group();
  // l'arma si guarda per intero: in diagonale, centrata sul suo ingombro
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const s = 2.0 / Math.max(0.01, size.x, size.y, size.z);
  holder.scale.setScalar(s);
  holder.rotation.z = -Math.PI / 4;
  holder.add(obj);
  const spin = new THREE.Group();
  spin.add(holder);
  scene.add(spin);
  const sparkGeo = new THREE.OctahedronGeometry(0.035, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: glow, toneMapped: false, transparent: true });
  const sparks: { m: THREE.Mesh; v: number; life: number; max: number }[] = [];
  let t = 0;
  let raf = 0;
  let last = performance.now();
  let spawn = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    // entrata: arriva dal basso con un piccolo rimbalzo, poi galleggia
    const intro = Math.min(1, t / 0.6);
    const back = 1 + 2.7 * Math.pow(intro - 1, 3) + 1.7 * Math.pow(intro - 1, 2);
    spin.position.y = (1 - back) * -1.2 + Math.sin(t * 2) * 0.06;
    // oscilla mostrando il fianco (una lancia vista di taglio sarebbe una riga)
    spin.rotation.y = 0.35 + Math.sin(t * 0.9) * 0.75;
    halo.material.opacity = 0.55 + Math.sin(t * 3) * 0.15;
    halo.scale.setScalar(2.2 + Math.sin(t * 3) * 0.15);
    tint.intensity = 5 + Math.sin(t * 3) * 1.5;
    spawn -= dt;
    if (spawn <= 0 && sparks.length < 24) {
      spawn = 0.06;
      const m = new THREE.Mesh(sparkGeo, sparkMat);
      const ang = Math.random() * Math.PI * 2;
      const r = 0.25 + Math.random() * 0.6;
      m.position.set(Math.cos(ang) * r, -0.9, Math.sin(ang) * r * 0.5);
      scene.add(m);
      const max = 0.9 + Math.random() * 0.7;
      sparks.push({ m, v: 0.8 + Math.random() * 0.9, life: max, max });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt;
      p.m.position.y += p.v * dt;
      p.m.rotation.y += dt * 5;
      p.m.scale.setScalar(Math.max(0.01, Math.sin((p.life / p.max) * Math.PI)));
      if (p.life <= 0) {
        scene.remove(p.m);
        sparks.splice(i, 1);
      }
    }
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    canvas,
    dispose() {
      cancelAnimationFrame(raf);
      obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      for (const m of mats) m.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      haloMat.dispose();
      haloTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
