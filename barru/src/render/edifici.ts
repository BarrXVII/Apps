// Case, botteghe, chiese, torri e rovine: muri con lo zoccolo di pietra, telai di legno veri,
// tetti a tegole posate una per una, finestre con le imposte, comignoli e abbaini.
// Ogni edificio è una mesh per ciò che sbiadisce insieme (tetto, muri) e una per le luci.
import * as THREE from 'three';
import { blocco, caso, Forme, placca, ramo, rullo, tornito, type Fascia, type Posa } from './forme';

const LEGNO_S = '#4a3020';
const LEGNO = '#6a4428';
const LEGNO_C = '#8a5c36';
const FERRO = '#2a2622';

/** Un lato di muro: `u` corre lungo il muro, `out` esce dalla faccia. */
export class Lato {
  constructor(
    private F: Forme,
    private ax: 'x' | 'z',
    private p: number,
    private s: number,
  ) {}
  get nord() {
    return this.ax === 'x' && this.s < 0;
  }
  su(F: Forme) {
    return new Lato(F, this.ax, this.p, this.s);
  }
  box(u: number, y: number, w: number, h: number, out: number, dep: number, color: string, f: Fascia = 'legno', rot = 0, o: Posa = {}) {
    // il pezzo nasce rivolto a +z e si gira verso l'esterno del muro
    if (this.ax === 'x') this.F.pezzo(placca(w, h, dep), u, y, this.p + this.s * out, color, { f, ry: this.s > 0 ? 0 : Math.PI, rz: this.s * rot, ord: 'YXZ', ombra: false, ...o });
    else this.F.pezzo(placca(w, h, dep), this.p + this.s * out, y, u, color, { f, ry: (this.s * Math.PI) / 2, rz: -this.s * rot, ord: 'YXZ', ombra: false, ...o });
  }
  geo(g: THREE.BufferGeometry, u: number, y: number, out: number, color: string, o: Posa = {}) {
    if (this.ax === 'x') this.F.pezzo(g, u, y, this.p + this.s * out, color, { ry: this.s > 0 ? 0 : Math.PI, ...o });
    else this.F.pezzo(g, this.p + this.s * out, y, u, color, { ry: (this.s * Math.PI) / 2, ...o });
  }
}

const SASSI = ['#8d867c', '#7c766d', '#9a9388', '#6f6a63'];

/** Veste un lato: zoccolo di pietra e, secondo lo stile, telaio a graticcio, assi o corsi di pietra. */
export function vesti(L: Lato, u0: number, u1: number, h: number, stile: string, muro: string, piani = 1, dentro = false) {
  const w = u1 - u0;
  // la camera guarda sempre da sud: i muri verso nord non si vedono mai
  if (w < 0.3 || L.nord) return;
  const mid = (u0 + u1) / 2;
  // zoccolo: conci di pietra a due toni
  if (!dentro) {
    const n = Math.max(1, Math.round(w / 0.62));
    for (let i = 0; i < n; i++) L.box(u0 + ((i + 0.5) * w) / n, 0.13, w / n - 0.015, 0.26 + (caso(i, u0, h) - 0.5) * 0.05, 0.03, 0.12, SASSI[Math.floor(caso(i, u0, 3) * 4)], 'pietra');
  }
  const y0 = dentro ? 0 : 0.26;
  if (stile === 'graticcio') {
    const travi = [y0 + 0.06, ...(piani > 1 ? [h * 0.27, h * 0.52, h * 0.78] : [h * 0.56]), h - 0.07];
    travi.forEach((y, i) => L.box(mid, y, w, i === 0 || i === travi.length - 1 || (piani > 1 && i === 2) ? 0.14 : 0.1, 0.02, 0.1, i % 2 ? LEGNO : LEGNO_S));
    const n = Math.max(2, Math.round(w / 0.95));
    for (let i = 0; i <= n; i++) {
      const u = u0 + 0.07 + (i / n) * (w - 0.14);
      L.box(u, (y0 + h) / 2, i === 0 || i === n ? 0.16 : 0.11, h - y0, 0.025, i === 0 || i === n ? 0.13 : 0.1, i % 2 ? LEGNO : LEGNO_S);
    }
    // saette nei campi d'angolo e nel piano di sopra
    const bw = (w - 0.14) / n;
    const saetta = (i: number, a: number, b: number, dir: number) => {
      const u = u0 + 0.07 + (i + 0.5) * bw;
      const hh = b - a;
      L.box(u, (a + b) / 2, Math.hypot(bw, hh) - 0.12, 0.09, 0.015, 0.08, LEGNO, 'legno', dir * Math.atan2(hh, bw));
    };
    const lo = travi[0], hi = travi[1];
    saetta(0, lo, hi, 1);
    if (n > 1) saetta(n - 1, lo, hi, -1);
    if (piani > 1)
      for (let i = 0; i < n; i++) if ((i + Math.floor(u0)) % 2 === 0) saetta(i, travi[2], travi[3], i % 4 ? 1 : -1);
  } else if (stile === 'legno') {
    const n = Math.round((h - y0) / 0.21);
    const hh = (h - y0) / n;
    for (let i = 0; i < n; i++) L.box(mid, y0 + (i + 0.5) * hh, w + (i % 2 ? 0.1 : 0.02), hh - 0.012, 0.02, 0.09, muro, 'legno', 0, { k: 0.86 + caso(i, u0, 7) * 0.32 });
    for (const u of [u0 + 0.05, u1 - 0.05]) L.box(u, (y0 + h) / 2, 0.15, h - y0, 0.05, 0.13, LEGNO_S);
  } else {
    // pietra: conci che sporgono qua e là e cantonali chiari alternati
    const n = Math.round((h - y0) / 0.27);
    const hh = (h - y0) / n;
    for (let i = 0; i < n; i++) {
      const y = y0 + (i + 0.5) * hh;
      const m = Math.max(1, Math.floor(w / 0.75));
      for (let k = 0; k < m; k++) {
        const r = caso(k, i, u0 * 3);
        if (r < (dentro ? 0.68 : 0.42)) continue;
        const ww = 0.3 + caso(i, k, 5) * 0.3;
        L.box(u0 + 0.35 + ((k + caso(k, i, 2) * 0.7) * (w - 0.7)) / m, y, ww, hh - 0.03, 0.0, 0.06 + r * 0.05, muro, 'pietra', 0, { k: 0.72 + caso(k, i, 9) * 0.55 });
      }
      for (const [u, s] of [[u0, 1], [u1, -1]] as const) {
        const ww = i % 2 ? 0.42 : 0.26;
        L.box(u + (s * ww) / 2 - s * 0.03, y, ww, hh - 0.012, 0.015, 0.12, i % 2 ? '#a8a194' : '#968f84', 'pietra');
      }
    }
    if (piani > 1) L.box(mid, h * 0.52, w + 0.06, 0.11, 0.04, 0.14, '#a8a194', 'pietra');
  }
}

/** Finestra: vano, vetri accesi con la croce, cornice, imposte colorate, davanzale coi fiori. */
export function finestra(L: Lato, G: Lato, u: number, y: number, w: number, h: number, imposte: string | null, fiori: boolean, cornice = LEGNO_S, vetro = '#ffc766') {
  L.box(u, y, w + 0.16, h + 0.16, 0.05, 0.12, cornice);
  G.box(u, y, w, h, 0.106, 0.02, vetro, 'liscio', 0, { k: 0.78 });
  L.box(u, y, 0.035, h, 0.125, 0.03, cornice);
  L.box(u, y + h * 0.08, w, 0.035, 0.125, 0.03, cornice);
  L.box(u, y - h / 2 - 0.09, w + 0.26, 0.06, 0.12, 0.2, LEGNO_C);
  if (imposte)
    for (const s of [-1, 1]) {
      const iw = w * 0.52;
      L.box(u + s * (w / 2 + 0.07 + iw / 2), y, iw, h + 0.12, 0.09, 0.05, imposte);
      L.box(u + s * (w / 2 + 0.07 + iw / 2), y + h * 0.12, iw - 0.05, 0.06, 0.12, 0.03, imposte, 'legno', 0, { k: 0.6 });
    }
  if (fiori) {
    L.box(u, y - h / 2 - 0.17, w + 0.14, 0.13, 0.21, 0.15, '#7a4a2a');
    for (let i = 0; i < 3; i++) {
      const uu = u - w / 2 + 0.05 + (i * (w - 0.1)) / 2;
      L.geo(new THREE.OctahedronGeometry(1, 0).scale(0.11, 0.08, 0.08), uu, y - h / 2 - 0.085, 0.22, i % 2 ? '#4e7a34' : '#5f8f3e', { p: { giu: 0.6, su: 1.2 } });
      L.geo(new THREE.OctahedronGeometry(0.045, 0), uu + 0.03, y - h / 2 - 0.02, 0.25, ['#d0566c', '#d8b444', '#d8d2cc', '#9a6cc0'][(i + Math.floor(u * 2) + 40) % 4], { p: { giu: 0.9, su: 1.2 } });
    }
  }
}

/** Porta di assi con l'arco di pietra (o l'architrave di legno), borchie, maniglia e gradino. */
export function porta(L: Lato, u: number, w: number, h: number, color: string, pietra: boolean) {
  const c = pietra ? '#a39c90' : LEGNO_S;
  const f: Fascia = pietra ? 'pietra' : 'legno';
  for (const s of [-1, 1]) L.box(u + s * (w / 2 + 0.07), h / 2, 0.15, h, 0.06, 0.16, c, f);
  L.box(u, h + 0.06, w + 0.36, 0.17, 0.07, 0.2, c, f);
  const n = 4;
  for (let i = 0; i < n; i++) L.box(u - w / 2 + ((i + 0.5) * w) / n, h / 2, w / n - 0.012, h, 0.05, 0.08, color, 'legno', 0, { k: 0.85 + (i % 2) * 0.25 });
  for (const y of [h * 0.22, h * 0.78]) L.box(u - w * 0.06, y, w * 0.8, 0.055, 0.1, 0.02, FERRO, 'liscio');
  L.geo(new THREE.OctahedronGeometry(0.045, 0), u + w * 0.34, h * 0.48, 0.12, '#d0a84a');
  L.box(u, 0.045, w + 0.42, 0.09, 0.2, 0.36, '#8d867c', 'pietra');
}

export interface Falda {
  cx: number;
  cz: number;
  /** quota di gronda */
  y: number;
  /** larghezza da gronda a gronda, lunghezza del colmo, altezza del colmo sulla gronda */
  span: number;
  len: number;
  h: number;
  /** il colmo corre lungo x */
  lungoX: boolean;
}

/**
 * Tetto a due falde con le tegole vere: ogni tegola è una lastra che si alza sulla fila sotto, con
 * tono e altezza un po' diversi; la falda è appena incurvata verso la gronda. `T` riceve le tegole
 * (colore bianco: lo dà il materiale), `F` il colmo, le tavole di bordo e i travicelli.
 */
export function tetto(T: Forme, F: Forme | null, r: Falda, o: { passo?: number; tavola?: string; rotto?: (a: number, s: number) => boolean; colmo?: string } = {}) {
  const passo = o.passo ?? 0.42;
  const half = r.span / 2;
  const L = Math.hypot(half, r.h);
  const file = Math.max(3, Math.round(L / (passo * 0.86)));
  const nT = Math.max(3, Math.round(r.len / passo));
  const w = r.len / nT;
  const P = (s: number) => ({ d: half * (1 - s), y: r.h * (s - 0.1 * Math.sin(Math.PI * s)) });
  const pos: number[] = [];
  const col: number[] = [];
  const labbri: number[] = [];
  const put = (a: number, d: number, y: number, side: number) => (r.lungoX ? [r.cx + a, r.y + y, r.cz + side * d] : [r.cx + side * d, r.y + y, r.cz + a]);
  const q = (a: number[], b: number[], c: number[], d: number[], k: number, flip: boolean) => {
    if (flip) pos.push(...a, ...c, ...b, ...a, ...d, ...c);
    else pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) col.push(k, k, k);
  };
  // il sottotetto (due falde lisce) va per primo e basta lui per l'ombra; le tegole non la fanno
  let sotto = 0;
  if (!o.rotto) {
    for (const side of [1, -1])
      for (let i = 0; i < 4; i++) {
        const a = P(i / 4), b = P((i + 1) / 4);
        const e = r.len / 2 - 0.03;
        q(put(-e, a.d, a.y - 0.05, side), put(e, a.d, a.y - 0.05, side), put(e, b.d, b.y - 0.05, side), put(-e, b.d, b.y - 0.05, side), 0.26, r.lungoX ? side < 0 : side > 0);
      }
    sotto = pos.length / 3;
  }
  for (const side of [1, -1]) {
    const flip = r.lungoX ? side < 0 : side > 0;
    for (let i = 0; i < file; i++) {
      const s0 = i / file, s1 = (i + 1) / file;
      const A = P(s0), B = P(s1);
      const off = i % 2 ? 0.5 : 0;
      for (let k = -1; k < nT; k++) {
        const a0 = Math.max(-r.len / 2, -r.len / 2 + (k + off) * w);
        // la fuga tra due tegole lascia vedere il sottotetto scuro
        const a1 = Math.min(r.len / 2, -r.len / 2 + (k + 1 + off) * w - 0.028);
        if (a1 - a0 < 0.02) continue;
        if (o.rotto?.((a0 + a1) / 2, s0)) continue;
        const h1 = caso(k + 40, i, side + r.cx), h2 = caso(i, k + 9, side + r.cz);
        const t = 0.055 + h1 * 0.03;
        // toni: file alterne, tegole scolorite o scure qua e là, la gronda più scura
        const tone = (0.72 + h2 * 0.46) * (h1 > 0.93 ? 1.3 : h1 < 0.06 ? 0.7 : 1) * (0.86 + 0.2 * s0);
        const D = 0.018;
        const p0 = put(a0, A.d + D, A.y + t, side), p1 = put(a1, A.d + D, A.y + t, side), p2 = put(a1, B.d, B.y + 0.02, side), p3 = put(a0, B.d, B.y + 0.02, side);
        q(p0, p1, p2, p3, tone, flip);
        // labbro in ombra della tegola
        const l0 = put(a0, A.d + D - 0.006, A.y - 0.03, side), l1 = put(a1, A.d + D - 0.006, A.y - 0.03, side);
        labbri.push(pos.length / 3);
        q(l0, l1, p1, p0, tone * 0.5, flip);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // il labbro prende la luce della sua falda: rivolto al sole si accendeva in righe chiare
  const gn = g.getAttribute('normal') as THREE.BufferAttribute;
  for (const v of labbri) for (let j = 0; j < 6; j++) gn.setXYZ(v + j, gn.getX(v - 6), gn.getY(v - 6), gn.getZ(v - 6));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  // un po' di grana: ogni tegola prende un pezzetto diverso della fascia di pietra
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i += 6) {
    const u = caso(i, r.cx) * 0.8, C = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let j = 0; j < 6; j++) uv.setXY(i + j, u + C[j][0] * 0.1, 0.55 + C[j][1] * 0.1);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // due parti: il sottotetto fa ombra, le tegole no
  if (sotto) {
    const taglia = (da: number, a: number, ombra: boolean) => {
      const t = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'uv', 'color']) {
        const at = g.getAttribute(k) as THREE.BufferAttribute;
        t.setAttribute(k, new THREE.BufferAttribute((at.array as Float32Array).slice(da * at.itemSize, a * at.itemSize), at.itemSize));
      }
      t.userData.ombra = ombra;
      return t;
    };
    T.parts.push(taglia(0, sotto, true), taglia(sotto, pos.length / 3, false));
  } else T.parts.push(g);
  if (!F) return;
  const tav = o.tavola ?? LEGNO_S;
  const at = (a: number, d: number, y: number, side: number) => put(a, d, y, side);
  // colmo: coppi a cavallo della cima, uno sull'altro
  const nc = Math.max(3, Math.round(r.len / 0.5));
  if (!o.rotto)
    for (let i = 0; i < nc; i++) {
      const [x, y, z] = at(-r.len / 2 + ((i + 0.5) * r.len) / nc, 0, r.h + 0.02 + (i % 2) * 0.018, 1);
      const cw = r.len / nc + 0.03;
      T.pezzo(blocco(r.lungoX ? cw : 0.24, 0.13, r.lungoX ? 0.24 : cw, 0.04), x, y, z, '#ffffff', { f: 'pietra', k: 0.8 + caso(i, r.cx) * 0.25 });
    }
  // tavole di bordo sui timpani, spezzate in due per seguire la curva, con la punta che spunta
  for (const e of [-1, 1])
    for (const side of [1, -1]) {
      if (o.rotto && e > 0) continue;
      const S = [0, 0.5, 1];
      for (let i = 0; i < 2; i++) {
        const a = P(S[i]), b = P(S[i + 1]);
        const ll = Math.hypot(a.d - b.d, b.y - a.y);
        const ang = Math.atan2(b.y - a.y, a.d - b.d);
        const [x, y, z] = at(e * (r.len / 2 + 0.02), (a.d + b.d) / 2, (a.y + b.y) / 2 - 0.02, side);
        if (r.lungoX) F.asse(0.09, 0.2, ll + 0.06, x, y, z, tav, { rx: side * ang });
        else F.asse(ll + 0.06, 0.2, 0.09, x, y, z, tav, { rz: -side * ang });
      }
    }
  // travicelli sotto la gronda
  const m = Math.round(r.len / 0.55);
  for (const side of [1, -1])
    for (let i = 0; i < m; i++) {
      const a = -r.len / 2 + ((i + 0.5) * r.len) / m;
      if (o.rotto?.(a, 0)) continue;
      const [x, y, z] = at(a, half - 0.13, -0.045, side);
      F.asse(r.lungoX ? 0.08 : 0.24, 0.08, r.lungoX ? 0.24 : 0.08, x, y, z, LEGNO);
    }
}

/** Timpano: triangolo di muro sotto il tetto, col telaio o i conci dello stile. */
export function timpano(F: Forme, r: Falda, e: number, sp: number, stile: string, muro: string, G?: Forme) {
  if (!r.lungoX && e < 0) return; // verso nord: mai in vista
  const half = r.span / 2 - 0.12;
  const at = r.len / 2 - sp;
  const sh = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(half * 0.5, r.h * 0.385), new THREE.Vector2(0, r.h * 0.94), new THREE.Vector2(-half * 0.5, r.h * 0.385)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false });
  g.deleteAttribute('uv');
  g.translate(0, 0, -0.06);
  const L = r.lungoX ? new Lato(F, 'z', r.cx + e * at, e) : new Lato(F, 'x', r.cz + e * at, e);
  const c = r.lungoX ? r.cz : r.cx;
  if (r.lungoX) F.pezzo(g, r.cx + e * at, r.y, r.cz, muro, { ry: (e * Math.PI) / 2, f: stile === 'pietra' ? 'pietra' : stile === 'legno' ? 'legno' : 'intonaco' });
  else F.pezzo(g, r.cx, r.y, r.cz + e * at, muro, { ry: e > 0 ? 0 : Math.PI, f: stile === 'pietra' ? 'pietra' : stile === 'legno' ? 'legno' : 'intonaco' });
  if (stile === 'pietra') {
    for (let i = 0; i < 7; i++) L.box(c + (caso(i, e, r.cx) - 0.5) * half * (1.2 - (i % 3) * 0.35), r.y + 0.18 + (i % 3) * r.h * 0.2, 0.3, 0.18, 0.07, 0.05, muro, 'pietra', 0, { k: 0.75 + caso(i, r.cz) * 0.5 });
  } else {
    L.box(c, r.y + 0.08, half * 1.96, 0.14, 0.08, 0.08, LEGNO_S);
    L.box(c, r.y + r.h * 0.42, 0.12, r.h * 0.8, 0.075, 0.07, LEGNO);
    for (const s of [-1, 1]) L.box(c + s * half * 0.26, r.y + r.h * 0.24, half * 0.62, 0.09, 0.07, 0.06, LEGNO, 'legno', s * 0.75);
  }
  // occhio di luce nel timpano
  if (G) {
    L.geo(rullo(0.17, 0.17, 0.08, 8), c, r.y + r.h * 0.36, 0.11, LEGNO_S, r.lungoX ? { rz: Math.PI / 2, ry: 0 } : { rx: Math.PI / 2, ry: 0 });
    L.su(G).geo(rullo(0.11, 0.11, 0.03, 8), c, r.y + r.h * 0.36, 0.15, '#ffc766', r.lungoX ? { rz: Math.PI / 2, ry: 0, k: 0.8 } : { rx: Math.PI / 2, ry: 0, k: 0.8 });
  }
}

/** Comignolo di pietra con la cappa e i due vasi di coccio. */
export function comignolo(F: Forme, x: number, y0: number, y1: number, z: number, color = '#8a7466') {
  const n = Math.max(2, Math.round((y1 - y0) / 0.2));
  const hh = (y1 - y0) / n;
  for (let i = 0; i < n; i++) F.sasso(0.38 + (i % 2) * 0.03, hh - 0.01, 0.38 + (i % 2) * 0.03, x, y0 + (i + 0.5) * hh, z, color, { k: 0.8 + caso(i, x, z) * 0.35 });
  F.sasso(0.52, 0.09, 0.52, x, y1 + 0.04, z, '#a39c90');
  for (const s of [-1, 1]) F.pezzo(tornito([[0, 0], [0.08, 0], [0.065, 0.16], [0.085, 0.2], [0.05, 0.2], [0, 0.16]], 7), x + s * 0.11, y1 + 0.08, z, '#b0603a');
}

/** Abbaino sulla falda davanti (sud): cassettina con la finestra accesa e il suo tettuccio. */
export function abbaino(T: Forme, F: Forme, G: Forme, x: number, r: Falda, muro: string) {
  const w = 0.86;
  const y = r.y + r.h * 0.3;
  const zf = r.cz + r.span / 2 - (r.span / 2) * 0.27;
  const h = 0.62;
  const dep = (h + 0.42) * (r.span / 2 / r.h) + 0.2;
  F.pezzo(blocco(w, h + 0.2, dep), x, y + h / 2 - 0.1, zf - dep / 2, muro, { f: 'intonaco' });
  const L = new Lato(F, 'x', zf, 1);
  for (const s of [-1, 1]) L.box(x + s * (w / 2 - 0.05), y + h / 2 - 0.1, 0.12, h + 0.2, 0.02, 0.1, LEGNO_S);
  finestra(L, new Lato(G, 'x', zf, 1), x, y + h * 0.5, 0.34, 0.34, null, false);
  tetto(T, F, { cx: x, cz: zf - dep / 2 + 0.08, y: y + h, span: w + 0.34, len: dep + 0.18, h: 0.42, lungoX: false }, { passo: 0.32 });
  const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, 0.38)]);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false });
  g.deleteAttribute('uv');
  F.pezzo(g, x, y + h, zf - 0.05, muro, { f: 'intonaco' });
}

/** Emblema dell'insegna: la sagoma dice che bottega è, anche da lontano. */
export function emblema(F: Forme, shop: string, x: number, y: number, z: number, s: number, color: string) {
  const b = (w: number, h: number, dx: number, dy: number, c: string, rz = 0) => F.pezzo(blocco(w, h, 0.05), x + dx, y + dy, z + s * 0.055, c, { rz });
  const o = (r: number, dx: number, dy: number, c: string, ry2 = r) => F.pezzo(rullo(r, ry2, 0.06, 8), x + dx, y + dy, z + s * 0.055, c, { rx: Math.PI / 2 });
  const L = '#f0e6cc', M = '#c4cad4';
  switch (shop) {
    case 'fabbro':
      b(0.07, 0.3, 0, -0.04, '#a8713e', -0.5);
      b(0.24, 0.13, 0.05, 0.08, M, -0.5);
      break;
    case 'maestro':
      b(0.05, 0.36, 0, 0, M, 0.7);
      b(0.05, 0.36, 0, 0, M, -0.7);
      b(0.16, 0.045, -0.09, -0.08, '#d0a84a', 0.7 + Math.PI);
      b(0.16, 0.045, 0.09, -0.08, '#d0a84a', -0.7);
      break;
    case 'erboristeria':
      o(0.12, 0, -0.05, color);
      b(0.08, 0.14, 0, 0.1, color);
      b(0.13, 0.05, 0, 0.17, '#c8a878');
      break;
    case 'taverna':
      b(0.19, 0.24, -0.03, -0.03, '#e0a83a');
      b(0.23, 0.08, -0.03, 0.11, L);
      b(0.05, 0.15, 0.11, -0.02, '#e0a83a');
      break;
    case 'sarto':
      b(0.12, 0.28, 0, -0.02, color);
      b(0.26, 0.09, 0, 0.09, color);
      break;
    case 'galleria':
      b(0.3, 0.26, 0, 0, '#d0a84a');
      b(0.2, 0.16, 0, 0, color, 0);
      break;
    case 'falegname':
      b(0.3, 0.1, -0.02, 0.02, M, 0.25);
      b(0.1, 0.12, 0.14, 0.06, '#a8713e', 0.25);
      break;
    case 'emporio':
      o(0.13, 0, -0.04, '#d8b070');
      b(0.08, 0.09, 0, 0.11, '#a8713e');
      break;
    case 'municipio':
      b(0.24, 0.16, 0, 0.05, color);
      b(0.17, 0.17, 0, -0.03, color, Math.PI / 4);
      break;
    case 'casa':
      b(0.2, 0.16, 0, -0.06, L);
      b(0.19, 0.19, 0, 0.05, color, Math.PI / 4);
      break;
    default:
      b(0.2, 0.2, 0, 0, color, Math.PI / 4);
  }
}

export { LEGNO, LEGNO_C, LEGNO_S, FERRO, ramo };
