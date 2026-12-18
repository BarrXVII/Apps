// Analisi del livello di errore (ELA): si ricomprime l'immagine in JPEG e si
// guarda quanto cambia ogni zona. Parti incollate o ritoccate a volte
// "si accendono" in modo diverso dal resto. È solo un aiuto visivo.

export interface ElaResult {
  url: string;
  width: number;
  height: number;
}

const MAX = 1400;

async function decode(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob, { imageOrientation: 'from-image' } as ImageBitmapOptions);
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export async function errorLevel(file: Blob, quality = 0.9, gain = 18): Promise<ElaResult> {
  const bmp = await decode(file);
  const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const a = canvas(w, h);
  const ca = a.getContext('2d', { willReadFrequently: true })!;
  ca.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const orig = ca.getImageData(0, 0, w, h);

  const jpg = await new Promise<Blob>((res, rej) => a.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), 'image/jpeg', quality));
  const bmp2 = await decode(jpg);
  const b = canvas(w, h);
  const cb = b.getContext('2d', { willReadFrequently: true })!;
  cb.drawImage(bmp2, 0, 0, w, h);
  bmp2.close?.();
  const re = cb.getImageData(0, 0, w, h);

  const out = cb.createImageData(w, h);
  const o = orig.data;
  const r = re.data;
  const d = out.data;
  for (let i = 0; i < o.length; i += 4) {
    const diff = (Math.abs(o[i] - r[i]) + Math.abs(o[i + 1] - r[i + 1]) + Math.abs(o[i + 2] - r[i + 2])) / 3;
    const v = Math.min(255, diff * gain);
    // scala "calore": nero → blu → giallo → bianco
    d[i] = Math.min(255, v * 1.6);
    d[i + 1] = Math.min(255, Math.max(0, v * 1.3 - 60));
    d[i + 2] = Math.min(255, v < 90 ? v * 1.8 : 255 - (v - 90) * 1.2);
    d[i + 3] = 255;
  }
  cb.putImageData(out, 0, 0);
  return { url: b.toDataURL('image/png'), width: w, height: h };
}
