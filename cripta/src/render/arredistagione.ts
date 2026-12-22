import * as THREE from 'three';
import { G, O, VILLAGE, type OverworldData } from '../game/overworld';
import type { SeasonId, SeasonView } from '../game/calendar';
import type { Fogliame } from './fogliame';
import { caso, fattoMat, Forme, masso, ramo, tornito } from './forme';

/**
 * Le cose di stagione sparse nel verde del villaggio, sempre sulle stesse caselle: aiuole a
 * primavera, girasoli d'estate, mucchi di foglie in autunno, pupazzi e cumuli di neve d'inverno.
 * Spuntano uno alla volta mentre la stagione arriva e si ritirano quando se ne va. Non bloccano il
 * passo: un mucchio attraversato esplode in foglie, un pupazzo si sbriciola, e poi si rifanno.
 */

export type Arredo = 'aiuola' | 'girasoli' | 'foglie' | 'pupazzo' | 'cumulo';
const DI: Record<Arredo, SeasonId> = { aiuola: 'primavera', girasoli: 'estate', foglie: 'autunno', pupazzo: 'inverno', cumulo: 'inverno' };
/** quanto ci mette a rifarsi, e solo se nessuno guarda da vicino */
const RIFATTO = 25;

/** Caselle d'erba libere, lontane da strade, case, lampioni e gente: sempre le stesse. */
export function postiStagione(d: OverworldData, n = 54): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const g = (x: number, y: number) => d.ground[y * d.w + x];
  const o = (x: number, y: number) => d.obj[y * d.w + x];
  const tw = d.watchtower;
  const orto = d.orto;
  const libera = (x: number, y: number) => {
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        if (g(x + dx, y + dy) !== G.ERBA) return false;
        const k = o(x + dx, y + dy);
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1 ? k !== O.NULLA : k !== O.NULLA && k < O.DECOR) return false;
      }
    if (d.lamps.some((l) => Math.hypot(l.x - x, l.y - y) < 2)) return false;
    if (d.npcs.some((l) => Math.hypot(l.x - x, l.y - y) < 2.5)) return false;
    if (tw && x > tw.stairX - 3 && x < tw.x0 + 10 && y > tw.y0 - 3 && y < tw.y0 + 10) return false;
    if (orto && x > orto.x0 - 3 && x < orto.x0 + 16 && y > orto.y0 - 3 && y < orto.y0 + 11) return false;
    // qui sta la stalla (blocco cavalcature)
    if (x > 233 && x < 252 && y > 207 && y < 221) return false;
    // il cimitero della cappella e i recinti restano com'erano
    return true;
  };
  for (let k = 0; k < 6000 && out.length < n; k++) {
    // a spirale dal centro, con un po' di caso: i più vicini alla piazza per primi
    const r = 12 + (k / 6000) * 28;
    const a = k * 2.39996;
    const x = Math.round(VILLAGE.x + Math.cos(a) * r);
    const y = Math.round(VILLAGE.y + Math.sin(a) * r);
    if (x < 3 || y < 3 || x >= d.w - 3 || y >= d.h - 3 || !libera(x, y)) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.y - y) < 4.2)) continue;
    out.push({ x, y });
  }
  return out;
}

const RAME = ['#d8541e', '#e8901e', '#c0301e', '#e8b82a', '#a8401a', '#8a5a1e'];

function losanga(l: number, w: number): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  // due facce: si vede da sopra e da sotto
  const a = [0, 0, -l / 2], b = [0, 0, l / 2], c = [-w / 2, 0.03, 0], e = [w / 2, 0.03, 0];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...c, ...b, ...a, ...b, ...e, ...a, ...b, ...c, ...a, ...e, ...b], 3));
  g.computeVertexNormals();
  return g;
}

function costruisci(k: Arredo): THREE.BufferGeometry {
  const f = new Forme();
  if (k === 'aiuola') {
    // tulipani e margherite in un cerchio di foglie
    const col = ['#ff6a9a', '#ffd84a', '#ffffff', '#c878f0', '#ff8a4a', '#ff9ad0'];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, r = 0.14 + Math.sqrt(i / 11) * 0.62;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = 0.24 + caso(i, 3) * 0.16;
      f.pezzo(ramo([[0, 0, 0], [0.02, h * 0.6, 0.01], [0.01, h, 0]], [0.022, 0.018, 0.014], 4), x, 0, z, '#4c9a3a');
      for (const s of [0, 2.2]) f.pezzo(losanga(0.3, 0.09), x + Math.cos(a + s) * 0.08, 0.1, z + Math.sin(a + s) * 0.08, '#5cb046', { ry: -a - s, rx: -0.6 });
      const c = col[i % col.length];
      if (i % 3 === 2) {
        for (let p = 0; p < 6; p++) f.pezzo(losanga(0.16, 0.075), x + Math.cos(p * 1.047) * 0.085, h + 0.01, z + Math.sin(p * 1.047) * 0.085, '#ffffff', { ry: -p * 1.047 + Math.PI / 2 });
        f.pezzo(tornito([[0.045, 0], [0.04, 0.03], [0, 0.045]], 6), x, h, z, '#ffc21a');
      } else f.pezzo(tornito([[0.02, 0], [0.075, 0.04], [0.085, 0.1], [0.055, 0.17], [0.03, 0.15], [0, 0.1]], 6), x, h - 0.01, z, c, { p: { giu: 0.75, su: 1.2 } });
    }
  } else if (k === 'girasoli') {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + 0.4, r = i ? 0.42 : 0.05;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = 0.95 + caso(i, 9) * 0.5;
      f.pezzo(ramo([[0, 0, 0], [0.04, h * 0.5, 0.02], [0, h * 0.95, 0.03], [0, h, 0.1]], [0.045, 0.038, 0.032, 0.026], 5), x, 0, z, '#5a9a34');
      for (const [y, s] of [[0.35, 0], [0.55, 2.4], [0.72, 4.3]] as const) f.pezzo(losanga(0.42, 0.22), x + Math.cos(s + i) * 0.2, h * y, z + Math.sin(s + i) * 0.2, '#6cb03c', { ry: -(s + i) + Math.PI / 2, rx: 0.25 });
      // la testa guarda la camera, un po' in su
      const testa = new Forme();
      for (let p = 0; p < 13; p++) testa.pezzo(losanga(0.26, 0.1), Math.cos((p / 13) * 6.283) * 0.23, 0, Math.sin((p / 13) * 6.283) * 0.23, p % 2 ? '#ffc81a' : '#ffa81a', { ry: -(p / 13) * 6.283 + Math.PI / 2 });
      testa.pezzo(tornito([[0.165, -0.03], [0.17, 0.02], [0.1, 0.055], [0, 0.045]], 10), 0, 0, 0, '#6a3a18');
      testa.pezzo(tornito([[0.09, 0], [0.07, 0.03], [0, 0.03]], 8), 0, 0.045, 0, '#8a5420');
      for (const g of testa.parts) {
        g.rotateX(0.85 + caso(i, 2) * 0.3);
        g.rotateY((caso(i, 5) - 0.5) * 0.8);
        g.translate(x, h + 0.02, z + 0.12);
        f.parts.push(g);
      }
    }
  } else if (k === 'foglie') {
    f.pezzo(masso(5, 0.72, 0.3, 0.66, 18), 0, 0.02, 0, '#a85a1e', { p: { giu: 0.6, su: 1.1 } });
    for (let i = 0; i < 64; i++) {
      const a = i * 2.4, r = Math.sqrt((i + 0.5) / 64) * 0.98;
      const y = 0.31 * Math.sqrt(Math.max(0, 1 - (r / 0.8) ** 2)) + 0.03;
      f.pezzo(losanga(0.27, 0.17), Math.cos(a) * r, y, Math.sin(a) * r, RAME[i % RAME.length], { ry: i * 1.7, rx: Math.sin(a) * r * 0.7 + (caso(i, 1) - 0.5) * 0.7, rz: -Math.cos(a) * r * 0.7 + (caso(i, 2) - 0.5) * 0.7, k: 0.85 + caso(i, 7) * 0.4 });
    }
  } else if (k === 'pupazzo') {
    const N = '#e8f0fa';
    const o = { p: { giu: 0.72, su: 1.06 } };
    f.pezzo(masso(2, 0.42, 0.36, 0.42, 26), 0, 0.3, 0, N, o);
    f.pezzo(masso(7, 0.31, 0.28, 0.31, 24), 0.01, 0.78, 0, N, o);
    f.pezzo(masso(11, 0.23, 0.22, 0.23, 24), 0, 1.16, 0.01, N, o);
    // occhi, bottoni, carota, sciarpa col lembo che pende, braccia di rametti, cappellaccio
    for (const x of [-0.08, 0.08]) f.pezzo(masso(3, 0.03, 0.035, 0.025, 8), x, 1.21, 0.205, '#1a1a22');
    for (const y of [0.7, 0.86]) f.pezzo(masso(4, 0.03, 0.03, 0.025, 8), 0, y, 0.295, '#1a1a22');
    f.pezzo(ramo([[0, 0, 0], [0.01, 0, 0.12], [0, 0.01, 0.24]], [0.042, 0.028, 0.006], 6), 0, 1.13, 0.2, '#ff7a1a');
    f.pezzo(tornito([[0.19, -0.05], [0.255, -0.03], [0.26, 0.03], [0.19, 0.06]], 10), 0, 0.99, 0, '#c8302e');
    f.pezzo(ramo([[0, 0, 0], [0.05, -0.14, 0.06], [0.06, -0.3, 0.05]], [0.055, 0.06, 0.05], 5), 0.12, 0.98, 0.2, '#c8302e');
    for (const s of [-1, 1]) {
      f.pezzo(ramo([[0, 0, 0], [s * 0.24, 0.1, 0.03], [s * 0.42, 0.26, 0.04]], [0.026, 0.02, 0.012], 4), s * 0.26, 0.84, 0, '#5a3e24');
      f.pezzo(ramo([[0, 0, 0], [s * 0.1, 0.02, 0.05]], [0.013, 0.008], 3), s * 0.56, 0.98, 0.03, '#5a3e24');
    }
    f.pezzo(tornito([[0, 0], [0.27, 0], [0.28, 0.025], [0.17, 0.045], [0.155, 0.2], [0.1, 0.23], [0, 0.23]], 10), 0, 1.32, 0, '#3a3040', { rz: 0.12 });
    f.pezzo(tornito([[0.168, 0.05], [0.175, 0.06], [0.165, 0.1]], 10), 0, 1.32, 0, '#d8a83a', { rz: 0.12 });
  } else {
    f.pezzo(masso(8, 0.66, 0.2, 0.5, 16), 0, 0.02, 0, '#e4ecf8', { p: { giu: 0.75, su: 1.05 } });
    f.pezzo(masso(9, 0.36, 0.2, 0.32, 14), 0.38, 0.05, 0.2, '#e4ecf8', { p: { giu: 0.75, su: 1.05 } });
    f.pezzo(masso(6, 0.2, 0.11, 0.18, 12), -0.6, 0.02, 0.24, '#e4ecf8', { p: { giu: 0.75, su: 1.05 } });
  }
  return f.fondi()!;
}

interface Uno {
  k: Arredo;
  /** posto nella sua mesh */
  i: number;
  x: number;
  z: number;
  s: number;
  ry: number;
  /** 0-1: quanto è spuntato, quanto è rotto */
  su: number;
  rotto: number;
  ritardo: number;
  m: THREE.Matrix4;
}

const TIPI: Arredo[] = ['aiuola', 'girasoli', 'foglie', 'pupazzo', 'cumulo'];

export class ArrediStagione {
  group = new THREE.Group();
  private mesh = new Map<Arredo, THREE.InstancedMesh>();
  private uno: Uno[] = [];
  private o = new THREE.Object3D();
  private first = true;
  private px = 1e9;
  private pz = 1e9;
  private ultima = '';
  /** l'eroe ci è passato dentro (per il suono) */
  onScossa: ((k: Arredo) => void) | null = null;

  constructor(private foglie: Fogliame) {}

  posa(d: OverworldData) {
    this.group.clear();
    this.uno = [];
    const posti = postiStagione(d);
    posti.forEach((p, i) => {
      const r = caso(p.x, p.y);
      const base = { x: p.x + 0.5, z: p.y + 0.5, ry: (r - 0.5) * 0.9, su: 0, rotto: 0, ritardo: caso(p.y, p.x) };
      const M = () => new THREE.Matrix4();
      if (i % 3 !== 2) this.uno.push({ ...base, m: M(), k: 'aiuola', i: 0, s: 0.95 + r * 0.3 });
      if (i % 3 !== 1) this.uno.push({ ...base, m: M(), k: 'girasoli', i: 0, s: 0.95 + r * 0.25 });
      if (i % 4 !== 3) this.uno.push({ ...base, m: M(), k: 'foglie', i: 0, s: 0.95 + r * 0.45, ry: r * 6 });
      if (i % 5 === 1) this.uno.push({ ...base, m: M(), k: 'pupazzo', i: 0, s: 1 + r * 0.25 });
      else if (i % 5 !== 3) this.uno.push({ ...base, m: M(), k: 'cumulo', i: 0, s: 0.9 + r * 0.6, ry: r * 6 });
    });
    const mat = this.mat();
    for (const k of TIPI) {
      const l = this.uno.filter((u) => u.k === k);
      l.forEach((u, i) => (u.i = i));
      const m = new THREE.InstancedMesh(this.geo(k), mat, Math.max(1, l.length));
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.visible = false;
      this.mesh.set(k, m);
      this.group.add(m);
    }
    this.first = true;
  }

  private _mat: THREE.MeshStandardMaterial | null = null;
  private mat() {
    if (!this._mat) {
      this._mat = fattoMat({ side: THREE.DoubleSide });
      this._mat.userData.steady = true;
    }
    return this._mat;
  }
  private geos = new Map<Arredo, THREE.BufferGeometry>();
  private geo(k: Arredo) {
    let g = this.geos.get(k);
    if (!g) this.geos.set(k, (g = costruisci(k)));
    return g;
  }

  frame(v: SeasonView, neve: number, dt: number, hx: number, hz: number, t: number) {
    // lontano dal villaggio non si disegna niente
    const vicino = Math.hypot(hx - VILLAGE.x, hz - VILLAGE.y) < 64;
    this.group.visible = vicino;
    if (!vicino) {
      this.ultima = '';
      return;
    }
    const chiave = `${v.from}${v.season}${v.k.toFixed(3)}${neve.toFixed(2)}`;
    const fermo = chiave === this.ultima && !this.first;
    this.ultima = chiave;
    const sporche = new Set<Arredo>();
    for (const u of this.uno) {
      const S = DI[u.k];
      const w = v.season === S ? (v.from === S ? 1 : v.k) : v.from === S ? 1 - v.k : 0;
      const want = Math.max(0, Math.min(1, w * 1.8 - u.ritardo * 0.8));
      const dd = Math.abs(u.x - hx) + Math.abs(u.z - hz);
      const near = dd < 22;
      if (u.rotto > 0 && (dd > 14 || u.rotto > 1)) u.rotto = Math.max(0, u.rotto - dt / RIFATTO);
      if (near && want > 0.5 && !u.rotto && Math.hypot(u.x - hx, u.z - hz) < (u.k === 'aiuola' || u.k === 'girasoli' ? 0.5 : 0.8)) {
        if (u.k === 'foglie') this.foglie.sbuffo(u.x, u.z, 38, 'foglie');
        else if (u.k === 'aiuola') this.foglie.sbuffo(u.x, u.z, 8, 'petali');
        else if (u.k !== 'girasoli') this.foglie.sbuffo(u.x, u.z, u.k === 'pupazzo' ? 26 : 14, 'neve');
        u.rotto = u.k === 'aiuola' || u.k === 'girasoli' ? 0.08 : 1.35;
        this.onScossa?.(u.k);
      }
      const prima = u.su;
      u.su = this.first ? want : u.su + (want - u.su) * Math.min(1, dt * 2.5);
      const vento = near && (u.k === 'girasoli' || u.k === 'aiuola') && u.su > 0.02;
      if (fermo && !vento && Math.abs(prima - u.su) < 0.0005 && !u.rotto) continue;
      sporche.add(u.k);
      const o = this.o;
      const e = u.su;
      // spunta con un piccolo rimbalzo; rotto: si schiaccia e si allarga
      const su = e < 1 ? e * (1 + Math.sin(e * Math.PI) * 0.22) : 1;
      const r = Math.min(1, u.rotto);
      const morbido = u.k === 'aiuola' || u.k === 'girasoli';
      const giu = morbido ? 1 - Math.sin(Math.min(1, u.rotto / 0.08) * Math.PI) * 0.25 : 1 - r * 0.76;
      const largo = morbido ? 1 : 1 + r * 0.3;
      o.position.set(u.x, 0, u.z);
      o.rotation.set(vento ? Math.sin(t * 1.3 + u.x) * 0.05 : 0, u.ry, vento ? Math.sin(t * 1.7 + u.z) * 0.06 : 0);
      o.scale.set(Math.max(0.0001, u.s * su * largo), Math.max(0.0001, u.s * su * giu), Math.max(0.0001, u.s * su * largo));
      o.updateMatrix();
      u.m.copy(o.matrix);
    }
    // si disegnano solo quelle attorno all'eroe (le altre non si vedono e peserebbero lo stesso)
    const mosso = Math.hypot(hx - this.px, hz - this.pz) > 2 || this.first;
    if (mosso) {
      this.px = hx;
      this.pz = hz;
    }
    for (const k of TIPI) {
      const m = this.mesh.get(k)!;
      m.visible = v.season === DI[k] || v.from === DI[k];
      if (!m.visible || (!mosso && !sporche.has(k))) continue;
      let n = 0;
      for (const u of this.uno) if (u.k === k && u.su > 0.01 && Math.abs(u.x - this.px) < 23 && Math.abs(u.z - this.pz) < 19) m.setMatrixAt(n++, u.m);
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    this.first = false;
  }

  warmObjects(): THREE.Object3D[] {
    const w = new THREE.InstancedMesh(this.geo('cumulo'), this.mat(), 1);
    w.setMatrixAt(0, new THREE.Matrix4());
    w.castShadow = w.receiveShadow = true;
    return [w];
  }
}
