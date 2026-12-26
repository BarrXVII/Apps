// Boss che tornano più forti: le rivincite.
//
// La regola, uguale per tutti i boss delle grotte e delle tane:
// - la prima vittoria lascia il cucciolo (pets.ts, giveBossCub); da lì in poi il boss resta giù per
//   un giorno di gioco (REMATCH_SECS) e poi torna nella sua tana, un grado più forte;
// - Ares non aspetta: torna ogni volta che rientri nel Crematorio (bossStaysDown in main.ts), ma sale
//   di grado anche lui;
// - il grado è il numero di vittorie (fino a RANK_MAX): più vita, più attacco, un colpo in più
//   (World.rankStrike) e un livello di bottino più alto (materiali, monete, Scrigno della Rivincita).
// Nel profilo `bossRanks`: per ogni boss vittorie, tempo migliore e quando è stato battuto l'ultima volta.
import { DAY_SECS } from './calendar';
import { bossStaysDefeated } from './pets';
import { errante } from './erranti';
import type { Profile } from './save';

/** Il boss resta giù dopo la vittoria? I giganti erranti sì (non hanno un cucciolo da lasciare), gli altri dopo il cucciolo. */
const staysDown = (p: Profile, id: string) => (errante(id) ? p.bosses.includes(id) : bossStaysDefeated(p, id));

export const RANK_MAX = 5;
/** quanto resta giù un boss dopo la vittoria (in secondi di gioco): un giorno intero */
export const REMATCH_SECS = DAY_SECS;

export interface BossRec {
  /** vittorie contro questo boss */
  v: number;
  /** combattimento più veloce (secondi, dal risveglio alla caduta) */
  best?: number;
  /** momento (in `tempo`) dell'ultima vittoria */
  last?: number;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const rankRoman = (r: number) => ROMAN[Math.max(0, Math.min(RANK_MAX, Math.floor(r)))] ?? '';
export const rankLabel = (r: number) => (r > 0 ? `Grado ${rankRoman(r)}` : 'Grado base');

/** Quanto pesa un grado: vita, attacco, difesa, monete e livello di bottino. */
export function rankStats(rank: number): { hp: number; atk: number; def: number; coins: number; tier: number; scale: number } {
  const r = Math.max(0, Math.min(RANK_MAX, Math.floor(rank) || 0));
  return { hp: 1 + 0.22 * r, atk: 1 + 0.09 * r, def: 1 + 0.06 * r, coins: 1 + 0.5 * r, tier: r, scale: 1 + 0.03 * r };
}

/** Vittorie contro un boss. Chi l'aveva battuto prima delle rivincite ne ha almeno una. */
export function bossVictories(p: Profile, id: string): number {
  const rec = p.bossRanks?.[id];
  return Math.max(rec?.v ?? 0, p.bosses.includes(id) ? 1 : 0);
}

/** Il grado con cui il boss si presenterà al prossimo scontro. */
export function bossRankNext(p: Profile, id: string): number {
  return Math.min(RANK_MAX, bossVictories(p, id));
}

/** Secondi che mancano al ritorno del boss (0 = è già nella sua tana). */
export function rematchIn(p: Profile, id: string): number {
  if (!staysDown(p, id)) return 0;
  const last = p.bossRanks?.[id]?.last;
  if (last === undefined) return 0;
  return Math.max(0, REMATCH_SECS - (p.tempo - last));
}

/** Il boss è via (battuto da poco): la sua tana è vuota. */
export function bossAway(p: Profile, id: string): boolean {
  return staysDown(p, id) && rematchIn(p, id) > 0;
}

/** Boss che in questo momento non sono nelle loro tane. */
export function bossesAway(p: Profile): string[] {
  return p.bosses.filter((b) => bossAway(p, b));
}

/**
 * Una vittoria: conta, tempo migliore, momento. `rank` è il grado con cui il boss si è presentato
 * (arriva con l'evento, così in due vale quello che si è combattuto davvero).
 */
export function recordBossWin(p: Profile, id: string, secs: number | undefined, rank: number): { v: number; rank: number; best?: number; newBest: boolean } {
  const all = (p.bossRanks ??= {});
  const rec = (all[id] ??= { v: 0 });
  // il grado combattuto conta già le vittorie di prima (anche quelle di prima delle rivincite)
  rec.v = Math.max(rec.v, Math.floor(rank) || 0) + 1;
  rec.last = p.tempo;
  let newBest = false;
  if (typeof secs === 'number' && isFinite(secs) && secs > 0) {
    const s = Math.round(secs);
    if (rec.best === undefined || s < rec.best) {
      newBest = rec.best !== undefined;
      rec.best = s;
    }
  }
  return { v: rec.v, rank, best: rec.best, newBest };
}

export function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

/** Pulizia al caricamento: solo boss noti, numeri sensati. */
export function cleanBossRanks(p: Profile, known: (id: string) => boolean) {
  const src = p.bossRanks;
  if (!src || typeof src !== 'object' || Array.isArray(src)) {
    delete p.bossRanks;
    return;
  }
  const out: Record<string, BossRec> = {};
  for (const [id, r] of Object.entries(src)) {
    if (!known(id) || !r || typeof r !== 'object') continue;
    const v = Math.floor(Number((r as BossRec).v));
    if (!isFinite(v) || v <= 0) continue;
    const rec: BossRec = { v: Math.min(v, 9999) };
    const best = Number((r as BossRec).best);
    if (isFinite(best) && best > 0) rec.best = Math.round(best);
    const last = Number((r as BossRec).last);
    if (isFinite(last) && last >= 0) rec.last = Math.min(last, p.tempo);
    out[id] = rec;
  }
  if (Object.keys(out).length) p.bossRanks = out;
  else delete p.bossRanks;
}
