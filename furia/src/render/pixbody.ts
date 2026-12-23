import { hex } from '../core/util';
import { solve } from '../anim/rig';
import { STANCE, idle, sample, type ClipId } from '../anim/poses';
import { defOf, type FighterId } from '../game/fighters';
import { BodyPainter, SKINS, Wardrobe, type Look } from './body';
import { U, palette, tela, vicino, type Ctx } from './pix';

type Luce = { rim: string; side: number; amb: string; k: number };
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
  private rd: Ctx; private rc: HTMLCanvasElement;
  cv: HTMLCanvasElement; private x: Ctx;
  constructor() { [this.cv, this.x] = tela(PixBody.N, PixBody.N, true); this.bp.resize(SS / U); [this.rc, this.rd] = tela(PixBody.N * SS, PixBody.N * SS, true); }
  tavola(L: Look, luce: Luce) {
    const k = L.def.id + L.s.a + L.s.hair + luce.rim + luce.amb; let q = tavole.get(k);
    if (!q) {
      const bp = new BodyPainter(); bp.resize(1); const j = solve(STANCE[L.def.style], L.def.build), w = new Wardrobe(L.def.id); for (let i = 0; i < 40; i++) w.step(j, 0, 0, 1, -0.2);
      const cv = bp.paint({ ...L, j, stone: 0, ice: 0, mood: 'atk', head: 1.4 }, w, 0, 0, 0, -110, 1, luce), [, x] = tela(cv.width, cv.height, true); x.drawImage(cv, 0, 0);
      const pal = palette(x.getImageData(0, 0, cv.width, cv.height).data, 30, 1); pal.push(hex('#120d18'), hex(L.s.glow), hex(luce.rim), hex('#ffffff'));
      q = vicino(pal); if (tavole.size > 40) tavole.clear(); tavole.set(k, q);
    }
    return q;
  }
  /** (cx, cy): punto di mondo al centro della tela. */
  paint(L: Look, W: Wardrobe, ox: number, oy: number, cx: number, cy: number, dir: number, luce: Luce, lampo = 0, col = '#ffffff', orlo = '#0e0a16'): HTMLCanvasElement {
    const N = PixBody.N, q = L.stone > 0.1 || L.ice > 0.1 ? null : this.tavola(L, luce), src = this.bp.paint(L, W, ox, oy, cx, cy, dir, luce);
    const [kx, ky, kw, kh] = this.bp.box, x0 = Math.max(0, (kx >> 1) - 1), y0 = Math.max(0, (ky >> 1) - 1), nw = Math.min(N, Math.ceil((kx + kw) / SS) + 1) - x0, nh = Math.min(N, Math.ceil((ky + kh) / SS) + 1) - y0;
    this.rd.clearRect(0, 0, this.rc.width, this.rc.height); this.rd.drawImage(src, 0, 0); this.x.clearRect(0, 0, N, N);
    const a = this.rd.getImageData(x0 * SS, y0 * SS, nw * SS, nh * SS).data, im = this.x.createImageData(nw, nh), o = im.data, W2 = nw * SS * 4;
    const cs: C3[] = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], fl = hex(col);
    for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
      const p = y * SS * W2 + x * SS * 4; if (!(a[p + 3] | a[p + 7] | a[p + W2 + 3] | a[p + W2 + 7])) continue;
      const at = [p, p + 4, p + W2, p + W2 + 4]; let n = 0;
      for (const i of at) if (a[i + 3] > 130) { cs[n++] = q ? q(a[i], a[i + 1], a[i + 2]) : [a[i] & 0xe0 | 16, a[i + 1] & 0xe0 | 16, a[i + 2] & 0xe0 | 16]; }
      if (n < 2) continue;
      // il più frequente; a pari merito il più lontano dal nero, così i dettagli non spariscono
      let best = 0, bs = -1; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) if (cs[i][0] === cs[j][0] && cs[i][1] === cs[j][1] && cs[i][2] === cs[j][2]) s += 1; s += (cs[i][0] + cs[i][1] + cs[i][2]) / 3000; if (s > bs) { bs = s; best = i; } }
      const c = cs[best], j = (y * nw + x) * 4;
      if (lampo >= 1) { o[j] = fl[0]; o[j + 1] = fl[1]; o[j + 2] = fl[2]; } else { o[j] = c[0] + (fl[0] - c[0]) * lampo; o[j + 1] = c[1] + (fl[1] - c[1]) * lampo; o[j + 2] = c[2] + (fl[2] - c[2]) * lampo; }
      o[j + 3] = 255;
    }
    const k = hex(orlo);
    for (let y = 1; y < nh - 1; y++) for (let x = 1; x < nw - 1; x++) { const j = (y * nw + x) * 4; if (o[j + 3]) continue; if (o[j - 1] === 255 || o[j + 7] === 255 || o[j - nw * 4 + 3] === 255 || o[j + nw * 4 + 3] === 255) { o[j] = k[0]; o[j + 1] = k[1]; o[j + 2] = k[2]; o[j + 3] = 254; } }
    this.x.putImageData(im, x0, y0); return this.cv;
  }
}

const LUCE_R: Luce = { rim: '#ffe6c0', side: 1, amb: '#2a1c50', k: 0.1 };
let banco: PixBody | null = null;
/**
 * Ritratto a pixel: `zoom` pixel per unità di mondo, inquadrato attorno al punto (fx, fy) del personaggio
 * (fy in frazione dell'altezza della testa). Serve per menu, vita e primo piano della suprema.
 */
export function ritratto(id: FighterId, skin: number, w: number, h: number, zoom: number, clip: ClipId | 'guardia' | 'idle' = 'guardia', t = 12, su = 0, dir = 1, avanti = 0, piedi = false): HTMLCanvasElement {
  banco ??= new PixBody();
  const def = defOf(id), pose = clip === 'guardia' ? { ...STANCE[def.style] } : clip === 'idle' ? idle(def.style, t) : sample(clip, def.style, t), j = solve(pose, def.build), W = new Wardrobe(id);
  for (let i = 0; i < 70; i++) W.step(j, 0, 0, dir, -0.3 * dir);
  const L: Look = { def, s: SKINS[id][skin] ?? SKINS[id][0], j, wk: def.blade ?? '', open: false, mood: clip === 'guardia' || clip === 'idle' ? 'calm' : 'atk', head: 1.2, stone: 0, ice: 0, t: 10 };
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
const TESTA: Record<FighterId, [number, number, number]> = { kael: [-51, -42, 31], nyx: [-30, -28, 24], boro: [-30, -26, 26], vesna: [-36, -27, 25], volt: [-52, -27, 29], oryn: [-42, -40, 43], mirta: [-49, -36, 24], kenji: [-48, -27, 26], marea: [-36, -29, 23], toro: [-46, -26, 26], azrak: [-62, -30, 37] };
/** viso intero: la testa entra sempre tutta nei `vis` pixel centrali, il resto della tela è spalla che riempie la casella */
export function viso(id: FighterId, skin: number, w: number, h: number, dir = 1, vis = h, sotto = 27): HTMLCanvasElement {
  const [t, l, r] = TESTA[id], z = Math.min((h - 4) / (sotto - t), (vis - 4) / (r - l), h / 64);
  return ritratto(id, skin, w, h, z, 'guardia', 12, t + (h / 2 - 3) / z, dir, (l + r) / 2);
}
