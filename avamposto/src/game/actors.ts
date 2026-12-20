// Attori: giocatore, compagni, sopravvissuti dell'avamposto, zombie e umani ostili.

import type { Look, ModelName } from '../art/characters';
import type { Survivor } from './stats';

export type Team = 'player' | 'ally' | 'zombie' | 'hostile' | 'neutral';

export interface EnemyDef {
  name: string;
  team: Team;
  hp: number;
  speed: number;
  dmg: number;
  weapon: string; // id arma (anche per i nemici: 'claw' = artigli)
  armor: number; // riduzione danni da arma da fuoco 0..1
  scale: number;
  xp: number;
  loot: string;
  look: Look;
  sight: number;
  boss?: boolean;
  special?: 'explode' | 'scream' | 'charge' | 'summon' | 'song';
}

const Z = (skin: string, shirt: string, pants: string, extra: Partial<Look> = {}): Look => ({
  skin, hair: '#3a3020', hairStyle: 'short', gear: 'none', gearCol: '#000', shirt, pants, zombie: true, blood: 0.6, ...extra,
});

export const ENEMIES: Record<string, EnemyDef> = {
  vagante: { name: 'Vagante', team: 'zombie', hp: 42, speed: 26, dmg: 9, weapon: 'claw', armor: 0, scale: 1, xp: 8, loot: 'zombie', sight: 120, look: Z('#8fa86a', '#5a6a7a', '#3a3a42') },
  corridore: { name: 'Corridore', team: 'zombie', hp: 30, speed: 64, dmg: 7, weapon: 'claw', armor: 0, scale: 1, xp: 11, loot: 'zombie', sight: 150, look: Z('#a0b878', '#8a3a3a', '#2e3a4a', { hairStyle: 'long', hair: '#6a3a1a', body: 'slim' , outfit: 'sportivo' }) },
  gonfio: { name: 'Gonfio', team: 'zombie', hp: 95, speed: 18, dmg: 14, weapon: 'claw', armor: 0, scale: 1.15, xp: 18, loot: 'zombie', sight: 100, special: 'explode', look: Z('#a8b86a', '#c8c0a0', '#4a3e2e', { body: 'fat', hairStyle: 'bald' , outfit: 'civile' }) },
  urlatore: { name: 'Urlatrice', team: 'zombie', hp: 38, speed: 34, dmg: 8, weapon: 'claw', armor: 0, scale: 1, xp: 16, loot: 'zombie', sight: 170, special: 'scream', look: Z('#b8c890', '#d8d0e0', '#5a3a5a', { hairStyle: 'long', hair: '#d8d0c0', body: 'slim' , outfit: 'vestito' }) },
  corazzato: { name: 'Celerino', team: 'zombie', hp: 120, speed: 24, dmg: 12, weapon: 'claw', armor: 0.45, scale: 1.05, xp: 22, loot: 'umano', sight: 120, look: Z('#8fa86a', '#2a2e36', '#2a2a2e', { gear: 'riot', gearCol: '#2a2e36', vest: '#1e2228' , outfit: 'celere' }) },
  soldato_z: { name: 'Soldato caduto', team: 'zombie', hp: 70, speed: 30, dmg: 11, weapon: 'claw', armor: 0.25, scale: 1, xp: 15, loot: 'umano', sight: 130, look: Z('#90a870', '#5a6340', '#3e4630', { gear: 'helmet', gearCol: '#4a5234', vest: '#3e4630' , outfit: 'soldato' }) },
  bruto: { name: 'Bruto', team: 'zombie', hp: 700, speed: 30, dmg: 34, weapon: 'claw', armor: 0.2, scale: 2.1, xp: 160, loot: 'militare', sight: 160, boss: true, special: 'charge', look: Z('#7a8a6a', '#4a4a42', '#2a2a2e', { body: 'fat', hairStyle: 'bald', blood: 1 , outfit: 'civile' }) },
  cane: { name: 'Cane infetto', team: 'zombie', hp: 26, speed: 78, dmg: 6, weapon: 'claw', armor: 0, scale: 1, xp: 10, loot: 'zombie', sight: 170, look: Z('#7a5a3a', '#7a5a3a', '#7a5a3a', { model: 'dog' }) },
  bambola: { name: 'Bambola', team: 'zombie', hp: 34, speed: 46, dmg: 10, weapon: 'claw', armor: 0, scale: 1, xp: 20, loot: 'zombie', sight: 140, look: Z('#e8d8d0', '#e8b8c8', '#e8b8c8', { model: 'doll' }) },
  // umani
  predone: { name: 'Corvo', team: 'hostile', hp: 60, speed: 40, dmg: 0, weapon: 'bat', armor: 0, scale: 1, xp: 18, loot: 'umano', sight: 150, look: { skin: '#e0b088', hair: '#1a1a1e', hairStyle: 'mohawk', gear: 'bandana', gearCol: '#1a1a1e', shirt: '#3a3a3e', pants: '#4a3e2e', vest: '#6a4a2a', scarf: '#8a2a2a' , outfit: 'motociclista' } },
  pistolero: { name: 'Corvo pistolero', team: 'hostile', hp: 55, speed: 38, dmg: 0, weapon: 'pistol', armor: 0, scale: 1, xp: 20, loot: 'umano', sight: 190, look: { skin: '#c8946a', hair: '#4a3020', hairStyle: 'short', gear: 'balaclava', gearCol: '#2a2a2e', shirt: '#5a3a2a', pants: '#2a2a2e', vest: '#3a3a3e' , outfit: 'cacciatore' } },
  rasoio: { name: 'Rasoio, Re dei Corvi', team: 'hostile', hp: 520, speed: 44, dmg: 0, weapon: 'shotgun', armor: 0.2, scale: 1.25, xp: 200, loot: 'predoni', sight: 220, boss: true, look: { skin: '#d8a078', hair: '#1a1a1e', hairStyle: 'mohawk', gear: 'crown', gearCol: '#e3c24a', shirt: '#2a2a2e', pants: '#3a2a22', vest: '#8a2a2a', beard: true, scarf: '#1a1a1e' , outfit: 'motociclista' } },
  mercenario: { name: 'Mercenario Ferro', team: 'hostile', hp: 95, speed: 38, dmg: 0, weapon: 'rifle', armor: 0.25, scale: 1, xp: 28, loot: 'umano', sight: 220, look: { skin: '#e0b088', hair: '#2a1e16', hairStyle: 'short', gear: 'helmet', gearCol: '#3a3a42', shirt: '#4a4a52', pants: '#2a2a2e', vest: '#2a2e36' , outfit: 'soldato' } },
  mercenario_pesante: { name: 'Mercenario pesante', team: 'hostile', hp: 170, speed: 30, dmg: 0, weapon: 'smg', armor: 0.4, scale: 1.1, xp: 40, loot: 'umano', sight: 200, look: { skin: '#a87450', hair: '#1a1a1e', hairStyle: 'bald', gear: 'gasmask', gearCol: '#3a3a42', shirt: '#3a3a42', pants: '#2a2a2e', vest: '#1e2228', lens: '#e0302a' , outfit: 'celere' } },
  capitano: { name: 'Capitano Ferro', team: 'hostile', hp: 480, speed: 40, dmg: 0, weapon: 'rifle', armor: 0.35, scale: 1.25, xp: 220, loot: 'militare', sight: 240, boss: true, look: { skin: '#f0c8a0', hair: '#d8d0c0', hairStyle: 'short', gear: 'beret', gearCol: '#2a2e36', shirt: '#3a3a42', pants: '#2a2a2e', vest: '#1e2228', beard: true , outfit: 'soldato' } },
  agente: { name: 'Agente di Aurora', team: 'hostile', hp: 90, speed: 40, dmg: 0, weapon: 'device', armor: 0.3, scale: 1, xp: 34, loot: 'aurora', sight: 220, special: 'song', look: { skin: '#e0b088', hair: '#1a1a1e', hairStyle: 'short', gear: 'gasmask', gearCol: '#e8ecef', shirt: '#e8ecef', pants: '#c8ccd0', vest: '#3ec0e0', lens: '#3ef0c0' , outfit: 'celere' } },
  pastore: { name: 'Il Pastore', team: 'hostile', hp: 900, speed: 36, dmg: 0, weapon: 'device', armor: 0.3, scale: 1.35, xp: 400, loot: 'aurora', sight: 260, boss: true, special: 'summon', look: { skin: '#d8c0a8', hair: '#e8e8e8', hairStyle: 'long', gear: 'hood', gearCol: '#e8ecef', shirt: '#e8ecef', pants: '#c8ccd0', vest: '#3ec0e0' , outfit: 'medico' } },
  // personaggi della storia da salvare
  marta: { name: 'Marta', team: 'neutral', hp: 80, speed: 40, dmg: 0, weapon: 'pistol', armor: 0, scale: 1, xp: 0, loot: '', sight: 0, look: { skin: '#f0c8a0', hair: '#8a2a1a', hairStyle: 'bun', gear: 'nurse', gearCol: '#fff', shirt: '#d8e0e8', pants: '#3f5a7a' , outfit: 'medico' } },
  kira: { name: 'Kira', team: 'neutral', hp: 80, speed: 40, dmg: 0, weapon: 'sniper', armor: 0, scale: 1, xp: 0, loot: '', sight: 0, look: { skin: '#c8946a', hair: '#1a1a1e', hairStyle: 'long', gear: 'goggles', gearCol: '#3a3028', shirt: '#4a5234', pants: '#3a3a42', vest: '#5a4a30' , outfit: 'cacciatore' } },
  rifugiato: { name: 'Sopravvissuto', team: 'neutral', hp: 70, speed: 40, dmg: 0, weapon: 'pipe', armor: 0, scale: 1, xp: 0, loot: '', sight: 0, look: { skin: '#e0b088', hair: '#4a3020', hairStyle: 'short', gear: 'cap', gearCol: '#7a3a2a', shirt: '#6a5a4a', pants: '#3a3a42' , outfit: 'civile' } },
};

// personaggi ricavati dai modelli 3D convertiti in pixel art
const MODEL_OF: Record<string, ModelName> = { vagante: 'zombie', corridore: 'zombie', gonfio: 'zombie', soldato_z: 'zombie', bruto: 'zombie', urlatore: 'nurse', corazzato: 'cop', agente: 'hooded' };
for (const k in MODEL_OF) ENEMIES[k].look.model = MODEL_OF[k];

export interface Actor {
  id: number;
  team: Team;
  kind: string; // 'player', 'survivor', o id di ENEMIES
  name: string;
  x: number; y: number; // pixel, ai piedi
  level: number;
  vx: number; vy: number;
  r: number;
  hp: number; maxHp: number;
  speed: number;
  armor: number;
  look: Look;
  weapon: string;
  mag: number;
  reloadT: number;
  cool: number;
  aim: number; // angolo di mira
  face: 'down' | 'side' | 'up';
  flip: boolean;
  walk: number; // fase della camminata
  moving: boolean;
  hitFlash: number;
  hurtT: number;
  kx: number; ky: number; // spinta
  dead: boolean;
  deadT: number;
  target: number; // id bersaglio
  state: string;
  stateT: number;
  path: { x: number; y: number }[];
  pathT: number;
  homeX: number; homeY: number;
  alert: number; // 0 ignaro, >0 in caccia
  survivor?: Survivor;
  boss?: boolean;
  scale: number;
  tag?: string;
  attackAnim: number; // 0..1 animazione d'attacco
  squash: number; // molla di schiacciamento
  lastHitBy: number;
  buff: number; // potenziamento dal "Canto"
  burn: number;
  special?: string;
  specialT: number;
  stuck: number;
  lastX: number; lastY: number;
  bark?: { text: string; t: number };
  spawnIdx?: number;
  dmg: number;
}

let nextId = 1;
export function newActor(p: Partial<Actor> & { team: Team; kind: string; look: Look; x: number; y: number }): Actor {
  return {
    id: nextId++, name: '', level: 0, vx: 0, vy: 0, r: 5, hp: 100, maxHp: 100, speed: 60, armor: 0, weapon: 'fists', mag: 0, reloadT: 0,
    cool: 0, aim: 0, face: 'down', flip: false, walk: 0, moving: false, hitFlash: 0, hurtT: 0, kx: 0, ky: 0, dead: false, deadT: 0,
    target: 0, state: 'idle', stateT: 0, path: [], pathT: 0, homeX: p.x, homeY: p.y, alert: 0, scale: 1, attackAnim: 0, squash: 0,
    lastHitBy: 0, buff: 0, burn: 0, specialT: 0, stuck: 0, lastX: p.x, lastY: p.y, dmg: 0,
    ...p,
  };
}

/** Gli zombie erano persone: impiegati, operai, detenuti, medici, poliziotti, pompieri, cuochi… */
function zombieOutfit(r: () => number): Partial<Look> {
  const pickc = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const o = pickc(['civile', 'civile', 'civile', 'completo', 'operaio', 'detenuto', 'medico', 'polizia', 'pompiere', 'cuoco', 'sportivo', 'vestito'] as const);
  switch (o) {
    case 'completo': return { outfit: o, shirt: pickc(['#2a2a32', '#3a3a44', '#4a3e34']), pants: '#26262c', shoes: '#1a1614' };
    case 'operaio': return { outfit: o, shirt: '#5a6a7a', pants: '#3a4a5a', vest: pickc(['#e87a2a', '#d8c02a']), gear: r() < 0.6 ? 'hardhat' : 'none', gearCol: pickc(['#d8b02a', '#e8782a', '#e8e8e0']) };
    case 'detenuto': return { outfit: o, shirt: '#e8782a', pants: '#e8782a', hairStyle: 'bald' };
    case 'medico': return { outfit: o, shirt: '#e8e8e0', pants: pickc(['#5a8a8a', '#4a6a8a']), gear: r() < 0.3 ? 'nurse' : 'none', gearCol: '#fff' };
    case 'polizia': return { outfit: o, shirt: '#2f4a6a', pants: '#1e2a3a', gear: 'police', gearCol: '#1e2a3a', shoes: '#141414' };
    case 'pompiere': return { outfit: o, shirt: '#a8884a', pants: '#8a703e', gear: 'hardhat', gearCol: '#b83a2a', shoes: '#1a1614' };
    case 'cuoco': return { outfit: o, shirt: '#ecebe4', pants: '#3a3a3a' };
    case 'sportivo': return { outfit: o, shirt: pickc(['#c83a3a', '#3a7ac8', '#e8e0d0']), pants: '#2a2a32', shoes: '#e8e8e0' };
    case 'vestito': return { outfit: o, shirt: pickc(['#8a3a5a', '#3a5a8a', '#6a6a3a']), hairStyle: 'long', hair: pickc(['#6a3a1a', '#d8b878', '#2a1e16']) };
    default: return { outfit: 'civile', shirt: pickc(['#5a6a7a', '#7a4a3a', '#4a6a4a', '#8a7a5a', '#6a5a7a']), pants: pickc(['#3a3a42', '#2e3a4a', '#4a3e2e']) };
  }
}

export function enemyActor(kind: string, x: number, y: number, level: number): Actor {
  const d = ENEMIES[kind];
  // ogni individuo ha corporatura, altezza e postura sue (i boss restano come disegnati)
  const look: Look = { ...d.look, seed: Math.floor(Math.random() * 60) };
  if (!d.boss) {
    const r = Math.random;
    if (d.team === 'zombie' && !d.look.outfit) Object.assign(look, zombieOutfit(r));
    // chi era infermiere o poliziotto torna col modello giusto
    if (look.model === 'zombie' && look.outfit === 'medico') look.model = 'nurse';
    if (look.model === 'zombie' && look.outfit === 'polizia') look.model = 'cop';
    if (!d.look.body) look.body = (['normal', 'normal', 'slim', 'skinny', 'big', 'fat'] as const)[Math.floor(r() * 6)];
    if (look.height === undefined) look.height = Math.floor(r() * 4) - 2;
    if (!look.posture) look.posture = d.team === 'zombie'
      ? (['hunch', 'hunch', 'slouch', 'lean', 'normal'] as const)[Math.floor(r() * 5)]
      : (['normal', 'upright', 'upright', 'lean'] as const)[Math.floor(r() * 4)];
  }
  return newActor({
    team: d.team, kind, name: d.name, look, x, y, level, hp: d.hp, maxHp: d.hp,
    speed: d.speed * (0.9 + Math.random() * 0.2), armor: d.armor, weapon: d.weapon, scale: d.scale, boss: d.boss, special: d.special,
    r: 5 * d.scale, dmg: d.dmg, mag: 99,
  });
}
