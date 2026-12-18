// Archivio dati. Due backend con la stessa interfaccia:
// - PWA: IndexedDB, i dati non lasciano mai il dispositivo.
// - claude.ai: spazio privato dell'utente (data/users/<id>), invisibile anche al proprietario dell'artifact.
import { openDB, type IDBPDatabase } from 'idb';
import type { DayLog, Settings } from './types';
import { DEFAULT_SETTINGS } from './types';
import { isArtifact, useCapability } from './platform';

export function isEmptyLog(l: DayLog) {
  return !l.flow && l.symptoms.length === 0 && l.moods.length === 0 && !l.note?.trim();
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

/* ---------- IndexedDB (dispositivo) ---------- */
function idbBackend(): Backend {
  const NAME = 'luna';
  let dbp: Promise<IDBPDatabase> | null = null;
  const db = () =>
    (dbp ??= openDB(NAME, 1, {
      upgrade(d) {
        d.createObjectStore('logs', { keyPath: 'date' });
        d.createObjectStore('kv');
      },
    }));
  return {
    kind: 'device',
    async getSettings() {
      return normalizeSettings(await (await db()).get('kv', 'settings'));
    },
    async saveSettings(s) {
      await (await db()).put('kv', s, 'settings');
    },
    async getAllLogs() {
      return (await db()).getAll('logs');
    },
    async saveLog(l) {
      const d = await db();
      if (isEmptyLog(l)) await d.delete('logs', l.date);
      else await d.put('logs', l);
    },
    async replaceAll(s, logs) {
      const d = await db();
      const tx = d.transaction(['logs', 'kv'], 'readwrite');
      await tx.objectStore('logs').clear();
      for (const l of logs) await tx.objectStore('logs').put(l);
      await tx.objectStore('kv').put(s, 'settings');
      await tx.done;
    },
    async wipe() {
      (await db()).close();
      dbp = null;
      await new Promise<void>((res, rej) => {
        const r = indexedDB.deleteDatabase(NAME);
        r.onsuccess = () => res();
        r.onerror = () => rej(r.error);
        r.onblocked = () => res();
      });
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
  try {
    const b = idbBackend();
    await b.getSettings();
    backend = b;
  } catch {
    backend = memoryBackend();
  }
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
