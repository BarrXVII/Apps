#!/usr/bin/env node
// Prepara i fogli degli effetti per il gioco: node pixelfx/prepara.mjs [--prova DIR]
//   public/fx/NN.bin          pagina 1024x1024 di indici di tavolozza (1 byte per pixel), compressa gzip
//   src/render/pixelfx-indice.ts   dove sta ogni fotogramma, i tempi, le tavolozze
// Ripetibile: stessi effetti, stessi fogli. --prova scrive anche un PNG per effetto da guardare (fuori dal repo).
// Effetti di pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT (vedi LICENSE e NOTICE.md).
import { readdirSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, deflateSync } from 'node:zlib';
import { createFrame, clearFrame, createFx, modo } from '../../cripta/pixelfx/core/index.js';
import elenco from './elenco.mjs';

const QUI = dirname(fileURLToPath(import.meta.url)), LATO = 1024, COLORI = 44;
const prova = process.argv.includes('--prova') ? process.argv[process.argv.indexOf('--prova') + 1] : null;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** i momenti da tenere: fitti attorno al colpo, piu radi nella coda */
function tempi(t0, t1, contatto, fps, ciclo) {
  if (ciclo) return Array.from({ length: Math.round((t1 - t0) * fps) }, (_, i) => t0 + i / fps);
  const out = [];
  for (let t = t0; t < t1 - 1e-6; ) {
    out.push(t);
    const vicino = contatto !== undefined && t >= contatto - 0.001 && t < contatto + 0.1, coda = t > (contatto ?? t0) + 0.75;
    let passo = vicino ? 1 / 30 : coda ? 1 / 12 : 1 / fps;
    if (contatto !== undefined && t < contatto - 1e-6 && t + passo > contatto) passo = contatto - t;
    t += passo;
  }
  return out;
}

/** colore e luce in un'immagine premoltiplicata; dove c'e' solo luce, alfa 0 (si somma) e retino a gradini */
function fondi(f, w, h, luce) {
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const c = f.color[i], l = f.light[i], j = i * 4, x = i % w, y = (i / w) | 0;
    let a = (c >>> 24) / 255;
    let r = (c & 255) * a, g = ((c >>> 8) & 255) * a, b = ((c >>> 16) & 255) * a;
    let lr = (l & 255) * luce, lg = ((l >>> 8) & 255) * luce, lb = ((l >>> 16) & 255) * luce;
    if (a < 1) {
      const m = Math.max(lr, lg, lb) / 255, soglia = 0.3;
      const q = m <= soglia ? 0 : Math.min(3, Math.floor(((m - soglia) / (0.95 - soglia)) * 3 + BAYER[((y & 3) << 2) | (x & 3)])) / 3;
      const k = m > 0 ? (q * 0.9) / m : 0;
      (lr *= k), (lg *= k), (lb *= k);
      if (a > 0) { const aa = a < 0.12 ? 0 : Math.round(a * 5) / 5, kk = a ? aa / a : 0; (r *= kk), (g *= kk), (b *= kk), (a = aa); }
    }
    out[j] = Math.min(255, r + lr); out[j + 1] = Math.min(255, g + lg); out[j + 2] = Math.min(255, b + lb); out[j + 3] = a * 255;
  }
  return out;
}

/** poche tinte per effetto: taglio mediano sui colori pesati */
function tavolozza(imgs) {
  const conta = new Map();
  for (const m of imgs) for (let i = 0; i < m.length; i += 4) {
    if (!(m[i] | m[i + 1] | m[i + 2] | m[i + 3])) continue;
    const k = ((m[i] >> 3) << 15) | ((m[i + 1] >> 3) << 10) | ((m[i + 2] >> 3) << 5) | (m[i + 3] >> 3);
    let q = conta.get(k);
    if (!q) conta.set(k, (q = [0, 0, 0, 0, 0]));
    q[0] += m[i]; q[1] += m[i + 1]; q[2] += m[i + 2]; q[3] += m[i + 3]; q[4]++;
  }
  const punti = [...conta.entries()].map(([k, q]) => ({ k, c: q.slice(0, 4).map((v) => v / q[4]), n: Math.sqrt(q[4]) }));
  if (!punti.length) return { pal: [], mappa: new Map() };
  const PES = [1, 1.25, 0.8, 1.3];
  const scatola = (p) => {
    let asse = 0, max = -1;
    for (let a = 0; a < 4; a++) {
      let n = 0, s = 0, s2 = 0;
      for (const q of p) (n += q.n), (s += q.n * q.c[a]), (s2 += q.n * q.c[a] ** 2);
      const v = (s2 - s ** 2 / n) * PES[a] ** 2;
      if (v > max) (max = v), (asse = a);
    }
    return { p, asse, max };
  };
  let sc = [scatola(punti)];
  while (sc.length < COLORI) {
    sc.sort((a, b) => b.max - a.max);
    const s = sc[0];
    if (s.p.length < 2 || s.max < 60) break;
    const m = s.p.reduce((a, q) => a + q.n * q.c[s.asse], 0) / s.p.reduce((a, q) => a + q.n, 0);
    const A = s.p.filter((q) => q.c[s.asse] <= m), B = s.p.filter((q) => q.c[s.asse] > m);
    if (!A.length || !B.length) break;
    sc.splice(0, 1, scatola(A), scatola(B));
  }
  const mappa = new Map();
  const pal = sc.map((s, i) => {
    const n = s.p.reduce((a, q) => a + q.n, 0);
    for (const q of s.p) mappa.set(q.k, i + 1);
    return [0, 1, 2, 3].map((a) => Math.round(s.p.reduce((v, q) => v + q.n * q.c[a], 0) / n));
  });
  return { pal, mappa };
}

/** pagina con orizzonte: posa ogni riquadro il piu in alto possibile */
class Pagina {
  constructor() { this.o = [[0, 0, LATO]]; }
  copia() { const p = new Pagina(); p.o = this.o.map((s) => [...s]); return p; }
  posa(w, h) {
    let best = null;
    for (let i = 0; i < this.o.length; i++) {
      const x = this.o[i][0];
      if (x + w > LATO) break;
      let y = 0;
      for (let j = i, r = w; r > 0; j++) (y = Math.max(y, this.o[j][1])), (r -= this.o[j][2]);
      if (y + h <= LATO && (!best || y + h < best.f || (y + h === best.f && x < best.x))) best = { x, y, f: y + h };
    }
    if (!best) return null;
    const n = [];
    for (const [x, y, l] of this.o) {
      const a = x, b = x + l, c = best.x, d = best.x + w;
      if (b <= c || a >= d) { n.push([x, y, l]); continue; }
      if (a < c) n.push([a, y, c - a]);
      if (b > d) n.push([d, y, b - d]);
    }
    n.push([best.x, best.f, w]);
    n.sort((a, b) => a[0] - b[0]);
    this.o = [];
    for (const s of n) { const u = this.o.at(-1); if (u && u[1] === s[1]) u[2] += s[2]; else this.o.push(s); }
    return best;
  }
}

const crc = (() => { const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }); return (b) => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
function png(w, h, rgb) {
  const pezzo = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  const r = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, y * w * 3, w * 3).copy(r, y * (w * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pezzo('IHDR', ih), pezzo('IDAT', deflateSync(r)), pezzo('IEND', Buffer.alloc(0))]);
}

const fatti = [];
for (const [nome, d] of Object.entries(elenco)) {
  const mod = await import(`../../cripta/pixelfx/fx/${d.da ?? nome}.js`), meta = mod.meta, [W, H] = meta.size, [OX, OY0] = meta.origin, OY = OY0 - (d.su ?? 0);
  modo.terra = !!d.conTerra;
  const M = 24, w = W + M * 2, h = H + M * 2, ciclo = !!meta.loop && !d.unaVolta;
  const t0 = d.t0 ?? 0, t1 = Math.min(d.t1 ?? meta.duration, meta.duration), contatto = d.contatto ?? (ciclo ? undefined : mod.act?.hits?.[0]?.t);
  const T = tempi(t0, t1, contatto, d.fps ?? 15, ciclo), strati = d.strati ?? 1;
  const fx = createFx({ ...mod, meta }, { x: OX, y: OY0, ...(d.o ?? {}) });
  const f = createFrame(w, h, -M, -M), imgs = [];
  let ora = 0;
  for (const t of T) {
    // un soffio in piu: chi conta i fotogrammi col pavimento non sbaglia per un arrotondamento
    const a = t + 1e-4;
    if (a > ora) fx.update(a - ora), (ora = a);
    for (let s = 0; s < strati; s++) {
      clearFrame(f);
      fx.draw(f, strati === 2 ? (s ? 'front' : 'back') : undefined);
      imgs.push(fondi(f, w, h, d.luce ?? 0.8));
    }
  }
  const { pal, mappa } = tavolozza(imgs);
  const quadri = imgs.map((m) => {
    const px = new Uint8Array(w * h);
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let i = 0; i < w * h; i++) {
      const j = i * 4;
      if (!(m[j] | m[j + 1] | m[j + 2] | m[j + 3])) continue;
      const y = (i / w) | 0, x = i % w;
      if (d.alto !== undefined && y - M - OY > d.alto) continue;
      px[i] = mappa.get(((m[j] >> 3) << 15) | ((m[j + 1] >> 3) << 10) | ((m[j + 2] >> 3) << 5) | (m[j + 3] >> 3));
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (x1 < 0) return { w: 0, h: 0, ox: 0, oy: 0 };
    // le scintille isolate ai bordi allargherebbero il riquadro di molto per pochi pixel: si lasciano fuori
    let lit = 0, persi = 0;
    for (const v of px) if (v) lit++;
    const max = lit * (d.perdi ?? 0.035), S = 6, conta = (ax, ay, bx, by) => { let n = 0; for (let y = Math.max(ay, y0); y <= Math.min(by, y1); y++) for (let x = Math.max(ax, x0); x <= Math.min(bx, x1); x++) if (px[y * w + x]) n++; return n; };
    for (;;) {
      const lati = [[conta(x0, y0, x0 + S - 1, y1), y1 - y0], [conta(x1 - S + 1, y0, x1, y1), y1 - y0], [conta(x0, y0, x1, y0 + S - 1), x1 - x0], [conta(x0, y1 - S + 1, x1, y1), x1 - x0]].map(([n, l], i) => ({ n, q: n / (l + 8), i })).sort((a, b) => a.q - b.q);
      const l = lati[0];
      if (persi + l.n > max || x1 - x0 < 3 * S || y1 - y0 < 3 * S) break;
      persi += l.n;
      if (l.i === 0) x0 += S; else if (l.i === 1) x1 -= S; else if (l.i === 2) y0 += S; else y1 -= S;
    }
    const q = { w: x1 - x0 + 1, h: y1 - y0 + 1, ox: x0 - M - OX, oy: y0 - M - OY };
    q.px = new Uint8Array(q.w * q.h);
    for (let y = 0; y < q.h; y++) q.px.set(px.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + q.w), y * q.w);
    return q;
  });
  // in coda i fotogrammi vuoti non servono
  if (!ciclo) while (quadri.length > strati && quadri.slice(-strati).every((q) => !q.w)) (quadri.length -= strati), T.pop();
  const fine = ciclo ? t1 - t0 : Math.min(t1, T.at(-1) + 1 / 12) - t0;
  fatti.push({ nome, gruppo: d.gruppo ?? 'vari', quadri, T: T.map((t) => t - t0), pal, strati, fine, ciclo, terra: !!d.terra, contatto: contatto === undefined ? 0 : contatto - t0, area: quadri.reduce((a, q) => a + q.w * q.h, 0) });
  if (prova) {
    const n = Math.min(16, quadri.length), col = 4, z = 2, R = Math.ceil(n / col), img = new Uint8Array(w * z * col * h * z * R * 3).fill(96);
    for (let i = 0; i < n; i++) {
      const q = quadri[Math.floor((i * quadri.length) / n)], bx = (i % col) * w + M + OX + q.ox, by = Math.floor(i / col) * h + M + OY + q.oy;
      for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) {
        const v = q.px[y * q.w + x]; if (!v) continue;
        const c = pal[v - 1];
        for (let k = 0; k < z * z; k++) { const j = (((by + y) * z + ((k / z) | 0)) * w * z * col + (bx + x) * z + (k % z)) * 3; for (let e = 0; e < 3; e++) img[j + e] = Math.min(255, c[e] + img[j + e] * (1 - c[3] / 255)); }
      }
    }
    mkdirSync(prova, { recursive: true });
    writeFileSync(join(prova, nome.replace('/', '_') + '.png'), png(w * z * col, h * z * R, img));
  }
}

// un effetto sta tutto in una pagina; i gruppi restano vicini
for (const e of fatti) if (e.area > 420000) console.log('GRANDE', e.nome, (e.area / 1024) | 0, 'K', e.quadri.length);
const pagine = [];
const ordine = [...fatti].sort((a, b) => (a.gruppo < b.gruppo ? -1 : a.gruppo > b.gruppo ? 1 : b.area - a.area));
for (const e of ordine) {
  const q = e.quadri.map((v, i) => [v, i]).filter(([v]) => v.w).sort((a, b) => b[0].h - a[0].h || b[0].w - a[0].w);
  const prova1 = (pg) => { const c = pg.forma.copia(), pos = []; for (const [v] of q) { const r = c.posa(v.w, v.h); if (!r) return false; pos.push(r); } pg.forma = c; q.forEach(([v], i) => { v.x = pos[i].x; v.y = pos[i].y; for (let y = 0; y < v.h; y++) pg.px.set(v.px.subarray(y * v.w, (y + 1) * v.w), (pos[i].y + y) * LATO + pos[i].x); }); return true; };
  let k = pagine.findIndex((pg) => pg.gruppo === e.gruppo && prova1(pg));
  if (k < 0 && e.area < 90000) k = pagine.findIndex((pg) => prova1(pg));
  if (k < 0) { k = pagine.length; pagine.push({ gruppo: e.gruppo, forma: new Pagina(), px: new Uint8Array(LATO * LATO) }); if (!prova1(pagine[k])) throw new Error(`${e.nome}: non sta in una pagina (${e.area} pixel), accorcialo o abbassa gli fps`); }
  e.pagina = k;
}
const DIR = join(QUI, '../public/fx');
mkdirSync(DIR, { recursive: true });
for (const f of readdirSync(DIR)) if (/^\d+\.bin$/.test(f)) rmSync(join(DIR, f));
let peso = 0;
pagine.forEach((pg, i) => { const z = gzipSync(pg.px, { level: 9 }); peso += z.length; writeFileSync(join(DIR, `${String(i).padStart(2, '0')}.bin`), z); });
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const righe = fatti.map((e) => {
  const q = new Int16Array(e.quadri.flatMap((v) => [v.x ?? 0, v.y ?? 0, v.w, v.h, v.ox, v.oy])), t = new Uint16Array(e.T.map((v) => Math.round(v * 1000)));
  return `  '${e.nome}': [${e.pagina}, ${e.strati}, ${e.ciclo ? 1 : 0}, ${e.terra ? 1 : 0}, ${Math.round(e.fine * 1000)}, ${Math.round(e.contatto * 1000)}, '${b64(t)}', '${b64(q)}', '${b64(new Uint8Array(e.pal.flat()))}'],`;
});
writeFileSync(join(QUI, '../src/render/pixelfx-indice.ts'), `// Scritto da pixelfx/prepara.mjs: non modificare a mano.
// [pagina, strati, ciclo, a terra, durata ms, contatto ms, tempi u16, riquadri i16 (x y w h ox oy), tavolozza rgba]
export type RigaFx = readonly [number, number, number, number, number, number, string, string, string];
export const LATO_FX = ${LATO};
export const PAGINE_FX = ${pagine.length};
export const INDICE_FX = {
${righe.join('\n')}
} as const satisfies Record<string, RigaFx>;
`);
console.log(`${fatti.length} effetti, ${pagine.length} pagine (${pagine.length} MB in memoria se tutte), ${(peso / 1e6).toFixed(2)} MB da scaricare`);
for (const e of fatti) console.log(e.nome.padEnd(30), 'pag', e.pagina, 'ftg', e.quadri.length, 'colori', e.pal.length, 'area', (e.area / 1024) | 0, 'K  durata', e.fine.toFixed(2));
