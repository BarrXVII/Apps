// Aure dei campioni d'élite e dei boss che tornano più forti (rivincite).
//
// Campione: un cerchio di rune che gira a terra nel colore del suo tratto, un alone morbido, una
// corona di tre fiammelle che gli ruota sopra la testa e particelle diverse per ogni tratto
// (scintille elettriche, bagliori d'oro, fiammelle viola che salgono a spirale, braci, gocce
// rosse risucchiate). Boss di grado I…V: cerchio più grande nel colore del boss e tante
// fiammelle nella corona quanti sono i gradi. Niente forme piene: solo luce con texture.
// I materiali sono quelli additivi di glowMat, già compilati da warmUp (0 shader in gioco).
import * as THREE from 'three';
import { discGeo, flameTex, glowMat, glowTex, quadGeo, runeTex } from './fxtex';
import type { EliteTrait } from '../game/elites';
import { TRAITS } from '../game/elites';

export interface AuraParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  max: number;
  size: number;
  color: THREE.Color;
  g?: number;
}

const colors = new Map<string, THREE.Color>();
/** colori condivisi (le particelle li leggono soltanto): niente allocazioni a ogni fotogramma */
export function sharedColor(hex: string): THREE.Color {
  let c = colors.get(hex);
  if (!c) colors.set(hex, (c = new THREE.Color(hex)));
  return c;
}

export interface Aura {
  root: THREE.Group;
  rune: THREE.Mesh;
  glow: THREE.Mesh;
  crown: THREE.Mesh[];
  trait: EliteTrait | null;
  color: string;
  color2: string;
  /** particelle da emettere (accumulo, così il ritmo non dipende dai fotogrammi) */
  acc: number;
  /** larghezza a terra */
  size: number;
}

/** Aura nuova: `trait` per i campioni, null per un boss di grado `flames`. */
export function makeAura(trait: EliteTrait | null, color: string, color2: string, flames: number, size: number): Aura {
  const root = new THREE.Group();
  const glow = new THREE.Mesh(discGeo(), glowMat(glowTex(), color, 0.42));
  const rune = new THREE.Mesh(discGeo(), glowMat(runeTex(), color, 0.85));
  glow.position.y = 0.035;
  rune.position.y = 0.05;
  root.add(glow, rune);
  const crown: THREE.Mesh[] = [];
  for (let i = 0; i < flames; i++) {
    const f = new THREE.Mesh(quadGeo(), glowMat(flameTex(), i % 2 ? color2 : color, 0.95));
    f.renderOrder = 3;
    crown.push(f);
    root.add(f);
  }
  root.renderOrder = 2;
  return { root, rune, glow, crown, trait, color, color2, acc: 0, size };
}

/**
 * Aggiorna l'aura: posizione, giro delle rune, battito, corona di fiamme sopra la testa e particelle.
 * `top` è l'altezza della testa, `moving` se il mostro corre (il veloce lascia una scia).
 */
export function updateAura(a: Aura, x: number, z: number, top: number, scale: number, time: number, dt: number, cam: THREE.Camera, moving: boolean, low: boolean, emit: (p: AuraParticle) => void) {
  a.root.position.set(x, 0, z);
  const beat = 1 + Math.sin(time * 5.5) * 0.07;
  const s = a.size * scale;
  a.rune.scale.setScalar(s * beat);
  a.rune.rotation.y = time * (a.trait === 'veloce' ? 3.2 : 1.4);
  // qualità bassa: niente alone (meno pixel trasparenti uno sopra l'altro), restano rune e corona
  a.glow.visible = !low;
  a.glow.scale.setScalar(s * 1.3 * (1 + Math.sin(time * 3.1) * 0.05));
  (a.glow.material as THREE.MeshBasicMaterial).opacity = 0.34 + Math.sin(time * 4) * 0.08;
  // corona: le fiammelle girano sopra la testa e tremano come fuoco
  const n = a.crown.length;
  const cr = 0.26 * scale + n * 0.02;
  for (let i = 0; i < n; i++) {
    const f = a.crown[i];
    const ang = time * 1.8 + (i / n) * Math.PI * 2;
    const flick = 1 + Math.sin(time * 17 + i * 2.1) * 0.12;
    f.position.set(Math.cos(ang) * cr, top + 0.18 + Math.sin(time * 4 + i) * 0.04, Math.sin(ang) * cr);
    f.quaternion.copy(cam.quaternion);
    f.scale.set(0.2 * flick, 0.32 * flick, 1);
  }
  // particelle del tratto
  a.acc += dt * (low ? 5 : 11);
  while (a.acc >= 1) {
    a.acc -= 1;
    spawn(a, x, z, top, scale, moving, emit);
  }
}

function spawn(a: Aura, x: number, z: number, top: number, scale: number, moving: boolean, emit: (p: AuraParticle) => void) {
  const r = Math.random;
  const ang = r() * Math.PI * 2;
  const rad = a.size * scale * (0.4 + r() * 0.6);
  const px = x + Math.cos(ang) * rad;
  const pz = z + Math.sin(ang) * rad;
  const c = sharedColor(r() < 0.35 ? a.color2 : a.color);
  switch (a.trait) {
    case 'veloce': {
      // scintille elettriche che schizzano di lato; correndo lascia una scia azzurra
      const s = 2.5 + r() * 2.5;
      if (moving && r() < 0.6) emit({ x: x + (r() - 0.5) * 0.3, y: 0.3 + r() * top * 0.7, z: z + (r() - 0.5) * 0.3, vx: 0, vy: 0.2, vz: 0, life: 0, max: 0.35, size: 0.07 + r() * 0.05, color: c, g: 0 });
      else emit({ x: px, y: 0.15 + r() * top, z: pz, vx: Math.cos(ang) * s, vy: 1 + r() * 2, vz: Math.sin(ang) * s, life: 0, max: 0.18 + r() * 0.14, size: 0.04 + r() * 0.03, color: c, g: 4 });
      break;
    }
    case 'corazzato':
      // bagliori d'oro che girano piano attorno alla corazza
      emit({ x: px, y: 0.2 + r() * top, z: pz, vx: -Math.sin(ang) * 1.2, vy: 0.25, vz: Math.cos(ang) * 1.2, life: 0, max: 0.6 + r() * 0.4, size: 0.05 + r() * 0.04, color: c, g: 0 });
      break;
    case 'evocatore':
      // fiammelle viola che salgono a spirale
      emit({ x: px, y: 0.1, z: pz, vx: -Math.sin(ang) * 0.9, vy: 1.1 + r() * 0.8, vz: Math.cos(ang) * 0.9, life: 0, max: 0.9 + r() * 0.5, size: 0.06 + r() * 0.05, color: c, g: -0.3 });
      break;
    case 'esplosivo':
      // braci che salgono tremando, il cuore sta per scoppiare
      emit({ x: x + (r() - 0.5) * 0.6 * scale, y: 0.3 + r() * top * 0.8, z: z + (r() - 0.5) * 0.6 * scale, vx: (r() - 0.5) * 0.8, vy: 1.4 + r() * 1.2, vz: (r() - 0.5) * 0.8, life: 0, max: 0.5 + r() * 0.5, size: 0.05 + r() * 0.06, color: c, g: -0.6 });
      break;
    case 'vampiro':
      // gocce rosse risucchiate dal cerchio verso il corpo
      emit({ x: px, y: 0.15, z: pz, vx: (x - px) * 1.6, vy: 0.9 + r() * 0.6, vz: (z - pz) * 1.6, life: 0, max: 0.6, size: 0.05 + r() * 0.04, color: c, g: 0.4 });
      break;
    default:
      // boss di grado: scintille del suo colore che salgono dal cerchio
      emit({ x: px, y: 0.1, z: pz, vx: 0, vy: 1.6 + r() * 1.4, vz: 0, life: 0, max: 0.7 + r() * 0.5, size: 0.06 + r() * 0.06, color: c, g: -0.4 });
  }
}

/** Colori dell'aura di un campione. */
export function traitColors(t: EliteTrait): [string, string] {
  return [TRAITS[t].color, TRAITS[t].color2];
}

/** Per warmUp: un'aura di prova (stessi materiali di quelle vere). */
export function warmAura(): THREE.Object3D {
  return makeAura('veloce', '#5ce1ff', '#e8fbff', 2, 1).root;
}
