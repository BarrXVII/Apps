// Gli alberi, i sassi e le piante delle Terre di Pietranera. Ogni pianta è una geometria sola,
// già dipinta (ombra sotto, luce in cima), da ripetere a istanze: il colore dell'istanza la tinge
// e le stagioni la ricolorano. Più varianti per tipo, così il bosco non è fatto con lo stampino.
import * as THREE from 'three';
import { blocco, caso, cristallo, dipingi, lobi, masso, proietta, ramo, tornito, unisci, type Lobo, type Pittura } from './forme';

const BIANCO = '#ffffff';
type G = THREE.BufferGeometry;
const tinta = (g: G, c = BIANCO, p?: Pittura, k = 1) => dipingi(g, c, { bordo: 1.12, ...p }, k);
const sposta = (g: G, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return g.translate(x, y, z);
};

/** Triangolo-foglia: spunta dalla chioma e ne rompe il profilo (due facce, si vede da ogni lato). */
function foglia(x: number, y: number, z: number, dx: number, dy: number, dz: number, w: number): number[] {
  const l = Math.hypot(dx, dz) || 1;
  const sx = (-dz / l) * w, sz = (dx / l) * w;
  const a = [x - sx, y, z - sz], b = [x + sx, y, z + sz], c = [x + dx, y + dy, z + dz], up = [x + dx * 0.4, y + dy * 0.4 + w * 0.8, z + dz * 0.4];
  // tenda a due falde: niente facce doppie complanari
  return [...a, ...up, ...c, ...up, ...b, ...c, ...a, ...c, ...b];
}

function daTriangoli(pos: number[]): G {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

// ───────────────────────── querce ─────────────────────────

const CHIOME: Lobo[][] = [
  [{ x: 0, y: 0.08, z: 0, r: 0.46, ry: 0.8 }, { x: 0.36, y: -0.1, z: 0.12, r: 0.3 }, { x: -0.34, y: -0.07, z: 0.18, r: 0.32 }, { x: 0.04, y: -0.13, z: 0.38, r: 0.28 }, { x: -0.13, y: -0.08, z: -0.36, r: 0.32 }, { x: 0.27, y: 0.03, z: -0.28, r: 0.29 }],
  [{ x: 0.06, y: 0.15, z: -0.03, r: 0.41, ry: 0.85 }, { x: -0.32, y: -0.06, z: 0.08, r: 0.35 }, { x: 0.34, y: -0.12, z: 0.16, r: 0.31 }, { x: -0.04, y: -0.15, z: 0.36, r: 0.27 }, { x: 0.12, y: -0.1, z: -0.36, r: 0.31 }],
  [{ x: -0.16, y: 0.09, z: 0.02, r: 0.41 }, { x: 0.26, y: 0.03, z: -0.06, r: 0.39 }, { x: 0.02, y: -0.13, z: 0.35, r: 0.3 }, { x: -0.38, y: -0.13, z: -0.15, r: 0.28 }, { x: 0.2, y: 0.24, z: 0.05, r: 0.26 }],
];

/** Riporta l'ingombro in pianta al raggio voluto: gli oggetti nuovi non coprono più dei vecchi. */
function misura(g: G, r: number, y = false): G {
  const p = g.getAttribute('position');
  let m = 0;
  for (let i = 0; i < p.count; i++) m = Math.max(m, Math.hypot(p.getX(i), p.getZ(i)));
  const k = r / m;
  return g.scale(k, y ? k : 1, k);
}

/**
 * Masse di foglie: ogni grappolo è liscio e tondo (normali dal suo centro, niente facce piatte da
 * carta piegata), scuro sotto e nelle pieghe, chiaro in cima; le foglie le fa la texture a pixel e
 * una corona di ciuffi rompe il profilo.
 */
function fogliame(L: Lobo[], seed: number, ciuffi: number, fw: number, rip = 0.6, detail = 1): G {
  const body = lobi(L, seed, detail, 0.09);
  const pos = Array.from(body.getAttribute('position').array as Float32Array);
  L.forEach((o, i) => {
    for (let k = 0; k < ciuffi; k++) {
      const a = k * 2.4 + i * 0.8 + caso(i, k, seed) * 0.6;
      const e = caso(k, i, seed + 3) * 1.1 - 0.25;
      const cx = Math.cos(a) * Math.cos(e), sy = Math.sin(e), cz = Math.sin(a) * Math.cos(e);
      const x = o.x + cx * o.r * 0.9, y = o.y + sy * o.r * 0.76, z = o.z + cz * o.r * 0.9;
      // solo dove il ciuffo esce davvero dalla chioma
      if (L.some((q, j) => j !== i && ((x - q.x) / q.r) ** 2 + ((y - q.y) / (q.r * 0.85)) ** 2 + ((z - q.z) / q.r) ** 2 < 1)) continue;
      pos.push(...foglia(x, y, z, cx * fw * 1.5, -fw * 0.25 + sy * fw, cz * fw * 1.5, fw));
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  proietta(g, rip);
  const n = new Float32Array(pos.length), c = new Float32Array(pos.length);
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < pos.length; i += 3) (y0 = Math.min(y0, pos[i])), (y1 = Math.max(y1, pos[i]));
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]];
    // il grappolo a cui appartiene il punto: quello con la superficie più vicina
    let best = L[0], bd = Infinity, second = Infinity;
    for (const o of L) {
      const dd = Math.abs(Math.hypot((x - o.x) / o.r, (y - o.y) / (o.r * (o.ry ?? 0.85)), (z - o.z) / o.r) - 1);
      if (dd < bd) (second = bd), (bd = dd), (best = o);
      else second = Math.min(second, dd);
    }
    const v = new THREE.Vector3((x - best.x) / best.r, (y - best.y) / best.r + 0.15, (z - best.z) / best.r).normalize();
    n.set([v.x, v.y, v.z], i);
    const t = (y - y0) / (y1 - y0), tl = v.y * 0.5 + 0.5;
    // luce in alto (sulla chioma e su ogni grappolo), pieghe tra i grappoli in ombra
    const m = (0.3 + 0.55 * t + 0.95 * tl * tl) * (0.78 + 0.22 * Math.min(1, second * 3.5));
    c.set([m * (1 + 0.1 * tl), m, m * (1 - 0.08 * tl)], i);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

/** chioma a grappoli (raggio 0,72 come quella di prima, più alta: sotto si vede il tronco) */
export function chioma(v: number, rip = 0.6): G {
  return misura(fogliame(CHIOME[v % CHIOME.length], v * 7 + 1, 5, 0.08, rip), 0.72);
}

/** tronco con le radici che si allargano e un ramo che entra nella chioma (alto 1, come il vecchio) */
export function troncoQuercia(): G {
  const parts = [ramo([[0, -0.5, 0], [0.02, -0.32, 0.01], [-0.03, 0.02, 0.02], [0.03, 0.5, 0]], [0.23, 0.155, 0.125, 0.1], 5)];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.4;
    parts.push(ramo([[Math.cos(a) * 0.05, -0.28, Math.sin(a) * 0.05], [Math.cos(a) * 0.17, -0.43, Math.sin(a) * 0.17], [Math.cos(a) * 0.32, -0.52, Math.sin(a) * 0.32]], [0.075, 0.055, 0.012], 3));
  }
  // un ramo solo, basso, che entra nella chioma: gli altri non si vedrebbero
  parts.push(ramo([[0, 0.05, 0], [0.16, 0.34, 0.06], [0.32, 0.56, 0.1]], [0.06, 0.045, 0.02], 3));
  return unisci(parts.map((g) => tinta(g, BIANCO, { giu: 0.6, su: 1.12 })), 1.6);
}

// ───────────────────────── conifere ─────────────────────────

/**
 * Un palco di rami: stella a punte che pendono, con sopra una falda più chiara. `r` raggio, `y`
 * quota delle punte, `h` altezza. Le punte sfalsate da un palco all'altro rompono il cono.
 */
function palco(r: number, y: number, h: number, seed: number, punte = 8): number[] {
  const pos: number[] = [];
  const n = punte * 2;
  const P: number[][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed;
    const tip = i % 2 === 0;
    const k = tip ? 1 + (caso(i, seed, 1) - 0.5) * 0.24 : 0.66;
    P.push([Math.cos(a) * r * k, y + (tip ? -0.02 - caso(i, seed, 2) * 0.06 : 0.1), Math.sin(a) * r * k]);
  }
  const top = [0, y + h, 0];
  const mid = P.map(([x, , z], i) => [x * 0.42, y + h * (i % 2 ? 0.5 : 0.56), z * 0.42]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    pos.push(...P[j], ...P[i], ...mid[i], ...P[j], ...mid[i], ...mid[j], ...mid[j], ...mid[i], ...top);
  }
  return pos;
}

const PALCHI: [number, number, number][][] = [
  [[0.78, -0.72, 0.85], [0.66, -0.28, 0.8], [0.5, 0.18, 0.72], [0.32, 0.62, 0.68]],
  [[0.72, -0.72, 0.95], [0.58, -0.2, 0.95], [0.4, 0.4, 0.95]],
];

/** Abete: palchi di rami dal basso alla cima (origine a metà, come il vecchio cono: da -0,75). */
export function abete(v: number, neve: boolean): G {
  const parts: G[] = [];
  PALCHI[v % 2].forEach(([r, y, h], i) => {
    const g = daTriangoli(palco(r, y, h, i * 0.37 + v * 1.1, i > 1 ? 5 : 7));
    tinta(g, BIANCO, { giu: 0.5, su: 1.2, grana: 0.1 });
    if (neve) {
      // la neve sta sulla parte alta di ogni palco e in ciuffi sulle punte
      const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color') as THREE.BufferAttribute;
      const rs = new THREE.Color('#eef4fa');
      for (let t = 0; t < p.count; t += 3) {
        const cy = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
        const k = (cy - y) / h;
        const snow = n.getY(t) > 0.1 && (k > 0.36 || caso(t, i, v) < 0.3);
        // le parti verdi portano già il loro colore: l'istanza resta bianca
        const green = 0.8 + caso(t, i, 5) * 0.3;
        for (let j = 0; j < 3; j++) {
          const m = c.getX(t + j);
          if (snow) c.setXYZ(t + j, rs.r * (0.82 + m * 0.18), rs.g * (0.84 + m * 0.16), rs.b * (0.9 + m * 0.1));
          else c.setXYZ(t + j, 0.028 * m * green, 0.09 * m * green, 0.08 * m * green);
        }
      }
    }
    parts.push(g);
  });
  return misura(unisci(parts, 1.1), 0.72);
}

export function troncoAbete(): G {
  const parts = [ramo([[0, -0.5, 0], [0, -0.2, 0], [0, 0.5, 0]], [0.19, 0.13, 0.11], 6)];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    parts.push(ramo([[Math.cos(a) * 0.06, -0.2, Math.sin(a) * 0.06], [Math.cos(a) * 0.32, -0.54, Math.sin(a) * 0.32]], [0.075, 0.012], 3));
  }
  return unisci(parts.map((g) => tinta(g, BIANCO, { giu: 0.62, su: 1.05 })), 1.6);
}

// ───────────────────────── alberi secchi ─────────────────────────

/** Albero morto alto 1,6: fusto contorto, radici, rami che si biforcano ad artiglio. */
export function secco(v: number): G {
  const s = v ? -1 : 1;
  const parts = [ramo([[0, -0.04, 0], [0.03 * s, 0.22, 0.02], [-0.07 * s, 0.6, 0], [0.04 * s, 1.0, 0.04], [0.16 * s, 1.34, -0.04], [0.3 * s, 1.66, -0.1]], [0.17, 0.11, 0.095, 0.07, 0.045, 0.012], 5)];
  const R: [number, number, number, number, number][] = v
    ? [[0.55, 2.7, 0.62, 0.5, 0.055], [0.85, 0.3, 0.55, 0.55, 0.05], [1.08, 4.2, 0.4, 0.42, 0.035], [0.42, 5.2, 0.3, 0.2, 0.04]]
    : [[0.62, 0.2, 0.66, 0.48, 0.055], [0.9, 3.3, 0.6, 0.6, 0.05], [1.12, 1.7, 0.36, 0.4, 0.035], [0.75, 4.6, 0.36, 0.26, 0.04]];
  for (const [y, a, l, up, r] of R) {
    const c = Math.cos(a), z = Math.sin(a);
    const x0 = (y < 0.8 ? -0.06 : 0.02) * s;
    const m = [x0 + c * l * 0.55, y + up * 0.35, z * l * 0.55] as [number, number, number];
    const e = [x0 + c * l, y + up, z * l] as [number, number, number];
    parts.push(ramo([[x0, y - 0.03, 0], m, e], [r, r * 0.72, r * 0.18], 3));
    // il rametto che si stacca a metà
    const a2 = a + (v ? 0.75 : -0.75);
    parts.push(ramo([m, [m[0] + Math.cos(a2) * l * 0.42, m[1] + up * 0.16, m[2] + Math.sin(a2) * l * 0.42]], [r * 0.6, r * 0.14], 3));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.6 + 0.5;
    parts.push(ramo([[Math.cos(a) * 0.05, 0.12, Math.sin(a) * 0.05], [Math.cos(a) * 0.36, -0.03, Math.sin(a) * 0.36]], [0.07, 0.01], 3));
  }
  return unisci(parts.map((g) => tinta(g, BIANCO, { giu: 0.72, su: 1.25, grana: 0.1 })), 1.4);
}

// ───────────────────────── rocce e rupi ─────────────────────────

/** Masso spaccato con un fratello più basso e due sassi ai piedi. */
export function roccia(v: number): G {
  const s = v * 13 + 2;
  const P: Pittura = { giu: 0.62, su: 1.24, grana: 0.12 };
  const parts = v === 2
    ? [sposta(masso(s, 0.62, 0.34, 0.52, 13), 0, 0.2, 0), sposta(masso(s + 1, 0.4, 0.26, 0.36, 11), 0.08, 0.5, -0.05, 0, 0.7, 0.12), sposta(masso(s + 2, 0.2, 0.15, 0.17, 9), -0.48, 0.08, 0.34)]
    : [sposta(masso(s, 0.5, 0.56, 0.46, 15), 0.02, 0.3, -0.04, 0.1, 0, v ? -0.22 : 0.18), sposta(masso(s + 1, 0.32, 0.3, 0.3, 11), v ? -0.42 : 0.42, 0.15, 0.2), sposta(masso(s + 2, 0.17, 0.13, 0.15, 9), v ? 0.3 : -0.34, 0.06, 0.44)];
  return misura(unisci(parts.map((g) => tinta(g, BIANCO, P)), 0.7), 0.6, false);
}

/** Tratto di rupe (1×1×1, poi si alza): strati di lastroni che sporgono e rientrano, cima rotta. */
export function rupe(v: number, bordo: boolean): G {
  const parts: G[] = [];
  const lastra = (y0: number, y1: number, r: number, seed: number) => {
    const pts: [number, number][] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2 + caso(seed, i) * 0.3;
      const q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const k = r * Math.min(q, 1.34) * (0.95 + caso(seed, i, 4) * 0.09);
      pts.push([Math.cos(a) * k, Math.sin(a) * k]);
    }
    const pos: number[] = [], tono: number[] = [];
    const Y = [y0, y1 - 0.045, y1], K = [0.98, 1, 0.93];
    for (let l = 0; l < 2; l++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const f = (q: number, m: number) => [pts[q][0] * K[m], Y[m] + (m === 2 ? (caso(seed, q, 9) - 0.5) * 0.05 : 0), pts[q][1] * K[m]];
        const a = f(i, l), b = f(j, l), c = f(j, l + 1), d = f(i, l + 1);
        pos.push(...a, ...c, ...b, ...a, ...d, ...c);
        for (let t = 0; t < 6; t++) tono.push(l);
      }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const f = (q: number) => [pts[q][0] * K[2], y1 + (caso(seed, q, 9) - 0.5) * 0.05, pts[q][1] * K[2]];
      pos.push(0, y1 + 0.03, 0, ...f(j), ...f(i));
      tono.push(0, 0, 0);
    }
    const g = daTriangoli(pos);
    g.setAttribute('tono', new THREE.Float32BufferAttribute(tono, 1));
    return g;
  };
  if (bordo) {
    const h = v ? [-0.5, -0.12, 0.2, 0.5] : [-0.5, -0.2, 0.12, 0.5];
    const r = v ? [0.555, 0.52, 0.47] : [0.545, 0.55, 0.5];
    for (let i = 0; i < 3; i++) parts.push(tinta(lastra(h[i], h[i + 1], r[i], v * 10 + i), BIANCO, { giu: 0.66 + i * 0.12, su: 0.98 + i * 0.12, bordo: 1.28, grana: 0.1 }));
  } else {
    parts.push(tinta(lastra(-0.5, 0.42, 0.53, 31 + v), BIANCO, { giu: 0.7, su: 1.0, bordo: 1.2 }));
    parts.push(tinta(sposta(masso(v + 40, 0.42, 0.14, 0.38, 11), v ? 0.08 : -0.06, 0.42, v ? -0.05 : 0.08), BIANCO, { giu: 0.8, su: 1.2 }));
  }
  return unisci(parts, 1);
}

// ───────────────────────── sottobosco ─────────────────────────

/** Ciuffo d'erba: lame piegate che si aprono a ventaglio. */
export function ciuffo(n = 5, h = 0.24, w = 0.052): G {
  const pos: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const r = 0.03 + (i % 3) * 0.035;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const H = h * (0.65 + caso(i, n) * 0.5);
    const lean = 0.35 + caso(i, 5) * 0.3;
    const mx = x + Math.cos(a) * H * lean * 0.3, mz = z + Math.sin(a) * H * lean * 0.3;
    const ex = x + Math.cos(a) * H * lean, ez = z + Math.sin(a) * H * lean;
    // lama a tre facce: base triangolare, si vede da ogni lato
    const T = [0, 1, 2].map((k) => {
      const b = a + (k / 3) * Math.PI * 2;
      return [Math.cos(b) * w, Math.sin(b) * w];
    });
    for (let k = 0; k < 3; k++) {
      const [ax, az] = T[k], [bx, bz] = T[(k + 1) % 3];
      const A = [x + ax, 0, z + az], B = [x + bx, 0, z + bz], C = [mx + bx * 0.7, H * 0.6, mz + bz * 0.7], D = [mx + ax * 0.7, H * 0.6, mz + az * 0.7];
      if (h > 0.4) pos.push(...A, ...C, ...B, ...A, ...D, ...C, ...D, ex, H, ez, ...C);
      else pos.push(...A, ex, H, ez, ...B);
    }
  }
  return unisci([tinta(daTriangoli(pos), BIANCO, { giu: 0.74, su: 1.04, grana: 0.05 })]);
}

/** Cespuglio: tre cuscini di foglie con i ciuffi fuori sagoma (centro a 0,22 da terra). */
export function cespuglio(v: number): G {
  const L: Lobo[] = v
    ? [{ x: 0, y: 0.04, z: 0, r: 0.27 }, { x: 0.22, y: -0.05, z: 0.08, r: 0.19 }, { x: -0.18, y: -0.05, z: 0.14, r: 0.2 }]
    : [{ x: -0.08, y: 0.05, z: -0.04, r: 0.26 }, { x: 0.18, y: -0.04, z: -0.06, r: 0.21 }, { x: 0.02, y: -0.07, z: 0.2, r: 0.19 }];
  return misura(fogliame(L, v + 20, 4, 0.05, 0.7, 0), 0.33);
}

/** Bacche o boccioli da infilare in un cespuglio. */
export function bacche(): G {
  const parts: G[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.3;
    const g = new THREE.OctahedronGeometry(0.038, 0);
    parts.push(tinta(sposta(g, Math.cos(a) * 0.23, 0.06 + (i % 3) * 0.07, Math.sin(a) * 0.23), BIANCO, { giu: 0.8, su: 1.2 }));
  }
  return unisci(parts);
}

/** Fiore: cinque petali sollevati e il cuore giallo. Il gambo e le foglie sono a parte (verdi). */
export function corolla(): G {
  // un disco a cinque lobi tutto d'un pezzo: petali larghi che si toccano, niente fessure sottili
  // tra l'uno e l'altro (a schermo erano più strette di un pixel e lampeggiavano camminando)
  const pos: number[] = [];
  const p = (q: number, r: number, y: number) => [Math.cos(q) * r, y, Math.sin(q) * r];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, n = Math.PI / 5;
    const V = [p(a - n, 0.078, 0.02), p(a - n * 0.52, 0.132, 0.034), p(a + n * 0.52, 0.132, 0.034), p(a + n, 0.078, 0.02)];
    for (let k = 0; k < 3; k++) pos.push(0, 0, 0, ...V[k + 1], ...V[k]);
  }
  const g = tinta(daTriangoli(pos), BIANCO, { giu: 0.8, su: 1.15 });
  const heart = dipingi(new THREE.OctahedronGeometry(0.045, 0).scale(1, 0.7, 1).translate(0, 0.018, 0), '#ffd23a', { giu: 0.9, su: 1.3 });
  return unisci([g, heart]);
}
export function stelo(): G {
  const parts = [ramo([[0, 0, 0], [0.01, 0.1, 0], [0, 0.2, 0]], [0.02, 0.018, 0.016], 3)];
  const pos: number[] = [];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    pos.push(...foglia(0, 0.02, 0, Math.cos(a) * 0.1, 0.06, Math.sin(a) * 0.1, 0.034));
  }
  parts.push(daTriangoli(pos));
  return unisci(parts.map((g) => tinta(g, BIANCO, { giu: 0.7, su: 1.1 })));
}

/** Canne di palude: steli curvi, foglie a spada e tre pannocchie brune. */
export function canne(): G {
  const parts: G[] = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, r = 0.06 + (i % 3) * 0.07;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = 0.72 + caso(i, 3) * 0.35;
    const lx = Math.cos(a) * 0.12, lz = Math.sin(a) * 0.12;
    parts.push(tinta(ramo([[x, 0, z], [x + lx, h, z + lz]], [0.017, 0.007], 3), BIANCO, { giu: 0.6, su: 1.1 }));
    if (i < 3) parts.push(dipingi(sposta(tornito([[0, 0], [0.034, 0.03], [0.034, 0.15], [0, 0.19]], 4), x + lx * 0.86, h - 0.08, z + lz * 0.86), '#c07a40', { giu: 0.8, su: 1.1 }));
  }
  const blades = ciuffo(5, 0.62, 0.03);
  parts.push(blades);
  return unisci(parts);
}

/** Resti: teschio con le orbite, gabbia di costole e un femore. */
export function ossa(v: number): G {
  const parts: G[] = [];
  const P: Pittura = { giu: 0.7, su: 1.08, bordo: 1.05 };
  const femore = (x: number, z: number, ry: number, l = 0.34) => {
    parts.push(tinta(sposta(ramo([[-l / 2, 0, 0], [0, 0.012, 0], [l / 2, 0, 0]], [0.022, 0.017, 0.022], 5), x, 0.03, z, 0, ry, 0), BIANCO, P));
    for (const s of [-1, 1]) parts.push(tinta(new THREE.IcosahedronGeometry(0.034, 0).toNonIndexed().translate(x + (Math.cos(ry) * s * l) / 2, 0.034, z - (Math.sin(ry) * s * l) / 2), BIANCO, P));
  };
  if (v === 0) {
    parts.push(tinta(sposta(masso(5, 0.13, 0.12, 0.14, 13), -0.1, 0.13, 0.05), BIANCO, P));
    parts.push(tinta(sposta(blocco(0.13, 0.07, 0.09), -0.1, 0.05, 0.14), BIANCO, P));
    for (const s of [-1, 1]) parts.push(dipingi(new THREE.OctahedronGeometry(0.032, 0).translate(-0.1 + s * 0.05, 0.135, 0.165), '#241c18', { giu: 1, su: 1 }));
    femore(0.18, -0.02, 0.6);
    femore(0.14, 0.18, -0.5, 0.26);
  } else {
    parts.push(tinta(ramo([[-0.26, 0.05, 0], [0, 0.09, 0], [0.26, 0.05, 0]], [0.022, 0.028, 0.018], 4), BIANCO, P));
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) parts.push(tinta(ramo([[-0.18 + i * 0.12, 0.08, 0], [-0.19 + i * 0.12, 0.2, s * 0.1], [-0.18 + i * 0.12, 0.02, s * 0.18]], [0.016, 0.016, 0.008], 3), BIANCO, P));
    femore(0.05, 0.3, 0.2, 0.28);
  }
  return unisci(parts);
}

/** Fungo rosso (o bruno): cappello a cupola con l'orlo piegato e le macchie bianche. */
export function fungoCappello(): G {
  const cap = tinta(tornito([[0, -0.012], [0.095, -0.03], [0.122, -0.015], [0.105, 0.04], [0.055, 0.082], [0, 0.092]].slice(1) as [number, number][], 7), BIANCO, { giu: 0.6, su: 1.15, bordo: 1.05 });
  const parts = [cap];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3, r = i % 2 ? 0.088 : 0.055;
    const g = tornito([[0.02, -0.004], [0, 0.014]], 4);
    parts.push(dipingi(g.translate(Math.cos(a) * r, r > 0.07 ? 0.058 : 0.084, Math.sin(a) * r), '#ffffff', { giu: 2.6, su: 2.8, grana: 0 }));
  }
  return unisci(parts);
}
export function fungoGambo(): G {
  return unisci([tinta(tornito([[0.045, 0], [0.03, 0.13]], 5), BIANCO, { giu: 0.7, su: 1.05 })]);
}

/** Fungo gigante: gambo panciuto con l'anello, alto 1 (si scala in altezza). */
export function gamboGigante(): G {
  const g = tornito([[0.0, -0.5], [0.2, -0.5], [0.17, -0.36], [0.115, -0.05], [0.1, 0.18], [0.17, 0.2], [0.18, 0.225], [0.09, 0.26], [0.1, 0.5]], 8);
  return unisci([tinta(g, BIANCO, { giu: 0.6, su: 1.1, bordo: 1.15 })], 1.4);
}
/** cappello largo a campana, con l'orlo ricurvo e il giro di lamelle in ombra */
export function cappelloGigante(): G {
  const n = 10;
  const prof: [number, number][] = [[0.6, -0.24], [0.78, -0.3], [0.84, -0.2], [0.74, 0.08], [0.46, 0.36], [0.16, 0.48], [0, 0.5]];
  const g = tornito(prof, n);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
    if (r > 0.5) {
      const a = Math.atan2(z, x);
      const k = 1 + Math.sin(a * 3 + 1) * 0.06 + Math.sin(a * 5) * 0.04;
      p.setXYZ(i, x * k, p.getY(i) + Math.sin(a * 4) * 0.035, z * k);
    }
  }
  g.computeVertexNormals();
  tinta(g, BIANCO, { giu: 0.42, su: 1.3, bordo: 1, grana: 0.08 });
  const c = g.getAttribute('color') as THREE.BufferAttribute, nm = g.getAttribute('normal');
  // lamelle: spicchi chiari e scuri sotto l'orlo
  for (let t = 0; t < c.count; t += 3)
    if (nm.getY(t) < -0.3) {
      const a = Math.atan2(p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2), p.getX(t) + p.getX(t + 1) + p.getX(t + 2));
      const k = Math.floor(((a + Math.PI) / (Math.PI * 2)) * n * 2) % 2 ? 1.5 : 0.9;
      for (let j = 0; j < 3; j++) c.setXYZ(t + j, c.getX(t + j) * k, c.getY(t + j) * k, c.getZ(t + j) * k);
    }
  return unisci([g], 0.8);
}
/** macchie luminose appoggiate sul cappello (stessa scala del cappello) */
export function macchieGigante(): G {
  const parts: G[] = [];
  for (const [a, r, y, s] of [[0.4, 0.62, 0.23, 0.12], [2.2, 0.55, 0.31, 0.1], [3.8, 0.66, 0.19, 0.11], [5.3, 0.4, 0.42, 0.09], [1.3, 0.24, 0.49, 0.1], [4.6, 0.78, 0.01, 0.07]] as const) {
    const g = tornito([[1, -0.4], [0.75, 0.3], [0, 0.55]], 5);
    g.scale(s, s * 0.9, s);
    parts.push(tinta(sposta(g, Math.cos(a) * r, y, Math.sin(a) * r), BIANCO, { giu: 0.8, su: 1.2 }));
  }
  return unisci(parts);
}

/** Cactus a candelabro: fusto a costole, due braccia piegate a gomito, spine chiare sui bordi. */
export function cactus(v: number): G {
  const seg = 8;
  const costole = (g: G) => {
    // le costole: un lato sì e uno no più chiaro, così il fusto ha i solchi anche da lontano
    const c = g.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < c.count; i += 3) {
      const k = Math.floor(i / 6) % 2 ? 1.22 : 0.72;
      for (let j = 0; j < 3; j++) c.setXYZ(i + j, c.getX(i + j) * k, c.getY(i + j) * k, c.getZ(i + j) * k);
    }
    return g;
  };
  const tubo = (pts: [number, number, number][], r: number[], s = seg) => costole(tinta(ramo(pts, r, s), BIANCO, { giu: 0.72, su: 1.12 }));
  const parts = [tubo([[0, -0.02, 0], [0, 0.18, 0], [0.01, 0.62, 0], [0, 0.88, 0], [0, 0.97, 0], [0, 1, 0]], [0.13, 0.155, 0.165, 0.14, 0.08, 0.02])];
  const arm = (s: number, y: number, h: number, z = 0) => parts.push(tubo([[s * 0.08, y, z * 0.3], [s * 0.26, y + 0.02, z], [s * 0.34, y + 0.1, z], [s * 0.34, y + h * 0.8, z], [s * 0.33, y + h, z]], [0.075, 0.085, 0.095, 0.085, 0.02], 6));
  if (v !== 1) arm(1, 0.34, 0.42);
  if (v !== 2) arm(-1, 0.46, 0.34, 0.03);
  if (v === 2) arm(-1, 0.2, 0.26, 0.05);
  return unisci(parts, 1.2);
}

/** Grappolo di ghiaccio: cristalli a sei facce di altezze diverse, inclinati a raggiera. */
export function ghiaccio(v: number): G {
  const parts: G[] = [];
  const C: [number, number, number, number, number][] = [[0, 0, 1.25, 0.15, 0.05], [0.19, 0.06, 0.82, 0.12, -0.35], [-0.18, 0.09, 0.95, 0.12, 0.32], [0.04, -0.2, 0.7, 0.11, 0.1], [-0.05, 0.24, 0.5, 0.1, 0], [0.28, -0.14, 0.42, 0.08, -0.55]];
  C.forEach(([x, z, h, r, t], i) => {
    const g = cristallo(r, h * (v ? 0.8 + (i % 3) * 0.15 : 1), i + v * 7);
    parts.push(tinta(sposta(g, x, -0.05, z, z * 1.6, 0, t), BIANCO, { giu: 0.55, su: 1.15, grana: 0.16 }));
  });
  parts.push(tinta(sposta(masso(60 + v, 0.36, 0.12, 0.33, 11), 0, 0.04, 0), BIANCO, { giu: 0.9, su: 1.1 }));
  return unisci(parts, 0.6);
}

/** Cumulo di neve: duna morbida con la cresta spostata e l'ombra azzurra. */
export function cumulo(): G {
  const g = tornito([[0.36, 0], [0.33, 0.07], [0.22, 0.15], [0.1, 0.19], [0, 0.2]], 9);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + Math.sin(a * 2 + 0.6) * 0.12 + Math.sin(a * 3) * 0.07;
    p.setXYZ(i, p.getX(i) * k + y * 0.35, y, p.getZ(i) * k - y * 0.2);
  }
  g.computeVertexNormals();
  dipingi(g, '#ffffff', { giu: 0.86, su: 1.05, grana: 0.03, base: '#a8c4e4', baseK: 0.7 });
  return unisci([g]);
}

/** Germogli di spore: gambi sottili ricurvi (le punte luminose sono a parte). */
export const SPORE_P: [number, number, number, number][] = [[0.12, 0.42, 0.05, 1], [-0.14, 0.3, 0.1, 0.8], [0.02, 0.22, -0.16, 0.7], [-0.05, 0.54, -0.04, 1.1], [0.2, 0.18, -0.1, 0.6]];
export function sporeGambi(): G {
  return unisci(SPORE_P.map(([x, y, z]) => tinta(ramo([[x * 0.4, 0, z * 0.4], [x * 0.5, y * 0.6, z * 0.5], [x, y, z]], [0.018, 0.014, 0.01], 3), BIANCO, { giu: 0.6, su: 1.2 })));
}
export function sporePunte(): G {
  return unisci(SPORE_P.map(([x, y, z, s]) => {
    const g = tornito([[0, -0.05], [0.045, -0.01], [0.035, 0.035], [0, 0.06]], 5);
    g.scale(s, s, s);
    return tinta(g.translate(x, y + 0.02, z), BIANCO, { giu: 0.7, su: 1.2 });
  }));
}

/** Bordo di sponda: tre sassi levigati in fila, bassi, mezzi nell'acqua. */
export function sponda(): G {
  const parts = [sposta(masso(41, 0.21, 0.12, 0.15, 10), -0.2, 0.03, 0), sposta(masso(43, 0.16, 0.15, 0.13, 10), 0.12, 0.04, 0.04), sposta(masso(47, 0.11, 0.08, 0.1, 9), 0.34, 0.02, -0.03)];
  return unisci(parts.map((g) => tinta(g, BIANCO, { giu: 0.5, su: 1.25, grana: 0.1 })), 0.8);
}

/** Ninfee: due foglie tonde con lo spicchio e un fiore bianco. */
export function ninfea(): G {
  const parts: G[] = [];
  for (const [x, z, r, a] of [[0, 0, 0.2, 0.4], [0.26, 0.14, 0.14, 2]] as const) {
    const pos: number[] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const u = a + (i / n) * 5.7, v = a + ((i + 1) / n) * 5.7;
      pos.push(x, 0.002, z, x + Math.cos(v) * r, 0.014, z + Math.sin(v) * r, x + Math.cos(u) * r, 0.014, z + Math.sin(u) * r);
    }
    parts.push(tinta(daTriangoli(pos), BIANCO, { giu: 0.8, su: 1.2, grana: 0.12 }));
  }
  const f = corolla();
  f.deleteAttribute('uv');
  const c = f.getAttribute('color') as THREE.BufferAttribute;
  // il fiore si tinge col verde della foglia: qui lo si compensa verso il bianco rosato
  for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 9, c.getY(i) * 2.6, c.getZ(i) * 8);
  f.scale(0.75, 0.9, 0.75).translate(0.05, 0.02, 0.02);
  parts.push(f);
  return unisci(parts);
}

// ───────────────────────── cimitero e rovine ─────────────────────────

/** Lapidi: arrotondata, a croce, spezzata, a obelisco; tutte con la terra smossa davanti. */
export function lapide(v: number): G {
  const P: Pittura = { giu: 0.66, su: 1.16, bordo: 1.3, grana: 0.06 };
  const parts: G[] = [];
  const add = (g: G) => parts.push(tinta(g, BIANCO, P));
  add(blocco(0.62, 0.12, 0.28).translate(0, 0.06, 0));
  if (v === 0 || v === 2) {
    const n = v === 0 ? 8 : 0;
    const w = 0.23, h0 = 0.12, h1 = v === 0 ? 0.52 : 0.46;
    const o: [number, number][] = [[-w, h0], [w, h0], [w, h1]];
    if (v === 0) for (let i = 1; i < n; i++) o.push([Math.cos((i / n) * Math.PI) * w, h1 + Math.sin((i / n) * Math.PI) * w]);
    else o.push([0.1, h1 + 0.08], [0.02, h1 - 0.06], [-0.1, h1 + 0.03], [-w + 0.03, h1 - 0.14]);
    if (v === 0) o.push([-w, h1]);
    const sh = new THREE.Shape(o.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.022, bevelSegments: 1, curveSegments: 4 });
    g.deleteAttribute('uv');
    add(g.translate(0, 0, -0.045));
    // l'incisione: una croce scura e due righe
    for (const [ww, hh, y] of [[0.035, 0.16, 0.5], [0.12, 0.035, 0.53], [0.24, 0.022, 0.33], [0.18, 0.022, 0.27]]) if (v === 0 || y < 0.4) parts.push(dipingi(blocco(ww, hh, 0.012, 0).translate(0, y, 0.069), '#4a4a50', { giu: 1, su: 1 }));
  } else if (v === 1) {
    add(blocco(0.13, 0.74, 0.11).translate(0, 0.46, 0));
    add(blocco(0.44, 0.13, 0.1).translate(0, 0.62, 0));
    for (const [x, y] of [[-0.23, 0.62], [0.23, 0.62], [0, 0.84]]) add(blocco(0.09, 0.17, 0.13).translate(x, y, 0).applyMatrix4(new THREE.Matrix4()));
  } else {
    add(tornito([[0.0, 0.12], [0.2, 0.12], [0.18, 0.18], [0.14, 0.2], [0.1, 0.72], [0.0, 0.88]], 4));
  }
  // terra smossa e un sasso
  parts.push(dipingi(sposta(masso(70 + v, 0.27, 0.07, 0.34, 11), 0, 0.01, 0.42), '#7a6a50', { giu: 0.7, su: 1.1 }));
  return unisci(parts, 1);
}

/** Rovine: colonna spezzata, pezzo di muro, arco crollato. Alte 1: si scalano in altezza. */
export function rovina(v: number): G {
  const P: Pittura = { giu: 0.66, su: 1.16, bordo: 1.3, grana: 0.08 };
  const parts: G[] = [];
  const add = (g: G) => parts.push(tinta(g, BIANCO, P));
  if (v === 0) {
    add(blocco(0.86, 0.12, 0.86).translate(0, -0.44, 0));
    const g = tornito([[0, -0.38], [0.36, -0.38], [0.34, -0.33], [0.29, -0.3], [0.27, 0.34], [0.24, 0.44], [0, 0.4]], 10);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.3) p.setY(i, p.getY(i) + p.getX(i) * 0.32 + (caso(p.getX(i), p.getZ(i)) - 0.5) * 0.07);
    g.computeVertexNormals();
    add(g);
    // scanalature
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      parts.push(dipingi(blocco(0.07, 0.56, 0.03, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(a)).translate(Math.sin(a) * 0.262, 0, Math.cos(a) * 0.262), '#8a8a8a', { giu: 0.7, su: 1 }));
    }
    add(sposta(masso(81, 0.2, 0.1, 0.16, 10), 0.3, -0.36, 0.34));
  } else {
    // muro a blocchi: ogni corso rientra a caso, la cima è rotta a gradini
    const rows = 5;
    for (let r = 0; r < rows; r++) {
      const y = -0.5 + (r + 0.5) / rows;
      const n = r > 3 ? 1 : r > 2 ? (v === 1 ? 2 : 1) : 2;
      for (let i = 0; i < n; i++) {
        const w = 0.41 + (caso(r, i, v) - 0.5) * 0.06;
        const x = (r % 2 ? -0.03 : 0.02) + (n === 1 ? (v === 1 ? -0.2 : 0.2) : -0.21 + i * 0.42);
        add(blocco(w, 1 / rows - 0.012, 0.56 + (caso(r, i, 7) - 0.5) * 0.12, 0.03).translate(x, y, (caso(i, r, 8) - 0.5) * 0.06));
      }
    }
    add(sposta(masso(90 + v, 0.18, 0.12, 0.16, 10), v === 1 ? 0.3 : -0.3, -0.4, 0.38));
    parts.push(dipingi(sposta(masso(95 + v, 0.24, 0.05, 0.2, 10), v === 1 ? -0.2 : 0.2, v === 1 ? 0.5 : 0.5, 0), '#7a9a4a', { giu: 0.8, su: 1.1 }));
  }
  return unisci(parts, 1);
}

// ───────────────────────── recinti ─────────────────────────

/** Palo del recinto: tronchetto sbozzato con la cima tagliata a punta. */
export function palo(): G {
  const g = ramo([[0, -0.02, 0], [0.008, 0.3, 0], [-0.006, 0.6, 0.004], [0, 0.72, 0]], [0.085, 0.074, 0.07, 0.012], 6);
  const c = tinta(g, BIANCO, { giu: 0.66, su: 1.2 });
  const cap = dipingi(tornito([[0.079, 0.5], [0.079, 0.545], [0.0, 0.545]], 6), '#6a5a48', { giu: 1, su: 1 });
  return unisci([c, cap], 1.6);
}
/** Traversa lunga 1 (si allunga su x): mezzo tronco un po' storto. */
export function traversa(): G {
  const g = ramo([[-0.5, 0.006, 0], [-0.18, -0.012, 0.006], [0.2, 0.01, -0.006], [0.5, -0.004, 0]], [0.044, 0.05, 0.046, 0.042], 5);
  return unisci([tinta(g, BIANCO, { giu: 0.72, su: 1.25 })], 1.6);
}
