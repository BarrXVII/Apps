// Il mondo nuovo da vedere: la Torre dell'Infinito, le bancarelle del mercato, l'arena, i
// monumenti dei luoghi nuovi (menhir, relitto, gigante di ghiaccio, statue dei re, mulino) e i
// luoghi segreti (cascata, botola, lucciole, santuario, capanna, cerchio lunare, palme).
// Tutto fermo è fuso in poche mesh a colori per vertice (una manciata di disegni in tutto);
// le parti vive (acqua che scende, rune, lucciole, pale) si aggiornano solo quando sono vicine.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { O, type OverworldData } from '../game/overworld';
import type { OverworldScene } from './overworld';

/** Raccoglie primitive colorate e le fonde in un'unica geometria. */
export class Merge {
  private parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private c = new THREE.Color();
  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, opt: { rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number; k?: number } = {}) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()) as THREE.BufferGeometry;
    this.e.set(opt.rx ?? 0, opt.ry ?? 0, opt.rz ?? 0);
    this.q.setFromEuler(this.e);
    this.m.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(opt.sx ?? 1, opt.sy ?? 1, opt.sz ?? 1));
    g.applyMatrix4(this.m);
    this.c.set(color).multiplyScalar(opt.k ?? 1);
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([this.c.r, this.c.g, this.c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv' && k !== 'color') g.deleteAttribute(k);
    this.parts.push(g);
    return this;
  }
  get empty() {
    return !this.parts.length;
  }
  build(mat: THREE.Material): THREE.Mesh | null {
    if (!this.parts.length) return null;
    const geo = mergeGeometries(this.parts, false)!;
    geo.computeBoundingSphere();
    for (const p of this.parts) p.dispose();
    this.parts = [];
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

export const solidMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 });
export const metalMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.35, metalness: 0.65, emissive: '#3a2600', emissiveIntensity: 0.35 });
export const glowMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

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

export function buildMondoScene(d: OverworldData, group: THREE.Group, ow: Pick<OverworldScene, 'lamps' | 'smoke' | 'houses'>, flame: (color: string) => THREE.Mesh): MondoScene {
  const S = new Merge();
  const M = new Merge();
  const Gl = new Merge();
  const live: { x: number; z: number; r: number; fn: (t: number, dt: number) => void }[] = [];
  const addFlame = (x: number, y: number, z: number, color = '#ffb766') => {
    const f = flame(color);
    f.position.set(x, y, z);
    group.add(f);
    ow.lamps.push({ x, z, flame: f });
  };

  // ───────────────────────── Torre dell'Infinito ─────────────────────────
  {
    const T = new Merge();
    const TM = new Merge();
    const TG = new Merge();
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
      T.add(BOX, px, base + H1 / 2, pz, stoneD, { sx: 0.32, sy: H1, sz: 0.22, ry: a });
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
    T.add(CYL8, cx, y2 + 0.4 + H2 / 2, cz, '#ada593', { sx: R2, sy: H2, sz: R2, ry: Math.PI / 8 });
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
      T.add(BOX, x, 0.45, z, stoneD, { sx: 0.8, sy: 0.9, sz: 0.8 });
      TM.add(BOX, x, 0.92, z, gold, { sx: 0.84, sy: 0.06, sz: 0.84 });
      T.add(CYL6, x, 1.55, z, '#b8b0a0', { sx: 0.26, sy: 1.2, sz: 0.22 });
      T.add(BOX, x, 2.05, z, '#b8b0a0', { sx: 0.62, sy: 0.22, sz: 0.3 });
      T.add(ICO, x, 2.38, z, '#b8b0a0', { sx: 0.2, sy: 0.22, sz: 0.2 });
      TM.add(CONE8, x, 2.6, z, gold, { sx: 0.17, sy: 0.18, sz: 0.17 });
      T.add(BOX, x, 1.35, z + 0.32, '#cfc8b8', { sx: 0.07, sy: 1.5, sz: 0.04 });
      TM.add(BOX, x, 2.0, z + 0.32, gold, { sx: 0.32, sy: 0.06, sz: 0.06 });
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
    const runeGeo = new THREE.OctahedronGeometry(0.16, 0);
    runeGeo.scale(1, 1.6, 0.35);
    const runes = new THREE.InstancedMesh(runeGeo, new THREE.MeshBasicMaterial({ color: '#c9a2ff', toneMapped: false, transparent: true, opacity: 0.9 }), RUNES);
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
    const wood = '#7a5030';
    S.add(BOX, cxs, 0.45, czs, wood, { sx: st.w - 0.1, sy: 0.9, sz: st.h - 0.15 });
    S.add(BOX, cxs, 0.92, czs, '#9a6a3a', { sx: st.w + 0.05, sy: 0.06, sz: st.h });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.add(BOX, cxs + sx * (st.w / 2 - 0.06), 1.1, czs + sz * (st.h / 2 - 0.04), '#4a2e18', { sx: 0.08, sy: 2.2, sz: 0.08 });
    // tenda a strisce, inclinata verso il davanti (sud)
    const n = Math.round(st.w * 3);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * (st.w / n);
      S.add(BOX, x, 2.15, czs + 0.08, i % 2 ? st.color : '#efe4c8', { sx: st.w / n + 0.01, sy: 0.05, sz: st.h + 0.5, rx: 0.28 });
      S.add(CONE4, x, 1.86, czs + 0.42 + st.h / 2, i % 2 ? st.color : '#efe4c8', { sx: st.w / n / 1.3, sy: 0.18, sz: 0.04, rx: Math.PI, ry: Math.PI / 4 });
    }
    // merce sul banco
    for (let i = 0; i < st.w * 2; i++) {
      const gx = x0 + 0.25 + i * 0.5;
      const gz = czs + (i % 2 ? 0.12 : -0.1);
      switch (st.kind) {
        case 'frutta':
          S.add(BOX, gx, 1.03, gz, '#6a4a28', { sx: 0.38, sy: 0.16, sz: 0.3 });
          for (let k = 0; k < 3; k++) S.add(ICO, gx - 0.1 + k * 0.1, 1.15, gz, ['#c83a2a', '#e8b030', '#7ab83a'][(i + k) % 3], { sx: 0.07, sy: 0.07, sz: 0.07 });
          break;
        case 'dispensa':
          if (i % 2) S.add(CYL8, gx, 1.03, gz, '#e8c860', { sx: 0.16, sy: 0.12, sz: 0.16 });
          else S.add(DODE, gx, 1.06, gz, '#b89a6a', { sx: 0.15, sy: 0.17, sz: 0.13 });
          if (i === 1) S.add(CYL6, gx, 1.6, czs - st.h / 2 + 0.1, '#9a4a3a', { sx: 0.08, sy: 0.35, sz: 0.08 });
          break;
        case 'ambulante':
          S.add(CYL6, gx, 1.08, gz, ['#5a8ac8', '#c85a8a', '#8ac85a', '#e8d070'][i % 4], { sx: 0.06, sy: 0.24, sz: 0.06 });
          Gl.add(OCTA, gx, 1.25, gz, ['#9fe7ff', '#ffb0d0', '#c8ffa0', '#fff0a0'][i % 4], { sx: 0.04, sy: 0.05, sz: 0.04 });
          break;
        case 'mercatino':
          S.add(BOX, gx, 1.0, gz, ['#8a6a4a', '#6a7a8a', '#9a5a3a'][i % 3], { sx: 0.3, sy: 0.12, sz: 0.25, ry: i * 0.4 });
          if (i % 2) S.add(CYL6, gx, 1.12, gz, '#c9a24a', { sx: 0.08, sy: 0.08, sz: 0.08 });
          break;
      }
    }
    // lanterna appesa alla tenda
    Gl.add(OCTA, cxs, 1.75, czs + st.h / 2 + 0.25, '#ffcf6a', { sx: 0.07, sy: 0.1, sz: 0.07 });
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
        S.add(CYL6, x, 1.3, z, '#4a2e18', { sx: 0.07, sy: 2.6, sz: 0.07 });
        S.add(BOX, x + 0.3, 2.2, z, i % 2 ? '#d8283a' : '#2a6ad8', { sx: 0.6, sy: 0.8, sz: 0.05 });
        M.add(ICO, x, 2.65, z, '#e2b94e', { sx: 0.08, sy: 0.08, sz: 0.08 });
      });
      // arco a nord: due pali sui lati del varco e la trave con lo scudo
      const gate = fence.filter((f) => f.y < a.y && Math.abs(f.x - a.x) <= 2.5).sort((p, q) => p.y - q.y || Math.abs(p.x - a.x) - Math.abs(q.x - a.x));
      const left = gate.find((f) => f.x < a.x);
      const right = gate.find((f) => f.x > a.x);
      if (left && right) {
        const gy = Math.min(left.y, right.y) + 0.5;
        for (const f of [left, right]) S.add(BOX, f.x + 0.5, 1.4, gy, '#5a3a20', { sx: 0.22, sy: 2.8, sz: 0.22 });
        S.add(BOX, (left.x + right.x) / 2 + 0.5, 2.75, gy, '#6a4424', { sx: right.x - left.x + 0.8, sy: 0.24, sz: 0.28 });
        S.add(CYL8, (left.x + right.x) / 2 + 0.5, 2.75, gy + 0.16, '#8a1424', { sx: 0.32, sy: 0.05, sz: 0.32, rx: Math.PI / 2 });
        M.add(CYL8, (left.x + right.x) / 2 + 0.5, 2.75, gy + 0.19, '#e2b94e', { sx: 0.18, sy: 0.03, sz: 0.18, rx: Math.PI / 2 });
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
  const moonRunes = new Merge();
  for (let y = 1; y < d.h - 1; y++)
    for (let x = 1; x < d.w - 1; x++) {
      if (d.obj[y * d.w + x] !== O.MENHIR) continue;
      const nearC = cerchio && Math.hypot(x - cerchio.x, y - cerchio.y) < 5;
      const nearM = menL && Math.hypot(x - menL.x, y - menL.y) < 5;
      if (!nearC && !nearM) continue;
      const h = 1.8 + ((x * 7 + y * 3) % 5) * 0.18;
      const lean = (((x * 13 + y * 7) % 7) - 3) * 0.03;
      S.add(BOX, x + 0.5, h / 2, y + 0.5, nearC ? '#5a5a6e' : '#7a766a', { sx: 0.6, sy: h, sz: 0.45, rz: lean, ry: (x + y) * 0.7 });
      S.add(DODE, x + 0.5, h, y + 0.5, nearC ? '#5a5a6e' : '#7a766a', { sx: 0.32, sy: 0.25, sz: 0.25, rz: lean });
      if (nearC) {
        // la runa incisa che si accende d'argento
        const a = Math.atan2(cerchio!.y - y, cerchio!.x - x);
        moonRunes.add(OCTA, x + 0.5 + Math.cos(a) * 0.24, h * 0.6, y + 0.5 + Math.sin(a) * 0.24, '#d8e8ff', { sx: 0.08, sy: 0.18, sz: 0.04, ry: -a + Math.PI / 2 });
      } else S.add(new THREE.RingGeometry(0.1, 0.2, 6), x + 0.5, 0.03, y + 0.5, '#5a5a4a', { rx: -Math.PI / 2 });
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
    S.add(BOX, x, 0.45, z, '#5a3e26', { sx: 6.4, sy: 0.9, sz: 1.6, rz: 0.06 });
    S.add(CONE4, x + 3.6, 0.5, z, '#5a3e26', { sx: 0.9, sy: 1.4, sz: 0.8, rz: -Math.PI / 2, ry: Math.PI / 4 });
    for (let i = 0; i < 6; i++) S.add(BOX, x - 2.6 + i * 1.0, 1.0, z, '#3e2a18', { sx: 0.14, sy: 1.1, sz: 1.9, rx: i % 2 ? 0.1 : -0.1 });
    S.add(CYL6, x - 0.4, 1.8, z, '#4a3420', { sx: 0.13, sy: 2.6, sz: 0.13, rz: 0.4 });
    S.add(BOX, x - 1.1, 2.4, z + 0.05, '#d8ccb0', { sx: 1.1, sy: 0.9, sz: 0.03, rz: 0.4 });
    for (let i = 0; i < 6; i++) S.add(ICO, x - 3 + i * 1.2, 0.1, z + 1 + (i % 2) * 0.4, '#e8e0d0', { sx: 0.22, sy: 0.08, sz: 0.18 });
  }
  // il gigante di ghiaccio: inginocchiato, con la spada piantata davanti
  const gi = lm('gigante');
  if (gi) {
    const x = gi.x + 0.5;
    const z = gi.y - 1;
    const ice = '#9ad0f0';
    const iceD = '#6aa8d8';
    S.add(BOX, x, 0.5, z, iceD, { sx: 2.6, sy: 1.0, sz: 1.6 });
    S.add(DODE, x, 1.9, z - 0.1, ice, { sx: 1.1, sy: 1.3, sz: 0.8 });
    S.add(DODE, x, 3.25, z - 0.05, ice, { sx: 0.55, sy: 0.6, sz: 0.55 });
    for (const sx of [-1, 1]) S.add(BOX, x + sx * 1.15, 2.0, z + 0.25, iceD, { sx: 0.45, sy: 1.6, sz: 0.45, rx: -0.6, rz: sx * 0.2 });
    Gl.add(BOX, x, 1.8, z + 0.95, '#d8f4ff', { sx: 0.16, sy: 2.6, sz: 0.06 });
    Gl.add(BOX, x, 2.9, z + 0.95, '#d8f4ff', { sx: 0.8, sy: 0.14, sz: 0.1 });
    for (const sx of [-0.2, 0.2]) Gl.add(OCTA, x + sx, 3.35, z + 0.42, '#7af0ff', { sx: 0.07, sy: 0.05, sz: 0.03 });
    for (let i = 0; i < 7; i++) S.add(CONE8, x - 1.6 + i * 0.55, 0.35, z + 1.4 + (i % 2) * 0.3, ice, { sx: 0.18, sy: 0.7, sz: 0.18 });
  }
  // la rupe dei re: tre statue coronate che guardano la valle
  const rr = lm('rupe-re');
  if (rr) {
    for (const dx of [-3, 0, 3]) {
      const x = rr.x + dx + 0.5;
      const z = rr.y - (dx ? 1 : 2) + 0.5;
      const sc = dx ? 1 : 1.25;
      S.add(BOX, x, 0.35 * sc, z, '#4e4c56', { sx: 0.95 * sc, sy: 0.7 * sc, sz: 0.95 * sc });
      S.add(CYL6, x, 1.6 * sc, z, '#6a6874', { sx: 0.4 * sc, sy: 1.9 * sc, sz: 0.34 * sc });
      S.add(BOX, x, 2.5 * sc, z, '#6a6874', { sx: 0.95 * sc, sy: 0.3 * sc, sz: 0.4 * sc });
      S.add(ICO, x, 2.95 * sc, z, '#6a6874', { sx: 0.3 * sc, sy: 0.34 * sc, sz: 0.3 * sc });
      M.add(CYL8, x, 3.3 * sc, z, '#c9a24a', { sx: 0.26 * sc, sy: 0.16 * sc, sz: 0.26 * sc });
      for (let k = 0; k < 5; k++) M.add(CONE4, x + Math.cos((k / 5) * Math.PI * 2) * 0.22 * sc, 3.45 * sc, z + Math.sin((k / 5) * Math.PI * 2) * 0.22 * sc, '#c9a24a', { sx: 0.05 * sc, sy: 0.14 * sc, sz: 0.05 * sc });
      S.add(BOX, x, 1.6 * sc, z + 0.32 * sc, '#8a8894', { sx: 0.08, sy: 1.8 * sc, sz: 0.05 });
    }
  }
  // il mulino a vento in cima al colle: le pale girano piano
  const cvL = lm('colle-vento');
  if (cvL) {
    const x = cvL.x + 1;
    const z = cvL.y - 1;
    S.add(CYL8, x, 1.4, z, '#d8ccb0', { sx: 0.95, sy: 2.8, sz: 0.95 });
    S.add(CYL8, x, 0.1, z, '#7a766a', { sx: 1.05, sy: 0.2, sz: 1.05 });
    S.add(CONE8, x, 3.25, z, '#7a3a2a', { sx: 1.15, sy: 0.9, sz: 1.15 });
    S.add(BOX, x, 0.55, z + 0.92, '#4a2e18', { sx: 0.5, sy: 1.0, sz: 0.1 });
    Gl.add(BOX, x + 0.4, 2.0, z + 0.86, '#ffcf6a', { sx: 0.22, sy: 0.3, sz: 0.04, k: 0.8 });
    const sails = new THREE.Group();
    sails.position.set(x, 2.7, z + 1.05);
    const sm = new Merge();
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      sm.add(BOX, Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0, '#5a3a20', { sx: 2.0, sy: 0.08, sz: 0.06, rz: a });
      sm.add(BOX, Math.cos(a) * 1.15 - Math.sin(a) * 0.18, Math.sin(a) * 1.15 + Math.cos(a) * 0.18, 0.02, '#efe4c8', { sx: 1.5, sy: 0.32, sz: 0.02, rz: a });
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
    const cv = document.createElement('canvas');
    cv.width = 32;
    cv.height = 64;
    const g = cv.getContext('2d')!;
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 32; x++) {
        // fili d'acqua: chiari e radi su un velo azzurro trasparente
        const v = Math.sin(x * 1.7 + Math.sin(y * 0.3) * 2) * 0.5 + 0.5;
        const streak = v > 0.82 ? 1 : 0;
        const a = 0.18 + v * 0.22 + streak * 0.35;
        g.fillStyle = streak ? `rgba(225,240,255,${a})` : `rgba(${90 + v * 70},${150 + v * 60},${210 + v * 30},${a})`;
        g.fillRect(x, y, 1, 1);
      }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.NearestFilter;
    tex.repeat.set(3, 2);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.7, color: '#bcd8f0', depthWrite: false, side: THREE.DoubleSide });
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.6, 4, 4), mat);
    fall.position.set(cs.x + 0.5, 1.3, cs.y - 0.92);
    group.add(fall);
    const lip = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.5), mat);
    lip.rotation.x = -Math.PI / 2.6;
    lip.position.set(cs.x + 0.5, 2.62, cs.y - 1.1);
    group.add(lip);
    for (let i = 0; i < 6; i++) Gl.add(ICO, cs.x - 1.6 + i * 0.85, 0.06, cs.y - 0.55 + (i % 2) * 0.2, '#e8f6ff', { sx: 0.32, sy: 0.08, sz: 0.22 });
    const N = 20;
    const spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: '#e8f6ff', toneMapped: false, transparent: true, opacity: 0.8 }), N);
    spray.frustumCulled = false;
    group.add(spray);
    const dm = new THREE.Object3D();
    live.push({
      x: cs.x,
      z: cs.y,
      r: 26,
      fn: (t) => {
        tex.offset.y = (t * 1.6) % 1;
        for (let i = 0; i < N; i++) {
          const k = (t * 0.9 + i / N) % 1;
          dm.position.set(cs.x - 1.7 + ((i * 37) % 23) / 6.5, 0.1 + Math.sin(k * Math.PI) * 0.7, cs.y - 0.7 + k * 0.9);
          dm.scale.setScalar(1 - k * 0.7);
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
    S.add(BOX, cn.x + 0.5, 0.04, cn.y + 0.5, '#5a3a20', { sx: 0.95, sy: 0.08, sz: 0.95 });
    for (let i = 0; i < 4; i++) S.add(BOX, cn.x + 0.5, 0.09, cn.y + 0.14 + i * 0.24, '#4a2e18', { sx: 0.9, sy: 0.02, sz: 0.04 });
    M.add(new THREE.TorusGeometry(0.1, 0.025, 4, 8), cn.x + 0.5, 0.1, cn.y + 0.7, '#5a5a62', { rx: -Math.PI / 2 });
    Gl.add(BOX, cn.x + 0.5, 0.05, cn.y + 0.05, '#ffcf6a', { sx: 0.85, sy: 0.02, sz: 0.06 });
    for (const [dx, dz] of [[-2, -1], [2, 1], [-2, 1]]) S.add(CYL8, cn.x + 0.5 + dx, 0.3, cn.y + 0.5 + dz, '#6a4424', { sx: 0.3, sy: 0.6, sz: 0.3, rz: dx > 0 ? Math.PI / 2 : 0 });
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
    S.add(DODE, rd.x + 0.5, 0.2, rd.y - 1.5, '#5a6a4a', { sx: 0.6, sy: 0.35, sz: 0.5 });
    for (let i = 0; i < 5; i++) S.add(CONE8, rd.x - 1.5 + i * 0.7, 0.12, rd.y - 2 + (i % 2) * 0.5, '#b83a3a', { sx: 0.16, sy: 0.1, sz: 0.16 });
  }
  // il santuario sommerso: altare sull'isola, colonne spezzate che affiorano dall'acqua
  const sn = sec('santuario');
  if (sn) {
    S.add(BOX, sn.x + 0.5, 0.3, sn.y - 0.3, '#6a7a7a', { sx: 0.9, sy: 0.6, sz: 0.5 });
    Gl.add(OCTA, sn.x + 0.5, 0.75, sn.y - 0.3, '#5affc8', { sx: 0.1, sy: 0.16, sz: 0.1 });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.4;
      const r = k % 2 ? 2.6 : 1.6;
      const hh = k % 2 ? 0.5 : 1.0 + (k % 3) * 0.3;
      S.add(CYL8, sn.x + 0.5 + Math.cos(a) * r, hh / 2 - 0.1, sn.y + 0.5 + Math.sin(a) * r, '#7a8a86', { sx: 0.22, sy: hh, sz: 0.22 });
      if (k % 2 === 0) S.add(BOX, sn.x + 0.5 + Math.cos(a) * r, hh - 0.05, sn.y + 0.5 + Math.sin(a) * r, '#6a7a76', { sx: 0.5, sy: 0.12, sz: 0.5, ry: a });
    }
  }
  // la capanna dell'eremita: tronchi, tetto di paglia, il comignolo che fuma
  const er = sec('eremita');
  if (er) {
    const x = er.x + 0.5;
    const z = er.y - 2;
    S.add(BOX, x, 0.6, z, '#6a4424', { sx: 2.9, sy: 1.2, sz: 1.9 });
    for (let i = 0; i < 4; i++) S.add(CYL6, x, 0.15 + i * 0.3, z + 0.97, '#5a3a20', { sx: 0.12, sy: 2.95, sz: 0.12, rz: Math.PI / 2 });
    S.add(CONE4, x, 1.75, z, '#b8a060', { sx: 2.2, sy: 1.2, sz: 1.6, ry: Math.PI / 4 });
    S.add(BOX, x + 0.8, 2.0, z - 0.3, '#5a5650', { sx: 0.3, sy: 0.9, sz: 0.3 });
    S.add(BOX, x, 0.5, z + 0.96, '#2a1a10', { sx: 0.55, sy: 0.95, sz: 0.04 });
    Gl.add(BOX, x - 0.85, 0.75, z + 0.96, '#ffcf6a', { sx: 0.3, sy: 0.28, sz: 0.03 });
    ow.smoke.push({ x: x + 0.8, y: 2.5, z: z - 0.3, color: '#8a8580' });
  }
  // la pozza del miraggio: palme attorno all'acqua
  const mi = sec('pozza-miraggio');
  if (mi) {
    for (const [dx, dz] of [[-2.4, -1.5], [2, -2.2], [-1.6, 1.6], [1.4, 2.2]]) {
      const x = mi.x + 0.5 + dx;
      const z = mi.y - 0.5 + dz;
      for (let k = 0; k < 5; k++) S.add(CYL6, x + k * 0.08, 0.3 + k * 0.6, z, '#8a6a40', { sx: 0.11 - k * 0.008, sy: 0.62, sz: 0.11 - k * 0.008, rz: -0.12 });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        S.add(BOX, x + 0.4 + Math.cos(a) * 0.55, 3.0, z + Math.sin(a) * 0.55, '#3a7a2a', { sx: 1.1, sy: 0.04, sz: 0.28, ry: -a, rz: -0.35 });
      }
    }
  }

  for (const [m, mat] of [
    [S, solidMat()],
    [M, metalMat()],
    [Gl, glowMat()],
  ] as const) {
    const mesh = m.build(mat);
    if (mesh) group.add(mesh);
  }

  return {
    animate(t, dt, cx, cz) {
      for (const l of live) if (Math.abs(l.x - cx) < l.r && Math.abs(l.z - cz) < l.r) l.fn(t, dt);
    },
  };
}
