// I giganti erranti: chi sono e cosa cambia da uno all'altro. Il mondo (combat.ts) li muove tutti
// allo stesso modo: camminano, si annunciano, si svegliano, lasciano perdere vicino al villaggio.
import { AURA, AURA_NAME, ORO, auraAt, auraRoute, auraSpecial, auraTrail } from './aura';
import { BARRU, BARRU_NAME, MIST, barruAt, barruRoute, barruSpecial, barruTrail, type BarruCtx, type Route } from './barru';
import type { OverworldData } from './overworld';

export interface Errante {
  id: string;
  nome: string;
  /** colore delle sue scritte e del suo segno */
  colore: string;
  segno: string;
  at(d: OverworldData, tempo: number): { x: number; z: number; face: number };
  trail(d: OverworldData, tempo: number, n?: number, every?: number): { x: number; z: number; face: number }[];
  route(d: OverworldData): Route;
  /** ricompare solo se gli eroi sono almeno così lontani (fuori dallo schermo) */
  comparsa: number;
  special(c: BarruCtx): void;
  /** quando si sveglia e quando lascia perdere */
  ciao: string;
  basta: string;
  /** l'avviso quando si è vicini, e la pagina del diario del primo incontro */
  richiamo: string;
  diario: string;
}

export const ERRANTI: readonly Errante[] = [
  { id: BARRU, nome: BARRU_NAME, colore: MIST, segno: '#7a88a8', at: barruAt, trail: barruTrail, route: barruRoute, comparsa: 30, special: barruSpecial, ciao: 'Ma che vuoi? Ma chi sei?', basta: 'Ma va’ là…', richiamo: 'Un richiamo nella nebbia: Barrù è vicino!', diario: 'barru-visto' },
  { id: AURA, nome: AURA_NAME, colore: ORO, segno: '#8d62d8', at: auraAt, trail: auraTrail, route: auraRoute, comparsa: 18, special: auraSpecial, ciao: 'Oh! La senti l’aura?', basta: 'Poca aura, vabbè.', richiamo: 'Un rimbalzo… Avrà Aura è qui!', diario: 'aura-visto' },
];
export const ERRANTE_BY_ID: Record<string, Errante | undefined> = Object.fromEntries(ERRANTI.map((e) => [e.id, e]));
export const errante = (id: string) => !!ERRANTE_BY_ID[id];
