// Le 7 doti dei sopravvissuti (scala 1-10), i talenti unici e la generazione dei personaggi.

import type { Look, HeadGear, HairStyle, Body, Posture } from '../art/characters';
import { pick, randInt, type RNG } from '../core/util';

export const STAT_KEYS = ['FOR', 'PER', 'RES', 'CAR', 'INT', 'AGI', 'SOR'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

export const STAT_INFO: Record<StatKey, { name: string; desc: string; col: string }> = {
  FOR: { name: 'Forza', desc: 'Danni corpo a corpo, peso trasportabile, velocità di costruzione.', col: '#e0603a' },
  PER: { name: 'Percezione', desc: 'Mira e gittata delle armi da fuoco, colpi critici, trovare oggetti.', col: '#e8c040' },
  RES: { name: 'Resistenza', desc: 'Punti vita, fame e sete più lente, resistenza al contagio.', col: '#7ab84a' },
  CAR: { name: 'Carisma', desc: 'Reclutare sopravvissuti, prezzi dei mercanti, morale dell\'avamposto, compagni al seguito.', col: '#e070b0' },
  INT: { name: 'Intelligenza', desc: 'Esperienza guadagnata, cure, officina, ricerca.', col: '#4aa8e8' },
  AGI: { name: 'Agilità', desc: 'Velocità di movimento, cadenza di tiro, ricarica e schivata.', col: '#4ae0c0' },
  SOR: { name: 'Sorte', desc: 'Bottino migliore e colpi critici.', col: '#b080ff' },
};

export type Job = 'nessuno' | 'esploratore' | 'guardia' | 'contadino' | 'medico' | 'meccanico' | 'mercante' | 'ricercatore';

export const JOB_INFO: Record<Job, { name: string; stats: StatKey[]; desc: string; needs?: string }> = {
  nessuno: { name: 'Riposo', stats: [], desc: 'Gira per l\'avamposto. Il morale sale un po\'.' },
  esploratore: { name: 'Esploratore', stats: ['PER', 'SOR'], desc: 'Esce di giorno e torna con materiali. Può ferirsi.' },
  guardia: { name: 'Guardia', stats: ['PER', 'AGI'], desc: 'Di notte difende l\'avamposto dalle incursioni.' },
  contadino: { name: 'Contadino', stats: ['RES', 'INT'], desc: 'Produce cibo con gli orti e acqua dal pozzo.', needs: 'orto' },
  medico: { name: 'Medico', stats: ['INT', 'PER'], desc: 'Cura i feriti e prepara medicine.', needs: 'infermeria' },
  meccanico: { name: 'Meccanico', stats: ['INT', 'FOR'], desc: 'Produce rottami lavorati, metallo e munizioni.', needs: 'officina' },
  mercante: { name: 'Commerciante', stats: ['CAR', 'SOR'], desc: 'Commercia con le carovane: porta bossoli.', needs: 'emporio' },
  ricercatore: { name: 'Ricercatore', stats: ['INT', 'INT'], desc: 'Studia il segnale nel laboratorio.', needs: 'laboratorio' },
};

export type PerkId =
  | 'manoferma' | 'cuoco' | 'ingegnere' | 'medicocampo' | 'ladro' | 'corridore' | 'diplomatico' | 'bruto'
  | 'cecchino' | 'sentinella' | 'pollice' | 'fortunato' | 'tenace' | 'falegname' | 'artificiere' | 'leader'
  | 'scavenger' | 'silenzioso' | 'barbiere' | 'contrabbandiere' | 'veterano' | 'insonne' | 'superstite';

export const PERKS: Record<PerkId, { name: string; desc: string }> = {
  manoferma: { name: 'Mano ferma', desc: '+25% precisione con le armi da fuoco.' },
  cuoco: { name: 'Cuoco di trincea', desc: 'Il cibo prodotto all\'avamposto aumenta del 30%.' },
  ingegnere: { name: 'Ingegnere', desc: 'Le torrette sparano il 30% più forte.' },
  medicocampo: { name: 'Medico da campo', desc: 'Cura doppia con bende e medikit; i feriti guariscono prima.' },
  ladro: { name: 'Mani lunghe', desc: '+40% materiali trovati nei contenitori.' },
  corridore: { name: 'Corridore', desc: '+15% velocità di movimento.' },
  diplomatico: { name: 'Diplomatico', desc: 'Prezzi dei mercanti migliori del 20%.' },
  bruto: { name: 'Bruto', desc: '+40% danni corpo a corpo, spinge via i nemici.' },
  cecchino: { name: 'Occhio di falco', desc: '+30% gittata e colpi critici più frequenti.' },
  sentinella: { name: 'Sentinella', desc: 'Come guardia vale il doppio.' },
  pollice: { name: 'Pollice verde', desc: 'Come contadino produce il 50% in più.' },
  fortunato: { name: 'Nato con la camicia', desc: 'Il 10% dei colpi subiti viene schivato.' },
  tenace: { name: 'Tenace', desc: '+30% punti vita.' },
  falegname: { name: 'Falegname', desc: 'Le strutture costano il 20% di legno in meno.' },
  artificiere: { name: 'Artificiere', desc: 'Esplosivi più forti, meccanico più rapido.' },
  leader: { name: 'Leader nato', desc: 'Il morale dell\'avamposto sale di 10.' },
  scavenger: { name: 'Frugatore', desc: 'Come esploratore trova il 50% in più.' },
  silenzioso: { name: 'Passo felpato', desc: 'I nemici ti notano più tardi.' },
  barbiere: { name: 'Chiacchierone', desc: 'Il morale dei compagni di casa sale.' },
  contrabbandiere: { name: 'Contrabbandiere', desc: 'Come commerciante porta il doppio dei bossoli.' },
  veterano: { name: 'Veterano', desc: '+15% danni con tutte le armi.' },
  insonne: { name: 'Insonne', desc: 'Lavora anche di notte: produzione +20%.' },
  superstite: { name: 'Superstite', desc: 'Una volta al giorno resta in piedi con 1 PV invece di cadere.' },
};

export interface Survivor {
  id: string;
  name: string;
  look: Look;
  stats: Stats;
  perk: PerkId;
  level: number;
  xp: number;
  job: Job;
  hp: number;
  injured: number; // giorni di convalescenza
  weapon: string;
  bio: string;
  unique?: string; // personaggio della storia
  squad: boolean;
  traitor?: boolean;
  exiled?: boolean;
}

export const FIRST_M = ['Marco', 'Luca', 'Dario', 'Bruno', 'Enzo', 'Ivan', 'Tito', 'Gigi', 'Rocco', 'Sandro', 'Nino', 'Aldo', 'Ugo', 'Remo', 'Piero', 'Franco', 'Mirko', 'Teo', 'Gianni', 'Oscar'];
export const FIRST_F = ['Giulia', 'Anna', 'Sofia', 'Rita', 'Nadia', 'Elsa', 'Irene', 'Lara', 'Bea', 'Greta', 'Ines', 'Olga', 'Silvia', 'Tina', 'Vera', 'Wanda', 'Zoe', 'Dora', 'Livia', 'Mara'];
export const NICK = ['il Rosso', 'Due Dita', 'la Volpe', 'Scheggia', 'il Muto', 'Fiammetta', 'Bullone', 'la Talpa', 'Ferro', 'Lampo', 'Ruggine', 'Gufo', 'Ragno', 'Sorcio', 'Trivella'];

const SKINS = ['#f0c8a0', '#e0b088', '#c8946a', '#a87450', '#8a5a3a', '#f4d4b4', '#6e4a30'];
const HAIRS = ['#2a1e16', '#4a3020', '#7a5030', '#c89850', '#d8d0c0', '#8a2a1a', '#1a1a1e', '#6a6a6a'];
const SHIRTS = ['#5a6a3a', '#3f5a7a', '#7a3a3a', '#6a5a4a', '#4a4a52', '#8a7a5a', '#2f4a4a', '#7a5a2a', '#5a3a5a', '#3a4a3a'];
const PANTS = ['#3a3a42', '#2e3a4a', '#4a3e2e', '#3e4630', '#2a2a2e', '#5a4a3a'];
const GEARS: HeadGear[] = ['none', 'none', 'cap', 'beanie', 'bandana', 'helmet', 'cowboy', 'hood', 'hardhat', 'goggles', 'beret'];
const HAIRSTYLES: HairStyle[] = ['short', 'short', 'long', 'bald', 'mohawk', 'bun', 'curly'];

export function randomLook(r: RNG, female = r() < 0.5): Look {
  const gear = pick(r, GEARS);
  return {
    skin: pick(r, SKINS),
    hair: pick(r, HAIRS),
    hairStyle: female ? pick(r, ['long', 'bun', 'curly', 'short'] as HairStyle[]) : pick(r, HAIRSTYLES),
    gear,
    gearCol: pick(r, ['#5a6340', '#3a3a42', '#7a3a2a', '#2f4a6a', '#8a7a4a', '#d8b02a', '#4a5a3a']),
    shirt: pick(r, SHIRTS),
    pants: pick(r, PANTS),
    vest: r() < 0.35 ? pick(r, ['#4a5234', '#3a3a3e', '#5a4a30']) : undefined,
    beard: !female && r() < 0.3,
    scarf: r() < 0.2 ? pick(r, ['#8a2a2a', '#d8c070', '#3a6a8a']) : undefined,
    seed: Math.floor(r() * 1000),
    body: pick(r, ['normal', 'normal', 'slim', 'skinny', 'big', 'fat'] as Body[]),
    height: Math.floor(r() * 4) - 2,
    posture: pick(r, ['normal', 'normal', 'upright', 'slouch', 'lean'] as Posture[]),
  };
}

/** Doti casuali: chi è forte in una cosa è più debole in un'altra (totale fisso). */
export function rollStats(r: RNG, total = 28): Stats {
  const s: Stats = { FOR: 1, PER: 1, RES: 1, CAR: 1, INT: 1, AGI: 1, SOR: 1 };
  let left = total - 7;
  // due specialità marcate
  const spec = [...STAT_KEYS].sort(() => r() - 0.5).slice(0, 2);
  for (const k of spec) { const add = Math.min(left, randInt(r, 3, 6)); s[k] += add; left -= add; }
  while (left > 0) {
    const k = pick(r, STAT_KEYS);
    if (s[k] < 10) { s[k]++; left--; }
  }
  return s;
}

export function statTotal(s: Stats) { return STAT_KEYS.reduce((a, k) => a + s[k], 0); }

export const WEAPONS_START = ['bat', 'pipe', 'pistol', 'machete'];

let uid = 1;
export function newSurvivor(r: RNG, opts: Partial<Survivor> = {}): Survivor {
  const female = r() < 0.5;
  const name = `${pick(r, female ? FIRST_F : FIRST_M)}${r() < 0.4 ? ' ' + pick(r, NICK) : ''}`;
  const stats = opts.stats ?? rollStats(r, randInt(r, 26, 31));
  const perkIds = Object.keys(PERKS) as PerkId[];
  const s: Survivor = {
    id: 's' + Date.now().toString(36) + (uid++),
    name,
    look: randomLook(r, female),
    stats,
    perk: pick(r, perkIds),
    level: 1,
    xp: 0,
    job: 'nessuno',
    hp: 0,
    injured: 0,
    weapon: pick(r, WEAPONS_START),
    bio: pick(r, BIOS),
    squad: false,
    ...opts,
  };
  s.hp = maxHpOf(s.stats, s.perk, s.level);
  return s;
}

export function maxHpOf(st: Stats, perk: PerkId | null, level: number) {
  return Math.round((70 + st.RES * 9 + level * 6) * (perk === 'tenace' ? 1.3 : 1));
}

/** Efficienza di un sopravvissuto nel suo lavoro (circa 0.4 – 2.2). */
export function jobPower(s: Survivor): number {
  const info = JOB_INFO[s.job];
  if (!info.stats.length) return 0;
  const avg = info.stats.reduce((a, k) => a + s.stats[k], 0) / info.stats.length;
  let p = 0.3 + avg / 6 + (s.level - 1) * 0.06;
  if (s.perk === 'sentinella' && s.job === 'guardia') p *= 2;
  if (s.perk === 'pollice' && s.job === 'contadino') p *= 1.5;
  if (s.perk === 'scavenger' && s.job === 'esploratore') p *= 1.5;
  if (s.perk === 'contrabbandiere' && s.job === 'mercante') p *= 2;
  if (s.perk === 'insonne') p *= 1.2;
  if (s.injured > 0) p *= 0.3;
  return p;
}

export const xpToNext = (lvl: number) => 60 + lvl * lvl * 25;

const BIOS = [
  'Faceva il postino. Conosce ogni strada della zona.',
  'Ex cuoca di un autogrill. Non spreca niente.',
  'Studiava ingegneria quando è finito il mondo.',
  'Guardia giurata. Dice di non aver mai sparato.',
  'Ha vissuto tre mesi su un tetto, con la pioggia come acqua.',
  'Elettricista. Gli piace far funzionare le cose rotte.',
  'Allevava api. Parla poco e osserva tutto.',
  'Ex pugile dilettante. Ha ancora il naso storto.',
  'Infermiera del pronto soccorso. Ha visto il primo morso.',
  'Camionista: sa guidare qualsiasi cosa con le ruote.',
  'Era un ladro d\'appartamenti. Ora apre le porte per tutti.',
  'Bibliotecaria. Ha salvato un sacco di libri utili.',
  'Contadino di montagna. Sa far crescere le patate sui sassi.',
  'Faceva il DJ. Odia il silenzio.',
  'Militare di leva, scappato dalla base quando è caduta.',
];
