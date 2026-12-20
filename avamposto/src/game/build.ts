// Modalità costruzione (pezzo per pezzo, su griglia): muri, porte, finestre, difese, mobili utili.

import { Wl, G, PLAYER_WALLS } from '../world/defs';
import type { WorldMap } from '../world/map';
import type { Bag } from './items';

export interface Piece {
  id: string;
  name: string;
  desc: string;
  cost: Bag;
  wall?: number; // tipo di muro piazzato
  prop?: { kind: string; w: number; h: number; blocks: boolean; label: string };
  floor?: number; // pavimento
  hp: number;
  unlock: number; // livello dell'avamposto
  needs?: string; // edificio del villaggio richiesto
  group: 'struttura' | 'difesa' | 'utilità';
}

export const PIECES: Piece[] = [
  { id: 'pavimento', name: 'Fondamenta', desc: 'Pavimento di assi: il cuore di ogni base.', cost: { legno: 2 }, floor: G.WOOD, hp: 0, unlock: 1, group: 'struttura' },
  { id: 'muro_legno', name: 'Muro di legno', desc: 'Ferma gli zombie per un po\'. 250 PV.', cost: { legno: 5 }, wall: Wl.PWOOD, hp: 250, unlock: 1, group: 'struttura' },
  { id: 'porta', name: 'Porta', desc: 'I tuoi passano, i nemici devono sfondarla. 300 PV.', cost: { legno: 6, rottami: 2 }, wall: Wl.PDOOR, hp: 300, unlock: 1, group: 'struttura' },
  { id: 'finestra', name: 'Muro con feritoia', desc: 'Si spara attraverso, non si passa. 220 PV.', cost: { legno: 5, rottami: 1 }, wall: Wl.PWINDOW, hp: 220, unlock: 1, group: 'struttura' },
  { id: 'muro_metallo', name: 'Muro di lamiera', desc: 'Molto più robusto. 650 PV.', cost: { metallo: 4, rottami: 4 }, wall: Wl.PMETAL, hp: 650, unlock: 2, group: 'struttura' },
  { id: 'sacchi', name: 'Sacchi di sabbia', desc: 'Copertura bassa: si spara sopra. 400 PV.', cost: { stoffa: 3, rottami: 1 }, wall: Wl.PSAND, hp: 400, unlock: 1, group: 'difesa' },
  { id: 'punte', name: 'Punte', desc: 'Ferisce e rallenta chi ci passa sopra.', cost: { legno: 4, rottami: 2 }, prop: { kind: 'spikes', w: 1, h: 1, blocks: false, label: 'Punte' }, hp: 200, unlock: 1, group: 'difesa' },
  { id: 'torretta', name: 'Torretta', desc: 'Spara da sola usando i 9mm del magazzino.', cost: { metallo: 10, componenti: 4, rottami: 6 }, prop: { kind: 'turret', w: 1, h: 1, blocks: true, label: 'Torretta' }, hp: 400, unlock: 3, needs: 'caserma', group: 'difesa' },
  { id: 'braciere', name: 'Braciere', desc: 'Fa luce di notte.', cost: { legno: 3, rottami: 1 }, prop: { kind: 'brazier', w: 1, h: 1, blocks: true, label: 'Braciere' }, hp: 100, unlock: 1, group: 'utilità' },
  { id: 'lampione', name: 'Lampione', desc: 'Luce forte e duratura.', cost: { metallo: 3, componenti: 1 }, prop: { kind: 'lamppost', w: 1, h: 1, blocks: true, label: 'Lampione' }, hp: 150, unlock: 2, group: 'utilità' },
  { id: 'letto', name: 'Branda', desc: '+1 posto letto. Ci rinasci se cadi.', cost: { legno: 6, stoffa: 4 }, prop: { kind: 'bed', w: 1, h: 2, blocks: true, label: 'Branda' }, hp: 100, unlock: 1, group: 'utilità' },
  { id: 'cassa', name: 'Cassa', desc: 'Accesso al magazzino dell\'avamposto.', cost: { legno: 8 }, prop: { kind: 'chest', w: 1, h: 1, blocks: true, label: 'Cassa' }, hp: 150, unlock: 1, group: 'utilità' },
  { id: 'banco', name: 'Banco da lavoro', desc: 'Bende, munizioni e molotov.', cost: { legno: 10, rottami: 6 }, prop: { kind: 'workbench', w: 2, h: 1, blocks: true, label: 'Banco da lavoro' }, hp: 200, unlock: 1, group: 'utilità' },
  { id: 'aiuola', name: 'Orto rialzato', desc: '+2 cibo al giorno.', cost: { legno: 6, acqua: 2 }, prop: { kind: 'planter', w: 2, h: 1, blocks: true, label: 'Orto rialzato' }, hp: 100, unlock: 1, group: 'utilità' },
  { id: 'generatore', name: 'Generatore', desc: 'Accende i lampioni vicini. +5 morale.', cost: { metallo: 6, componenti: 3, carburante: 4 }, prop: { kind: 'generator', w: 1, h: 1, blocks: true, label: 'Generatore' }, hp: 200, unlock: 2, group: 'utilità' },
];

export const PIECE_BY_ID: Record<string, Piece> = Object.fromEntries(PIECES.map((p) => [p.id, p]));

export const TERRITORY = [10, 13, 16, 19, 22, 26];

export function inTerritory(x: number, y: number, core: { x: number; y: number }, level: number) {
  const r = TERRITORY[Math.min(TERRITORY.length - 1, level - 1)];
  return Math.hypot(x - core.x - 0.5, y - core.y - 0.5) <= r;
}

export type PlaceCheck = { ok: true } | { ok: false; why: string };

/** Si può piazzare il pezzo qui? Non controlla le risorse. */
export function canPlace(m: WorldMap, p: Piece, x: number, y: number, core: { x: number; y: number }, level: number, occupied: (x: number, y: number) => boolean): PlaceCheck {
  const w = p.prop?.w ?? 1, h = p.prop?.h ?? 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const gx = x + i, gy = y + j;
    if (!m.inside(gx, gy)) return { ok: false, why: 'Fuori dal mondo' };
    if (!inTerritory(gx, gy, core, level)) return { ok: false, why: 'Fuori dal territorio dell\'avamposto' };
    const k = m.idx(gx, gy);
    if (m.reserved[k]) return { ok: false, why: 'Lotto riservato al villaggio' };
    if (m.bldGrid[k] >= 0) return { ok: false, why: 'Dentro un edificio' };
    if (m.ground[k] === G.WATER) return { ok: false, why: 'Nell\'acqua' };
    if (p.floor !== undefined) {
      if (m.wall[k] || m.propCell.has(m.key(0, gx, gy))) return { ok: false, why: 'Occupato' };
      if (m.ground[k] === p.floor) return { ok: false, why: 'C\'è già' };
      continue;
    }
    if (m.wall[k]) return { ok: false, why: 'C\'è già un muro' };
    if (m.propCell.has(m.key(0, gx, gy))) return { ok: false, why: 'Occupato da un oggetto' };
    if ((p.wall || p.prop?.blocks) && occupied(gx, gy)) return { ok: false, why: 'Qualcuno è in mezzo' };
  }
  return { ok: true };
}

export function isPlayerWall(w: number) { return PLAYER_WALLS.has(w); }
