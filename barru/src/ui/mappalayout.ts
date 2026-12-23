// Dove vanno i nomi sulla mappa. Solo conti, niente grafica: si calcola una volta per ogni zoom, in
// coordinate della carta intera, così trascinando la mappa i nomi restano fermi accanto al loro segno.
// Un nome sta sempre attaccato al suo segno (a destra, a sinistra, sotto, sopra): se non c'è posto non
// si scrive, e si legge toccando il segno o avvicinando la mappa.

export interface Rett {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface VoceSegno {
  id: string;
  x: number;
  y: number;
  /** raggio del segno in pixel */
  r: number;
  /** più basso = più importante */
  rango: number;
  /** larghezza e altezza della targhetta; assente = nessun nome a questo zoom */
  w?: number;
  h?: number;
}

export interface VoceZona {
  id: string;
  /** centro ideale */
  x: number;
  y: number;
  /** misure possibili della scritta, dalla preferita: si usa la prima che trova posto libero */
  forme: { w: number; h: number }[];
  /** la scritta deve stare sulla sua terra: vero se il punto le appartiene */
  dentro: (x: number, y: number) => boolean;
}

export interface Disposta {
  segni: Set<string>;
  nomi: Map<string, Rett>;
  zone: Map<string, Rett & { forma: number }>;
}

export const tocca = (a: Rett, b: Rett, m = 0) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;
const dentroA = (r: Rett, b: Rett) => r.x >= b.x && r.y >= b.y && r.x + r.w <= b.x + b.w && r.y + r.h <= b.y + b.h;
const quadro = (s: { x: number; y: number; r: number }): Rett => ({ x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 });

/**
 * Prima i segni (quelli che finirebbero uno sull'altro lasciano il posto al più importante), poi i nomi
 * (con `tutti` nessun segno si nasconde, nemmeno se si toccano)
 * delle zone, nel punto più sgombro della loro terra, infine i nomi dei segni dal più importante.
 */
export function disponi(segni: VoceSegno[], zone: VoceZona[], bordo: Rett, presi: Rett[] = [], tutti = false): Disposta {
  const out: Disposta = { segni: new Set(), nomi: new Map(), zone: new Map() };
  const ord = [...segni].sort((a, b) => a.rango - b.rango);
  const posti: VoceSegno[] = [];
  for (const s of ord) {
    if (!tutti && posti.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < (o.r + s.r) * 0.92)) continue;
    posti.push(s);
    out.segni.add(s.id);
  }
  const occ: Rett[] = [...presi, ...posti.map(quadro)];
  for (const z of zone) {
    let best: (Rett & { forma: number }) | null = null;
    let bc = Infinity;
    const passo = 6;
    z.forme.forEach((f, forma) => {
      for (let j = -24; j <= 24; j++)
        for (let i = -24; i <= 24; i++) {
          const cx = z.x + i * passo;
          const cy = z.y + j * passo;
          // il centro della scritta sta sempre sulla terra giusta, i capi il più possibile
          if (!z.dentro(cx, cy)) continue;
          let c = forma * 14 + Math.hypot(i, j) * 0.8;
          if (!z.dentro(cx - f.w * 0.4, cy)) c += 14;
          if (!z.dentro(cx + f.w * 0.4, cy)) c += 14;
          if (c >= bc) continue;
          const r = { x: cx - f.w / 2, y: cy - f.h / 2, w: f.w, h: f.h, forma };
          if (!dentroA(r, bordo) || occ.some((o) => tocca(r, o, 2))) continue;
          bc = c;
          best = r;
        }
    });
    if (best) out.zone.set(z.id, best), occ.push(best);
  }
  for (const s of posti) {
    if (!s.w || !s.h) continue;
    const g = s.r + 3;
    const prove: [number, number][] = [
      [s.x + g, s.y - s.h / 2],
      [s.x - g - s.w, s.y - s.h / 2],
      [s.x - s.w / 2, s.y + g],
      [s.x - s.w / 2, s.y - g - s.h],
      [s.x + g * 0.7, s.y + g * 0.6],
      [s.x + g * 0.7, s.y - g * 0.6 - s.h],
      [s.x - g * 0.7 - s.w, s.y + g * 0.6],
      [s.x - g * 0.7 - s.w, s.y - g * 0.6 - s.h],
    ];
    for (const [x, y] of prove) {
      const r = { x, y, w: s.w, h: s.h };
      if (!dentroA(r, bordo) || occ.some((o) => tocca(r, o, 1))) continue;
      occ.push(r);
      out.nomi.set(s.id, r);
      break;
    }
  }
  return out;
}

/** "Ghiacci di Brinamorta" → due righe equilibrate, spezzate su uno spazio. */
export function dueRighe(s: string): string[] {
  let best: string[] = [s];
  let bl = s.length <= 9 ? 0 : Infinity;
  for (let i = s.indexOf(' '); i > 0; i = s.indexOf(' ', i + 1)) {
    const l = Math.max(i, s.length - i - 1);
    if (l < bl) (bl = l), (best = [s.slice(0, i), s.slice(i + 1)]);
  }
  return best;
}
