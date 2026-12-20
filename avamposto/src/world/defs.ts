// Codici di terreno, muri e tetti del mondo.

export const TILE = 16;
export const WALL_H = 14; // altezza del fronte dei muri (vista 3/4)

export const enum G {
  GRASS = 0, DIRT, ROAD, ROADLINE, SIDEWALK, CONCRETE, SAND, WATER, WOOD, TILES, METAL, GRAVEL,
  FIELD, RUBBLE, DRYGRASS, CARPET, VOID = 255,
}

export const enum Wl {
  NONE = 0, BRICK, CONCRETE, WOODW, METALW, FENCE, SANDBAG, SCRAP, WINDOW, PWOOD, PMETAL, PWINDOW, PDOOR, PSAND, HEDGE, ROCK,
}

/** Muri costruiti dal giocatore: hanno punti vita e si possono demolire o migliorare. */
export const PLAYER_WALLS = new Set<number>([Wl.PWOOD, Wl.PMETAL, Wl.PWINDOW, Wl.PDOOR, Wl.PSAND]);
/** Muri che lasciano passare i proiettili. */
export const SHOOT_THROUGH = new Set<number>([Wl.FENCE, Wl.SANDBAG, Wl.PSAND, Wl.WINDOW, Wl.PWINDOW, Wl.HEDGE]);
/** Muri bassi: non nascondono chi ci sta dietro e il fronte è più corto. */
export const LOW_WALLS = new Set<number>([Wl.SANDBAG, Wl.PSAND, Wl.FENCE, Wl.HEDGE]);

export type RoofStyle = 'red' | 'slate' | 'flat' | 'metal' | 'camo' | 'green' | 'wood' | 'scrap';

export const GROUND_SPEED: Partial<Record<number, number>> = { [G.WATER]: 0.45, [G.SAND]: 0.85, [G.FIELD]: 0.9, [G.RUBBLE]: 0.85 };
