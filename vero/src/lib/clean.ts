// "Pulisci": ridisegna la foto su una tela e la salva di nuovo. Il nuovo file
// contiene solo i pixel: niente posizione GPS, modello del telefono, data,
// programmi usati. Le Content Credentials vengono tolte anche loro.

export interface Cleaned {
  blob: Blob;
  name: string;
  url: string;
  width: number;
  height: number;
}

export async function cleanImage(file: File, maxSide = 0): Promise<Cleaned> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const scale = maxSide > 0 ? Math.min(1, maxSide / Math.max(bmp.width, bmp.height)) : 1;
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const png = file.type === 'image/png';
  if (!png) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const type = png ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Impossibile salvare'))), type, 0.92));
  const base = (file.name || 'foto').replace(/\.[^.]+$/, '');
  return { blob, name: `${base}-pulita.${png ? 'png' : 'jpg'}`, url: URL.createObjectURL(blob), width: w, height: h };
}
