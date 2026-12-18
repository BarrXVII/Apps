// Profilo del giocatore, salvato in localStorage.
import type { PackId } from './packs';

export interface OwnedHero {
  stars: number;
  /** copie raccolte verso la prossima stella */
  copies: number;
  skins: string[];
  skin: string;
}

export interface Profile {
  v: 1;
  coins: number;
  heroes: Record<string, OwnedHero>;
  team: string[];
  pity: number;
  packsOpened: number;
  bestFloor: number;
  /** ultimo piano boss sconfitto: si può ripartire dal successivo */
  checkpoint: number;
  freePacks: PackId[];
  lastDaily: string;
  runs: number;
  kills: number;
  sound: boolean;
}

const KEY = 'cripta-profilo-v1';

export function newProfile(): Profile {
  return {
    v: 1,
    coins: 150,
    heroes: {},
    team: [],
    pity: 0,
    packsOpened: 0,
    bestFloor: 0,
    checkpoint: 0,
    freePacks: ['benvenuto'],
    lastDaily: '',
    runs: 0,
    kills: 0,
    sound: true,
  };
}

export function loadProfile(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Profile {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return newProfile();
    const data = JSON.parse(raw) as Partial<Profile>;
    const base = newProfile();
    const p: Profile = { ...base, ...data, v: 1 };
    if (typeof p.coins !== 'number' || !isFinite(p.coins)) p.coins = base.coins;
    p.heroes = p.heroes && typeof p.heroes === 'object' ? p.heroes : {};
    p.team = Array.isArray(p.team) ? p.team.filter((id) => p.heroes[id]) : [];
    p.freePacks = Array.isArray(p.freePacks) ? p.freePacks : [];
    return p;
  } catch {
    return newProfile();
  }
}

export function saveProfile(p: Profile, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(KEY, JSON.stringify(p));
  } catch {
    /* spazio pieno o modalità privata: si continua senza salvare */
  }
}

export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Dà la busta di bronzo gratuita del giorno, se non è già stata data. */
export function claimDaily(p: Profile, now = new Date()): boolean {
  const t = today(now);
  if (p.lastDaily === t) return false;
  if (Object.keys(p.heroes).length === 0) return false; // prima la busta di benvenuto
  p.lastDaily = t;
  p.freePacks.push('bronzo');
  return true;
}

/** Riempie la squadra con gli eroi posseduti se ha meno di 3 membri. */
export function fixTeam(p: Profile): void {
  p.team = p.team.filter((id, i) => p.heroes[id] && p.team.indexOf(id) === i).slice(0, 3);
  for (const id of Object.keys(p.heroes)) {
    if (p.team.length >= 3) break;
    if (!p.team.includes(id)) p.team.push(id);
  }
}
