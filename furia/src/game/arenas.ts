export type ArenaId = 'tetti' | 'tempio' | 'vulcano' | 'ghiaccio' | 'treno' | 'vuoto' | 'giungla' | 'colosseo';
export type Hazard = 'fulmine' | 'geyser' | 'ghiaccioli' | 'travi' | 'fauci' | 'meteora' | null;
export interface Platform { x: number; w: number; y: number }
export interface ArenaDef {
  id: ArenaId; name: string; note: string; g: number; fr: number; platforms: Platform[]; hazard: Hazard;
}
/** mezza larghezza: oltre c'è il muro invisibile su cui si rimbalza */
export const WALL = 640;
export const ARENAS: ArenaDef[] = [
  { id: 'tetti', name: 'Tetti al Neon', note: 'I fulmini cadono sui tetti', g: 0.72, fr: 0.8, platforms: [{ x: -400, w: 230, y: -140 }], hazard: 'fulmine' },
  { id: 'tempio', name: 'Tempio dei Ciliegi', note: 'Nessuna trappola: solo voi due', g: 0.72, fr: 0.8, platforms: [], hazard: null },
  { id: 'vulcano', name: 'Cuore del Vulcano', note: 'La lava erutta dalle crepe', g: 0.72, fr: 0.8, platforms: [], hazard: 'geyser' },
  { id: 'ghiaccio', name: 'Lago d’Aurora', note: 'Si scivola, e cadono ghiaccioli', g: 0.72, fr: 0.955, platforms: [], hazard: 'ghiaccioli' },
  { id: 'treno', name: 'Treno del Canyon', note: 'Accucciati quando arriva la trave', g: 0.72, fr: 0.8, platforms: [], hazard: 'travi' },
  { id: 'giungla', name: 'Rovine Verdi', note: 'Le piante carnivore mordono', g: 0.72, fr: 0.8, platforms: [{ x: -330, w: 200, y: -130 }, { x: 330, w: 200, y: -130 }], hazard: 'fauci' },
  { id: 'colosseo', name: 'Colosseo al Tramonto', note: 'La folla lancia più armi', g: 0.72, fr: 0.8, platforms: [], hazard: null },
  { id: 'vuoto', name: 'Rovine del Vuoto', note: 'Poca gravità, piovono meteore', g: 0.5, fr: 0.8, platforms: [{ x: -300, w: 210, y: -150 }, { x: 300, w: 210, y: -150 }, { x: 0, w: 180, y: -285 }], hazard: 'meteora' },
];
export const arenaOf = (id: ArenaId) => ARENAS.find((a) => a.id === id)!;
