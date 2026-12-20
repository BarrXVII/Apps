// Texture a pixel del mondo aperto, dipinte dal codice con luce e ombra "dentro" i pixel:
// ogni sasso, filo d'erba e tegola ha il lato chiaro in alto a sinistra e quello scuro in basso
// a destra, così le superfici sembrano in rilievo pur restando pixel art.
import * as THREE from 'three';
import { G, O, REGIONS, REGION_IDS, type OverworldData } from '../game/overworld';
import { makeTex, valueNoise } from './pixel';

/** pixel di texture per casella del terreno */
export const GPX = 16;

function hash(x: number, y: number, s: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** rumore morbido su celle di `cell` pixel (per le macchie grandi) */
function smooth(x: number, y: number, cell: number, s: number): number {
  const fx = x / cell;
  const fy = y / cell;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const a = hash(x0, y0, s) + (hash(x0 + 1, y0, s) - hash(x0, y0, s)) * sx;
  const b = hash(x0, y0 + 1, s) + (hash(x0 + 1, y0 + 1, s) - hash(x0, y0 + 1, s)) * sx;
  return a + (b - a) * sy;
}

function baseColor(d: OverworldData, i: number): THREE.Color {
  const r = REGIONS[REGION_IDS[d.region[i]] ?? 'prati'];
  switch (d.ground[i]) {
    case G.SENTIERO:
      return new THREE.Color('#8a7350');
    case G.ACQUA:
      return new THREE.Color('#2f5878');
    case G.FANGO:
      return new THREE.Color('#544a34');
    case G.PIETRA:
      return new THREE.Color('#77736a');
    case G.CENERE:
      return new THREE.Color('#4c403a');
    case G.PALUDE:
      return new THREE.Color('#43503a');
    case G.PONTE:
      return new THREE.Color('#86603a');
    case G.PIAZZA:
      return new THREE.Color('#938b7e');
    case G.SABBIA:
      return new THREE.Color('#cfae70');
    case G.NEVE:
      return new THREE.Color('#e2eaf2');
    case G.GHIACCIO:
      return new THREE.Color('#9ccbe8');
    case G.MUSCHIO:
      return new THREE.Color('#41385a');
    case G.TAVOLATO:
      return new THREE.Color('#8a6440');
    default:
      return new THREE.Color(r.grass);
  }
}

/** Quanto è scura l'ombra che un ostacolo proietta per terra (raggio in caselle). */
function shadowOf(o: number): number {
  switch (o) {
    case O.QUERCIA:
      return 0.95;
    case O.ABETE:
      return 0.8;
    case O.SECCO:
      return 0.45;
    case O.ROCCIA:
      return 0.6;
    case O.RUPE:
    case O.CASA:
      return 0.9;
    case O.ROVINA:
      return 0.6;
    case O.LAPIDE:
      return 0.4;
    case O.CESPUGLIO:
      return 0.4;
    case O.CACTUS:
      return 0.4;
    case O.PINO_NEVE:
      return 0.8;
    case O.GHIACCIOLO:
      return 0.35;
    case O.FUNGO_GIGANTE:
      return 1.0;
    default:
      return 0;
  }
}

/**
 * Il terreno intero: 16 pixel per casella. Bordi tra terreni sfrangiati (non a quadretti),
 * fili d'erba e sassi con luce e ombra, ciottoli smussati, acqua più scura al largo
 * e ombre morbide sotto alberi, rocce e case (la luce viene da sud-ovest come il sole).
 */
function groundTexture(d: OverworldData): ImageData {
  const W = d.w * GPX;
  const H = d.h * GPX;
  // niente tela gigante (su iPhone oltre 16 milioni di pixel non si disegna): solo i pixel
  const img = new ImageData(W, H);
  const px = img.data;

  // i colori servono in sRGB (come i byte della texture), non nello spazio lineare di three.js
  const cols = Array.from({ length: d.w * d.h }, (_, i) => baseColor(d, i).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace));
  // distanza dalla riva per l'acqua (in caselle, fino a 4)
  const deep = new Uint8Array(d.w * d.h);
  {
    const q: number[] = [];
    for (let i = 0; i < d.w * d.h; i++) {
      if (d.ground[i] === G.ACQUA) deep[i] = 255;
      else q.push(i);
    }
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const x = i % d.w;
      const y = (i - x) / d.w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= d.w || ny >= d.h) continue;
        const j = ny * d.w + nx;
        if (deep[j] !== 255) continue;
        deep[j] = Math.min(4, deep[i] + 1);
        q.push(j);
      }
    }
  }

  // ombre a terra
  const shade = new Float32Array(W * H);
  for (let ty = 0; ty < d.h; ty++)
    for (let tx = 0; tx < d.w; tx++) {
      const r = shadowOf(d.obj[ty * d.w + tx]);
      if (!r) continue;
      // il sole sta a sud-ovest: l'ombra cade verso nord-est
      const cx = (tx + 0.5 + 0.35) * GPX;
      const cy = (ty + 0.5 - 0.3) * GPX;
      const R = r * GPX;
      for (let y = Math.floor(cy - R); y <= cy + R; y++)
        for (let x = Math.floor(cx - R * 1.2); x <= cx + R * 1.2; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const e = ((x - cx) / (R * 1.2)) ** 2 + ((y - cy) / R) ** 2;
          if (e >= 1) continue;
          const k = (1 - e) * 0.6 + 0.25;
          const p = y * W + x;
          shade[p] = Math.max(shade[p], Math.min(0.55, k));
        }
    }

  const tileAt = (x: number, y: number) => {
    const tx = Math.max(0, Math.min(d.w - 1, x >> 4));
    const ty = Math.max(0, Math.min(d.h - 1, y >> 4));
    return ty * d.w + tx;
  };

  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const own = tileAt(x, y);
      // bordo sfrangiato: si guarda un pixel spostato un po' a caso
      const jx = x + Math.floor((hash(x, y, 1) - 0.5) * 7);
      const jy = y + Math.floor((hash(x, y, 2) - 0.5) * 7);
      let t = tileAt(jx, jy);
      if (d.ground[own] === G.PONTE || d.ground[t] === G.PONTE || d.ground[own] === G.TAVOLATO || d.ground[t] === G.TAVOLATO) t = own;
      const gt = d.ground[t];
      const c = cols[t];
      let v = 0.9 + (smooth(x, y, 24, 3) - 0.5) * 0.18 + (hash(x, y, 4) - 0.5) * 0.08;
      let rr = c.r;
      let gg = c.g;
      let bb = c.b;
      switch (gt) {
        case G.ERBA: {
          // fili d'erba: pixel chiaro con l'ombra sotto
          if (hash(x, y, 5) < 0.09) v *= 1.28;
          else if (hash(x, y - 1, 5) < 0.09) v *= 0.72;
          // ciuffi più scuri e chiazze secche
          const m = smooth(x, y, 10, 6);
          if (m > 0.72) v *= 0.86;
          if (smooth(x, y, 40, 7) > 0.78) {
            rr += 0.05;
            gg += 0.02;
          }
          break;
        }
        case G.SENTIERO:
        case G.FANGO: {
          // sassolini: luce in alto a sinistra, ombra in basso a destra
          if (hash(x, y, 8) < 0.035) v *= 1.35;
          else if (hash(x - 1, y - 1, 8) < 0.035) v *= 0.68;
          // solchi delle ruote
          const ly = y & 15;
          if (gt === G.SENTIERO && (ly === 5 || ly === 11) && hash(x >> 2, y, 9) < 0.6) v *= 0.88;
          if (gt === G.FANGO && smooth(x, y, 8, 10) > 0.68) {
            v *= 0.75;
            if (hash(x, y, 11) < 0.05) v *= 1.6;
          }
          break;
        }
        case G.PIETRA:
        case G.PIAZZA: {
          // ciottoli smussati: fuga scura, bordo alto chiaro, bordo basso scuro
          const row = Math.floor(y / 6);
          const cxp = (x + (row % 2) * 3) % 6;
          const cyp = y % 6;
          const cell = hash(Math.floor((x + (row % 2) * 3) / 6), row, 12);
          v *= 0.92 + cell * 0.16;
          if (cxp === 0 || cyp === 0) v *= 0.55;
          else if (cyp === 1 || cxp === 1) v *= 1.16;
          else if (cyp === 5 || cxp === 5) v *= 0.82;
          break;
        }
        case G.ACQUA: {
          const dp = deep[t] === 255 ? 4 : deep[t];
          v *= 1.12 - dp * 0.08;
          // creste delle onde: tratti chiari orizzontali
          const wave = hash(Math.floor((x + Math.floor(y / 5) * 3) / 5), Math.floor(y / 3), 13);
          if (wave < 0.07 && y % 3 === 0) v *= 1.55;
          // schiuma vicino a riva
          if (dp <= 1 && hash(x, y, 14) < 0.18) {
            rr = gg = bb = 0.75;
          }
          break;
        }
        case G.CENERE: {
          // crepe con un filo di brace
          const n = smooth(x, y, 12, 15);
          const crack = Math.abs(Math.sin(x * 0.21 + n * 9) + Math.sin(y * 0.17 - n * 7));
          if (crack < 0.035 && smooth(x, y, 30, 23) > 0.45) {
            rr = 0.9;
            gg = 0.35;
            bb = 0.1;
            v = 0.8 + hash(x, y, 16) * 0.3;
          } else if (crack < 0.16) v *= 0.7;
          if (hash(x, y, 17) < 0.03) v *= 1.3;
          break;
        }
        case G.PALUDE: {
          // pozze d'acqua scura con un riflesso
          const m = smooth(x, y, 14, 18);
          if (m > 0.63) {
            rr = 0.16;
            gg = 0.22;
            bb = 0.2;
            if (hash(x, y, 19) < 0.04) v *= 1.9;
            else if (m < 0.66) v *= 1.25;
          } else if (hash(x, y, 20) < 0.08) v *= 1.22;
          else if (hash(x, y - 1, 20) < 0.08) v *= 0.75;
          break;
        }
        case G.SABBIA: {
          // increspature del vento: onde lunghe con il lato in ombra, granelli chiari
          const n = smooth(x, y, 30, 24);
          const rip = Math.sin(y * 0.55 + x * 0.12 + n * 6);
          if (rip > 0.82) v *= 1.12;
          else if (rip < -0.86) v *= 0.84;
          if (hash(x, y, 25) < 0.05) v *= 1.18;
          else if (hash(x, y, 26) < 0.02) v *= 0.8;
          break;
        }
        case G.NEVE: {
          // neve soffice: avvallamenti morbidi in ombra azzurrina, brillii
          const m = smooth(x, y, 16, 27);
          if (m > 0.7) {
            rr *= 0.9;
            gg *= 0.95;
            v *= 0.94;
          }
          if (hash(x, y, 28) < 0.012) v *= 1.25;
          else if (hash(x, y - 1, 29) < 0.03) v *= 0.93;
          break;
        }
        case G.GHIACCIO: {
          // lastra lucida: crepe bianche sottili e riflessi diagonali
          const n = smooth(x, y, 14, 30);
          const crack = Math.abs(Math.sin(x * 0.19 - n * 8) + Math.sin(y * 0.23 + n * 6));
          if (crack < 0.04) {
            rr = gg = bb = 0.95;
            v = 1;
          } else {
            const shine = (x + y) % 22;
            if (shine < 2 && smooth(x, y, 40, 31) > 0.5) v *= 1.22;
            v *= 0.95 + n * 0.12;
          }
          break;
        }
        case G.MUSCHIO: {
          // tappeto di muschio a cuscinetti, con puntini di spore che brillano
          if (hash(x, y, 32) < 0.1) v *= 1.22;
          else if (hash(x, y - 1, 32) < 0.1) v *= 0.75;
          if (smooth(x, y, 12, 33) > 0.72) v *= 0.82;
          if (hash(x, y, 34) < 0.006) {
            rr = 0.5;
            gg = 1;
            bb = 0.7;
            v = 1;
          }
          break;
        }
        case G.TAVOLATO:
        case G.PONTE: {
          // assi con le fughe e i chiodi
          const ly = y % 5;
          v = 0.92 + hash(x >> 3, Math.floor(y / 5), 21) * 0.16;
          if (ly === 0) v *= 0.5;
          else if (ly === 1) v *= 1.15;
          else if (ly === 4) v *= 0.85;
          if ((x & 7) === 2 && ly === 2) v *= 0.55;
          if (hash(x, y, 22) < 0.12) v *= 0.9;
          break;
        }
      }
      const s = 1 - shade[y * W + x];
      const k = Math.max(0, v * s);
      const p = (y * W + x) * 4;
      px[p] = Math.min(255, rr * k * 255);
      px[p + 1] = Math.min(255, gg * k * 255);
      px[p + 2] = Math.min(255, bb * k * 255);
      px[p + 3] = 255;
    }
  return img;
}

/** Lato di un riquadro del terreno, in caselle: 128 caselle = 2048 pixel, che ogni telefono sa caricare. */
export const GROUND_CHUNK = 128;

/** Un riquadro del terreno: la sua texture e le caselle che copre. */
export interface GroundChunk {
  tex: THREE.CanvasTexture;
  tx: number;
  ty: number;
  tw: number;
  th: number;
}

/**
 * Il terreno a riquadri. Prima era una texture sola di oltre 5000×5500 pixel: troppo per molti
 * telefoni (limite 4096, o 16 milioni di pixel per tela su iPhone). E dopo il caricamento la tela
 * veniva svuotata: se il telefono perdeva la grafica (memoria piena, cambio di app) three.js
 * ricaricava una tela di 1 pixel e tutto il pavimento diventava di un solo colore scuro.
 * Ora i riquadri sono piccoli e `repaintGround` li ridipinge quando la grafica torna.
 */
/** I rettangoli dei riquadri: coprono tutta la mappa senza buchi né sovrapposizioni. */
export function chunkRects(w: number, h: number): { tx: number; ty: number; tw: number; th: number }[] {
  const out: { tx: number; ty: number; tw: number; th: number }[] = [];
  for (let ty = 0; ty < h; ty += GROUND_CHUNK) for (let tx = 0; tx < w; tx += GROUND_CHUNK) out.push({ tx, ty, tw: Math.min(GROUND_CHUNK, w - tx), th: Math.min(GROUND_CHUNK, h - ty) });
  return out;
}

export function groundChunks(d: OverworldData): GroundChunk[] {
  const out: GroundChunk[] = [];
  for (const { tx, ty, tw, th } of chunkRects(d.w, d.h)) {
    const tex = new THREE.CanvasTexture(document.createElement('canvas'));
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    out.push({ tex, tx, ty, tw, th });
  }
  repaintGround(d, out);
  return out;
}

/** Dipinge (o ridipinge, dopo una perdita della grafica) tutti i riquadri del terreno. */
export function repaintGround(d: OverworldData, chunks: GroundChunk[]) {
  const img = groundTexture(d);
  const W = img.width;
  for (const c of chunks) {
    const cw = c.tw * GPX;
    const ch = c.th * GPX;
    const cv = document.createElement('canvas');
    cv.width = cw;
    cv.height = ch;
    const part = new ImageData(cw, ch);
    const src = new Uint32Array(img.data.buffer);
    const dst = new Uint32Array(part.data.buffer);
    const x0 = c.tx * GPX;
    const y0 = c.ty * GPX;
    for (let y = 0; y < ch; y++) dst.set(src.subarray((y0 + y) * W + x0, (y0 + y) * W + x0 + cw), y * cw);
    cv.getContext('2d')!.putImageData(part, 0, 0);
    c.tex.image = cv;
    c.tex.needsUpdate = true;
    // appena caricata sulla GPU si libera la tela (si ridipinge solo se la grafica va persa)
    c.tex.onUpdate = () => {
      cv.width = cv.height = 1;
      c.tex.onUpdate = null;
    };
  }
}

// ───────────────────────── texture degli oggetti ─────────────────────────
// Quasi grigie: il colore lo dà ogni istanza. Valore medio vicino a 1, così i colori restano quelli.

/** Fogliame: grappoli di foglie con il lato illuminato. */
export function leafTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, 0.72 + rnd() * 0.08);
    for (let i = 0; i < 70; i++) {
      const cx = Math.floor(rnd() * N);
      const cy = Math.floor(rnd() * N);
      px(cx, cy, 1.05 + rnd() * 0.1, 0.03);
      px(cx + 1, cy, 0.98);
      px(cx, cy + 1, 0.9);
      px(cx + 1, cy + 1, 0.6);
      px(cx + 2, cy + 1, 0.55);
      px(cx + 1, cy + 2, 0.5);
    }
  }, 31);
}

/** Aghi di abete: strisce a lisca di pesce. */
export function needleTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const ch = (x + Math.abs((y % 8) - 4)) % 4;
        px(x, y, (ch === 0 ? 1.08 : ch === 3 ? 0.62 : 0.85) + (rnd() - 0.5) * 0.08);
      }
  }, 37);
}

/** Corteccia: solchi verticali e nodi. */
export function barkTex() {
  const N = 16;
  return makeTex(N, N * 2, (px, rnd) => {
    const n = valueNoise(rnd, 4);
    for (let y = 0; y < N * 2; y++)
      for (let x = 0; x < N; x++) {
        const groove = Math.abs(Math.sin((x + n(x / 4, y / 8) * 3) * 1.4));
        px(x, y, groove < 0.25 ? 0.55 : groove > 0.9 ? 1.1 : 0.85 + (rnd() - 0.5) * 0.08, 0.04);
      }
    px(5, 9, 0.4);
    px(6, 9, 0.45);
    px(5, 10, 0.5);
  }, 41);
}

/** Roccia: macchie, venature e spigoli chiari. */
export function rockTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 8);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let v = 0.78 + n(x / 4, y / 4) * 0.25 + (rnd() - 0.5) * 0.1;
        const vein = Math.abs(Math.sin((x * 0.7 + y * 0.4 + n(x / 3, y / 3) * 10) * 0.6));
        if (vein < 0.05) v *= 0.6;
        else if (vein < 0.1) v *= 1.15;
        if (rnd() < 0.03) v *= 1.3;
        px(x, y, v);
      }
  }, 43);
}

/** Rupe: strati di roccia, ognuno col bordo alto chiaro e l'ombra sotto. */
export function strataTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 8);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const yy = y + Math.floor(n(x / 6, 0) * 4);
        const layer = yy % 8;
        let v = 0.82 + n(x / 3, y / 3) * 0.16 + (rnd() - 0.5) * 0.08;
        if (layer === 0) v *= 1.22;
        else if (layer === 7) v *= 0.58;
        else if (layer === 6) v *= 0.8;
        if ((x + Math.floor(yy / 8) * 7) % 11 === 0 && layer < 6) v *= 0.6;
        px(x, y, v, 0.02);
      }
  }, 47);
}

/** Intonaco con travi a graticcio: si vede a colpo d'occhio che è una casa. */
export function plasterTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let v = 0.95 + (rnd() - 0.5) * 0.1;
        if (rnd() < 0.02) v *= 0.8;
        const beam = x < 2 || x > N - 3 || y < 2 || y > N - 3 || Math.abs(x - y) < 1.5;
        if (beam) v = 0.32 + rnd() * 0.06;
        else if (x === 2 || y === 2) v *= 0.82;
        px(x, y, v, beam ? 0.12 : 0.02);
      }
  }, 53);
}

/** Tegole: file sfalsate, ogni tegola chiara in alto e in ombra sotto quella sopra. */
export function shingleTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const row = Math.floor(y / 5);
        const ly = y % 5;
        const lx = (x + (row % 2) * 3) % 6;
        let v = 0.9 + (rnd() - 0.5) * 0.1;
        if (ly === 0) v *= 0.5;
        else if (ly === 1) v *= 1.2;
        if (lx === 0) v *= 0.7;
        px(x, y, v);
      }
  }, 59);
}

/** Legno: assi con venature. */
export function woodTex() {
  const N = 16;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let v = 0.88 + Math.sin(x * 0.9 + Math.sin(y * 0.5) * 2) * 0.08 + (rnd() - 0.5) * 0.08;
        if (y % 8 === 0) v *= 0.55;
        else if (y % 8 === 1) v *= 1.12;
        px(x, y, v, 0.06);
      }
  }, 61);
}
