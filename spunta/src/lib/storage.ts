// Archivio. Lo stato è diviso in documenti (core, tasks, recurring, days-AAAA, money-AAAA)
// e si riscrivono solo quelli cambiati. Tre backend con la stessa interfaccia:
// - PWA: IndexedDB + copia in localStorage (su iPhone IndexedDB a volte non si riapre);
// - claude.ai: spazio privato dell'utente (data/users/<id>);
// - memoria, se nient'altro è disponibile.
import { openDB, type IDBPDatabase } from 'idb';
import { isArtifact, useCapability } from './platform';
import { keepSnapshot } from './backup';
import { defaultGoals, emptyCouple, emptyState, GOALS_V, MAIN_GOALS, MIN_GOALS_ON, type Core, type DayRec, type Goal, type Settings, type State, type Tx } from './types';

type Docs = Record<string, unknown>;

export interface Backend {
  kind: 'device' | 'claude' | 'memory';
  load(): Promise<Docs>;
  write(changes: Record<string, unknown | null>): Promise<void>;
}

export function splitState(s: State): Docs {
  const docs: Docs = { core: s.core, tasks: s.tasks, recurring: s.recurring, habits: s.habits, subs: s.subs, couple: s.couple, trips: s.trips, pantry: s.pantry, maint: s.maint, wishes: s.wishes };
  for (const [d, rec] of Object.entries(s.days)) {
    const k = `days-${d.slice(0, 4)}`;
    ((docs[k] ??= {}) as Record<string, DayRec>)[d] = rec;
  }
  for (const t of s.money) ((docs[`money-${t.date.slice(0, 4)}`] ??= []) as Tx[]).push(t);
  return docs;
}

/** Obiettivi salvati + quelli predefiniti nuovi (per chi aveva una versione precedente). */
function mergeGoals(saved: Goal[] | undefined, v = 1): Goal[] {
  if (!Array.isArray(saved)) return defaultGoals();
  const have = new Set(saved.map((g) => g.id));
  const goals = [...saved, ...defaultGoals().filter((g) => !have.has(g.id)).map((g) => ({ ...g, on: false }))];
  // Aggiornamento alla v2: almeno 4 obiettivi attivi (una volta sola, poi decide l'utente).
  if (v < 2) {
    for (const id of ['steps', 'fruit', 'read', 'move']) {
      if (goals.filter((g) => g.on).length >= MIN_GOALS_ON) break;
      const g = goals.find((x) => x.id === id);
      if (g && !g.on) g.on = true;
    }
  }
  // I passi sono un obiettivo principale, come l'acqua: sempre attivi.
  for (const g of goals) if (MAIN_GOALS.includes(g.id)) g.on = true;
  return goals;
}

/** Impostazioni salvate + quelle nuove; il vecchio "budget mensile" diventa il limite mensile. */
function mergeSettings(base: Settings, saved: Partial<Settings> & { monthlyBudget?: number } = {}): Settings {
  const { monthlyBudget, ...rest } = saved;
  const limits = { ...base.limits, ...(saved.limits ?? {}) };
  const limitsSince = { ...(saved.limitsSince ?? {}) };
  if (!saved.limits && monthlyBudget && monthlyBudget > 0) {
    limits.month = monthlyBudget;
    limitsSince.month = new Date().toISOString().slice(0, 10);
  }
  return {
    ...base,
    ...rest,
    waterReminder: { ...base.waterReminder, ...(saved.waterReminder ?? {}) },
    limits,
    limitsSince,
    pippo: { ...base.pippo, ...(saved.pippo ?? {}) },
  };
}

export function joinState(docs: Docs): State {
  const base = emptyState();
  const core = (docs.core as Partial<Core>) ?? {};
  const s: State = {
    core: {
      ...base.core,
      ...core,
      settings: mergeSettings(base.core.settings, core.settings),
      capsules: { ...base.core.capsules, ...(core.capsules ?? {}) },
      savings: { ...base.core.savings, ...(core.savings ?? {}), log: Array.isArray(core.savings?.log) ? core.savings!.log : [] },
      jars: Array.isArray(core.jars) ? core.jars : [],
      goals: mergeGoals(core.goals, core.goalsV),
      goalsV: GOALS_V,
      wear: { owned: core.wear?.owned ?? [], on: { ...(core.wear?.on ?? {}) } },
    },
    tasks: Array.isArray(docs.tasks) ? (docs.tasks as State['tasks']) : [],
    recurring: Array.isArray(docs.recurring) ? (docs.recurring as State['recurring']) : [],
    days: {},
    money: [],
    habits: Array.isArray(docs.habits) ? (docs.habits as State['habits']) : [],
    subs: Array.isArray(docs.subs) ? (docs.subs as State['subs']) : [],
    couple: docs.couple && typeof docs.couple === 'object' ? { ...emptyCouple(), ...(docs.couple as State['couple']) } : base.couple,
    trips: Array.isArray(docs.trips) ? (docs.trips as State['trips']) : [],
    pantry: Array.isArray(docs.pantry) ? (docs.pantry as State['pantry']) : [],
    maint: Array.isArray(docs.maint) ? (docs.maint as State['maint']) : [],
    wishes: Array.isArray(docs.wishes) ? (docs.wishes as State['wishes']) : [],
  };
  for (const [k, v] of Object.entries(docs)) {
    if (k.startsWith('days-') && v && typeof v === 'object') Object.assign(s.days, v);
    if (k.startsWith('money-') && Array.isArray(v)) s.money.push(...(v as Tx[]));
  }
  return s;
}

/* ---------- Dispositivo ---------- */
const LS_KEY = 'spunta-data-v1';

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

async function openIDB(): Promise<IDBPDatabase | null> {
  for (let i = 0; i < 2; i++) {
    try {
      return await withTimeout(
        openDB('spunta', 1, {
          upgrade(d) {
            d.createObjectStore('docs');
          },
        }),
        4000
      );
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return null;
}

function lsOk() {
  try {
    localStorage.setItem('spunta-test', '1');
    localStorage.removeItem('spunta-test');
    return true;
  } catch {
    return false;
  }
}

async function deviceBackend(): Promise<Backend | null> {
  let idb = await openIDB();
  const ls = lsOk();
  if (!idb && !ls) return null;
  let docs: Docs = {};
  let fromIdb: { savedAt: number; docs: Docs } | null = null;
  let idbUnread = !idb;
  if (idb) {
    try {
      const keys = (await withTimeout(idb.getAllKeys('docs'), 4000)) as string[];
      const vals = await Promise.all(keys.map((k) => idb!.get('docs', k)));
      const d: Docs = {};
      keys.forEach((k, i) => (d[k] = vals[i]));
      const savedAt = (d.__savedAt as number) ?? 0;
      delete d.__savedAt;
      if (d.core) fromIdb = { savedAt, docs: d };
    } catch {
      idb = null;
      idbUnread = true;
    }
  }
  let fromLs: { savedAt: number; docs: Docs } | null = null;
  if (ls) {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) fromLs = JSON.parse(raw);
    } catch {
      /* */
    }
  }
  const chosen = [fromIdb, fromLs].filter(Boolean).sort((a, b) => b!.savedAt - a!.savedAt)[0];
  docs = chosen ? { ...chosen.docs } : {};
  const hadCore = !!docs.core;
  navigator.storage?.persist?.().catch(() => {});

  const save = async (changes: Record<string, unknown | null>) => {
    const t = Date.now();
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) delete docs[k];
      else docs[k] = v;
    }
    if (ls) {
      try {
        localStorage.setItem(LS_KEY, JSON.stringify({ savedAt: t, docs }));
      } catch {
        /* spazio esaurito */
      }
    }
    if (!idb) idb = await openIDB();
    if (!idb) return;
    // L'archivio non si era letto all'avvio e l'app è partita vuota: prima di scriverci sopra,
    // mette da parte in una copia di sicurezza quello che c'era dentro.
    if (idbUnread && !hadCore) {
      idbUnread = false;
      try {
        const keys = (await withTimeout(idb.getAllKeys('docs'), 4000)) as string[];
        const old: Docs = {};
        for (const k of keys) old[k] = await idb.get('docs', k);
        delete old.__savedAt;
        if (old.core) await keepSnapshot(joinState(old));
      } catch {
        /* */
      }
    }
    idbUnread = false;
    try {
      const tx = idb.transaction('docs', 'readwrite');
      for (const [k, v] of Object.entries(changes)) {
        if (v === null) await tx.store.delete(k);
        else await tx.store.put(v, k);
      }
      await tx.store.put(t, '__savedAt');
      await tx.done;
    } catch {
      idb = null;
    }
  };
  // Riallinea l'archivio rimasto indietro.
  if (chosen && (chosen !== fromIdb || chosen !== fromLs)) await save({ ...docs });

  return { kind: 'device', load: async () => ({ ...docs }), write: save };
}

/* ---------- claude.ai ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
function claudeBackend(store: any, userId: string): Backend {
  const col = () => store.collection(`data/users/${userId}`);
  const queues = new Map<string, Promise<void>>();
  const q = (id: string, fn: () => Promise<void>) => {
    const next = (queues.get(id) ?? Promise.resolve()).then(fn, fn);
    queues.set(id, next.catch(() => {}));
    return next;
  };
  return {
    kind: 'claude',
    async load() {
      const snap = await col().get();
      const d: Docs = {};
      for (const doc of snap.docs) d[doc.id] = doc.data()?.v;
      return d;
    },
    async write(changes) {
      await Promise.all(
        Object.entries(changes).map(([k, v]) => q(k, () => (v === null ? col().doc(k).delete() : col().doc(k).set({ v: JSON.parse(JSON.stringify(v)) }))))
      );
    },
  };
}

function memoryBackend(): Backend {
  let docs: Docs = {};
  return {
    kind: 'memory',
    load: async () => ({ ...docs }),
    write: async (c) => {
      docs = { ...docs, ...c };
      for (const k of Object.keys(c)) if (c[k] === null) delete docs[k];
    },
  };
}

export async function pickBackend(): Promise<Backend> {
  if (isArtifact()) {
    const [store, user] = await Promise.all([useCapability('db'), useCapability('user')]);
    const id = user ? await user.id().catch(() => null) : null;
    if (store && id) return claudeBackend(store, id);
  }
  return (await deviceBackend().catch(() => null)) ?? memoryBackend();
}

/** Tiene traccia di cosa è già salvato e scrive solo le differenze. */
export class Saver {
  private last = new Map<string, string>();
  private chain: Promise<void> = Promise.resolve();
  constructor(private b: Backend, initial: Docs) {
    for (const [k, v] of Object.entries(initial)) this.last.set(k, JSON.stringify(v));
  }
  save(s: State) {
    const docs = splitState(s);
    const changes: Record<string, unknown | null> = {};
    for (const [k, v] of Object.entries(docs)) {
      const j = JSON.stringify(v);
      if (this.last.get(k) !== j) {
        changes[k] = v;
        this.last.set(k, j);
      }
    }
    for (const k of [...this.last.keys()]) {
      if (!(k in docs)) {
        changes[k] = null;
        this.last.delete(k);
      }
    }
    if (Object.keys(changes).length) this.chain = this.chain.then(() => this.b.write(changes)).catch(() => {});
    return this.chain;
  }
}
