// Anteprime 3D nitide: la tela si disegna ai pixel veri dello schermo, con i bordi levigati, e si
// adegua da sola alla grandezza con cui la pagina la mostra. Se il telefono fatica scende di un gradino.
import * as THREE from 'three';

const MAX_LATO = 900;
const GRADINI = [1, 0.75, 0.55];

export interface Nitido {
  renderer: THREE.WebGLRenderer;
  /** da chiamare a ogni fotogramma con il tempo passato in secondi */
  passo(dt: number): void;
}

export function telaNitida(canvas: HTMLCanvasElement, w: number, h: number, esposizione: number): Nitido | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = esposizione;
  const dens = () => Math.min(3, window.devicePixelRatio || 1);
  let gradino = 0, n = 0, lenti = 0;
  const metti = (alto: number) => {
    const k = Math.max(1, Math.min(alto, MAX_LATO * Math.min(1, h / w)) / h);
    const H = Math.round(h * k), W = Math.round(w * k);
    if (Math.abs(H - canvas.height) > canvas.height * 0.04) renderer.setSize(W, H, false);
  };
  canvas.width = w;
  canvas.height = h;
  renderer.setSize(w, h, false);
  metti(h * dens());
  return {
    renderer,
    passo(dt) {
      n++;
      if (dt > 0.034) lenti++;
      if (n === 2 || n % 45 === 0) {
        if (n > 2 && lenti > 30 && gradino < GRADINI.length - 1) gradino++;
        if (n > 2) lenti = 0;
        if (canvas.clientHeight) metti(canvas.clientHeight * dens() * GRADINI[gradino]);
      }
    },
  };
}
