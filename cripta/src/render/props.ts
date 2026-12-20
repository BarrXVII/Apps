import * as THREE from 'three';
import { ALTAR_INFO, type Prop } from '../game/combat';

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

function flame(color: string, s = 1): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.1 * s, 0.32 * s, 6), glowMat(color));
  const core = new THREE.Mesh(new THREE.ConeGeometry(0.055 * s, 0.18 * s, 6), glowMat('#fff3c4'));
  core.position.y = -0.04 * s;
  m.add(core);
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
      root.add(mesh(new THREE.BoxGeometry(1.3, 0.14, 1.0), std(STONE_D), 0, 0.07, 0));
      root.add(mesh(new THREE.BoxGeometry(1.1, 0.14, 0.82), std(STONE), 0, 0.21, 0));
      const block = mesh(new THREE.BoxGeometry(0.86, 0.6, 0.6), std(STONE), 0, 0.58, 0);
      root.add(block);
      root.add(mesh(new THREE.BoxGeometry(1.0, 0.1, 0.72), std(STONE_D), 0, 0.93, 0));
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), glowMat(a.color));
      rune.position.set(0, 0.6, 0.305);
      root.add(rune);
      v.glow.push(rune);
      // gemma che fluttua sopra l'altare
      const gem = mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: a.color, emissive: a.color, emissiveIntensity: 0.9, flatShading: true }), 0, 1.35, 0);
      root.add(gem);
      v.spin.push(gem);
      v.glow.push(gem);
      for (const sx of [-0.4, 0.4]) {
        root.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 6), std(BONE), sx, 1.1, 0.15));
        const f = flame('#ffb04a', 0.6);
        f.position.set(sx, 1.29, 0.15);
        root.add(f);
        v.flames.push(f);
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
        const rock = mesh(new THREE.DodecahedronGeometry(0.22 + (i % 2) * 0.07, 0), std(i % 2 ? STONE : '#5b5f66'), Math.cos(ang) * r, 0.14, Math.sin(ang) * r);
        rock.rotation.set(i, i * 2, 0);
        root.add(rock);
      }
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), new THREE.MeshStandardMaterial({ color: '#2fb5b0', emissive: '#1a8f8a', emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.1, flatShading: true }));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.12;
      root.add(water);
      v.liquid.push(water);
      // riflessi di luce sull'acqua: piccole schegge che brillano, non un anello piatto
      for (let i = 0; i < 6; i++) {
        const a = i * 1.9 + 0.3, r = 0.2 + (i % 3) * 0.22;
        const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), glowMat('#c8fff7', 0.85));
        sp.position.set(Math.cos(a) * r, 0.16, Math.sin(a) * r);
        sp.scale.y = 0.4;
        root.add(sp);
        v.glow.push(sp);
      }
      // muschio e un piccolo teschio sul bordo
      root.add(mesh(new THREE.SphereGeometry(0.12, 6, 5), std(BONE), 0.9, 0.3, 0.55));
      break;
    }
    case 'barile': {
      // barile di polvere nera: doghe scure, cerchi di ferro, miccia e un teschio dipinto
      v.color = '#ff8c2a';
      const wood = std('#5a3a1e');
      const iron = std('#3a3a40');
      const body = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.6, 10), wood, 0, 0.3, 0);
      const belly = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.3, 10), wood, 0, 0.3, 0);
      root.add(body, belly);
      for (const y of [0.08, 0.3, 0.52]) {
        const ring = mesh(new THREE.TorusGeometry(y === 0.3 ? 0.295 : 0.265, 0.02, 4, 12), iron, 0, y, 0);
        ring.rotation.x = Math.PI / 2;
        root.add(ring);
      }
      const skull = mesh(new THREE.CircleGeometry(0.09, 8), std('#e8dcc0'), 0, 0.32, 0.292);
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
      const body = mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.34, 8), clay, 0, 0.17, 0);
      const belly = mesh(new THREE.SphereGeometry(0.21, 8, 6), clay, 0, 0.3, 0);
      belly.scale.y = 0.8;
      const neck = mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.14, 8), std('#7d4c2a'), 0, 0.48, 0);
      const band = mesh(new THREE.TorusGeometry(0.2, 0.025, 4, 10), std('#5a3218'), 0, 0.3, 0);
      band.rotation.x = Math.PI / 2;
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
        const m = new THREE.Mesh(
          new THREE.CircleGeometry(r, seg),
          new THREE.MeshStandardMaterial({ color: '#5a34c0', emissive: '#7a4dff', emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.92 }),
        );
        m.rotation.x = -Math.PI / 2;
        m.position.y = y;
        m.renderOrder = 1;
        return m;
      };
      const pool = water(0.71, 0.38, 20);
      root.add(pool);
      v.glow.push(pool);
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
      v.glow.push(top);
      // quattro getti che traboccano dal bordo della coppa e cadono in vasca
      const streamMat = glowMat('#c9a8ff', 0.8);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const c = Math.cos(a), sn = Math.sin(a);
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(c * 0.38, 1.14, sn * 0.38), new THREE.Vector3(c * 0.62, 1.12, sn * 0.62), new THREE.Vector3(c * 0.6, 0.39, sn * 0.6));
        const jet = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.036, 5, false), streamMat);
        root.add(jet);
        v.glow.push(jet);
        // schiuma dove il getto tocca l'acqua: piccole gocce, non un disco
        for (let k = 0; k < 3; k++) {
          const dr = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035 - k * 0.006, 0), glowMat('#e2d0ff', 0.8));
          dr.position.set(c * 0.6 + (k - 1) * 0.05 * -sn, 0.41 + k * 0.012, sn * 0.6 + (k - 1) * 0.05 * c);
          root.add(dr);
        }
      }
      // teschio da cui sgorga l'acqua dell'anima, con le orbite accese
      const skull = new THREE.Group();
      skull.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), std(BONE), 0, 0, 0));
      skull.add(mesh(new THREE.BoxGeometry(0.15, 0.07, 0.1), std(BONE), 0, -0.1, 0.03));
      for (const ex of [-0.045, 0.045]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 5, 4), glowMat('#d9b8ff'));
        eye.position.set(ex, 0.01, 0.115);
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
      root.add(mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.22, 7), std('#3a2328'), 0, 0.11, 0));
      root.add(mesh(new THREE.BoxGeometry(0.8, 0.55, 0.55), std('#4b2a30'), 0, 0.5, 0));
      const bowl = mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.16, 10), std(IRON, { metalness: 0.5 }), 0, 0.86, 0);
      root.add(bowl);
      const blood = new THREE.Mesh(new THREE.CircleGeometry(0.3, 12), glowMat('#b0101c'));
      blood.rotation.x = -Math.PI / 2;
      blood.position.y = 0.945;
      root.add(blood);
      v.glow.push(blood);
      v.liquid.push(blood);
      // spuntoni e catene
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const spike = mesh(new THREE.ConeGeometry(0.07, 0.6, 5), std(BONE), Math.cos(a) * 0.55, 0.5, Math.sin(a) * 0.55);
        spike.rotation.z = -Math.cos(a) * 0.3;
        spike.rotation.x = Math.sin(a) * 0.3;
        root.add(spike);
      }
      const drip = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.4), glowMat('#8a0a14'));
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
      const lid = new THREE.Group();
      const lidMesh = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), std('#4d352b'));
      lidMesh.rotation.x = -Math.PI / 2;
      lid.add(lidMesh);
      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.7), glowMat('#9b5cff'));
      cross1.position.set(0, 0.08, 0);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.07), glowMat('#9b5cff'));
      cross2.position.set(0, 0.08, 0.18);
      lid.add(cross1, cross2);
      lid.position.y = 0.36;
      root.add(lid);
      v.glow.push(cross1, cross2);
      for (const cz of [-0.35, 0.3]) {
        const chain = mesh(new THREE.TorusGeometry(0.36, 0.025, 4, 12), std(IRON, { metalness: 0.6 }), 0, 0.22, cz);
        chain.rotation.y = Math.PI / 2;
        chain.scale.set(1, 0.7, 1);
        root.add(chain);
      }
      root.rotation.y = (p.id % 4) * (Math.PI / 2);
      root.userData.lid = lid;
      break;
    }
    case 'pozzo': {
      v.color = GOLD;
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const b = mesh(new THREE.BoxGeometry(0.3, 0.42, 0.18), std(i % 2 ? STONE : '#7b7680'), Math.cos(a) * 0.55, 0.21, Math.sin(a) * 0.55);
        b.rotation.y = -a;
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
      for (const sx of [-0.55, 0.55]) root.add(mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), std('#4a3426'), sx, 0.75, 0));
      root.add(mesh(new THREE.BoxGeometry(1.25, 0.09, 0.12), std('#4a3426'), 0, 1.3, 0));
      root.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 6), std('#5a4030'), 0, 1.15, 0));
      const bucket = mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 7), std('#5a3a24'), 0, 0.85, 0);
      root.add(bucket);
      break;
    }
    case 'incudine': {
      v.color = '#7cf0ff';
      v.mist = '#ffb347';
      root.add(mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.5, 8), std('#4a3426'), 0, 0.25, 0));
      const iron = std('#4b4d55', { metalness: 0.7, roughness: 0.4 });
      root.add(mesh(new THREE.BoxGeometry(0.34, 0.2, 0.26), iron, 0, 0.6, 0));
      root.add(mesh(new THREE.BoxGeometry(0.7, 0.14, 0.32), iron, 0.06, 0.77, 0));
      const horn = mesh(new THREE.ConeGeometry(0.12, 0.38, 6), iron, -0.45, 0.77, 0);
      horn.rotation.z = Math.PI / 2;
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
      root.add(mesh(new THREE.BoxGeometry(0.4, 0.5, 0.26), s, 0, 0.85, 0));
      root.add(mesh(new THREE.BoxGeometry(0.16, 0.22, 0.4), s, -0.1, 0.6, 0.12));
      root.add(mesh(new THREE.BoxGeometry(0.15, 0.35, 0.16), s, 0.1, 0.65, -0.08));
      root.add(mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), s, 0, 1.24, 0.02));
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.02), glowMat('#ffe08a'));
      visor.position.set(0, 1.25, 0.145);
      root.add(visor);
      v.glow.push(visor);
      root.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), s, 0, 1.08, 0));
      root.add(mesh(new THREE.BoxGeometry(0.05, 0.95, 0.03), std('#b9b6c0', { metalness: 0.5 }), 0, 0.88, 0.3));
      root.add(mesh(new THREE.BoxGeometry(0.26, 0.04, 0.05), s, 0, 1.15, 0.3));
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 4, 16), glowMat('#ffe08a', 0.8));
      halo.position.set(0, 1.5, 0);
      halo.rotation.x = Math.PI / 2;
      root.add(halo);
      v.glow.push(halo);
      v.spin.push(halo);
      root.rotation.y = Math.PI;
      break;
    }
    case 'tomo': {
      v.color = '#4dff9a';
      v.mist = '#4dff9a';
      const wood = std('#3b2a20');
      root.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.9, 6), wood, 0, 0.45, 0));
      root.add(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.4), wood, 0, 0.92, 0));
      const book = new THREE.Group();
      book.add(mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34), std('#2a1a2e'), 0, 0, 0));
      const pageL = mesh(new THREE.BoxGeometry(0.2, 0.03, 0.3), std('#d9cfae'), -0.11, 0.04, 0);
      const pageR = mesh(new THREE.BoxGeometry(0.2, 0.03, 0.3), std('#d9cfae'), 0.11, 0.04, 0);
      pageL.rotation.z = 0.12;
      pageR.rotation.z = -0.12;
      book.add(pageL, pageR);
      const sig = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), glowMat('#4dff9a', 0.85));
      sig.rotation.x = -Math.PI / 2;
      sig.position.y = 0.07;
      book.add(sig);
      book.position.y = 1.0;
      book.rotation.x = -0.35;
      root.add(book);
      v.glow.push(sig);
      // occhio che fluttua sopra il libro
      const eye = mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: '#e8ffe8', emissive: '#4dff9a', emissiveIntensity: 0.5 }), 0, 1.35, 0);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.02), new THREE.MeshBasicMaterial({ color: '#08110a' }));
      pupil.position.z = 0.075;
      eye.add(pupil);
      root.add(eye);
      v.glow.push(eye);
      root.userData.eye = eye;
      for (const sx of [-0.3, 0.3]) {
        root.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 6), std(BONE), sx, 1.04, 0.15));
        const f = flame('#4dff9a', 0.5);
        f.position.set(sx, 1.18, 0.15);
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
        const st = mesh(new THREE.BoxGeometry(0.26, 0.3, 0.3), std(i % 2 ? STONE : '#57535c'), Math.cos(a) * 0.85, 0.15 + Math.sin(a) * 1.5, 0);
        st.rotation.z = a - Math.PI / 2;
        root.add(st);
        if (i % 2 === 0) {
          const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), glowMat('#7cf7ff'));
          r.position.set(Math.cos(a) * 0.85, 0.15 + Math.sin(a) * 1.5, 0.16);
          r.rotation.z = a;
          root.add(r);
          v.glow.push(r);
        }
      }
      const veil = new THREE.Mesh(new THREE.CircleGeometry(0.72, 20), new THREE.MeshBasicMaterial({ color: '#3fb8ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      veil.scale.y = 1.85;
      veil.position.y = 0.9;
      root.add(veil);
      const swirl = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.62, 18, 1, 0, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: '#c8faff', transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
      swirl.position.set(0, 0.9, 0.01);
      swirl.scale.y = 1.7;
      root.add(swirl);
      v.glow.push(veil, swirl);
      v.spin.push(swirl);
      root.userData.swirl = swirl;
      root.add(mesh(new THREE.BoxGeometry(2.0, 0.1, 0.6), std(STONE_D), 0, 0.05, 0));
      // sempre rivolto verso la telecamera, così l'arco si vede intero
      break;
    }
    case 'calderone': {
      v.color = '#ff4f7a';
      v.mist = '#ff8fb0';
      const iron = std('#2d2c33', { metalness: 0.5, roughness: 0.5 });
      const pot = mesh(new THREE.SphereGeometry(0.5, 10, 8, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.75), iron, 0, 0.55, 0);
      root.add(pot);
      const rim = mesh(new THREE.TorusGeometry(0.36, 0.05, 5, 14), iron, 0, 0.92, 0);
      rim.rotation.x = Math.PI / 2;
      root.add(rim);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        root.add(mesh(new THREE.BoxGeometry(0.07, 0.3, 0.07), iron, Math.cos(a) * 0.36, 0.12, Math.sin(a) * 0.36));
      }
      const brew = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), glowMat('#ff3d6e'));
      brew.rotation.x = -Math.PI / 2;
      brew.position.y = 0.88;
      root.add(brew);
      v.glow.push(brew);
      v.liquid.push(brew);
      // brace sotto il calderone
      const coal = new THREE.Mesh(new THREE.CircleGeometry(0.3, 8), glowMat('#ff7a1a', 0.8));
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
      root.add(mesh(new THREE.CylinderGeometry(0.42, 0.24, 0.24, 8), iron, 0, 0.92, 0));
      const coals = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8), glowMat('#ff5a1a'));
      coals.rotation.x = -Math.PI / 2;
      coals.position.y = 1.05;
      root.add(coals);
      v.glow.push(coals);
      for (let i = 0; i < 3; i++) {
        const f = flame(i === 1 ? '#ffb347' : '#ff6a1a', 1.5 - (i % 2) * 0.4);
        f.position.set((i - 1) * 0.16, 1.25, (i % 2) * 0.1);
        root.add(f);
        v.flames.push(f);
      }
      // teschi decorativi intorno
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        root.add(mesh(new THREE.SphereGeometry(0.06, 5, 4), std(BONE), Math.cos(a) * 0.42, 0.92, Math.sin(a) * 0.42));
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
      root.add(mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.14, 8), rockD, 0, 0.07, 0));
      const men = mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.7, 6), rock, 0, 0.95, 0);
      men.rotation.y = 0.3;
      root.add(men);
      root.add(mesh(new THREE.ConeGeometry(0.24, 0.35, 6), rock, 0, 1.97, 0));
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.16), glowMat('#8fd8ff'));
        r.position.set(0, 0.5 + i * 0.32, 0.31 - i * 0.03);
        root.add(r);
        v.glow.push(r);
      }
      // cerchio di otto pietre runiche piantate nel terreno, con la runa accesa sul lato rivolto al menhir
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const st = new THREE.Group();
        st.add(mesh(new THREE.DodecahedronGeometry(0.13, 0), rockD, 0, 0.06, 0));
        const up = mesh(new THREE.BoxGeometry(0.16, 0.26 + (i % 3) * 0.05, 0.11), rock, 0, 0.17, 0);
        up.rotation.z = ((i % 3) - 1) * 0.08;
        st.add(up);
        const rr = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.012), glowMat('#dff4ff'));
        rr.position.set(0, 0.2, -0.062);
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
      for (const x of [-0.7, 0.7]) root.add(mesh(new THREE.BoxGeometry(0.12, 1.9, 0.12), woodD, x, 0.95, 0));
      root.add(mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), wood, 0, 1.25, 0));
      const roof = mesh(new THREE.BoxGeometry(1.7, 0.08, 0.6), std('#8a3a2a'), 0, 1.98, 0.05);
      roof.rotation.x = 0.35;
      root.add(roof);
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
      seal.position.set(0, 2.35, 0);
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
      const fl = flame('#ffb04a', 0.6);
      fl.position.set(-0.6, 1.1, 0.35);
      root.add(fl);
      v.flames.push(fl);
      break;
    }
    case 'albo': {
      // albo degli eroi: leggio intagliato con un grosso libro aperto e i nomi che brillano
      v.color = '#ffd166';
      const woodD = std('#3e2616');
      root.add(mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.12, 8), std(STONE), 0, 0.06, 0));
      root.add(mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.95, 8), woodD, 0, 0.6, 0));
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
      root.add(mesh(new THREE.BoxGeometry(1.0, 0.4, 1.9), wood, 0, 0.6, 0));
      for (const sx of [-0.55, 0.55])
        for (const sz of [-0.62, 0.62]) {
          const wh = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10), woodD, sx, 0.36, sz);
          wh.rotation.z = Math.PI / 2;
          root.add(wh);
          for (let k = 0; k < 4; k++) {
            const sp = mesh(new THREE.BoxGeometry(0.02, 0.66, 0.04), std('#c8a070'), sx * 1.04, 0.36, sz);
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
      const robe = mesh(new THREE.ConeGeometry(0.42, 1.3, 8), std('#3a2448'), 0, 0.65, -0.1);
      root.add(robe);
      const hood = mesh(new THREE.SphereGeometry(0.26, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.7), std('#2a1838'), 0, 1.38, -0.1);
      root.add(hood);
      root.add(mesh(new THREE.SphereGeometry(0.19, 8, 6), std('#0a0610'), 0, 1.33, -0.02));
      for (const sx of [-0.07, 0.07]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), glowMat('#ffd23f'));
        eye.position.set(sx, 1.36, 0.15);
        root.add(eye);
        v.glow.push(eye);
      }
      for (let i = 0; i < 4; i++) {
        const c = ['#ff5d73', '#7fd6ff', '#7dff9a', '#ffd23f'][i];
        const bot = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.2, 6), std(c, { emissive: c, emissiveIntensity: 0.4 }), -0.55 + i * 0.36, 0.13, 0.65);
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
      root.add(mesh(new THREE.BoxGeometry(0.8, 0.04, 0.5), std('#8a3a2a'), 0, 0.02, 0.2));
      root.add(mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), std('#4a3020'), 0.55, 0.45, 0));
      const box = mesh(new THREE.BoxGeometry(0.3, 0.22, 0.2), std('#2f4a6b'), 0.55, 0.98, 0);
      root.add(box);
      root.add(mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), std('#c1121f'), 0.72, 1.06, 0));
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
      // due piedi di pietra squadrata
      for (const x of [-0.42, 0.42]) {
        root.add(mesh(new THREE.BoxGeometry(0.16, 0.3, 0.36), stone, x, 0.15, 0));
        root.add(mesh(new THREE.BoxGeometry(0.2, 0.05, 0.4), stone, x, 0.29, 0));
      }
      // assi della seduta con le fughe
      for (let i = 0; i < 3; i++) root.add(mesh(new THREE.BoxGeometry(1.12, 0.05, 0.11), i === 1 ? woodD : wood, 0, 0.335, -0.12 + i * 0.12));
      // schienale: due assi su montanti
      for (const x of [-0.42, 0.42]) root.add(mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), woodD, x, 0.52, -0.2));
      for (let i = 0; i < 2; i++) {
        const b = mesh(new THREE.BoxGeometry(1.1, 0.09, 0.04), wood, 0, 0.5 + i * 0.16, -0.21);
        b.rotation.x = -0.12;
        root.add(b);
      }
      if (pano) {
        // punto panoramico: un cippo di pietra con un occhio inciso che brilla, e un vaso di fiori
        root.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.62, 6), stone, 0.72, 0.31, -0.1));
        root.add(mesh(new THREE.ConeGeometry(0.11, 0.12, 6), stone, 0.72, 0.68, -0.1));
        const eye = mesh(new THREE.OctahedronGeometry(0.06, 0), glowMat('#ffe7a8'), 0.72, 0.5, -0.01);
        eye.scale.set(1.4, 0.8, 0.4);
        root.add(eye);
        v.glow.push(eye);
        root.add(mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.16, 6), std('#9a5a3a'), -0.72, 0.08, -0.05));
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
      // piastra della serratura sulla cassa, col buco della chiave
      root.add(mesh(new THREE.BoxGeometry(0.15, 0.13, 0.025), gold, 0, y0 + H - 0.08, D / 2 + 0.012));
      root.add(mesh(new THREE.BoxGeometry(0.03, 0.05, 0.01), std('#1a1208'), 0, y0 + H - 0.085, D / 2 + 0.026));
      // fondo dorato che si vede da aperto (dentro la cassa, sotto il bordo)
      root.add(mesh(new THREE.BoxGeometry(W - 0.1, 0.02, D - 0.1), glowMat(rich ? '#9a6aff' : '#ffcf6a', 0.9), 0, y0 + H - 0.04, 0));
      // monete ammucchiate dentro
      for (let i = 0; i < 7; i++) root.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 8), gold, -0.22 + (i % 4) * 0.14, y0 + H - 0.025 + Math.floor(i / 4) * 0.012, -0.08 + Math.floor(i / 4) * 0.12));
      // coperchio: mezzo cilindro con l'asse lungo la larghezza, perno sul bordo posteriore alto
      const hinge = new THREE.Group();
      hinge.position.set(0, y0 + H, -D / 2);
      const lid = new THREE.Group();
      lid.position.set(0, 0, D / 2);
      const R = D / 2;
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(R, R, W, 12, 1, false, 0, Math.PI), wood);
      dome.rotation.z = Math.PI / 2;
      dome.scale.set(0.62, 1, 1);
      dome.castShadow = true;
      lid.add(dome);
      // i due fianchi del coperchio (mezzi dischi) e il bordo
      for (const x of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.005, R + 0.005, 0.03, 12, 1, false, 0, Math.PI), woodD);
        cap.rotation.z = Math.PI / 2;
        cap.scale.set(0.64, 1, 1);
        cap.position.x = x * (W / 2 - 0.015);
        lid.add(cap);
      }
      lid.add(mesh(new THREE.BoxGeometry(W + 0.01, 0.03, D + 0.01), woodD, 0, 0.015, 0));
      // fasce di ferro sul coperchio, allineate alle cerchiature della cassa
      for (const x of [-0.24, 0.24]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012, R + 0.012, 0.05, 12, 1, false, 0, Math.PI), iron);
        band.rotation.z = Math.PI / 2;
        band.scale.set(0.64, 1, 1);
        band.position.x = x;
        lid.add(band);
      }
      // linguetta della serratura che scende sul davanti
      lid.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), gold, 0, -0.02, R + 0.014));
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
  // un po' più grandi degli eroi, così si notano dall'alto
  if (p.kind !== 'vaso' && p.kind !== 'barile') root.scale.setScalar(p.kind === 'scrigno' ? 1.5 : 1.25);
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
