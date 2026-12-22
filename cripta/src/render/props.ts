import { creaFiamma } from './fiamma';
import { materialeLiquido } from './acqua';
import { glowMatMorbido as luceMat, runeTex } from './fxtex';
import * as THREE from 'three';
import { ALTAR_INFO, type Prop } from '../game/combat';
import { blocco, masso, ramo, rifinisci, rifinisciPezzo, rullo, tornito } from './forme';

/**
 * Modelli degli oggetti con cui si interagisce nella cripta.
 * Ogni modello ha parti che si animano (fiamme, acqua, rune) in `userData`
 * e un aspetto "spento" quando è già stato usato.
 */

export interface PropView {
  root: THREE.Group;
  /** parti luminose che pulsano e si spengono dopo l'uso */
  glow: THREE.Mesh[];
  /** fiamme che tremolano */
  flames: THREE.Mesh[];
  /** parti che ruotano lentamente (rune, portale) */
  spin: THREE.Object3D[];
  /** acqua o liquido che ondeggia */
  liquid: THREE.Mesh[];
  /** colore delle particelle che sale (vapore, braci, scintille) */
  mist: string | null;
  color: string;
  used: boolean;
  /** per i vasi: pezzi che volano via quando si rompono */
  shards?: THREE.Mesh[];
  broken?: number;
}

const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85, ...extra });
const glowMat = (color: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

function shadeHex(hex: string, f: number): string {
  return '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const STONE = '#6d6a72';
const STONE_D = '#45424b';
const BONE = '#d9ccb0';
const IRON = '#3b3a40';
const GOLD = '#c9a24a';

export function buildProp(p: Prop): PropView {
  const root = new THREE.Group();
  root.position.set(p.x, 0, p.z);
  const v: PropView = { root, glow: [], flames: [], spin: [], liquid: [], mist: null, color: '#ffffff', used: false };
  switch (p.kind) {
    case 'altare': {
      const a = ALTAR_INFO[p.variant ?? 'forza'];
      v.color = a.color;
      // tre gradini, blocco centrale con runa, due candele di osso
      root.add(mesh(new THREE.BoxGeometry(1.34, 0.14, 1.04), std(STONE_D), 0, 0.07, 0));
      root.add(mesh(new THREE.BoxGeometry(1.1, 0.14, 0.82), std('#7c7984'), 0, 0.21, 0));
      root.add(mesh(new THREE.BoxGeometry(0.74, 0.6, 0.52), std(STONE), 0, 0.58, 0));
      // quattro colonnine agli angoli, mensa larga con la cornice e il telo del colore dell'altare
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) root.add(mesh(tornito([[0, 0], [0.09, 0], [0.09, 0.06], [0.055, 0.1], [0.055, 0.5], [0.09, 0.56], [0.09, 0.62], [0, 0.62]], 7), std('#8a8792'), sx * 0.37, 0.28, sz * 0.24));
      root.add(mesh(new THREE.BoxGeometry(1.04, 0.1, 0.76), std('#8a8792'), 0, 0.93, 0));
      root.add(mesh(new THREE.BoxGeometry(0.88, 0.05, 0.62), std(STONE_D), 0, 0.995, 0));
      root.add(mesh(new THREE.BoxGeometry(0.34, 0.02, 0.74), std(shadeHex(a.color, 0.42)), 0, 1.03, 0));
      root.add(mesh(new THREE.BoxGeometry(0.34, 0.26, 0.03), std(shadeHex(a.color, 0.42)), 0, 0.9, 0.39));
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), glowMat(a.color));
      rune.position.set(0, 0.55, 0.29);
      root.add(rune);
      v.glow.push(rune);
      // gemma che fluttua sopra l'altare
      const gem = mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: a.color, emissive: a.color, emissiveIntensity: 0.9, flatShading: true }), 0, 1.35, 0);
      root.add(gem);
      v.spin.push(gem);
      v.glow.push(gem);
      for (const sx of [-0.4, 0.4]) {
        root.add(mesh(rullo(0.08, 0.08, 0.03, 8), std(GOLD), sx, 1.03, 0.15));
        root.add(mesh(tornito([[0, 0], [0.055, 0], [0.045, 0.14], [0.05, 0.2], [0, 0.18]], 7), std(BONE), sx, 1.02, 0.15));
        const f = creaFiamma('#ffb04a', 0.6);
        f.position.set(sx, 1.29, 0.15);
        root.add(f);
        v.flames.push(f);
      }
      break;
    }
    case 'fondatori': {
      // il pozzo dei Fondatori: vera a otto lati con le lapidi, quattro pilastri, la catena col secchione
      // e, verso chi arriva, la breccia da cui la scala gira giù nella luce. Il centro sta due caselle più in là
      v.color = '#8fe8ff';
      const zc = -2;
      const pz = (g: THREE.BufferGeometry, x: number, y: number, z: number, c: string, rx = 0, ry = 0, rz = 0, met = false) => {
        const m = mesh(g, std(c, met ? { metalness: 0.6, roughness: 0.4 } : {}), x, y, z + zc);
        m.rotation.set(rx, ry, rz);
        root.add(m);
        return m;
      };
      pz(tornito([[0, 0], [1.72, 0], [1.7, 0.1], [1.52, 0.12], [1.52, 0.02], [0, 0.02]], 8).rotateY(Math.PI / 8), 0, 0, 0, '#77727a');
      pz(tornito([[1.02, 0.1], [1.4, 0.1], [1.4, 0.2], [1.02, 0.2]], 8).rotateY(Math.PI / 8), 0, 0, 0, '#8d8890');
      // la vera a conci, aperta davanti
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 20; i++) {
          const a = ((i + (j % 2) * 0.5) / 20) * Math.PI * 2;
          if (Math.sin(a) > 0.8) continue;
          pz(blocco(0.36, 0.2, 0.24, 0.035), Math.cos(a) * 1.18, 0.29 + j * 0.205, Math.sin(a) * 1.18, ['#8a8690', '#7a7680', '#989298'][(i * 2 + j) % 3], 0, Math.PI / 2 - a);
        }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        if (Math.sin(a) > 0.8) continue;
        pz(blocco(0.46, 0.1, 0.36, 0.03), Math.cos(a) * 1.18, 0.95, Math.sin(a) * 1.18, i % 2 ? '#b4aeb0' : '#a49ea4', 0, Math.PI / 2 - a);
      }
      // stipiti della breccia e la chiave scolpita sulla soglia
      for (const s of [-1, 1]) {
        pz(blocco(0.26, 1.12, 0.4, 0.04), s * 0.72, 0.6, 1.0, '#a49ea4');
        pz(tornito([[0, 0], [0.12, 0], [0.16, 0.06], [0.1, 0.12], [0.13, 0.24], [0, 0.34]], 9), s * 0.72, 1.16, 1.0, '#c08a48', 0, 0, 0, true);
      }
      // dentro: il buio, i gradini che girano e la luce che sale
      const giu = new THREE.Mesh(new THREE.CircleGeometry(1.06, 24), new THREE.MeshBasicMaterial({ color: '#05080b' }));
      giu.rotation.x = -Math.PI / 2;
      giu.position.set(0, 0.03, zc);
      root.add(giu);
      const lume = new THREE.Mesh(new THREE.CircleGeometry(0.66, 20), materialeLiquido('varco', '#3aa8c8', 0.66, 0.8));
      lume.rotation.x = -Math.PI / 2;
      lume.position.set(-0.08, 0.05, zc - 0.24);
      root.add(lume);
      v.liquid.push(lume);
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * 0.5 - i * 0.42;
        pz(blocco(0.62, 0.1, 0.34, 0.025), Math.cos(a) * 0.7, 0.3 - i * 0.035, Math.sin(a) * 0.72, i % 2 ? '#6e6a74' : '#7e7a84', 0, -a);
      }
      // quattro pilastri con l'architrave e la carrucola
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 0.42], [1, 0.42]]) {
        pz(blocco(0.34, 0.2, 0.34, 0.04), sx * 1.22, 0.2, sz * 1.02, '#6a6670');
        pz(tornito([[0, 0], [0.15, 0], [0.12, 0.08], [0.105, 1.5], [0.16, 1.6], [0.16, 1.68], [0, 1.68]], 10), sx * 1.22, 0.3, sz * 1.02, '#9a949c');
      }
      for (const sx of [-1, 1]) pz(blocco(0.26, 0.2, 1.9, 0.04), sx * 1.22, 2.06, -0.3, '#8a8690');
      pz(blocco(2.9, 0.22, 0.28, 0.045), 0, 2.26, -0.3, '#a49ea4');
      pz(rullo(0.2, 0.2, 0.12, 14), 0, 2.02, -0.3, '#b07a3c', Math.PI / 2, 0, 0, true);
      pz(rullo(0.06, 0.06, 0.2, 8), 0, 2.02, -0.3, '#6a4a28', Math.PI / 2, 0, 0, true);
      for (let k = 0; k < 12; k++) pz(new THREE.TorusGeometry(0.045, 0.014, 5, 9), 0.19, 1.98 - k * 0.075, -0.3, k % 2 ? '#7a6a58' : '#94806a', 0, k % 2 ? Math.PI / 2 : 0, 0, true);
      pz(tornito([[0, 0], [0.17, 0], [0.21, 0.26], [0.17, 0.26], [0, 0.18]], 11), 0.19, 0.82, -0.3, '#8a5a34');
      for (const y of [0.88, 1.02]) pz(tornito([[0.185, 0], [0.215, 0], [0.215, 0.04], [0.185, 0.04]], 11), 0.19, y, -0.3, '#b07a3c', 0, 0, 0, true);
      // edera, muschio e due lampade dei Fondatori
      for (let k = 0; k < 14; k++) {
        const a = Math.PI * (0.95 + k * 0.085);
        root.add(mesh(masso(k + 60, 0.13, 0.07, 0.1, 10), std(k % 2 ? '#5e8a3e' : '#4a7434'), Math.cos(a) * 1.32, 0.24 + (k % 4) * 0.2, zc + Math.sin(a) * 1.32));
      }
      for (const s of [-1, 1]) {
        const f = creaFiamma('#8fe8ff', 0.62);
        f.position.set(s * 0.72, 1.56, zc + 1.0);
        root.add(f);
        v.flames.push(f);
      }
      break;
    }
    case 'discesa': {
      // portale basso addosso al muro: due stipiti, l'architrave con la chiave di bronzo e i gradini nel buio
      v.color = '#ffc27a';
      const pz = (g: THREE.BufferGeometry, x: number, y: number, z: number, c: string, rx = 0, ry = 0, rz = 0, met = false) => {
        const m = mesh(g, std(c, met ? { metalness: 0.6, roughness: 0.4 } : {}), x, y, z);
        m.rotation.set(rx, ry, rz);
        root.add(m);
      };
      const nero = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.0), new THREE.MeshBasicMaterial({ color: '#050404' }));
      nero.rotation.x = -Math.PI / 2;
      nero.position.set(0, 0.015, -0.02);
      root.add(nero);
      for (let i = 0; i < 5; i++) pz(blocco(1.3, 0.05, 0.17, 0.015), 0, 0.045 - i * 0.004, 0.38 - i * 0.19, ['#9a968e', '#7a766e', '#4c4844', '#2a2826', '#121110'][i]);
      for (const s of [-1, 1]) {
        pz(blocco(0.2, 0.26, 1.16, 0.04), s * 0.76, 0.1, -0.02, '#86827a');
        pz(blocco(0.26, 1.5, 0.26, 0.035), s * 0.76, 0.75, -0.42, '#9a968e');
        pz(blocco(0.36, 0.14, 0.36, 0.035), s * 0.76, 1.52, -0.42, '#b6b2a8');
      }
      pz(blocco(1.96, 0.26, 0.32, 0.045), 0, 1.7, -0.42, '#a8a49a');
      const buio = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.5), new THREE.MeshBasicMaterial({ color: '#030303' }));
      buio.position.set(0, 0.8, -0.44);
      root.add(buio);
      pz(new THREE.TorusGeometry(0.1, 0.03, 6, 14), 0, 1.78, -0.23, '#d09a50', 0, 0, 0, true);
      pz(ramo([[0, 1.68, -0.23], [0, 1.5, -0.23], [0, 1.36, -0.23]], [0.028, 0.026, 0.028], 7), 0, 0, 0, '#d09a50', 0, 0, 0, true);
      for (const y of [1.4, 1.47]) pz(blocco(0.12, 0.04, 0.035, 0.01), 0.07, y, -0.23, '#d09a50', 0, 0, 0, true);
      for (const s of [-1, 1]) {
        pz(tornito([[0, 0], [0.09, 0], [0.12, 0.08], [0.09, 0.1], [0, 0.06]], 9), s * 0.76, 0.24, 0.4, '#c08a48', 0, 0, 0, true);
        const f = creaFiamma('#ffb766', 0.6);
        f.position.set(s * 0.76, 0.44, 0.4);
        root.add(f);
        v.flames.push(f);
      }
      break;
    }
    case 'fonte': {
      // la fonte sepolta: conca di pietra a petali su un calice, il getto che ricade e la luce nell'acqua
      v.color = '#9fe8ff';
      const c1 = std('#9aa4a8'), c2 = std('#7c868c'), c3 = std('#c4ccd0');
      root.add(mesh(tornito([[0, 0], [0.62, 0], [0.6, 0.1], [0.46, 0.14], [0.26, 0.2], [0.2, 0.36], [0.32, 0.46], [0.62, 0.56], [0.74, 0.7], [0.68, 0.74], [0.56, 0.66], [0, 0.6]], 16), c1));
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const m = mesh(masso(i + 5, 0.13, 0.08, 0.1, 12), i % 2 ? c2 : c3, Math.cos(a) * 0.69, 0.71, Math.sin(a) * 0.69);
        m.rotation.y = -a;
        root.add(m);
      }
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.61, 24), materialeLiquido('conca', '#7fe0f4', 0.62));
      w.rotation.x = -Math.PI / 2;
      w.position.y = 0.695;
      root.add(w);
      v.liquid.push(w);
      root.add(mesh(tornito([[0, 0], [0.1, 0], [0.07, 0.12], [0.06, 0.3], [0.13, 0.36], [0.24, 0.44], [0.2, 0.46], [0, 0.42]], 12), c3, 0, 0.62, 0));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3, C = Math.cos(a), Z = Math.sin(a);
        const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(C * 0.2, 1.07, Z * 0.2), new THREE.Vector3(C * 0.4, 1.12, Z * 0.4), new THREE.Vector3(C * 0.44, 0.7, Z * 0.44)), 10, 0.022, 6);
        const m = new THREE.Mesh(g, materialeLiquido('getto', '#b8f4ff', 1, 0.9));
        root.add(m);
        v.liquid.push(m);
      }
      break;
    }
    case 'terme': {
      v.color = '#7fe0d6';
      v.mist = '#d8f4f0';
      // vasca di rocce irregolari con acqua turchese e vapore
      const n = 11;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const r = 1.05 + (i % 3) * 0.06;
        const rock = mesh(masso(i + 3, 0.34 + (i % 2) * 0.06, 0.2 + (i % 3) * 0.05, 0.25, 13), std(i % 2 ? '#7c7a80' : '#64686e'), Math.cos(ang) * r, 0.1, Math.sin(ang) * r);
        rock.rotation.y = Math.PI / 2 - ang;
        if (i % 3 === 0) root.add(mesh(masso(i + 40, 0.2, 0.06, 0.16, 10), std('#5a7a3a'), Math.cos(ang) * r, 0.3, Math.sin(ang) * r));
        root.add(rock);
      }
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28), materialeLiquido('conca', '#5fe0d4', 1.05));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.12;
      root.add(water);
      v.liquid.push(water);
      // muschio e un piccolo teschio sul bordo
      root.add(mesh(masso(7, 0.12, 0.11, 0.13, 14), std(BONE), 0.9, 0.38, 0.55));
      // un secchio di legno e un asciugamano piegato sul bordo
      root.add(mesh(tornito([[0, 0], [0.1, 0], [0.13, 0.2], [0.11, 0.2], [0, 0.04]], 8), std('#8a5a34'), -1.3, 0, 0.45));
      root.add(mesh(new THREE.BoxGeometry(0.3, 0.07, 0.2), std('#e8e0d0'), -0.55, 0.36, 0.92));
      break;
    }
    case 'barile': {
      // barile di polvere nera: doghe scure, cerchi di ferro, miccia e un teschio dipinto
      v.color = '#ff8c2a';
      const wood = std('#5a3a1e');
      const iron = std('#3a3a40');
      const body = mesh(tornito([[0, -0.27], [0.21, -0.27], [0.23, -0.3], [0.28, -0.1], [0.28, 0], [0.24, 0]], 10), wood, 0, 0.3, 0);
      const belly = mesh(tornito([[0.24, 0], [0.28, 0], [0.28, 0.1], [0.23, 0.3], [0.21, 0.27], [0, 0.27]], 10), wood, 0, 0.3, 0);
      root.add(body, belly);
      for (const y of [0.08, 0.3, 0.52]) {
        const ring = mesh(new THREE.TorusGeometry(y === 0.3 ? 0.283 : 0.246, 0.02, 4, 12), iron, 0, y, 0);
        ring.rotation.x = Math.PI / 2;
        root.add(ring);
      }
      const skull = mesh(new THREE.CircleGeometry(0.09, 8), std('#e8dcc0'), 0, 0.32, 0.302);
      root.add(skull);
      const fuse = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 4), std('#c8b088'), 0.06, 0.66, 0);
      fuse.rotation.z = -0.4;
      root.add(fuse);
      const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), glowMat('#ffb347'));
      spark.position.set(0.1, 0.74, 0);
      root.add(spark);
      v.glow.push(spark);
      root.rotation.y = p.id * 1.3;
      v.shards = [body, belly, skull];
      break;
    }
    case 'vaso': {
      v.color = '#b07a4a';
      const clay = std('#9a6238');
      // tre sagome (panciuto, slanciato, orcio coi manici), sempre in quattro pezzi che si spaccano
      const kind = p.id % 3;
      const clayD = std('#7d4c2a');
      const R = kind === 1 ? 0.17 : 0.215, H = kind === 1 ? 0.52 : 0.42;
      const body = mesh(tornito([[0, 0], [0.1, 0], [0.12, 0.03], [R, H * 0.5], [R * 0.98, H * 0.56]], 9), clay, 0, 0, 0);
      const belly = mesh(tornito([[R * 0.98, H * 0.56], [R * 0.82, H * 0.76], [0.1, H * 0.9], [0.095, H]], 9), std(kind === 2 ? '#b07a4a' : '#a86c3e'), 0, 0, 0);
      const neck = mesh(tornito([[0.09, H * 0.98], [0.1, H], [0.14, H + 0.07], [0.135, H + 0.1], [0.1, H + 0.085], [0, H + 0.03]], 9), clayD, 0, 0, 0);
      const band = mesh(tornito([[R * 0.985, H * 0.5], [R + 0.014, H * 0.52], [R + 0.012, H * 0.59], [R * 0.95, H * 0.61]], 9), std(kind === 1 ? '#c8a060' : '#5a3218'), 0, 0, 0);
      if (kind === 2) for (const sx of [-1, 1]) band.add(mesh(ramo([[sx * 0.1, H * 0.98, 0], [sx * 0.25, H * 0.92, 0], [sx * 0.2, H * 0.62, 0]], [0.022, 0.024, 0.02], 5), clayD));
      root.add(body, belly, neck, band);
      root.rotation.y = p.id * 1.7;
      root.scale.setScalar(0.85 + (p.id % 3) * 0.12);
      v.shards = [body, belly, neck, band];
      break;
    }
    case 'fontana': {
      // Fontana dell'anima, un pezzo unico di pietra scolpita: vasca torniata con il bordo rialzato,
      // l'acqua viola ferma DENTRO la vasca (sotto il bordo, mai appoggiata sopra), colonna con anelli,
      // coppa alta che trabocca in quattro getti curvi e un teschio in cima. Niente si muove da solo:
      // brillano solo l'acqua e gli occhi.
      v.color = '#a77dff';
      v.mist = '#c9a8ff';
      const V = (x: number, y: number) => new THREE.Vector2(x, y);
      const stone = std(STONE, { roughness: 0.92 });
      const stoneD = std(STONE_D, { roughness: 0.95 });
      // vasca: zoccolo, parete esterna che si allarga, labbro arrotondato, parete interna, fondo
      const basin = mesh(
        new THREE.LatheGeometry([V(0, 0.02), V(0.94, 0.02), V(0.96, 0.08), V(0.88, 0.12), V(0.86, 0.34), V(0.92, 0.38), V(0.93, 0.44), V(0.88, 0.48), V(0.76, 0.48), V(0.72, 0.44), V(0.7, 0.22), V(0.0, 0.2)], 20),
        stone,
      );
      root.add(basin);
      // gradino di pietra scura intorno, con i lastroni rotti
      const step = mesh(new THREE.LatheGeometry([V(1.18, 0), V(1.18, 0.05), V(1.0, 0.07), V(0.95, 0.07)], 16), stoneD);
      root.add(step);
      const water = (r: number, y: number, seg: number) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(r, seg), materialeLiquido('conca', '#9a6cff', r));
        m.rotation.x = -Math.PI / 2;
        m.position.y = y;
        m.renderOrder = 1;
        return m;
      };
      const pool = water(0.71, 0.38, 24);
      root.add(pool);
      v.liquid.push(pool);
      // colonna torniata con due anelli e una base a cipolla
      const pillar = mesh(
        new THREE.LatheGeometry([V(0.0, 0.2), V(0.2, 0.2), V(0.22, 0.3), V(0.14, 0.42), V(0.12, 0.6), V(0.17, 0.64), V(0.12, 0.68), V(0.1, 0.88), V(0.16, 0.92), V(0.12, 0.96), V(0.0, 0.96)], 10),
        stoneD,
      );
      root.add(pillar);
      // coppa alta con l'acqua dentro
      const cup = mesh(new THREE.LatheGeometry([V(0.1, 0.94), V(0.26, 1.0), V(0.38, 1.1), V(0.4, 1.15), V(0.36, 1.16), V(0.33, 1.12), V(0.0, 1.06)], 14), stone);
      root.add(cup);
      const top = water(0.335, 1.12, 14);
      root.add(top);
      v.liquid.push(top);
      // quattro getti che traboccano dal bordo della coppa e cadono in vasca
      const streamMat = materialeLiquido('getto', '#b48cff', 1, 0.95);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const c = Math.cos(a), sn = Math.sin(a);
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.38, 1.14, sn * 0.38), new THREE.Vector3(c * 0.62, 1.12, sn * 0.62), new THREE.Vector3(c * 0.6, 0.39, sn * 0.6));
        const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.042, 7, false), streamMat);
        root.add(jet);
        v.liquid.push(jet);
        // cerchi di schiuma dove il getto tocca l'acqua
        const sch = new THREE.Mesh(new THREE.CircleGeometry(0.12, 14), materialeLiquido('conca', '#efe2ff', 0.12, 0.6));
        sch.rotation.x = -Math.PI / 2;
        sch.position.set(c * 0.6, 0.39, sn * 0.6);
        sch.renderOrder = 2;
        root.add(sch);
        v.liquid.push(sch);
      }
      // teschio da cui sgorga l'acqua dell'anima, con le orbite accese
      const skull = new THREE.Group();
      skull.add(mesh(tornito([[0, -0.07], [0.09, -0.06], [0.135, 0.02], [0.12, 0.1], [0.06, 0.15], [0, 0.16]], 12, 1, 1.12), std(BONE), 0, 0, 0));
      skull.add(mesh(blocco(0.13, 0.05, 0.08, 0.02), std('#c9bb9c'), 0, -0.075, 0.07));
      skull.add(mesh(blocco(0.115, 0.045, 0.07, 0.015), std(BONE), 0, -0.13, 0.065));
      for (const ex of [-0.05, 0.05]) skull.add(mesh(masso(3, 0.034, 0.036, 0.024, 10), std('#20182c'), ex, 0.005, 0.118));
      skull.add(mesh(new THREE.OctahedronGeometry(0.018), std('#20182c'), 0, -0.04, 0.128));
      for (let k = 0; k < 4; k++) skull.add(mesh(new THREE.BoxGeometry(0.005, 0.05, 0.01), std('#6a5e48'), -0.036 + k * 0.024, -0.1, 0.108));
      for (const ex of [-0.045, 0.045]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 5, 4), glowMat('#d9b8ff'));
        eye.position.set(ex, 0.005, 0.137);
        eye.scale.setScalar(0.6);
        skull.add(eye);
        v.glow.push(eye);
      }
      skull.position.set(0, 1.3, 0);
      root.add(skull);
      // muschio e crepe sul bordo della vasca
      for (let i = 0; i < 6; i++) {
        const a = i * 1.07 + 0.4;
        const moss = mesh(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.02, 0), std('#3d5a2a', { roughness: 1 }), Math.cos(a) * 0.9, 0.1 + (i % 2) * 0.05, Math.sin(a) * 0.9);
        moss.scale.y = 0.5;
        root.add(moss);
      }
      break;
    }
    case 'altare-sangue': {
      v.color = '#d0202e';
      v.mist = '#7a0010';
      root.add(mesh(tornito([[0, 0], [0.86, 0], [0.84, 0.1], [0.7, 0.13], [0.66, 0.24], [0, 0.24]], 7), std('#4a2c34'), 0, 0, 0));
      root.add(mesh(tornito([[0, 0], [0.42, 0], [0.3, 0.12], [0.27, 0.4], [0.44, 0.56], [0, 0.56]], 6), std('#5e343c'), 0, 0.22, 0));
      for (let i = 0; i < 6; i++) root.add(mesh(masso(i, 0.1, 0.09, 0.1, 12), std(BONE), Math.cos(i * 1.05 + 0.5) * 0.7, 0.2, Math.sin(i * 1.05 + 0.5) * 0.7));
      const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.16, 10), std(IRON, { metalness: 0.5 }), 0, 0.86, 0);
      root.add(bowl);
      const blood = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), materialeLiquido('conca', '#e0202c', 0.3));
      blood.rotation.x = -Math.PI / 2;
      blood.position.y = 0.945;
      root.add(blood);
      v.liquid.push(blood);
      // spuntoni e catene
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const spike = mesh(ramo([[Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.62], [Math.cos(a) * 0.74, 0.55, Math.sin(a) * 0.74], [Math.cos(a) * 0.5, 0.98, Math.sin(a) * 0.5]], [0.09, 0.075, 0.012], 6), std(BONE));
        root.add(spike);
      }
      const drip = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.4), glowMat('#6a0810'));
      drip.position.set(0.15, 0.55, 0.28);
      root.add(drip);
      break;
    }
    case 'bara': {
      v.color = '#9b5cff';
      const wood = std('#3d2a22');
      // bara a sei lati, coperchio con croce rovesciata e catene
      const shape = new THREE.Shape();
      shape.moveTo(-0.22, -0.7);
      shape.lineTo(0.22, -0.7);
      shape.lineTo(0.36, 0.25);
      shape.lineTo(0.26, 0.7);
      shape.lineTo(-0.26, 0.7);
      shape.lineTo(-0.36, 0.25);
      shape.closePath();
      const box = new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false });
      const coffin = mesh(box, wood);
      coffin.rotation.x = -Math.PI / 2;
      root.add(coffin);
      // la cassa segue i sei lati: assi in piedi, zoccolo e cornice, angolari di ferro battuto
      const lati: [number, number][] = [[-0.22, 0.7], [0.22, 0.7], [0.36, -0.25], [0.26, -0.7], [-0.26, -0.7], [-0.36, -0.25]];
      const ferro = std('#6a6874', { metalness: 0.55, roughness: 0.45 });
      lati.forEach(([ax, az], i) => {
        const [bx, bz] = lati[(i + 1) % 6];
        const len = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax);
        const at = (u: number): [number, number] => [ax + (bx - ax) * u, az + (bz - az) * u];
        const [mx, mz] = at(0.5);
        const pz = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
          const o = mesh(g, m, x, y, z);
          o.rotation.y = ry;
          root.add(o);
        };
        pz(blocco(len + 0.03, 0.06, 0.05, 0.012), std('#4a3228'), mx, 0.03, mz);
        pz(blocco(len + 0.03, 0.045, 0.045, 0.012), std('#5a3e32'), mx, 0.335, mz);
        const n = Math.max(2, Math.round(len / 0.17));
        for (let k = 0; k < n; k++) {
          const [x, z] = at((k + 0.5) / n);
          pz(blocco(len / n - 0.012, 0.26, 0.035, 0.006), std(k % 2 ? '#5e4032' : '#523729'), x, 0.185, z);
        }
        const c = mesh(blocco(0.075, 0.34, 0.075, 0.015), ferro, ax, 0.18, az);
        c.rotation.y = ry + 0.5;
        root.add(c);
      });
      // maniglie ad anello sui fianchi
      for (const sx of [-1, 1]) for (const hz of [-0.42, 0.18]) {
        const x = sx * (hz < 0 ? 0.335 : 0.3);
        root.add(mesh(rullo(0.035, 0.035, 0.02, 8).rotateZ(Math.PI / 2), ferro, x + sx * 0.02, 0.22, hz));
        const an = mesh(new THREE.TorusGeometry(0.05, 0.012, 5, 10), ferro, x + sx * 0.035, 0.175, hz);
        an.rotation.y = Math.PI / 2;
        root.add(an);
      }
      const lid = new THREE.Group();
      const piatto = (k: number, h: number, y: number, c: string) => {
        const s2 = new THREE.Shape();
        lati.forEach(([x, z], i) => (i ? s2.lineTo(x * k, -z * (1 - (1 - k) * 0.45)) : s2.moveTo(x * k, -z * (1 - (1 - k) * 0.45))));
        s2.closePath();
        const m = mesh(new THREE.ExtrudeGeometry(s2, { depth: h, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.02, bevelSegments: 1 }), std(c));
        m.rotation.x = -Math.PI / 2;
        m.position.y = y;
        lid.add(m);
      };
      // coperchio a gradini: cornice, piano di assi, dorso rialzato
      piatto(1.04, 0.03, 0.02, '#553a2e');
      piatto(0.86, 0.035, 0.055, '#75503e');
      piatto(0.62, 0.03, 0.095, '#64432f');
      lati.forEach(([x, z]) => lid.add(mesh(tornito([[0.032, 0], [0.026, 0.02], [0, 0.03]], 8), std('#a8a6b2', { metalness: 0.5 }), x * 0.95, 0.07, z * 0.97)));
      // croce d'argento annerito con l'anima viola accesa, e un teschio al centro
      const arg = std('#8c8a98', { metalness: 0.5, roughness: 0.4 });
      lid.add(mesh(blocco(0.085, 0.03, 0.82, 0.012), arg, 0, 0.158, 0.02), mesh(blocco(0.36, 0.03, 0.085, 0.012), arg, 0, 0.16, 0.2));
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.016, 0.74), glowMat('#9b5cff'));
      cross1.position.set(0, 0.176, 0.02);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.016, 0.03), glowMat('#9b5cff'));
      cross2.position.set(0, 0.177, 0.2);
      lid.add(cross1, cross2);
      lid.add(mesh(tornito([[0.05, 0], [0.075, 0.03], [0.06, 0.075], [0, 0.095]], 10, 0.9, 1), std(BONE), 0, 0.17, 0.2));
      lid.add(mesh(blocco(0.07, 0.035, 0.05, 0.012), std('#c9bb9c'), 0, 0.19, 0.275));
      for (const ex of [-0.027, 0.027]) lid.add(mesh(new THREE.OctahedronGeometry(0.02), std('#1a1222'), ex, 0.232, 0.245));
      lid.position.y = 0.36;
      root.add(lid);
      v.glow.push(cross1, cross2);
      // catene vere, a maglie alternate, che scavalcano il coperchio
      for (const cz of [-0.36, 0.42]) {
        const larg = cz < 0 ? 0.36 : 0.31;
        for (let k = 0; k < 13; k++) {
          const a = (k / 12) * Math.PI;
          const an = mesh(new THREE.TorusGeometry(0.036, 0.011, 4, 7), ferro, Math.cos(a) * (larg + 0.05), 0.12 + Math.pow(Math.sin(a), 0.55) * 0.42, cz);
          an.scale.x = 1.35;
          an.rotation.set(0, 0, a + Math.PI / 2);
          if (k % 2) an.rotateX(Math.PI / 2);
          root.add(an);
        }
      }
      root.rotation.y = (p.id % 4) * (Math.PI / 2);
      root.userData.lid = lid;
      break;
    }
    case 'pozzo': {
      v.color = GOLD;
      // vera di conci a tre corsi sfalsati, col bordo di pietra chiara
      const n = 10;
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < n; i++) {
          const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2;
          const b = mesh(new THREE.BoxGeometry(0.34, r === 2 ? 0.1 : 0.17, r === 2 ? 0.27 : 0.2), std(r === 2 ? '#a09aa6' : ['#6d6a72', '#7b7680', '#5d5a64'][(i * 2 + r) % 3]), Math.cos(a) * 0.56, [0.085, 0.26, 0.4][r], Math.sin(a) * 0.56);
          b.rotation.y = Math.PI / 2 - a;
          root.add(b);
        }
      const dark = new THREE.Mesh(new THREE.CircleGeometry(0.46, 14), new THREE.MeshBasicMaterial({ color: '#05060a' }));
      dark.rotation.x = -Math.PI / 2;
      dark.position.y = 0.3;
      root.add(dark);
      // monete vere sul fondo del pozzo, ferme: luccicano soltanto
      const coinMat = std('#ffd25a', { metalness: 0.8, roughness: 0.3, emissive: '#7a5a10', emissiveIntensity: 0.6 });
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, r = 0.08 + (i % 4) * 0.07;
        const c = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 8), coinMat, Math.cos(a) * r, 0.315 + (i % 3) * 0.006, Math.sin(a) * r);
        c.rotation.set((i % 3) * 0.25, a, (i % 2) * 0.3);
        root.add(c);
      }
      // due pali, verricello con la manovella e la corda, tettuccio a scaglie, secchio cerchiato
      for (const sx of [-0.6, 0.6]) root.add(mesh(ramo([[sx, 0, 0], [sx, 0.8, 0], [sx * 0.97, 1.5, 0]], [0.075, 0.06, 0.06], 6), std('#6a4a30')));
      const drum = mesh(rullo(0.09, 0.09, 0.9, 8), std('#8a6040'), 0, 1.14, 0);
      drum.rotation.z = Math.PI / 2;
      root.add(drum);
      for (let i = 0; i < 4; i++) {
        const c = mesh(tornito([[0.08, -0.025], [0.115, 0], [0.08, 0.025]], 8), std('#c8b088'), -0.08 + i * 0.05, 1.14, 0);
        c.rotation.z = Math.PI / 2;
        root.add(c);
      }
      root.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), std(IRON), 0.7, 1.06, 0));
      root.add(mesh(new THREE.BoxGeometry(0.16, 0.05, 0.05), std('#8a6040'), 0.78, 0.97, 0));
      for (const sz of [-1, 1])
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 4; i++) {
            const t = mesh(new THREE.BoxGeometry(0.4, 0.05, 0.27), std(['#8a4a34', '#9c5a40', '#7a3e2c'][(i + r) % 3]), -0.6 + i * 0.4, 1.86 - r * 0.15 + 0.012 * (i % 2), sz * (0.1 + r * 0.19));
            t.rotation.x = sz * 0.68;
            root.add(t);
          }
      root.add(mesh(new THREE.BoxGeometry(1.68, 0.09, 0.12), std('#5a3a24'), 0, 1.95, 0));
      root.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 4), std('#c8b088'), 0, 0.98, 0));
      root.add(mesh(tornito([[0, 0], [0.09, 0], [0.12, 0.17], [0.1, 0.17], [0, 0.05]], 8), std('#8a5a34'), 0, 0.68, 0));
      for (const y of [0.72, 0.81]) root.add(mesh(tornito([[0.1, -0.012], [0.118, 0], [0.1, 0.012]], 8), std(IRON), 0, y, 0));
      break;
    }
    case 'incudine': {
      v.color = '#7cf0ff';
      v.mist = '#ffb347';
      root.add(mesh(ramo([[0, -0.02, 0], [0, 0.12, 0], [0.01, 0.5, 0]], [0.44, 0.36, 0.33], 9), std('#6a4a30')));
      root.add(mesh(rullo(0.29, 0.29, 0.03, 9), std('#b08a5a'), 0.01, 0.5, 0));
      root.add(mesh(tornito([[0.35, -0.03], [0.375, 0], [0.34, 0.03]], 9), std(IRON), 0, 0.34, 0));
      const iron = std('#4b4d55', { metalness: 0.7, roughness: 0.4 });
      root.add(mesh(tornito([[0, 0], [0.24, 0], [0.24, 0.05], [0.12, 0.12], [0.12, 0.16], [0.21, 0.22], [0, 0.22]], 4, 1.1, 0.8), iron, 0, 0.51, 0));
      root.add(mesh(new THREE.BoxGeometry(0.62, 0.15, 0.32), iron, 0.1, 0.77, 0));
      const horn = mesh(ramo([[-0.18, 0.75, 0], [-0.42, 0.79, 0], [-0.66, 0.84, 0]], [0.14, 0.1, 0.015], 7), iron);
      root.add(horn);
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.09), glowMat('#7cf0ff'));
      rune.position.set(0.06, 0.77, 0.165);
      root.add(rune);
      v.glow.push(rune);
      // martello appoggiato
      const hammer = new THREE.Group();
      hammer.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), std('#5a3a24'), 0, 0.25, 0));
      hammer.add(mesh(new THREE.BoxGeometry(0.22, 0.1, 0.1), iron, 0, 0.5, 0));
      hammer.position.set(0.32, 0.84, -0.05);
      hammer.rotation.z = -1.2;
      root.add(hammer);
      // spada sull'incudine, rovente
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.06), glowMat('#ff8a3a'));
      blade.position.set(0.1, 0.85, 0.05);
      root.add(blade);
      v.glow.push(blade);
      break;
    }
    case 'statua': {
      v.color = '#ffe08a';
      root.add(mesh(new THREE.BoxGeometry(0.9, 0.3, 0.9), std(STONE_D), 0, 0.15, 0));
      root.add(mesh(new THREE.BoxGeometry(0.7, 0.2, 0.7), std(STONE), 0, 0.4, 0));
      // cavaliere inginocchiato con la spada piantata
      const s = std('#8a8790');
      const sL = std('#a9a6b0'), sD = std('#66636e'), sN = std('#403d48');
      const Z = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
        const o = mesh(g, m, x, y, z);
        o.rotation.set(rx, ry, rz);
        root.add(o);
        return o;
      };
      // targa con le rune sul basamento, erba e crepe del tempo
      Z(blocco(0.46, 0.12, 0.03, 0.012), sL, 0, 0.17, 0.455);
      for (let k = 0; k < 5; k++) Z(new THREE.BoxGeometry(0.02, 0.05 + (k % 2) * 0.02, 0.012), sN, -0.15 + k * 0.075, 0.17, 0.472, 0, 0, (k - 2) * 0.12);
      for (const [mx, mz] of [[-0.42, 0.4], [0.38, 0.42], [0.44, -0.2]]) Z(masso(4, 0.12, 0.04, 0.09, 10), std('#4e6a36'), mx, 0.3, mz);
      const B0 = 0.5;
      // gamba avanti piegata, gamba dietro col ginocchio a terra: cosciali, ginocchiere, schinieri, scarpe
      Z(ramo([[-0.1, B0 + 0.36, 0.0], [-0.14, B0 + 0.41, 0.17], [-0.15, B0 + 0.38, 0.29]], [0.115, 0.105, 0.085], 9), s);
      Z(ramo([[-0.15, B0 + 0.36, 0.3], [-0.15, B0 + 0.2, 0.32], [-0.15, B0 + 0.05, 0.3]], [0.082, 0.085, 0.06], 9), sD);
      Z(masso(5, 0.085, 0.08, 0.08, 15), sL, -0.15, B0 + 0.4, 0.32);
      Z(blocco(0.12, 0.07, 0.24, 0.03), s, -0.15, B0 + 0.035, 0.36);
      Z(ramo([[0.1, B0 + 0.36, 0], [0.14, B0 + 0.2, 0.09], [0.15, B0 + 0.08, 0.14]], [0.115, 0.1, 0.085], 9), s);
      Z(ramo([[0.15, B0 + 0.07, 0.1], [0.15, B0 + 0.07, -0.1], [0.14, B0 + 0.06, -0.26]], [0.08, 0.082, 0.06], 9), sD);
      Z(masso(9, 0.085, 0.075, 0.08, 15), sL, 0.15, B0 + 0.09, 0.17);
      Z(blocco(0.11, 0.2, 0.08, 0.03), s, 0.14, B0 + 0.1, -0.3);
      // falda di lame, corazza col costolone, gorgiera
      Z(tornito([[0.2, 0], [0.21, 0.05], [0.185, 0.06], [0.19, 0.12], [0.16, 0.13], [0.15, 0.18]], 11, 1, 0.78), sD, 0, B0 + 0.24, 0);
      Z(tornito([[0, 0], [0.145, 0], [0.14, 0.05], [0.2, 0.2], [0.215, 0.3], [0.17, 0.39], [0.09, 0.43], [0, 0.43]], 12, 1, 0.74), s, 0, B0 + 0.4, 0.01, 0.16);
      Z(blocco(0.03, 0.27, 0.03, 0.01), sL, 0, B0 + 0.58, 0.185, 0.02);
      Z(tornito([[0.1, 0], [0.115, 0.03], [0.085, 0.07]], 11), sL, 0, B0 + 0.79, 0.07, 0.2);
      // mantello che scende a pieghe dalle spalle fino al basamento
      for (let k = 0; k < 7; k++) {
        const u = (k - 3) / 3;
        Z(ramo([[u * 0.17, B0 + 0.8, -0.07 - (1 - u * u) * 0.05], [u * 0.25, B0 + 0.45, -0.17 - (1 - u * u) * 0.08], [u * 0.33, B0 + 0.03, -0.26 - (1 - u * u) * 0.12]], [0.05, 0.065, 0.085], 6), k % 2 ? sD : std('#75727d'));
      }
      // spallacci a tre lame e braccia che stringono l'elsa
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 3; k++) Z(tornito([[0.125 - k * 0.012, 0], [0.12 - k * 0.012, 0.045], [0.07, 0.085], [0, 0.1]], 10), k === 1 ? s : sL, sx * (0.225 + k * 0.022), B0 + 0.76 - k * 0.05, 0.04, 0, 0, -sx * (0.35 + k * 0.25));
        Z(ramo([[sx * 0.25, B0 + 0.74, 0.04], [sx * 0.28, B0 + 0.56, 0.15]], [0.07, 0.062], 8), s);
        Z(masso(sx + 12, 0.066, 0.06, 0.066, 13), sL, sx * 0.285, B0 + 0.55, 0.16);
        Z(ramo([[sx * 0.28, B0 + 0.55, 0.17], [sx * 0.17, B0 + 0.6, 0.29], [sx * 0.05, B0 + 0.65, 0.375]], [0.058, 0.06, 0.044], 8), sD);
        Z(masso(sx + 20, 0.052, 0.045, 0.05, 13), sL, sx * 0.035, B0 + 0.655, 0.395);
      }
      // elmo chino: coppo, celata col naso, pennacchio di pietra
      const testa = new THREE.Group();
      testa.add(mesh(tornito([[0, 0], [0.095, 0], [0.12, 0.07], [0.122, 0.15], [0.085, 0.235], [0, 0.265]], 12, 0.92, 1.06), sL, 0, 0, 0));
      testa.add(mesh(tornito([[0.108, 0], [0.132, 0.035], [0.126, 0.07]], 12, 0.92, 1.06), s, 0, -0.005, 0));
      testa.add(mesh(blocco(0.03, 0.17, 0.035, 0.01), s, 0, 0.115, 0.125));
      testa.add(mesh(ramo([[0, 0.17, 0.11], [0, 0.29, 0.02], [0, 0.27, -0.1], [0, 0.13, -0.17]], [0.02, 0.045, 0.05, 0.016], 7), sD));
      for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) testa.add(mesh(new THREE.BoxGeometry(0.008, 0.045, 0.01), sN, sx * (0.035 + k * 0.022), 0.055, 0.123 - k * 0.008));
      testa.position.set(0, B0 + 0.83, 0.09);
      testa.rotation.x = 0.32;
      root.add(testa);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.02, 0.02), glowMat('#ffe08a'));
      visor.position.set(0, B0 + 0.905, 0.232);
      visor.rotation.x = 0.32;
      root.add(visor);
      v.glow.push(visor);
      // spada piantata nel basamento: lama con lo sguscio, elsa ricurva, impugnatura avvolta, pomo
      const lama = std('#c4c1cc', { metalness: 0.4, roughness: 0.45 });
      Z(tornito([[0, 0], [0.034, 0.05], [0.04, 0.56], [0, 0.56]], 4, 1, 0.38), lama, 0, B0 - 0.01, 0.42);
      Z(blocco(0.012, 0.44, 0.034, 0), sD, 0, B0 + 0.32, 0.42);
      Z(ramo([[-0.15, B0 + 0.6, 0.42], [0, B0 + 0.57, 0.42], [0.15, B0 + 0.6, 0.42]], [0.016, 0.03, 0.016], 7), sL);
      Z(rullo(0.02, 0.022, 0.18, 7), sN, 0, B0 + 0.67, 0.42);
      Z(masso(2, 0.034, 0.034, 0.034, 12), sL, 0, B0 + 0.78, 0.42);
      // un sigillo di luce che gira piano sopra il capo
      const halo = new THREE.Group();
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), luceMat(runeTex(), '#ffd879', 0.8));
      sig.rotation.x = -Math.PI / 2;
      halo.add(sig);
      halo.position.y = B0 + 1.26;
      root.add(halo);
      v.glow.push(sig);
      v.spin.push(halo);
      root.rotation.y = Math.PI;
      break;
    }
    case 'tomo': {
      v.color = '#4dff9a';
      v.mist = '#4dff9a';
      const wood = std('#5a4030'), woodD = std('#3b2a20'), ott = std('#a8803a', { metalness: 0.6, roughness: 0.4 });
      // leggio gotico: tre zampe ad artiglio, fusto tornito, mensola con la cornice e il fermo
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 0.52, c = Math.cos(a), sn = Math.sin(a);
        root.add(mesh(ramo([[c * 0.05, 0.2, sn * 0.05], [c * 0.2, 0.15, sn * 0.2], [c * 0.29, 0.045, sn * 0.29], [c * 0.36, 0.03, sn * 0.36]], [0.055, 0.045, 0.04, 0.05], 7), woodD));
        root.add(mesh(masso(k, 0.05, 0.035, 0.05, 11), ott, c * 0.36, 0.03, sn * 0.36));
      }
      root.add(mesh(tornito([[0, 0.12], [0.07, 0.12], [0.1, 0.19], [0.055, 0.25], [0.065, 0.31], [0.05, 0.36], [0.05, 0.56], [0.085, 0.6], [0.085, 0.64], [0.05, 0.68], [0.06, 0.78], [0.13, 0.85], [0, 0.86]], 11), wood));
      root.add(mesh(tornito([[0.052, 0.44], [0.066, 0.46], [0.052, 0.48]], 11), ott));
      const book = new THREE.Group();
      book.add(mesh(blocco(0.66, 0.04, 0.48, 0.012), woodD, 0, -0.045, 0));
      book.add(mesh(blocco(0.68, 0.06, 0.04, 0.012), wood, 0, -0.015, 0.235));
      for (const sx of [-1, 1]) book.add(mesh(blocco(0.03, 0.05, 0.47, 0.01), wood, sx * 0.325, -0.025, 0));
      // il tomo: copertina di pelle con gli angoli d'ottone, due blocchi di pagine arcuate
      book.add(mesh(blocco(0.58, 0.025, 0.4, 0.01), std('#4a2350'), 0, -0.01, -0.01));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) book.add(mesh(blocco(0.07, 0.034, 0.07, 0.01), ott, sx * 0.265, -0.009, -0.01 + sz * 0.175));
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 5; k++) {
          const u = (k + 0.5) / 5, h = 0.03 + Math.sin(u * 2.4 + 0.25) * 0.032;
          const pg = mesh(blocco(0.054, h, 0.36, 0.004), std(k % 2 ? '#e4d8b4' : '#dccfa8'), sx * (0.01 + u * 0.262), h / 2, -0.01);
          pg.rotation.z = sx * (0.42 - u) * 0.35;
          book.add(pg);
        }
        for (let k = 0; k < 3; k++) book.add(mesh(new THREE.BoxGeometry(0.006, 0.006, 0.365), std('#a89468'), sx * 0.276, 0.012 + k * 0.009, -0.01));
      }
      // nastro segnalibro che pende dal leggio
      book.add(mesh(ramo([[0.02, 0.06, -0.15], [0.03, 0.066, 0.1], [0.05, 0.03, 0.24], [0.06, -0.12, 0.27]], [0.012, 0.012, 0.012, 0.016], 4), std('#a8283a')));
      // le rune che si alzano dalle pagine
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), luceMat(runeTex(), '#4dff9a', 0.9));
      sig.rotation.x = -Math.PI / 2;
      sig.position.y = 0.1;
      book.add(sig);
      book.position.y = 0.96;
      book.rotation.x = 0.42;
      root.add(book);
      v.glow.push(sig);
      // occhio che fluttua sopra il libro
      const eye = mesh(new THREE.SphereGeometry(0.085, 14, 10), new THREE.MeshStandardMaterial({ color: '#dff4e2', emissive: '#4dff9a', emissiveIntensity: 0.4, roughness: 0.2 }), 0, 1.35, 0);
      const iride = new THREE.Mesh(new THREE.CircleGeometry(0.046, 16), materialeLiquido('varco', '#3dffa0', 0.05));
      iride.position.z = 0.081;
      const pupil = new THREE.Mesh(tornito([[0, -0.036], [0.013, 0], [0, 0.036]], 6, 1, 0.3), new THREE.MeshBasicMaterial({ color: '#08110a' }));
      pupil.position.z = 0.084;
      eye.add(iride, pupil);
      // palpebre di carne scura e ciglia: un occhio strappato, non una pallina
      for (const s of [1, -1]) {
        const p2 = mesh(ramo([[-0.085, 0, 0.03], [-0.05, s * 0.045, 0.078], [0, s * 0.06, 0.088], [0.05, s * 0.045, 0.078], [0.085, 0, 0.03]], [0.008, 0.016, 0.019, 0.016, 0.008], 6), std('#5a2c44'));
        eye.add(p2);
      }
      for (let k = 0; k < 4; k++) eye.add(mesh(ramo([[(k - 1.5) * 0.025, -0.01, -0.07], [(k - 1.5) * 0.05, -0.05, -0.13], [(k - 1.5) * 0.045, -0.13, -0.15 - (k % 2) * 0.03]], [0.014, 0.01, 0.003], 5), std('#7a2c3c')));
      root.add(eye);
      v.glow.push(eye);
      root.userData.eye = eye;
      for (const sx of [-0.3, 0.3]) {
        root.add(mesh(ramo([[sx * 0.4, 0.82, -0.02], [sx * 0.95, 0.84, -0.02], [sx * 1.25, 0.95, -0.02]], [0.02, 0.018, 0.016], 6), ott));
        root.add(mesh(tornito([[0.02, 0], [0.06, 0.02], [0.065, 0.04], [0, 0.03]], 9), ott, sx * 1.25, 0.94, -0.02));
        root.add(mesh(tornito([[0, 0], [0.042, 0], [0.036, 0.1], [0.044, 0.13], [0.03, 0.15], [0, 0.14]], 9), std(BONE), sx * 1.25, 0.96, -0.02));
        const f = creaFiamma('#4dff9a', 0.5);
        f.position.set(sx * 1.25, 1.17, -0.02);
        root.add(f);
        v.flames.push(f);
      }
      break;
    }
    case 'portale': {
      v.color = '#7cf7ff';
      v.mist = '#7cf7ff';
      // arco di pietre con rune e un velo che gira
      const n = 9;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (i / (n - 1));
        const st = mesh(blocco(0.3, 0.34 + (i % 2) * 0.08, 0.34, 0.04), std(i % 2 ? '#7c7984' : '#57535c'), Math.cos(a) * 0.85, 0.15 + Math.sin(a) * 1.5, 0);
        st.rotation.z = a - Math.PI / 2;
        root.add(st);
        if (i % 2 === 0) {
          const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), glowMat('#7cf7ff'));
          r.position.set(Math.cos(a) * 0.85, 0.15 + Math.sin(a) * 1.5, 0.178);
          r.rotation.z = a;
          root.add(r);
          v.glow.push(r);
        }
      }
      const veil = new THREE.Mesh(new THREE.CircleGeometry(0.78, 28), materialeLiquido('varco', '#4fc4ff', 0.78, 0.96));
      veil.scale.y = 1.75;
      veil.position.y = 0.92;
      root.add(veil);
      // un sigillo di rune che gira nel velo
      const swirl = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), luceMat(runeTex(), '#bdf4ff', 0.5));
      swirl.position.set(0, 0.95, 0.03);
      root.add(swirl);
      v.liquid.push(veil);
      root.userData.swirl = swirl;
      root.add(mesh(new THREE.BoxGeometry(2.0, 0.1, 0.6), std(STONE_D), 0, 0.05, 0));
      // sempre rivolto verso la telecamera, così l'arco si vede intero
      break;
    }
    case 'calderone': {
      v.color = '#ff4f7a';
      v.mist = '#ff8fb0';
      const iron = std('#2d2c33', { metalness: 0.5, roughness: 0.5 });
      const pot = mesh(tornito([[0, 0.07], [0.26, 0.09], [0.44, 0.26], [0.5, 0.5], [0.45, 0.74], [0.36, 0.86], [0.42, 0.92], [0.4, 0.97], [0.33, 0.93], [0.34, 0.8]], 12), std('#45434e', { metalness: 0.5, roughness: 0.5 }));
      for (const sx of [-1, 1]) root.add(mesh(new THREE.TorusGeometry(0.09, 0.022, 4, 8), iron, sx * 0.5, 0.72, 0));
      for (let i = 0; i < 6; i++) root.add(mesh(ramo([[Math.cos(i * 1.05) * 0.5, 0.03, Math.sin(i * 1.05) * 0.5], [Math.cos(i * 1.05) * 0.12, 0.09, Math.sin(i * 1.05) * 0.12]], [0.055, 0.045], 5), std('#5a3a24')));
      root.add(pot);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        root.add(mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), iron, Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36));
      }
      const brew = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), materialeLiquido('conca', '#ff4f80', 0.34));
      brew.rotation.x = -Math.PI / 2;
      brew.position.y = 0.88;
      root.add(brew);
      v.liquid.push(brew);
      // brace sotto il calderone
      const coal = new THREE.Mesh(new THREE.CircleGeometry(0.34, 16), materialeLiquido('brace', '#ff6a1a', 0.34));
      coal.rotation.x = -Math.PI / 2;
      coal.position.y = 0.03;
      root.add(coal);
      v.glow.push(coal);
      // mestolo
      const ladle = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 5), std('#5a3a24'), 0.18, 1.05, 0);
      ladle.rotation.z = -0.5;
      root.add(ladle);
      break;
    }
    case 'braciere': {
      v.color = '#ff7a1a';
      v.mist = '#ff9a3a';
      const iron = std('#2d2c33', { metalness: 0.5 });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), iron, Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22);
        leg.rotation.z = Math.cos(a) * 0.2;
        leg.rotation.x = -Math.sin(a) * 0.2;
        root.add(leg);
      }
      root.add(mesh(tornito([[0, 0.76], [0.14, 0.78], [0.32, 0.88], [0.42, 1.02], [0.46, 1.03], [0.46, 1.09], [0.4, 1.09], [0.36, 1.0], [0, 0.98]], 9), std('#4a4852', { metalness: 0.5 })));
      root.add(mesh(tornito([[0.24, 0.3], [0.27, 0.32], [0.24, 0.34]], 9), iron));
      for (let i = 0; i < 6; i++) root.add(mesh(masso(i + 9, 0.1, 0.07, 0.1, 9), std('#2a2024'), Math.cos(i * 1.05) * 0.26, 1.04, Math.sin(i * 1.05) * 0.26));
      const coals = new THREE.Mesh(new THREE.CircleGeometry(0.38, 18), materialeLiquido('brace', '#ff5a1a', 0.38));
      coals.rotation.x = -Math.PI / 2;
      coals.position.y = 1.05;
      root.add(coals);
      v.glow.push(coals);
      for (let i = 0; i < 3; i++) {
        const f = creaFiamma(i === 1 ? '#ffb347' : '#ff6a1a', 1.5 - (i % 2) * 0.4);
        f.position.set((i - 1) * 0.16, 1.25, (i % 2) * 0.1);
        root.add(f);
        v.flames.push(f);
      }
      // teschi decorativi intorno
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        root.add(mesh(masso(i, 0.075, 0.075, 0.07, 12), std(BONE), Math.cos(a + 0.4) * 0.46, 0.95, Math.sin(a + 0.4) * 0.46));
      }
      break;
    }
    case 'pietra': {
      // pietra del viaggio: un menhir scolpito con rune azzurre, un cristallo che fluttua sopra e un
      // cerchio di rune incise per terra, da cui sale una polvere di luce
      v.color = '#8fd8ff';
      v.mist = '#bdeaff';
      const rock = std('#6e6a78');
      const rockD = std('#4e4a58');
      root.add(mesh(tornito([[0, 0], [0.88, 0], [0.86, 0.07], [0.72, 0.1], [0.7, 0.17], [0, 0.17]], 9), rockD));
      // obelisco che si stringe, con le fasce scolpite, la punta a piramide e i sassi incastrati alla base
      root.add(mesh(tornito([[0, 0.12], [0.44, 0.12], [0.42, 0.2], [0.36, 0.24], [0.27, 1.62], [0.32, 1.66], [0.32, 1.76], [0.24, 1.8], [0.0, 2.2]], 4), std('#7e7a8a')));
      for (const y of [0.42, 1.5]) root.add(mesh(tornito([[0.33 - y * 0.05, y - 0.04], [0.375 - y * 0.055, y - 0.02], [0.375 - y * 0.055, y + 0.02], [0.33 - y * 0.05, y + 0.04]], 4), std('#a09cb0')));
      for (let i = 0; i < 6; i++) root.add(mesh(masso(i + 14, 0.17, 0.13 + (i % 2) * 0.05, 0.15, 12), i % 2 ? rock : rockD, Math.cos(i * 1.05 + 0.5) * 0.47, 0.2, Math.sin(i * 1.05 + 0.5) * 0.47));
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), glowMat('#8fd8ff'));
        r.position.set(0, 0.6 + i * 0.25, 0.262 - i * 0.012);
        r.rotation.x = -0.05;
        root.add(r);
        v.glow.push(r);
      }
      // cerchio di otto pietre runiche piantate nel terreno, con la runa accesa sul lato rivolto al menhir
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const st = new THREE.Group();
        st.add(mesh(masso(i + 30, 0.15, 0.09, 0.13, 11), rockD, 0, 0.04, 0));
        const up = mesh(blocco(0.18, 0.3 + (i % 3) * 0.06, 0.12, 0.03), rock, 0, 0.17, 0);
        up.rotation.z = ((i % 3) - 1) * 0.08;
        st.add(up);
        const rr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.012), glowMat('#dff4ff'));
        rr.position.set(0, 0.2, -0.066);
        st.add(rr);
        v.glow.push(rr);
        st.position.set(Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95);
        st.lookAt(st.position.x * 2, 0, st.position.z * 2);
        root.add(st);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), glowMat('#c8f0ff'));
      gem.position.set(0, 2.45, 0);
      gem.scale.y = 1.5;
      root.add(gem);
      v.glow.push(gem);
      v.spin.push(gem);
      break;
    }
    case 'bacheca': {
      // bacheca degli incarichi: due pali, tettoia di tegole, fogli appuntati e una lanterna
      v.color = '#ffd166';
      const wood = std('#6a4428');
      const woodD = std('#3e2616');
      for (const x of [-0.74, 0.74]) {
        root.add(mesh(ramo([[x, 0, 0], [x, 1.0, 0], [x, 2.06, 0]], [0.09, 0.075, 0.07], 6), std('#5a3a22')));
        for (let k = 0; k < 3; k++) root.add(mesh(masso(k + 5, 0.13, 0.1, 0.12, 10), std(STONE), x + Math.cos(k * 2.1) * 0.13, 0.05, Math.sin(k * 2.1) * 0.13));
      }
      // tavolato a cinque assi con la cornice, tettoia a due falde di scandole
      for (let i = 0; i < 5; i++) root.add(mesh(new THREE.BoxGeometry(1.36, 0.17, 0.07), i % 2 ? wood : std('#7c5232'), 0, 0.9 + i * 0.18, 0));
      for (const y of [0.78, 1.74]) root.add(mesh(new THREE.BoxGeometry(1.56, 0.1, 0.13), woodD, 0, y, 0));
      for (const sz of [-1, 1])
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 5; i++) {
            const t = mesh(new THREE.BoxGeometry(0.4, 0.05, 0.3), std(['#8a3a2a', '#a04a36', '#743022'][(i * 2 + r) % 3]), -0.78 + i * 0.39, 2.22 - r * 0.13, sz * (0.11 + r * 0.22));
            t.rotation.x = sz * 0.52;
            root.add(t);
          }
      root.add(mesh(new THREE.BoxGeometry(2.05, 0.08, 0.12), woodD, 0, 2.3, 0));
      const papers = ['#f2ead8', '#ffe8a8', '#e8f0ff', '#f2ead8'];
      papers.forEach((c, i) => {
        const pp = mesh(new THREE.BoxGeometry(0.34, 0.4, 0.01), std(c), -0.45 + i * 0.3, 1.25 + (i % 2 ? 0.08 : -0.06), 0.05);
        pp.rotation.z = (i - 1.5) * 0.08;
        root.add(pp);
        const pin = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), glowMat(i % 2 ? '#ff5d73' : '#ffd166'));
        pin.position.set(-0.45 + i * 0.3, 1.43 + (i % 2 ? 0.08 : -0.06), 0.07);
        root.add(pin);
        v.glow.push(pin);
      });
      // sigillo dorato: c'è qualcosa da riscuotere
      const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat('#ffd23f'));
      seal.position.set(0, 2.62, 0);
      root.add(seal);
      v.glow.push(seal);
      v.spin.push(seal);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), glowMat('#ffb04a'));
      lamp.position.set(0.85, 1.6, 0.15);
      root.add(lamp);
      // la lanterna pende da un braccio di ferro piantato nel palo
      const ironM = std(IRON, { metalness: 0.5, roughness: 0.5 });
      root.add(mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), ironM, 0.82, 1.82, 0.15));
      root.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 4), ironM, 0.88, 1.765, 0.15));
      root.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.05, 6), ironM, 0.85, 1.7, 0.15));
      root.add(mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.03, 6), ironM, 0.85, 1.5, 0.15));
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) root.add(mesh(new THREE.BoxGeometry(0.012, 0.2, 0.012), ironM, 0.85 + ox * 0.055, 1.6, 0.15 + oz * 0.055));
      v.flames.push(lamp);
      break;
    }
    case 'mappe': {
      // nel municipio: tavolo con una grande mappa srotolata, pesi d'ottone, candela e bussola
      // (in casa il tavolo lo disegna già l'arredamento: lì niente doppione)
      if (!p.name) break;
      v.color = '#9fe7ff';
      const wood = std('#6a4428');
      const woodD = std('#3e2616');
      root.add(mesh(new THREE.BoxGeometry(1.7, 0.1, 1.1), wood, 0, 0.82, 0));
      root.add(mesh(new THREE.BoxGeometry(1.76, 0.05, 1.16), woodD, 0, 0.76, 0));
      for (const [x, z] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]]) {
        const leg = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.76, 6), woodD, x, 0.38, z);
        root.add(leg);
      }
      // la mappa: pergamena con le regioni dipinte
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 40;
      const g = cv.getContext('2d')!;
      g.fillStyle = '#e8d6a8';
      g.fillRect(0, 0, 64, 40);
      const blots: [string, number, number, number][] = [['#7fae5a', 18, 14, 10], ['#4f7a3a', 40, 10, 9], ['#c9a46a', 50, 28, 9], ['#9a8aa8', 14, 30, 8], ['#cfe8f0', 32, 24, 6]];
      for (const [c, x, y, r] of blots) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#8a5a2a';
      g.lineWidth = 1;
      g.setLineDash([2, 2]);
      g.beginPath();
      g.moveTo(8, 20);
      g.lineTo(30, 18);
      g.lineTo(46, 30);
      g.stroke();
      g.fillStyle = '#c0392b';
      g.fillRect(45, 29, 3, 3);
      const tex = new THREE.CanvasTexture(cv);
      tex.magFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      const map = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.88), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
      map.rotation.x = -Math.PI / 2;
      map.position.y = 0.875;
      root.add(map);
      // rotoli ai bordi
      for (const x of [-0.72, 0.72]) {
        const roll = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 8), std('#d8c494'), x, 0.9, 0);
        roll.rotation.x = Math.PI / 2;
        root.add(roll);
      }
      // pesi d'ottone e bussola
      for (const [x, z] of [[-0.5, -0.3], [0.45, 0.32]]) root.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 8), std(GOLD, { metalness: 0.6, roughness: 0.4 }), x, 0.91, z));
      const comp = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 12), std(GOLD, { metalness: 0.6, roughness: 0.4 }), 0.25, 0.9, -0.25);
      root.add(comp);
      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.16, 4), glowMat('#ff5d73'));
      needle.rotation.x = Math.PI / 2;
      needle.position.set(0.25, 0.925, -0.25);
      root.add(needle);
      v.spin.push(needle);
      // candela accesa
      root.add(mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.16, 8), std('#f2ead8'), -0.6, 0.95, 0.35));
      const fl = creaFiamma('#ffb04a', 0.6);
      fl.position.set(-0.6, 1.1, 0.35);
      root.add(fl);
      v.flames.push(fl);
      break;
    }
    case 'albo': {
      // albo degli eroi: leggio intagliato con un grosso libro aperto e i nomi che brillano
      v.color = '#ffd166';
      const woodD = std('#3e2616');
      root.add(mesh(tornito([[0, 0], [0.38, 0], [0.36, 0.08], [0.25, 0.12], [0.22, 0.17], [0, 0.17]], 8), std('#8a8792')));
      root.add(mesh(tornito([[0, 0.15], [0.14, 0.15], [0.08, 0.28], [0.13, 0.55], [0.07, 0.72], [0.08, 0.95], [0.18, 1.08], [0, 1.08]], 8), std('#5a3a22')));
      const top = new THREE.Group();
      top.position.set(0, 1.1, 0);
      top.rotation.x = -0.55;
      top.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.56), woodD, 0, 0, 0));
      // libro aperto: due pagine leggermente incurvate e la copertina rossa sotto
      top.add(mesh(new THREE.BoxGeometry(0.74, 0.04, 0.5), std('#7a1f2a'), 0, 0.045, 0));
      for (const x of [-0.18, 0.18]) {
        const page = mesh(new THREE.BoxGeometry(0.34, 0.03, 0.46), std('#f2ead8'), x, 0.08, 0);
        page.rotation.z = x < 0 ? 0.07 : -0.07;
        top.add(page);
        for (let i = 0; i < 4; i++) {
          const line = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.025), glowMat(i === 0 ? '#ffd166' : '#a88a5a'));
          line.rotation.x = -Math.PI / 2;
          line.rotation.z = x < 0 ? 0.07 : -0.07;
          line.position.set(x, 0.1, -0.15 + i * 0.09);
          top.add(line);
          if (i === 0) v.glow.push(line);
        }
      }
      // nastro segnalibro
      top.add(mesh(new THREE.BoxGeometry(0.03, 0.01, 0.3), std('#c0392b'), 0, 0.1, 0.32));
      root.add(top);
      // stella dorata che gira sopra
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat('#ffd23f'));
      star.position.set(0, 1.62, 0);
      root.add(star);
      v.glow.push(star);
      v.spin.push(star);
      v.mist = '#ffd166';
      break;
    }
    case 'carovana': {
      // carro della carovana: ruote a raggi, cassone, telone a botte, casse e una lanterna appesa
      v.color = '#ffcf6a';
      const wood = std('#7a5030');
      const woodD = std('#4a2e1a');
      root.add(mesh(new THREE.BoxGeometry(0.92, 0.12, 1.86), woodD, 0, 0.44, 0));
      for (const sx of [-0.48, 0.48]) for (let i = 0; i < 3; i++) root.add(mesh(new THREE.BoxGeometry(0.06, 0.13, 1.92), i % 2 ? wood : std('#8a5c38'), sx, 0.56 + i * 0.14, 0));
      for (const sz of [-0.93, 0.93]) for (let i = 0; i < 3; i++) root.add(mesh(new THREE.BoxGeometry(0.94, 0.13, 0.06), i % 2 ? wood : std('#8a5c38'), 0, 0.56 + i * 0.14, sz));
      root.add(mesh(new THREE.BoxGeometry(0.88, 0.24, 1.78), std('#6a4a30'), 0, 0.62, 0));
      for (const sx of [-0.55, 0.55])
        for (const sz of [-0.62, 0.62]) {
          // cerchio di legno col bordo di ferro e il mozzo
          for (const [rr, c, t] of [[0.33, '#7a5030', 0.05], [0.37, '#3a3a40', 0.02]] as const) {
            const wh = mesh(tornito([[rr - 0.045, -t], [rr, -t], [rr, t], [rr - 0.045, t], [rr - 0.045, -t]], 12), std(c), sx, 0.37, sz);
            wh.rotation.z = Math.PI / 2;
            root.add(wh);
          }
          const hub = mesh(rullo(0.08, 0.08, 0.16, 8), std('#a07a4c'), sx, 0.37, sz);
          hub.rotation.z = Math.PI / 2;
          root.add(hub);
          for (let k = 0; k < 4; k++) {
            const sp = mesh(new THREE.BoxGeometry(0.045, 0.66, 0.05), std('#a07a4c'), sx, 0.37, sz);
            sp.rotation.x = (k / 4) * Math.PI;
            root.add(sp);
          }
        }
      const cover = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 10, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#e8dcc0', side: THREE.DoubleSide, roughness: 0.95, flatShading: true }));
      cover.rotation.z = Math.PI / 2;
      cover.rotation.y = Math.PI / 2;
      cover.position.set(0, 0.8, -0.05);
      cover.castShadow = true;
      root.add(cover);
      for (let i = 0; i < 3; i++) root.add(mesh(new THREE.TorusGeometry(0.55, 0.025, 4, 10, Math.PI), woodD, 0, 0.8, -0.75 + i * 0.7).rotateY(Math.PI / 2).rotateY(-Math.PI / 2));
      root.add(mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), std('#8a6a3a'), 0.75, 0.2, 1.0));
      root.add(mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), std('#6a5a3a'), 0.85, 0.55, 1.05));
      // timone: parte da sotto il cassone e appoggia la punta per terra
      const shaft = mesh(new THREE.BoxGeometry(0.06, 0.06, 1.12), woodD, 0, 0.25, 1.43);
      shaft.rotation.x = 0.36;
      root.add(shaft);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 5), glowMat('#ffb04a'));
      lamp.position.set(-0.5, 1.2, 1.06);
      root.add(lamp);
      // la lanterna pende da un'asta piantata nell'angolo del cassone
      const ironM = std(IRON, { metalness: 0.5, roughness: 0.5 });
      root.add(mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), woodD, -0.47, 1.15, 0.92));
      root.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.2), ironM, -0.48, 1.5, 1.0));
      root.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 4), ironM, -0.5, 1.43, 1.06));
      root.add(mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.05, 6), ironM, -0.5, 1.35, 1.06));
      root.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.03, 6), ironM, -0.5, 1.1, 1.06));
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) root.add(mesh(new THREE.BoxGeometry(0.012, 0.24, 0.012), ironM, -0.5 + ox * 0.05, 1.22, 1.06 + oz * 0.05));
      v.flames.push(lamp);
      break;
    }
    case 'misterioso': {
      // mercante misterioso: figura incappucciata viola, occhi che brillano, tappeto con la merce e
      // tre sfere che gli girano attorno
      v.color = '#c77dff';
      v.mist = '#b98cff';
      root.add(mesh(new THREE.BoxGeometry(1.6, 0.03, 1.0), std('#5a2a6a'), 0, 0.015, 0.5));
      // veste a pieghe che tocca terra, mantello, cappuccio a punta, mani guantate e una gerla in spalla
      root.add(mesh(tornito([[0, 0], [0.46, 0], [0.4, 0.12], [0.3, 0.6], [0.33, 0.95], [0.18, 1.14], [0, 1.16]], 9), std('#4a3060'), 0, 0, -0.1));
      for (let i = 0; i < 6; i++) root.add(mesh(ramo([[Math.cos(i * 0.62 + 0.02) * 0.45, 0.02, -0.1 + Math.sin(i * 0.62) * 0.42], [Math.cos(i * 0.62) * 0.3, 0.6, -0.1 + Math.sin(i * 0.62) * 0.29]], [0.06, 0.03], 4), std(i % 2 ? '#5c3e76' : '#3a2448')));
      root.add(mesh(tornito([[0.5, 0.1], [0.4, 0.8], [0.26, 1.18]], 9, 1, 0.8), std('#2f1d40'), 0, 0, -0.2));
      root.add(mesh(tornito([[0.27, 0], [0.3, 0.1], [0.27, 0.26], [0.14, 0.42], [0.03, 0.58]], 8), std('#3a2450'), 0, 1.14, -0.14));
      root.add(mesh(masso(3, 0.18, 0.19, 0.16, 14), std('#0a0610'), 0, 1.33, -0.03));
      for (const sx of [-1, 1]) {
        root.add(mesh(ramo([[sx * 0.28, 1.02, -0.1], [sx * 0.4, 0.8, 0.08], [sx * 0.22, 0.72, 0.28]], [0.11, 0.1, 0.09], 6), std('#4a3060')));
        root.add(mesh(masso(sx + 5, 0.07, 0.06, 0.07, 10), std('#c8a060'), sx * 0.18, 0.72, 0.33));
      }
      root.add(mesh(tornito([[0, 0], [0.2, 0], [0.27, 0.5], [0.23, 0.5], [0, 0.4]], 8), std('#8a6238'), 0, 0.55, -0.5));
      for (const [x, c] of [[-0.1, '#c8a878'], [0.09, '#8a3a4a']] as const) root.add(mesh(rullo(0.05, 0.05, 0.5, 6), std(c), x, 1.1, -0.5));
      for (const sx of [-0.07, 0.07]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), glowMat('#ffd23f'));
        eye.position.set(sx, 1.36, 0.15);
        root.add(eye);
        v.glow.push(eye);
      }
      for (let i = 0; i < 4; i++) {
        const c = ['#ff5d73', '#7fd6ff', '#7dff9a', '#ffd23f'][i];
        const bot = mesh(tornito([[0, 0], [0.07, 0], [0.095, 0.06], [0.03, 0.15], [0.035, 0.22], [0, 0.22]], 8), std(c, { emissive: c, emissiveIntensity: 0.4 }), -0.55 + i * 0.36, 0.03, 0.65);
        root.add(bot);
      }
      const orbit = new THREE.Group();
      orbit.position.y = 1.1;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat(['#c77dff', '#7fd6ff', '#ffd23f'][i]));
        o.position.set(Math.cos(a) * 0.65, Math.sin(a * 2) * 0.15, Math.sin(a) * 0.65);
        orbit.add(o);
      }
      root.add(orbit);
      v.spin.push(orbit);
      break;
    }
    case 'casa': {
      // davanti alla porta di casa: zerbino, cassetta delle lettere e un cristallo che gira
      v.color = '#9fe7ff';
      v.mist = '#bdf2ff';
      root.add(mesh(new THREE.BoxGeometry(0.8, 0.03, 0.5), std('#6a2c20'), 0, 0.015, 0.2));
      root.add(mesh(new THREE.BoxGeometry(0.64, 0.02, 0.34), std('#a8503a'), 0, 0.035, 0.2));
      root.add(mesh(ramo([[0.55, 0, 0], [0.55, 0.88, 0]], [0.06, 0.045], 6), std('#6a4a30')));
      // cassetta delle lettere a botte, con la fessura e una lettera che spunta
      root.add(mesh(new THREE.BoxGeometry(0.24, 0.14, 0.34), std('#3a5c84'), 0.55, 0.95, 0));
      const cap = mesh(rullo(0.12, 0.12, 0.34, 10), std('#4a70a0'), 0.55, 1.02, 0);
      cap.rotation.x = Math.PI / 2;
      root.add(cap);
      root.add(mesh(new THREE.BoxGeometry(0.14, 0.02, 0.02), std('#1a2030'), 0.55, 1.03, 0.175));
      root.add(mesh(new THREE.BoxGeometry(0.12, 0.09, 0.015), std('#f2ead8'), 0.56, 1.05, 0.19));
      root.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), std('#c1121f'), 0.69, 1.1, 0));
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowMat('#9fe7ff'));
      gem.position.set(0, 1.35, 0);
      root.add(gem);
      v.glow.push(gem);
      v.spin.push(gem);
      break;
    }
    case 'sedia': {
      // panchina del villaggio o dei punti panoramici (le sedie della locanda le disegna la casa)
      if (!p.name?.startsWith('Panchina')) break;
      const pano = p.name !== 'Panchina';
      root.rotation.y = p.face ?? 0;
      const wood = std('#8a5a32');
      const woodD = std('#5a3a20');
      const stone = std(pano ? '#8a8578' : STONE);
      // due fianchi di pietra sagomati, seduta e schienale di assi smussate, un po' reclinato
      for (const x of [-0.44, 0.44]) {
        root.add(mesh(blocco(0.17, 0.12, 0.46, 0.03), stone, x, 0.06, 0));
        root.add(mesh(blocco(0.13, 0.2, 0.34, 0.03), stone, x, 0.2, 0));
        const post = mesh(blocco(0.11, 0.5, 0.09, 0.025), stone, x, 0.52, -0.21);
        post.rotation.x = -0.16;
        root.add(post);
      }
      for (let i = 0; i < 3; i++) root.add(mesh(blocco(1.16, 0.06, 0.125, 0.02), i === 1 ? woodD : wood, 0, 0.33, -0.11 + i * 0.135));
      for (let i = 0; i < 2; i++) {
        const b = mesh(blocco(1.16, 0.13, 0.05, 0.02), i ? wood : std('#7c5030'), 0, 0.5 + i * 0.17, -0.17 - i * 0.028);
        b.rotation.x = -0.16;
        root.add(b);
      }
      for (const x of [-0.44, 0.44]) for (const y of [0.5, 0.67]) root.add(mesh(new THREE.OctahedronGeometry(0.022, 0), std(IRON), x, y, -0.135 - (y - 0.5) * 0.16));
      if (pano) {
        // punto panoramico: un cippo di pietra con un occhio inciso che brilla, e un vaso di fiori
        root.add(mesh(tornito([[0, 0], [0.15, 0], [0.14, 0.07], [0.105, 0.11], [0.09, 0.58], [0.12, 0.62], [0.11, 0.67], [0, 0.78]], 6), stone, 0.76, 0, -0.1));
        const eye = mesh(new THREE.OctahedronGeometry(0.06, 0), glowMat('#ffe7a8'), 0.76, 0.48, 0.0);
        eye.scale.set(1.4, 0.8, 0.4);
        root.add(eye);
        v.glow.push(eye);
        root.add(mesh(tornito([[0, 0], [0.07, 0], [0.11, 0.14], [0.12, 0.17], [0.09, 0.17], [0, 0.13]], 8), std('#9a5a3a'), -0.72, 0, -0.05));
        for (let i = 0; i < 4; i++) root.add(mesh(new THREE.IcosahedronGeometry(0.05, 0), std(['#e05a7a', '#f2d24a', '#b07ae8', '#f2f2f2'][i]), -0.72 + Math.cos(i * 1.6) * 0.05, 0.2 + (i % 2) * 0.03, -0.05 + Math.sin(i * 1.6) * 0.05));
        v.color = '#ffe7a8';
      }
      break;
    }
    case 'scrigno': {
      // baule vero: cassa di assi dritte con angolari e cerchiature di ferro, maniglie ai lati,
      // piedini, serratura sul davanti; coperchio a botte che ruota sul cardine posteriore.
      // Chiuso filtra luce dalla fessura; aperto mostra il fondo che brilla. I ricchi sono viola e argento.
      const rich = !!p.rich;
      const trim = rich ? '#c8b8ff' : GOLD;
      v.color = rich ? '#c77dff' : '#ffd98a';
      v.mist = rich ? '#d8b8ff' : '#ffe7a8';
      const W = 0.8;
      const H = 0.4;
      const D = 0.5;
      const woodC = rich ? '#6e3a62' : '#9a6230';
      const wood = std(woodC);
      const woodD = std(rich ? '#4a2440' : '#6a4020');
      const iron = std('#7c7c8a', { metalness: 0.6, roughness: 0.35 });
      const gold = std(trim, { metalness: 0.85, roughness: 0.25 });
      // piedini
      for (const x of [-1, 1]) for (const z of [-1, 1]) root.add(mesh(new THREE.BoxGeometry(0.09, 0.05, 0.09), iron, x * (W / 2 - 0.05), 0.025, z * (D / 2 - 0.05)));
      // cassa: tre assi orizzontali per lato con le fughe scure
      const y0 = 0.05;
      root.add(mesh(new THREE.BoxGeometry(W - 0.02, H, D - 0.02), woodD, 0, y0 + H / 2, 0));
      for (let i = 0; i < 3; i++) {
        const py = y0 + (i + 0.5) * (H / 3);
        root.add(mesh(new THREE.BoxGeometry(W, H / 3 - 0.018, D), i % 2 ? wood : std(shadeHex(woodC, 1.08)), 0, py, 0));
      }
      // angolari di ferro sui quattro spigoli verticali
      for (const x of [-1, 1]) for (const z of [-1, 1]) root.add(mesh(new THREE.BoxGeometry(0.05, H + 0.01, 0.05), iron, x * (W / 2), y0 + H / 2, z * (D / 2)));
      // cerchiature che girano attorno alla cassa
      for (const x of [-0.24, 0.24]) root.add(mesh(new THREE.BoxGeometry(0.05, H + 0.005, D + 0.012), iron, x, y0 + H / 2, 0));
      // maniglie ad anello sui fianchi
      for (const x of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 10, Math.PI), iron);
        ring.rotation.set(Math.PI, Math.PI / 2, 0);
        ring.position.set(x * (W / 2 + 0.015), y0 + H * 0.62, 0);
        root.add(ring);
      }
      // serratura: scudo sagomato con la cornice, buco della chiave, quattro borchie
      root.add(mesh(blocco(0.19, 0.12, 0.022, 0.006), gold, 0, y0 + H - 0.085, D / 2 + 0.012));
      root.add(mesh(tornito([[0, -0.012], [0.095, -0.012], [0.095, 0.012], [0, 0.012]], 14, 1, 0.72).rotateX(Math.PI / 2), gold, 0, y0 + H - 0.145, D / 2 + 0.012));
      root.add(mesh(blocco(0.12, 0.1, 0.02, 0.006), std(shadeHex(trim, 0.7), { metalness: 0.6 }), 0, y0 + H - 0.1, D / 2 + 0.018));
      root.add(mesh(rullo(0.017, 0.017, 0.012, 8).rotateX(Math.PI / 2), std('#140d06'), 0, y0 + H - 0.088, D / 2 + 0.031));
      root.add(mesh(new THREE.BoxGeometry(0.014, 0.045, 0.012), std('#140d06'), 0, y0 + H - 0.115, D / 2 + 0.031));
      for (const x of [-0.078, 0.078]) root.add(mesh(new THREE.OctahedronGeometry(0.013), iron, x, y0 + H - 0.045, D / 2 + 0.024));
      // staffe a L sugli spigoli del davanti e borchie lungo le cerchiature
      for (const x of [-1, 1]) {
        for (const y of [y0 + 0.035, y0 + H - 0.035]) root.add(mesh(blocco(0.12, 0.05, 0.016, 0.004), iron, x * (W / 2 - 0.045), y, D / 2 + 0.01));
        for (const y of [0.08, 0.2, 0.32]) root.add(mesh(tornito([[0.017, 0], [0.013, 0.01], [0, 0.015]], 7).rotateX(Math.PI / 2), gold, x * 0.24, y0 + y, D / 2 + 0.013));
      }
      // fondo dorato che si vede da aperto (dentro la cassa, sotto il bordo)
      root.add(mesh(new THREE.BoxGeometry(W - 0.1, 0.02, D - 0.1), glowMat(rich ? '#9a6aff' : '#ffcf6a', 0.9), 0, y0 + H - 0.04, 0));
      // un mucchio d'oro con le gemme: si vede quando il coperchio si alza
      root.add(mesh(tornito([[0.34, 0], [0.27, 0.055], [0.12, 0.1], [0, 0.11]], 9, 1, 0.58), std(rich ? '#d8c4ff' : '#e8b83c', { metalness: 0.7, roughness: 0.35 }), 0.02, y0 + H - 0.005, 0));
      for (const [x, z, c] of [[-0.17, 0.05, '#e0405a'], [0.15, -0.06, '#4ac0e8'], [0.02, 0.09, '#5ad08a']] as const) root.add(mesh(new THREE.OctahedronGeometry(0.04, 0), std(c), x, y0 + H + 0.07, z));
      // monete ammucchiate dentro
      for (let i = 0; i < 7; i++) root.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 8), gold, -0.22 + (i % 4) * 0.14, y0 + H - 0.025 + Math.floor(i / 4) * 0.012, -0.08 + Math.floor(i / 4) * 0.12));
      // coperchio: mezzo cilindro con l'asse lungo la larghezza, perno sul bordo posteriore alto
      const hinge = new THREE.Group();
      hinge.position.set(0, y0 + H, -D / 2);
      const lid = new THREE.Group();
      lid.position.set(0, 0, D / 2);
      const R = D / 2;
      // doghe bombate, ognuna del suo tono, e due testate piene con la cornice di ferro
      const arco = (a: number, r: number): [number, number] => [Math.sin(a) * r * 0.63, Math.cos(a) * r];
      const DG = 9;
      for (let i = 0; i < DG; i++) {
        const a = ((i + 0.5) / DG) * Math.PI, [y, z] = arco(a, R - 0.012);
        const dg = mesh(blocco(W - 0.03, 0.03, (Math.PI * R * 0.84) / DG, 0.008), std(shadeHex(woodC, i % 2 ? 0.94 : 1.1)), 0, y, z);
        dg.rotation.x = Math.atan2(Math.cos(a) * 0.63 * -1, Math.sin(a)) * -1;
        lid.add(dg);
      }
      for (const x of [-1, 1]) {
        lid.add(mesh(tornito([[0, -0.012], [R - 0.012, -0.012], [R - 0.012, 0.012], [0, 0.012]], 22, 0.6, 1).rotateZ(Math.PI / 2).translate(x * (W / 2 - 0.035), 0, 0), woodD));
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.5) / 9) * Math.PI, [y, z] = arco(a, R + 0.004);
          const o = mesh(blocco(0.045, 0.03, (Math.PI * R * 0.86) / 9, 0.006), iron, x * (W / 2 - 0.02), y, z);
          o.rotation.x = Math.atan2(Math.cos(a) * 0.63 * -1, Math.sin(a)) * -1;
          lid.add(o);
        }
      }
      lid.add(mesh(new THREE.BoxGeometry(W + 0.01, 0.03, D + 0.01), woodD, 0, 0.015, 0));
      // fasce di ferro sul coperchio, allineate alle cerchiature della cassa
      for (const x of [-0.24, 0.24])
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.5) / 9) * Math.PI, [y, z] = arco(a, R + 0.008);
          const o = mesh(blocco(0.075, 0.022, (Math.PI * R * 0.87) / 9, 0.005), iron, x, y, z);
          o.rotation.x = Math.atan2(Math.cos(a) * 0.63 * -1, Math.sin(a)) * -1;
          lid.add(o);
          // una borchia ogni due tratti
          if (i % 2 === 0) lid.add(mesh(tornito([[0.017, 0], [0.013, 0.01], [0, 0.015]], 7).rotateX(o.rotation.x), gold, x, y + Math.sin(a) * 0.011, z + Math.cos(a) * 0.011));
        }
      // linguetta della serratura che scende sul davanti
      lid.add(mesh(blocco(0.1, 0.07, 0.022, 0.006), gold, 0, 0.02, R + 0.016), mesh(blocco(0.06, 0.09, 0.02, 0.008), gold, 0, -0.03, R + 0.02));
      // gemma incastonata sul colmo della linguetta
      lid.add(mesh(new THREE.OctahedronGeometry(0.024).scale(1, 1, 0.6), std(rich ? '#7ae7ff' : '#d8344a', { roughness: 0.25 }), 0, 0.022, R + 0.03));
      // borchie lungo il bordo
      for (const x of [-0.34, -0.12, 0.12, 0.34]) lid.add(mesh(new THREE.OctahedronGeometry(0.022), gold, x, 0.03, R + 0.008));
      hinge.add(lid);
      root.add(hinge);
      // bagliore che filtra dalla fessura del coperchio
      const crack = new THREE.Mesh(new THREE.BoxGeometry(W - 0.06, 0.012, 0.012), glowMat(v.color));
      crack.position.set(0, y0 + H + 0.004, D / 2 + 0.004);
      root.add(crack);
      v.glow.push(crack);
      root.userData.hinge = hinge;
      // dritto, rivolto verso la camera
      root.rotation.y = 0;
      break;
    }
  }
  // smussi, luci e ombre dipinte, e le parti ferme fuse in una o due mesh (meno disegni di prima)
  const D = root.userData as Record<string, THREE.Object3D | undefined>;
  const vivi = new Set<THREE.Object3D>([...v.glow, ...v.flames, ...v.spin, ...v.liquid, ...(v.shards ?? [])]);
  for (const k of ['hinge', 'lid', 'eye', 'swirl']) if (D[k]) vivi.add(D[k]);
  for (const s of v.shards ?? []) rifinisciPezzo(s);
  rifinisci(root, vivi);
  // un po' più grandi degli eroi, così si notano dall'alto
  if (p.kind !== 'vaso' && p.kind !== 'barile' && p.kind !== 'fondatori' && p.kind !== 'discesa' && p.kind !== 'fonte') root.scale.setScalar(p.kind === 'scrigno' ? 1.5 : 1.25);
  // le superfici dei liquidi vincono sempre sul bordo che toccano: niente tremolio dove si incontrano
  for (const l of v.liquid) {
    const m = l.material as THREE.Material;
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -2;
  }
  return v;
}

/** Fa vivere l'oggetto: fiamme, acqua, rune; spento dopo l'uso. */
export function animateProp(v: PropView, t: number, dt: number) {
  const ph = v.root.position.x * 1.7 + v.root.position.z;
  const dim = v.used ? 0.25 : 1;
  for (const f of v.flames) {
    f.visible = !v.used || v.mist === '#ff9a3a';
    const s = 1 + Math.sin(t * 13 + ph) * 0.14 + Math.sin(t * 7.3 + ph * 2) * 0.1;
    f.scale.set(s, s * 1.15, s);
  }
  for (const g of v.glow) {
    const m = g.material as THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
    const pulse = 0.75 + Math.sin(t * 3 + ph) * 0.25;
    if ('emissiveIntensity' in m && (m as THREE.MeshStandardMaterial).emissive) (m as THREE.MeshStandardMaterial).emissiveIntensity = 0.9 * pulse * dim;
    else {
      m.transparent = true;
      m.opacity = (v.used ? 0.2 : 0.65 + pulse * 0.35) * (g.userData.baseOpacity ?? 1);
    }
  }
  for (const s of v.spin) {
    s.rotation.y += dt * (v.used ? 0.2 : 1.2);
    if (s.userData.bob === undefined) s.userData.bob = s.position.y;
    if (s instanceof THREE.Mesh && s.geometry.type === 'OctahedronGeometry') s.position.y = (s.userData.bob as number) + (v.used ? -0.25 : Math.sin(t * 2 + ph) * 0.08);
  }
  const swirl = v.root.userData.swirl as THREE.Mesh | undefined;
  if (swirl) swirl.rotation.z -= dt * (v.used ? 0.5 : 3);
  for (const l of v.liquid) {
    const vita = (l.material as THREE.Material).userData.vita as { value: number } | undefined;
    if (vita) vita.value += (dim - vita.value) * Math.min(1, dt * 3);
  }
  // i liquidi restano fermi nel loro contenitore (prima salivano e scendevano a scatti e bucavano il bordo): brillano soltanto
  const eye = v.root.userData.eye as THREE.Mesh | undefined;
  if (eye) {
    eye.position.y = 1.35 + Math.sin(t * 1.7 + ph) * 0.06;
    eye.rotation.y = Math.sin(t * 0.8) * 0.9;
  }
  // baule: il coperchio si spalanca con un rimbalzo; quando il baule si riempie di nuovo si richiude
  const hinge = v.root.userData.hinge as THREE.Object3D | undefined;
  if (hinge) {
    // anticipazione: appena aperto il coperchio trema e si solleva appena, poi si spalanca
    if (hinge.userData.wasUsed === undefined) hinge.userData.wasUsed = v.used;
    if (v.used && !hinge.userData.wasUsed) hinge.userData.rattle = 0.22;
    hinge.userData.wasUsed = v.used;
    const rattle = (hinge.userData.rattle as number | undefined) ?? 0;
    if (rattle > 0) {
      hinge.userData.rattle = rattle - dt;
      hinge.rotation.x = -0.06 - Math.abs(Math.sin(rattle * 70)) * 0.08;
      hinge.position.x = Math.sin(rattle * 90) * 0.012;
      return;
    }
    hinge.position.x = 0;
    const want = v.used ? -1.85 : 0;
    const vel = (hinge.userData.vel as number | undefined) ?? 0;
    // molla smorzata: va un po' oltre e torna (natural-motion: follow-through)
    const nv = (vel + (want - hinge.rotation.x) * 90 * dt) * Math.max(0, 1 - 9 * dt);
    hinge.userData.vel = nv;
    hinge.rotation.x += nv * dt;
  }
  const lid = v.root.userData.lid as THREE.Object3D | undefined;
  if (lid && v.used) {
    lid.position.x += (0.55 - lid.position.x) * Math.min(1, dt * 5);
    lid.rotation.z += (-0.5 - lid.rotation.z) * Math.min(1, dt * 5);
  }
  // vaso rotto: i cocci volano e spariscono
  if (v.shards && v.broken !== undefined) {
    v.broken += dt;
    v.shards.forEach((s, i) => {
      const a = i * 1.9 + ph;
      s.position.x += Math.cos(a) * dt * 1.6;
      s.position.z += Math.sin(a) * dt * 1.6;
      s.position.y = Math.max(0.03, s.position.y + (1.6 - v.broken! * 7) * dt);
      s.rotation.x += dt * 9;
      s.scale.setScalar(Math.max(0.3, 1 - v.broken! * 0.6));
    });
  }
}
