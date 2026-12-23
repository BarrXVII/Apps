// L'albero di Barrù: tre rami che lo rendono più forte senza fare niente (Ferro, Pietra, Vento) e
// uno, i Segni, che gli insegna magie nuove da disegnare col dito. Solo dati e regole.
import type { TalentFx } from '../game/talents';
import type { Profile } from '../game/save';
import type { Segno } from './rune';

export type Ramo = 'ferro' | 'pietra' | 'vento' | 'segni';
export const RAMI: { id: Ramo; name: string; motto: string; color: string }[] = [
  { id: 'ferro', name: 'Ferro', motto: 'Colpire più forte', color: '#ff8a5a' },
  { id: 'pietra', name: 'Pietra', motto: 'Restare in piedi', color: '#8fb8ff' },
  { id: 'vento', name: 'Vento', motto: 'Arrivare prima', color: '#7fe0b0' },
  { id: 'segni', name: 'Segni', motto: 'Magie da disegnare', color: '#d29bff' },
];
export interface Nodo {
  id: string;
  ramo: Ramo;
  /** gradino 0..5: serve quello prima */
  g: number;
  name: string;
  desc: string;
  costo: number;
  fx?: Partial<TalentFx>;
  arte?: string;
}
/** Una magia che si impara: la tecnica del motore, il suo segno e quanto riposa. */
export interface Arte { id: string; segno: Segno; name: string; breve: string; cd: number; color: string; come: string }
export const ARTI: Arte[] = [
  { id: 'grido', segno: 'tetto', name: 'Grido di guerra', breve: 'Grido', cd: 14, color: '#ffb35a', come: 'Un tetto: su e giù, come una montagna' },
  { id: 'vortice', segno: 'spirale', name: 'Vortice di martello', breve: 'Vortice', cd: 11, color: '#8fd8ff', come: 'Una spirale, dal centro verso fuori' },
  { id: 'baluardo', segno: 'triangolo', name: 'Baluardo', breve: 'Baluardo', cd: 18, color: '#9fc0ff', come: 'Un triangolo chiuso' },
  { id: 'sentiero-lava', segno: 'enne', name: 'Sentiero di lava', breve: 'Lava', cd: 15, color: '#ff7a3a', come: 'Una N: su, giù di traverso, su' },
  { id: 'meteora', segno: 'emme', name: 'Meteora', breve: 'Meteora', cd: 20, color: '#ff9a4a', come: 'Una M: due cime vicine' },
  { id: 'mietitura', segno: 'cappio', name: 'Mietitura d’anime', breve: 'Mietitura', cd: 24, color: '#d29bff', come: 'Un cappio: scendi, gira e risali incrociando' },
];
export const ARTE = Object.fromEntries(ARTI.map((a) => [a.id, a])) as Record<string, Arte>;
export const ARTE_DI = Object.fromEntries(ARTI.map((a) => [a.segno, a])) as Partial<Record<Segno, Arte>>;

const N = (ramo: Ramo, l: [string, string, number, Partial<TalentFx> | string][]): Nodo[] =>
  l.map(([name, desc, costo, x], g) => ({ id: `${ramo}${g + 1}`, ramo, g, name, desc, costo, ...(typeof x === 'string' ? { arte: x } : { fx: x }) }));
export const NODI: Nodo[] = [
  ...N('ferro', [
    ['Polso saldo', 'Danni +6%', 1, { atk: 0.06 }],
    ['Occhio del fabbro', 'Colpi critici +5%', 1, { crit: 0.05 }],
    ['Terzo rintocco', 'Il terzo colpo di fila stordisce per mezzo secondo', 2, { stun3: 0.5 }],
    ['Mano pesante', 'Danni +10%', 2, { atk: 0.1 }],
    ['Colpo di grazia', 'Danni +25% a chi è quasi a terra', 2, { execute: 0.25 }],
    ['Il martello del Gigante', 'Danni +15% e critici +6%', 3, { atk: 0.15, crit: 0.06 }],
  ]),
  ...N('pietra', [
    ['Pelle dura', 'Vita +8%', 1, { hp: 0.08 }],
    ['Spalle larghe', 'Resistenza ai colpi +12%', 1, { def: 0.12 }],
    ['Parata che cura', 'Una parata perfetta ridà il 6% della vita', 2, { parryHeal: 0.06 }],
    ['Ossa di montagna', 'Vita +12% e resistenza +8%', 2, { hp: 0.12, def: 0.08 }],
    ['Chi mi tocca si pente', 'Restituisce il 18% dei danni presi', 2, { thorns: 0.18 }],
    ['Ancora in piedi', 'Vita +15%, e ogni nemico abbattuto ne ridà il 4%', 3, { hp: 0.15, killHeal: 0.04 }],
  ]),
  ...N('vento', [
    ['Passo svelto', 'Velocità +5%', 1, { spd: 0.05 }],
    ['Braccio leggero', 'Attacchi più rapidi del 6%', 1, { rate: 0.06 }],
    ['Mente sgombra', 'Le magie riposano il 10% in meno', 2, { cdr: 0.1 }],
    ['Vento in poppa', 'Velocità +7%', 2, { spd: 0.07 }],
    ['Fiato lungo', 'La suprema si carica il 20% più in fretta', 2, { ult: 0.2 }],
    ['Prima del tuono', 'Attacchi +10%, magie pronte il 12% prima', 3, { rate: 0.1, cdr: 0.12 }],
  ]),
  ...N('segni', ARTI.map((a, i): [string, string, number, string] => [a.name, ['Stordisce chi è vicino e aumenta i danni', 'Gira su te stesso e colpisci tutto attorno', 'Uno scudo di pietra ti protegge per qualche secondo', 'Il suolo esplode in fila davanti a te', 'Una meteora sul bersaglio agganciato', 'Strappa l’anima ai nemici vicini e ti cura'][i], [1, 1, 2, 2, 3, 3][i], a.id])),
];
export const NODO = Object.fromEntries(NODI.map((n) => [n.id, n])) as Record<string, Nodo>;
export const prima = (n: Nodo) => (n.g ? `${n.ramo}${n.g}` : null);

export const imparati = (p: Profile) => p.heroes.barru?.talents ?? [];
export const sa = (p: Profile, arte: string) => imparati(p).some((id) => NODO[id]?.arte === arte);
export const artiDi = (p: Profile) => ARTI.filter((a) => sa(p, a.id));
/** Perché non si può imparare (null: si può). */
export function perche(p: Profile, id: string): string | null {
  const n = NODO[id], l = imparati(p);
  if (!n) return 'Sconosciuto';
  if (l.includes(id)) return 'Già imparato';
  const pre = prima(n);
  if (pre && !l.includes(pre)) return `Prima impara «${NODO[pre].name}»`;
  if (p.points < n.costo) return n.costo === 1 ? 'Ti serve un punto' : `Ti servono ${n.costo} punti`;
  return null;
}
export function impara(p: Profile, id: string): string | null {
  const no = perche(p, id);
  if (no) return no;
  p.points -= NODO[id].costo;
  (p.heroes.barru.talents ??= []).push(id);
  return null;
}
export const spesi = (l: readonly string[]) => l.reduce((s, id) => s + (NODO[id]?.costo ?? 0), 0);
export const prezzoOblio = (p: Profile) => spesi(imparati(p)) * 25;
/** Rosvita fa dimenticare tutto: i punti tornano indietro. */
export function dimentica(p: Profile): string | null {
  const l = imparati(p), c = prezzoOblio(p);
  if (!l.length) return 'Non hai ancora imparato niente';
  if (p.coins < c) return 'Non hai abbastanza monete';
  p.coins -= c;
  p.points += spesi(l);
  p.heroes.barru.talents = [];
  return null;
}
/** Via i nodi sconosciuti, doppi o rimasti senza quello sotto. */
export function pulisci(raw: unknown): string[] {
  const l = Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [], out: string[] = [];
  for (const n of NODI) if (l.includes(n.id) && (!prima(n) || out.includes(prima(n)!))) out.push(n.id);
  return out;
}
/** Il livello delle statistiche segue l'esperienza: 3 all'inizio, 10 verso il livello 22. */
export const vigore = (fame: number) => Math.min(10, 3 + Math.floor((fame - 1) / 3));
