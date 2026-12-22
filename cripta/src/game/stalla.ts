// La stalla del villaggio: una tettoia di legno a quattro poste, col cortile, l'abbeveratoio e lo
// stalliere. Si aggiunge alla mappa a cose fatte (come la Torre di Guardia): niente generatore
// casuale, quindi il resto del mondo resta identico e i salvataggi valgono ancora.
import type { DungeonData } from './dungeon';

export interface Stable {
  name: string;
  /** angolo in alto a sinistra della tettoia (STABLE_W × STABLE_H caselle, piene) */
  x0: number;
  y0: number;
  /** centro di ogni posta, in unità del mondo: lì stanno le bestie in mostra */
  poste: { x: number; z: number }[];
  npc: { x: number; y: number };
}
export const STABLE_W = 11;
export const STABLE_H = 4;
/** cortile di terra battuta davanti alla tettoia */
export const YARD_H = 4;
export const STALLIERE = 'stalliere';

type WithStable = DungeonData & { stalla?: Stable };
export const stableOf = (d: DungeonData): Stable | undefined => (d as WithStable).stalla;

/** Cose ferme nel cortile (caselle piene, relative all'angolo): balle di fieno e abbeveratoio. */
export const YARD_THINGS = [
  { kind: 'fieno', x: 0, y: 5 },
  { kind: 'fieno', x: 1, y: 5 },
  { kind: 'acqua', x: 10, y: 5 },
  { kind: 'acqua', x: 10, y: 6 },
] as const;

interface Tools {
  /** la casella è prato libero (niente case, vie, oggetti, abitanti)? */
  libera(x: number, y: number): boolean;
  /** erba pulita, calpestabile */
  prato(x: number, y: number): void;
  terra(x: number, y: number): void;
  muro(x: number, y: number): void;
  /** vialetto lastricato dalla casella alla via più vicina */
  vialetto(x: number, y: number): void;
}

/** Cerca il prato più vicino al punto voluto e ci costruisce la stalla. */
export function placeStable(want: { x: number; y: number }, t: Tools): Stable {
  const ok = (x0: number, y0: number) => {
    for (let y = y0 - 1; y <= y0 + STABLE_H + YARD_H; y++) for (let x = x0 - 1; x <= x0 + STABLE_W; x++) if (!t.libera(x, y)) return false;
    return true;
  };
  let at = want;
  search: for (let r = 0; r <= 24; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !ok(want.x + dx, want.y + dy)) continue;
        at = { x: want.x + dx, y: want.y + dy };
        break search;
      }
  const { x: x0, y: y0 } = at;
  for (let y = y0 - 1; y <= y0 + STABLE_H + YARD_H; y++) for (let x = x0 - 1; x <= x0 + STABLE_W; x++) t.prato(x, y);
  for (let y = y0; y < y0 + STABLE_H + YARD_H - 1; y++) for (let x = x0; x < x0 + STABLE_W; x++) t.terra(x, y);
  for (let y = y0; y < y0 + STABLE_H; y++) for (let x = x0; x < x0 + STABLE_W; x++) t.muro(x, y);
  for (const q of YARD_THINGS) t.muro(x0 + q.x, y0 + q.y);
  t.vialetto(x0 + 5, y0 + STABLE_H + YARD_H - 1);
  return {
    name: 'Stalla',
    x0,
    y0,
    poste: [0, 1, 2, 3].map((i) => ({ x: x0 + 0.25 + (i + 0.5) * ((STABLE_W - 0.5) / 4), z: y0 + 2.35 })),
    npc: { x: x0 + 7, y: y0 + STABLE_H + 1 },
  };
}
