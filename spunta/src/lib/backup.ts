// Copie di sicurezza automatiche, separate dall'archivio principale.
// Servono se l'app si riapre vuota (archivio non letto, dati sovrascritti, "Cancella tutto"):
// una schermata vuota non può mai sostituire una copia più ricca.
// Regole: una copia per giorno (ultimi 3 giorni) + la copia "più ricca" di sempre,
// che viene sostituita solo da una più ricca. Le copie stanno in localStorage e in un
// database IndexedDB a parte, così basta che uno dei due sopravviva.
import { openDB } from 'idb';
import { today, type ISODate } from './dates';
import { levelOf } from './rewards';
import type { State } from './types';

export interface Summary {
  name: string;
  level: number;
  tasks: number;
  items: number;
  days: number;
  money: number;
}
export interface Snapshot {
  day: ISODate;
  savedAt: number;
  weight: number;
  best?: boolean;
  summary: Summary;
  state: State;
}

const LS_KEY = 'spunta-backup-v1';
const KEEP_DAYS = 3;

/** Quanto "pesa" uno stato: più cose ci sono dentro, più è prezioso. */
export function weigh(s: State): number {
  if (!s.core.onboarded) return 0;
  const done = s.tasks.reduce((n, t) => n + (t.doneDates?.length ?? 0), 0);
  const items = Object.keys(s.core.owned ?? {}).length;
  return s.tasks.length + done + Object.keys(s.days).length + s.money.length + items + Math.floor(s.core.xp / 50);
}

export function summarize(s: State): Summary {
  return {
    name: s.core.name,
    level: levelOf(s.core.xp).level,
    tasks: s.tasks.length,
    items: Object.keys(s.core.owned ?? {}).length,
    days: Object.keys(s.days).length,
    money: s.money.length,
  };
}

/** Decide quali copie tenere dopo averne aggiunta una. Pura, per i test. */
export function mergeSnapshots(list: Snapshot[], snap: Snapshot): Snapshot[] {
  if (snap.weight <= 0) return list;
  const prevBest = list.find((x) => x.best);
  const days = list.filter((x) => !x.best);
  const same = days.find((x) => x.day === snap.day);
  let nextDays = days;
  // Nello stesso giorno non sostituire una copia ricca con una che ha perso più di metà dei dati.
  if (!same) nextDays = [...days, { ...snap, best: false }];
  else if (snap.weight >= same.weight / 2) nextDays = days.map((x) => (x === same ? { ...snap, best: false } : x));
  nextDays = nextDays.sort((a, b) => b.savedAt - a.savedAt).slice(0, KEEP_DAYS);
  const best = !prevBest || snap.weight >= prevBest.weight ? { ...snap, best: true } : prevBest;
  return [best, ...nextDays];
}

/* ---------- archivio delle copie ---------- */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}
async function idb() {
  try {
    return await withTimeout(openDB('spunta-backup', 1, { upgrade: (d) => void d.createObjectStore('snaps') }), 4000);
  } catch {
    return null;
  }
}
function valid(x: unknown): x is Snapshot[] {
  return Array.isArray(x) && x.every((s) => s && typeof s === 'object' && 'state' in s && 'weight' in s);
}

export async function loadSnapshots(): Promise<Snapshot[]> {
  const found: Snapshot[][] = [];
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) ?? 'null');
    if (valid(raw)) found.push(raw);
  } catch {
    /* */
  }
  const db = await idb();
  if (db) {
    try {
      const v = await withTimeout(db.get('snaps', 'list'), 4000);
      if (valid(v)) found.push(v);
    } catch {
      /* */
    }
  }
  // Unisce le due fonti: tiene la versione più ricca di ciascuna.
  let out: Snapshot[] = [];
  for (const list of found) for (const s of [...list].sort((a, b) => a.savedAt - b.savedAt)) out = mergeSnapshots(out, s);
  return out;
}

async function writeSnapshots(list: Snapshot[]) {
  let lsOk = false;
  for (let n = list.length; n > 0 && !lsOk; n--) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, n)));
      lsOk = true;
    } catch {
      /* spazio esaurito: prova con meno copie */
    }
  }
  const db = await idb();
  if (db) {
    try {
      await withTimeout(db.put('snaps', list, 'list'), 4000);
    } catch {
      /* */
    }
  }
}

let queue: Promise<unknown> = Promise.resolve();
/** Aggiunge una copia dello stato (se ha qualcosa dentro). */
export function keepSnapshot(s: State): Promise<void> {
  const w = weigh(s);
  if (w <= 0) return queue.then(() => {});
  const snap: Snapshot = { day: today(), savedAt: Date.now(), weight: w, summary: summarize(s), state: JSON.parse(JSON.stringify(s)) };
  const run = queue.then(async () => writeSnapshots(mergeSnapshots(await loadSnapshots(), snap)));
  queue = run.catch(() => {});
  return run.then(() => {});
}

/** La copia più ricca, se è chiaramente più ricca dello stato attuale. */
export function betterThan(list: Snapshot[], s: State): Snapshot | null {
  const best = [...list].sort((a, b) => b.weight - a.weight)[0];
  if (!best) return null;
  const w = weigh(s);
  return best.weight >= 3 && best.weight > Math.max(w * 2, w + 5) ? best : null;
}
