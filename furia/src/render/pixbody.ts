import { hex } from '../core/util';
import { solve } from '../anim/rig';
import { STANCE, idle, sample, type ClipId } from '../anim/poses';
import { defDi, type Chi, type FighterId } from '../game/fighters';
import { BodyPainter, Wardrobe, pelle, type Look } from './body';
import { U, palette, tela, vicino, type Ctx } from './pix';

export type Luce = { rim: string; side: number; amb: string; k: number };
type C3 = [number, number, number];
const tavole = new Map<string, (r: number, g: number, b: number) => C3>();
const SS = 2;

/**
 * Il personaggio come sprite: disegnato al doppio della griglia, ridotto scegliendo per ogni pixel il
 * colore più presente (niente sfumature di bordo), con le sole tinte del costume e un contorno scuro.
 */
export class PixBody {
  static N = Math.ceil((BodyPainter.R * 2) / U);
  private bp = new BodyPainter();
  cv: HTMLCanvasElement; private x: Ctx;
  constructor() { [this.cv, this.x] = tela(PixBody.N, PixBody.N, true); this.bp.resize(SS / U); }
  tavola(L: Look, luce: Luce) {
    const k = L.def.id + L.def.style + Object.values(L.s).join('') + luce.rim + luce.amb; let q = tavole.get(k);
    if (!q) {
      const bp = new BodyPainter(); bp.resize(1); const j = solve(STANCE[L.def.style], L.def.build), w = new Wardrobe(L.def.id); for (let i = 0; i < 40; i++) w.step(j, 0, 0, 1, -0.2);
      const cv = bp.paint({ ...L, j, stone: 0, ice: 0, mood: 'atk', head: 1.4 }, w, 0, 0, 0, -110, 1, luce), [, x] = tela(cv.width, cv.height, true); x.drawImage(cv, 0, 0);
      const pal = palette(x.getImageData(0, 0, cv.width, cv.height).data, 30, 1); pal.push(hex('#120d18'), hex(L.s.glow), hex(luce.rim), hex('#ffffff'));
      q = vicino(pal); if (tavole.size > 60) tavole.clear(); tavole.set(k, q);
    }
    return q;
  }
  private im = new ImageData(PixBody.N, PixBody.N);
  /** sagoma già ridotta, senza lampi né contorno: cambiarli non costa un altro disegno */
  nudo = new Uint8ClampedArray(PixBody.N * PixBody.N * 4);
  box = [0, 0, 0, 0];
  /** Disegna la posa e la riduce a pixel. (cx, cy): punto di mondo al centro della tela. */
  posa(L: Look, W: Wardrobe, ox: number, oy: number, cx: number, cy: number, dir: number, luce: Luce) {
    const N = PixBody.N, tinto = L.stone > 0.1 || L.ice > 0.1, q = tinto ? null : this.tavola(L, luce); this.bp.paint(L, W, ox, oy, cx, cy, dir, luce, 0, '', !tinto);
    const [kx, ky, kw, kh] = this.bp.box, x0 = Math.max(1, (kx >> 1) - 1), y0 = Math.max(1, (ky >> 1) - 1), nw = Math.min(N - 1, Math.ceil((kx + kw) / SS) + 1) - x0, nh = Math.min(N - 1, Math.ceil((ky + kh) / SS) + 1) - y0;
    const o = this.nudo; o.fill(0); this.box = [x0, y0, nw, nh]; if (nw < 1 || nh < 1) return;
    const a = this.bp.leggi(x0 * SS, y0 * SS, nw * SS, nh * SS), RW = nw * SS, RH = nh * SS, W2 = RW * 4, am = hex(luce.amb), or = hex(luce.rim), lato = luce.side * 2, n2 = N * SS;
    const cs: C3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let y = 0; y < nh; y++) {
      const g = Math.max(0, Math.min(1, ((y + y0) * SS / n2 - 0.3) / 0.56)), ka = tinto ? 0 : luce.k * 0.4 + (Math.min(0.9, luce.k * 1.5) - luce.k * 0.4) * g;
      for (let x = 0; x < nw; x++) {
        const p = y * SS * W2 + x * SS * 4; if (!(a[p + 3] | a[p + 7] | a[p + W2 + 3] | a[p + W2 + 7])) continue; let n = 0;
        for (let e = 0; e < 4; e++) {
          const ex = x * SS + (e & 1), ey = y * SS + (e >> 1), i = ey * W2 + ex * 4; if (a[i + 3] <= 130) continue;
          let r = a[i], v = a[i + 1], b = a[i + 2];
          if (q) {
            r += (am[0] - r) * ka; v += (am[1] - v) * ka; b += (am[2] - b) * ka;
            const sx = ex + lato, sy = ey - 2; // luce di contorno: dove la sagoma spostata non copre
            if (sx < 0 || sy < 0 || sx >= RW || sy >= RH || a[sy * W2 + sx * 4 + 3] < 128) { r += (or[0] - r) * 0.85; v += (or[1] - v) * 0.85; b += (or[2] - b) * 0.85; }
            cs[n++] = q(r | 0, v | 0, b | 0);
          } else cs[n++] = [r & 0xe0 | 16, v & 0xe0 | 16, b & 0xe0 | 16];
        }
        if (n < 2) continue;
        // il più frequente; a pari merito il più lontano dal nero, così i dettagli non spariscono
        let best = cs[0], bs = -1; for (let i = 0; i < n; i++) { const c = cs[i]; let s = (c[0] + c[1] + c[2]) / 3000; for (let j = 0; j < n; j++) { const d = cs[j]; if (c === d || (c[0] === d[0] && c[1] === d[1] && c[2] === d[2])) s++; } if (s > bs) { bs = s; best = c; } }
        const j = ((y + y0) * N + x + x0) * 4; o[j] = best[0]; o[j + 1] = best[1]; o[j + 2] = best[2]; o[j + 3] = 255;
      }
    }
  }
  /** Lampo e contorno sopra all'ultima posa. */
  finisci(lampo = 0, col = '#ffffff', orlo = '#0e0a16'): HTMLCanvasElement {
    const N = PixBody.N, R = N * 4, o = this.im.data, [x0, y0, nw, nh] = this.box, fl = hex(col), k = hex(orlo); o.set(this.nudo);
    for (let y = y0; y < y0 + nh; y++) for (let j = (y * N + x0) * 4, e = j + nw * 4; j < e; j += 4) {
      if (o[j + 3] === 255) { if (lampo > 0) { const l = Math.min(1, lampo); o[j] += (fl[0] - o[j]) * l; o[j + 1] += (fl[1] - o[j + 1]) * l; o[j + 2] += (fl[2] - o[j + 2]) * l; } }
      else if (o[j - 1] === 255 || o[j + 7] === 255 || o[j - R + 3] === 255 || o[j + R + 3] === 255) { o[j] = k[0]; o[j + 1] = k[1]; o[j + 2] = k[2]; o[j + 3] = 254; }
    }
    this.x.putImageData(this.im, 0, 0); return this.cv;
  }
}

const LUCE_R: Luce = { rim: '#ffe6c0', side: 1, amb: '#2a1c50', k: 0.1 };
let banco: PixBody | null = null;
/**
 * Ritratto a pixel: `zoom` pixel per unità di mondo, inquadrato attorno al punto (fx, fy) del personaggio
 * (fy in frazione dell'altezza della testa). Serve per menu, vita e primo piano della suprema.
 */
export function ritratto(chi: FighterId | Chi, skin: number, w: number, h: number, zoom: number, clip: ClipId | 'guardia' | 'idle' = 'guardia', t = 12, su = 0, dir = 1, avanti = 0, piedi = false): HTMLCanvasElement {
  banco ??= new PixBody();
  const q0: Chi = typeof chi === 'string' ? { id: chi, sk: skin } : chi, id = q0.id, def = defDi(q0), pose = clip === 'guardia' ? { ...STANCE[def.style] } : clip === 'idle' ? idle(def.style, t) : sample(clip, def.style, t, id), j = solve(pose, def.build), W = new Wardrobe(id);
  for (let i = 0; i < 70; i++) W.step(j, 0, 0, dir, -0.3 * dir);
  const L: Look = { def, s: pelle(id, q0.sk, q0.cr?.tinte), j, wk: def.blade ?? '', open: false, mood: clip === 'guardia' || clip === 'idle' ? 'calm' : 'atk', head: 1.2, stone: 0, ice: 0, t: 10 };
  const q = banco.tavola(L, LUCE_R), bp = new BodyPainter(); bp.resize(zoom * 2);
  const cx = piedi ? avanti * dir : (j.head.x + avanti) * dir, cy = piedi ? su : j.head.y + su, src = bp.paint(L, W, 0, 0, cx, cy, dir, LUCE_R);
  const [b, bc] = tela(w * 2, h * 2, true); bc.drawImage(src, Math.round(w - src.width / 2), Math.round(h - src.height / 2));
  const a = bc.getImageData(0, 0, w * 2, h * 2).data, [cv, c] = tela(w, h, true), im = c.createImageData(w, h), o = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (y * w * 4 + x * 2) * 4, i = [p, p + 4, p + w * 8, p + w * 8 + 4].filter((k) => a[k + 3] > 130); if (i.length < 2) continue;
    const cs = i.map((k) => q(a[k], a[k + 1], a[k + 2])); let best = cs[0], bn = 0; for (const c0 of cs) { const n = cs.filter((c1) => c1 === c0).length + (c0[0] + c0[1] + c0[2]) / 3000; if (n > bn) { bn = n; best = c0; } }
    const k = (y * w + x) * 4; o[k] = best[0]; o[k + 1] = best[1]; o[k + 2] = best[2]; o[k + 3] = 255;
  }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = (y * w + x) * 4; if (o[k + 3]) continue; if (o[k - 1] === 255 || o[k + 7] === 255 || o[k - w * 4 + 3] === 255 || o[k + w * 4 + 3] === 255) { o[k] = 14; o[k + 1] = 10; o[k + 2] = 22; o[k + 3] = 254; } }
  c.putImageData(im, 0, 0); void b; return cv;
}

/** ingombro della testa (capelli, corna e cappello compresi) attorno al suo centro: alto, sinistra, destra */
const TESTA: Record<FighterId, [number, number, number]> = { kael: [-51, -42, 31], nyx: [-30, -28, 24], boro: [-30, -26, 26], vesna: [-36, -27, 25], volt: [-52, -27, 29], oryn: [-42, -40, 43], mirta: [-49, -36, 24], kenji: [-48, -27, 26], marea: [-36, -29, 23], toro: [-46, -26, 26], azrak: [-62, -30, 37], zaira: [-59, -32, 29], fosco: [-68, -34, 38], sahir: [-41, -30, 27], dissa: [-62, -41, 33], ora: [-52, -47, 31] };
/** viso intero: la testa entra sempre tutta nei `vis` pixel centrali, il resto della tela è spalla che riempie la casella */
export function viso(chi: FighterId | Chi, skin: number, w: number, h: number, dir = 1, vis = h, sotto = 27): HTMLCanvasElement {
  const [t, l, r] = TESTA[typeof chi === 'string' ? chi : chi.id], z = Math.min((h - 4) / (sotto - t), (vis - 4) / (r - l), h / 64);
  return ritratto(chi, skin, w, h, z, 'guardia', 12, t + (h / 2 - 3) / z, dir, (l + r) / 2);
}
