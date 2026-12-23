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

/** secondi al colpo: `contatto` se c'e', senno' il ritardo */
const colpo = (o: { contatto?: number; ritardo?: number }) => o.contatto ?? o.ritardo ?? 0;

/** FROST NOVA: il gelo corre in cerchio, l'orlo si alza in lame, i fiocchi scoppiano sopra chi lancia. */
ricetta('ice/frost-nova', 1.4, 0, [...GHIACCI, 'ice/snowflake-burst'], (px, x, z, r, o) => {
  const c = colpo(o), y = o.y, tinta = o.tinta ?? 'ghiaccio', corsa = Math.min(0.5, 0.14 + r * 0.06);
  px.fronte(x, z, 0.3, r, { y, tinta, corsa, spesso: 12, ritardo: c, dir: o.dir, arco: o.arco });
  px.suona('ice/snowflake-burst', { x, z, y: (y ?? 0) + 0.1, tinta: o.tinta, contatto: c, scala: 0.7, strato: 'dietro' });
  semina(px, r - 0.2, corsa, r * 0.78, 0.6, px.leggero ? 1.5 : 0.9, o, (dx, dz, _q, t) => px.suona(GHIACCI[Math.floor(px.rnd() * 3)], { x: x + dx, z: z + dz, y, tinta: o.tinta, ritardo: c + t, scala: 0.42 + 0.2 * px.rnd(), specchia: dx < 0, velocita: 1.4 }));
});

/** GROUND SLAM: crepe che si aprono fino all'orlo, zolle che saltano dove passa l'urto. */
ricetta('impacts/ground-slam', 1.3, 0, ['crepe', 'explosions/dirt-explosion', 'impacts/heavy-landing'], (px, x, z, r, o) => {
  const c = colpo(o), y = o.y, tinta = o.tinta ?? 'terra', corsa = Math.min(0.4, 0.12 + r * 0.05);
  px.suona('crepe', { x, z, y, tinta, ritardo: c, scala: r / (84 * PASSO), ruota: px.rnd() * 6 });
  px.fronte(x, z, 0.3, r, { y, tinta, corsa, spesso: 9, ritardo: c, dir: o.dir, arco: o.arco });
  semina(px, r * 0.85, corsa, r * 0.6, r, px.leggero ? 3.2 : 2.2, o, (dx, dz, _q, t) => px.suona('explosions/dirt-explosion', { x: x + dx, z: z + dz, y, contatto: c + t, scala: 0.26 + 0.1 * px.rnd(), specchia: dx < 0, velocita: 2.4 }));
});

/** HEAVY LANDING: polvere schiacciata tutt'attorno e una crepa corta: un atterraggio, non un colpo di maglio. */
ricetta('impacts/heavy-landing', 0.9, 0, ['impacts/heavy-landing', 'crepe'], (px, x, z, r, o) => {
  const c = colpo(o), y = o.y;
  px.suona('crepe', { x, z, y, tinta: o.tinta ?? 'pietra', ritardo: c, scala: (0.6 * r) / (84 * PASSO), ruota: px.rnd() * 6 });
  px.fronte(x, z, 0.2, r, { y, tinta: o.tinta ?? 'sabbia', corsa: 0.28, spesso: 7, ritardo: c, dir: o.dir, arco: o.arco });
  for (let i = 0, n = px.leggero ? 3 : 5; i < n; i++) {
    const g = (i / n) * Math.PI * 2 + 0.5;
    px.suona('impacts/heavy-landing', { x: x + Math.sin(g) * r * 0.5, z: z + Math.cos(g) * r * 0.5, y, contatto: c + 0.03, scala: 0.45, specchia: Math.sin(g) < 0 });
  }
});

/** QUAKE: tre scosse, ognuna apre nuove crepe piu' lontano. */
ricetta('nature/quake', 1.7, 0, ['crepe', 'nature/earth-spike', 'impacts/heavy-landing'], (px, x, z, r, o) => {
  const c = colpo(o), y = o.y, tinta = o.tinta ?? 'terra';
  for (let i = 0; i < 3; i++) {
    const q = (i + 1) / 3, t = c + i * 0.16;
    px.fronte(x, z, r * (q - 0.3), r * q, { y, tinta, corsa: 0.2, spesso: 10 - i * 2, ritardo: t, dir: o.dir, arco: o.arco });
    for (let k = 0, n = px.leggero ? 1 + i : 2 + i * 2; k < n; k++) {
      const a = o.arco ? (o.dir ?? 0) + ((k + 0.5) / n - 0.5) * o.arco : (k / n) * Math.PI * 2 + i, d = r * (q - 0.2);
      px.suona('crepe', { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, y, tinta, ritardo: t, scala: 0.34 + 0.1 * px.rnd(), ruota: px.rnd() * 6 });
      if (k % 2 === 0) px.suona('nature/earth-spike', { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, y, tinta: o.tinta, contatto: t + 0.05, scala: 0.4, specchia: k % 4 > 0, velocita: 1.6 });
    }
  }
});

/** THORNS: rovi che spuntano dal centro verso l'orlo. */
ricetta('nature/thorns', 1.6, 0, GHIACCI, (px, x, z, r, o) => {
  const c = colpo(o), y = o.y, corsa = Math.min(0.5, 0.15 + r * 0.07);
  px.fronte(x, z, 0.3, r, { y, tinta: o.tinta ?? 'foglia', corsa, spesso: 6, ritardo: c, dir: o.dir, arco: o.arco });
  semina(px, r - 0.3, corsa, Math.min(1, r * 0.5), 1.0, px.leggero ? 2.4 : 1.6, o, (dx, dz, q, t) => px.suona(GHIACCI[Math.floor(px.rnd() * 3)], { x: x + dx, z: z + dz, y, tinta: o.tinta ?? (px.rnd() < 0.5 ? 'foglia' : 'terra'), ritardo: c + t, scala: 0.42 + 0.22 * q, specchia: dx < 0, velocita: 1.3 }));
});

const pozze = (px: PixFx, x: number, z: number, r: number, o: { y?: number; tinta?: Parameters<PixFx['suona']>[1]['tinta']; ritardo?: number; contatto?: number }, vita: number) => {
  const c = colpo(o);
  px.suona('pozza', { x, z, y: o.y, tinta: o.tinta, ritardo: c, scala: (r * 0.62) / (30 * PASSO), durata: vita, ruota: px.rnd() * 6 });
  for (let i = 0, n = r > 1.4 ? 4 : 2; i < n; i++) {
    const g = (i / n) * Math.PI * 2 + 0.6;
    px.suona('pozza', { x: x + Math.sin(g) * r * 0.66, z: z + Math.cos(g) * r * 0.66, y: o.y, tinta: o.tinta, ritardo: c + 0.06 + i * 0.05, scala: (r * 0.34) / (30 * PASSO), durata: vita, ruota: i * 1.9 });
  }
};
/** TOXIC PUDDLE: pozze piene viste dall'alto, con uno spruzzo quando si formano. */
ricetta('nature/toxic-puddle', 1.6, 0, ['pozza', 'nature/acid-splash'], (px, x, z, r, o) => {
  pozze(px, x, z, r, o, 1.6);
  px.suona('nature/acid-splash', { x, z, y: o.y, tinta: o.tinta, contatto: colpo(o), scala: Math.min(0.6, r * 0.3), velocita: 2.8 });
});
/** POISON CLOUD: funghi di spore che scoppiano in cerchio, nessun velo fermo. */
ricetta('nature/poison-cloud', 1.6, 0, ['nature/spore-burst'], (px, x, z, r, o) => {
  const c = colpo(o);
  px.fronte(x, z, 0.3, r, { y: o.y, tinta: o.tinta ?? 'veleno', corsa: 0.4, spesso: 6, ritardo: c, dir: o.dir, arco: o.arco });
  semina(px, r * 0.75, 0.5, 0.4, Math.max(0.8, r * 0.36), px.leggero ? 3 : 2.3, o, (dx, dz, _q, t) => px.suona('nature/spore-burst', { x: x + dx, z: z + dz, y: o.y, tinta: o.tinta ?? 'veleno', contatto: c + 0.08 + t, scala: 0.38, specchia: dx < 0, velocita: 1.6 }));
});

/** THUNDERCLAP: il tuono batte e i fulmini corrono a terra fino all'orlo. */
ricetta('lightning/thunderclap', 1, 0, ['crepe', 'lightning/zap-hit'], (px, x, z, r, o) => {
  const c = colpo(o), y = o.y, tinta = o.tinta ?? 'fulmine', corsa = 0.26;
  px.suona('crepe', { x, z, y, tinta, ritardo: c, scala: r / (84 * PASSO), ruota: px.rnd() * 6 });
  for (let i = 0; i < 2; i++) px.fronte(x, z, 0.3, r, { y, tinta, corsa, spesso: 9 - i * 4, ritardo: c + i * 0.09, dir: o.dir, arco: o.arco });
  semina(px, r * 0.9, corsa, r * 0.55, r * 0.35, px.leggero ? 2.4 : 1.5, o, (dx, dz, _q, t) => px.suona('lightning/zap-hit', { x: x + dx, z: z + dz, y, tinta: o.tinta, contatto: c + t, scala: 0.5, specchia: dx < 0 }));
});

/** SPAWN PORTAL: il cerchio di rune si traccia a terra, il lampo e poi le anime che salgono. */
ricetta('spawn/spawn-portal', 1.6, 0.6, ['mirino', 'crepe', 'spawn/soul-rise'], (px, x, z, r, o) => {
  const c = o.contatto ?? 0.6 + (o.ritardo ?? 0), y = o.y, tinta = o.tinta ?? 'arcano';
  px.suona('mirino', { x, z, y, tinta, contatto: c, scala: r / (36 * PASSO) });
  px.fronte(x, z, r, 0.2, { y, tinta, corsa: 0.35, spesso: 7, ritardo: Math.max(0, c - 0.35) });
  px.suona('crepe', { x, z, y, tinta, ritardo: c, scala: (0.8 * r) / (84 * PASSO), ruota: px.rnd() * 6 });
  px.suona('spawn/soul-rise', { x, z, y, tinta, contatto: c, scala: Math.min(0.8, 0.4 + r * 0.15), velocita: 1.7, strato: 'dietro' });
});
