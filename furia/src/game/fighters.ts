import type { ClipId, Style } from '../anim/poses';
import type { Build } from '../anim/rig';
import type { MoveId, WeaponKind } from './moves';

export type Elem = 'fuoco' | 'ombra' | 'pietra' | 'ghiaccio' | 'fulmine' | 'vento' | 'veleno' | 'lama' | 'acqua' | 'oro' | 'vuoto';
/** chiaro (cuore), pieno, scuro (coda) di ogni potere */
export const ELEM: Record<Elem, [string, string, string]> = {
  fuoco: ['#fff1b8', '#ff7a1f', '#c01d0a'],
  ombra: ['#f3d6ff', '#a34dff', '#33106b'],
  pietra: ['#ffe2b0', '#c98a4b', '#5a3a22'],
  ghiaccio: ['#ffffff', '#7fdcff', '#2464c9'],
  fulmine: ['#ffffff', '#ffe04a', '#d98a00'],
  vento: ['#ffffff', '#8ff5d2', '#1f9c8a'],
  veleno: ['#f4ffb0', '#8be23a', '#256b1a'],
  lama: ['#fff0ee', '#ff3f5a', '#7d0a22'],
  acqua: ['#eaffff', '#38b6ff', '#0c4fae'],
  oro: ['#fff8d6', '#ffc22e', '#b05a00'],
  vuoto: ['#ffd9f7', '#e0359d', '#3a0752'],
};

export type FighterId = 'kael' | 'nyx' | 'boro' | 'vesna' | 'volt' | 'oryn' | 'mirta' | 'kenji' | 'marea' | 'toro' | 'azrak';
export type AbilityId =
  | 'pugnodrago' | 'fenice' | 'passo' | 'kunai' | 'spaccaterra' | 'pietra' | 'lance' | 'fiore' | 'scarica' | 'fulmineo' | 'tornado' | 'mantra'
  | 'liana' | 'spore' | 'mezzaluna' | 'iai' | 'onda' | 'bolla' | 'presa' | 'carica' | 'artiglio' | 'meteore';

export interface FighterDef {
  id: FighterId; name: string; title: string; elem: Elem; style: Style; build: Build;
  hp: number; speed: number; power: number; jump: number;
  p: [MoveId, MoveId, MoveId]; k: [MoveId, MoveId, MoveId];
  /** giù + pugno, giù + calcio, scatto + pugno, scatto + calcio */
  dp: MoveId; dk: MoveId; rp: MoveId; rk: MoveId;
  s1: AbilityId; s2: AbilityId;
  supName: string;
  win: ClipId;
  /** arma sua, non si rompe */
  blade?: WeaponKind;
  boss?: boolean;
  bio: string;
}
const B = (leg: number, torso: number, arm: number, bulk: number, sho: number, head: number): Build => ({ leg, torso, arm, bulk, sho, head });

export const FIGHTERS: FighterDef[] = [
  { id: 'kael', name: 'Kael', title: 'Il Drago Rosso', elem: 'fuoco', style: 'striker', build: B(96, 62, 72, 1, 17, 17), hp: 980, speed: 4.1, power: 0.96, jump: 15,
    p: ['jab', 'cross', 'uppercut'], k: ['frontkick', 'knee', 'roundhouse'], dp: 'uppercut', dk: 'sweep', rp: 'elbow', rk: 'flyknee', s1: 'pugnodrago', s2: 'fenice', supName: 'Drago Rosso', win: 'vince',
    bio: 'Combatte a pugni nudi e chiude ogni discussione con una fiammata.' },
  { id: 'nyx', name: 'Nyx', title: 'Lama d’Ombra', elem: 'ombra', style: 'ombra', build: B(94, 55, 67, 0.8, 13, 16), hp: 880, speed: 5.1, power: 0.92, jump: 16.4,
    p: ['jab', 'elbow', 'backfist'], k: ['lowkick', 'sidekick', 'spinheel'], dp: 'flipkick', dk: 'slide', rp: 'elbow', rk: 'slide', s1: 'passo', s2: 'kunai', supName: 'Mille Lame', win: 'braccia',
    bio: 'La vedi solo quando è già dietro di te.' },
  { id: 'boro', name: 'Boro', title: 'Pugno di Montagna', elem: 'pietra', style: 'gigante', build: B(94, 74, 84, 1.45, 25, 18), hp: 1200, speed: 3.1, power: 1.12, jump: 13,
    p: ['hook', 'elbow', 'hammer'], k: ['frontkick', 'knee', 'sidekick'], dp: 'uppercut', dk: 'sweep', rp: 'shoulder', rk: 'shoulder', s1: 'spaccaterra', s2: 'pietra', supName: 'Pugno del Titano', win: 'vince',
    bio: 'Lento come una frana. E come una frana, arriva.' },
  { id: 'vesna', name: 'Vesna', title: 'Regina del Gelo', elem: 'ghiaccio', style: 'dama', build: B(98, 56, 68, 0.82, 13, 16), hp: 940, speed: 4.1, power: 1.03, jump: 15.4,
    p: ['jab', 'backfist', 'palm'], k: ['sidekick', 'roundhouse', 'axe'], dp: 'uppercut', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'lance', s2: 'fiore', supName: 'Zero Assoluto', win: 'braccia',
    bio: 'Tiene le distanze, in ogni senso.' },
  { id: 'volt', name: 'Volt', title: 'Il Temporale', elem: 'fulmine', style: 'cyber', build: B(95, 59, 70, 0.96, 16, 16.5), hp: 940, speed: 4.8, power: 0.96, jump: 15.6,
    p: ['jab', 'jab', 'hook'], k: ['lowkick', 'frontkick', 'spinheel'], dp: 'uppercut', dk: 'slide', rp: 'shoulder', rk: 'flyknee', s1: 'scarica', s2: 'fulmineo', supName: 'Ira del Cielo', win: 'vince',
    bio: 'Mezzo uomo, mezzo generatore. Il braccio destro è rubato.' },
  { id: 'oryn', name: 'Oryn', title: 'Vento Antico', elem: 'vento', style: 'monaco', build: B(90, 57, 70, 0.92, 15, 16.5), hp: 970, speed: 3.9, power: 1.02, jump: 16,
    p: ['elbow', 'backfist', 'palm'], k: ['frontkick', 'lowkick', 'flipkick'], dp: 'uppercut', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'tornado', s2: 'mantra', supName: 'Palmo Celeste', win: 'braccia',
    bio: 'Novant’anni, e nessuno l’ha mai visto respirare forte.' },
  { id: 'mirta', name: 'Mirta', title: 'Spina Selvaggia', elem: 'veleno', style: 'ombra', build: B(95, 56, 69, 0.86, 13.5, 16), hp: 980, speed: 4.5, power: 1.14, jump: 16,
    p: ['hook', 'elbow', 'flipkick'], k: ['lowkick', 'spinheel', 'axe'], dp: 'flipkick', dk: 'sweep', rp: 'elbow', rk: 'slide', s1: 'liana', s2: 'spore', supName: 'Cuore della Foresta', win: 'vince',
    bio: 'Cresciuta nella giungla. La giungla la ascolta.' },
  { id: 'kenji', name: 'Kenji', title: 'Luna Cremisi', elem: 'lama', style: 'striker', build: B(96, 60, 70, 0.95, 15.5, 16.5), hp: 960, speed: 3.9, power: 1.0, jump: 14.6, blade: 'katana',
    p: ['fendente', 'risalita', 'mulinello'], k: ['frontkick', 'knee', 'sidekick'], dp: 'risalita', dk: 'sweep', rp: 'mulinello', rk: 'flyknee', s1: 'mezzaluna', s2: 'iai', supName: 'Luna Cremisi', win: 'braccia',
    bio: 'Ha giurato di sguainare solo per vincere. Sguaina spesso.' },
  { id: 'marea', name: 'Marea', title: 'Figlia dell’Abisso', elem: 'acqua', style: 'dama', build: B(96, 57, 70, 0.88, 14, 16), hp: 980, speed: 4.3, power: 1.12, jump: 15.6,
    p: ['backfist', 'cross', 'palm'], k: ['roundhouse', 'lowkick', 'flipkick'], dp: 'uppercut', dk: 'slide', rp: 'palm', rk: 'slide', s1: 'onda', s2: 'bolla', supName: 'Leviatano', win: 'vince',
    bio: 'Calma piatta, poi all’improvviso no.' },
  { id: 'toro', name: 'Toro', title: 'El Campeón', elem: 'oro', style: 'gigante', build: B(93, 70, 78, 1.3, 22, 17), hp: 1020, speed: 3.5, power: 0.88, jump: 14,
    p: ['cross', 'hook', 'palm'], k: ['knee', 'frontkick', 'sidekick'], dp: 'uppercut', dk: 'slide', rp: 'shoulder', rk: 'flyknee', s1: 'presa', s2: 'carica', supName: 'Toro d’Oro', win: 'vince',
    bio: 'Il pubblico è ovunque, dice lui. Anche quando non c’è nessuno.' },
  { id: 'azrak', name: 'Azrak', title: 'Re del Vuoto', elem: 'vuoto', style: 're', build: B(104, 70, 80, 1.2, 21, 18), hp: 1240, speed: 3.8, power: 1.28, jump: 15, boss: true,
    p: ['backfist', 'hook', 'hammer'], k: ['sidekick', 'roundhouse', 'axe'], dp: 'uppercut', dk: 'sweep', rp: 'shoulder', rk: 'flyknee', s1: 'artiglio', s2: 'meteore', supName: 'Eclissi', win: 'braccia',
    bio: 'Aspetta in fondo al torneo. Ha già visto come finisce.' },
];
export const defOf = (id: FighterId) => FIGHTERS.find((f) => f.id === id)!;

export const ABILITY: Record<AbilityId, { name: string; cost: number; clip: ClipId; desc: string }> = {
  pugnodrago: { name: 'Pugno Drago', cost: 25, clip: 'pugnodrago', desc: 'Carica e attraversa l’arena in fiamme.' },
  fenice: { name: 'Fenice', cost: 25, clip: 'uppercut', desc: 'Montante di fuoco che abbatte chi salta.' },
  passo: { name: 'Passo d’Ombra', cost: 25, clip: 'ombra', desc: 'Sparisce e ricompare alle spalle.' },
  kunai: { name: 'Kunai', cost: 20, clip: 'scaglia', desc: 'Tre lame a ventaglio.' },
  spaccaterra: { name: 'Spaccaterra', cost: 25, clip: 'terremoto', desc: 'Una cresta di roccia corre a terra.' },
  pietra: { name: 'Pelle di Pietra', cost: 30, clip: 'carica', desc: 'Per poco i colpi non lo fermano e fanno metà male.' },
  lance: { name: 'Lance di Ghiaccio', cost: 25, clip: 'scaglia', desc: 'Tre lance; l’ultima congela.' },
  fiore: { name: 'Fiore di Gelo', cost: 25, clip: 'terremoto', desc: 'Trappola: chi la calpesta resta congelato.' },
  scarica: { name: 'Scarica', cost: 25, clip: 'lancio', desc: 'Un fulmine istantaneo che stordisce.' },
  fulmineo: { name: 'Lampo', cost: 25, clip: 'shoulder', desc: 'Attraversa l’avversario come una saetta.' },
  tornado: { name: 'Tornado', cost: 25, clip: 'turbine', desc: 'Una tromba d’aria che solleva.' },
  mantra: { name: 'Respiro del Drago', cost: 20, clip: 'carica', desc: 'Raffica attorno a sé: respinge tutto, anche i proiettili.' },
  liana: { name: 'Liana', cost: 20, clip: 'lancio', desc: 'Afferra da lontano e trascina a sé.' },
  spore: { name: 'Spore', cost: 25, clip: 'scaglia', desc: 'Nuvola velenosa che resta nell’aria.' },
  mezzaluna: { name: 'Mezzaluna', cost: 25, clip: 'fendente', desc: 'Il fendente lascia la spada e vola.' },
  iai: { name: 'Iaido', cost: 20, clip: 'parata', desc: 'Aspetta il colpo e risponde prima.' },
  onda: { name: 'Onda', cost: 25, clip: 'lancio', desc: 'Un’onda che travolge e spinge via.' },
  bolla: { name: 'Bolla', cost: 25, clip: 'scaglia', desc: 'Imprigiona e fa galleggiare.' },
  presa: { name: 'Presa del Vulcano', cost: 25, clip: 'lancio', desc: 'Afferra, solleva e schianta. Non si para.' },
  carica: { name: 'Carica del Toro', cost: 25, clip: 'shoulder', desc: 'Corsa corazzata, a testa bassa.' },
  artiglio: { name: 'Artiglio del Vuoto', cost: 25, clip: 'artiglio', desc: 'Attira e fa esplodere.' },
  meteore: { name: 'Pioggia Nera', cost: 30, clip: 'scaglia', desc: 'Tre meteore cadono sull’avversario.' },
};

/** Le supreme: durata, colpi [fotogramma, danno] dopo il primo piano. */
export interface SuperDef { len: number; hits: [number, number][]; clips: [number, ClipId][]; float?: [number, number, number]; hide?: [number, number] }
export const SUPER_INTRO = 58;
export const SUPERS: Record<FighterId, SuperDef> = {
  kael: { len: 178, hits: [[62, 40], [74, 40], [86, 40], [98, 40], [132, 170]], clips: [[0, 'carica'], [40, 'pugnodrago'], [110, 'alcielo']], float: [58, 132, 130] },
  nyx: { len: 172, hits: [[30, 22], [38, 22], [46, 22], [54, 22], [62, 22], [70, 22], [78, 22], [86, 22], [130, 140]], clips: [[0, 'scatto'], [96, 'accucciato'], [126, 'braccia']], hide: [12, 98] },
  boro: { len: 168, hits: [[92, 330]], clips: [[0, 'terremoto'], [40, 'alcielo']], hide: [38, 118] },
  vesna: { len: 188, hits: [[44, 20], [56, 20], [68, 20], [80, 20], [142, 240]], clips: [[0, 'alcielo'], [128, 'deflette']], float: [70, 142, 40] },
  volt: { len: 176, hits: [[40, 36], [54, 36], [68, 36], [82, 36], [94, 36], [130, 150]], clips: [[0, 'alcielo']] },
  oryn: { len: 170, hits: [[86, 60], [94, 60], [102, 60], [116, 150]], clips: [[0, 'carica'], [62, 'palm'], [84, 'lancio']] },
  mirta: { len: 180, hits: [[40, 24], [52, 24], [64, 24], [76, 24], [88, 24], [136, 200]], clips: [[0, 'terremoto'], [70, 'alcielo']], float: [40, 136, 120] },
  kenji: { len: 176, hits: [[56, 50], [66, 50], [76, 50], [130, 180]], clips: [[0, 'accucciato'], [40, 'mulinello'], [84, 'accucciato'], [120, 'fendente']] },
  marea: { len: 180, hits: [[64, 50], [78, 50], [92, 50], [130, 180]], clips: [[0, 'carica'], [50, 'alcielo']], float: [66, 130, 150] },
  toro: { len: 172, hits: [[58, 90], [70, 30], [128, 210]], clips: [[0, 'carica'], [40, 'shoulder'], [90, 'hammer']], float: [60, 124, 190] },
  azrak: { len: 190, hits: [[60, 26], [74, 26], [88, 26], [102, 26], [116, 26], [146, 210]], clips: [[0, 'alcielo'], [132, 'terremoto']], float: [40, 146, 150] },
};
