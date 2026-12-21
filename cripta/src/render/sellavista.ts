// La cavalcatura in vetrina nella finestra della stalla: gira piano su un prato, fa due passi, e si
// impenna quando la si sceglie. Più i ritratti fermi per le quattro schede.
import * as THREE from 'three';
import type { MountId } from '../game/cavalcature';
import { buildMount, type MountRig } from './cavalcature';
import { andatura, nuovoMoto, type Moto } from './cavalli';
import { puffTex } from './fxtex';

function luci(s: THREE.Scene) {
  s.add(new THREE.HemisphereLight('#e4ecff', '#4a3a28', 1.7));
  const k = new THREE.DirectionalLight('#fff0d4', 2.6);
  k.position.set(2.5, 4, 3.5);
  const r = new THREE.DirectionalLight('#9fc4ff', 1.3);
  r.position.set(-3, 2, -3);
  s.add(k, r);
}

const buttate = (m: MountRig) => m.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());

const foto = new Map<MountId, string>();
let fotografo: THREE.WebGLRenderer | null = null;
/** Ritratto fermo di tre quarti, fatto una volta sola. */
export function mountPortrait(id: MountId): string {
  const c = foto.get(id);
  if (c) return c;
  if (!fotografo) {
    fotografo = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    fotografo.setSize(260, 220, false);
    fotografo.toneMapping = THREE.ACESFilmicToneMapping;
    fotografo.toneMappingExposure = 1.4;
  }
  const s = new THREE.Scene();
  luci(s);
  const m = buildMount(id, true);
  m.root.rotation.y = -0.75;
  s.add(m.root);
  m.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m.root);
  const cam = new THREE.PerspectiveCamera(24, 260 / 220, 0.1, 30);
  const cy = (box.min.y + box.max.y) / 2;
  const d = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * 0.86) * 2.55 + 0.6;
  cam.position.set((box.min.x + box.max.x) / 2, cy + d * 0.14, d);
  cam.lookAt((box.min.x + box.max.x) / 2, cy, 0);
  fotografo.render(s, cam);
  const url = fotografo.domElement.toDataURL('image/png');
  buttate(m);
  foto.set(id, url);
  return url;
}

export interface MountPreview {
  canvas: HTMLCanvasElement;
  show(id: MountId): void;
  cheer(): void;
  dispose(): void;
}

export function mountPreview(): MountPreview | null {
  const canvas = document.createElement('canvas');
  let r: THREE.WebGLRenderer;
  try {
    r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.35;
  const s = new THREE.Scene();
  luci(s);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.9), new THREE.MeshBasicMaterial({ map: puffTex(), color: '#000000', transparent: true, opacity: 0.7, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.01;
  const piatto = new THREE.Group();
  piatto.add(blob);
  s.add(piatto);
  let m: MountRig | null = null;
  let moto: Moto = nuovoMoto(1);
  let t = 0, entra = 0, festa = 0, raf = 0, last = performance.now(), W = 0, H = 0, sizeT = 1;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if ((sizeT += dt) > 0.4) {
      sizeT = 0;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (w && h && (w !== W || h !== H)) {
        r.setSize((W = w), (H = h), false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
    }
    if (!m || !W) return;
    entra = Math.min(1, entra + dt / 0.55);
    festa = Math.max(0, festa - dt / 1.1);
    // entra trottando di lato, poi resta al passo sul posto e ogni tanto si ferma
    const passo = entra < 1 ? 3.4 : Math.sin(t * 0.35) > 0.1 && festa <= 0 ? 1.5 : 0;
    moto.rampa = Math.sin(Math.min(1, (1 - festa) * 1.05) * Math.PI) * (festa > 0 ? 1 : 0);
    andatura(m, moto, dt, t, passo * dt, 0);
    const e = 1 - (1 - entra) ** 3;
    piatto.position.x = (1 - e) * -1.6;
    piatto.rotation.y = -0.7 + Math.sin(t * 0.32) * 0.75;
    const d = 6.3 + Math.max(0, m.altezza - 1.75) * 1.7 + Math.max(0, 1.15 - cam.aspect) * 3.2;
    const cy = m.altezza * 0.5 + 0.04;
    cam.position.set(0, cy + 0.95, d);
    cam.lookAt(0, cy, 0);
    r.render(s, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    canvas,
    show(id) {
      if (m) {
        m.root.removeFromParent();
        buttate(m);
      }
      m = buildMount(id);
      moto = nuovoMoto(1);
      piatto.add(m.root);
      entra = 0;
      festa = 0;
    },
    cheer() {
      festa = 1;
    },
    dispose() {
      cancelAnimationFrame(raf);
      if (m) buttate(m);
      blob.geometry.dispose();
      (blob.material as THREE.Material).dispose();
      r.dispose();
      r.forceContextLoss();
    },
  };
}
