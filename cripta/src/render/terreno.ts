// Il terreno del mondo aperto, composto dalla scheda grafica a ogni pixel: niente texture enormi da
// dipingere, niente pezzi sfocati che si rifiniscono camminando. Ogni tipo di suolo ha una texture
// a pixel fitta (32 per casella) che si ripete; una mappa minuscola dice che suolo c'è in ogni
// casella, e i confini tra due suoli sono curve frastagliate, col bordo d'erba che fa ombra.
import * as THREE from 'three';
import { G, O, REGIONS, REGION_IDS, type OverworldData } from '../game/overworld';
import { seeded, valueNoise } from './pixel';

/** pixel per casella delle texture del suolo, e caselle prima che si ripetano */
export const SUOLO_PX = 32;
export const SUOLO_LATO = 8;
const M = SUOLO_PX * SUOLO_LATO;
/** campioni per casella della mappa delle ombre a terra */
const OMBRA_PX = 4;
const TIPI = 14;

/** colori di ogni suolo; l'erba cambia con la regione */
const TINTE: string[] = [];
TINTE[G.ERBA] = '#62803e';
TINTE[G.SENTIERO] = '#8a7350';
TINTE[G.ACQUA] = '#2f5878';
TINTE[G.FANGO] = '#544a34';
TINTE[G.PIETRA] = '#77736a';
TINTE[G.CENERE] = '#4c403a';
TINTE[G.PALUDE] = '#43503a';
TINTE[G.PONTE] = '#86603a';
TINTE[G.PIAZZA] = '#938b7e';
TINTE[G.SABBIA] = '#cfae70';
TINTE[G.NEVE] = '#e2eaf2';
TINTE[G.GHIACCIO] = '#9ccbe8';
TINTE[G.MUSCHIO] = '#41385a';
TINTE[G.TAVOLATO] = '#8a6440';

/** chi sta sopra: il suolo più alto sfrangia sul più basso e gli fa ombra sul bordo */
const QUOTA: number[] = [];
for (const [k, v] of [[G.ERBA, 3], [G.MUSCHIO, 3], [G.NEVE, 3], [G.CENERE, 2], [G.SABBIA, 2], [G.PALUDE, 2], [G.PIETRA, 1.5], [G.PIAZZA, 1.5], [G.SENTIERO, 1], [G.FANGO, 0.8], [G.GHIACCIO, 0.6], [G.ACQUA, 0], [G.PONTE, 4], [G.TAVOLATO, 4]] as const) QUOTA[k] = v;

/** Quanto è scura l'ombra che un ostacolo proietta per terra (raggio in caselle). */
function ombraDi(o: number): number {
  switch (o) {
    case O.QUERCIA:
      return 0.95;
    case O.ABETE:
    case O.PINO_NEVE:
      return 0.8;
    case O.SECCO:
      return 0.45;
    case O.ROCCIA:
    case O.ROVINA:
      return 0.6;
    case O.RUPE:
    case O.CASA:
      return 0.9;
    case O.LAPIDE:
    case O.CESPUGLIO:
    case O.CACTUS:
      return 0.4;
    case O.GHIACCIOLO:
      return 0.35;
    case O.FUNGO_GIGANTE:
      return 1;
    default:
      return 0;
  }
}

// ───────────────────────── le texture dei suoli ─────────────────────────

/** una tela di toni (1 = il colore pieno del suolo) che si ripete senza giunture */
class Tela {
  v = new Float32Array(M * M).fill(1);
  /** pixel che hanno un colore proprio (brace, spore, muschio): 0xRRGGBB + 1, 0 = nessuno */
  c = new Uint32Array(M * M);
  at(x: number, y: number) {
    return (((y % M) + M) % M) * M + (((x % M) + M) % M);
  }
  tutti(f: (x: number, y: number) => number) {
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) this.v[y * M + x] = f(x, y);
  }
  /** pixel con tono e, se serve, un colore suo */
  px(x: number, y: number, v: number, c = 0) {
    const p = this.at(Math.floor(x), Math.floor(y));
    this.v[p] = v;
    this.c[p] = c ? c + 1 : 0;
  }
  per(x: number, y: number, k: number) {
    this.v[this.at(Math.floor(x), Math.floor(y))] *= k;
  }
  /** sasso tondeggiante: luce in alto a sinistra, ombra sotto a destra */
  sasso(cx: number, cy: number, rx: number, ry: number, t: number) {
    for (let dy = -Math.ceil(ry) - 2; dy <= ry + 2; dy++)
      for (let dx = -Math.ceil(rx) - 2; dx <= rx + 2; dx++) {
        const p = this.at(Math.floor(cx) + dx, Math.floor(cy) + dy);
        const e = (dx / rx) ** 2 + (dy / ry) ** 2;
        const o = ((dx - 1) / rx) ** 2 + ((dy - 1.3) / ry) ** 2;
        if (e <= 1) {
          this.v[p] = t * (1.02 - (dx / rx) * 0.13 - (dy / ry) * 0.2) + (dx < 0 && dy < 0 && e > 0.4 ? 0.09 : 0);
          this.c[p] = 0;
        } else if (o <= 1.15) this.v[p] *= 0.72;
      }
  }
  /** crepa che cammina e si biforca */
  crepa(x: number, y: number, a: number, n: number, r: () => number, k = 0.55, colore = 0) {
    for (let i = 0; i < n; i++) {
      if (colore && i > 2 && i < n - 3) this.px(x, y, 1, colore);
      else this.per(x, y, k);
      this.per(x, y + 1, 1.1);
      a += (r() - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a);
      if (r() < 0.05 && n - i > 7) this.crepa(x, y, a + (r() < 0.5 ? 0.9 : -0.9), Math.floor((n - i) * 0.5), r, k, colore);
    }
  }
}

/** celle irregolari che si ripetono: [distanza dal bordo, numero della cella 0-1, scarto x, scarto y] */
function celle(r: () => number, sx: number, sy: number, storto: number) {
  const P = Array.from({ length: sx * sy }, () => [r(), r(), r()]);
  const out: [number, number, number, number] = [0, 0, 0, 0];
  return (x: number, y: number) => {
    const X = (x / M) * sx, Y = (y / M) * sy, x0 = Math.floor(X), y0 = Math.floor(Y);
    let d1 = 9, d2 = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const q = P[((((y0 + j) % sy) + sy) % sy) * sx + ((((x0 + i) % sx) + sx) % sx)];
        const dx = x0 + i + 0.5 + (q[0] - 0.5) * storto - X, dy = y0 + j + 0.5 + (q[1] - 0.5) * storto - Y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          out[1] = q[2];
          out[2] = dx;
          out[3] = dy;
        } else if (d < d2) d2 = d;
      }
    out[0] = d2 - d1;
    return out;
  };
}

const passi = (v: number, n: number) => Math.round(v * n) / n;

/** Dipinge la texture di un suolo. */
function dipingiSuolo(k: number): Tela {
  const t = new Tela();
  const r = seeded(301 + k * 57);
  const n8 = valueNoise(r, 8), n16 = valueNoise(r, 16), n32 = valueNoise(r, 32), n64 = valueNoise(r, 64);
  const largo = (x: number, y: number) => n8(x / 32, y / 32), medio = (x: number, y: number) => n16(x / 16, y / 16), fine = (x: number, y: number) => n64(x / 4, y / 4), min = (x: number, y: number) => n32(x / 8, y / 8);
  if (k === G.ERBA) {
    // un tappeto: zolle di tono diverso, poi fili uno sopra l'altro, dal più lontano al più vicino
    t.tutti((x, y) => 0.8 + passi(medio(x, y) * 0.6 + min(x, y) * 0.4, 5) * 0.16 + (fine(x, y) - 0.5) * 0.08);
    const N = 3400;
    for (let i = 0; i < N; i++) {
      const x = r() * M, y = (i / N) * M + r() * 5;
      const z = medio(x, y);
      const h = 2 + r() * 3 + (z > 0.55 ? 2 : 0), pende = (r() - 0.5) * 1.1;
      const tono = 0.84 + r() * 0.2 + (z - 0.5) * 0.16;
      for (let q = 0; q < h; q++) t.px(x + pende * q * 0.5, y - q, tono * (0.8 + (q / h) * 0.42));
      t.per(x + 1, y + 1, 0.86);
    }
    // qualche foglia larga di trifoglio
    for (let i = 0; i < 60; i++) {
      const x = r() * M, y = r() * M, v = 1.02 + r() * 0.12;
      for (const [ox, oy] of [[0, 0], [2, 0], [1, -2]]) {
        t.px(x + ox, y + oy, v);
        t.px(x + ox + 1, y + oy, v * 0.9);
        t.px(x + ox, y + oy + 1, v * 0.86);
      }
    }
  } else if (k === G.SENTIERO) {
    // terra battuta: chiazze morbide, polvere, ghiaietta calpestata e qualche sasso
    t.tutti((x, y) => 0.88 + passi(largo(x, y) * 0.45 + medio(x, y) * 0.35 + min(x, y) * 0.2, 7) * 0.18 + (fine(x, y) - 0.5) * 0.07);
    for (let i = 0; i < 700; i++) t.per(r() * M, r() * M, r() < 0.5 ? 0.88 : 1.1);
    for (let i = 0; i < 330; i++) {
      const g = r() < 0.09;
      const a = g ? 2.4 + r() * 2.4 : 0.9 + r() * 0.9;
      t.sasso(r() * M, r() * M, a, a * 0.75, 0.94 + r() * 0.22);
    }
    for (let i = 0; i < 9; i++) t.crepa(r() * M, r() * M, r() * 6.3, 9 + r() * 8, r, 0.78);
  } else if (k === G.FANGO) {
    // fango: gobbe lucide in rilievo e conche scure
    const alt = (x: number, y: number) => medio(x, y) * 0.55 + min(x, y) * 0.35 + fine(x, y) * 0.1;
    t.tutti((x, y) => {
      const p = alt(x + 1, y + 1) - alt(x - 1, y - 1);
      const a = alt(x, y);
      return 0.92 + passi(-p * 1.1, 8) + (a < 0.38 ? -0.16 : 0) + (a > 0.63 && p < -0.035 ? 0.3 : 0);
    });
    for (let i = 0; i < 70; i++) t.sasso(r() * M, r() * M, 1 + r() * 1.5, 0.9 + r(), 1.02 + r() * 0.2);
  } else if (k === G.PIETRA) {
    // lastricato antico: lastre irregolari, smussate, con crepe e terra nelle fughe
    const g = celle(r, 15, 17, 0.85);
    t.tutti((x, y) => {
      const wx = x + (min(x, y) - 0.5) * 5, wy = y + (min(y, x) - 0.5) * 5;
      const [d, id, ox, oy] = g(wx, wy);
      if (d < 0.09) return 0.5 + fine(x, y) * 0.12;
      let v = 0.86 + id * 0.24 + (fine(x, y) - 0.5) * 0.1 + passi(min(x, y), 3) * 0.06;
      if (d < 0.2) v *= ox + oy > 0 ? 1.13 : 0.84;
      return v;
    });
    for (let i = 0; i < 16; i++) t.crepa(r() * M, r() * M, r() * 6.3, 10 + r() * 10, r, 0.7);
  } else if (k === G.PIAZZA) {
    // ciottolato a corsi: ogni pietra tonda, di misura e tono diversi
    const H = 11.13;
    t.tutti((x, y) => 0.52 + fine(x, y) * 0.12);
    for (let row = 0; row < 23; row++) {
      let x = row % 2 ? -7 : 0;
      const y0 = Math.round(row * H), h = Math.round((row + 1) * H) - y0;
      const fineX = x + M;
      while (x < fineX - 3) {
        let w = 12 + Math.floor(r() * 6);
        if (fineX - x - w < 11) w = fineX - x;
        const tono = 0.9 + r() * 0.2, rot = r() * 0.6;
        for (let j = 1; j < h; j++)
          for (let i = 1; i < w; i++) {
            const u = (i - w / 2) / (w / 2), q = (j - h / 2) / (h / 2);
            const e = Math.abs(u) ** 3.4 + Math.abs(q) ** 3;
            if (e > 0.98 - rot * 0.15) continue;
            t.px(x + i, y0 + j, tono * (1.02 - u * 0.06 - q * 0.13) + (e > 0.55 ? (q < 0 ? 0.09 : -0.12) : 0) + (fine((x + i) * 1, (y0 + j) * 1) - 0.5) * 0.1);
          }
        x += w;
      }
    }
  } else if (k === G.CENERE) {
    // crosta bruciata: placche, cenere chiara raccolta nelle conche e fessure con la brace viva
    const g = celle(r, 9, 9, 1);
    t.tutti((x, y) => {
      const wx = x + (medio(x, y) - 0.5) * 22 + (min(x, y) - 0.5) * 6, wy = y + (medio(y + 40, x) - 0.5) * 22 + (min(y, x) - 0.5) * 6;
      const [d, id, ox, oy] = g(wx, wy);
      const brace = largo(x + 9, y + 5) > 0.63;
      if (d < 0.05 && brace) {
        t.c[y * M + x] = (d < 0.022 ? 0xffa83a : 0xd84a12) + 1;
        return 1;
      }
      let v = 0.84 + id * 0.2 + passi(min(x, y), 4) * 0.1 + (fine(x, y) - 0.5) * 0.1;
      if (d < 0.05) v = 0.5;
      else if (d < 0.1) v *= brace ? 0.78 : ox + oy > 0 ? 1.12 : 0.82;
      if (medio(x + 77, y + 31) > 0.68) v += 0.16;
      return v;
    });
    for (let i = 0; i < 190; i++) t.sasso(r() * M, r() * M, 0.9 + r() * 1.7, 0.8 + r() * 1.1, 0.8 + r() * 0.5);
  } else if (k === G.PALUDE) {
    // torba: tappeto di erbe marce, pozze d'acqua scura col riflesso e bolle
    t.tutti((x, y) => {
      const a = medio(x, y) * 0.65 + min(x, y) * 0.35;
      if (a > 0.64) {
        const riva = a < 0.655;
        t.c[y * M + x] = (riva ? 0x4c5c4a : min(x * 1, y * 2) > 0.72 ? 0x3c5450 : 0x24332f) + 1;
        return 1;
      }
      return 0.84 + passi(a, 6) * 0.22 + (fine(x, y) - 0.5) * 0.12;
    });
    for (let i = 0; i < 1500; i++) {
      const x = r() * M, y = r() * M;
      if (medio(x, y) * 0.65 + min(x, y) * 0.35 > 0.62) continue;
      const h = 2 + r() * 4, pende = (r() - 0.5) * 1.4, v = 0.86 + r() * 0.34;
      for (let q = 0; q < h; q++) t.px(x + pende * q * 0.5, y - q, v * (0.78 + (q / h) * 0.4));
    }
  } else if (k === G.SABBIA) {
    // sabbia: increspature del vento sottili che si uniscono e si perdono, granelli
    t.tutti((x, y) => {
      const f = y * 0.638 + (largo(x, y) - 0.5) * 9 + (medio(x, y) - 0.5) * 3.4;
      const s = Math.sin(f), forte = 0.35 + largo(x + 60, y + 20) * 0.9;
      return 0.97 + passi((s > 0 ? s * 0.6 : s) * 0.09 * forte, 24) + (medio(x + 30, y) - 0.5) * 0.08 + (fine(x, y) - 0.5) * 0.05;
    });
    for (let i = 0; i < 900; i++) t.per(r() * M, r() * M, r() < 0.6 ? 1.07 : 0.88);
    for (let i = 0; i < 46; i++) t.sasso(r() * M, r() * M, 0.9 + r() * 1.3, 0.8 + r() * 0.8, 0.8 + r() * 0.2);
  } else if (k === G.NEVE) {
    // neve: gobbe morbide con l'ombra azzurra, orme del vento e brillii
    const alt = (x: number, y: number) => largo(x, y) * 0.6 + medio(x, y) * 0.3 + min(x, y) * 0.1;
    t.tutti((x, y) => {
      const p = alt(x + 2, y + 2) - alt(x - 2, y - 2);
      return 0.97 - Math.max(-0.05, passi(p * 0.9, 26)) + (fine(x, y) - 0.5) * 0.025;
    });
    for (let i = 0; i < 210; i++) t.px(r() * M, r() * M, 1.12);
    for (let i = 0; i < 260; i++) t.per(r() * M, r() * M, 0.93);
  } else if (k === G.GHIACCIO) {
    // lastra: velature larghe, bolle in profondità e crepe bianche a ragnatela
    const g = celle(r, 4, 4, 1);
    t.tutti((x, y) => {
      const wx = x + (medio(x, y) - 0.5) * 26 + (min(x, y) - 0.5) * 7, wy = y + (medio(y, x + 50) - 0.5) * 26 + (min(y, x) - 0.5) * 7;
      const [d, id] = g(wx, wy);
      if (d < 0.013) {
        t.c[y * M + x] = 0xeaf6ff + 1;
        return 1;
      }
      const striscia = largo(x + y, x - y);
      return 0.9 + id * 0.08 + passi(medio(x, y), 4) * 0.08 + (d < 0.045 ? 0.05 : 0) + (striscia > 0.66 ? 0.07 : 0);
    });
    for (let i = 0; i < 26; i++) t.crepa(r() * M, r() * M, r() * 6.3, 12 + r() * 18, r, 1.14);
    for (let i = 0; i < 90; i++) t.px(r() * M, r() * M, 1.18);
  } else if (k === G.MUSCHIO) {
    // muschio: cuscinetti tondi accostati, ognuno con la sua luce, e spore che brillano
    t.tutti((x, y) => 0.74 + fine(x, y) * 0.1);
    for (let i = 0; i < 1250; i++) {
      const x = r() * M, y = (i / 1250) * M + r() * 6, a = 2.2 + r() * 3.6 + medio(x, y) * 2, v = 0.84 + r() * 0.22;
      for (let dy = -a; dy <= a; dy++)
        for (let dx = -a; dx <= a; dx++) {
          const e = (dx * dx + dy * dy * 1.5) / (a * a);
          if (e > 1) continue;
          t.px(x + dx, y + dy, v * (1.06 - (dx + dy * 1.6) / a * 0.13) + (((Math.floor(x + dx) * 7 + Math.floor(y + dy) * 13) % 5) - 2) * 0.022 - (e > 0.78 && dy > 0 ? 0.12 : 0));
        }
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * M, y = r() * M, c = [0x7dffb0, 0x9ad8ff, 0xd8a0ff][i % 3];
      t.px(x, y, 1, c);
      if (r() < 0.4) t.px(x + 1, y, 1, c);
    }
  } else if (k === G.PONTE || k === G.TAVOLATO) {
    // assi con le fughe, le venature, i nodi e i chiodi
    const H = [11, 10, 11, 10, 11, 11];
    const righe: number[] = [0];
    for (let i = 0; righe[righe.length - 1] < M; i++) righe.push(Math.min(M, righe[righe.length - 1] + H[i % 6]));
    for (let q = 0; q + 1 < righe.length; q++) {
      const y0 = righe[q], h = righe[q + 1] - y0;
      let x = -Math.floor(r() * 40);
      const inizio = x;
      while (x < inizio + M) {
        let w = 58 + Math.floor(r() * 50);
        if (inizio + M - x - w < 40) w = inizio + M - x;
        const v = 0.9 + r() * 0.2, f = r() * 50, nodo = r() < 0.4 ? 10 + r() * (w - 20) : -99;
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            let z = v;
            const dn = Math.hypot((i - nodo) / 2.2, j - h / 2);
            const vena = Math.sin(j * 1.5 + n8((x + i + f) / 26, q) * 7 + (dn < 5 ? (5 - dn) * 0.9 : 0));
            z *= 1 + (vena > 0.55 ? -0.09 : vena < -0.6 ? 0.05 : 0) + (fine(x + i, y0 + j) - 0.5) * 0.06;
            if (dn < 1.3) z *= 0.66;
            if (j === 0 || i === 0) z = 0.42;
            else if (j === 1) z *= 1.12;
            else if (j === h - 1) z *= 0.8;
            if ((i === 4 || i === w - 4) && (j === 3 || j === h - 3)) z = 0.5;
            t.px(x + i, y0 + j, z);
          }
        x += w;
      }
    }
  } else {
    // acqua: ondine a pixel, il resto lo fanno la profondità e il velo dei riflessi
    t.tutti((x, y) => {
      const f = Math.sin(y * 0.49 + (medio(x, y) - 0.5) * 9 + (largo(x, y) - 0.5) * 8);
      return 0.96 + (f > 0.9 ? 0.17 : f > 0.7 ? 0.05 : f < -0.8 ? -0.06 : 0) + (min(x, y) - 0.5) * 0.08;
    });
  }
  return t;
}

let suoli: THREE.DataArrayTexture | null = null;
/** Tutte le texture dei suoli, una per strato: rgb = tono (128 = pieno), oppure colore proprio con alfa 0. */
export function texSuoli(): THREE.DataArrayTexture {
  if (suoli) return suoli;
  const data = new Uint8Array(M * M * 4 * TIPI);
  for (let k = 0; k < TIPI; k++) {
    if (k === G.TAVOLATO) {
      // stesse assi del ponte
      data.copyWithin(M * M * 4 * k, M * M * 4 * G.PONTE, M * M * 4 * (G.PONTE + 1));
      continue;
    }
    const t = dipingiSuolo(k);
    let o = M * M * 4 * k;
    for (let p = 0; p < M * M; p++, o += 4) {
      if (t.c[p]) {
        const c = t.c[p] - 1;
        data[o] = c >> 16;
        data[o + 1] = (c >> 8) & 255;
        data[o + 2] = c & 255;
        data[o + 3] = 0;
      } else {
        // le ombre virano un filo al freddo, le luci al caldo
        const v = t.v[p], w = (v - 1) * 0.12;
        data[o] = Math.max(0, Math.min(255, v * (1 + w) * 128));
        data[o + 1] = Math.max(0, Math.min(255, v * 128));
        data[o + 2] = Math.max(0, Math.min(255, v * (1 - w) * 128));
        data[o + 3] = 255;
      }
    }
  }
  suoli = new THREE.DataArrayTexture(data, M, M, TIPI);
  suoli.format = THREE.RGBAFormat;
  suoli.wrapS = suoli.wrapT = THREE.RepeatWrapping;
  suoli.magFilter = THREE.NearestFilter;
  suoli.minFilter = THREE.LinearMipmapLinearFilter;
  suoli.generateMipmaps = true;
  suoli.anisotropy = 2;
  suoli.needsUpdate = true;
  suoli.userData.shared = true;
  return suoli;
}

let rumore: THREE.DataTexture | null = null;
/** Quattro rumori morbidi indipendenti che si ripetono: per confini, chiazze larghe e fiori. */
export function texRumore(): THREE.DataTexture {
  if (rumore) return rumore;
  const N = 128;
  const data = new Uint8Array(N * N * 4);
  const r = seeded(77);
  for (let k = 0; k < 4; k++) {
    const a = valueNoise(r, 16), b = valueNoise(r, 32);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) data[(y * N + x) * 4 + k] = 255 * Math.max(0, Math.min(1, (a(x / 8, y / 8) * 0.7 + b(x / 4, y / 4) * 0.3 - 0.5) * 1.25 + 0.5));
  }
  rumore = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  rumore.wrapS = rumore.wrapT = THREE.RepeatWrapping;
  rumore.magFilter = THREE.LinearFilter;
  rumore.minFilter = THREE.LinearMipmapLinearFilter;
  rumore.generateMipmaps = true;
  rumore.needsUpdate = true;
  rumore.userData.shared = true;
  return rumore;
}

// ───────────────────────── il terreno ─────────────────────────

/** Mappa dei suoli: rgb = colore dell'erba della regione, alfa = tipo + 16 × distanza dalla riva
 * (0-4) + 128 se tutto attorno il suolo è lo stesso (lo shader salta la ricerca dei confini). */
export function mappaSuoli(d: OverworldData): Uint8Array {
  const n = d.w * d.h;
  const out = new Uint8Array(n * 4);
  const erba = REGION_IDS.map((r) => {
    const c = parseInt(REGIONS[r].grass.slice(1), 16);
    return [c >> 16, (c >> 8) & 255, c & 255];
  });
  const riva = new Uint8Array(n).fill(255);
  const q: number[] = [];
  for (let i = 0; i < n; i++) if (d.ground[i] !== G.ACQUA) (riva[i] = 0), q.push(i);
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    if (riva[i] >= 4) continue;
    const x = i % d.w;
    for (const j of [x > 0 ? i - 1 : -1, x < d.w - 1 ? i + 1 : -1, i - d.w, i + d.w]) if (j >= 0 && j < n && riva[j] === 255) (riva[j] = riva[i] + 1), q.push(j);
  }
  for (let i = 0; i < n; i++) {
    const c = erba[d.region[i]] ?? erba[REGION_IDS.indexOf('prati')];
    out[i * 4] = c[0];
    out[i * 4 + 1] = c[1];
    out[i * 4 + 2] = c[2];
    const x = i % d.w, y = (i - x) / d.w;
    let uguale = x > 0 && y > 0 && x < d.w - 1 && y < d.h - 1;
    for (let b = -1; b <= 1 && uguale; b++) for (let a = -1; a <= 1; a++) {
      const j = i + b * d.w + a;
      if (d.ground[j] !== d.ground[i] || d.region[j] !== d.region[i] || Math.min(4, riva[j]) !== Math.min(4, riva[i])) uguale = false;
    }
    out[i * 4 + 3] = d.ground[i] + 16 * Math.min(4, riva[i]) + (uguale ? 128 : 0);
  }
  return out;
}

/** Ombre morbide a terra sotto alberi, rocce e case (il sole sta a sud-ovest: cadono verso nord-est). */
function mappaOmbre(d: OverworldData): THREE.DataTexture {
  const S = OMBRA_PX, W = d.w * S, H = d.h * S;
  const px = new Uint8Array(W * H);
  for (let ty = 0; ty < d.h; ty++)
    for (let tx = 0; tx < d.w; tx++) {
      const r = ombraDi(d.obj[ty * d.w + tx]);
      if (!r) continue;
      const cx = (tx + 0.85) * S, cy = (ty + 0.2) * S, R = r * S * 1.12;
      for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(H - 1, cy + R); y++)
        for (let x = Math.max(0, Math.floor(cx - R * 1.2)); x <= Math.min(W - 1, cx + R * 1.2); x++) {
          const e = ((x + 0.5 - cx) / (R * 1.2)) ** 2 + ((y + 0.5 - cy) / R) ** 2;
          if (e >= 1) continue;
          const k = Math.min(0.55, (1 - e) * 0.85) * 255, p = y * W + x;
          if (k > px[p]) px[p] = k;
        }
    }
  const t = new THREE.DataTexture(px, W, H, THREE.RedFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

/** lo stesso spostamento dei confini del terreno, per chi deve combaciare (il velo dell'acqua) */
export const SFRANGIA = `(texture2D(uRumore, ps / 5.3).rg - 0.5) * 0.75 + (texture2D(uRumore, ps / 1.9).ba - 0.5) * 0.42`;

/** dove l'ombra dipinta sotto gli alberi sparisce (entrate dei boss): x0, z0, x1, z1 e quanto */
export const SVELA = { zona: { value: new THREE.Vector4() }, k: { value: 0 } };

const TESTA = `
uniform vec4 uSvela;
uniform float uSvelaK;
uniform sampler2D uMappa;
uniform sampler2D uOmbre;
uniform sampler2D uRumore;
uniform mediump sampler2DArray uSuoli;
uniform vec3 uTinte[${TIPI}];
uniform float uQuota[${TIPI}];
uniform vec2 uLati;
varying vec2 vXZ;
vec3 tingi(int k, vec4 t, vec3 erba) {
  return mix(t.rgb, (k == ${G.ERBA} ? erba : uTinte[k]) * t.rgb * 2.0, t.a);
}
`;

const CORPO = `
float suErba = 0.0;
float passo = max(length(dFdx(vXZ)), length(dFdy(vXZ)));
vec4 rumLargo = texture2D(uRumore, vXZ / 21.0);
{
  // si ragiona sul pixel della texture: i confini restano pixel art, ma fitta
  vec2 ps = (floor(vXZ * ${SUOLO_PX.toFixed(1)}) + 0.5) / ${SUOLO_PX.toFixed(1)};
  vec2 uvS = vXZ / ${SUOLO_LATO.toFixed(1)};
  ivec2 lim = ivec2(uLati) - 1;
  vec4 mia = texelFetch(uMappa, clamp(ivec2(floor(ps)), ivec2(0), lim), 0);
  int bit = int(mia.a * 255.0 + 0.5);
  int mio = bit & 15;
  int t1 = mio, t2 = mio;
  float w1 = 1.0, w2 = 0.0, riva = float((bit >> 4) & 7);
  vec3 erba = mia.rgb;
  // in mezzo a un prato o a una piazza (quasi tutto lo schermo) non c'è nessun confine da cercare
  if (bit < 128) {
    vec2 q = ps + (texture2D(uRumore, ps / 5.3).rg - 0.5) * 0.75 + (texture2D(uRumore, ps / 1.9).ba - 0.5) * 0.42 - 0.5;
    ivec2 b = ivec2(floor(q));
    vec2 f = q - vec2(b);
    vec4 A = texelFetch(uMappa, clamp(b, ivec2(0), lim), 0), B = texelFetch(uMappa, clamp(b + ivec2(1, 0), ivec2(0), lim), 0);
    vec4 C = texelFetch(uMappa, clamp(b + ivec2(0, 1), ivec2(0), lim), 0), D = texelFetch(uMappa, clamp(b + ivec2(1, 1), ivec2(0), lim), 0);
    vec4 P = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
    erba = A.rgb * P.x + B.rgb * P.y + C.rgb * P.z + D.rgb * P.w;
    ivec4 a = ivec4(vec4(A.a, B.a, C.a, D.a) * 255.0 + 0.5);
    riva = dot(vec4((a >> 4) & 7), P);
    // le assi di ponti e passerelle si tagliano dritte sulla casella e non sbordano mai
    if (mio != ${G.PONTE} && mio != ${G.TAVOLATO}) {
      vec4 T = vec4(a & 15);
      vec4 legno = step(abs(T - ${G.PONTE.toFixed(1)}), vec4(0.5)) + step(abs(T - ${G.TAVOLATO.toFixed(1)}), vec4(0.5));
      T = mix(T, vec4(float(mio)), legno);
      // peso di ogni suolo tra i quattro angoli: il primo vince, il secondo sta oltre il confine
      vec4 S = vec4(dot(step(abs(T - T.x), vec4(0.5)), P), dot(step(abs(T - T.y), vec4(0.5)), P), dot(step(abs(T - T.z), vec4(0.5)), P), dot(step(abs(T - T.w), vec4(0.5)), P));
      w1 = max(max(S.x, S.y), max(S.z, S.w));
      float v = S.x >= w1 ? T.x : S.y >= w1 ? T.y : S.z >= w1 ? T.z : T.w;
      vec4 R = S * step(vec4(0.5), abs(T - v));
      w2 = max(max(R.x, R.y), max(R.z, R.w));
      float u = w2 <= 0.0 ? v : R.x >= w2 ? T.x : R.y >= w2 ? T.y : R.z >= w2 ? T.z : T.w;
      t1 = int(v + 0.5);
      t2 = int(u + 0.5);
    }
  }
  suErba = t1 == ${G.ERBA} ? 1.0 : 0.0;
  vec3 c = tingi(t1, texture(uSuoli, vec3(uvS, float(t1))), erba);
  if (w2 > 0.0) {
    float marg = w1 - w2, su = uQuota[t2] - uQuota[t1];
    // il suolo più alto fa ombra su quello più basso, e il suo orlo prende un filo di luce
    if (su > 0.3) c *= mix(0.62, 1.0, smoothstep(0.02, 0.42, marg));
    else if (su < -0.3) c *= mix(1.1, 1.0, step(0.13, marg));
    if (t2 == ${G.ACQUA}) c *= mix(0.66, 1.0, smoothstep(0.05, 0.7, marg));
    // da lontano il confine si sfuma, così non luccica camminando
    float k = passo * 1.6;
    if (marg < k) c = mix(c, tingi(t2, textureLod(uSuoli, vec3(uvS, float(t2)), log2(max(1.0, passo * ${SUOLO_PX.toFixed(1)}))), erba), 0.5 - 0.5 * marg / k);
    if (t1 == ${G.ACQUA}) {
      // bassi chiari vicino a riva, con una riga di schiuma rotta
      c = mix(c, uTinte[${G.SABBIA}] * vec3(0.62, 0.72, 0.7), 0.4 * (1.0 - smoothstep(0.0, 0.42, marg)));
      if (marg > 0.05 && marg < 0.14 && rumLargo.a + fract(ps.x * 2.7 + ps.y * 1.9) * 0.3 > 0.52) c = mix(c, vec3(0.86, 0.9, 0.9), 0.55);
    }
  }
  if (t1 == ${G.ACQUA}) c *= mix(1.3, 0.72, smoothstep(0.0, 1.0, riva / 3.0));
  // chiazze larghe: il disegno che si ripete non si riconosce più
  c *= 0.9 + (rumLargo.r - 0.5) * 0.36;
  c *= mix(vec3(1.0), vec3(1.12, 1.03, 0.82), suErba * smoothstep(0.62, 0.85, rumLargo.b));
  vec2 fuori = max(uSvela.xy - vXZ, vXZ - uSvela.zw);
  c *= 1.0 - texture2D(uOmbre, vXZ / uLati).r * (1.0 - uSvelaK * (1.0 - smoothstep(0.4, 1.6, max(fuori.x, fuori.y))));
  // i colori sono scritti in sRGB: si passa allo spazio lineare delle luci
  c = clamp(c, 0.0, 1.0);
  diffuseColor.rgb = c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878);
}
/*STAGIONI*/
`;

export interface Terreno {
  mesh: THREE.Mesh;
}

export function costruisciTerreno(d: OverworldData): Terreno {
  const mappa = new THREE.DataTexture(mappaSuoli(d), d.w, d.h, THREE.RGBAFormat);
  mappa.magFilter = mappa.minFilter = THREE.NearestFilter;
  mappa.needsUpdate = true;
  // la terra è opaca: basta la luce diffusa, senza il conto dei riflessi per ogni lampada (costa la metà)
  // `map` serve solo a dire che il materiale ha già la sua pittura (niente grana sopra)
  const mat = new THREE.MeshLambertMaterial({ map: texRumore() });
  mat.userData.steady = true;
  const uni = {
    uMappa: { value: mappa },
    uOmbre: { value: mappaOmbre(d) },
    uRumore: { value: texRumore() },
    uSuoli: { value: texSuoli() },
    uTinte: { value: TINTE.map((c) => { const n = parseInt(c.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); }) },
    uQuota: { value: QUOTA },
    uLati: { value: new THREE.Vector2(d.w, d.h) },
    uSvela: SVELA.zona,
    uSvelaK: SVELA.k,
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = 'varying vec2 vXZ;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
    sh.fragmentShader = TESTA + sh.fragmentShader.replace('#include <map_fragment>', CORPO);
  };
  mat.customProgramCacheKey = () => 'terreno';
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h, 8, 8), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(d.w / 2, 0, d.h / 2);
  mesh.receiveShadow = true;
  mesh.userData.season = 'terreno';
  return { mesh };
}
