// Strumenti per dipingere pixel art via codice su piccole tele.

export type Canvas = HTMLCanvasElement;
export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): Canvas {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function ctx2d(c: Canvas): Ctx {
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  return x;
}

/** Pennello a pixel: tutte le coordinate sono intere, ogni chiamata disegna pixel pieni. */
export class Painter {
  readonly c: Canvas;
  readonly x: Ctx;
  constructor(public w: number, public h: number) {
    this.c = makeCanvas(w, h);
    this.x = ctx2d(this.c);
  }
  px(x: number, y: number, col: string) {
    this.x.fillStyle = col;
    this.x.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  fill(x: number, y: number, w: number, h: number, col: string) {
    if (w <= 0 || h <= 0) return;
    this.x.fillStyle = col;
    this.x.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  /** Ellisse piena a pixel (per teste tonde e chiome). */
  blob(cx: number, cy: number, rx: number, ry: number, col: string) {
    this.x.fillStyle = col;
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.35) * (ry + 0.35)))));
      if (half > 0) this.x.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
    }
  }
  /** Punti sparsi per dare grana alle superfici. */
  speckle(x: number, y: number, w: number, h: number, cols: string[], density: number, rnd: () => number) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (rnd() < density) this.px(x + i, y + j, cols[Math.floor(rnd() * cols.length)]);
  }
  /**
   * Ammorbidisce le forme: smussa gli spigoli vivi (niente sagome "a cubetti") e aggiunge
   * volume con una luce sul bordo in alto a sinistra e un'ombra sul bordo in basso a destra.
   */
  soften(vol = 0.16) {
    const img = this.x.getImageData(0, 0, this.w, this.h);
    const d = img.data, w = this.w, h = this.h;
    const A = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
    const kill: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!A(x, y)) continue;
        // spigolo ad angolo retto (due lati dritti lunghi almeno 3 pixel): lo smussiamo
        for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          if (A(x - sx, y) || A(x, y - sy)) continue;
          if (A(x + sx, y) && A(x + 2 * sx, y) && A(x, y + sy) && A(x, y + 2 * sy) &&
              !A(x + sx, y - sy) && !A(x + 2 * sx, y - sy) && !A(x - sx, y + sy) && !A(x - sx, y + 2 * sy)) { kill.push((y * w + x) * 4); break; }
        }
      }
    for (const i of kill) d[i + 3] = 0;
    const src = new Uint8ClampedArray(d);
    const S = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (!src[i + 3]) continue;
        let f = 1;
        if (!S(x + 1, y) || !S(x, y + 1)) f = 1 - vol;
        else if (!S(x - 1, y) || !S(x, y - 1)) f = 1 + vol * 0.6;
        else if (!S(x + 2, y) || !S(x, y + 2)) f = 1 - vol * 0.4; // sfumatura verso il bordo in ombra
        if (f !== 1) { d[i] = d[i] * f; d[i + 1] = d[i + 1] * f; d[i + 2] = d[i + 2] * f; }
      }
    this.x.putImageData(img, 0, 0);
  }
  /** Contorno colorato (selout): ogni pixel del bordo prende il colore scurito del vicino, linee meno dure. */
  selout(dark = '#1b1520', k = 0.42) {
    const img = this.x.getImageData(0, 0, this.w, this.h);
    const d = img.data, w = this.w, h = this.h;
    const dr = parseInt(dark.slice(1, 3), 16), dg = parseInt(dark.slice(3, 5), 16), db = parseInt(dark.slice(5, 7), 16);
    const src = new Uint8ClampedArray(d);
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : src[(y * w + x) * 4 + 3] ? (y * w + x) * 4 : -1);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3]) continue;
        // sotto e a destra il contorno resta scuro (ombra), sopra e a sinistra prende il colore
        const nb = [at(x, y - 1), at(x - 1, y), at(x + 1, y), at(x, y + 1)];
        const j = nb.find((v) => v >= 0);
        if (j === undefined) continue;
        const lit = nb[0] >= 0 || nb[1] >= 0 ? 0 : 1; // bordo inferiore/destro → più scuro
        const kk = lit ? k * 0.45 : k;
        d[i] = dr + (src[j] - dr) * kk; d[i + 1] = dg + (src[j + 1] - dg) * kk; d[i + 2] = db + (src[j + 2] - db) * kk; d[i + 3] = 255;
      }
    this.x.putImageData(img, 0, 0);
  }
  /** Contorno scuro di 1 pixel attorno a tutto ciò che è disegnato: il segno tipico della pixel art. */
  outline(col = '#1b1520', diag = false) {
    const img = this.x.getImageData(0, 0, this.w, this.h);
    const d = img.data;
    const w = this.w, h = this.h;
    const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
    const out: number[] = [];
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (a(x, y) > 0) continue;
        let n = a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1);
        if (!n && diag) n = a(x - 1, y - 1) || a(x + 1, y - 1) || a(x - 1, y + 1) || a(x + 1, y + 1);
        if (n) out.push(x, y);
      }
    this.x.fillStyle = col;
    for (let i = 0; i < out.length; i += 2) this.x.fillRect(out[i], out[i + 1], 1, 1);
  }
}

export function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

/** Versione bianca piena di uno sprite, per il lampo quando viene colpito. */
export function silhouette(src: Canvas, col = '#ffffff'): Canvas {
  const c = makeCanvas(src.width, src.height);
  const x = ctx2d(c);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = col;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}
