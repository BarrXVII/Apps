// Forme "scolpite" per i personaggi: volumi continui e rastremati al posto di scatole e cilindri
// accostati. Un arto è un pezzo solo che si stringe al gomito e si allarga al polso; una stoffa
// è una lamina che segue il corpo; i segni del viso sono ritagli appoggiati sulla pelle.
// Ogni forma può avere il suo colore anello per anello (luce in alto, ombra in basso).
import * as THREE from 'three';

export type V3 = readonly [number, number, number];

/** Un anello di una forma: centro, mezza larghezza (lato), mezza profondità, e colore. */
export interface Ring {
  p: V3;
  /** mezza larghezza (lungo il lato) */
  w: number;
  /** mezza profondità; se manca è uguale alla larghezza */
  d?: number;
  /** squadratura: 2 = ovale, 3-4 = scatola coi bordi tondi */
  n?: number;
  /** colore dell'anello (esadecimale); se manca vale quello del pezzo */
  c?: string;
  /** luce: moltiplica il colore (1 = invariato) */
  l?: number;
  /** pieghe: ampiezza (frazione del raggio) */
  f?: number;
}

export interface LoftOpts {
  /** lati di ogni anello */
  seg?: number;
  /** quanto è bombato il tappo iniziale e quello finale (unità del mondo); 0 = piatto, null = aperto */
  a?: number | null;
  b?: number | null;
  /** direzione del lato degli anelli */
  side?: V3;
  /** quante pieghe attorno (con `f` negli anelli) */
  folds?: number;
  /** rotazione dell'anello attorno all'asse, in radianti */
  spin?: number;
}

const col = new THREE.Color();
const X = new THREE.Vector3();
const T = new THREE.Vector3();
const D = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();

function pushCol(out: number[], base: string, c: string | undefined, l: number) {
  col.set(c ?? base);
  out.push(col.r * l, col.g * l, col.b * l);
}

/** Volume continuo che passa per gli anelli dati: busti, braccia, gambe, code, corna, ciocche. */
export function loft(rings: readonly Ring[], color: string, o: LoftOpts = {}): THREE.BufferGeometry {
  const seg = o.seg ?? 8;
  const pos: number[] = [];
  const cols: number[] = [];
  const idx: number[] = [];
  const n = rings.length;
  const side = new THREE.Vector3(...(o.side ?? [1, 0, 0]));
  const tan = (i: number) => {
    A.set(...rings[Math.max(0, i - 1)].p);
    B.set(...rings[Math.min(n - 1, i + 1)].p);
    T.copy(B).sub(A);
    if (T.lengthSq() < 1e-10) T.set(0, 1, 0);
    return T.normalize();
  };
  for (let i = 0; i < n; i++) {
    const r = rings[i];
    tan(i);
    X.copy(side).addScaledVector(T, -side.dot(T));
    if (X.lengthSq() < 1e-4) X.set(0, 0, 1).addScaledVector(T, -T.z);
    X.normalize();
    D.crossVectors(X, T).normalize();
    // il lato resta quello di partenza: così la forma non si attorciglia lungo una curva
    side.copy(X);
    const e = 2 / (r.n ?? 2);
    const d = r.d ?? r.w;
    for (let j = 0; j < seg; j++) {
      const a = ((j + 0.5) / seg) * Math.PI * 2 + (o.spin ?? 0);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const k = 1 + (r.f ?? 0) * Math.cos(a * (o.folds ?? 0));
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), e) * r.w * k;
      const z = Math.sign(sa) * Math.pow(Math.abs(sa), e) * d * k;
      pos.push(r.p[0] + X.x * x + D.x * z, r.p[1] + X.y * x + D.y * z, r.p[2] + X.z * x + D.z * z);
      pushCol(cols, color, r.c, r.l ?? 1);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b = i * seg + ((j + 1) % seg);
      idx.push(a, a + seg, b, b, a + seg, b + seg);
    }
  for (const end of [0, 1]) {
    const h = end ? o.b : o.a;
    if (h === null) continue;
    const i = end ? n - 1 : 0;
    const r = rings[i];
    tan(i);
    const bulge = h ?? Math.min(r.w, r.d ?? r.w) * 0.45;
    const s = end ? bulge : -bulge;
    const c = pos.length / 3;
    pos.push(r.p[0] + T.x * s, r.p[1] + T.y * s, r.p[2] + T.z * s);
    pushCol(cols, color, r.c, r.l ?? 1);
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j;
      const b = i * seg + ((j + 1) % seg);
      if (end) idx.push(c, b, a);
      else idx.push(c, a, b);
    }
  }
  return done(pos, cols, idx);
}

function done(pos: number[], cols: number[], idx: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/**
 * Lamina sottile che segue una superficie qualsiasi: mantelli, veli, grembiuli, bande, orecchie,
 * membrane delle ali. `f(u, v)` dà il punto (u e v da 0 a 1); lo spessore va dietro la faccia.
 * La faccia "davanti" è quella da cui u cresce verso destra e v verso l'alto.
 */
export function sheet(f: (u: number, v: number) => V3, nu: number, nv: number, thick: number, color: string, tone?: (u: number, v: number) => number | string): THREE.BufferGeometry {
  const P: THREE.Vector3[] = [];
  const cc: [string | undefined, number][] = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const v = j / nv;
      P.push(new THREE.Vector3(...f(u, v)));
      const t = tone?.(u, v);
      cc.push(typeof t === 'string' ? [t, 1] : [undefined, t ?? 1]);
    }
  const id = (i: number, j: number) => j * (nu + 1) + i;
  const N = P.map(() => new THREE.Vector3());
  const face = (a: number, b: number, c: number) => {
    const nn = B.copy(P[b]).sub(P[a]).cross(A.copy(P[c]).sub(P[a]));
    N[a].add(nn);
    N[b].add(nn);
    N[c].add(nn);
  };
  const tris: number[] = [];
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = id(i, j);
      const b = id(i + 1, j);
      const c = id(i + 1, j + 1);
      const d = id(i, j + 1);
      tris.push(a, b, c, a, c, d);
      face(a, b, c);
      face(a, c, d);
    }
  const pos: number[] = [];
  const cols: number[] = [];
  const m = P.length;
  for (let i = 0; i < m; i++) {
    pos.push(P[i].x, P[i].y, P[i].z);
    pushCol(cols, color, cc[i][0], cc[i][1]);
  }
  for (let i = 0; i < m; i++) {
    N[i].normalize();
    pos.push(P[i].x - N[i].x * thick, P[i].y - N[i].y * thick, P[i].z - N[i].z * thick);
    pushCol(cols, color, cc[i][0], cc[i][1] * 0.72);
  }
  const idx = [...tris];
  for (let i = 0; i < tris.length; i += 3) idx.push(tris[i] + m, tris[i + 2] + m, tris[i + 1] + m);
  const edge = (a: number, b: number) => idx.push(a, a + m, b, b, a + m, b + m);
  for (let i = 0; i < nu; i++) {
    edge(id(i, 0), id(i + 1, 0));
    edge(id(i + 1, nv), id(i, nv));
  }
  for (let j = 0; j < nv; j++) {
    edge(id(nu, j), id(nu, j + 1));
    edge(id(0, j + 1), id(0, j));
  }
  return done(pos, cols, idx);
}

/** Profilo del busto tra due altezze: ci si appoggiano sopra vestiti, cinture e corazze. */
export interface Profile {
  /** larghezza, profondità, squadratura e spostamento avanti/indietro all'altezza y */
  at(y: number): { w: number; d: number; n: number; z: number };
}

export function profile(rows: readonly { y: number; w: number; d: number; n?: number; z?: number }[]): Profile {
  return {
    at(y) {
      let i = 0;
      while (i < rows.length - 2 && y > rows[i + 1].y) i++;
      const a = rows[i];
      const b = rows[i + 1];
      const k = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
      const m = (p: number, q: number) => p + (q - p) * k;
      return { w: m(a.w, b.w), d: m(a.d, b.d), n: m(a.n ?? 2.6, b.n ?? 2.6), z: m(a.z ?? 0, b.z ?? 0) };
    },
  };
}

/** Punto della superficie del profilo: x a destra (assoluta), davanti (front=1) o dietro (-1). */
export function onProfile(p: Profile, x: number, y: number, lift = 0, front = 1): V3 {
  const r = p.at(y);
  const w = r.w + lift;
  const t = Math.min(0.999, Math.abs(x) / w);
  return [x, y, r.z + front * (r.d + lift) * Math.pow(1 - Math.pow(t, r.n), 1 / r.n)];
}

/** Guscio attorno al profilo, gonfiato di `lift`: maglie, corazze, cinture, orli. */
export function wrap(p: Profile, ys: readonly number[], lift: number, color: string, o: LoftOpts & { tone?: (y: number, i: number) => Partial<Ring> } = {}): THREE.BufferGeometry {
  return loft(
    ys.map((y, i) => {
      const r = p.at(y);
      return { p: [0, y, r.z] as V3, w: r.w + lift, d: r.d + lift, n: r.n, ...o.tone?.(y, i) };
    }),
    color,
    { seg: 14, a: 0.004, b: 0.004, ...o },
  );
}

/** I ritagli non hanno spessore: il contorno scuro li salta (vedi `outline` in models.ts). */
function piatta(g: THREE.BufferGeometry) {
  g.userData.piatto = true;
  return g;
}

/**
 * Ritaglio piatto appoggiato su una superficie (occhi, bocca, macchie, stemmi): il contorno è in
 * coordinate x,y e `z(x, y)` dà la superficie. Niente spessore, quindi niente blocchetti che sporgono.
 * `spread` infittisce il ritaglio perché segua la curva invece di tagliarla.
 */
export function decal(pts: readonly (readonly [number, number])[], surf: (x: number, y: number) => number, lift: number, color: string, shade?: (x: number, y: number) => number): THREE.BufferGeometry {
  const pos: number[] = [];
  const cols: number[] = [];
  const idx: number[] = [];
  let cx = 0;
  let cy = 0;
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [u, v] = pts[(i + 1) % pts.length];
    cx += x;
    cy += y;
    area += x * v - u * y;
  }
  cx /= pts.length;
  cy /= pts.length;
  const put = (x: number, y: number) => {
    pos.push(x, y, surf(x, y) + lift);
    pushCol(cols, color, undefined, shade?.(x, y) ?? 1);
  };
  const n = pts.length;
  // i ritagli piccoli non hanno bisogno dell'anello di mezzo: basta un ventaglio dal bordo
  if (pts.every(([x, y]) => Math.hypot(x - cx, y - cy) < 0.055)) {
    for (const [x, y] of pts) put(x, y);
    for (let i = 1; i < n - 1; i++) area > 0 ? idx.push(0, i, i + 1) : idx.push(0, i + 1, i);
    return piatta(done(pos, cols, idx));
  }
  put(cx, cy);
  for (const k of [0.55, 1]) for (const [x, y] of pts) put(cx + (x - cx) * k, cy + (y - cy) * k);
  const tri = (a: number, b: number, c: number) => (area > 0 ? idx.push(a, b, c) : idx.push(a, c, b));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(0, 1 + i, 1 + j);
    tri(1 + i, 1 + n + i, 1 + n + j);
    tri(1 + i, 1 + n + j, 1 + j);
  }
  return piatta(done(pos, cols, idx));
}

/** Contorno di un ovale (con squadratura): per occhi, macchie e toppe. */
export function oval(cx: number, cy: number, w: number, h: number, n = 2, seg = 10, rot = 0): [number, number][] {
  const out: [number, number][] = [];
  const e = 2 / n;
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    const x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), e) * w;
    const y = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e) * h;
    out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return out;
}

/** Striscia spessa lungo una linea (sopracciglia, bocca, cicatrici), più sottile alle punte. */
export function stroke(line: readonly (readonly [number, number])[], t: number, t0 = 0.4, t1 = 0.4): [number, number][] {
  const up: [number, number][] = [];
  const dn: [number, number][] = [];
  const n = line.length;
  for (let i = 0; i < n; i++) {
    const a = line[Math.max(0, i - 1)];
    const b = line[Math.min(n - 1, i + 1)];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u = i / (n - 1);
    const k = (u < 0.5 ? t0 + (1 - t0) * u * 2 : 1 + (t1 - 1) * (u - 0.5) * 2) * t * 0.5;
    const nx = (-(b[1] - a[1]) / L) * k;
    const ny = ((b[0] - a[0]) / L) * k;
    up.push([line[i][0] + nx, line[i][1] + ny]);
    dn.push([line[i][0] - nx, line[i][1] - ny]);
  }
  return [...up, ...dn.reverse()];
}

/** Come `decal`, ma per una linea spessa anche curva (bocca, ciglia, sopracciglia): triangolata a nastro. */
export function ribbon(line: readonly (readonly [number, number])[], t: number, surf: (x: number, y: number) => number, lift: number, color: string, t0 = 0.4, t1 = 0.4): THREE.BufferGeometry {
  const o = stroke(line, t, t0, t1);
  const n = line.length;
  const pos: number[] = [];
  const cols: number[] = [];
  const idx: number[] = [];
  for (const [x, y] of o) {
    pos.push(x, y, surf(x, y) + lift);
    pushCol(cols, color, undefined, 1);
  }
  // o[i] è il bordo di sopra, o[2n-1-i] quello di sotto
  // il verso si misura: una linea ripida (rughe, cicatrici) può girarsi anche andando verso destra
  let area = 0;
  for (let i = 0; i < o.length; i++) { const [x, y] = o[i], [u, v] = o[(i + 1) % o.length]; area += x * v - u * y; }
  const flip = area > 0;
  for (let i = 0; i < n - 1; i++) {
    const a = i, b = i + 1, c = 2 * n - 2 - i, d = 2 * n - 1 - i;
    if (flip) idx.push(a, c, d, a, b, c);
    else idx.push(a, d, c, a, c, b);
  }
  return piatta(done(pos, cols, idx));
}

/** Punti di una curva morbida tra quelli dati. */
export function curve(pts: readonly V3[], n: number): V3[] {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return c.getPoints(n).map((p) => [p.x, p.y, p.z] as V3);
}
