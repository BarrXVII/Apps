// Il mondo nuovo da vedere: la Torre dell'Infinito, le bancarelle del mercato, l'arena, i
// monumenti dei luoghi nuovi (menhir, relitto, gigante di ghiaccio, statue dei re, mulino) e i
// luoghi segreti (cascata, botola, lucciole, santuario, capanna, cerchio lunare, palme).
// Tutto fermo è fuso in poche mesh a colori per vertice (una manciata di disegni in tutto);
// le parti vive (acqua che scende, rune, lucciole, pale) si aggiornano solo quando sono vicine.
import * as THREE from 'three';
import { O, type OverworldData } from '../game/overworld';
import type { OverworldScene } from './overworld';
import { blocco, caso, cristallo, fasciaDi, fattoMat, Forme, luceMat, masso, metalloMat, placca, ramo, rullo, tornito, type Fascia, type Pittura } from './forme';
import { finestra, Lato, porta } from './edifici';
import { materialeLiquido } from './acqua';
import { glowMat as luceFx, puffTex, runeTex } from './fxtex';

/**
 * Raccoglie primitive colorate e le fonde in un'unica geometria. Le scatole e i cilindri diventano
 * blocchi e rulli con gli spigoli smussati alla misura vera, dipinti con luce e ombra (forme.ts).
 */
export class Merge {
  readonly f: Forme;
  constructor(luce = false) {
    this.f = new Forme(luce);
  }
  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, opt: { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; k?: number; p?: Pittura } = {}) {
    const sx = opt.sx ?? 1, sy = opt.sy ?? 1, sz = opt.sz ?? 1;
    const o = { rx: opt.rx, ry: opt.ry, rz: opt.rz, k: opt.k, p: opt.p, f: fasciaDi(color) };
    let g: THREE.BufferGeometry;
    if (geo === BOX) g = blocco(sx, sy, sz);
    else if (geo === CYL8) g = rullo(sx, sz, sy, 8).rotateY(-Math.PI / 8);
    else if (geo === CYL6) g = rullo(sx, sz, sy, 6);
    else g = geo.clone().scale(sx, sy, sz);
    this.f.pezzo(g, x, y, z, color, o);
    return this;
  }
  get empty() {
    return this.f.empty;
  }
  build(mat: THREE.Material): THREE.Mesh | null {
    return this.f.mesh(mat);
  }
}

export const solidMat = () => fattoMat();
export const metalMat = metalloMat;
export const glowMat = luceMat;

// geometrie base riusate
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
export const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
export const CONE8 = new THREE.ConeGeometry(1, 1, 8);
export const CONE4 = new THREE.ConeGeometry(1, 1, 4);
export const ICO = new THREE.IcosahedronGeometry(1, 0);
export const OCTA = new THREE.OctahedronGeometry(1, 0);
export const DODE = new THREE.DodecahedronGeometry(1, 0);

/** il cerchio lunare si accende di notte o con la pioggia (lo decide il gioco) */
let moonTarget = 0;
export function setMoonGlow(on: boolean) {
  moonTarget = on ? 1 : 0;
}

export interface MondoScene {
  /** anima le parti vive vicine alla camera */
  animate(t: number, dt: number, cx: number, cz: number): void;
}

/** Re di pietra: veste a pieghe, mantello, barba, corona d'oro, mani sull'elsa della spada. */
function statuaRe(F: Forme, O: Forme, x: number, y: number, z: number, sc: number, st: string, stD: string, stL: string) {
  const P: Pittura = { giu: 0.66, su: 1.2, bordo: 1.25 };
  const t = (g: THREE.BufferGeometry, ox: number, oy: number, oz: number, c: string, o: { rx?: number; ry?: number; rz?: number } = {}) => F.pezzo(g.scale(sc, sc, sc), x + ox * sc, y + oy * sc, z + oz * sc, c, { f: 'pietra', p: P, ...o });
  // piedistallo a gradoni con la targa
  t(blocco(1.0, 0.2, 1.0, 0.04), 0, 0.1, 0, stD);
  t(blocco(0.8, 0.46, 0.8, 0.04), 0, 0.43, 0, st);
  t(blocco(0.94, 0.12, 0.94, 0.04), 0, 0.71, 0, stL);
  O.pezzo(blocco(0.42 * sc, 0.16 * sc, 0.03), x, y + 0.43 * sc, z + 0.41 * sc, '#a8863e');
  // veste lunga a pieghe, mantello dietro, mani sull'elsa della spada, volto e barba
  t(tornito([[0, 0], [0.42, 0], [0.4, 0.1], [0.27, 0.85], [0.3, 1.25], [0.36, 1.5], [0.2, 1.68], [0, 1.7]], 9, 1, 0.78), 0, 0.77, 0, st);
  for (let k = 0; k < 5; k++) t(blocco(0.06, 0.95, 0.06), -0.24 + k * 0.12, 1.25, 0.24 - Math.abs(k - 2) * 0.02, k % 2 ? stD : stL, { rx: -0.12 });
  t(tornito([[0.5, 0], [0.42, 0.7], [0.45, 1.45], [0.2, 1.66]], 8, 1, 0.6), 0, 0.79, -0.13, stD);
  for (const q of [-1, 1]) {
    t(masso(q + 3, 0.2, 0.16, 0.2, 13), q * 0.38, 2.28, 0, stL);
    t(ramo([[q * 0.42, 2.2, 0], [q * 0.44, 1.9, 0.14], [q * 0.08, 1.84, 0.36]], [0.13, 0.11, 0.08], 6), 0, 0, 0, st);
  }
  t(masso(9, 0.21, 0.25, 0.2, 18), 0, 2.66, 0.03, stL);
  t(tornito([[0, -0.36], [0.16, 0], [0.12, 0.06], [0, 0.06]], 6, 1, 0.6), 0, 2.56, 0.16, st);
  t(blocco(0.07, 0.1, 0.07), 0, 2.68, 0.23, stL);
  for (const q of [-1, 1]) t(blocco(0.07, 0.035, 0.03), q * 0.085, 2.72, 0.215, '#33313a');
  t(blocco(0.11, 1.12, 0.05), 0, 1.24, 0.42, stL);
  t(blocco(0.36, 0.07, 0.09), 0, 1.78, 0.42, stL);
  t(rullo(0.035, 0.035, 0.24, 6), 0, 1.92, 0.42, stD);
  // corona d'oro a punte
  O.pezzo(tornito([[0.2, 0], [0.235, 0], [0.25, 0.12], [0.2, 0.12]], 9).scale(sc, sc, sc), x, y + 2.83 * sc, z + 0.03 * sc, '#d0a84a');
  for (let k = 0; k < 6; k++) O.pezzo(tornito([[0.055, 0], [0, 0.17]], 4).scale(sc, sc, sc), x + Math.cos((k / 6) * Math.PI * 2 + 0.5) * 0.225 * sc, y + 2.94 * sc, z + (0.03 + Math.sin((k / 6) * Math.PI * 2 + 0.5) * 0.225) * sc, '#e2bc5a');
}

export function buildMondoScene(d: OverworldData, group: THREE.Group, ow: Pick<OverworldScene, 'lamps' | 'smoke' | 'houses'>, flame: (color: string) => THREE.Mesh): MondoScene {
  const S = new Merge();
  const M = new Merge();
  const Gl = new Merge(true);
  const live: { x: number; z: number; r: number; fn: (t: number, dt: number) => void }[] = [];
  const addFlame = (x: number, y: number, z: number, color = '#ffb766') => {
    const f = flame(color);
    f.position.set(x, y, z);
    group.add(f);
    ow.lamps.push({ x, z, flame: f });
  };

  // ───────────────────────── Torre dell'Infinito ─────────────────────────
  if (d.tower) {
    const T = new Merge();
    const TM = new Merge();
    const TG = new Merge(true);
    const tw = d.tower;
    const cx = tw.x0 + tw.w / 2;
    const cz = tw.y0 + tw.h / 2 - 0.4;
    const stone = '#a39b8b';
    const stoneD = '#77705f';
    const gold = '#e2b94e';
    // basamento a gradoni ottagonale
    [3.55, 3.25, 2.95].forEach((r, i) => {
      T.add(CYL8, cx, 0.17 + i * 0.32, cz, i % 2 ? stoneD : stone, { sx: r, sy: 0.34, sz: r, ry: Math.PI / 8 });
      TM.add(CYL8, cx, 0.34 + i * 0.32, cz, gold, { sx: r + 0.03, sy: 0.04, sz: r + 0.03, ry: Math.PI / 8 });
    });
    const base = 1.0;
    // scalinata d'onore verso sud, fino alla porta
    for (let i = 0; i < 4; i++) {
      const z = tw.y0 + tw.h - 0.25 - i * 0.42;
      T.add(BOX, cx, 0.12 + i * 0.24, z, i % 2 ? stone : '#b3ab9a', { sx: 2.6 - i * 0.12, sy: 0.24 + i * 0.24, sz: 0.42 });
      TM.add(BOX, cx, 0.245 + i * 0.24 + i * 0.12, z + 0.2, gold, { sx: 2.62 - i * 0.12, sy: 0.025, sz: 0.03 });
    }
    // balaustre della scala con pomi d'oro
    for (const sx of [-1, 1]) {
      T.add(BOX, cx + sx * 1.42, 0.55, tw.y0 + tw.h - 0.9, stoneD, { sx: 0.22, sy: 1.1, sz: 1.6 });
      TM.add(ICO, cx + sx * 1.42, 1.2, tw.y0 + tw.h - 0.2, gold, { sx: 0.14, sy: 0.14, sz: 0.14 });
    }
    // fusto principale a fasce, con lesene e anelli d'oro
    const R1 = 2.55;
    const H1 = 9;
    for (let i = 0; i < 6; i++) T.add(CYL8, cx, base + H1 * (i + 0.5) / 6, cz, i % 2 ? stone : '#968e7e', { sx: R1, sy: H1 / 6, sz: R1, ry: Math.PI / 8 });
    for (const y of [base + 0.1, base + 3, base + 6, base + H1]) TM.add(CYL8, cx, y, cz, gold, { sx: R1 + 0.08, sy: 0.12, sz: R1 + 0.08, ry: Math.PI / 8 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      const px = cx + Math.sin(a) * (R1 + 0.05);
      const pz = cz + Math.cos(a) * (R1 + 0.05);
      // davanti alla porta la lesena comincia sopra l'arco
      const da = k === 0 ? 4.35 : 0;
      const n = Math.round((H1 - da) / 0.75);
      for (let q = 0; q < n; q++) T.f.pezzo(blocco(0.36, (H1 - da) / n - 0.012, 0.24, 0.03), px, base + da + ((q + 0.5) * (H1 - da)) / n, pz, q % 2 ? stoneD : '#857d6b', { f: 'pietra', ry: a });
      // mensola che la regge
      if (k === 0) T.f.pezzo(tornito([[0, -0.4], [0.1, -0.24], [0.24, -0.04], [0.27, 0], [0, 0]], 8), px, base + da, pz - 0.02, '#c8c0ae', { f: 'pietra' });
      // finestre a feritoia con la cornice di rune che brillano (non sul lato della porta)
      if (k !== 0)
        for (const y of [base + 4.5, base + 7.5]) {
          const wa = a + Math.PI / 8;
          const wx = cx + Math.sin(wa) * (R1 * 0.93);
          const wz = cz + Math.cos(wa) * (R1 * 0.93);
          T.add(BOX, wx, y, wz, '#120c14', { sx: 0.3, sy: 0.9, sz: 0.12, ry: wa });
          TG.add(BOX, wx + Math.sin(wa) * 0.02, y + 0.55, wz + Math.cos(wa) * 0.02, '#b88aff', { sx: 0.36, sy: 0.07, sz: 0.1, ry: wa });
        }
    }
    // paramento a conci sulle facce che si vedono: corsi sfalsati, ogni pietra col suo tono
    const conciOtt = (R: number, y0: number, h: number, tinte: string[], salta: (y: number) => boolean) => {
      const ap = R * Math.cos(Math.PI / 8), lato = 2 * R * Math.sin(Math.PI / 8) - 0.34, n = Math.round(h / 0.46);
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + (k * Math.PI) / 4;
        if (Math.cos(a) < -0.5) continue; // dietro: la camera guarda sempre da sud
        const c = Math.cos(a), sn = Math.sin(a);
        for (let i = 0; i < n; i++) {
          const y = y0 + ((i + 0.5) * h) / n;
          const larg = i % 2 ? [0.3, 0.42, 0.28] : [0.42, 0.24, 0.34];
          let u = -lato / 2;
          for (let q = 0; q < 3; q++) {
            const w = larg[q] * lato, m = u + w / 2;
            u += w;
            if (salta(y) && Math.abs(m) < 0.42) continue;
            const v = caso(k * 7 + q, i, 3);
            T.f.pezzo(placca(w - 0.022, h / n - 0.022, 0.05 + v * 0.035), cx + sn * (ap + 0.012) + c * m, y, cz + c * (ap + 0.012) - sn * m, tinte[Math.floor(v * tinte.length)], { f: 'pietra', ry: a, k: 0.92 + caso(i, q, k) * 0.16, ombra: false });
          }
        }
      }
    };
    conciOtt(R1, base + 0.18, H1 - 0.36, ['#a39b8b', '#948c7c', '#b0a898', '#9a8f80'], (y) => Math.abs(y - base - 4.5) < 0.72 || Math.abs(y - base - 7.5) < 0.72);
    // stendardi cremisi con il bordo d'oro sui quattro lati obliqui
    for (const a of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
      const bx = cx + Math.sin(a) * (R1 + 0.32);
      const bz = cz + Math.cos(a) * (R1 + 0.32);
      TM.add(CYL6, bx, base + 6.6, bz, gold, { sx: 0.05, sy: 1.3, sz: 0.05, rz: Math.PI / 2, ry: a });
      T.add(BOX, bx, base + 4.6, bz, '#8a1424', { sx: 1.0, sy: 3.8, sz: 0.05, ry: a });
      TM.add(BOX, bx, base + 4.6, bz, gold, { sx: 1.06, sy: 3.86, sz: 0.035, ry: a });
      T.add(CONE4, bx, base + 2.4, bz, '#8a1424', { sx: 0.7, sy: 0.6, sz: 0.04, rx: Math.PI, ry: a + Math.PI / 4 });
      TG.add(OCTA, bx + Math.sin(a) * 0.05, base + 5.3, bz + Math.cos(a) * 0.05, '#ffd86a', { sx: 0.24, sy: 0.32, sz: 0.06, ry: a });
    }
    // secondo piano: più stretto, con la balconata merlata
    const y2 = base + H1;
    T.add(CYL8, cx, y2 + 0.2, cz, stoneD, { sx: R1 + 0.45, sy: 0.4, sz: R1 + 0.45, ry: Math.PI / 8 });
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      T.add(BOX, cx + Math.sin(a) * (R1 + 0.3), y2 + 0.7, cz + Math.cos(a) * (R1 + 0.3), stone, { sx: 0.42, sy: 0.6, sz: 0.3, ry: a });
    }
    const R2 = 1.85;
    const H2 = 5.2;
    T.add(CYL8, cx, y2 + 0.4 + H2 / 2, cz, '#8e8676', { sx: R2, sy: H2, sz: R2, ry: Math.PI / 8 });
    conciOtt(R2, y2 + 0.5, H2 - 0.2, ['#b4ac9a', '#a39b8a', '#c0b8a6'], (y) => Math.abs(y - y2 - 3) < 0.85);
    TM.add(CYL8, cx, y2 + 0.4 + H2, cz, gold, { sx: R2 + 0.1, sy: 0.14, sz: R2 + 0.1, ry: Math.PI / 8 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const wx = cx + Math.sin(a) * R2 * 0.95;
      const wz = cz + Math.cos(a) * R2 * 0.95;
      T.add(BOX, wx, y2 + 3, wz, '#120c14', { sx: 0.34, sy: 1.3, sz: 0.1, ry: a });
      TG.add(BOX, wx, y2 + 3, wz, '#7ad8ff', { sx: 0.2, sy: 1.0, sz: 0.11, ry: a, k: 0.9 });
    }
    // corona: lanterna a colonnine, cupola e guglia d'oro con la sfera di luce
    const y3 = y2 + 0.4 + H2;
    T.add(CYL8, cx, y3 + 0.15, cz, stoneD, { sx: R2 + 0.35, sy: 0.3, sz: R2 + 0.35, ry: Math.PI / 8 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      TM.add(CYL6, cx + Math.sin(a) * 1.2, y3 + 1.0, cz + Math.cos(a) * 1.2, gold, { sx: 0.1, sy: 1.5, sz: 0.1 });
    }
    TG.add(CYL8, cx, y3 + 1.0, cz, '#9a7aff', { sx: 0.95, sy: 1.3, sz: 0.95, k: 0.8 });
    TM.add(CONE8, cx, y3 + 2.4, cz, gold, { sx: 1.45, sy: 1.4, sz: 1.45, ry: Math.PI / 8 });
    TM.add(CONE8, cx, y3 + 4.2, cz, gold, { sx: 0.5, sy: 2.4, sz: 0.5, ry: Math.PI / 8 });
    TG.add(ICO, cx, y3 + 5.6, cz, '#ffffff', { sx: 0.35, sy: 0.35, sz: 0.35 });
    // il portale: colonne con capitelli d'oro, arco a tutto sesto, battenti scuri con la runa
    const dz = tw.y0 + tw.h - 1.75;
    const dz2 = cz + R1 * 0.92;
    const pz = Math.max(dz2, dz - 0.2);
    for (const sx of [-1, 1]) {
      T.add(CYL8, cx + sx * 0.95, base + 1.35, pz, '#c8c0ae', { sx: 0.22, sy: 2.7, sz: 0.22 });
      TM.add(BOX, cx + sx * 0.95, base + 2.75, pz, gold, { sx: 0.55, sy: 0.18, sz: 0.55 });
      TM.add(BOX, cx + sx * 0.95, base + 0.05, pz, gold, { sx: 0.5, sy: 0.12, sz: 0.5 });
    }
    for (let k = 0; k <= 8; k++) {
      const a = Math.PI * (k / 8);
      TM.add(BOX, cx + Math.cos(a) * 0.95, base + 2.85 + Math.sin(a) * 0.95, pz, gold, { sx: 0.32, sy: 0.22, sz: 0.3, rz: a + Math.PI / 2 });
    }
    T.add(BOX, cx, base + 1.5, pz - 0.05, '#1a1014', { sx: 1.6, sy: 3.0, sz: 0.2 });
    TG.add(OCTA, cx, base + 1.9, pz + 0.07, '#b88aff', { sx: 0.3, sy: 0.5, sz: 0.04 });
    TG.add(BOX, cx, base + 1.5, pz + 0.06, '#7ad8ff', { sx: 0.04, sy: 2.6, sz: 0.02 });
    TG.add(CYL8, cx, base + 3.35, pz + 0.05, '#ffd86a', { sx: 0.3, sy: 0.04, sz: 0.3, rx: Math.PI / 2 });
    // statue di guardiani con la spada, ai lati della scala
    for (const sx of [-1, 1]) {
      const x = cx + sx * 2.35;
      const z = tw.y0 + tw.h - 1.0;
      statuaRe(T.f, TM.f, x, 0, z, 0.98, '#b8b0a0', stoneD, '#d4ccbc');
    }
    // bracieri d'oro agli angoli della scala
    for (const sx of [-1, 1]) {
      const x = cx + sx * 1.42;
      const z = tw.y0 + tw.h - 0.2;
      TM.add(CYL6, x, 1.45, z, gold, { sx: 0.06, sy: 0.4, sz: 0.06 });
      TM.add(CYL6, x, 1.72, z, gold, { sx: 0.24, sy: 0.14, sz: 0.24 });
      addFlame(x, 1.95, z, '#ffb84a');
    }
    // fumo profumato della corona
    ow.smoke.push({ x: cx, y: y3 + 5.9, z: cz, color: '#cbb6ff' });
    const tower = T.build(solidMat());
    const towerM = TM.build(metalMat());
    const towerG = TG.build(glowMat());
    const top: THREE.Mesh[] = [];
    for (const m of [tower, towerM, towerG]) {
      if (!m) continue;
      // alta e liscia: ricevere ombre la riempiva di righe scure (acne dell'ombra)
      m.receiveShadow = false;
      group.add(m);
      top.push(m);
    }
    // si sbiadisce quando copre l'eroe (come le case)
    ow.houses.push({ meshes: [], top, x0: tw.x0 - 0.5, x1: tw.x0 + tw.w + 0.5, z0: tw.y0 - 6, z1: tw.y0 + tw.h, fade: 1, fadeTop: 1, open: false });
    // anello di rune che gira attorno al fusto
    const RUNES = 14;
    // sigilli di luce, non rombi: un cerchio di rune sottile per ognuno
    const runeGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const runes = new THREE.InstancedMesh(runeGeo, luceFx(runeTex(), '#c9a2ff', 0.95), RUNES);
    runes.frustumCulled = false;
    group.add(runes);
    const dm = new THREE.Object3D();
    const ringAt = (t: number) => {
      for (let i = 0; i < RUNES; i++) {
        const a = t * 0.35 + (i / RUNES) * Math.PI * 2;
        dm.position.set(cx + Math.sin(a) * (R1 + 1.1), base + 5.2 + Math.sin(t * 1.3 + i) * 0.25, cz + Math.cos(a) * (R1 + 1.1));
        dm.rotation.set(0, a, 0);
        dm.scale.setScalar(0.9 + Math.sin(t * 3 + i * 1.7) * 0.15);
        dm.updateMatrix();
        runes.setMatrixAt(i, dm.matrix);
      }
      runes.instanceMatrix.needsUpdate = true;
    };
    ringAt(0);
    live.push({ x: cx, z: cz, r: 30, fn: (t) => ringAt(t) });
  }

  // ───────────────────────── bancarelle del mercato ─────────────────────────
  for (const st of d.stalls) {
    const x0 = st.x;
    const z0 = st.y;
    const cxs = x0 + st.w / 2;
    const czs = z0 + st.h / 2;
    const W = st.w - 0.1, D = st.h - 0.2;
    const F = S.f;
    // banco: assi verticali a due toni, zoccolo, piano sporgente e un drappo del colore della bancarella
    F.pezzo(blocco(W - 0.1, 0.8, D - 0.12), cxs, 0.44, czs, '#5c3a20', { f: 'legno' });
    const n = 7;
    for (let i = 0; i < n; i++) F.asse(W / n - 0.02, 0.78, 0.06, cxs - W / 2 + ((i + 0.5) * W) / n, 0.45, czs + D / 2 - 0.03, i % 2 ? '#8a5c36' : '#7a4e2c');
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) F.asse(0.06, 0.78, D / 3 - 0.02, cxs + (sx * W) / 2 - sx * 0.03, 0.45, czs - D / 2 + ((i + 0.5) * D) / 3, i % 2 ? '#8a5c36' : '#7a4e2c');
    F.asse(W + 0.12, 0.09, 0.1, cxs, 0.06, czs + D / 2, '#4a2e18');
    F.asse(W + 0.2, 0.08, D + 0.22, cxs, 0.9, czs, '#a8764a');
    for (let i = 0; i < 6; i++) F.pezzo(tornito([[0, -0.13], [0.07, -0.06], [W / 12, 0.1], [0, 0.1]], 4, 1, 0.25), cxs - W / 2 + ((i + 0.5) * W) / 6, 0.77, czs + D / 2 + 0.09, i % 2 ? '#efe4c8' : st.color);
    // pali torniti con la base di pietra
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const px = cxs + sx * (st.w / 2 - 0.03), pz = czs + sz * (st.h / 2 - 0.02);
        F.pezzo(ramo([[0, 0, 0], [0, 1.2, 0], [0, 2.3 - (sz > 0 ? 0.33 : 0), 0]], [0.055, 0.045, 0.045], 6), px, 0, pz, '#6a4428', { f: 'legno' });
        F.sasso(0.18, 0.12, 0.18, px, 0.06, pz, '#8d867c');
      }
    // tenda in due pieghe che scende verso il davanti, orlo a festoni tondi, colmo di legno
    const m = Math.round(st.w * 4);
    const sw = (st.w + 0.24) / m;
    const zb = czs - st.h / 2 - 0.16, zf = czs + st.h / 2 + 0.42;
    const zm = (zb + zf) / 2 + 0.1, yb = 2.42, ym = 2.24, yf = 1.9;
    for (let i = 0; i < m; i++) {
      const x = cxs - (st.w + 0.24) / 2 + (i + 0.5) * sw;
      const c = i % 2 ? st.color : '#f2e8cc';
      const falda = (za: number, ya: number, zc: number, yc: number, k: number) => F.pezzo(blocco(sw + 0.004, 0.05, Math.hypot(zc - za, yc - ya) + 0.03), x, (ya + yc) / 2, (za + zc) / 2, c, { rx: Math.atan2(ya - yc, zc - za), k, p: { giu: 0.92, su: 1.05, grana: 0.02 } });
      falda(zb, yb, zm, ym, 1);
      falda(zm, ym, zf, yf, 0.93);
      F.pezzo(rullo(sw * 0.48, 0.13, 0.04, 8), x, yf - 0.06, zf, c, { rx: Math.PI / 2, k: 0.9 });
    }
    F.pezzo(ramo([[-st.w / 2 - 0.22, 0, 0], [0, 0.01, 0], [st.w / 2 + 0.22, 0, 0]], [0.05, 0.05, 0.05], 6), cxs, yb + 0.02, zb + 0.03, '#6a4428', { f: 'legno' });
    // merce sul banco: ceste piene, forme di cacio, ampolle, vasi; ogni bancarella si riconosce
    const cesta = (x: number, z: number, w: number) => {
      F.pezzo(tornito([[0, 0], [w * 0.42, 0], [w * 0.5, 0.12], [w * 0.54, 0.13], [w * 0.5, 0.16], [w * 0.43, 0.12], [0, 0.1]], 9, 1, 0.82), x, 0.94, z, '#b98a4c', { f: 'legno' });
    };
    for (let i = 0; i < st.w * 2; i++) {
      const gx = x0 + 0.27 + i * 0.49;
      const gz = czs + (i % 2 ? 0.14 : -0.06);
      switch (st.kind) {
        case 'frutta': {
          cesta(gx, gz, 0.46);
          const c = [['#c83a2a', '#e05a3a'], ['#e8b030', '#f0c850'], ['#7ab83a', '#98cc50'], ['#8a3a8a', '#a850a0']][i % 4];
          for (let k = 0; k < 7; k++) F.pezzo(new THREE.IcosahedronGeometry(0.075, 0), gx + Math.cos(k * 1.05) * (k ? 0.13 : 0), 1.1 + (k ? 0 : 0.07), gz + Math.sin(k * 1.05) * (k ? 0.1 : 0), c[k % 2], { ry: k, p: { giu: 0.65, su: 1.25 } });
          break;
        }
        case 'dispensa':
          if (i % 2) {
            // forma di cacio con lo spicchio tagliato, e due salami appesi al colmo
            F.pezzo(rullo(0.2, 0.2, 0.16, 10), gx, 1.02, gz, '#e6bc50');
            F.asse(0.16, 0.14, 0.12, gx + 0.17, 1.02, gz + 0.12, '#f4dc88', { ry: 0.6, f: 'liscio' });
            for (const q of [-0.09, 0.09]) F.pezzo(tornito([[0, 0], [0.055, 0.04], [0.06, 0.26], [0.02, 0.32], [0, 0.32]], 7), gx + q, 1.94 - q, zb + 0.12, '#9a4438');
          } else {
            // pagnotte con i tagli
            for (let k = 0; k < 2; k++) {
              F.pezzo(masso(k + i, 0.17, 0.1, 0.11, 14), gx + (k - 0.5) * 0.1, 1.02 + k * 0.09, gz + (k - 0.5) * 0.12, '#c08a4a', { ry: k * 0.5, p: { giu: 0.7, su: 1.2 } });
              for (const q of [-0.06, 0.04]) F.asse(0.02, 0.02, 0.12, gx + (k - 0.5) * 0.1 + q, 1.12 + k * 0.09, gz + (k - 0.5) * 0.12, '#ecd09a', { ry: 0.5 });
            }
          }
          break;
        case 'ambulante': {
          // ampolle panciute col tappo di sughero
          const c = ['#5a8ac8', '#c85a8a', '#8ac85a', '#e8c850'][i % 4];
          const s = 0.9 + (i % 3) * 0.2;
          F.pezzo(tornito([[0, 0], [0.09 * s, 0], [0.115 * s, 0.07 * s], [0.08 * s, 0.15 * s], [0.035 * s, 0.19 * s], [0.035 * s, 0.26 * s], [0, 0.26 * s]], 8), gx, 0.94, gz, c, { p: { giu: 0.8, su: 1.5 } });
          F.pezzo(rullo(0.03 * s, 0.03 * s, 0.05, 6), gx, 0.96 + 0.26 * s, gz, '#c8a070');
          Gl.f.pezzo(new THREE.OctahedronGeometry(0.045, 0), gx, 0.94 + 0.08 * s, gz + 0.1 * s, ['#9fe7ff', '#ffb0d0', '#c8ffa0', '#fff0a0'][i % 4], {});
          break;
        }
        case 'mercatino':
          if (i % 3 === 0) {
            // vaso istoriato
            F.pezzo(tornito([[0, 0], [0.08, 0], [0.13, 0.12], [0.06, 0.24], [0.09, 0.29], [0, 0.28]], 8), gx, 0.94, gz, '#6a8aa0', { p: { su: 1.3 } });
            F.pezzo(tornito([[0.125, 0.09], [0.136, 0.12], [0.12, 0.15]], 8), gx, 0.94, gz, '#e0c060');
          } else if (i % 3 === 1) {
            // pila di libri
            for (let k = 0; k < 3; k++) F.pezzo(blocco(0.28, 0.065, 0.2), gx, 0.98 + k * 0.07, gz, ['#8a3a3a', '#3a5a7a', '#6a7a3a'][k], { ry: k * 0.35 });
          } else {
            // tappeto arrotolato e una coppa
            F.pezzo(rullo(0.085, 0.085, 0.4, 8), gx, 1.02, gz - 0.05, '#9a3a4a', { rx: Math.PI / 2, rz: 0.5 });
            M.f.pezzo(tornito([[0, 0], [0.06, 0], [0.02, 0.05], [0.02, 0.1], [0.075, 0.17], [0.065, 0.2], [0, 0.14]], 8), gx + 0.14, 0.94, gz + 0.12, '#d8b04a');
          }
          break;
      }
    }
    // lanterna appesa al bordo davanti
    const ly = yf - 0.32, lz = zf - 0.12;
    F.pezzo(rullo(0.012, 0.012, 0.26, 4), cxs, yf - 0.05, lz, '#2a2622');
    F.pezzo(tornito([[0, 0], [0.11, 0], [0.03, 0.08], [0, 0.1]], 6), cxs, ly + 0.09, lz, '#3a3630');
    F.pezzo(rullo(0.09, 0.09, 0.03, 6), cxs, ly - 0.1, lz, '#3a3630');
    Gl.add(OCTA, cxs, ly, lz, '#ffcf6a', { sx: 0.075, sy: 0.1, sz: 0.075 });
  }

  // ───────────────────────── arena dei duelli ─────────────────────────
  {
    const a = d.arena;
    const ax = a.x + 0.5;
    const az = a.y + 0.5;
    // pali con gli stendardi sopra il recinto, e l'arco d'ingresso a nord
    const fence: { x: number; y: number }[] = [];
    for (let y = Math.floor(a.y - a.r - 1); y <= a.y + a.r + 1; y++)
      for (let x = Math.floor(a.x - a.r - 1); x <= a.x + a.r + 1; x++) if (d.obj[y * d.w + x] === O.RECINTO) fence.push({ x, y });
    const pick = (ang: number) => {
      let best = fence[0];
      let bd = Infinity;
      for (const f of fence) {
        const dd = Math.abs(Math.atan2(f.y - a.y, f.x - a.x) - ang);
        const da = Math.min(dd, Math.PI * 2 - dd);
        if (da < bd) (bd = da), (best = f);
      }
      return best;
    };
    if (fence.length) {
      [0.4, 1.4, 2.4, -2.4, -1.4, -0.4].forEach((ang, i) => {
        const f = pick(ang);
        const x = f.x + 0.5;
        const z = f.y + 0.5;
        // asta con la base di sassi, traversa e stendardo a coda di rondine che cade in due pieghe
        const c = i % 2 ? '#c42c3c' : '#2f62b8';
        S.f.pezzo(ramo([[0, 0, 0], [0, 1.3, 0], [0, 2.72, 0]], [0.075, 0.06, 0.05], 6), x, 0, z, '#6a4428', { f: 'legno' });
        for (let k = 0; k < 4; k++) S.f.pezzo(masso(k + i * 5, 0.14, 0.11, 0.13, 10), x + Math.cos(k * 1.6) * 0.16, 0.05, z + Math.sin(k * 1.6) * 0.16, '#8d867c', { f: 'pietra' });
        S.f.asse(0.86, 0.06, 0.06, x + 0.32, 2.56, z, '#6a4428');
        S.f.pezzo(blocco(0.72, 0.5, 0.05), x + 0.36, 2.3, z + 0.02, c, { rx: 0.06 });
        S.f.pezzo(blocco(0.7, 0.46, 0.05), x + 0.36, 1.86, z + 0.01, c, { rx: -0.1, k: 0.86 });
        for (const q of [-1, 1]) S.f.pezzo(tornito([[0, -0.3], [0.25, 0], [0, 0]], 4, 0.72, 0.1), x + 0.36 + q * 0.175, 1.64, z + 0.03, c, { k: 0.8 });
        S.f.pezzo(blocco(0.72, 0.07, 0.06), x + 0.36, 2.08, z + 0.03, '#e8c25a');
        S.f.pezzo(new THREE.OctahedronGeometry(0.15, 0).scale(1, 1.2, 0.35), x + 0.36, 2.33, z + 0.05, '#e8c25a');
        M.add(OCTA, x, 2.82, z, '#e2b94e', { sx: 0.08, sy: 0.14, sz: 0.08 });
      });
      // arco a nord: due pali sui lati del varco e la trave con lo scudo
      const gate = fence.filter((f) => f.y < a.y && Math.abs(f.x - a.x) <= 2.5).sort((p, q) => p.y - q.y || Math.abs(p.x - a.x) - Math.abs(q.x - a.x));
      const left = gate.find((f) => f.x < a.x);
      const right = gate.find((f) => f.x > a.x);
      if (left && right) {
        const gy = Math.min(left.y, right.y) + 0.5;
        // arco d'ingresso: piloni di pietra a corsi, trave lavorata, scudo con le spade incrociate
        const mx = (left.x + right.x) / 2 + 0.5, ww = right.x - left.x;
        for (const f of [left, right]) {
          for (let k = 0; k < 4; k++) S.f.sasso(0.56 - k * 0.05, 0.3, 0.56 - k * 0.05, f.x + 0.5, 0.15 + k * 0.3, gy, '#8d867c', { ry: k * 0.12, k: 0.85 + (k % 2) * 0.25 });
          S.f.asse(0.26, 1.7, 0.26, f.x + 0.5, 1.95, gy, '#6a4428');
          S.f.asse(0.7, 0.13, 0.16, f.x + 0.5 + (f === left ? 0.3 : -0.3), 2.38, gy, '#7d5632', { rz: f === left ? 0.75 : -0.75 });
        }
        S.f.asse(ww + 1.1, 0.26, 0.32, mx, 2.72, gy, '#7d5632');
        S.f.asse(ww + 1.3, 0.1, 0.44, mx, 2.9, gy, '#5a3a20');
        for (const q of [-1, 1]) S.f.pezzo(tornito([[0, 0], [0.1, 0.05], [0.09, 0.16], [0, 0.34]], 5), mx + q * (ww / 2 + 0.6), 2.72, gy, '#e0d4b8', { rz: -q * 1.1 });
        for (const q of [-1, 1]) {
          M.f.pezzo(blocco(0.09, 1.25, 0.04), mx + q * 0.02, 2.7, gy + 0.2 + q * 0.012, '#c8ccd4', { rz: q * 0.9 });
          M.f.pezzo(blocco(0.3, 0.07, 0.07), mx + q * 0.36, 2.41, gy + 0.2, '#e2b94e', { rz: q * 0.9 });
        }
        S.f.pezzo(tornito([[0, 0], [0.36, 0], [0.37, 0.05], [0.28, 0.09], [0, 0.12]], 10), mx, 2.72, gy + 0.22, '#9a2030', { rx: Math.PI / 2 });
        M.f.pezzo(tornito([[0.33, 0], [0.4, 0], [0.4, 0.07], [0.33, 0.08]], 10), mx, 2.72, gy + 0.22, '#e2b94e', { rx: Math.PI / 2 });
        M.f.pezzo(tornito([[0, 0], [0.12, 0], [0.06, 0.08], [0, 0.1]], 8), mx, 2.72, gy + 0.32, '#e2b94e', { rx: Math.PI / 2 });
        addFlame(left.x + 0.5, 2.95, gy);
        addFlame(right.x + 0.5, 2.95, gy);
      }
    }
    // cerchio inciso al centro della sabbia
    S.add(new THREE.RingGeometry(1.1, 1.25, 16), ax, 0.02, az, '#8a6a40', { rx: -Math.PI / 2 });
  }

  // ───────────────────────── monumenti dei luoghi nuovi ─────────────────────────
  const lm = (id: string) => d.landmarks.find((l) => l.id === id);
  const sec = (id: string) => d.secrets.find((s) => s.id === id);
  const cerchio = sec('cerchio-lunare');
  const menL = lm('menhir');
  const moonRunes = new Merge(true);
  for (let y = 1; y < d.h - 1; y++)
    for (let x = 1; x < d.w - 1; x++) {
      if (d.obj[y * d.w + x] !== O.MENHIR) continue;
      const nearC = cerchio && Math.hypot(x - cerchio.x, y - cerchio.y) < 5;
      const nearM = menL && Math.hypot(x - menL.x, y - menL.y) < 5;
      if (!nearC && !nearM) continue;
      const h = 1.8 + ((x * 7 + y * 3) % 5) * 0.18;
      const lean = (((x * 13 + y * 7) % 7) - 3) * 0.03;
      // pietra ritta: lastra irregolare che si stringe, col muschio alla base e i sassi attorno
      const mc = nearC ? '#6a6a80' : '#8c8678';
      const g = tornito([[0.4, -0.05], [0.42, h * 0.12], [0.37, h * 0.55], [0.33, h * 0.86], [0.2, h], [0, h * 0.97]], 7, 1, 0.72);
      const gp = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < gp.count; i++) {
        // ogni spigolo spostato a caso (lo stesso per le facce che lo toccano) e la cima tagliata di sbieco
        const px = gp.getX(i), py = gp.getY(i), pz = gp.getZ(i);
        const k = 0.86 + caso(px * 6, py * 3 + x, pz * 6 + y) * 0.28;
        gp.setXYZ(i, px * k, py + (py > h * 0.8 ? px * 0.45 : 0), pz * k);
      }
      g.computeVertexNormals();
      S.f.pezzo(g, x + 0.5, 0, y + 0.5, mc, { f: 'pietra', rz: lean * 1.6, ry: (x + y) * 0.7, p: { giu: 0.62, su: 1.22, base: '#5a7a3a', baseK: 0.28, grana: 0.12 } });
      for (let i = 0; i < 4; i++) S.f.pezzo(masso(x + i * 3, 0.13 + (i % 2) * 0.05, 0.1, 0.12, 10), x + 0.5 + Math.cos(i * 1.7 + x) * 0.42, 0.03, y + 0.5 + Math.sin(i * 1.7 + x) * 0.36, mc, { f: 'pietra', k: 0.9 });
      if (nearC) {
        // la runa incisa che si accende d'argento
        const a = Math.atan2(cerchio!.y - y, cerchio!.x - x);
        moonRunes.add(OCTA, x + 0.5 + Math.cos(a) * 0.36, h * 0.58, y + 0.5 + Math.sin(a) * 0.34, '#d8e8ff', { sx: 0.09, sy: 0.2, sz: 0.05, ry: -a + Math.PI / 2 });
      }
    }
  const moonMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.15 });
  const moonMesh = moonRunes.build(moonMat);
  let moonK = 0;
  if (moonMesh) group.add(moonMesh);
  // la luce del cerchio: polvere d'argento che sale dal centro quando è aperto
  if (cerchio) {
    const N = 26;
    const motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.05, 0), new THREE.MeshBasicMaterial({ color: '#cfe0ff', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N);
    motes.frustumCulled = false;
    group.add(motes);
    const dm = new THREE.Object3D();
    live.push({
      x: cerchio.x + 0.5,
      z: cerchio.y + 0.5,
      r: 26,
      fn: (t, dt) => {
        moonK += (moonTarget - moonK) * Math.min(1, dt * 0.8);
        moonMat.opacity = 0.15 + moonK * 0.85;
        for (let i = 0; i < N; i++) {
          const k = (t * 0.25 + i / N) % 1;
          const a = i * 2.4 + t * 0.3;
          const r = 0.4 + (i % 5) * 0.55;
          dm.position.set(cerchio.x + 0.5 + Math.cos(a) * r, k * 3, cerchio.y + 0.5 + Math.sin(a) * r);
          dm.scale.setScalar(moonK * Math.sin(k * Math.PI));
          dm.updateMatrix();
          motes.setMatrixAt(i, dm.matrix);
        }
        motes.instanceMatrix.needsUpdate = true;
      },
    });
  }
  // relitto di sale: chiglia rovesciata a metà nella sabbia, costole spezzate, l'albero spezzato
  const rl = lm('relitto');
  if (rl) {
    const x = rl.x + 0.5;
    const z = rl.y - 1;
    const F = S.f;
    const L0 = '#7a5836', L1 = '#5e4026';
    // fasciame: corsi di assi curvi che si alzano a prua, mezzi sepolti, con uno squarcio sul fianco
    for (let r = 0; r < 4; r++)
      for (const side of [1, -1]) {
        const N = 9;
        for (let i = 0; i < N; i++) {
          if ((side > 0 && r > 1 && (i === 3 || i === 4)) || (r === 3 && i > 5) || (side < 0 && r === 3 && i < 2)) continue;
          const f = (t: number): [number, number] => [(-0.5 + t) * 6.6, (0.72 + r * 0.09) * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.8)), 0.6)];
          const [xa, wa] = f(i / N), [xb, wb] = f((i + 1) / N);
          const ang = -Math.atan2((wb - wa) * side, xb - xa);
          F.asse(Math.hypot(xb - xa, wb - wa) + 0.05, 0.27, 0.09, x + (xa + xb) / 2, 0.12 + r * 0.26 + Math.pow(i / N, 3) * 0.5, z + (side * (wa + wb)) / 2, (r + i) % 3 ? L0 : L1, { ry: ang, rx: side * 0.16, rz: Math.pow(i / N, 2) * 0.14, k: 0.85 + caso(i, r, side) * 0.35 });
        }
      }
    // coperta sfondata, costole che spuntano, dritto di prua con la polena, timone
    for (let i = 0; i < 5; i++) F.asse(0.5, 0.07, 1.3 - Math.abs(i - 2) * 0.12, x - 2.3 + i * 0.56, 0.78, z, i % 2 ? L0 : '#8e6a44', { rz: 0.04 });
    for (let i = 0; i < 7; i++) for (const side of [-1, 1]) if ((i + side) % 3) F.pezzo(ramo([[0, 0.3, side * 0.6], [0, 0.95, side * 0.84], [0, 1.45 + (i % 2) * 0.2, side * 0.74], [0, 1.7 + (i % 2) * 0.25, side * 0.5]], [0.085, 0.08, 0.065, 0.03], 5), x - 2.5 + i * 0.8, 0, z, L1, { f: 'legno' });
    F.pezzo(ramo([[3.0, 0.1, 0], [3.5, 0.8, 0], [3.85, 1.6, 0], [4.35, 2.05, 0]], [0.17, 0.15, 0.12, 0.05], 6), x, 0, z, L1, { f: 'legno' });
    F.pezzo(masso(4, 0.2, 0.24, 0.17, 14), x + 3.95, 1.5, z, '#b8a070', { rz: -0.4 });
    F.asse(0.12, 1.5, 0.6, x - 3.4, 0.6, z, L1, { rz: 0.12 });
    // albero spezzato, pennone e vela stracciata in strisce
    F.pezzo(ramo([[0, 0.5, 0], [-0.5, 1.7, 0], [-0.95, 2.9, 0], [-1.05, 3.1, 0.05]], [0.17, 0.14, 0.12, 0.04], 7), x - 0.2, 0, z, '#6e4e30', { f: 'legno' });
    F.pezzo(ramo([[-1.0, 0.25, 0], [0, 0, 0], [1.1, -0.28, 0]], [0.05, 0.07, 0.05], 5), x - 1.0, 2.55, z + 0.1, '#6e4e30', { f: 'legno' });
    for (const [q, l] of [[-0.62, 1.05], [-0.16, 1.4], [0.3, 0.8], [0.74, 1.15]]) F.pezzo(blocco(0.42, l, 0.035), x - 1.0 + q, 2.5 - l / 2 - q * 0.25, z + 0.16, '#d8ccb0', { rz: 0.05 - q * 0.08, rx: 0.06 * (q > 0 ? 1 : -1), f: 'intonaco', p: { giu: 0.72, su: 1.05 } });
    // sabbia e croste di sale ammucchiate contro lo scafo, e una botte
    for (let i = 0; i < 9; i++) F.pezzo(masso(i + 30, 0.7 + (i % 3) * 0.2, 0.2 + (i % 2) * 0.08, 0.45, 12), x - 3 + i * 0.75, 0.0, z + 0.95 + (i % 2) * 0.18, i % 3 ? '#d8b878' : '#efe8da', { p: { giu: 0.8, su: 1.1 } });
    F.pezzo(rullo(0.3, 0.3, 0.5, 9), x + 1.4, 0.2, z + 1.5, L0, { rx: 1.4, ry: 0.4, f: 'legno' });
  }
  // il gigante di ghiaccio: inginocchiato, con la spada piantata davanti
  const gi = lm('gigante');
  if (gi) {
    const x = gi.x + 0.5;
    const z = gi.y - 1;
    const F = S.f;
    const ice = '#9ad0f0', iceD = '#6aa4d4', iceL = '#c4e6fa';
    const P: Pittura = { giu: 0.62, su: 1.2, grana: 0.13 };
    const m = (seed: number, ox: number, oy: number, oz: number, rx: number, ry: number, rz: number, c = ice, n = 16) => F.pezzo(masso(seed, rx, ry, rz, n), x + ox, oy, z + oz, c, { p: P });
    // inginocchiato: un ginocchio a terra, l'altra gamba piegata davanti
    m(1, 0, 0.15, -0.1, 1.9, 0.45, 1.3, iceL, 18);
    m(2, -0.62, 0.72, 0.35, 0.44, 0.5, 0.75, iceD);
    m(3, 0.62, 0.55, -0.35, 0.42, 0.42, 0.9, iceD);
    m(4, -0.62, 0.45, 0.95, 0.34, 0.6, 0.34, ice);
    // busto a corazza, spallacci puntuti, testa con l'elmo cornuto e la barba di ghiaccioli
    m(5, 0, 1.35, -0.15, 0.78, 0.6, 0.6, iceD);
    m(6, 0, 2.15, -0.1, 1.12, 0.75, 0.75, ice, 20);
    for (const q of [-1, 1]) {
      m(7 + q, q * 1.12, 2.55, -0.05, 0.55, 0.42, 0.52, iceL);
      F.pezzo(cristallo(0.17, 0.75, q + 2), x + q * 1.25, 2.75, z - 0.1, iceL, { rz: -q * 0.5, p: P });
      F.pezzo(cristallo(0.12, 0.5, q + 5), x + q * 0.95, 2.85, z - 0.2, iceL, { rz: -q * 0.15, p: P });
      // braccia che scendono sull'elsa
      F.pezzo(ramo([[q * 1.15, 2.45, 0], [q * 1.12, 1.75, 0.42], [q * 0.3, 1.95, 0.98]], [0.34, 0.27, 0.2], 7), x, 0, z, iceD, { p: P });
      m(20 + q, q * 0.17, 1.98, 1.02, 0.2, 0.18, 0.2, ice, 12);
    }
    m(10, 0, 3.05, 0.12, 0.46, 0.5, 0.46, ice, 18);
    F.pezzo(tornito([[0.5, 0], [0.54, 0.08], [0.46, 0.3], [0.2, 0.52], [0, 0.56]], 9), x, 3.1, z + 0.08, iceD, { rx: 0.18, p: P });
    for (const q of [-1, 1]) F.pezzo(ramo([[q * 0.42, 3.25, 0.05], [q * 0.78, 3.4, 0], [q * 0.92, 3.8, 0.05]], [0.13, 0.1, 0.015], 6), x, 0, z, iceL, { p: P });
    for (let i = 0; i < 5; i++) F.pezzo(tornito([[0, -0.34 - (i === 2 ? 0.2 : 0)], [0.085, 0], [0, 0.04]], 5), x - 0.24 + i * 0.12, 2.76, z + 0.46, iceL, { p: P });
    for (const q of [-0.16, 0.16]) Gl.add(OCTA, x + q, 3.1, z + 0.56, '#7af0ff', { sx: 0.075, sy: 0.05, sz: 0.04 });
    // la spada piantata davanti: lama larga col filo, guardia e pomo
    Gl.f.pezzo(tornito([[0, -1.0], [0.17, -0.75], [0.17, 0.75], [0, 0.75]], 4, 1, 0.32), x, 1.02, z + 1.08, '#c4ecff', { k: 0.92 });
    F.pezzo(blocco(1.0, 0.16, 0.2), x, 1.8, z + 1.08, iceD, { p: P });
    F.pezzo(rullo(0.07, 0.07, 0.5, 6), x, 2.08, z + 1.08, '#3a5a7a');
    F.pezzo(new THREE.OctahedronGeometry(0.14, 0), x, 2.38, z + 1.08, iceL);
    // corona di ghiaccioli attorno e neve sulle spalle
    for (let i = 0; i < 9; i++) F.pezzo(cristallo(0.13 + (i % 3) * 0.04, 0.5 + (i % 4) * 0.22, i), x - 1.9 + i * 0.48, -0.03, z + 1.35 + (i % 2) * 0.3, i % 2 ? ice : iceL, { rz: (4 - i) * 0.08, p: P });
    for (const [ox, oy, oz, r] of [[-1.1, 2.93, -0.1, 0.42], [1.1, 2.93, -0.1, 0.42], [0, 3.62, 0.02, 0.26], [-0.62, 1.16, 0.3, 0.36]]) m(Math.round(ox * 9) + 50, ox, oy, oz, r, 0.1, r * 0.8, '#f4faff', 11);
  }
  // la rupe dei re: tre statue coronate che guardano la valle
  const rr = lm('rupe-re');
  if (rr) {
    for (const dx of [-3, 0, 3]) {
      const x = rr.x + dx + 0.5;
      const z = rr.y - (dx ? 1 : 2) + 0.5;
      const sc = dx ? 1 : 1.25;
      statuaRe(S.f, M.f, x, 0, z, sc, '#84828e', '#5e5c68', '#a4a2ae');
    }
  }
  // il mulino a vento in cima al colle: le pale girano piano
  const cvL = lm('colle-vento');
  if (cvL) {
    const x = cvL.x + 1;
    const z = cvL.y - 1;
    const F = S.f;
    // torre che si stringe: base di pietra a conci, intonaco, ballatoio di legno, cupola a scaglie
    F.pezzo(tornito([[1.3, 0], [1.28, 0.4], [1.12, 0.62], [1.08, 0.62]], 10), x, 0, z, '#8d867c', { f: 'pietra', p: { giu: 0.7, su: 1.1 } });
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < 10; k++)
        if (caso(k, r) > 0.35) {
          const a = ((k + r * 0.5) / 10) * Math.PI * 2;
          F.sasso(0.5, 0.22, 0.14, x + Math.sin(a) * 1.27, 0.16 + r * 0.25, z + Math.cos(a) * 1.27, '#8d867c', { ry: a, k: 0.75 + caso(r, k) * 0.5 });
        }
    F.pezzo(tornito([[1.06, 0.6], [0.84, 2.9]], 10), x, 0, z, '#e2d6ba', { f: 'intonaco', p: { giu: 0.8, su: 1.04, grana: 0.03 } });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.63;
      F.pezzo(ramo([[Math.sin(a) * 1.07, 0.6, Math.cos(a) * 1.07], [Math.sin(a) * 0.85, 2.9, Math.cos(a) * 0.85]], [0.07, 0.06], 4), x, 0, z, '#5a3a20', { f: 'legno' });
    }
    F.pezzo(tornito([[0.85, 2.84], [1.06, 2.86], [1.06, 2.96], [0.8, 3.0]], 10), x, 0, z, '#6a4428', { f: 'legno' });
    for (let i = 0; i < 5; i++) {
      const q = (k: number) => 1.12 * Math.pow(1 - k, 0.72) + 0.02;
      F.pezzo(tornito([[q(i / 5) + 0.05, 2.95 + i * 0.25], [q(i / 5) + 0.05, 3.01 + i * 0.25], [q((i + 1) / 5), 3.2 + i * 0.25]], 10), x, 0, z, '#9a4630', { f: 'pietra', ry: i * 0.31, k: i % 2 ? 1.12 : 0.88, p: { giu: 0.8, su: 1.08, grana: 0.14 } });
    }
    M.f.pezzo(tornito([[0, 0], [0.09, 0.05], [0.06, 0.16], [0, 0.3]], 7), x, 4.18, z, '#d8b04a');
    // porta ad assi, finestrella, sacchi di farina e la macina appoggiata
    porta(new Lato(F, 'x', z + 1.14, 1), x, 0.6, 1.0, '#6e3a2a', true);
    finestra(new Lato(F, 'x', z + 0.86, 1), new Lato(Gl.f, 'x', z + 0.86, 1), x, 1.72, 0.3, 0.34, null, false);
    for (const [ox, oz] of [[1.35, 0.75], [1.62, 0.5]]) F.pezzo(tornito([[0, 0], [0.18, 0], [0.21, 0.12], [0.15, 0.3], [0.06, 0.36], [0.1, 0.43], [0, 0.4]], 8), x + ox, 0, z + oz, '#e0d2ae', { f: 'intonaco', p: { giu: 0.65, su: 1.08 } });
    F.pezzo(tornito([[0.09, -0.07], [0.4, -0.07], [0.42, 0], [0.4, 0.07], [0.09, 0.07], [0.09, -0.07]], 12), x - 1.35, 0.4, z + 0.85, '#8d867c', { rx: Math.PI / 2 - 0.25, f: 'pietra' });
    const sails = new THREE.Group();
    sails.position.set(x, 2.7, z + 1.05);
    const sm = new Merge();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      // braccio, traversine a graticcio e tela gonfia su metà pala
      const p = (g: THREE.BufferGeometry, u: number, w: number, zz: number, c: string, f: Fascia, kk = 1) => sm.f.pezzo(g, Math.cos(a) * u - Math.sin(a) * w, Math.sin(a) * u + Math.cos(a) * w, zz, c, { rz: a, f, k: kk });
      p(blocco(2.1, 0.09, 0.08), 1.0, 0, 0, '#6a4428', 'legno');
      p(blocco(1.55, 0.05, 0.05), 1.2, 0.4, 0, '#7d5632', 'legno');
      for (let i = 0; i < 6; i++) p(blocco(0.045, 0.46, 0.045), 0.48 + i * 0.29, 0.2, 0, '#7d5632', 'legno');
      for (let i = 0; i < 3; i++) p(blocco(0.48, 0.36, 0.025), 0.66 + i * 0.5, 0.2, 0.045 + (i === 1 ? 0.02 : 0), '#efe4c8', 'intonaco', i === 1 ? 1 : 0.92);
    }
    sm.add(CYL6, 0, 0, -0.05, '#3a2414', { sx: 0.12, sy: 0.2, sz: 0.12, rx: Math.PI / 2 });
    const sMesh = sm.build(solidMat());
    if (sMesh) sails.add(sMesh);
    group.add(sails);
    sails.updateMatrixWorld(true);
    live.push({
      x,
      z,
      r: 28,
      fn: (t) => {
        sails.rotation.z = t * 0.6;
        sails.updateMatrixWorld(true);
      },
    });
  }

  // ───────────────────────── luoghi segreti ─────────────────────────
  // la cascata: un velo d'acqua che scende dalla rupe, schiuma e spruzzi nella vasca
  const cs = lm('cascata');
  if (cs) {
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.75, 12, 6), materialeLiquido('cascata', '#a8d8ff', 4.6));
    // il velo si gonfia in basso e segue la rupe: non è un telo teso
    const fp = fall.geometry.getAttribute('position');
    for (let i = 0; i < fp.count; i++) fp.setZ(i, (0.5 - fp.getY(i) / 2.75) ** 2 * 0.42 + Math.sin(fp.getX(i) * 2.3) * 0.07);
    fall.position.set(cs.x + 0.5, 1.3, cs.y - 0.98);
    group.add(fall);
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.62), materialeLiquido('cascata', '#8cc4f0', 4.5));
    lip.rotation.x = -Math.PI / 2.5;
    lip.position.set(cs.x + 0.5, 2.7, cs.y - 1.24);
    group.add(lip);
    // schiuma che ribolle ai piedi e vapore d'acqua: sbuffi morbidi, non forme piene
    const N = 34;
    const sb = new THREE.PlaneGeometry(1, 1).rotateX(-0.95);
    const spray = new THREE.InstancedMesh(sb, new THREE.MeshBasicMaterial({ map: puffTex(), color: '#eaf6ff', transparent: true, opacity: 0.62, depthWrite: false }), N);
    spray.frustumCulled = false;
    spray.renderOrder = 3;
    group.add(spray);
    const dm = new THREE.Object3D();
    live.push({
      x: cs.x,
      z: cs.y,
      r: 26,
      fn: (t) => {
        for (let i = 0; i < N; i++) {
          const k = (t * (0.45 + (i % 5) * 0.07) + i * 0.377) % 1;
          const bassa = i % 3 > 0;
          dm.position.set(cs.x - 1.72 + ((i * 37) % 45) / 10, bassa ? 0.12 + k * 0.12 : 0.2 + Math.sin(k * Math.PI) * 0.55, cs.y - 0.58 + k * (bassa ? 0.5 : 0.85));
          dm.scale.setScalar(Math.sin(k * Math.PI) * (bassa ? 0.62 : 0.4) + 0.02);
          dm.updateMatrix();
          spray.setMatrixAt(i, dm.matrix);
        }
        spray.instanceMatrix.needsUpdate = true;
      },
    });
    // dentro la grotta: un bagliore azzurro tra i cristalli
    const gc = sec('grotta-cascata');
    if (gc) {
      for (let i = 0; i < 4; i++) Gl.add(OCTA, gc.x + 0.5 + (i - 1.5) * 0.6, 0.3 + (i % 2) * 0.2, gc.y + 0.1 - (i % 2) * 0.4, '#7ad8ff', { sx: 0.12, sy: 0.35, sz: 0.12, rz: (i - 1.5) * 0.3 });
    }
  }
  // la cantina: la botola socchiusa con l'anello di ferro, un filo di luce che esce
  const cn = sec('cantina');
  if (cn) {
    const F = S.f;
    // cornice di pietra, due ante di assi con le bandelle, l'anello; botti attorno
    for (const q of [-1, 1]) {
      F.sasso(0.13, 0.12, 1.24, cn.x + 0.5 + q * 0.56, 0.05, cn.y + 0.5, '#8d867c');
      F.sasso(1.24, 0.13, 0.13, cn.x + 0.5, 0.05, cn.y + 0.5 + q * 0.56, '#7c766d');
    }
    for (let i = 0; i < 6; i++) F.asse(0.158, 0.05, 0.98, cn.x + 0.08 + i * 0.168, 0.075 + (i > 2 ? 0.015 : 0), cn.y + 0.52, i % 2 ? '#8a5c36' : '#754a2a', { rz: i > 2 ? 0.05 : 0 });
    for (const q of [0.22, 0.78]) M.f.pezzo(blocco(0.92, 0.02, 0.07), cn.x + 0.5, 0.122, cn.y + q, '#5a5a62');
    M.add(new THREE.TorusGeometry(0.1, 0.025, 4, 8), cn.x + 0.5, 0.14, cn.y + 0.55, '#7a7a84', { rx: -Math.PI / 2 });
    Gl.add(BOX, cn.x + 0.5, 0.07, cn.y + 0.05, '#ffcf6a', { sx: 0.8, sy: 0.02, sz: 0.05 });
    for (const [dx, dz] of [[-2, -1], [2, 1], [-2, 1]]) {
      const g = tornito([[0, -0.3], [0.21, -0.3], [0.24, -0.33], [0.3, -0.08], [0.3, 0.08], [0.24, 0.33], [0.21, 0.3], [0, 0.3]], 10);
      const giu = dx > 0;
      const o = giu ? { rz: Math.PI / 2 } : {};
      const y = giu ? 0.29 : 0.33;
      F.pezzo(g, cn.x + 0.5 + dx, y, cn.y + 0.5 + dz, '#8a5a34', { ...o, f: 'legno' });
      for (const q of [-0.2, 0.2]) F.pezzo(tornito([[0.27, -0.025], [0.292, 0], [0.27, 0.025]], 10), cn.x + 0.5 + dx + (giu ? q : 0), y + (giu ? 0 : q), cn.y + 0.5 + dz, '#4a4a52', o);
    }
  }
  // la radura: lucciole che danzano sopra i fiori
  const rd = sec('radura');
  if (rd) {
    const N = 30;
    const flies = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.045, 0), new THREE.MeshBasicMaterial({ color: '#d8ff6a', toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N);
    flies.frustumCulled = false;
    group.add(flies);
    const dm = new THREE.Object3D();
    live.push({
      x: rd.x,
      z: rd.y,
      r: 24,
      fn: (t) => {
        for (let i = 0; i < N; i++) {
          const a = i * 1.7 + t * (0.2 + (i % 4) * 0.08);
          const r = 0.6 + ((i * 13) % 7) * 0.48;
          dm.position.set(rd.x + 0.5 + Math.cos(a) * r, 0.5 + Math.sin(t * 1.3 + i) * 0.35 + (i % 3) * 0.3, rd.y + 0.5 + Math.sin(a * 1.3) * r);
          dm.scale.setScalar(0.6 + Math.max(0, Math.sin(t * 4 + i * 2.1)) * 0.8);
          dm.updateMatrix();
          flies.setMatrixAt(i, dm.matrix);
        }
        flies.instanceMatrix.needsUpdate = true;
      },
    });
    // ceppo coi cerchi e un anello di funghi delle fate
    S.f.pezzo(ramo([[0, -0.05, 0], [0, 0.12, 0], [0.02, 0.42, 0]], [0.52, 0.4, 0.36], 9), rd.x + 0.5, 0, rd.y - 1.5, '#6b4a2e', { f: 'legno', p: { giu: 0.6, base: '#5a7a3a', baseK: 0.5 } });
    S.f.pezzo(rullo(0.34, 0.34, 0.04, 9), rd.x + 0.52, 0.425, rd.y - 1.5, '#c89a62');
    S.f.pezzo(tornito([[0.17, 0], [0.21, 0], [0.21, 0.012], [0.17, 0.012]], 9), rd.x + 0.52, 0.446, rd.y - 1.5, '#8a5c36');
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      const px = rd.x + 0.5 + Math.cos(a) * 1.25, pz = rd.y - 1.5 + Math.sin(a) * 0.95, k = 0.8 + (i % 3) * 0.25;
      S.f.pezzo(rullo(0.028 * k, 0.028 * k, 0.12 * k, 5), px, 0.06 * k, pz, '#efe4cc');
      S.f.pezzo(tornito([[0, 0], [0.1 * k, 0], [0.11 * k, 0.03 * k], [0.05 * k, 0.09 * k], [0, 0.1 * k]], 7), px, 0.11 * k, pz, i % 3 ? '#b84a3c' : '#b8864a', { p: { su: 1.3 } });
    }
  }
  // il santuario sommerso: altare sull'isola, colonne spezzate che affiorano dall'acqua
  const sn = sec('santuario');
  if (sn) {
    const F = S.f;
    const st = '#84968f';
    const P: Pittura = { giu: 0.6, su: 1.18, bordo: 1.25, base: '#3f6a52', baseK: 0.45 };
    // altare a gradini con la conca e la gemma; colonne scanalate spezzate, architrave crollato
    F.pezzo(blocco(1.5, 0.12, 0.95), sn.x + 0.5, 0.06, sn.y - 0.3, st, { f: 'pietra', p: P });
    F.pezzo(blocco(0.8, 0.46, 0.46), sn.x + 0.5, 0.34, sn.y - 0.3, st, { f: 'pietra', p: P });
    F.pezzo(blocco(1.02, 0.12, 0.64), sn.x + 0.5, 0.62, sn.y - 0.3, '#a2b2ac', { f: 'pietra' });
    M.f.pezzo(tornito([[0, 0], [0.1, 0], [0.2, 0.09], [0.18, 0.11], [0, 0.04]], 9), sn.x + 0.5, 0.68, sn.y - 0.3, '#a8904a');
    Gl.f.pezzo(cristallo(0.1, 0.34, 3), sn.x + 0.5, 0.74, sn.y - 0.3, '#5affc8', {});
    for (const q of [-0.2, 0.2]) F.pezzo(blocco(0.06, 0.26, 0.03), sn.x + 0.5 + q, 0.34, sn.y - 0.06, '#5a6a66', { rz: q });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.4;
      const r = k % 2 ? 2.6 : 1.6;
      const hh = k % 2 ? 0.5 : 1.0 + (k % 3) * 0.3;
      const px = sn.x + 0.5 + Math.cos(a) * r, pz = sn.y + 0.5 + Math.sin(a) * r;
      F.pezzo(blocco(0.6, 0.16, 0.6), px, 0.02, pz, st, { ry: a, f: 'pietra', p: P });
      const g = tornito([[0.27, 0.08], [0.25, 0.16], [0.21, 0.2], [0.19, hh], [0, hh - 0.04]], 10);
      const gp = g.getAttribute('position') as THREE.BufferAttribute;
      if (k % 2) for (let i = 0; i < gp.count; i++) if (gp.getY(i) > hh - 0.06) gp.setY(i, gp.getY(i) + gp.getX(i) * 0.9);
      g.computeVertexNormals();
      F.pezzo(g, px, 0, pz, st, { f: 'pietra', p: P });
      for (let i = 0; i < 6; i++) {
        const b = (i / 6) * Math.PI * 2;
        F.pezzo(blocco(0.05, hh * 0.7, 0.03), px + Math.sin(b) * 0.2, hh * 0.52, pz + Math.cos(b) * 0.2, '#62746e', { ry: b });
      }
      if (k % 2 === 0) {
        F.pezzo(tornito([[0.19, 0], [0.28, 0.08], [0.3, 0.12], [0, 0.12]], 8), px, hh - 0.02, pz, '#a2b2ac', { f: 'pietra' });
        F.pezzo(blocco(0.62, 0.12, 0.62), px, hh + 0.14, pz, '#a2b2ac', { ry: a, f: 'pietra' });
      }
    }
    F.pezzo(blocco(1.5, 0.26, 0.4), sn.x + 2.6, 0.12, sn.y + 1.6, st, { ry: 0.7, rz: 0.12, f: 'pietra', p: P });
    F.pezzo(tornito([[0, -0.4], [0.2, -0.4], [0.2, 0.4], [0, 0.4]], 10), sn.x - 1.7, 0.12, sn.y + 1.8, st, { rz: 1.5, ry: 0.5, f: 'pietra', p: P });
  }
  // la capanna dell'eremita: tronchi, tetto di paglia, il comignolo che fuma
  const er = sec('eremita');
  if (er) {
    const x = er.x + 0.5;
    const z = er.y - 2;
    const F = S.f;
    // capanna di tronchi incastrati, tetto di paglia folta a strati, comignolo di sassi
    F.pezzo(blocco(2.7, 1.25, 1.7, 0.02), x, 0.62, z, '#5a3c24', { f: 'legno' });
    for (let i = 0; i < 5; i++) {
      const y = 0.13 + i * 0.25, c = i % 2 ? '#8a6038' : '#7a5230';
      for (const q of [-1, 1]) F.pezzo(ramo([[-1.6, 0, 0], [0, 0.01, 0], [1.6, 0, 0]], [0.12, 0.13, 0.12], 7), x, y, z + q * 0.88, c, { f: 'legno' });
      for (const q of [-1, 1]) F.pezzo(ramo([[0, 0, -1.12], [0, 0, 1.12]], [0.12, 0.12], 7), x + q * 1.36, y + 0.12, z, c, { f: 'legno' });
      for (const e of [-1, 1]) F.pezzo(rullo(0.1, 0.1, 0.03, 7), x + e * 1.61, y, z + 0.88, '#c89a62', { rz: Math.PI / 2 });
    }
    for (let i = 0; i < 6; i++)
      for (const q of [-1, 1]) {
        const k = i / 6;
        const zz = q * 1.42 * (1 - k), yy = 1.28 + k * 1.3;
        for (let j = 0; j < 14; j++) F.pezzo(blocco(0.275, 0.13, 0.4 + caso(j, i, 3) * 0.08), x - 1.75 + j * 0.27, yy + 0.05 + (caso(i, j, q) - 0.5) * 0.06, z + zz * 0.93, (i + j) % 3 ? '#a08040' : '#866a32', { f: 'legno', rx: q * 0.86 + (caso(j, i) - 0.5) * 0.12, ry: (caso(j, q) - 0.5) * 0.12, k: 0.78 + caso(j, i, q) * 0.4, p: { giu: 0.6, su: 1.15 } });
      }
    F.pezzo(ramo([[-1.95, 0.02, 0], [0, -0.05, 0], [1.95, 0.03, 0]], [0.17, 0.19, 0.17], 7), x, 2.62, z, '#a8884a', { f: 'legno' });
    for (const e of [-1, 1]) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.0, 0), new THREE.Vector2(1.0, 0), new THREE.Vector2(0, 1.2)]), { depth: 0.1, bevelEnabled: false });
      g.deleteAttribute('uv');
      F.pezzo(g, x + e * 1.38 - 0.05, 1.25, z, '#7a5230', { ry: Math.PI / 2, f: 'legno' });
    }
    for (let i = 0; i < 8; i++) F.pezzo(masso(i + 70, 0.23, 0.17, 0.23, 11), x + 0.85, 1.7 + i * 0.17, z - 0.35, i % 2 ? '#8d867c' : '#726c64', { ry: i, f: 'pietra' });
    porta(new Lato(F, 'x', z + 0.98, 1), x, 0.58, 0.96, '#5a4a30', false);
    finestra(new Lato(F, 'x', z + 0.98, 1), new Lato(Gl.f, 'x', z + 0.98, 1), x - 0.92, 0.75, 0.32, 0.32, '#4d6a44', true);
    // catasta di legna ed erbe appese alla gronda
    for (let i = 0; i < 6; i++) F.pezzo(rullo(0.09, 0.09, 0.34, 7), x + 0.75 + (i % 3) * 0.19 + (i > 2 ? 0.09 : 0), 0.09 + Math.floor(i / 3) * 0.16, z + 1.2, i % 2 ? '#a8784a' : '#8a5c36', { rx: Math.PI / 2, f: 'legno' });
    for (let i = 0; i < 4; i++) F.pezzo(tornito([[0, -0.28], [0.07, -0.1], [0.02, 0], [0, 0]], 5), x + 0.55 + i * 0.22, 1.3, z + 1.12, i % 2 ? '#7a9a4a' : '#9a7ab0');
    ow.smoke.push({ x: x + 0.8, y: 2.5, z: z - 0.3, color: '#8a8580' });
  }
  // la pozza del miraggio: palme attorno all'acqua
  const mi = sec('pozza-miraggio');
  if (mi) {
    for (const [dx, dz] of [[-2.4, -1.5], [2, -2.2], [-1.6, 1.6], [1.4, 2.2]]) {
      const x = mi.x + 0.5 + dx;
      const z = mi.y - 0.5 + dz;
      const F = S.f;
      const l = 0.55 + caso(x, z) * 0.25, H = 2.7 + caso(z, x) * 0.5;
      // tronco curvo ad anelli
      for (let k = 0; k < 7; k++) {
        const t0 = k / 7, t1 = (k + 1) / 7;
        F.pezzo(ramo([[l * t0 * t0, H * t0 - 0.03, 0], [l * t1 * t1, H * t1, 0]], [0.17 - k * 0.012, 0.135 - k * 0.011], 7), x, 0, z, k % 2 ? '#a07c4e' : '#8a6a40', { f: 'legno' });
      }
      // fronde a due falde che si piegano verso il basso
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * Math.PI * 2 + 0.2;
        const c = Math.cos(a), n = Math.sin(a), L = 1.25 + (k % 3) * 0.16;
        const pos: number[] = [];
        const at = (r: number, y: number, w: number) => [c * r - n * w, y, n * r + c * w];
        const Sg: [number, number, number][] = [[0.05, 0.0, 0.04], [L * 0.4, 0.2, 0.2], [L * 0.75, 0.02, 0.17], [L, -0.38, 0.01]];
        for (let i = 0; i < 3; i++) {
          const [r0, y0, w0] = Sg[i], [r1, y1, w1] = Sg[i + 1];
          for (const s of [-1, 1]) {
            const A = at(r0, y0, 0), B = at(r1, y1, 0), C = at(r1 - 0.04, y1 - w1 * 0.45, s * w1), D = at(r0, y0 - w0 * 0.45, s * w0);
            if (s > 0) pos.push(...A, ...D, ...C, ...A, ...C, ...B);
            else pos.push(...A, ...C, ...D, ...A, ...B, ...C);
          }
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        F.pezzo(g, x + l, H + 0.02, z, k % 2 ? '#4f9438' : '#3f7e30', { p: { giu: 0.6, su: 1.25, grana: 0.14 } });
      }
      for (let k = 0; k < 3; k++) F.pezzo(masso(k, 0.12, 0.13, 0.12, 12), x + l + Math.cos(k * 2.1) * 0.15, H - 0.1, z + Math.sin(k * 2.1) * 0.15, '#7a4e2c');
      for (let k = 0; k < 3; k++) F.pezzo(masso(k + 9, 0.2, 0.14, 0.18, 11), x + Math.cos(k * 2.3) * 0.28, 0.04, z + Math.sin(k * 2.3) * 0.28, '#b8986a', { f: 'pietra' });
    }
  }

  // a riquadri: fuori dallo schermo non si disegnano (prima erano tre mesh grandi quanto il mondo)
  for (const [m, mat] of [
    [S, solidMat()],
    [M, metalMat()],
    [Gl, glowMat()],
  ] as const)
    for (const mesh of m.f.riquadri(mat, 48)) group.add(mesh);

  return {
    animate(t, dt, cx, cz) {
      for (const l of live) if (Math.abs(l.x - cx) < l.r && Math.abs(l.z - cz) < l.r) l.fn(t, dt);
    },
  };
}
