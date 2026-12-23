// La Torre di Guardia del villaggio: una torre di pietra e legno con la terrazza in cima e due
// panchine panoramiche. Il mondo non ha altezze, quindi la terrazza è un riquadro di caselle
// chiuso da un anello di muri (da terra non ci si entra): ci si arriva solo con la scala esterna
// ("Sali sulla torre"), e chi ci sta sopra è disegnato in quota. Qui solo dati e regole.
import type { DungeonData } from './dungeon';

/** quota del pavimento della terrazza (unità del mondo) */
export const VEDETTA_H = 6;
/** durata della salita (e della discesa) lungo la scala esterna, in secondi */
export const CLIMB_SECS = 2.2;
/** lato della pianta della torre (caselle): anello di muri + terrazza 5×5 */
export const VEDETTA_SIDE = 7;

export interface Watchtower {
  name: string;
  /** angolo in alto a sinistra della pianta (VEDETTA_SIDE × VEDETTA_SIDE caselle) */
  x0: number;
  y0: number;
  /** la scala esterna corre lungo il lato ovest, nella colonna x0 - 1, da y0 + 1 (in cima) a y0 + 6 */
  stairX: number;
  /** casella a terra davanti al piede della scala (dove si sale) */
  foot: { x: number; y: number };
  /** casella della terrazza dove si arriva in cima */
  top: { x: number; y: number };
  /** casella dell'anello dove la scala sbuca sulla terrazza (da qui si scende) */
  hatch: { x: number; y: number };
}

type WithTower = DungeonData & { watchtower?: Watchtower };

/** La torre della mappa, se c'è (solo nel mondo aperto). */
export function watchtowerOf(d: DungeonData): Watchtower | undefined {
  return (d as WithTower).watchtower;
}

/** Il punto (in unità del mondo) è sulla terrazza: le 5×5 caselle dentro i merli. */
export function onTerrace(d: DungeonData, x: number, z: number): boolean {
  const t = watchtowerOf(d);
  if (!t) return false;
  return x >= t.x0 + 1 && x < t.x0 + VEDETTA_SIDE - 1 && z >= t.y0 + 1 && z < t.y0 + VEDETTA_SIDE - 1;
}

/** Il punto sta dentro la pianta della torre (terrazza o merli): gli oggetti lì sono in quota. */
export function onTower(d: DungeonData, x: number, z: number): boolean {
  const t = watchtowerOf(d);
  if (!t) return false;
  return x >= t.x0 && x < t.x0 + VEDETTA_SIDE && z >= t.y0 && z < t.y0 + VEDETTA_SIDE;
}

/** Quota a cui si disegna un personaggio nel punto. */
export function unitHeight(d: DungeonData, x: number, z: number): number {
  return onTerrace(d, x, z) ? VEDETTA_H : 0;
}

/** Quota a cui si disegna un oggetto nel punto. */
export function propHeight(d: DungeonData, x: number, z: number): number {
  return onTower(d, x, z) ? VEDETTA_H : 0;
}

/**
 * Il percorso della salita, in unità del mondo (x, y, z): dal punto di partenza al piede della
 * scala, su per i gradini lungo il muro ovest, oltre il varco dei merli fino al punto d'arrivo.
 * La discesa è lo stesso percorso al contrario.
 */
export function climbPath(t: Watchtower, from: { x: number; z: number }, to: { x: number; z: number }, up: boolean): [number, number, number][] {
  const sx = t.stairX + 0.5;
  // i gradini sono alti e profondi mezzo passo: la linea dei piedi passa per il centro di ogni pedata
  const foot: [number, number, number] = [sx, 0, t.y0 + VEDETTA_SIDE + 0.25];
  const head: [number, number, number] = [sx, VEDETTA_H, t.y0 + VEDETTA_SIDE + 0.25 - VEDETTA_H];
  const gap: [number, number, number] = [t.hatch.x + 0.5, VEDETTA_H, t.hatch.y + 0.5];
  const ground = up ? from : to;
  const deck = up ? to : from;
  const path: [number, number, number][] = [[ground.x, 0, ground.z], foot, head, gap, [deck.x, VEDETTA_H, deck.z]];
  return up ? path : path.reverse();
}

/** Lunghezze cumulative dei tratti del percorso (per muoversi a velocità costante). */
export function pathLengths(p: [number, number, number][]): number[] {
  const out = [0];
  for (let i = 1; i < p.length; i++) out.push(out[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
  return out;
}

/** Punto del percorso alla frazione `k` (0..1) della sua lunghezza. */
export function pathAt(p: [number, number, number][], lens: number[], k: number, out: { x: number; y: number; z: number; dx: number; dz: number }) {
  const L = lens[lens.length - 1] || 1;
  const s = Math.max(0, Math.min(1, k)) * L;
  let i = 1;
  while (i < lens.length - 1 && lens[i] < s) i++;
  const seg = lens[i] - lens[i - 1] || 1;
  const f = (s - lens[i - 1]) / seg;
  const a = p[i - 1];
  const b = p[i];
  out.x = a[0] + (b[0] - a[0]) * f;
  out.y = a[1] + (b[1] - a[1]) * f;
  out.z = a[2] + (b[2] - a[2]) * f;
  out.dx = b[0] - a[0];
  out.dz = b[2] - a[2];
  return out;
}
