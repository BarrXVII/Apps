// Gli oggetti lasciati a terra (monete, cosciotti, ampolle, reliquie, forzieri) e l'altare delle
// armi leggendarie. Qui c'è solo la forma: chi li anima e li raccoglie è view.ts.
import * as THREE from 'three';
import type { Pickup } from '../game/combat';
import { blocco, cristallo, masso, ramo, rifinisci, rullo, tornito } from './forme';

const std = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, ...o });
const metti = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial;
  g.add(o);
  return o;
};

/** Moneta col bordo rialzato e il rombo in rilievo sulle due facce. */
export function moneta(): THREE.Group {
  const g = new THREE.Group();
  const oro = std('#ffd23f', { emissive: '#b8860b', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 });
  const m = metti(g, tornito([[0, -0.016], [0.1, -0.016], [0.112, -0.03], [0.145, -0.03], [0.15, 0], [0.145, 0.03], [0.112, 0.03], [0.1, 0.016], [0, 0.016]], 12), oro);
  m.rotation.x = Math.PI / 2;
  metti(g, new THREE.OctahedronGeometry(0.06, 0).scale(1, 1.25, 0.62), oro);
  return g;
}

/** Cosciotto: polpa irregolare con la crosta, osso coi due capi. */
export function cosciotto(): THREE.Group {
  const g = new THREE.Group();
  const carne = std('#c2642d', { emissive: '#5a2a0a', emissiveIntensity: 0.5 });
  const osso = std('#fff8e1');
  metti(g, masso(4, 0.16, 0.14, 0.21, 20), carne);
  metti(g, masso(9, 0.12, 0.1, 0.13, 14), carne, 0, 0.01, -0.13);
  metti(g, ramo([[0, 0, -0.2], [0, 0.01, -0.3], [0, 0, -0.4]], [0.04, 0.03, 0.035], 6), osso);
  for (const s of [-1, 1]) metti(g, masso(s + 3, 0.045, 0.045, 0.045, 10), osso, s * 0.035, 0, -0.41);
  metti(g, tornito([[0.09, 0], [0.105, 0.015], [0.08, 0.04]], 8), std('#f0c890'), 0, 0, 0.12).rotation.x = Math.PI / 2;
  return g;
}

/** Ampolla panciuta col collo di vetro, il tappo di sughero e lo spago. */
export function ampolla(): THREE.Group {
  const g = new THREE.Group();
  metti(g, tornito([[0, -0.14], [0.08, -0.14], [0.155, -0.04], [0.15, 0.04], [0.06, 0.12], [0, 0.12]], 9), std('#ff3d6e', { emissive: '#c0103c', emissiveIntensity: 0.8, roughness: 0.2 }));
  metti(g, tornito([[0.055, 0.1], [0.045, 0.19], [0.07, 0.2], [0.065, 0.225], [0, 0.225]], 8), std('#cfe6f0', { roughness: 0.2 }));
  metti(g, tornito([[0, 0], [0.042, 0], [0.055, 0.075], [0, 0.08]], 7), std('#8d5a2b'), 0, 0.215, 0);
  metti(g, tornito([[0.05, -0.012], [0.068, 0], [0.05, 0.012]], 8), std('#e8d8b0'), 0, 0.15, 0);
  metti(g, new THREE.SphereGeometry(0.26, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff5f8a', transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }));
  return g;
}

/** Reliquie delle missioni: ognuna ha la sua sagoma (fiore, brace, cristallo, spora, osso). */
export function reliquia(item: string | undefined, col: string): THREE.Object3D {
  const g = new THREE.Group();
  const luce = std(col, { emissive: col, emissiveIntensity: 0.9 });
  const spento = std(col, { emissive: '#6a6040', emissiveIntensity: 0.6 });
  switch (item) {
    case 'osso-antico':
      metti(g, ramo([[-0.2, 0, 0], [0, 0.02, 0], [0.2, 0, 0]], [0.05, 0.036, 0.05], 6), spento);
      for (const s of [-1, 1]) for (const q of [-1, 1]) metti(g, masso(s + q * 2 + 6, 0.06, 0.06, 0.055, 11), spento, s * 0.22, q * 0.04, 0);
      break;
    case 'fiore-lunare':
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        metti(g, ramo([[0, 0, 0], [Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1], [Math.cos(a) * 0.22, 0.03, Math.sin(a) * 0.22]], [0.02, 0.06, 0.008], 4), luce);
      }
      metti(g, new THREE.OctahedronGeometry(0.06, 0), luce, 0, 0.06, 0);
      metti(g, ramo([[0, -0.24, 0], [0.02, -0.1, 0], [0, 0, 0]], [0.018, 0.018, 0.02], 4), std('#5a9a6a'));
      break;
    case 'pietra-brace':
      metti(g, masso(7, 0.17, 0.15, 0.16, 15), std('#4a2a20'));
      for (let i = 0; i < 5; i++) metti(g, new THREE.OctahedronGeometry(0.06, 0), luce, Math.cos(i * 1.3) * 0.11, -0.04 + (i % 3) * 0.06, Math.sin(i * 1.3) * 0.11);
      break;
    case 'spora-lucente':
      metti(g, tornito([[0, -0.12], [0.1, -0.09], [0.16, 0], [0.12, 0.1], [0, 0.15]], 8), luce);
      for (let i = 0; i < 6; i++) metti(g, ramo([[Math.cos(i * 1.05) * 0.12, 0, Math.sin(i * 1.05) * 0.12], [Math.cos(i * 1.05) * 0.24, 0.08, Math.sin(i * 1.05) * 0.24]], [0.018, 0.01], 3), luce);
      break;
    default:
      // cristallo a più punte
      metti(g, cristallo(0.1, 0.42, 1), luce, 0, -0.2, 0);
      for (const [x, r] of [[-0.05, 0.6], [0.05, -0.55]]) metti(g, cristallo(0.065, 0.27, 2), luce, x, -0.17, 0.02).rotation.z = r;
  }
  return g;
}

/** Forziere piccolo (bottino): cassa di assi, coperchio a botte sul cardine, fasce e serratura d'oro. */
export function forziere(): { root: THREE.Group; lid: THREE.Group } {
  const g = new THREE.Group();
  const w1 = std('#8d5a2b'), w2 = std('#a56c38'), w0 = std('#5a381c'), oro = std('#e8b83c', { metalness: 0.6, roughness: 0.35 });
  metti(g, blocco(0.64, 0.32, 0.42, 0.01), w0, 0, 0.19, 0);
  for (let i = 0; i < 3; i++) metti(g, blocco(0.7, 0.105, 0.48, 0.018), i % 2 ? w2 : w1, 0, 0.085 + i * 0.112, 0);
  for (const x of [-1, 1]) {
    metti(g, blocco(0.07, 0.37, 0.52, 0.015), oro, x * 0.24, 0.19, 0);
    for (const z of [-1, 1]) metti(g, blocco(0.07, 0.38, 0.07, 0.015), oro, x * 0.335, 0.19, z * 0.225);
  }
  metti(g, tornito([[0.25, 0], [0.16, 0.05], [0, 0.07]], 8, 1, 0.62), oro, 0, 0.345, 0);
  const lid = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * Math.PI;
    const t = metti(lid, blocco(0.7, 0.045, 0.17, 0.012), i % 2 ? w2 : w1, 0, Math.sin(a) * 0.15, 0.24 - Math.cos(a) * 0.225);
    t.rotation.x = Math.atan2(Math.cos(a) * 0.15, Math.sin(a) * 0.225) * -1;
    for (const x of [-1, 1]) {
      const b = metti(lid, blocco(0.075, 0.03, 0.175, 0.008), oro, x * 0.24, Math.sin(a) * 0.175, 0.24 - Math.cos(a) * 0.25);
      b.rotation.x = t.rotation.x;
    }
  }
  for (const x of [-1, 1]) metti(lid, tornito([[0, -0.02], [0.22, -0.02], [0.22, 0.02], [0, 0.02]], 12, 0.62, 1), w0, x * 0.32, 0.01, 0.24).rotation.z = Math.PI / 2;
  metti(lid, blocco(0.13, 0.15, 0.05, 0.015), oro, 0, -0.01, 0.49);
  metti(lid, blocco(0.03, 0.05, 0.02, 0), w0, 0, -0.02, 0.518);
  lid.position.set(0, 0.36, -0.24);
  g.add(lid);
  rifinisci(g, new Set([lid]));
  return { root: g, lid };
}

/** Altare delle armi leggendarie: gradini, fusto scolpito, mensa e quattro zanne di pietra. */
export function altareArma(): THREE.Group {
  const g = new THREE.Group();
  const st = std('#7a7670'), d = std('#524e48'), l = std('#a09a90');
  metti(g, blocco(1.26, 0.1, 1.26, 0.03), d, 0, 0.05, 0);
  metti(g, blocco(1.06, 0.1, 1.06, 0.03), st, 0, 0.13, 0);
  metti(g, tornito([[0, 0.17], [0.42, 0.17], [0.4, 0.26], [0.27, 0.34], [0.25, 0.7], [0.4, 0.86], [0, 0.86]], 8), st);
  metti(g, blocco(0.84, 0.12, 0.84, 0.035), l, 0, 0.93, 0);
  metti(g, blocco(0.62, 0.05, 0.62, 0.015), d, 0, 1.0, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) metti(g, ramo([[x * 0.55, 0.1, z * 0.55], [x * 0.62, 0.42, z * 0.62], [x * 0.5, 0.78, z * 0.5]], [0.11, 0.08, 0.012], 5), l);
  for (let i = 0; i < 4; i++) metti(g, rullo(0.05, 0.05, 0.3, 6), l, Math.cos(i * 1.57) * 0.27, 0.52, Math.sin(i * 1.57) * 0.27);
  rifinisci(g, new Set());
  return g;
}

export type { Pickup };
