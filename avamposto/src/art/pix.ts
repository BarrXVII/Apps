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
