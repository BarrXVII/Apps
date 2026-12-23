// Oggetti piccoli che stanno in mano, volano o si raccolgono: frecce, monete, cosciotti, pozioni,
// forzieri, reliquie, altare, incudine, pala e martello. Ogni oggetto è una mesh sola (colori nei
// vertici, lo stesso materiale dei personaggi): costa un disegno e non compila shader in gioco.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { curve, decal, loft, oval, sheet, type LoftOpts, type Ring, type V3 } from './forme-corpi';

type MatO = { rough?: number; metal?: number; emissive?: string; ei?: number };

export function materia(o: MatO = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: o.rough ?? 0.6, metalness: o.metal ?? 0.15, emissive: new THREE.Color(o.emissive ?? '#000000'), emissiveIntensity: o.ei ?? 1 });
}
/** fonde più forme in una mesh sola */
export function fuso(parts: THREE.BufferGeometry[], o: MatO = {}): THREE.Mesh {
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  const mesh = new THREE.Mesh(g, materia(o));
  mesh.castShadow = true;
  return mesh;
}
const L = (rings: readonly Ring[], c: string, o?: LoftOpts) => loft(rings, c, o);
/** tubo che si stringe: punti e spessori */
const T = (pts: readonly V3[], ws: readonly number[], c: string, seg = 6, side: V3 = [1, 0, 0]) => loft(pts.map((p, i) => ({ p, w: ws[Math.min(i, ws.length - 1)], l: 0.88 + (i / pts.length) * 0.28 })), c, { seg, side });

/** Freccia lungo +z: asta, cuspide a foglia, legatura e tre piume ricurve. La punta arriva a z = tipLen, la coda sta dietro. */
export function freccia(len: number, thick: number, wood: string, tip: string, tipLen = 0.14, piuma = '#efe6d2', piuma2 = '#b8483a'): THREE.Group {
  const h = len / 2;
  const parts = [
    T([[0, 0, -h], [0, 0, 0], [0, 0, h]], [thick * 0.95, thick, thick * 0.9], wood, 6),
    L([{ p: [0, 0, h - tipLen * 0.25], w: thick * 1.3, l: 0.7 }, { p: [0, 0, h + tipLen * 0.12], w: thick * 3.1, d: thick * 1.1, l: 0.95 }, { p: [0, 0, h + tipLen * 0.5], w: thick * 2.1, d: thick * 0.9, l: 1.1 }, { p: [0, 0, h + tipLen], w: 0.002, l: 1.35 }], tip, { seg: 6 }),
    L([{ p: [0, 0, h - tipLen * 0.5], w: thick * 1.35 }, { p: [0, 0, h - tipLen * 0.2], w: thick * 1.4 }], '#5a3a24', { seg: 6 }),
    L([{ p: [0, 0, -h + len * 0.3], w: thick * 1.3 }, { p: [0, 0, -h + len * 0.33], w: thick * 1.3 }], piuma2, { seg: 6 }),
  ];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const f = (u: number, v: number): V3 => {
      const r = thick * 0.9 + v * thick * 4.2 * Math.pow(Math.sin(Math.min(1, 0.12 + u * 0.88) * Math.PI), 0.5);
      return [Math.sin(a) * r, Math.cos(a) * r, -h + len * 0.02 + u * len * 0.27 - v * len * 0.05];
    };
    parts.push(sheet(f, 4, 1, thick * 0.35, i ? piuma : piuma2, (_u, v) => 0.8 + v * 0.35));
  }
  const g = new THREE.Group();
  g.add(fuso(parts, { rough: 0.5, metal: 0.2 }));
  g.position.z = -h;
  return g;
}

/** Bocciolo di rovo in volo: cinque petali aperti verso l'alto, cuore giallo e due spine verdi sotto. L'asse è y. */
export function bocciolo(r = 0.3): THREE.Mesh {
  const parts = [L([{ p: [0, 0.02, 0], w: 0.05 }, { p: [0, r * 0.35, 0], w: r * 0.24 }, { p: [0, r * 0.5, 0], w: 0.01 }], '#ffd23f', { seg: 6 })];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), g = a + 0.63;
    parts.push(
      L([{ p: [c * r * 0.1, 0, s * r * 0.1], w: r * 0.1 }, { p: [c * r * 0.6, r * 0.12, s * r * 0.6], w: r * 0.36, d: r * 0.1, l: 1.05 }, { p: [c * r, r * 0.34, s * r], w: r * 0.12, d: r * 0.05, l: 1.35 }], i % 2 ? '#ff7ac0' : '#ff9ad2', { seg: 5 }),
      L([{ p: [Math.cos(g) * r * 0.2, -0.02, Math.sin(g) * r * 0.2], w: r * 0.13 }, { p: [Math.cos(g) * r * 1.05, -r * 0.12, Math.sin(g) * r * 1.05], w: 0.003, l: 1.3 }], '#4fae3a', { seg: 4 }),
    );
  }
  return fuso(parts, { rough: 0.5, metal: 0.2 });
}

/** Moneta: orlo rialzato, campo più scuro e una testa coronata in rilievo sulle due facce. L'asse è y, come un cilindro. */
export function moneta(): THREE.Mesh {
  const parts = [L([{ p: [0, 0, -0.024], w: 0.135, l: 0.85 }, { p: [0, 0, 0], w: 0.148, l: 1.1 }, { p: [0, 0, 0.024], w: 0.135, l: 0.85 }], '#ffd23f', { seg: 14, a: 0, b: 0 })];
  for (const s of [1, -1])
    parts.push(
      L([{ p: [0, 0, s * 0.02], w: 0.11 }, { p: [0, 0, s * 0.027], w: 0.108 }], '#d89a20', { seg: 12, b: 0 }),
      L([{ p: [0, -0.055, s * 0.026], w: 0.045, d: 0.012 }, { p: [0, -0.01, s * 0.028], w: 0.032, d: 0.014 }, { p: [0.004, 0.035, s * 0.028], w: 0.036, d: 0.014 }, { p: [0, 0.062, s * 0.026], w: 0.026, d: 0.01 }], '#ffe88a', { seg: 6 }),
      ...[-0.028, 0, 0.028].map((x) => L([{ p: [x, 0.055, s * 0.027], w: 0.012, d: 0.01 }, { p: [x * 1.2, 0.09, s * 0.027], w: 0.002 }], '#fff0a8', { seg: 4 })),
    );
  const m = fuso(parts, { rough: 0.3, metal: 0.45, emissive: '#b8860b', ei: 0.45 });
  m.geometry.rotateX(-Math.PI / 2);
  return m;
}

/** Cosciotto arrosto: polpa a goccia con le grinze e l'osso che spunta con le due teste. */
export function cosciotto(): THREE.Mesh {
  return fuso(
    [
      L([{ p: [0, 0, 0.24], w: 0.04, l: 0.95 }, { p: [0, 0.005, 0.18], w: 0.12, l: 1.05 }, { p: [0, 0.01, 0.05], w: 0.168, d: 0.15, l: 1.08 }, { p: [0, 0, -0.08], w: 0.12, d: 0.108, l: 0.98 }, { p: [0, 0, -0.17], w: 0.062, l: 0.8 }, { p: [0, 0, -0.19], w: 0.05, l: 0.7 }], '#c8662c', { seg: 10 }),
      ...[0.1, -0.02].map((z) => L([{ p: [-0.09, 0.12 - Math.abs(z) * 0.2, z], w: 0.012 }, { p: [0, 0.155 - Math.abs(z) * 0.25, z + 0.01], w: 0.02 }, { p: [0.09, 0.12 - Math.abs(z) * 0.2, z], w: 0.012 }], '#7a3414', { seg: 5, side: [0, 1, 0] })),
      T([[0, 0, -0.16], [0, 0, -0.25], [0, 0, -0.32]], [0.032, 0.026, 0.034], '#fff4dc', 7),
      ...[-1, 1].map((s) => L([{ p: [s * 0.026, 0, -0.315], w: 0.03 }, { p: [s * 0.036, 0.004, -0.352], w: 0.034, l: 1.1 }], '#fff4dc', { seg: 7 })),
    ],
    { rough: 0.55, metal: 0.05, emissive: '#5a2a0a', ei: 0.4 },
  );
}

/** Pozione: ampolla tonda col liquido acceso, collo di vetro, spago e tappo di sughero. */
export function pozione(liquido = '#ff3d6e', luce = '#c0103c'): THREE.Group {
  const g = new THREE.Group();
  g.add(
    fuso([L([{ p: [0, -0.145, 0], w: 0.07, l: 0.7 }, { p: [0, -0.09, 0], w: 0.145, l: 0.85 }, { p: [0, 0.0, 0], w: 0.168, l: 1.05 }, { p: [0, 0.075, 0], w: 0.12, l: 1.2 }], liquido, { seg: 11, a: 0 }), L([{ p: [-0.085, -0.02, 0.122], w: 0.02, d: 0.012 }, { p: [-0.08, 0.05, 0.112], w: 0.024, d: 0.014 }], '#ffe0ea', { seg: 6 })], { rough: 0.2, metal: 0.05, emissive: luce, ei: 0.75 }),
    fuso([
      L([{ p: [0, 0.07, 0], w: 0.122, l: 0.85 }, { p: [0, 0.115, 0], w: 0.058 }, { p: [0, 0.19, 0], w: 0.052, l: 1.1 }, { p: [0, 0.205, 0], w: 0.07, l: 1.2 }, { p: [0, 0.225, 0], w: 0.068 }], '#cfe6f0', { seg: 10 }),
      L([{ p: [0, 0.13, 0], w: 0.064 }, { p: [0, 0.152, 0], w: 0.066 }], '#d8b070', { seg: 9 }),
      L([{ p: [0, 0.21, 0], w: 0.046, l: 0.85 }, { p: [0, 0.285, 0], w: 0.056, l: 1.15 }], '#a87040', { seg: 8 }),
    ], { rough: 0.35, metal: 0.05 }),
  );
  return g;
}

/** Forziere: cassa a doghe, bande e cantonali di metallo; il coperchio a botte ruota sulla cerniera dietro. */
export function forziere(w = 0.7, h = 0.36, d = 0.48, legno = '#94602e', metallo = '#ecbc3c', oro = false): { base: THREE.Mesh; lid: THREE.Group; coins?: THREE.Mesh } {
  const X = w / 2, Z = d / 2;
  const doga = (y0: number, y1: number, s: number, t: number) => sheet((u, v) => [X * 0.93 * (u * 2 - 1) * s, y0 + (y1 - y0) * v, s * (Z * 0.985 + 0.012 * Math.sin(v * Math.PI))], 2, 2, 0.02, legno, (_u, v) => t * (0.78 + v * 0.35));
  const parts: THREE.BufferGeometry[] = [L([{ p: [0, 0.012, 0], w: X * 0.95, d: Z * 0.93, n: 8, l: 0.6 }, { p: [0, h * 0.6, 0], w: X * 0.985, d: Z * 0.96, n: 8, l: 0.85 }, { p: [0, h, 0], w: X * 0.985, d: Z * 0.96, n: 8 }], legno, { seg: 12, a: 0, b: oro ? -0.04 : 0 })];
  for (let i = 0; i < 3; i++) for (const s of [1, -1]) parts.push(doga(h * (0.05 + i * 0.32), h * (0.34 + i * 0.32), s, i % 2 ? 0.92 : 1.08));
  for (const x of [-X * 0.62, X * 0.62]) parts.push(L([{ p: [x, 0.004, 0], w: 0.034, d: Z * 1.05, n: 9, l: 0.8 }, { p: [x, h * 0.99, 0], w: 0.034, d: Z * 1.05, n: 9, l: 1.1 }], metallo, { seg: 8, a: 0, b: 0 }));
  parts.push(L([{ p: [0, h - 0.05, 0], w: X * 1.03, d: Z * 1.04, n: 9 }, { p: [0, h - 0.004, 0], w: X * 1.035, d: Z * 1.045, n: 9, l: 1.2 }], metallo, { seg: 12, a: 0, b: oro ? -0.01 : 0 }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(L([{ p: [sx * X * 0.94, 0.001, sz * Z * 0.92], w: 0.05, d: 0.05, n: 5 }, { p: [sx * X * 0.94, 0.07, sz * Z * 0.92], w: 0.046, d: 0.046, n: 5, l: 1.2 }], metallo, { seg: 8, a: 0 }));
  const M = { rough: 0.5, metal: 0.25, emissive: '#4a3000', ei: 0.18 };
  const base = fuso(parts, M);
  const lid = new THREE.Group();
  lid.position.set(0, h, -Z);
  const arco = (r: number, x0: number, x1: number, col: string, dog: boolean) => sheet((u, v) => { const a = Math.PI * v; return [x0 + (x1 - x0) * (1 - u), Math.sin(a) * r * 0.86, Z - Math.cos(a) * r]; }, 2, 8, 0.03, col, (_u, v) => (dog && Math.round(v * 8) % 2 ? 0.88 : 1.06));
  const lp: THREE.BufferGeometry[] = [arco(Z * 0.99, -X * 0.985, X * 0.985, legno, true)];
  for (const s of [-1, 1]) lp.push(sheet((u, v) => { const a = Math.PI * u; return [s * X * 0.975, Math.sin(a) * Z * 0.84 * v, Z + s * -Math.cos(a) * Z * 0.97 * (0.02 + v * 0.98)]; }, 8, 1, 0.012, legno, () => 0.82));
  for (const x of [-X * 0.62, X * 0.62]) lp.push(arco(Z * 1.05, x - 0.034, x + 0.034, metallo, false));
  for (const s of [-1, 1]) lp.push(arco(Z * 1.03, s * X * 0.96 - 0.02, s * X * 0.96 + 0.02, metallo, false));
  // serratura col buco
  lp.push(L([{ p: [0, -0.05, d + 0.02], w: 0.045, d: 0.02, n: 3 }, { p: [0, 0.02, d + 0.028], w: 0.058, d: 0.024, n: 3 }, { p: [0, 0.075, d + 0.012], w: 0.04, d: 0.018, n: 3, l: 1.2 }], metallo, { seg: 8 }), decal(oval(0, 0.012, 0.012, 0.02, 2, 7), () => d + 0.055, 0.002, '#1a1008'));
  lid.add(fuso(lp, M));
  if (!oro) return { base, lid };
  // il mucchio d'oro: monete accatastate e un rubino
  const cp: THREE.BufferGeometry[] = [L([{ p: [0, h - 0.09, 0], w: X * 0.86, d: Z * 0.82, n: 5, l: 0.7 }, { p: [0, h - 0.02, 0], w: X * 0.6, d: Z * 0.6, l: 1 }, { p: [0.02, h + 0.02, 0], w: X * 0.25, d: Z * 0.3, l: 1.15 }], '#ffce3a', { seg: 11 })];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.35 + (i % 3) * 0.2;
    const x = Math.cos(a) * X * r, z = Math.sin(a) * Z * r, y = h + 0.012 - r * 0.05;
    cp.push(L([{ p: [x, y - 0.006, z], w: 0.042 }, { p: [x + 0.004, y + 0.01, z], w: 0.042, l: 1.25 }], i % 2 ? '#ffe070' : '#ffc030', { seg: 8, b: 0 }));
  }
  cp.push(L([{ p: [0.1, h, 0.04], w: 0.012 }, { p: [0.1, h + 0.035, 0.04], w: 0.04 }, { p: [0.1, h + 0.055, 0.04], w: 0.024, l: 1.4 }], '#ff4a6a', { seg: 6 }));
  return { base, lid, coins: fuso(cp, { rough: 0.3, metal: 0.35, emissive: '#c8901a', ei: 0.55 }) };
}

/** Reliquia di una missione: fiore di luna, pietra di brace, cristallo di brina, spora o osso antico. */
export function reliquia(id: string | undefined, c: string): THREE.Mesh {
  const p: THREE.BufferGeometry[] = [];
  if (id === 'osso-antico') {
    p.push(T([[-0.2, 0, 0], [-0.07, 0.008, 0], [0.07, 0.008, 0], [0.2, 0, 0]], [0.045, 0.034, 0.034, 0.045], c, 8, [0, 1, 0]));
    for (const s of [-1, 1]) for (const q of [-1, 1]) p.push(L([{ p: [s * 0.18, q * 0.024, 0], w: 0.042 }, { p: [s * 0.24, q * 0.044, 0], w: 0.05, l: 1.1 }], c, { seg: 8, side: [0, 0, 1] }));
    for (const x of [-0.06, 0, 0.06]) p.push(L([{ p: [x, 0.008, 0], w: 0.0385 }, { p: [x + 0.012, 0.008, 0], w: 0.0385 }], '#8a7a50', { seg: 8, side: [0, 1, 0] }));
    return fuso(p, { rough: 0.7, metal: 0, emissive: '#6a6040', ei: 0.6 });
  }
  if (id === 'fiore-lunare') {
    p.push(T([[0, -0.24, 0], [0.02, -0.12, 0], [0, 0.0, 0]], [0.012, 0.014, 0.018], '#5a9a6a'));
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 6; i++) {
        const a = ((i + r * 0.5) / 6) * Math.PI * 2;
        const R = r ? 0.11 : 0.19, y = r ? 0.12 : 0.05;
        p.push(L([{ p: [0, 0, 0], w: 0.02, d: 0.01, l: 0.7 }, { p: [Math.sin(a) * R * 0.6, y * 0.5, Math.cos(a) * R * 0.6], w: 0.06, d: 0.012 }, { p: [Math.sin(a) * R, y, Math.cos(a) * R], w: 0.006, l: 1.3 }], r ? '#e8f8ff' : c, { seg: 6, side: [Math.cos(a), 0, -Math.sin(a)] }));
      }
    p.push(L([{ p: [0, 0.02, 0], w: 0.036 }, { p: [0, 0.06, 0], w: 0.03 }], '#fff4b0', { seg: 7 }));
    return fuso(p, { rough: 0.4, metal: 0, emissive: c, ei: 0.55 });
  }
  if (id === 'spora-lucente') {
    p.push(L([{ p: [0, -0.12, 0], w: 0.05 }, { p: [0, 0, 0], w: 0.14 }, { p: [0, 0.1, 0], w: 0.09, l: 1.2 }], c, { seg: 10 }));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, y = -0.08 + (i % 4) * 0.055;
      p.push(L([{ p: [Math.cos(a) * 0.095, y, Math.sin(a) * 0.095], w: 0.022 }, { p: [Math.cos(a) * 0.19, y + 0.02, Math.sin(a) * 0.19], w: 0.03, l: 1.35 }], i % 2 ? '#e8ffd0' : c, { seg: 6 }));
    }
    return fuso(p, { rough: 0.4, metal: 0, emissive: c, ei: 0.65 });
  }
  // pietra di brace e cristallo di brina: un grappolo di schegge attorno alla più grande
  const brace = id === 'pietra-brace';
  for (const [x, z, h, w, rx, rz] of [[0, 0, 0.4, 0.09, 0, 0], [0.08, 0.03, 0.26, 0.06, 0.1, -0.5], [-0.08, 0.02, 0.28, 0.06, 0.1, 0.45], [0.02, -0.08, 0.24, 0.055, -0.5, -0.1], [-0.01, 0.08, 0.2, 0.05, 0.55, 0.05]] as const) {
    const g = L([{ p: [0, -h * 0.45, 0], w: w * 0.6, l: 0.7 }, { p: [0, h * 0.12, 0], w, l: 1 }, { p: [0, h * 0.55, 0], w: brace ? w * 0.4 : 0.004, l: 1.4 }], brace && h <= 0.25 ? '#5a2a1c' : c, { seg: brace ? 5 : 6 });
    g.rotateX(rx);
    g.rotateZ(rz);
    g.translate(x, 0, z);
    p.push(g);
  }
  return fuso(p, { rough: 0.3, metal: 0, emissive: c, ei: 0.6 });
}

/** Altare dell'arma leggendaria: gradone, colonna scanalata e capitello con le volute agli angoli. */
export function altare(): THREE.Mesh {
  const p: THREE.BufferGeometry[] = [
    L([{ p: [0, 0.002, 0], w: 0.64, d: 0.64, n: 7, l: 0.7 }, { p: [0, 0.09, 0], w: 0.62, d: 0.62, n: 7 }, { p: [0, 0.1, 0], w: 0.52, d: 0.52, n: 7, l: 0.85 }, { p: [0, 0.18, 0], w: 0.5, d: 0.5, n: 7, l: 1.15 }], '#57534e', { seg: 12, a: 0, b: 0.001 }),
    L([{ p: [0, 0.17, 0], w: 0.4, l: 0.75 }, { p: [0, 0.25, 0], w: 0.33, l: 1.05 }, { p: [0, 0.31, 0], w: 0.28, f: 0.06, l: 0.85 }, { p: [0, 0.72, 0], w: 0.25, f: 0.06 }, { p: [0, 0.78, 0], w: 0.32, l: 1.1 }, { p: [0, 0.86, 0], w: 0.4, d: 0.4, n: 3, l: 1.15 }], '#7a7670', { seg: 24, folds: 12, a: 0, b: 0 }),
    L([{ p: [0, 0.85, 0], w: 0.43, d: 0.43, n: 7, l: 0.85 }, { p: [0, 0.94, 0], w: 0.44, d: 0.44, n: 7, l: 1.1 }, { p: [0, 0.995, 0], w: 0.4, d: 0.4, n: 7, l: 1.25 }], '#7a7670', { seg: 12, a: 0, b: 0 }),
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.push(L([{ p: [sx * 0.33, 0.8, sz * 0.33], w: 0.05 }, { p: [sx * 0.41, 0.85, sz * 0.41], w: 0.066, l: 1.15 }, { p: [sx * 0.4, 0.91, sz * 0.4], w: 0.04 }], '#8a867e', { seg: 7 }));
  return fuso(p, { rough: 0.9, metal: 0 });
}

/** Incudine: piede svasato, collo stretto, piano lucido col tallone e il corno che si assottiglia verso -x. */
export function incudine(): { iron: THREE.BufferGeometry; dark: THREE.BufferGeometry } {
  return {
    dark: L([{ p: [0, 0, 0], w: 0.27, d: 0.19, n: 5, l: 0.7 }, { p: [0, 0.05, 0], w: 0.26, d: 0.18, n: 5, l: 1 }, { p: [0, 0.1, 0], w: 0.17, d: 0.12, n: 4, l: 1.2 }], '#3a3e48', { seg: 10, a: 0, b: 0 }),
    iron: mergeGeometries(
      [
        L([{ p: [0, 0.08, 0], w: 0.16, d: 0.115, n: 3.5, l: 0.8 }, { p: [0, 0.17, 0], w: 0.105, d: 0.085, n: 3.5, l: 0.95 }, { p: [0.01, 0.25, 0], w: 0.18, d: 0.125, n: 4, l: 1.05 }], '#5a606e', { seg: 10, a: 0, b: 0 }),
        L([{ p: [0.33, 0.335, 0], w: 0.1, d: 0.045, n: 5, l: 0.95 }, { p: [0.24, 0.32, 0], w: 0.135, d: 0.066, n: 5, l: 1 }, { p: [-0.18, 0.32, 0], w: 0.135, d: 0.066, n: 5, l: 1.05 }, { p: [-0.24, 0.325, 0], w: 0.1, d: 0.056, n: 3, l: 0.95 }, { p: [-0.38, 0.345, 0], w: 0.062, d: 0.04, n: 2, l: 1.1 }, { p: [-0.52, 0.375, 0], w: 0.008, d: 0.008, n: 2, l: 1.3 }], '#6a7080', { seg: 10, side: [0, 0, 1] }),
        sheet((u, v) => [-0.18 + u * 0.44, 0.391, 0.115 - v * 0.23], 1, 1, 0.006, '#b8c0d0', () => 1.1),
      ],
      false,
    ),
  };
}

/** Pala: manico consumato, impugnatura a D, collo di ferro e lama a cucchiaio col filo chiaro. */
export function pala(): THREE.Group {
  const g = new THREE.Group();
  g.add(
    fuso(
      [
        T([[0, 0.14, 0], [0.004, -0.2, 0], [-0.004, -0.5, 0.004], [0, -0.8, 0]], [0.024, 0.027, 0.026, 0.03], '#8a5c36', 7),
        T(curve([[-0.075, 0.24, 0], [-0.07, 0.17, 0], [0, 0.12, 0], [0.07, 0.17, 0], [0.075, 0.24, 0]], 8), [0.017], '#6a4426', 6, [0, 0, 1]),
        T([[-0.085, 0.245, 0], [0, 0.25, 0], [0.085, 0.245, 0]], [0.021, 0.024, 0.021], '#9a6a40', 7, [0, 1, 0]),
        L([{ p: [0, -0.68, 0], w: 0.034, l: 0.8 }, { p: [0, -0.78, 0], w: 0.036 }, { p: [0, -0.86, 0.004], w: 0.05, d: 0.026, l: 1.1 }], '#7c8290', { seg: 8 }),
        sheet((u, v) => { const a = (u - 0.5) * 2; const w = v > 0.35 ? 0.125 : 0.125 * Math.sqrt(Math.max(0.02, 1 - Math.pow((0.35 - v) / 0.36, 2))); return [a * w, -1.17 + v * 0.34, 0.012 - (1 - a * a) * 0.03 + (1 - v) * 0.03]; }, 6, 6, 0.014, '#8c93a2', (u, v) => (v < 0.2 ? 1.45 : 0.82 + v * 0.3) * (Math.abs(u - 0.5) < 0.1 ? 0.85 : 1)),
      ],
      { rough: 0.5, metal: 0.25 },
    ),
  );
  return g;
}

/** Martello da fabbro sdraiato lungo -x: manico tornito, testa quadra con la penna e la fascia d'ottone. */
export function martello(): THREE.Mesh {
  const Y: V3 = [0, 1, 0];
  return fuso(
    [
      T([[0.02, 0, 0], [-0.3, 0.004, 0], [-0.8, -0.004, 0], [-1.3, 0, 0]], [0.062, 0.05, 0.044, 0.05], '#8a5c36', 8, Y),
      ...[-0.06, -0.14, -0.22].map((x) => L([{ p: [x, 0, 0], w: 0.066 }, { p: [x - 0.045, 0, 0], w: 0.064, l: 1.2 }], '#4a2e1c', { seg: 8, side: Y, a: 0.001, b: 0.001 })),
      L([{ p: [-1.25, -0.215, 0], w: 0.135, d: 0.135, n: 5, l: 1.35 }, { p: [-1.25, -0.18, 0], w: 0.16, d: 0.16, n: 5, l: 1.05 }, { p: [-1.25, -0.1, 0], w: 0.15, d: 0.15, n: 5, l: 0.8 }, { p: [-1.25, 0.1, 0], w: 0.14, d: 0.14, n: 5, l: 0.95 }, { p: [-1.25, 0.27, 0], w: 0.06, d: 0.13, n: 4, l: 1.2 }], '#6a6e7c', { seg: 10 }),
      L([{ p: [-1.25, -0.05, 0], w: 0.162, d: 0.162, n: 5 }, { p: [-1.25, 0.05, 0], w: 0.156, d: 0.156, n: 5, l: 1.2 }], '#d8ac3c', { seg: 10, a: 0.001, b: 0.001 }),
    ],
    { rough: 0.4, metal: 0.4 },
  );
}
