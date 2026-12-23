// Posti segreti e punti panoramici del mondo aperto: dove sono (li mette la mappa), quando si
// scoprono e cosa danno. Solo dati e regole, niente grafica.
import type { Stack } from './items';
import { overworld, type OverworldData, type Panorama, type SecretKind, type SecretSpot } from './overworld';
import type { Profile } from './save';
import { treasureSpots } from './treasure';

/** a quante caselle dal cuore del posto segreto lo si scopre */
export const SECRET_RANGE = 1.3;
/** a quante caselle dalla panchina si scopre il punto panoramico */
export const PANORAMA_RANGE = 2.6;

export interface SecretReward {
  coins: number;
  arma?: string;
  gear?: string;
  items?: Stack[];
  /** due righe di storia trovate sul posto */
  lore: string;
}

export const SECRET_REWARDS: Record<string, SecretReward> = {
  'grotta-cascata': { coins: 260, arma: 'lama-cascata', lore: 'Dietro il velo d’acqua, una spada appoggiata alla roccia e una scritta graffiata: «Torno all’alba». L’alba è passata da cent’anni.' },
  cantina: { coins: 180, gear: 'guanti-contrabbandiere', items: [{ id: 'vino', n: 2 }, { id: 'formaggio', n: 2 }], lore: 'Sotto la botola, botti di vino d’altri tempi e un registro: i contrabbandieri di Pietranera passavano di qui.' },
  radura: { coins: 200, gear: 'stivali-radura', items: [{ id: 'tisana', n: 2 }], lore: 'Una radura che nessuna mappa conosce. Le lucciole girano attorno a un paio di stivali lasciati nell’erba.' },
  santuario: { coins: 320, gear: 'anello-sommerso', items: [{ id: 'pozione-pietra', n: 1 }], lore: 'Il santuario dei pescatori, sommerso quando la palude salì. Sull’altare, un anello verde come l’acqua.' },
  eremita: { coins: 150, arma: 'bastone-eremita', items: [{ id: 'infuso', n: 3 }], lore: 'La capanna è vuota. Sul tavolo un bastone e un biglietto: «Ho visto la torre che non finisce. Non salite di notte».' },
  'cerchio-lunare': { coins: 420, arma: 'arco-lunare', items: [{ id: 'elisir-fenice', n: 1 }], lore: 'Le pietre ritte si accendono d’argento. Al centro del cerchio, un arco fatto di luce di luna.' },
  'pozza-miraggio': { coins: 360, gear: 'elmo-miraggio', items: [{ id: 'idromele', n: 2 }], lore: 'Credevi fosse un miraggio. L’acqua è fresca, vera, e sul fondo brilla un elmo.' },
};

/** Il cerchio lunare si apre solo di notte o sotto la pioggia; gli altri sempre. */
export function secretOpen(kind: SecretKind, night: boolean, weather: string): boolean {
  if (kind !== 'cerchio') return true;
  return night || weather === 'pioggia' || weather === 'temporale';
}

/** Il posto segreto in cui si sta entrando, se non è già stato scoperto. */
export function secretAt(p: Profile, x: number, z: number, d: OverworldData = overworld()): SecretSpot | null {
  for (const s of d.secrets) {
    if (p.segreti?.includes(s.id)) continue;
    if (Math.hypot(s.x + 0.5 - x, s.y + 0.5 - z) <= SECRET_RANGE) return s;
  }
  return null;
}

/** Segna il segreto come scoperto e dice cosa si trova (null se era già stato scoperto). */
export function discoverSecret(p: Profile, id: string): SecretReward | null {
  if (p.segreti?.includes(id) || !SECRET_REWARDS[id]) return null;
  (p.segreti ??= []).push(id);
  return SECRET_REWARDS[id];
}

/** Il punto panoramico vicino, se non è già stato scoperto. */
export function panoramaAt(p: Profile, x: number, z: number, d: OverworldData = overworld()): Panorama | null {
  for (const v of d.panoramas) {
    if (p.panorami?.includes(v.id)) continue;
    if (Math.hypot(v.x + 0.5 - x, v.y + 0.5 - z) <= PANORAMA_RANGE) return v;
  }
  return null;
}

/** Monete per un punto panoramico scoperto. */
export const PANORAMA_COINS = 25;

export function discoverPanorama(p: Profile, id: string): boolean {
  if (p.panorami?.includes(id)) return false;
  (p.panorami ??= []).push(id);
  return true;
}

/** La panchina (panoramica o no) su cui si sta seduti: quella più vicina entro mezzo passo. */
export function benchUnder(x: number, z: number, d: OverworldData = overworld()) {
  let best: (typeof d.props)[number] | null = null;
  let bd = 0.6;
  for (const pr of d.props) {
    if (pr.kind !== 'sedia' || !pr.name?.startsWith('Panchina')) continue;
    const dd = Math.hypot(pr.x + 0.5 - x, pr.y + 0.5 - z);
    if (dd < bd) (bd = dd), (best = pr);
  }
  return best;
}

/** Conti per il diario: posti segreti, panorami e tesori trovati. */
export function worldCounts(p: Profile, d: OverworldData = overworld()) {
  return {
    segreti: p.segreti?.filter((id) => d.secrets.some((s) => s.id === id)).length ?? 0,
    segretiTot: d.secrets.length,
    panorami: p.panorami?.filter((id) => d.panoramas.some((s) => s.id === id)).length ?? 0,
    panoramiTot: d.panoramas.length,
    tesori: p.tesori?.scavati.length ?? 0,
    tesoriTot: treasureSpots(d).length,
    mappe: p.tesori?.mappe.length ?? 0,
  };
}
