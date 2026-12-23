// Le case di Tollo che il Gigante butta giù, e che Barrù rimette in piedi. Cambia la mappa, niente grafica.
import { FLOOR, WALL } from '../game/dungeon';
import { G, O, type House, type OverworldData } from '../game/overworld';
import type { Profile } from '../game/save';
import { TOLLO } from '../game/valle';

export const SERVE = 2;
export interface Cantiere { l: number; p: number; ok?: boolean }
/** chi torna ad abitarci, nell'ordine delle case */
export const RITORNI = ['amelia', 'berto', 'sofia', 'tullio', 'mirella'] as const;
/** Le cinque case: intere, vicine alla piazza, mai quella di Barrù. Sempre le stesse. */
export function caseTollo(d: OverworldData): House[] {
  const casa = d.landmarks.find((l) => l.id === 'casa-barru')!;
  return d.houses
    .filter((h) => Math.hypot(h.x + h.w / 2 - TOLLO.x, h.y + h.h / 2 - TOLLO.y) < TOLLO.r + 4 && Math.hypot(h.x + 2 - casa.x, h.y + 2 - casa.y) > 3)
    .filter((h) => !h.stato || h.stato === 'vuota' || SPEZZATE.has(h))
    .slice(0, RITORNI.length);
}
/** quelle che abbiamo rotto noi (all'inizio erano intere) */
const SPEZZATE = new Set<House>();
/** com'era ogni casa prima del crollo */
const INTERE = new Map<House, House['stato']>();

function tocca(d: OverworldData, h: House, giu: boolean) {
  const mx = h.x + Math.floor(h.w / 2);
  for (let y = h.y; y < h.y + h.h; y++)
    for (let x = h.x; x < h.x + h.w; x++) {
      const i = y * d.w + x, bordo = x === h.x || y === h.y || x === h.x + h.w - 1 || y === h.y + h.h - 1;
      const porta = (x === mx || x === mx - 1) && y === (h.door ? h.y : h.y + h.h - 1);
      d.ground[i] = G.PIETRA;
      d.obj[i] = giu && (!bordo || porta) ? O.NULLA : O.CASA;
      d.tiles[i] = d.obj[i] === O.NULLA ? FLOOR : WALL;
    }
}
/** Mette la mappa d'accordo col salvataggio. Vero se qualcosa è cambiato. */
export function sistemaTollo(d: OverworldData, p: Profile): boolean {
  let cambia = false;
  caseTollo(d).forEach((h, i) => {
    if (!INTERE.has(h)) INTERE.set(h, h.stato);
    const giu = !!p.tollo && !p.tollo[i]?.ok;
    if (giu === SPEZZATE.has(h)) return;
    cambia = true;
    if (giu) SPEZZATE.add(h), (h.stato = 'rotta');
    else SPEZZATE.delete(h), (h.stato = INTERE.get(h) === 'vuota' ? undefined : INTERE.get(h));
    tocca(d, h, giu);
  });
  return cambia;
}
export const davanti = (h: House) => ({ x: h.x + Math.floor(h.w / 2) + 0.5, z: h.door ? h.y - 1.4 : h.y + h.h + 1.4 });
export const crolla = (p: Profile) => void (p.tollo = RITORNI.map(() => ({ l: 0, p: 0 })));
/** Posa un pezzo davanti alla casa `i`. 'fatta' quando c'è tutto. */
export function aggiungi(p: Profile, i: number, che: 'legna' | 'pietre'): 'no' | 'ok' | 'fatta' {
  const c = p.tollo?.[i];
  if (!c || c.ok) return 'no';
  const k = che === 'legna' ? 'l' : 'p';
  if (c[k] >= SERVE) return 'no';
  c[k]++;
  if (c.l < SERVE || c.p < SERVE) return 'ok';
  c.ok = true;
  return 'fatta';
}
export const rifatte = (p: Profile) => p.tollo?.filter((c) => c.ok).length ?? 0;
