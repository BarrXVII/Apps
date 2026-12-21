// La forgia di Gualtiero in piccolo, nella sua finestra: l'arma distesa sull'incudine davanti
// alla brace. Forgiando, il martello si alza (anticipazione), cala di colpo e la lama manda
// scintille e un lampo; il metallo arrossa e si raffredda nella sua luce nuova, con le rune
// che compaiono. L'elemento entra con un vortice del suo colore, la gemma con un tintinnio.
// Renderer a parte, a bassa risoluzione e ingrandito a pixel netti come il resto del gioco.
import * as THREE from 'three';
import { buildWeapon, type WeaponLook } from './models';

export interface ForgePreview {
  canvas: HTMLCanvasElement;
  /** mostra un'arma (o nessuna) sull'incudine */
  show(look: WeaponLook | null): void;
  /** colpi di martello; all'ultimo l'arma diventa `after` */
  strike(hits: number, color: string, after: WeaponLook | null, done?: () => void): void;
  /** l'elemento entra nell'arma con un vortice, poi un colpo di martello */
  infuse(color: string, after: WeaponLook | null, done?: () => void): void;
  /** una gemma scatta nell'incastro */
  gem(color: string, after: WeaponLook | null, done?: () => void): void;
  busy(): boolean;
  dispose(): void;
}

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, '#ffffffff');
  grad.addColorStop(0.25, '#ffffffcc');
  grad.addColorStop(0.6, '#ffffff33');
  grad.addColorStop(1, '#ffffff00');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

/** Stella a quattro punte morbide: il lampo del colpo (non un cerchio, non un quadrato). */
function starTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const dx = (x - 31.5) / 32, dy = (y - 31.5) / 32;
      const r = Math.hypot(dx, dy);
      const rays = Math.max(0, 1 - Math.abs(dx) * 9) * Math.max(0, 1 - Math.abs(dy)) + Math.max(0, 1 - Math.abs(dy) * 9) * Math.max(0, 1 - Math.abs(dx));
      const a = Math.min(1, Math.max(0, 1 - r * 2.2) + rays * 0.9);
      img.data.set([255, 255, 255, Math.round(a * 255)], (y * 64 + x) * 4);
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

const ease = {
  out: (k: number) => 1 - Math.pow(1 - k, 3),
  in: (k: number) => k * k * k,
};

export function forgePreview(w = 150, hgt = 112): ForgePreview | null {
  const canvas = document.createElement('canvas');
  canvas.className = 'forge-3d';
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
  const cam = new THREE.PerspectiveCamera(36, w / hgt, 0.1, 40);
  const camBase = new THREE.Vector3(0.15, 1.95, 3.25);
  cam.position.copy(camBase);
  cam.lookAt(0, 0.72, 0);
  scene.add(new THREE.HemisphereLight('#ffd8b0', '#2a1a14', 1.1));
  const key = new THREE.DirectionalLight('#fff0d8', 1.6);
  key.position.set(2, 4, 3);
  scene.add(key);
  // luce calda da davanti: il piano dell'incudine e l'arma si leggono anche nel buio della bottega
  const fill = new THREE.DirectionalLight('#ffd0a0', 0.9);
  fill.position.set(-1.5, 2.5, 4);
  scene.add(fill);
  // la brace dietro l'incudine: luce arancio che respira
  const fire = new THREE.PointLight('#ff7a2a', 9, 5, 1.6);
  fire.position.set(-0.6, 0.6, -1.2);
  scene.add(fire);
  // luce del colpo (si accende per un attimo)
  const flashL = new THREE.PointLight('#fff1c0', 0, 4, 1.5);
  flashL.position.set(0, 1.1, 0.6);
  scene.add(flashL);

  const owned: { geo: THREE.BufferGeometry[]; mat: THREE.Material[]; tex: THREE.Texture[] } = { geo: [], mat: [], tex: [] };
  const std = (color: string, o: { emissive?: string; ei?: number; metal?: number; rough?: number } = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, flatShading: true, metalness: o.metal ?? 0.5, roughness: o.rough ?? 0.6, emissive: new THREE.Color(o.emissive ?? '#000000'), emissiveIntensity: o.ei ?? 1 });
    owned.mat.push(m);
    return m;
  };
  const mesh = (geo: THREE.BufferGeometry, m: THREE.Material) => {
    owned.geo.push(geo);
    return new THREE.Mesh(geo, m);
  };

  // ── incudine: base a tronco, collo stretto, piano largo col corno ──
  const anvil = new THREE.Group();
  const iron = std('#666876', { metal: 0.55, rough: 0.5 });
  const ironDark = std('#41414c', { metal: 0.5, rough: 0.6 });
  const face = std('#b4b6c4', { metal: 0.7, rough: 0.32 });
  const base = mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.28, 4), ironDark);
  base.rotation.y = Math.PI / 4;
  base.position.y = 0.14;
  const waist = mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.3, 4), iron);
  waist.rotation.y = Math.PI / 4;
  waist.position.y = 0.42;
  const top = mesh(new THREE.BoxGeometry(1.15, 0.2, 0.46), iron);
  top.position.y = 0.66;
  const plate = mesh(new THREE.BoxGeometry(1.1, 0.03, 0.42), face);
  plate.position.y = 0.775;
  const horn = mesh(new THREE.ConeGeometry(0.17, 0.55, 6), iron);
  horn.rotation.z = Math.PI / 2;
  horn.position.set(-0.84, 0.69, 0);
  const heel = mesh(new THREE.BoxGeometry(0.18, 0.12, 0.34), ironDark);
  heel.position.set(0.64, 0.62, 0);
  anvil.add(base, waist, top, plate, horn, heel);
  // ceppo di legno sotto
  const stump = mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.22, 9), std('#5a3a22', { metal: 0, rough: 0.9 }));
  stump.position.y = -0.11;
  anvil.add(stump);
  scene.add(anvil);

  // ── brace: sassi accesi ──
  const coals = new THREE.Group();
  const coalHot = std('#3a1a10', { emissive: '#ff5a10', ei: 1.4, metal: 0, rough: 0.9 });
  const coalWarm = std('#2a1410', { emissive: '#ff9a3a', ei: 0.7, metal: 0, rough: 0.9 });
  for (let i = 0; i < 9; i++) {
    const c = mesh(new THREE.DodecahedronGeometry(0.12 + (i % 3) * 0.04, 0), i % 2 ? coalHot : coalWarm);
    c.position.set(-1.3 + i * 0.32, -0.12 + (i % 2) * 0.05, -1.6 - (i % 3) * 0.12);
    c.rotation.set(i, i * 2, 0);
    coals.add(c);
  }
  scene.add(coals);

  // ── martello: manico e testa, ruota attorno alla mano (fuori campo a destra) ──
  const hammer = new THREE.Group();
  const handle = mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.3, 6), std('#6a4a2a', { metal: 0, rough: 0.85 }));
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -0.65;
  const head = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.42, 8), std('#5a5a66', { metal: 0.8, rough: 0.35 }));
  head.position.x = -1.25;
  const band = mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.08, 8), std('#c9a227', { metal: 0.9, rough: 0.3 }));
  band.position.x = -1.25;
  hammer.add(handle, head, band);
  hammer.position.set(1.55, 0.98, 0.05);
  scene.add(hammer);
  // a riposo la testa aspetta sopra l'incudine; si alza (fuori campo) e cala sul ferro
  const REST = -0.5;
  const RAISE = -1.2;
  const HIT = 0.06;
  hammer.rotation.z = REST;

  // ── l'arma ──
  const holder = new THREE.Group();
  holder.position.set(0, 0.86, 0.02);
  scene.add(holder);
  let wObj: { obj: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; runes: THREE.Object3D | null } | null = null;
  const heat = new THREE.Color('#ff8a3a');
  const dropWeapon = () => {
    if (!wObj) return;
    holder.remove(wObj.obj);
    wObj.obj.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const m of wObj.mats) m.dispose();
    wObj = null;
  };
  const putWeapon = (look: WeaponLook | null) => {
    dropWeapon();
    if (!look) return;
    const b = buildWeapon(look);
    const box = new THREE.Box3().setFromObject(b.obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    b.obj.position.sub(center);
    const inner = new THREE.Group();
    inner.add(b.obj);
    inner.scale.setScalar(1.45 / Math.max(0.01, size.x, size.y, size.z));
    // distesa di traverso sull'incudine, un po' girata verso chi guarda
    inner.rotation.set(-1.25, 0, Math.PI / 2);
    const outer = new THREE.Group();
    outer.add(inner);
    holder.add(outer);
    for (const m of b.mats) {
      m.userData.e0 = m.emissive.clone();
      m.userData.ei0 = m.emissiveIntensity;
    }
    wObj = { obj: outer, mats: b.mats, runes: b.runes };
  };
  /** 0 = colore suo, 1 = rovente */
  const setHeat = (k: number) => {
    if (!wObj) return;
    for (const m of wObj.mats) {
      m.emissive.copy(m.userData.e0 as THREE.Color).lerp(heat, k);
      m.emissiveIntensity = (m.userData.ei0 as number) * (1 - k) + 1.6 * k;
    }
  };

  // ── scintille e lampi: sprite morbidi da un pool ──
  const glowTex = glowTexture();
  const starTex = starTexture();
  owned.tex.push(glowTex, starTex);
  const sm = (color: string) => {
    const m = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
    owned.mat.push(m);
    return m;
  };
  const hot = sm('#fff1c0');
  const orange = sm('#ff8a2a');
  const elem = sm('#ffffff');
  type Spark = { s: THREE.Sprite; vx: number; vy: number; vz: number; life: number; max: number; size: number; g: number; swirl?: { a: number; r: number; y: number; w: number } };
  const pool: THREE.Sprite[] = [];
  const sparks: Spark[] = [];
  for (let i = 0; i < 90; i++) {
    const s = new THREE.Sprite(hot);
    s.visible = false;
    scene.add(s);
    pool.push(s);
  }
  const emit = (mat: THREE.SpriteMaterial, x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, g: number, swirl?: Spark['swirl']) => {
    const s = pool.pop();
    if (!s) return;
    s.material = mat;
    s.position.set(x, y, z);
    s.visible = true;
    sparks.push({ s, vx, vy, vz, life: max, max, size, g, swirl });
  };
  const flashMat = new THREE.SpriteMaterial({ map: starTex, color: '#fff6d8', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  owned.mat.push(flashMat);
  const flash = new THREE.Sprite(flashMat);
  flash.position.set(0.3, 0.95, 0.25);
  flash.visible = false;
  scene.add(flash);
  let flashT = 0;
  // braci che salgono sempre dalla forgia
  let emberT = 0;

  // ── coda delle azioni ──
  type Step = { t: number; dur: number; run: (k: number, first: boolean) => void };
  let steps: Step[] = [];
  let shake = 0;
  let after: WeaponLook | null | undefined;
  let doneCb: (() => void) | undefined;
  let curLook: WeaponLook | null = null;
  const queue = (dur: number, run: Step['run']) => steps.push({ t: -1, dur, run });

  const blow = (color: string, last: boolean) => {
    // alza (anticipazione lenta) … e giù di colpo
    queue(0.42, (k) => (hammer.rotation.z = REST + (RAISE - REST) * ease.out(k)));
    queue(0.1, (k) => (hammer.rotation.z = RAISE + (HIT - RAISE) * ease.in(k)));
    queue(0.001, () => {
      // il colpo: lampo, luce, scossa e una fontana di scintille
      flash.visible = true;
      flashT = last ? 0.38 : 0.22;
      flashMat.color.set(last ? '#ffffff' : '#fff1c0');
      flashL.intensity = last ? 30 : 16;
      flashL.color.set(color);
      shake = last ? 0.16 : 0.09;
      const n = last ? 44 : 26;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI - Math.PI;
        const sp = 1.6 + Math.random() * 2.8;
        emit(i % 3 === 0 ? hot : i % 3 === 1 ? orange : elem, 0.3 + (Math.random() - 0.5) * 0.3, 0.92, 0.2, Math.cos(a) * sp * 0.9, 1.4 + Math.random() * 2.6, (Math.random() - 0.3) * 1.2, 0.45 + Math.random() * 0.5, 0.06 + Math.random() * 0.05, 6.5);
      }
      setHeat(1);
      if (last && after !== undefined) {
        curLook = after;
        putWeapon(after);
        setHeat(1);
      }
      onStrike?.(last);
    });
    // rimbalza su e torna a riposo mentre il metallo si raffredda
    queue(last ? 0.9 : 0.35, (k) => {
      hammer.rotation.z = HIT + (REST - HIT) * ease.out(k);
      setHeat(1 - ease.out(k));
    });
  };
  let onStrike: ((last: boolean) => void) | undefined;

  let raf = 0;
  let last = performance.now();
  let t = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    // azioni in coda, una dopo l'altra
    let budget = dt;
    while (steps.length && budget > 0) {
      const s = steps[0];
      const first = s.t < 0;
      if (first) s.t = 0;
      s.t += budget;
      const k = Math.min(1, s.t / s.dur);
      s.run(k, first);
      if (k < 1) break;
      budget = s.t - s.dur;
      steps.shift();
      if (!steps.length) {
        const cb = doneCb;
        doneCb = undefined;
        cb?.();
      }
    }
    fire.intensity = 8 + Math.sin(t * 7) * 1.2 + Math.sin(t * 13) * 0.6;
    coalHot.emissiveIntensity = 1.3 + Math.sin(t * 5) * 0.25;
    flashL.intensity *= Math.pow(0.0015, dt);
    if (flashT > 0) {
      flashT -= dt;
      const k = Math.max(0, flashT / 0.38);
      flash.scale.setScalar(0.6 + (1 - k) * 1.6);
      flashMat.opacity = Math.min(1, k * 2.2);
      flashMat.rotation += dt * 2;
      if (flashT <= 0) flash.visible = false;
    }
    if (shake > 0) {
      shake = Math.max(0, shake - dt * 0.6);
      cam.position.set(camBase.x + (Math.random() - 0.5) * shake, camBase.y + (Math.random() - 0.5) * shake, camBase.z);
    } else cam.position.copy(camBase);
    if (wObj?.runes) wObj.runes.rotation.y = t * 1.6;
    emberT -= dt;
    if (emberT <= 0) {
      emberT = 0.12;
      emit(orange, -1.2 + Math.random() * 2.4, -0.05, -1.6, (Math.random() - 0.5) * 0.2, 0.6 + Math.random() * 0.5, 0, 1.4, 0.04, -0.1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt;
      if (p.swirl) {
        // vortice: gira stringendosi verso l'arma
        const sw = p.swirl;
        const k = 1 - p.life / p.max;
        sw.a += sw.w * dt * (1 + k * 2);
        const r = sw.r * (1 - ease.in(k));
        p.s.position.set(Math.cos(sw.a) * r, sw.y + (0.95 - sw.y) * ease.in(k), Math.sin(sw.a) * r * 0.5 + 0.15);
      } else {
        p.vy -= p.g * dt;
        p.s.position.x += p.vx * dt;
        p.s.position.y += p.vy * dt;
        p.s.position.z += p.vz * dt;
        // le scintille rimbalzano sul piano dell'incudine
        if (p.s.position.y < 0.8 && Math.abs(p.s.position.x) < 0.58 && Math.abs(p.s.position.z) < 0.22 && p.vy < 0) p.vy *= -0.35;
      }
      p.s.scale.setScalar(p.size * (0.4 + 0.6 * Math.max(0, p.life / p.max)) * 2);
      if (p.life <= 0) {
        p.s.visible = false;
        pool.push(p.s);
        sparks.splice(i, 1);
      }
    }
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);

  const begin = (color: string, aft: WeaponLook | null, done?: () => void) => {
    steps = [];
    elem.color.set(color);
    after = aft;
    doneCb = done;
  };

  return {
    canvas,
    show(look) {
      if (steps.length) return;
      curLook = look;
      putWeapon(look);
    },
    strike(hits, color, aft, done) {
      begin(color, aft, done);
      onStrike = undefined;
      for (let i = 0; i < hits; i++) blow(color, i === hits - 1);
    },
    infuse(color, aft, done) {
      begin(color, aft, done);
      // l'essenza sale dalla brace e gira attorno all'arma stringendosi
      queue(0.001, () => {
        for (let i = 0; i < 40; i++) emit(i % 4 ? elem : hot, 0, 0, 0, 0, 0, 0, 0.8 + Math.random() * 0.5, 0.09 + Math.random() * 0.06, 0, { a: Math.random() * Math.PI * 2, r: 0.9 + Math.random() * 0.4, y: 1.2 + Math.random() * 0.4, w: 5 + Math.random() * 3 });
        flashL.color.set(color);
        flashL.intensity = 10;
      });
      queue(1.1, (k) => {
        setHeat(Math.sin(k * Math.PI) * 0.7);
        // il vortice continua finché l'essenza non è tutta dentro l'arma
        if (k < 0.75 && Math.random() < 0.7) emit(Math.random() < 0.8 ? elem : hot, 0, 0, 0, 0, 0, 0, 0.7 + Math.random() * 0.4, 0.08 + Math.random() * 0.05, 0, { a: Math.random() * Math.PI * 2, r: 0.9 + Math.random() * 0.4, y: 1.2 + Math.random() * 0.4, w: 6 + Math.random() * 3 });
      });
      blow(color, true);
    },
    gem(color, aft, done) {
      begin(color, aft, done);
      queue(0.001, () => {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          emit(i % 2 ? elem : hot, 0, 0.9, 0.2, Math.cos(a) * 1.4, Math.sin(a) * 1.4 + 0.6, 0.2, 0.5, 0.05, 1.5);
        }
        flash.visible = true;
        flashT = 0.25;
        flashMat.color.set(color);
        flashL.color.set(color);
        flashL.intensity = 12;
        if (after !== undefined) {
          curLook = after;
          putWeapon(after);
        }
      });
      queue(0.5, () => {});
    },
    busy: () => steps.length > 0,
    dispose() {
      cancelAnimationFrame(raf);
      dropWeapon();
      void curLook;
      for (const g of owned.geo) g.dispose();
      for (const m of owned.mat) m.dispose();
      for (const x of owned.tex) x.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
