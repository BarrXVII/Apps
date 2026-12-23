import * as T from 'three';
import { Geo, MAT } from './geo';
import type { Nemico, Tipo } from './data';

const NEVE = 0xeef6ff, FERRO = 0x3a4150, SCURO = 0x232935, OTTONE = 0xd9a441, ROSSO = 0xb93a2e, LUME = 0xffc76a, LEGNO = 0x7a4f33, PELLE = 0xe8b48c;
export interface Rig { root: T.Group; parti: Record<string, T.Object3D>; mat: T.MeshLambertMaterial }
const nodo = (p: T.Object3D, x: number, y: number, z: number, ...figli: T.Object3D[]) => { const g = new T.Group(); g.position.set(x, y, z); if (figli.length) g.add(...figli); p.add(g); return g; };

function carrello(g: Geo, lung: number, c: number) {
  g.box(lung, 0.35, 1.9, SCURO, 0, 0.85, 0);
  g.box(lung - 0.3, 0.14, 2.35, c, 0, 1.08, 0);
  for (const x of [-lung / 2 - 0.2, lung / 2 + 0.2]) g.box(0.5, 0.14, 0.24, FERRO, x, 0.85, 0);
  for (const z of [-0.92, 0.92]) for (const x of [-lung * 0.3, lung * 0.3]) g.box(1.7, 0.22, 0.16, FERRO, x, 0.62, z);
}
function ruota(r: number) {
  const g = new Geo().cil(r, r, 0.16, 10, 0x4c5566, 0, 0, 0, { rx: Math.PI / 2, ombra: 0.1 }).cil(r * 0.45, r * 0.45, 0.22, 6, OTTONE, 0, 0, 0, { rx: Math.PI / 2 });
  for (let i = 0; i < 3; i++) g.box(r * 1.7, 0.09, 0.2, 0x6c7688, 0, 0, 0, { rz: i * Math.PI / 3 });
  return g.mesh(MAT, false);
}
/** Cassone di base: pareti con montanti, finestre accese, tetto con la neve. */
function cassa(g: Geo, c: number, tetto: number, alt = 1.55, finestre = 3) {
  carrello(g, 4.3, tetto);
  g.box(4.1, alt, 2.15, c, 0, 1.15 + alt / 2, 0);
  g.box(4.14, 0.2, 2.2, tetto, 0, 1.5, 0);
  for (let i = 0; i <= 4; i++) for (const z of [-1.1, 1.1]) g.box(0.12, alt, 0.08, tetto, -2 + i, 1.15 + alt / 2, z);
  if (finestre) for (let i = 0; i < finestre; i++) for (const z of [-1.09, 1.09]) { const x = (i - (finestre - 1) / 2) * (finestre === 3 ? 1 : 1.9) + (finestre === 3 ? 0 : 0); g.box(0.6, 0.6, 0.06, LUME, x + (finestre === 3 ? 0 : 0.05), 2.05, z, { luce: true }); g.box(0.72, 0.09, 0.14, tetto, x, 1.7, z); }
  g.box(4.35, 0.18, 2.45, tetto, 0, 1.2 + alt, 0);
}
const neveTetto = (g: Geo, y: number) => { g.box(1.5, 0.16, 2.3, NEVE, -1.45, y, 0, { ruv: 0.18, st: 0.85, ombra: 0.08 }).box(0.9, 0.13, 1.2, NEVE, 1.6, y - 0.01, 0.55, { ruv: 0.16, st: 0.8, ombra: 0.08 }); };

export function vagone(k: Tipo, lv: number): Rig {
  const mat = MAT.clone(), root = new T.Group(), parti: Record<string, T.Object3D> = {}, g = new Geo();
  const oro = lv >= 3 ? OTTONE : lv === 2 ? 0x9fb2c4 : FERRO;
  if (k === 'loco') {
    carrello(g, 4.6, ROSSO);
    g.cil(0.95, 0.95, 3.2, 10, 0x2d3646, 0.75, 2.1, 0, { rz: Math.PI / 2, ombra: 0.45 });
    for (const x of [-0.4, 0.5, 1.4, 2.2]) g.cil(1, 1, 0.13, 10, OTTONE, x, 2.1, 0, { rz: Math.PI / 2, ombra: 0.35 });
    g.cil(0.8, 0.95, 0.3, 10, ROSSO, 2.5, 2.1, 0, { rz: -Math.PI / 2 });
    g.cil(0.34, 0.34, 0.18, 8, OTTONE, 2.72, 2.35, 0, { rz: Math.PI / 2 }).cil(0.27, 0.27, 0.2, 8, 0xfff2c0, 2.76, 2.35, 0, { rz: Math.PI / 2, luce: true });
    g.cil(0.3, 0.24, 0.9, 8, SCURO, 1.8, 3.35, 0).cil(0.5, 0.32, 0.4, 8, ROSSO, 1.8, 3.9, 0);
    g.cil(0.32, 0.36, 0.45, 8, OTTONE, 0.6, 3.2, 0).ico(0.32, OTTONE, 0.6, 3.42, 0, {}, 1);
    g.cil(0.1, 0.1, 0.5, 6, OTTONE, -0.1, 3.25, 0.3);
    g.box(1.75, 2.1, 2.2, ROSSO, -1.4, 2.2, 0).box(2.15, 0.2, 2.6, SCURO, -1.4, 3.33, 0).box(1.7, 0.17, 2.3, NEVE, -1.5, 3.48, 0, { ruv: 0.16, st: 0.85, ombra: 0.08 });
    for (const z of [-1.12, 1.12]) { g.box(0.95, 0.75, 0.06, LUME, -1.4, 2.65, z, { luce: true }).box(0.08, 0.78, 0.1, SCURO, -1.4, 2.65, z).box(1.5, 0.1, 0.1, OTTONE, -1.4, 2.12, z); }
    // spazzaneve
    for (const z of [-1, 1]) g.box(1.35, 1.05, 0.14, OTTONE, 2.95, 0.72, z * 0.48, { ry: z * 0.72, rz: 0.1 }).box(1.36, 0.2, 0.16, ROSSO, 2.96, 1.12, z * 0.5, { ry: z * 0.72, rz: 0.1 });
    for (const z of [-0.75, 0.75]) g.cil(0.09, 0.09, 2.4, 5, OTTONE, 0.8, 2.75, z * 1.15, { rz: Math.PI / 2 });
  } else {
    const tinte: Record<string, [number, number]> = { cannone: [0x4c6274, 0x2f3b49], mitra: [0x7b8450, 0x474d31], fiamma: [0xa8502f, 0x52302a], tesla: [0x4a4f86, 0x2c2f55], arpione: [0x3f7d80, 0x24494e], serra: [0x5f8f58, 0x35543a], cura: [0xe6dfcf, 0xb8433a] };
    const [c, t] = tinte[k];
    if (k === 'serra') {
      carrello(g, 4.3, t); g.box(4.1, 0.7, 2.15, LEGNO, 0, 1.5, 0);
      for (let i = 0; i <= 4; i++) { const x = -2 + i; for (const z of [-1, 1]) g.box(0.1, 1.25, 0.1, 0xdfe8e4, x, 2.4, z * 1.03).box(0.1, 1.3, 0.1, 0xdfe8e4, x, 3.32, z * 0.53, { rx: -z * 0.95 }); }
      g.box(4.2, 0.12, 0.14, 0xdfe8e4, 0, 3.68, 0); for (const z of [-1.03, 1.03]) g.box(4.2, 0.1, 0.12, 0xdfe8e4, 0, 3.02, z);
      const f = [0x4fae52, 0x7cc65a, 0x2f8a4c];
      for (let i = 0; i < 11; i++) { const x = -1.8 + i * 0.36, z = (i % 3 - 1) * 0.6; g.ico(0.36 + (i % 4) * 0.07, f[i % 3], x, 2.1 + (i % 3) * 0.3, z, { ruv: 0.15 }); if (i % 2) g.ico(0.13, i % 4 === 1 ? 0xff6b4a : 0xffd84f, x + 0.1, 2.55 + (i % 3) * 0.28, z + 0.2, { luce: true }); }
      const vetro = new T.Mesh(new T.CylinderGeometry(1.32, 1.32, 4.1, 5, 1, true, 0, Math.PI), new T.MeshLambertMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }));
      vetro.rotation.set(0, 0, Math.PI / 2); vetro.position.y = 2.35; root.add(vetro);
    } else {
      cassa(g, c, t, 1.55, k === 'cura' ? 2 : 3);
      if (k === 'cura') { neveTetto(g, 2.9); for (const z of [-1.12, 1.12]) g.box(0.24, 0.8, 0.06, 0xd8412f, 0, 2.1, z).box(0.8, 0.24, 0.06, 0xd8412f, 0, 2.1, z);
        g.box(1.3, 0.5, 1.3, 0xb8433a, 0.6, 3.05, 0).ico(0.36, 0xff7a66, 0.6, 3.45, 0, { luce: true }).cil(0.13, 0.16, 0.7, 6, SCURO, -0.9, 3.2, -0.6); }
      else {
        g.box(0.8, 0.14, 0.7, NEVE, -1.65, 2.9, 0.6, { ruv: 0.14, st: 0.8, ombra: 0.08 }).box(0.7, 0.12, 0.8, NEVE, 1.6, 2.9, -0.6, { ruv: 0.14, st: 0.8, ombra: 0.08 });
        g.cil(0.95, 1.05, 0.22, 10, t, 0, 2.95, 0);
        if (k === 'mitra') for (const z of [-0.7, 0.7]) g.box(1, 0.35, 0.4, 0x9c8a4d, -1.4, 3, z * 0.3).box(1.4, 0.3, 0.1, 0x9c8a4d, 0, 3.05, z * 1.5);
        if (k === 'fiamma') for (const x of [-1.5, 1.5]) g.cil(0.42, 0.42, 0.9, 8, 0xd9702e, x, 3.25, 0).cil(0.44, 0.44, 0.12, 8, SCURO, x, 3.3, 0).ico(0.38, 0xd9702e, x, 3.72, 0, { sy: 0.5 });
      }
    }
    if (lv > 1) for (const z of [-1.14, 1.14]) { g.box(4.2, 0.14, 0.1, oro, 0, 1.32, z, { ombra: 0 }); if (lv > 2) for (const x of [-1.5, -0.5, 0.5, 1.5]) g.ico(0.12, oro, x, 1.32, z * 1.03); }
  }
  root.add(g.mesh(mat));
  // torrette: 'torre' gira sull'asse y, 'canna' rincula lungo x
  const torre = new Geo(), canna = new Geo(); let ha = true;
  if (k === 'cannone') { torre.cil(0.55, 0.8, 0.6, 8, 0x5d7488, 0, 0.3, 0).box(1.1, 0.75, 1.2, 0x5d7488, -0.1, 0.75, 0, { st: 0.75 }).ico(0.16, 0xff7b3a, -0.2, 1.2, 0, { luce: true }); canna.cil(0.24, 0.32, 2, 8, SCURO, 1.2, 0, 0, { rz: -Math.PI / 2 }).cil(0.36, 0.36, 0.35, 8, oro, 2.1, 0, 0, { rz: Math.PI / 2 }).cil(0.35, 0.35, 0.2, 8, OTTONE, 0.6, 0, 0, { rz: Math.PI / 2 }); }
  else if (k === 'mitra') { torre.cil(0.4, 0.6, 0.6, 7, 0x5d663c, 0, 0.3, 0).box(0.8, 0.5, 0.8, 0x7b8450, -0.1, 0.75, 0); for (const z of [-0.65, 0.65]) torre.box(0.14, 0.9, 0.55, 0x5d663c, 0.35, 0.8, z, { ry: -z * 0.3 }); for (let i = 0; i < 5; i++) canna.cil(0.07, 0.07, 1.6, 5, SCURO, 1.05, Math.sin(i * 1.257) * 0.17, Math.cos(i * 1.257) * 0.17, { rz: Math.PI / 2 }); canna.cil(0.3, 0.3, 0.16, 8, oro, 0.7, 0, 0, { rz: Math.PI / 2 }).cil(0.28, 0.28, 0.12, 8, oro, 1.5, 0, 0, { rz: Math.PI / 2 }); }
  else if (k === 'fiamma') { torre.cil(0.45, 0.65, 0.55, 7, SCURO, 0, 0.28, 0).ico(0.5, 0xa8502f, 0, 0.75, 0); canna.cil(0.18, 0.18, 1.2, 7, SCURO, 0.75, 0, 0, { rz: Math.PI / 2 }).cil(0.36, 0.2, 0.5, 7, oro, 1.5, 0, 0, { rz: -Math.PI / 2 }).ico(0.15, 0xffa23a, 1.72, 0, 0, { luce: true }); }
  else if (k === 'tesla') { torre.cil(0.22, 0.5, 1.2, 7, 0x3a3e6d, 0, 0.6, 0); for (let i = 0; i < 4; i++) torre.cil(0.55 - i * 0.09, 0.55 - i * 0.09, 0.09, 9, 0xe08a4a, 0, 0.35 + i * 0.25, 0); torre.ico(0.42, 0x9fe8ff, 0, 1.55, 0, { luce: true }); for (let i = 0; i < 3; i++) torre.box(0.07, 0.8, 0.07, oro, Math.cos(i * 2.09) * 0.55, 1.45, Math.sin(i * 2.09) * 0.55, { rz: -Math.cos(i * 2.09) * 0.3, rx: Math.sin(i * 2.09) * 0.3 }); }
  else if (k === 'arpione') { torre.cil(0.4, 0.65, 0.6, 6, 0x2e6064, 0, 0.3, 0).box(1.3, 0.3, 0.4, LEGNO, 0.1, 0.72, 0); for (const z of [-1, 1]) canna.box(0.16, 0.16, 1.2, oro, 0.55 - 0.1, 0, z * 0.6, { ry: z * 0.45 }); canna.cil(0.06, 0.06, 2, 5, 0xcfd8df, 0.7, 0.08, 0, { rz: Math.PI / 2 }).cono(0.2, 0.55, 4, 0xe8f3fa, 1.9, 0.08, 0, { rz: -Math.PI / 2 }); }
  else ha = false;
  if (ha) { const n = nodo(root, 0, 3, 0, torre.mesh(mat)); parti.torre = n; parti.canna = nodo(n, 0, k === 'tesla' ? 1.5 : 0.8, 0, ...(canna.s.length ? [canna.mesh(mat)] : [])); }
  const ruote: T.Object3D[] = []; const xs = k === 'loco' ? [-1.5, -0.35, 0.8, 2] : [-1.75, -0.85, 0.85, 1.75];
  for (const x of xs) for (const z of [-0.95, 0.95]) { const r = k === 'loco' && x < 1.5 ? 0.55 : 0.4, m = ruota(r); m.position.set(x, r + 0.08, z); root.add(m); ruote.push(m); }
  if (k === 'loco') for (const z of [-1.1, 1.1]) { const b = new Geo().box(2.6, 0.13, 0.1, 0xc7ced8).mesh(MAT, false); b.position.set(-0.35, 0.6, z); root.add(b); parti['biella' + (z > 0 ? 1 : 0)] = b; }
  root.userData.ruote = ruote;
  return { root, parti, mat };
}

export function capotreno(): Rig {
  const mat = MAT.clone(), root = new T.Group(), c = new Group2(root); const parti: Record<string, T.Object3D> = {};
  const corpo = nodo(c.g, 0, 0.55, 0, new Geo().box(0.42, 0.62, 0.6, 0x24507a, 0, 0.3, 0, { st: 0.82 }).box(0.45, 0.1, 0.62, 0x5a3a26, 0, 0.12, 0).box(0.5, 0.17, 0.62, 0xd8412f, 0, 0.64, 0).box(0.06, 0.34, 0.06, OTTONE, 0.2, 0.34, 0).mesh(mat));
  parti.corpo = corpo;
  parti.testa = nodo(corpo, 0, 0.72, 0, new Geo().ico(0.31, PELLE, 0, 0.24, 0, { ombra: 0.15 }, 1).cil(0.36, 0.33, 0.2, 8, 0x1d2c44, 0, 0.5, 0).box(0.3, 0.06, 0.5, 0x10192a, 0.32, 0.42, 0).box(0.05, 0.12, 0.16, OTTONE, 0.35, 0.52, 0).box(0.05, 0.08, 0.07, 0x1a1512, 0.29, 0.27, 0.12).box(0.05, 0.08, 0.07, 0x1a1512, 0.29, 0.27, -0.12).box(0.12, 0.07, 0.34, 0xf2efe8, 0.29, 0.13, 0).mesh(mat));
  parti.sciarpa = nodo(corpo, -0.22, 0.62, 0, new Geo().box(0.75, 0.05, 0.22, 0xd8412f, -0.38, 0, 0, { ruv: 0.05 }).box(0.3, 0.055, 0.23, 0xf3e6cc, -0.62, 0, 0).mesh(mat, false));
  const arto = (x: number, y: number, z: number, col: number, l: number, fine: number) => nodo(corpo, x, y, z, new Geo().box(0.17, l, 0.17, col, 0, -l / 2, 0).box(0.23, 0.14, 0.19, fine, 0.03, -l, 0).mesh(mat));
  parti.ga = arto(0, 0.03, 0.16, 0x2b2f3a, 0.45, 0x4d3222); parti.gb = arto(0, 0.03, -0.16, 0x2b2f3a, 0.45, 0x4d3222);
  parti.ba = arto(0, 0.56, 0.38, 0x24507a, 0.42, 0x5a3a26); parti.bb = arto(0, 0.56, -0.38, 0x24507a, 0.42, 0x5a3a26);
  parti.arma = nodo(parti.ba, 0, -0.42, 0, new Geo().box(0.09, 0.9, 0.1, SCURO, 0.02, -0.25, 0).box(0.12, 0.3, 0.12, LEGNO, 0.02, 0.15, 0).mesh(mat, false));
  root.scale.setScalar(1.35);
  return { root, parti, mat };
}
class Group2 { g = new T.Group(); constructor(r: T.Group) { r.add(this.g); } }

/* ---------- nemici: la geometria si costruisce una volta e si clona ---------- */
const cache = new Map<string, T.Group>();
type Fai = (r: T.Group, n: (nome: string, padre: T.Object3D, x: number, y: number, z: number, g: Geo) => T.Group) => void;
const F: Record<Nemico, Fai> = {
  lupo: (r, n) => {
    const G = 0x8fb4cc, D = 0x55758f, B = 0xe4f3fb;
    const c = n('corpo', r, 0, 0.85, 0, new Geo().box(1.15, 0.5, 0.46, G, 0, 0, 0, { ruv: 0.1 }).box(0.62, 0.66, 0.6, G, 0.42, 0.08, 0, { st: 0.7, ruv: 0.08 }).cono(0.2, 0.55, 4, B, 0.3, 0.5, 0, { rz: 0.5 }).cono(0.17, 0.5, 4, B, 0, 0.42, 0, { rz: 0.6 }).cono(0.14, 0.4, 4, B, -0.28, 0.34, 0, { rz: 0.7 }));
    n('testa', c, 0.8, 0.28, 0, new Geo().box(0.42, 0.38, 0.42, G, 0, 0, 0, { st: 0.75 }).box(0.42, 0.2, 0.24, D, 0.34, -0.07, 0, { st: 0.8 }).cono(0.1, 0.34, 4, D, -0.1, 0.32, 0.15).cono(0.1, 0.34, 4, D, -0.1, 0.32, -0.15).box(0.05, 0.08, 0.1, 0x7ffcff, 0.2, 0.08, 0.14, { luce: true }).box(0.05, 0.08, 0.1, 0x7ffcff, 0.2, 0.08, -0.14, { luce: true }));
    n('coda', c, -0.55, 0.15, 0, new Geo().cono(0.17, 0.85, 5, B, -0.4, 0.06, 0, { rz: 1.4 }));
    [[0.42, 0.18], [0.42, -0.18], [-0.42, 0.18], [-0.42, -0.18]].forEach(([x, z], i) => n('g' + i, c, x, -0.12, z, new Geo().box(0.16, 0.42, 0.16, G, 0, -0.18, 0).box(0.13, 0.4, 0.13, D, 0.04, -0.5, 0)));
  },
  predone: (r, n) => {
    const c = n('corpo', r, 0, 0, 0, new Geo().box(1.7, 0.42, 0.75, 0x9c2f2a, -0.1, 0.72, 0, { ruv: 0.08 }).box(0.8, 0.45, 0.8, 0x7c2320, 0.75, 0.8, 0, { rz: -0.3, st: 0.7 }).box(0.9, 0.22, 0.5, SCURO, -0.45, 1.02, 0).box(1.9, 0.22, 0.5, SCURO, -0.3, 0.32, 0).cono(0.12, 0.6, 4, 0xe9e2d0, 1.25, 0.95, 0.25, { rz: -1.2 }).cono(0.12, 0.6, 4, 0xe9e2d0, 1.25, 0.95, -0.25, { rz: -1.2 }).box(0.08, 0.18, 0.24, 0xffdf7a, 1.16, 0.82, 0, { luce: true }).box(0.05, 1.5, 0.05, SCURO, -1, 1.6, 0.25).box(0.75, 0.5, 0.04, 0xd8412f, -1.4, 2.1, 0.25, { ruv: 0.12 }));
    for (const z of [-0.5, 0.5]) c.add(new Geo().box(1.2, 0.08, 0.2, 0xd6dde4, 0.7, 0.1, z).box(0.1, 0.55, 0.08, FERRO, 0.7, 0.4, z).mesh());
    const u = n('uomo', c, -0.35, 1.1, 0, new Geo().box(0.45, 0.7, 0.62, 0x5a4636, 0, 0.35, 0, { st: 0.8 }).ico(0.42, 0x8d7458, 0, 0.72, 0, { sy: 0.45, ruv: 0.12 }).ico(0.28, 0x2c2622, 0, 1, 0, {}, 1).box(0.1, 0.16, 0.36, 0xff9a3c, 0.23, 1.02, 0, { luce: true }).box(0.7, 0.14, 0.15, 0x5a4636, 0.35, 0.45, -0.3));
    n('arma', u, 0.2, 0.55, 0.36, new Geo().box(1.1, 0.12, 0.12, SCURO, 0.35, 0, 0).box(0.3, 0.25, 0.1, LEGNO, -0.1, -0.08, 0));
  },
  corvo: (r, n) => {
    const c = n('corpo', r, 0, 0, 0, new Geo().ico(0.45, 0x2c3d5c, 0, 0, 0, { sx: 1.5, ruv: 0.1 }).ico(0.27, 0x3b5077, 0.7, 0.15, 0).cono(0.13, 0.5, 4, 0xf0c25a, 1.08, 0.1, 0, { rz: -Math.PI / 2 }).box(0.05, 0.09, 0.4, 0xff5a4a, 0.82, 0.22, 0, { luce: true }).cono(0.32, 0.9, 4, 0x223048, -0.95, 0.05, 0, { rz: Math.PI / 2, sz: 1.4 }));
    for (const s of [-1, 1]) n(s > 0 ? 'ala1' : 'ala0', c, 0, 0.1, s * 0.25, new Geo().box(0.85, 0.09, 1.1, 0x3b5077, 0, 0, s * 0.55, { ry: s * 0.15 }).box(0.6, 0.07, 0.95, 0x9fd4e6, -0.2, 0, s * 1.4, { ry: s * 0.4 }));
  },
  bomba: (r, n) => {
    n('corpo', r, 0, 0, 0, new Geo().box(1.9, 0.14, 1, LEGNO, 0, 0.45, 0).box(0.1, 0.5, 1, LEGNO, 0.95, 0.65, 0).box(2.2, 0.09, 0.13, 0xd6dde4, 0.1, 0.1, 0.42).box(2.2, 0.09, 0.13, 0xd6dde4, 0.1, 0.1, -0.42).box(0.1, 0.4, 0.8, FERRO, 0.5, 0.28, 0).box(0.1, 0.4, 0.8, FERRO, -0.5, 0.28, 0)
      .cil(0.34, 0.34, 0.8, 8, 0xc33a2c, -0.45, 0.92, 0.25).cil(0.34, 0.34, 0.8, 8, 0xc33a2c, -0.4, 0.92, -0.4).cil(0.34, 0.34, 0.8, 8, 0xd8542c, 0.33, 0.92, -0.05).cil(0.36, 0.36, 0.1, 8, 0xf3d25a, -0.45, 0.95, 0.25).cil(0.36, 0.36, 0.1, 8, 0xf3d25a, 0.33, 0.95, -0.05).ico(0.14, 0xffe27a, 0.33, 1.45, -0.05, { luce: true }));
  },
  yeti: (r, n) => {
    const P = 0xdfeaf4, O = 0x8fa9c4, V = 0x5f7a9b;
    const c = n('corpo', r, 0, 1.7, 0, new Geo().ico(1.25, P, 0, 0.55, 0, { sx: 0.9, sy: 1.05, ruv: 0.3 }, 1).ico(0.9, O, 0.35, 0.35, 0, { ruv: 0.2 }).cono(0.3, 0.8, 4, 0xa7ecff, -0.7, 1.3, 0.5, { rz: 0.8 }).cono(0.35, 1, 4, 0xa7ecff, -0.8, 1.3, -0.3, { rz: 0.8 }).cono(0.26, 0.7, 4, 0xa7ecff, -1, 0.7, 0.2, { rz: 1.2 }));
    n('testa', c, 0.75, 1.35, 0, new Geo().ico(0.6, P, 0, 0, 0, { ruv: 0.16 }).box(0.4, 0.5, 0.65, V, 0.35, -0.05, 0, { st: 0.75 }).box(0.06, 0.1, 0.14, 0xff6b3a, 0.55, 0.1, 0.17, { luce: true }).box(0.06, 0.1, 0.14, 0xff6b3a, 0.55, 0.1, -0.17, { luce: true }).cono(0.15, 0.7, 5, 0x4a3d38, 0, 0.45, 0.5, { rx: 0.7 }).cono(0.15, 0.7, 5, 0x4a3d38, 0, 0.45, -0.5, { rx: -0.7 }).cono(0.06, 0.2, 4, 0xffffff, 0.55, -0.28, 0.15).cono(0.06, 0.2, 4, 0xffffff, 0.55, -0.28, -0.15));
    for (const s of [-1, 1]) { n('b' + (s > 0 ? 1 : 0), c, 0.2, 1, s * 1.15, new Geo().ico(0.55, P, 0, -0.1, 0, { ruv: 0.18 }).box(0.5, 1.3, 0.5, P, 0, -0.8, 0, { st: 0.8, ruv: 0.12 }).ico(0.42, V, 0.05, -1.55, 0, { ruv: 0.1 })); n('g' + (s > 0 ? 1 : 0), c, 0, -0.5, s * 0.5, new Geo().box(0.6, 1.1, 0.6, P, 0, -0.55, 0, { ruv: 0.12 }).box(0.85, 0.25, 0.65, V, 0.12, -1.1, 0)); }
  },
  orso: (r, n) => {
    const P = 0x55708f, D = 0x33465f, I = 0x7fe6ff;
    const c = n('corpo', r, 0, 3.2, 0, new Geo().ico(2.2, P, -0.8, 0.2, 0, { sx: 1.35, sy: 0.95, ruv: 0.5 }, 1).ico(1.9, P, 1.5, 0.7, 0, { sy: 1.05, ruv: 0.45 }, 1).ico(1.4, D, 0, -0.9, 0, { sx: 1.8, sy: 0.7, ruv: 0.3 }));
    const sp = new Geo(); for (let i = 0; i < 9; i++) sp.cono(0.34 + (i % 3) * 0.14, 1.5 + (i % 4) * 0.5, 4, I, 1.9 - i * 0.6, 2.3 - Math.abs(i - 2) * 0.12, (i % 3 - 1) * 0.75, { rz: 0.4 + i * 0.04, rx: (i % 3 - 1) * 0.35 }); c.add(sp.mesh());
    n('testa', c, 3, 1.4, 0, new Geo().ico(1.15, P, 0, 0, 0, { ruv: 0.25 }, 1).box(1.1, 0.7, 0.95, D, 0.95, -0.25, 0, { st: 0.75 }).box(0.25, 0.25, 0.4, 0x20242e, 1.5, 0.02, 0).ico(0.35, D, -0.3, 0.95, 0.7).ico(0.35, D, -0.3, 0.95, -0.7).box(0.12, 0.2, 0.28, 0xff5a3a, 0.9, 0.3, 0.45, { luce: true }).box(0.12, 0.2, 0.28, 0xff5a3a, 0.9, 0.3, -0.45, { luce: true }));
    n('bocca', c, 3.7, 0.85, 0, new Geo().box(0.9, 0.25, 0.75, D, 0.25, -0.1, 0).cono(0.1, 0.35, 4, 0xffffff, 0.6, 0.12, 0.28).cono(0.1, 0.35, 4, 0xffffff, 0.6, 0.12, -0.28));
    [[1.9, 1.2], [1.9, -1.2], [-2, 1.2], [-2, -1.2]].forEach(([x, z], i) => n('g' + i, c, x, -0.2, z, new Geo().box(1.15, 1.7, 1.05, P, 0, -0.8, 0, { ruv: 0.2 }).box(0.95, 1.4, 0.9, D, 0.05, -2.1, 0).box(1.35, 0.45, 1.1, P, 0.2, -2.75, 0, { ruv: 0.1 }).cono(0.13, 0.5, 4, 0x20242e, 0.95, -2.8, 0.3, { rz: -1.6 }).cono(0.13, 0.5, 4, 0x20242e, 0.95, -2.8, -0.3, { rz: -1.6 }).cono(0.13, 0.5, 4, 0x20242e, 0.95, -2.8, 0, { rz: -1.6 })));
  },
  verme: (r, n) => {
    for (let i = 0; i < 11; i++) { const q = 1.75 * (1 - i * 0.055), g = new Geo().cil(q * 0.86, q, 1.5, 8, i % 2 ? 0x5c86b8 : 0x7aa7d2, 0, 0, 0, { ruv: 0.2 }).cil(q * 0.6, q * 0.75, 1.52, 6, 0xd7ecf5, q * 0.32, 0, 0); for (const z of [-1, 0, 1]) g.cono(0.28, 1.1, 4, 0xa7f1ff, -q * 0.95, 0.2, z * q * 0.6, { rz: 1.1, rx: z * 0.4 }); n('s' + i, r, 0, 0, 0, g); }
    const t = n('testa', r, 0, 0, 0, new Geo().ico(1.75, 0x7aa7d2, 0, 0.3, 0, { sy: 1.1, ruv: 0.3 }, 1).cil(1.25, 1.1, 0.5, 8, 0x5e1f3a, 0, 1.75, 0).cil(0.75, 0.75, 0.52, 8, 0xff5f8a, 0, 1.78, 0, { luce: true }).ico(0.24, 0xffd23a, 1.35, 0.9, 0.7, { luce: true }).ico(0.24, 0xffd23a, 1.35, 0.9, -0.7, { luce: true }).ico(0.18, 0xffd23a, 1.6, 0.4, 0.35, { luce: true }).ico(0.18, 0xffd23a, 1.6, 0.4, -0.35, { luce: true }));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, k = n('m' + i, t, Math.cos(a) * 1.15, 1.6, Math.sin(a) * 1.15, new Geo().cono(0.36, 1.7, 4, 0xe9f7ff, 0, 0.8, 0).box(0.55, 0.6, 0.45, 0x5c86b8, 0, 0.05, 0)); k.rotation.y = -a; }
  },
  nero: (r, n) => {
    const N = 0x1c1a24, V = 0x3a3044, R = 0xff3b30;
    const L = new Geo().box(6, 0.5, 2.6, N, 5.5, 0.9, 0).cil(1.35, 1.35, 4.4, 9, V, 6, 2.5, 0, { rz: Math.PI / 2 }).cil(0.5, 1.4, 1, 9, N, 8.6, 2.5, 0, { rz: -Math.PI / 2 }).box(2.2, 3, 2.9, N, 3.2, 2.7, 0).box(2.6, 0.25, 3.3, V, 3.2, 4.3, 0).cil(0.75, 0.4, 1.5, 6, N, 7, 4.3, 0).box(1, 0.5, 0.06, R, 3.2, 3.1, 1.48, { luce: true });
    for (const x of [4.4, 5.6, 6.8, 8]) L.cil(1.42, 1.42, 0.14, 9, 0x6b1f28, x, 2.5, 0, { rz: Math.PI / 2 });
    // muso a teschio
    L.box(0.3, 0.5, 0.5, R, 9, 2.95, 0.5, { luce: true }).box(0.3, 0.5, 0.5, R, 9, 2.95, -0.5, { luce: true }); for (const z of [-0.6, -0.2, 0.2, 0.6]) L.cono(0.17, 0.6, 4, 0xe6dfcf, 9.05, 1.95, z, { rx: Math.PI });
    for (const z of [-1, 1]) { L.box(2, 1.3, 0.2, 0x4b4456, 9.1, 0.85, z * 0.7, { ry: z * 0.65 }); for (let i = 0; i < 3; i++) L.cono(0.16, 0.9, 4, 0x8b8598, 9.4 + i * 0.25, 1 + i * 0.1, z * (1 - i * 0.35), { rz: -1.5 }); }
    n('corpo', r, 0, 0, 0, L);
    for (let i = 0; i < 2; i++) { const g = new Geo().box(5.4, 0.5, 2.5, N, 0, 0.9, 0).box(5.2, 1.9, 2.5, V, 0, 2.1, 0).box(5.5, 0.25, 2.9, N, 0, 3.15, 0); for (const x of [-2.4, -0.8, 0.8, 2.4]) g.box(0.2, 2, 0.2, 0x6b1f28, x, 2.1, 1.3).cono(0.2, 0.9, 4, 0x8b8598, x, 3.7, 0.9).cono(0.2, 0.9, 4, 0x8b8598, x, 3.7, -0.9); for (const x of [-1.6, 0, 1.6]) g.box(0.7, 0.3, 0.06, R, x, 2.6, 1.27, { luce: true }).cil(0.3, 0.36, 1.2, 7, 0x0f0e14, x, 1.9, 1.7, { rx: Math.PI / 2 }); n('v' + i, r, -0.9 - i * 6, 0, 0, g); }
    for (let i = 0; i < 3; i++) n('t' + i, r, -0.9 - i * 3.9, 3.25, 0, new Geo().ico(0.85, N, 0, 0.3, 0, { sy: 0.8 }).cil(0.24, 0.3, 2.2, 7, 0x4b4456, 0, 0.6, 1.2, { rx: Math.PI / 2 - 0.15 }).cil(0.36, 0.36, 0.3, 7, 0x6b1f28, 0, 0.75, 2.2, { rx: Math.PI / 2 - 0.15 }));
  },
};
export function nemico(k: Nemico): Rig {
  let base = cache.get(k);
  if (!base) { base = new T.Group(); F[k](base, (nome, padre, x, y, z, g) => { const o = g.mesh(); o.name = nome; o.position.set(x, y, z); padre.add(o); return o; }); cache.set(k, base); }
  const root = base.clone(true), mat = MAT.clone(), parti: Record<string, T.Object3D> = {};
  root.traverse((o) => { if (o.name) parti[o.name] = o; const m = o as T.Mesh; if (m.isMesh && m.material === MAT) m.material = mat; });
  return { root, parti, mat };
}
