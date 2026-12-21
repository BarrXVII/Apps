// Archivio dati. Due backend con la stessa interfaccia:
// - PWA: IndexedDB, i dati non lasciano mai il dispositivo.
// - claude.ai: spazio privato dell'utente (data/users/<id>), invisibile anche al proprietario dell'artifact.
import { openDB, type IDBPDatabase } from 'idb';
import type { DayLog, Measures, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';
import { isArtifact, useCapability } from './platform';

export function hasMeasures(m?: Measures) {
  return !!m && Object.values(m).some((v) => typeof v === 'number' && Number.isFinite(v));
}

export function isEmptyLog(l: DayLog) {
  return !l.flow && l.symptoms.length === 0 && l.moods.length === 0 && !l.note?.trim() && !hasMeasures(l.measures);
}

function normalizeSettings(s: Partial<Settings> | undefined): Settings {
  return { ...DEFAULT_SETTINGS, ...(s ?? {}), reminders: { ...DEFAULT_SETTINGS.reminders, ...(s?.reminders ?? {}) } };
}

interface Backend {
  kind: 'device' | 'claude' | 'memory';
  getSettings(): Promise<Settings>;
  saveSettings(s: Settings): Promise<void>;
  getAllLogs(): Promise<DayLog[]>;
  saveLog(l: DayLog): Promise<void>;
  replaceAll(s: Settings, logs: DayLog[]): Promise<void>;
  wipe(): Promise<void>;
}

/* ---------- Dispositivo: IndexedDB + copia in localStorage ---------- */
// Su iPhone, nelle app aggiunte alla Home, IndexedDB a volte non si apre dopo una
// chiusura. Ogni modifica viene quindi salvata in entrambi gli archivi: all'avvio
// si usa il più recente e, se uno manca, l'altro.
const LS_KEY = 'luna-data-v1';

interface Snapshot {
  savedAt: number;
  settings: Settings;
  logs: DayLog[];
}

function lsAvailable() {
  try {
    localStorage.setItem('luna-test', '1');
    localStorage.removeItem('luna-test');
    return true;
  } catch {
    return false;
  }
}

function readLS(): Snapshot | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Snapshot;
    return s && s.settings && Array.isArray(s.logs) ? s : null;
  } catch {
    return null;
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
}

async function openIDB(): Promise<IDBPDatabase | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await withTimeout(
        openDB('luna', 2, {
          upgrade(d) {
            if (!d.objectStoreNames.contains('logs')) d.createObjectStore('logs', { keyPath: 'date' });
            if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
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

async function deviceBackend(): Promise<Backend | null> {
  let idb = await openIDB();
  const ls = lsAvailable();
  if (!idb && !ls) return null;

  // Carica da IndexedDB.
  let fromIdb: Snapshot | null = null;
  if (idb) {
    try {
      const [settings, logs, savedAt] = await withTimeout(
        Promise.all([idb.get('kv', 'settings'), idb.getAll('logs'), idb.get('kv', 'savedAt')]),
        4000
      );
      if (settings) fromIdb = { settings: normalizeSettings(settings), logs, savedAt: savedAt ?? 0 };
    } catch {
      idb = null;
    }
  }
  const fromLs = ls ? readLS() : null;
  // Il più recente vince.
  const chosen = [fromIdb, fromLs].filter(Boolean).sort((a, b) => b!.savedAt - a!.savedAt)[0] ?? null;

  let settings = chosen ? normalizeSettings(chosen.settings) : normalizeSettings(undefined);
  const logs = new Map<string, DayLog>((chosen?.logs ?? []).map((l) => [l.date, { ...l, symptoms: l.symptoms ?? [], moods: l.moods ?? [] }]));

  const persistLS = (savedAt: number) => {
    if (!ls) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ savedAt, settings, logs: [...logs.values()] }));
    } catch {
      /* spazio esaurito o non disponibile */
    }
  };
  const persistIDB = async (fn: (d: IDBPDatabase) => Promise<unknown>, savedAt: number) => {
    if (!idb) idb = await openIDB();
    if (!idb) return;
    try {
      await fn(idb);
      await idb.put('kv', savedAt, 'savedAt');
    } catch {
      idb = null; // riaprirà alla prossima scrittura
    }
  };

  // Riallinea i due archivi se uno era indietro.
  if (chosen) {
    if (chosen !== fromLs) persistLS(chosen.savedAt);
    if (chosen !== fromIdb && idb) {
      await persistIDB(async (d) => {
        const tx = d.transaction(['logs', 'kv'], 'readwrite');
        await tx.objectStore('logs').clear();
        for (const l of logs.values()) await tx.objectStore('logs').put(l);
        await tx.objectStore('kv').put(settings, 'settings');
        await tx.done;
      }, chosen.savedAt);
    }
  }

  // Chiede al browser di non cancellare i dati per spazio.
  navigator.storage?.persist?.().catch(() => {});

  return {
    kind: 'device',
    async getSettings() {
      return settings;
    },
    async saveSettings(s) {
      settings = normalizeSettings(s);
      const t = Date.now();
      persistLS(t);
      await persistIDB((d) => d.put('kv', settings, 'settings'), t);
    },
    async getAllLogs() {
      return [...logs.values()];
    },
    async saveLog(l) {
      if (isEmptyLog(l)) logs.delete(l.date);
      else logs.set(l.date, l);
      const t = Date.now();
      persistLS(t);
      await persistIDB((d) => (isEmptyLog(l) ? d.delete('logs', l.date) : d.put('logs', l)), t);
    },
    async replaceAll(s, newLogs) {
      settings = normalizeSettings(s);
      logs.clear();
      for (const l of newLogs) logs.set(l.date, l);
      const t = Date.now();
      persistLS(t);
      await persistIDB(async (d) => {
        const tx = d.transaction(['logs', 'kv'], 'readwrite');
        await tx.objectStore('logs').clear();
        for (const l of newLogs) await tx.objectStore('logs').put(l);
        await tx.objectStore('kv').put(settings, 'settings');
        await tx.done;
      }, t);
    },
    async wipe() {
      settings = normalizeSettings(undefined);
      logs.clear();
      try {
        localStorage.removeItem(LS_KEY);
      } catch {
        /* */
      }
      if (idb) {
        try {
          const tx = idb.transaction(['logs', 'kv'], 'readwrite');
          await tx.objectStore('logs').clear();
          await tx.objectStore('kv').clear();
          await tx.done;
        } catch {
          /* */
        }
      }
    },
  };
}

/* ---------- claude.ai db (spazio privato) ---------- */
/* eslint-disable @typescript-eslint/no-explicit-any */
function claudeBackend(store: any, uid: string): Backend {
  const root = `data/users/${uid}`;
  const col = () => store.collection(root);
  // Annotazioni raggruppate per mese: un documento per mese (m-2026-12).
  const months = new Map<string, Record<string, DayLog>>();
  let loaded = false;
  // Una scrittura alla volta per documento.
  const queues = new Map<string, Promise<void>>();
  const write = (id: string, fn: () => Promise<void>) => {
    const next = (queues.get(id) ?? Promise.resolve()).then(fn, fn);
    queues.set(id, next.catch(() => {}));
    return next;
  };
  const monthId = (date: string) => `m-${date.slice(0, 7)}`;

  async function loadAll() {
    const snap = await col().get();
    months.clear();
    let settings: Settings | undefined;
    for (const d of snap.docs) {
      if (d.id === 'settings') settings = normalizeSettings(d.data());
      else if (d.id.startsWith('m-')) months.set(d.id, { ...((d.data()?.days as Record<string, DayLog>) ?? {}) });
    }
    loaded = true;
    return settings;
  }

  return {
    kind: 'claude',
    async getSettings() {
      const snap = await col().doc('settings').get();
      return normalizeSettings(snap.exists ? (snap.data() as Partial<Settings>) : undefined);
    },
    async saveSettings(s) {
      await write('settings', () => col().doc('settings').set(JSON.parse(JSON.stringify(s))));
    },
    async getAllLogs() {
      await loadAll();
      return [...months.values()].flatMap((m) => Object.values(m)).map((l) => ({ ...l, symptoms: [...(l.symptoms ?? [])], moods: [...(l.moods ?? [])] }));
    },
    async saveLog(l) {
      if (!loaded) await loadAll();
      const id = monthId(l.date);
      const days = { ...(months.get(id) ?? {}) };
      if (isEmptyLog(l)) delete days[l.date];
      else days[l.date] = JSON.parse(JSON.stringify(l));
      months.set(id, days);
      await write(id, () => (Object.keys(days).length ? col().doc(id).set({ days }) : col().doc(id).delete()));
    },
    async replaceAll(s, logs) {
      const snap = await col().get();
      for (const d of snap.docs) await write(d.id, () => col().doc(d.id).delete());
      months.clear();
      for (const l of logs) {
        const id = monthId(l.date);
        months.set(id, { ...(months.get(id) ?? {}), [l.date]: l });
      }
      for (const [id, days] of months) await write(id, () => col().doc(id).set({ days: JSON.parse(JSON.stringify(days)) }));
      await write('settings', () => col().doc('settings').set(JSON.parse(JSON.stringify(s))));
      loaded = true;
    },
    async wipe() {
      const snap = await col().get();
      for (const d of snap.docs) await write(d.id, () => col().doc(d.id).delete());
      months.clear();
    },
  };
}

/* ---------- memoria (fallback se nulla è disponibile) ---------- */
function memoryBackend(): Backend {
  let settings = normalizeSettings(undefined);
  let logs = new Map<string, DayLog>();
  return {
    kind: 'memory',
    getSettings: async () => settings,
    saveSettings: async (s) => void (settings = s),
    getAllLogs: async () => [...logs.values()],
    saveLog: async (l) => void (isEmptyLog(l) ? logs.delete(l.date) : logs.set(l.date, l)),
    replaceAll: async (s, l) => void ((settings = s), (logs = new Map(l.map((x) => [x.date, x])))),
    wipe: async () => void ((settings = normalizeSettings(undefined)), (logs = new Map())),
  };
}

let backend: Backend | null = null;

/** Sceglie il backend all'avvio. */
export async function initStorage(): Promise<Backend['kind']> {
  if (isArtifact()) {
    const [store, user] = await Promise.all([useCapability('db'), useCapability('user')]);
    const uid = user ? await user.id().catch(() => null) : null;
    if (store && uid) {
      backend = claudeBackend(store, uid);
      return backend.kind;
    }
  }
  backend = (await deviceBackend().catch(() => null)) ?? memoryBackend();
  return backend.kind;
}

const b = () => {
  if (!backend) throw new Error('Archivio non inizializzato');
  return backend;
};

export const storageKind = () => backend?.kind ?? 'memory';
export const getSettings = () => b().getSettings();
export const saveSettings = (s: Settings) => b().saveSettings(s);
export const getAllLogs = () => b().getAllLogs();
export const saveLog = (l: DayLog) => b().saveLog(l);
export const wipeAll = () => b().wipe();

export interface Backup {
  app: 'luna';
  version: 1;
  exportedAt: string;
  settings: Settings;
  logs: DayLog[];
}

export async function exportBackup(): Promise<Backup> {
  return { app: 'luna', version: 1, exportedAt: new Date().toISOString(), settings: await getSettings(), logs: await getAllLogs() };
}

export async function importBackup(raw: unknown) {
  const data = raw as Backup;
  if (!data || data.app !== 'luna' || !Array.isArray(data.logs) || !data.settings) throw new Error('File di backup non valido');
  const logs = data.logs
    .filter((l) => typeof l?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(l.date))
    .map((l) => ({ ...l, symptoms: l.symptoms ?? [], moods: l.moods ?? [] }));
  await b().replaceAll(normalizeSettings(data.settings), logs);
}
