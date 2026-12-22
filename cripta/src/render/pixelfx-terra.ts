/**
 * Gli effetti che stanno sul terreno: la ricetta di pixelfx rifatta nel mondo, con pezzi piccoli (lingue di fuoco,
 * ciuffi di ghiaccio...) messi in posizioni vere e accesi dal fronte che passa. Il fronte arriva al raggio del colpo.
 * Ricette da pixelfx, Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import { PASSO, ricetta, type NomeFx, type PixFx } from './pixelfx';

/** quando il fronte (parte veloce, rallenta) arriva alla distanza d */
const arrivo = (d: number, r: number, corsa: number) => corsa * (1 - Math.cbrt(1 - Math.min(1, d / r)));

/** Semina pezzi in cerchi concentrici: fn(x, z, quota 0-1 del raggio, secondi a cui il fronte arriva). */
export function semina(px: PixFx, r: number, corsa: number, da: number, passo: number, fitto: number, o: { dir?: number; arco?: number }, fn: (dx: number, dz: number, q: number, t: number, a: number) => void) {
  const arco = o.arco ?? Math.PI * 2, dir = o.dir ?? 0;
  for (let d = da; d <= r + 0.01; d += passo) {
    const n = Math.max(arco > 6 ? 5 : 2, Math.round((arco * d) / fitto));
    for (let k = 0; k < n; k++) {
      const a = dir + ((k + 0.15 + 0.7 * px.rnd()) / n - 0.5) * arco, rr = Math.min(r, d + (px.rnd() - 0.5) * passo * 0.6);
      fn(Math.sin(a) * rr, Math.cos(a) * rr, rr / r, arrivo(rr, r, corsa), a);
    }
  }
}

const LINGUE: NomeFx[] = ['lingua-1', 'lingua-2', 'lingua-3'];
const GHIACCI: NomeFx[] = ['ghiaccio-1', 'ghiaccio-2', 'ghiaccio-3'];

/** FIRE RING: lampo ai piedi, il fuoco corre in cerchio e l'orlo resta acceso piu' a lungo. */
ricetta('fire/fire-ring', 1.9, 0, [...LINGUE, 'fuoco-centro'], (px, x, z, r, o) => {
  const rit = o.ritardo ?? 0, corsa = Math.min(0.6, 0.2 + r * 0.075), y = o.y, tinta = o.tinta, L = px.leggero ? 1.7 : 1;
  px.brucia(x, z, r, { y, tinta, corsa, durata: 0.75, ritardo: rit, dir: o.dir, arco: o.arco });
  px.fronte(x, z, 0.3, r, { y, tinta, corsa, spesso: 9, ritardo: rit, dir: o.dir, arco: o.arco });
  if (!o.arco) px.suona('fuoco-centro', { x, z, y, tinta, contatto: rit });
  semina(px, r - 0.12, corsa, Math.min(0.95, r * 0.35), 0.72 * L, 0.62 * L, o, (dx, dz, q, t) => {
    const vita = 0.3 + 1.05 * q * q;
    px.suona(LINGUE[Math.floor(px.rnd() * 3)], { x: x + dx, z: z + dz, y, tinta, ritardo: rit + t + px.rnd() * 0.04, velocita: 1 / (vita * (0.85 + px.rnd() * 0.35)), scala: (0.55 + 0.45 * q) * (0.85 + px.rnd() * 0.3), specchia: px.rnd() < 0.5 });
  });
});

/** ICE SPIKES: con `dir` una fila di lame che corre in avanti; senza, a raggiera attorno. */
ricetta('ice/ice-spikes', 1.9, 0, GHIACCI, (px, x, z, r, o) => {
  const rit = o.ritardo ?? 0, corsa = Math.min(0.5, 0.12 + r * 0.07), tinta = o.tinta, y = o.y;
  const ciuffo = (dx: number, dz: number, t: number, s: number, k: number, vel = 1.05) => px.suona(GHIACCI[k], { x: x + dx, z: z + dz, y, tinta, ritardo: rit + t, scala: s, specchia: px.rnd() < 0.5, velocita: vel });
  if (o.dir !== undefined && !o.arco) {
    const fx = Math.sin(o.dir), fz = Math.cos(o.dir);
    px.fronte(x, z, 0.3, r, { y, tinta: tinta ?? 'ghiaccio', corsa, spesso: 6, ritardo: rit, dir: o.dir, arco: 0.6 });
    for (let d = 0.7, i = 0; d <= r - 0.1; d += px.leggero ? 0.95 : 0.62, i++) {
      const q = d / r, s = 0.55 + 0.6 * Math.exp(-(((q - 0.68) / 0.32) ** 2)), l = (i % 2 ? 1 : -1) * (0.1 + 0.28 * px.rnd());
      ciuffo(fx * d - fz * l, fz * d + fx * l, arrivo(d, r, corsa), s, q > 0.35 ? 0 : 1);
      if (!px.leggero) ciuffo(fx * d + fz * l * 2.4, fz * d - fx * l * 2.4, arrivo(d, r, corsa) + 0.03, s * 0.85, 2);
    }
    return;
  }
  px.fronte(x, z, 0.3, r, { y, tinta: tinta ?? 'ghiaccio', corsa, spesso: 9, ritardo: rit, dir: o.dir, arco: o.arco });
  if (o.arco) {
    // a ventaglio: poche lame, basse vicino a chi colpisce, cosi' chi e' dentro si vede
    semina(px, r - 0.4, corsa, 1.3, px.leggero ? 1.6 : 1.15, px.leggero ? 2.2 : 1.55, o, (dx, dz, q, t) => ciuffo(dx, dz, t, (0.5 + 0.4 * q) * (0.85 + 0.3 * px.rnd()), q > 0.7 ? (px.rnd() < 0.6 ? 0 : 1) : q > 0.4 ? 1 : 2, 1.35));
    return;
  }
  semina(px, r - 0.3, corsa, r * 0.42, px.leggero ? 1.1 : 0.8, px.leggero ? 1.5 : 1.05, o, (dx, dz, q, t) => ciuffo(dx, dz, t, 0.6 + 0.45 * q, q > 0.8 ? (px.rnd() < 0.5 ? 0 : 1) : 2));
});

/** LIGHTNING STRIKE: il mirino gira a terra, il fulmine cade dall'alto, il suolo si spacca e arde. */
ricetta('lightning/lightning-strike', 1.8, 0.28, ['lightning/lightning-strike', 'mirino', 'crepe'], (px, x, z, r, o) => {
  const c = o.contatto ?? 0.28 + (o.ritardo ?? 0), y = o.y, tinta = o.tinta, s = Math.min(1.25, Math.max(0.75, r / 2));
  if (c > 0.15) px.suona('mirino', { x, z, y, tinta, contatto: c, scala: Math.max(0.5, r / (36 * PASSO)) });
  px.suona('lightning/lightning-strike', { x, z, y, tinta, contatto: c, scala: s });
  px.suona('crepe', { x, z, y, tinta, ritardo: c, scala: r / (84 * PASSO), ruota: px.rnd() * 6 });
  px.fronte(x, z, 0.2, r, { y, tinta: tinta ?? 'fulmine', corsa: 0.24, spesso: 6, ritardo: c });
});

/** SMITE: il martello di luce batte, il suolo si crepa d'oro. */
ricetta('holy/smite', 1.5, 0.3, ['holy/smite', 'crepe'], (px, x, z, r, o) => {
  const c = o.contatto ?? 0.3 + (o.ritardo ?? 0), y = o.y, tinta = o.tinta;
  px.suona('holy/smite', { x, z, y, tinta, contatto: c, scala: Math.min(1.2, Math.max(0.8, r / 2)) });
  px.suona('crepe', { x, z, y, tinta: tinta ?? 'sacro', ritardo: c, scala: r / (84 * PASSO), ruota: px.rnd() * 6 });
  px.fronte(x, z, 0.3, r, { y, tinta: tinta ?? 'sacro', corsa: 0.36, spesso: 7, ritardo: c });
});
