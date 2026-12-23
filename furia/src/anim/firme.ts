import type { Pose } from './poses';

/**
 * La firma di ogni lottatore: come soffre, come solleva e lancia, come urla quando scatena la Furia.
 * I tempi restano uguali per tutti (la lotta è pari), cambia la sagoma.
 */
type P = Partial<Pose>;
export interface Firma {
  /** braccia quando incassa, e quanto piega busto, testa, bacino e gambe */
  male: [aN: number, rN: number, aF: number, rF: number]; corpo: [lean: number, bend: number, head: number, tw: number, hy: number, nx: number, fx: number];
  /** nelle prese: differenza fra le due braccia, busto, testa, gambe */
  presa: [aN: number, aF: number, lean: number, head: number, hy: number, nx: number, fx: number, ny: number];
  /** si raccoglie, poi esplode */
  urlo: [P, P];
}
export const FIRME: Record<string, Firma> = {
  // si tiene il fianco, l'altro pugno resta chiuso; grida coi pugni ai fianchi
  kael: { male: [-34, 0.36, -58, 0.86], corpo: [0, 0, 0, 0.2, 0, -0.04, 0.04], presa: [0, -14, 0, 0, 0, 0, 0.1, 0], urlo: [{ hy: 0.6, lean: 30, bend: 26, head: 24, aN: 70, rN: 0.42, aF: 88, rF: 0.42 }, { hy: 0.8, lean: -12, bend: -14, head: -36, aN: -40, rN: 0.6, aF: 44, rF: 0.6, tw: 0, nx: -0.56, fx: 0.52 }] },
  // si raggomitola di lato; urla accovacciata, braccia tese dietro come ali
  nyx: { male: [-104, 0.94, -72, 0.9], corpo: [12, 14, 10, 0.5, -0.1, -0.12, 0.08], presa: [18, -8, 14, -10, -0.12, -0.2, 0, 0], urlo: [{ hy: 0.46, lean: 50, bend: 30, head: 30, aN: 30, rN: 0.4, aF: 20, rF: 0.4 }, { hy: 0.58, lean: 36, bend: -10, head: -50, aN: -118, rN: 1, aF: -88, rF: 1, tw: 0, nx: -0.6, fx: 0.4 }] },
  // incassa come un muro; si batte il petto
  boro: { male: [-14, 0.98, 34, 0.96], corpo: [12, 6, 14, 0, 0.04, -0.08, 0.1], presa: [-4, 10, 10, 8, 0.02, -0.12, 0.12, 0], urlo: [{ hy: 0.7, lean: 30, bend: 30, head: 20, aN: 150, rN: 0.6, aF: 10, rF: 0.98 }, { hy: 0.94, lean: -14, bend: -20, head: -30, aN: 74, rN: 0.34, aF: 158, rF: 0.62, tw: 0, nx: -0.52, fx: 0.5 }] },
  // si copre il viso col dorso della mano; grida dritta con le braccia a croce
  vesna: { male: [142, 0.5, -66, 0.94], corpo: [-8, -8, -8, 0.3, 0.06, 0.1, -0.06], presa: [-20, 16, -8, 6, 0.1, 0.12, -0.1, 0], urlo: [{ hy: 0.86, lean: 10, bend: 14, head: 26, aN: 60, rN: 0.4, aF: 80, rF: 0.42 }, { hy: 1.02, lean: -10, bend: -16, head: -26, aN: -94, rN: 1, aF: 94, rF: 1, tw: 0, nx: -0.12, fx: 0.16 }] },
  // scatta come per una scossa, dita aperte; urla storto con una mano in cielo
  volt: { male: [64, 0.7, -112, 0.74], corpo: [-6, 12, -14, -0.4, 0, 0.12, 0.14], presa: [26, -20, 6, 14, 0, -0.1, 0.16, 0.1], urlo: [{ hy: 0.7, lean: -20, bend: 20, head: 30, aN: -60, rN: 0.5, aF: 60, rF: 0.4 }, { hy: 0.92, lean: 14, bend: -30, head: -34, aN: 174, rN: 1, aF: -46, rF: 0.96, tw: 0.8, nx: -0.4, fx: 0.5 }] },
  // assorbe con le mani basse; niente grido: palmi giunti e poi aperti in basso
  oryn: { male: [18, 0.7, 6, 0.74], corpo: [-10, 0, 6, 0, 0.04, 0.08, -0.04], presa: [-10, -10, 8, 10, 0.08, 0, -0.14, 0], urlo: [{ hy: 0.92, lean: 2, bend: 6, head: 16, aN: 106, rN: 0.52, aF: 108, rF: 0.54 }, { hy: 0.72, lean: 0, bend: -6, head: -14, aN: -34, rN: 0.94, aF: 58, rF: 0.94, tw: 0.1, nx: -0.5, fx: 0.54 }] },
  // si accuccia graffiando l'aria; ruggisce a quattro zampe
  mirta: { male: [-76, 0.76, 72, 0.56], corpo: [18, 12, -12, 0, -0.16, -0.1, 0.12], presa: [10, 18, 10, -14, -0.14, -0.14, 0.14, 0], urlo: [{ hy: 0.44, lean: 60, bend: 30, head: 20, aN: 20, rN: 0.9, aF: 40, rF: 0.9 }, { hy: 0.52, lean: 66, bend: -24, head: -78, aN: -4, rN: 1, aF: 26, rF: 1, tw: 0.3, nx: -0.66, fx: 0.44 }] },
  // stringe l'elsa anche quando cade; urla con la mano sulla lama
  kenji: { male: [-52, 0.96, 70, 0.36], corpo: [6, -6, 16, 0.4, -0.02, -0.16, 0], presa: [8, -26, -6, 0, -0.04, -0.2, 0.18, 0], urlo: [{ hy: 0.66, lean: 34, bend: 6, head: 30, aN: -30, rN: 0.6, aF: 10, rF: 0.6, wp: -80 }, { hy: 0.82, lean: 8, bend: -8, head: -18, aN: 128, rN: 0.86, aF: 118, rF: 0.72, wp: 176, tw: 0.7, nx: -0.62, fx: 0.46 }] },
  // si lascia portare, braccia come onde; gira con un braccio ad arco
  marea: { male: [-134, 0.92, 46, 0.94], corpo: [-14, -14, -6, -0.3, 0.04, 0.06, -0.1], presa: [-26, 4, -10, -12, 0.06, 0.1, 0, 0.16], urlo: [{ hy: 0.68, lean: 26, bend: 26, head: 10, aN: -50, rN: 0.9, aF: 6, rF: 0.8 }, { hy: 0.98, lean: -26, bend: -30, head: -30, aN: -148, rN: 0.96, aF: 126, rF: 0.96, tw: 0.6, nx: -0.5, fx: 0.16, tN: -40 }] },
  // petto in fuori anche quando le prende; mostra i muscoli
  toro: { male: [-86, 0.7, 104, 0.7], corpo: [-14, -14, 6, 0, 0.06, -0.06, 0.06], presa: [-8, 24, -8, -12, 0.06, -0.06, 0.06, 0], urlo: [{ hy: 0.74, lean: 26, bend: 20, head: 16, aN: 26, rN: 0.6, aF: 40, rF: 0.6 }, { hy: 0.96, lean: -18, bend: -20, head: -20, aN: -126, rN: 0.56, aF: 128, rF: 0.56, tw: 0, nx: -0.46, fx: 0.46 }] },
  // non concede nulla: gira appena il capo; si apre lentamente verso l'alto
  azrak: { male: [-28, 0.98, 30, 0.98], corpo: [4, -10, -20, 0.1, 0.12, 0.14, -0.1], presa: [-30, -30, 14, 16, 0.14, 0.14, -0.12, 0], urlo: [{ hy: 0.9, lean: 14, bend: 20, head: 34, aN: 30, rN: 0.5, aF: 44, rF: 0.5 }, { hy: 1.04, lean: -16, bend: -14, head: -30, aN: -140, rN: 0.98, aF: 146, rF: 0.98, tw: 0, nx: -0.24, fx: 0.24 }] },
  // un braccio a riparo della testa; ulula con le mani alla bocca
  zaira: { male: [-60, 0.84, 128, 0.46], corpo: [4, 16, -20, 0.6, -0.04, -0.14, 0.02], presa: [30, 0, 0, -20, -0.06, -0.16, 0.2, 0], urlo: [{ hy: 0.62, lean: 44, bend: 20, head: 14, aN: -70, rN: 0.8, aF: 40, rF: 0.8 }, { hy: 0.96, lean: -20, bend: -20, head: -52, aN: 142, rN: 0.5, aF: 134, rF: 0.52, tw: 0.4, nx: -0.44, fx: 0.36 }] },
  // si affloscia come una marionetta; braccia tirate su da fili invisibili
  fosco: { male: [96, 0.5, 118, 0.6], corpo: [18, 24, 26, 0.2, 0.06, 0.12, -0.14], presa: [16, 30, -14, 22, 0.1, 0.1, -0.06, 0.08], urlo: [{ hy: 0.76, lean: 40, bend: 44, head: 50, aN: 6, rN: 0.98, aF: 12, rF: 0.98 }, { hy: 1.02, lean: 4, bend: 10, head: -44, aN: -152, rN: 0.66, aF: 160, rF: 0.66, tw: 0.1, nx: -0.08, fx: 0.1, tN: -40, tF: -40 }] },
  // assorbe di spalla coi guantoni alti; colpisce il cielo
  sahir: { male: [124, 0.38, -20, 0.46], corpo: [-4, 14, 14, 0.5, -0.04, -0.1, 0], presa: [-16, 12, 16, -4, -0.06, -0.08, 0.2, 0], urlo: [{ hy: 0.58, lean: 24, bend: 30, head: 26, aN: 20, rN: 0.36, aF: 120, rF: 0.4 }, { hy: 1, lean: -8, bend: -12, head: -28, aN: 30, rN: 0.36, aF: 172, rF: 1, tw: 0.9, nx: -0.42, fx: 0.42, tN: -30 }] },
  // scuote la testa come in concerto; urla nel microfono con una gamba alzata
  dissa: { male: [30, 0.9, 150, 0.82], corpo: [-10, 10, 34, -0.2, 0, -0.2, 0.2], presa: [22, 22, -4, 26, 0, -0.2, 0.1, 0.2], urlo: [{ hy: 0.6, lean: 48, bend: 30, head: 60, aN: 40, rN: 0.6, aF: 10, rF: 0.8 }, { hy: 0.86, lean: -34, bend: -26, head: -30, aN: 24, rN: 0.5, aF: 116, rF: 0.42, tw: 0.2, nx: -0.36, fx: 0.62, fy: 0.42, tF: 30 }] },
  // si ferma a scatti, braccia come lancette; mezzogiorno e poi le tre
  ora: { male: [-90, 0.98, 178, 0.98], corpo: [-2, -4, 0, 0.1, 0.12, 0.2, -0.16], presa: [-34, 18, -20, 0, 0.12, 0.16, -0.16, 0.1], urlo: [{ hy: 0.98, lean: 0, bend: 0, head: 10, aN: 178, rN: 1, aF: 178, rF: 1 }, { hy: 1.04, lean: -4, bend: -8, head: -20, aN: 92, rN: 1, aF: -92, rF: 1, tw: 0, nx: -0.1, fx: 0.12, ny: 0.08, fy: 0.08, tN: -50, tF: -50 }] },
};
/** dove finiscono le braccia nei vari modi di prenderle: differenze sulla firma */
const MALE: Record<string, [number, number, number]> = { hitAlto: [0, 0, 1], hitGiro: [34, -40, 1], hitBasso: [-16, -28, 0.86], hitForte: [-28, 30, 1.12], volo: [40, 34, 1.1], voloSu: [-34, -22, 1.1], voloGiu: [-20, -50, 1], terra: [60, 0, 1.05], terraFianco: [20, 60, 0.9], terraGiu: [70, -20, 1.05], tenuto: [14, -14, 1], stordito: [0, 0, 0.94], barcolla: [-10, 10, 1] };
const PRESE = new Set(['sopra', 'alto', 'solleva', 'getto']);
export const hafirma = (id: string) => id in MALE || PRESE.has(id) || id === 'urlo';
type K = [number, string, P | string];
export function firma(id: string, chi: string, keys: readonly K[]): K[] {
  const F = FIRME[chi]; if (!F) return [...keys];
  if (id === 'urlo') return [[10, 'o', F.urlo[0]], [18, 'i', F.urlo[1]], [26, 'io', { lean: (F.urlo[1].lean ?? 0) + 5, hy: (F.urlo[1].hy ?? 1) - 0.03 }], [34, 'o', { lean: (F.urlo[1].lean ?? 0) - 3, hy: F.urlo[1].hy ?? 1 }], [42, 'io', 'S']];
  const M = MALE[id], a = id.startsWith('terra'), aria = a || id.startsWith('volo');
  return keys.map(([t, e, d], n) => {
    if (typeof d === 'string') return [t, e, d]; const p: P = { ...d };
    if (M) {
      const [aN, rN, aF, rF] = F.male, [l, b, h, tw, hy, nx, fx] = F.corpo, q = n % 2 ? 0.5 : 1, fine = !n || id === 'barcolla' || id === 'stordito' || id.startsWith('volo');
      if (fine) { p.aN = aN + M[0] * (n ? 1.5 : 1) + (n % 2 ? 10 : 0); p.aF = aF + M[1] * (n ? 1.5 : 1) - (n % 2 ? 10 : 0); p.rN = Math.min(1, rN * M[2]); p.rF = Math.min(1, rF * M[2]); }
      if (p.lean !== undefined) p.lean += (a ? 0.4 : 1) * l * q; if (p.bend !== undefined) p.bend += b * q; if (p.head !== undefined) p.head += h * q; if (p.tw !== undefined) p.tw += tw * q;
      if (!aria && p.hy !== undefined) p.hy += hy * q; if (p.nx !== undefined) p.nx += nx * q; if (p.fx !== undefined) p.fx += fx * q;
    } else {
      const [aN, aF, l, h, hy, nx, fx, ny] = F.presa, q = n ? 1 : 0.6; if (p.aN !== undefined) p.aN += aN * q; if (p.aF !== undefined) p.aF += aF * q; if (p.lean !== undefined) p.lean += l * q; if (n) p.head = (p.head ?? -10) + h; if (p.hy !== undefined) p.hy += hy * q; if (n === 1) { p.nx = (p.nx ?? -0.4) + nx; p.fx = (p.fx ?? 0.4) + fx; p.ny = (p.ny ?? 0) + ny; }
    }
    return [t, e, p];
  });
}
