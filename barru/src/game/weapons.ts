// Armi da trovare nelle Terre di Pietranera: nei forzieri di ogni regione, lasciate dai boss
// o piantate su altari nascosti. Ogni arma va bene per una classe d'eroi (mischia, tiro, magia),
// cambia le statistiche di chi la impugna e si vede nella sua mano.
import type { AttackKind, Rarity, Stats, Weapon } from './heroes';
import type { RegionId } from './overworld';
import type { Forged } from './forge';
import type { AvampostoId } from './avamposti';
import { ARMI_BARRU } from '../prima/armi';
import { DONI, type DonoId, type Sagoma } from './armi-avamposti';

export interface ArmaDef {
  id: string;
  name: string;
  cls: AttackKind;
  /** modello 3D usato in mano all'eroe */
  look: Weapon;
  /** modello tutto suo (armi degli avamposti): `look` resta il modo di impugnarla e di colpire */
  sagoma?: Sagoma;
  rarity: Rarity;
  /** colore delle parti luminose (lama, gemma) */
  glow?: string;
  trim?: string;
  /** bonus in frazione: 0.1 = +10% */
  atk: number;
  hp?: number;
  rate?: number;
  /** probabilità di critico in più (0.05 = +5 punti) */
  crit?: number;
  /** furto di vita sui colpi */
  lifesteal?: number;
  /** i colpi incendiano */
  burn?: boolean;
  /** i colpi rallentano di questa frazione */
  slow?: number;
  /** dono dell'avamposto: scatta ogni pochi colpi a segno (vedi armi-avamposti.ts) */
  dono?: DonoId;
  lore: string;
  /** grado, elemento e gemme dati alla forgia (solo nelle armi forgiate, vedi forge.ts) */
  forge?: Forged;
  /** chiave dell'arma forgiata (id + forgia): cambia quando la si forgia, così il modello si rifà */
  key?: string;
  /** dove si trova */
  from: { kind: 'forziere'; region: RegionId } | { kind: 'boss'; boss: string } | { kind: 'altare'; landmark: string } | { kind: 'negozio'; price: number; fame: number; paese?: RegionId } | { kind: 'missione'; quest: string } | { kind: 'segreto'; place: string } | { kind: 'avamposto'; posto: AvampostoId; price: number; fame: number };
}

export const CLASS_LABEL: Record<AttackKind, string> = { mischia: 'Mischia', freccia: 'Tiro', dardo: 'Magia' };

/** Le armi di Barrù (prima/armi.ts): le uniche di questo gioco. */
export const ARMI: ArmaDef[] = ARMI_BARRU;

export const ARMA_BY_ID: Record<string, ArmaDef> = Object.fromEntries(ARMI.map((a) => [a.id, a]));

/** Armi dei forzieri di una regione, nell'ordine in cui si trovano. */
export function chestPool(region: RegionId): ArmaDef[] {
  return ARMI.filter((a) => a.from.kind === 'forziere' && a.from.region === region);
}

export function bossWeapon(boss: string): ArmaDef | undefined {
  return ARMI.find((a) => a.from.kind === 'boss' && a.from.boss === boss);
}

/** Applica l'arma alle statistiche di un eroe. */
export function withWeapon(s: Stats, a: ArmaDef | undefined): Stats {
  if (!a) return s;
  return {
    ...s,
    hp: Math.round(s.hp * (1 + (a.hp ?? 0))),
    atk: Math.round(s.atk * (1 + a.atk)),
    rate: s.rate * (1 + (a.rate ?? 0)),
    crit: Math.min(0.6, s.crit + (a.crit ?? 0)),
  };
}

const ELEM_SHORT = { fuoco: 'Fuoco: i colpi bruciano', ghiaccio: 'Ghiaccio: i colpi rallentano, il finale congela', fulmine: 'Fulmine: il colpo rimbalza su altri due nemici', veleno: 'Veleno: i colpi avvelenano, il veleno si accumula' } as const;

/** Righe brevi coi bonus, per le schede. */
export function weaponPerks(a: ArmaDef): string[] {
  const p = [`Attacco +${Math.round(a.atk * 100)}%`];
  if (a.hp) p.push(`Vita +${Math.round(a.hp * 100)}%`);
  if (a.rate) p.push(`Velocità d’attacco +${Math.round(a.rate * 100)}%`);
  if (a.crit) p.push(`Critico +${Math.round(a.crit * 100)}%`);
  if (a.lifesteal) p.push(`Furto di vita ${Math.round(a.lifesteal * 100)}%`);
  if (a.burn) p.push('I colpi incendiano');
  if (a.slow) p.push(`I colpi rallentano del ${Math.round(a.slow * 100)}%`);
  if (a.dono) p.push(`${DONI[a.dono].name}: ${DONI[a.dono].desc}`);
  const el = a.forge?.el;
  if (el) p.push(ELEM_SHORT[el]);
  return p;
}

/** Punteggio grezzo per confrontare due armi. */
export function weaponScore(a: ArmaDef | undefined): number {
  if (!a) return 0;
  return a.atk + (a.hp ?? 0) * 0.6 + (a.rate ?? 0) * 0.9 + (a.crit ?? 0) * 1.2 + (a.lifesteal ?? 0) * 1.5 + (a.burn ? 0.06 : 0) + (a.slow ?? 0) * 0.2 + (a.dono ? 0.06 : 0) + (a.forge?.el ? 0.06 : 0);
}
