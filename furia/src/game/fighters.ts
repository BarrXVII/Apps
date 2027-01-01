import type { ClipId, Style } from '../anim/poses';
import type { Build } from '../anim/rig';
import type { MoveId, WeaponKind } from './moves';

export type Elem = 'fuoco' | 'ombra' | 'pietra' | 'ghiaccio' | 'fulmine' | 'vento' | 'veleno' | 'lama' | 'acqua' | 'oro' | 'vuoto' | 'bestia' | 'filo' | 'sabbia' | 'suono' | 'tempo';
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
  bestia: ['#eafffb', '#2fd9c0', '#0b5a66'],
  filo: ['#fff0e6', '#f0788c', '#6e1440'],
  sabbia: ['#fff6d0', '#eab860', '#8a5422'],
  suono: ['#ffffff', '#ff5cc8', '#5a1fc0'],
  tempo: ['#ffffff', '#93aeff', '#2c3398'],
};

export type FighterId = 'kael' | 'nyx' | 'boro' | 'vesna' | 'volt' | 'oryn' | 'mirta' | 'kenji' | 'marea' | 'toro' | 'azrak' | 'zaira' | 'fosco' | 'sahir' | 'dissa' | 'ora';
export type AbilityId =
  | 'pugnodrago' | 'fenice' | 'passo' | 'kunai' | 'spaccaterra' | 'pietra' | 'lance' | 'fiore' | 'scarica' | 'fulmineo' | 'tornado' | 'mantra'
  | 'liana' | 'spore' | 'mezzaluna' | 'iai' | 'onda' | 'bolla' | 'presa' | 'carica' | 'artiglio' | 'meteore'
  | 'lupo' | 'falco' | 'fili' | 'marionetta' | 'pugnosabbia' | 'miraggio' | 'accordo' | 'assolo' | 'rallenta' | 'riavvolgi'
  // le tecniche del secondo stile: stessa meccanica, elemento e nome di chi le usa
  | 'raffica' | 'pestata' | 'sfera' | 'scia' | 'muro'
  // lancio di una cassa raccolta: non si sceglie
  | 'getta';
/** come butta giù chi afferra: in avanti, alle spalle, a terra, in alto */
export type Lancio = 'avanti' | 'dietro' | 'giu' | 'alto';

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
  lancio: Lancio;
  /** nome dello stile, nomi propri delle tecniche, suprema presa da un altro (lottatori creati) */
  stile?: string; nomi?: Partial<Record<AbilityId, string>>; sup?: FighterId; creato?: boolean;
}
const B = (leg: number, torso: number, arm: number, bulk: number, sho: number, head: number): Build => ({ leg, torso, arm, bulk, sho, head });

export const FIGHTERS: FighterDef[] = [
  { id: 'kael', name: 'Kael', title: 'Il Drago Rosso', elem: 'fuoco', style: 'striker', build: B(96, 62, 72, 1, 17, 17), hp: 980, speed: 4.1, power: 0.96, jump: 15,
    p: ['jab', 'cross', 'uppercut'], k: ['frontkick', 'knee', 'roundhouse'], dp: 'uppercut', dk: 'sweep', rp: 'elbow', rk: 'flyknee', s1: 'pugnodrago', s2: 'fenice', supName: 'Drago Rosso', win: 'vince', lancio: 'avanti',
    bio: 'Combatte a pugni nudi e chiude ogni discussione con una fiammata.' },
  { id: 'nyx', name: 'Nyx', title: 'Lama d’Ombra', elem: 'ombra', style: 'ombra', build: B(94, 55, 67, 0.8, 13, 16), hp: 880, speed: 5.1, power: 0.92, jump: 16.4,
    p: ['jab', 'elbow', 'backfist'], k: ['lowkick', 'sidekick', 'spinheel'], dp: 'flipkick', dk: 'slide', rp: 'elbow', rk: 'slide', s1: 'passo', s2: 'kunai', supName: 'Mille Lame', win: 'braccia', lancio: 'dietro',
    bio: 'La vedi solo quando è già dietro di te.' },
  { id: 'boro', name: 'Boro', title: 'Pugno di Montagna', elem: 'pietra', style: 'gigante', build: B(94, 74, 84, 1.45, 25, 18), hp: 1140, speed: 3.1, power: 0.99, jump: 13,
    p: ['hook', 'elbow', 'hammer'], k: ['frontkick', 'knee', 'sidekick'], dp: 'uppercut', dk: 'sweep', rp: 'shoulder', rk: 'shoulder', s1: 'spaccaterra', s2: 'pietra', supName: 'Pugno del Titano', win: 'vince', lancio: 'giu',
    bio: 'Lento come una frana. E come una frana, arriva.' },
  { id: 'vesna', name: 'Vesna', title: 'Regina del Gelo', elem: 'ghiaccio', style: 'dama', build: B(98, 56, 68, 0.82, 13, 16), hp: 940, speed: 4.1, power: 1.03, jump: 15.4,
    p: ['jab', 'backfist', 'palm'], k: ['sidekick', 'roundhouse', 'axe'], dp: 'uppercut', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'lance', s2: 'fiore', supName: 'Zero Assoluto', win: 'braccia', lancio: 'avanti',
    bio: 'Tiene le distanze, in ogni senso.' },
  { id: 'volt', name: 'Volt', title: 'Il Temporale', elem: 'fulmine', style: 'cyber', build: B(95, 59, 70, 0.96, 16, 16.5), hp: 940, speed: 4.8, power: 0.96, jump: 15.6,
    p: ['jab', 'jab', 'hook'], k: ['lowkick', 'frontkick', 'spinheel'], dp: 'uppercut', dk: 'slide', rp: 'shoulder', rk: 'flyknee', s1: 'scarica', s2: 'fulmineo', supName: 'Ira del Cielo', win: 'vince', lancio: 'alto',
    bio: 'Mezzo uomo, mezzo generatore. Il braccio destro è rubato.' },
  { id: 'oryn', name: 'Oryn', title: 'Vento Antico', elem: 'vento', style: 'monaco', build: B(90, 57, 70, 0.92, 15, 16.5), hp: 970, speed: 3.9, power: 0.96, jump: 16,
    p: ['elbow', 'backfist', 'palm'], k: ['frontkick', 'lowkick', 'flipkick'], dp: 'uppercut', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'tornado', s2: 'mantra', supName: 'Palmo Celeste', win: 'braccia', lancio: 'dietro',
    bio: 'Novant’anni, e nessuno l’ha mai visto respirare forte.' },
  { id: 'mirta', name: 'Mirta', title: 'Spina Selvaggia', elem: 'veleno', style: 'selva', build: B(95, 56, 69, 0.86, 13.5, 16), hp: 980, speed: 4.5, power: 1.14, jump: 16,
    p: ['hook', 'elbow', 'flipkick'], k: ['lowkick', 'spinheel', 'axe'], dp: 'flipkick', dk: 'sweep', rp: 'elbow', rk: 'slide', s1: 'liana', s2: 'spore', supName: 'Cuore della Foresta', win: 'vince', lancio: 'giu',
    bio: 'Cresciuta nella giungla. La giungla la ascolta.' },
  { id: 'kenji', name: 'Kenji', title: 'Luna Cremisi', elem: 'lama', style: 'ronin', build: B(96, 60, 70, 0.95, 15.5, 16.5), hp: 960, speed: 3.9, power: 1.0, jump: 14.6, blade: 'katana',
    p: ['fendente', 'risalita', 'mulinello'], k: ['frontkick', 'knee', 'sidekick'], dp: 'risalita', dk: 'sweep', rp: 'mulinello', rk: 'flyknee', s1: 'mezzaluna', s2: 'iai', supName: 'Luna Cremisi', win: 'braccia', lancio: 'avanti',
    bio: 'Ha giurato di sguainare solo per vincere. Sguaina spesso.' },
  { id: 'marea', name: 'Marea', title: 'Figlia dell’Abisso', elem: 'acqua', style: 'onda', build: B(96, 57, 70, 0.88, 14, 16), hp: 980, speed: 4.3, power: 1.12, jump: 15.6,
    p: ['backfist', 'cross', 'palm'], k: ['roundhouse', 'lowkick', 'flipkick'], dp: 'uppercut', dk: 'slide', rp: 'palm', rk: 'slide', s1: 'onda', s2: 'bolla', supName: 'Leviatano', win: 'vince', lancio: 'alto',
    bio: 'Calma piatta, poi all’improvviso no.' },
  { id: 'toro', name: 'Toro', title: 'El Campeón', elem: 'oro', style: 'campione', build: B(93, 70, 78, 1.3, 22, 17), hp: 1020, speed: 3.5, power: 0.82, jump: 14,
    p: ['cross', 'hook', 'palm'], k: ['knee', 'frontkick', 'sidekick'], dp: 'uppercut', dk: 'slide', rp: 'shoulder', rk: 'flyknee', s1: 'presa', s2: 'carica', supName: 'Toro d’Oro', win: 'vince', lancio: 'dietro',
    bio: 'Il pubblico è ovunque, dice lui. Anche quando non c’è nessuno.' },
  { id: 'azrak', name: 'Azrak', title: 'Re del Vuoto', elem: 'vuoto', style: 're', build: B(104, 70, 80, 1.2, 21, 18), hp: 1240, speed: 3.8, power: 1.28, jump: 15, boss: true,
    p: ['backfist', 'hook', 'hammer'], k: ['sidekick', 'roundhouse', 'axe'], dp: 'uppercut', dk: 'sweep', rp: 'shoulder', rk: 'flyknee', s1: 'artiglio', s2: 'meteore', supName: 'Eclissi', win: 'braccia', lancio: 'giu',
    bio: 'Aspetta in fondo al torneo. Ha già visto come finisce.' },
  { id: 'zaira', name: 'Zaira', title: 'La Domatrice', elem: 'bestia', style: 'belva', build: B(96, 57, 69, 0.88, 14, 16), hp: 960, speed: 4.4, power: 1.14, jump: 15.8,
    p: ['backfist', 'elbow', 'palm'], k: ['sidekick', 'lowkick', 'axe'], dp: 'flipkick', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'lupo', s2: 'falco', supName: 'Il Branco', win: 'braccia', lancio: 'avanti',
    bio: 'Il lupo morde, il falco piomba. Lei sorride e basta.' },
  { id: 'fosco', name: 'Fosco', title: 'Il Burattinaio', elem: 'filo', style: 'fili', build: B(101, 60, 74, 0.84, 14, 16.5), hp: 920, speed: 4.0, power: 1.08, jump: 15.2,
    p: ['backfist', 'hook', 'palm'], k: ['frontkick', 'spinheel', 'sidekick'], dp: 'uppercut', dk: 'slide', rp: 'elbow', rk: 'slide', s1: 'fili', s2: 'marionetta', supName: 'Teatro Crudele', win: 'braccia', lancio: 'alto',
    bio: 'Non tocca mai nessuno. Muove le dita, e gli altri si muovono.' },
  { id: 'sahir', name: 'Sahir', title: 'Pugno di Sabbia', elem: 'sabbia', style: 'pugile', build: B(94, 64, 73, 1.12, 19, 16.5), hp: 1010, speed: 4.2, power: 0.98, jump: 14.6,
    p: ['jab', 'cross', 'hook'], k: ['knee', 'lowkick', 'roundhouse'], dp: 'uppercut', dk: 'sweep', rp: 'elbow', rk: 'shoulder', s1: 'pugnosabbia', s2: 'miraggio', supName: 'Tempesta del Deserto', win: 'vince', lancio: 'giu',
    bio: 'Colpisci pure: metà delle volte non era lui.' },
  { id: 'dissa', name: 'Dissa', title: 'Regina del Rumore', elem: 'suono', style: 'rock', build: B(97, 57, 69, 0.9, 14.5, 16.5), hp: 990, speed: 4.5, power: 1.27, jump: 15.6, blade: 'chitarra',
    p: ['risalita', 'fendente', 'mulinello'], k: ['sidekick', 'frontkick', 'roundhouse'], dp: 'risalita', dk: 'slide', rp: 'mulinello', rk: 'flyknee', s1: 'accordo', s2: 'assolo', supName: 'Ultimo Concerto', win: 'vince', lancio: 'dietro',
    bio: 'Tre accordi, zero pietà. Il volume non si abbassa.' },
  { id: 'ora', name: 'Ora', title: 'Custode del Tempo', elem: 'tempo', style: 'orologio', build: B(100, 57, 70, 0.82, 13.5, 16), hp: 930, speed: 4.2, power: 1.17, jump: 15.8,
    p: ['jab', 'backfist', 'palm'], k: ['roundhouse', 'sidekick', 'flipkick'], dp: 'uppercut', dk: 'sweep', rp: 'palm', rk: 'flyknee', s1: 'rallenta', s2: 'riavvolgi', supName: 'Mezzanotte', win: 'braccia', lancio: 'alto',
    bio: 'Sa già che mossa farai. L’hai fatta un attimo fa.' },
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
  lupo: { name: 'Lupo Spirito', cost: 25, clip: 'lancio', desc: 'Un lupo corre a terra, morde e stordisce.' },
  falco: { name: 'Falco Reale', cost: 25, clip: 'scaglia', desc: 'Il falco sale e piomba sull’avversario.' },
  fili: { name: 'Fili', cost: 25, clip: 'artiglio', desc: 'Lega l’avversario, lo solleva e lo sbatte giù.' },
  marionetta: { name: 'Marionetta', cost: 25, clip: 'scaglia', desc: 'Cala un pupazzo che dopo un attimo gira con le lame.' },
  pugnosabbia: { name: 'Pugno del Deserto', cost: 25, clip: 'terremoto', desc: 'Un pugno enorme esce da sotto i piedi dell’altro.' },
  miraggio: { name: 'Miraggio', cost: 25, clip: 'balzo', desc: 'Salta indietro e lascia una copia che esplode.' },
  accordo: { name: 'Accordo Finale', cost: 25, clip: 'mulinello', desc: 'Un’onda sonora che cresce mentre avanza.' },
  assolo: { name: 'Assolo', cost: 25, clip: 'alcielo', desc: 'Tre scoppi di suono attorno a sé.' },
  rallenta: { name: 'Lancetta', cost: 25, clip: 'lancio', desc: 'Chi viene toccato si muove a rallentatore.' },
  riavvolgi: { name: 'Riavvolgi', cost: 30, clip: 'balzo', desc: 'Torna indietro: recupera la vita persa da poco.' },
  raffica: { name: 'Raffica', cost: 25, clip: 'pugnodrago', desc: 'Una scarica di colpi ravvicinati.' },
  pestata: { name: 'Schianto', cost: 25, clip: 'terremoto', desc: 'Salta addosso all’avversario e schianta a terra.' },
  sfera: { name: 'Sfera', cost: 25, clip: 'lancio', desc: 'Un globo di energia lanciato dritto.' },
  scia: { name: 'Scia', cost: 25, clip: 'shoulder', desc: 'Attraversa l’avversario e lo colpisce alle spalle.' },
  muro: { name: 'Barriera', cost: 25, clip: 'carica', desc: 'Un muro di energia che ferma tutto e respinge.' },
  getta: { name: 'Lancio', cost: 0, clip: 'scaglia', desc: '' },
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
  zaira: { len: 184, hits: [[52, 34], [66, 34], [80, 34], [94, 34], [138, 210]], clips: [[0, 'alcielo']] },
  fosco: { len: 186, hits: [[48, 26], [62, 26], [76, 26], [90, 26], [104, 26], [142, 210]], clips: [[0, 'alcielo'], [124, 'artiglio']], float: [30, 142, 120] },
  sahir: { len: 178, hits: [[44, 24], [56, 24], [68, 24], [80, 24], [92, 24], [134, 210]], clips: [[0, 'terremoto'], [36, 'alcielo'], [116, 'pugnodrago']], hide: [40, 112] },
  dissa: { len: 184, hits: [[44, 30], [58, 30], [72, 30], [86, 30], [100, 30], [138, 190]], clips: [[0, 'alcielo'], [124, 'mulinello']] },
  ora: { len: 188, hits: [[60, 22], [72, 22], [84, 22], [96, 22], [108, 22], [146, 230]], clips: [[0, 'alcielo'], [132, 'palm']], float: [30, 146, 90] },
  azrak: { len: 190, hits: [[60, 26], [74, 26], [88, 26], [102, 26], [116, 26], [146, 210]], clips: [[0, 'alcielo'], [132, 'terremoto']], float: [40, 146, 150] },
};

/** di chi è la suprema: i lottatori creati la prendono da un altro */
export const supDi = (d: FighterDef): FighterId => d.sup ?? d.id;
export const nomeAb = (d: FighterDef, a: AbilityId) => d.nomi?.[a] ?? ABILITY[a].name;

// ------------------------------------------------------------------ secondo stile
type Stile2 = [nome: string, primo: string, posa: Style, p: FighterDef['p'], k: FighterDef['k'], extra: [MoveId, MoveId, MoveId, MoveId], s1: AbilityId, s2: AbilityId, nuova: string, senzaArma?: boolean];
/** Ogni lottatore ha un'altra scuola: altra guardia, altri colpi e una tecnica nuova al posto di una delle sue. */
const STILI: Record<FighterId, Stile2> = {
  kael: ['Tigre', 'Drago', 'selva', ['hook', 'backfist', 'hammer'], ['lowkick', 'knee', 'axe'], ['uppercut', 'sweep', 'palm', 'flyknee'], 'raffica', 'fenice', 'Cento Artigli'],
  nyx: ['Fantasma', 'Ombra', 'cyber', ['backfist', 'jab', 'palm'], ['spinheel', 'lowkick', 'axe'], ['uppercut', 'sweep', 'elbow', 'flyknee'], 'scia', 'kunai', 'Taglio Muto'],
  boro: ['Valanga', 'Montagna', 'campione', ['elbow', 'cross', 'hammer'], ['knee', 'lowkick', 'axe'], ['uppercut', 'slide', 'shoulder', 'flyknee'], 'pestata', 'pietra', 'Valanga'],
  vesna: ['Tormenta', 'Regina', 'onda', ['jab', 'backfist', 'uppercut'], ['lowkick', 'sidekick', 'flipkick'], ['flipkick', 'slide', 'palm', 'flyknee'], 'lance', 'muro', 'Muro di Brina'],
  volt: ['Dinamo', 'Temporale', 'striker', ['cross', 'hook', 'uppercut'], ['sidekick', 'knee', 'roundhouse'], ['uppercut', 'sweep', 'elbow', 'flyknee'], 'sfera', 'fulmineo', 'Fulmine Globulare'],
  oryn: ['Uragano', 'Brezza', 'onda', ['jab', 'hook', 'hammer'], ['lowkick', 'spinheel', 'axe'], ['flipkick', 'sweep', 'palm', 'flyknee'], 'tornado', 'scia', 'Passo del Vento'],
  mirta: ['Rovo', 'Liana', 'ombra', ['jab', 'hook', 'palm'], ['frontkick', 'roundhouse', 'spinheel'], ['uppercut', 'slide', 'elbow', 'flyknee'], 'liana', 'muro', 'Siepe di Spine'],
  kenji: ['Mani Nude', 'Katana', 'striker', ['jab', 'elbow', 'palm'], ['knee', 'lowkick', 'sidekick'], ['uppercut', 'sweep', 'elbow', 'flyknee'], 'raffica', 'iai', 'Dieci Lune', true],
  marea: ['Abisso', 'Danza', 'dama', ['cross', 'jab', 'hammer'], ['lowkick', 'sidekick', 'axe'], ['uppercut', 'sweep', 'palm', 'flyknee'], 'sfera', 'bolla', 'Sfera Abissale'],
  toro: ['Volo', 'Arena', 'selva', ['hook', 'elbow', 'hammer'], ['frontkick', 'roundhouse', 'flipkick'], ['flipkick', 'sweep', 'shoulder', 'flyknee'], 'presa', 'pestata', 'Tuffo d’Oro'],
  azrak: ['Tiranno', 'Re', 'gigante', ['hook', 'backfist', 'palm'], ['frontkick', 'axe', 'spinheel'], ['uppercut', 'slide', 'palm', 'shoulder'], 'artiglio', 'pestata', 'Caduta del Re'],
  zaira: ['Predatrice', 'Branco', 'selva', ['hook', 'jab', 'flipkick'], ['lowkick', 'roundhouse', 'spinheel'], ['uppercut', 'slide', 'elbow', 'flyknee'], 'lupo', 'raffica', 'Zanne'],
  fosco: ['Spettro', 'Teatro', 'dama', ['jab', 'elbow', 'backfist'], ['sidekick', 'lowkick', 'axe'], ['flipkick', 'sweep', 'palm', 'flyknee'], 'fili', 'scia', 'Filo Tagliente'],
  sahir: ['Duna', 'Pugile', 'gigante', ['elbow', 'hook', 'hammer'], ['frontkick', 'sidekick', 'axe'], ['uppercut', 'slide', 'shoulder', 'flyknee'], 'raffica', 'miraggio', 'Mille Granelli'],
  dissa: ['Pogo', 'Chitarra', 'cyber', ['cross', 'elbow', 'uppercut'], ['spinheel', 'knee', 'axe'], ['uppercut', 'sweep', 'elbow', 'shoulder'], 'accordo', 'pestata', 'Salto dal Palco', true],
  ora: ['Pendolo', 'Lancetta', 'monaco', ['elbow', 'cross', 'hammer'], ['frontkick', 'spinheel', 'axe'], ['flipkick', 'slide', 'elbow', 'flyknee'], 'rallenta', 'scia', 'Secondo Rubato'],
};
/** ritocchi trovati facendo combattere tutti contro tutti */
const FORZA2: Partial<Record<FighterId, number>> = { toro: 1.44, dissa: 0.94, nyx: 1.15, kael: 1.11, volt: 1.07, vesna: 0.92, mirta: 0.88, azrak: 0.86, zaira: 0.98, boro: 0.98, ora: 0.86, fosco: 1.05 };
export const nomeStile = (id: FighterId, st: number) => STILI[id][st ? 0 : 1];

// ------------------------------------------------------------------ lottatore creato
/** Tutto quello che serve per ricostruirlo: si salva e viaggia in rete così. */
export interface Creato { n: string; c: FighterId; tinte: string[]; g: Style; p: FighterId; k: FighterId; s1: AbilityId; s2: AbilityId; sup: FighterId; l: Lancio }
export const POSE: Style[] = ['striker', 'ronin', 'ombra', 'selva', 'gigante', 'campione', 'dama', 'onda', 'cyber', 'monaco', 're', 'belva', 'fili', 'pugile', 'rock', 'orologio'];
/** Chi combatte: lottatore, colore, stile, oppure uno creato. */
export interface Chi { id: FighterId; sk: number; st?: 0 | 1; cr?: Creato }
const TINTA = /^#[0-9a-f]{6}$/i;
/** accetta solo un lottatore creato ben fatto (può arrivare dalla rete o da una memoria vecchia) */
export function creatoBuono(v: unknown): Creato | undefined {
  const c = v as Creato, id = (x: unknown) => FIGHTERS.some((f) => f.id === x), ab = (x: unknown): boolean => typeof x === 'string' && x !== 'getta' && Object.hasOwn(ABILITY, x);
  if (!c || typeof c !== 'object' || typeof c.n !== 'string' || !id(c.c) || !id(c.p) || !id(c.k) || !id(c.sup) || !ab(c.s1) || !ab(c.s2) || c.s1 === c.s2 || !POSE.includes(c.g)) return undefined;
  if (!Array.isArray(c.tinte) || c.tinte.length !== 7 || !c.tinte.every((t) => typeof t === 'string' && TINTA.test(t)) || !['avanti', 'dietro', 'giu', 'alto'].includes(c.l)) return undefined;
  return { n: pulito(c.n, 10) || 'Senza nome', c: c.c, tinte: [...c.tinte], g: c.g, p: c.p, k: c.k, s1: c.s1, s2: c.s2, sup: c.sup, l: c.l };
}
/** nomi scritti da persone: solo lettere, numeri e spazi, così non possono diventare codice della pagina */
export const pulito = (s: string, n: number) => s.normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/'/g, '’').trim().slice(0, n);
export function chiBuono(v: unknown): Chi | null {
  const c = v as Chi; if (!c || typeof c !== 'object' || !FIGHTERS.some((f) => f.id === c.id)) return null;
  const cr = c.cr ? creatoBuono(c.cr) : undefined; if (c.cr && (!cr || cr.c !== c.id)) return null;
  return { id: c.id, sk: [0, 1, 2].includes(c.sk) ? c.sk : 0, st: c.st === 1 ? 1 : 0, cr };
}
/** la scheda completa di chi combatte */
export function defDi(q: Chi): FighterDef {
  const d = defOf(q.id);
  if (q.cr) {
    const c = q.cr, P = defOf(c.p), K = defOf(c.k), S = defOf(c.sup);
    return { ...d, name: c.n, title: 'Creato da te', elem: S.elem, style: c.g, p: P.p, dp: P.dp, rp: P.rp, blade: P.blade, k: K.k, dk: K.dk, rk: K.rk, s1: c.s1, s2: c.s2, supName: S.supName, sup: c.sup, hp: Math.min(1100, d.hp), power: d.boss ? 1 : Math.min(1.04, d.power), boss: false, lancio: c.l, bio: 'Nato in palestra, cresciuto nell’arena.', creato: true };
  }
  if (!q.st) return { ...d, stile: STILI[q.id][1] };
  const [nome, , posa, p, k, [dp, dk, rp, rk], s1, s2, nuova, senza] = STILI[q.id], x = s1 === d.s1 ? s2 : s1;
  return { ...d, stile: nome, power: d.power * (FORZA2[q.id] ?? 1), style: posa, p, k, dp, dk, rp, rk, s1, s2, nomi: { [x]: nuova }, blade: senza ? undefined : d.blade };
}

// ------------------------------------------------------------------ colpo finale
/** Il finale di ognuno: pose, colpi e spostamenti. Lo si fa con la Furia quando l'altro barcolla. */
export type Mossa = 'vicino' | 'lontano' | 'dietro' | 'alza' | 'salta' | 'giu' | 'corri';
export interface FinDef { nome: string; len: number; clips: [number, ClipId][]; mosse: [number, Mossa][]; colpi: number[] }
export const FINALI: Record<FighterId, FinDef> = {
  kael: { nome: 'Ultima Fiamma', len: 122, clips: [[0, 'carica'], [44, 'uppercut'], [80, 'hammer']], mosse: [[2, 'vicino'], [54, 'alza'], [72, 'salta'], [92, 'giu']], colpi: [56, 100] },
  nyx: { nome: 'Nessun Testimone', len: 118, clips: [[0, 'ombra'], [30, 'fendente'], [50, 'backfist'], [84, 'braccia']], mosse: [[14, 'dietro'], [44, 'dietro'], [66, 'dietro'], [80, 'lontano']], colpi: [36, 54, 72, 96] },
  boro: { nome: 'Lapide', len: 128, clips: [[0, 'afferra'], [26, 'solleva'], [66, 'hammer']], mosse: [[2, 'vicino'], [26, 'alza'], [60, 'salta'], [84, 'giu']], colpi: [92] },
  vesna: { nome: 'Statua di Ghiaccio', len: 128, clips: [[0, 'alcielo'], [70, 'deflette']], mosse: [[2, 'lontano']], colpi: [40, 96] },
  volt: { nome: 'Mille Volt', len: 122, clips: [[0, 'afferra'], [30, 'alcielo']], mosse: [[2, 'vicino'], [26, 'alza']], colpi: [40, 54, 68, 98] },
  oryn: { nome: 'Fine del Respiro', len: 120, clips: [[0, 'carica'], [58, 'palm']], mosse: [[2, 'vicino']], colpi: [73, 96] },
  mirta: { nome: 'Pasto della Giungla', len: 126, clips: [[0, 'terremoto'], [60, 'alcielo']], mosse: [[2, 'lontano'], [40, 'alza'], [92, 'giu']], colpi: [44, 62, 100] },
  kenji: { nome: 'Un Solo Taglio', len: 124, clips: [[0, 'accucciato'], [46, 'mulinello'], [70, 'braccia']], mosse: [[2, 'lontano'], [52, 'corri']], colpi: [96] },
  marea: { nome: 'Fondo del Mare', len: 126, clips: [[0, 'alcielo'], [80, 'hammer']], mosse: [[2, 'lontano'], [24, 'alza'], [92, 'giu']], colpi: [38, 56, 100] },
  toro: { nome: 'El Final', len: 130, clips: [[0, 'afferra'], [26, 'solleva'], [62, 'hammer']], mosse: [[2, 'vicino'], [26, 'alza'], [58, 'salta'], [88, 'giu']], colpi: [96] },
  azrak: { nome: 'Inghiottito', len: 130, clips: [[0, 'artiglio'], [60, 'alcielo']], mosse: [[2, 'lontano'], [30, 'alza']], colpi: [48, 66, 102] },
  zaira: { nome: 'Ora di Cena', len: 124, clips: [[0, 'lancio'], [50, 'alcielo'], [84, 'braccia']], mosse: [[2, 'lontano']], colpi: [40, 54, 68, 98] },
  fosco: { nome: 'Sipario', len: 126, clips: [[0, 'alcielo'], [70, 'artiglio']], mosse: [[2, 'lontano'], [16, 'alza'], [90, 'giu']], colpi: [40, 58, 98] },
  sahir: { nome: 'Sepolto', len: 124, clips: [[0, 'jab'], [16, 'cross'], [32, 'hook'], [52, 'terremoto']], mosse: [[2, 'vicino']], colpi: [9, 27, 45, 94] },
  dissa: { nome: 'Bis!', len: 126, clips: [[0, 'alcielo'], [62, 'mulinello']], mosse: [[2, 'lontano'], [66, 'corri']], colpi: [36, 50, 80, 98] },
  ora: { nome: 'Tempo Scaduto', len: 128, clips: [[0, 'alcielo'], [80, 'palm']], mosse: [[2, 'lontano'], [76, 'vicino']], colpi: [40, 58, 98] },
};
