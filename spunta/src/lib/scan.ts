// Legge le foto sul telefono: codice a barre (zxing) e testo della scadenza (tesseract). Niente server.
import type { Worker } from 'tesseract.js';

/** Foto → canvas ridimensionato (lato lungo al massimo `max` px), già girato secondo l'EXIF. */
export async function fileToCanvas(file: Blob, max = 1600): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions).catch(async () => {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  });
  const w = 'width' in bmp ? bmp.width : 0;
  const h = 'height' in bmp ? bmp.height : 0;
  const k = Math.min(1, max / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext('2d')!.drawImage(bmp as CanvasImageSource, 0, 0, c.width, c.height);
  return c;
}

/** Miniatura JPEG piccola da salvare con il prodotto. */
export function thumb(c: HTMLCanvasElement, size = 96): string {
  const t = document.createElement('canvas');
  const k = size / Math.max(c.width, c.height);
  t.width = Math.round(c.width * k);
  t.height = Math.round(c.height * k);
  t.getContext('2d')!.drawImage(c, 0, 0, t.width, t.height);
  return t.toDataURL('image/jpeg', 0.7);
}

function rotated(c: HTMLCanvasElement, deg: 90 | 180 | 270) {
  const r = document.createElement('canvas');
  const side = deg === 180;
  r.width = side ? c.width : c.height;
  r.height = side ? c.height : c.width;
  const g = r.getContext('2d')!;
  g.translate(r.width / 2, r.height / 2);
  g.rotate((deg * Math.PI) / 180);
  g.drawImage(c, -c.width / 2, -c.height / 2);
  return r;
}

/** Codice a barre EAN/UPC nella foto, se c'è. */
export async function readBarcode(c: HTMLCanvasElement): Promise<string | null> {
  const Z = await import('@zxing/library');
  const hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]);
  hints.set(Z.DecodeHintType.TRY_HARDER, true);
  const reader = new Z.MultiFormatReader();
  reader.setHints(hints);
  const tryOne = (cv: HTMLCanvasElement) => {
    const { data, width, height } = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height);
    const lum = new Uint8ClampedArray(width * height);
    for (let i = 0, j = 0; j < lum.length; i += 4, j++) lum[j] = (data[i] * 299 + data[i + 1] * 587 + data[i + 2] * 114) / 1000;
    try {
      return reader.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(lum, width, height)))).getText();
    } catch {
      return null;
    }
  };
  const small = document.createElement('canvas');
  const k = Math.min(1, 900 / Math.max(c.width, c.height));
  small.width = Math.round(c.width * k);
  small.height = Math.round(c.height * k);
  small.getContext('2d')!.drawImage(c, 0, 0, small.width, small.height);
  for (const cv of [small, c, rotated(small, 90)]) {
    const r = tryOne(cv);
    if (r) return r;
    await new Promise((ok) => setTimeout(ok, 0));
  }
  return null;
}

/** Versione in bianco e nero ad alto contrasto, che aiuta con le date stampate a puntini. */
function contrast(c: HTMLCanvasElement) {
  const o = document.createElement('canvas');
  o.width = c.width;
  o.height = c.height;
  const g = o.getContext('2d')!;
  g.drawImage(c, 0, 0);
  const img = g.getImageData(0, 0, o.width, o.height);
  const d = img.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
  const avg = sum / (d.length / 4);
  for (let i = 0; i < d.length; i += 4) {
    const v = (d[i] + d[i + 1] + d[i + 2]) / 3 < avg * 0.82 ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  g.putImageData(img, 0, 0);
  return o;
}

let worker: Promise<Worker> | null = null;
const base = () => new URL(`${import.meta.env.BASE_URL}ocr/`, location.href).href;

function getWorker(onProgress?: (p: number, label: string) => void) {
  worker ??= import('tesseract.js').then(({ createWorker }) =>
    createWorker('eng', 1, {
      workerPath: `${base()}worker.min.js`,
      corePath: `${base()}core`,
      langPath: `${base()}lang`,
      gzip: true,
      workerBlobURL: false,
      logger: (m) => onProgress?.(m.progress, m.status),
    }),
  );
  worker.catch(() => (worker = null));
  return worker;
}

/** Testo della foto (per cercare la data). La prima volta scarica il lettore, poi resta sul telefono. */
export async function readText(c: HTMLCanvasElement, onProgress?: (p: number, label: string) => void): Promise<string> {
  const w = await getWorker(onProgress);
  const a = await w.recognize(c);
  const b = await w.recognize(contrast(c));
  return `${a.data.text}\n${b.data.text}`;
}
