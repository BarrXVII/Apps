/**
 * Le basi della regia delle abilita' (abilita.ts): tipi, registri e piccoli attrezzi comuni alle voci.
 * Pose ed effetti prendono esempio da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import type * as THREE from 'three';
import type { GameEvent } from '../game/combat';
import type { FxHost } from './skillfx';
import type { OpzioniFx, PixFx, Tinta, Voce } from './pixelfx';
import type { Mossa } from './recita';

export type Unico = Extract<GameEvent, { k: 'unico' }>;

export interface AbilitaHost extends FxHost {
  /** i nemici entro r da un punto */
  nemici(x: number, z: number, r: number): { id: number; x: number; z: number }[];
  dopo(t: number, fn: () => void): void;
  /** chiama fn a ogni fotogramma finche' torna true */
  ogni(fn: (dt: number) => boolean): void;
  lascia(id: number): void;
  /** il corpo di un'unita' dove si vede adesso (si muove con lei), null se non c'e' piu' */
  corpo(id: number): THREE.Vector3 | null;
  /** oggetti di scena modellati: incudine, tronco, quercia, campana */
  cosa(nome: 'incudine' | 'tronco' | 'quercia' | 'campana', x: number, z: number, dir: number, n: number): void;
}

export interface Atto {
  id: number;
  skill: string;
  x: number;
  z: number;
  dir: number;
  fx: number;
  fz: number;
  /** secondi al rilascio (0 quando e' partito) */
  t: number;
  color: string;
  px: PixFx;
  host: AbilitaHost;
  /** come px.suona, ma si spegne se la carica viene interrotta */
  voce(nome: string, o: OpzioniFx): Voce | null;
}

export interface Voci {
  /** la mossa del corpo: comincia con la carica, `contatto` e' il rilascio. I colpi finali non ce l'hanno */
  gesto?: Mossa;
  /** effetti che arrivano al culmine nel momento del colpo (a.t = secondi al rilascio); con a.voce() */
  carica?: (a: Atto) => void;
  /** il colpo parte */
  via?: (a: Atto) => void;
  /** tecniche col motore delle uniche: bersaglio, portata, numero */
  unico?: (a: Atto, e: Unico) => void;
  /** punti toccati da una catena: il primo e' chi colpisce */
  catena?: (a: Atto, pts: [number, number][]) => void;
}

/** una zona del gioco (pioggia, esplosione che sta per arrivare...) raccontata a pixel */
export interface Zona {
  x: number;
  z: number;
  r: number;
  /** secondi prima che colpisca */
  delay: number;
  /** quanto resta dopo */
  t: number;
  px: PixFx;
  host: AbilitaHost;
  /** si spegne se la zona sparisce prima */
  voce(nome: string, o: OpzioniFx): Voce | null;
  /** ogni `passo` secondi finche' la zona e' viva, da quando colpisce */
  ritmo(passo: number, fn: (i: number) => void): void;
}
export interface Tiro {
  nome: string;
  o: Partial<OpzioniFx>;
  /** quando finisce la corsa */
  fine?: (px: PixFx, x: number, z: number, dir: number) => void;
}

export const VOCI: Record<string, Voci> = {};
export const ZONE = new Map<string, (z: Zona) => void>();
export const TIRI = new Map<string, Tiro>();
export const chiaveZona = (kind: string, color: string, r: number) => `${kind}|${color}|${r.toFixed(2)}`;
export const voce = (id: string, v: Voci) => (VOCI[id] = v);
export const zona = (kind: string, color: string, r: number, fn: (z: Zona) => void) => ZONE.set(chiaveZona(kind, color, r), fn);
export const tiro = (kind: string, color: string, t: Tiro) => TIRI.set(`${kind}|${color}`, t);

// ───────────────────────── attrezzi ─────────────────────────

type Luogo = { px: PixFx; host: AbilitaHost };

/** chi e' nel raggio si piega, via dal centro */
export const scuotili = (a: Luogo, x: number, z: number, r: number, forza: number, ritardo = 0) =>
  a.host.dopo(ritardo, () => {
    for (const n of a.host.nemici(x, z, r)) a.host.sobbalzo(n.id, n.x - x || 0.01, n.z - z, forza);
  });
/** su ogni nemico nel raggio, dal piu' vicino (al massimo n) */
export const suOgnuno = (a: Luogo, x: number, z: number, r: number, n: number, fn: (e: { id: number; x: number; z: number }, d: number, i: number) => void) =>
  a.host.nemici(x, z, r)
    .map((e) => ({ e, d: Math.hypot(e.x - x, e.z - z) }))
    .sort((p, q) => p.d - q.d)
    .slice(0, n)
    .forEach((q, i) => fn(q.e, q.d, i));
/** n punti in cerchio (a schermo da dietro a davanti non importa: ci pensa la profondita') */
export const cerchio = (x: number, z: number, r: number, n: number, da: number, fn: (x: number, z: number, ang: number, i: number) => void) => {
  for (let i = 0; i < n; i++) {
    const g = da + (i / n) * Math.PI * 2;
    fn(x + Math.sin(g) * r, z + Math.cos(g) * r, g, i);
  }
};
/** punti lungo una retta: il fronte ci arriva in `corsa` secondi */
export const fila = (a: { x: number; z: number; fx: number; fz: number }, da: number, len: number, n: number, corsa: number, fn: (x: number, z: number, t: number, q: number, i: number) => void) => {
  for (let i = 0; i < n; i++) {
    const q = n > 1 ? i / (n - 1) : 1, d = da + (len - da) * q;
    fn(a.x + a.fx * d, a.z + a.fz * d, corsa * q, q, i);
  }
};
/** colpi che cadono dal cielo: `nome` e' un proiettile che guarda a destra, qui va in giu' */
export const cade = (px: PixFx, nome: string, x: number, z: number, o: { tinta?: Tinta; scala?: number; vel?: number; alto?: number; ritardo?: number; storto?: number } = {}) => {
  const vel = o.vel ?? 20, h = o.alto ?? 5.5, s = o.storto ?? 0, durata = h / vel;
  px.suona(nome, { x: x - s * durata, z, y: h, vy: -vel, vx: s, ruota: -Math.PI / 2 + Math.atan2(s, vel), scala: o.scala, tinta: o.tinta, ritardo: o.ritardo, durata, fino: durata });
  return (o.ritardo ?? 0) + durata;
};
/** onda che si richiude verso il centro: richiama i nemici */
export const richiamo = (px: PixFx, x: number, z: number, r: number, tinta: Tinta, corsa = 0.5, ritardo = 0, spesso = 8) => px.fronte(x, z, r, 0.5, { tinta, corsa, ritardo, spesso });
/** una voce che vola da un punto all'altro in `t` secondi, con un arco di altezza `h` */
export const vola = (a: Luogo, nome: string, o: { tinta?: Tinta; scala?: number; gira?: boolean; dir?: number }, da: [number, number], ad: [number, number], t: number, h = 0, ritardo = 0, y = 0.75) => {
  a.host.dopo(ritardo, () => {
    const p = { x: da[0], z: da[1], y: 0 };
    const v = a.px.suona(nome, { x: p.x, z: p.z, y, segue: p, dir: o.dir ?? Math.atan2(ad[0] - da[0], ad[1] - da[1]), gira: o.gira, tinta: o.tinta, scala: o.scala, durata: t, fino: 9 });
    let q = 0;
    if (v) a.host.ogni((dt) => {
      q = Math.min(1, q + dt / t);
      p.x = da[0] + (ad[0] - da[0]) * q;
      p.z = da[1] + (ad[1] - da[1]) * q;
      p.y = h * 4 * q * (1 - q);
      return q < 1;
    });
  });
};
