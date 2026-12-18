// Camminata in tempo reale con la posizione (GPS).
// I passi sono stimati dalla strada fatta: metri ÷ lunghezza del passo.
// Il tracker vive fuori dalle schermate, così la camminata continua mentre usi il resto dell'app.
import { useSyncExternalStore } from 'react';
import { addGoal, addWalk, getState } from './store';

export type WalkStatus = 'idle' | 'starting' | 'on' | 'paused';

export interface WalkState {
  status: WalkStatus;
  /** Messaggio da mostrare se qualcosa non va (permesso negato, GPS assente…). */
  error?: string;
  startedAt: number;
  /** Tempo di cammino già accumulato prima dell'ultima ripresa. */
  elapsedMs: number;
  resumedAt: number;
  meters: number;
  steps: number;
  /** Passi già aggiunti all'obiettivo di oggi. */
  committed: number;
  /** Percorso [lat, lon] per il disegno. */
  path: [number, number][];
  accuracy?: number;
  /** Velocità recente in m/s. */
  speed?: number;
  /** true se l'ultimo tratto sembrava in auto o in treno e non è stato contato. */
  vehicle?: boolean;
}

const idle = (): WalkState => ({ status: 'idle', startedAt: 0, elapsedMs: 0, resumedAt: 0, meters: 0, steps: 0, committed: 0, path: [] });

let state: WalkState = idle();
let watchId: number | null = null;
let last: { lat: number; lon: number; t: number } | null = null;
let wake: { release: () => Promise<void> } | null = null;
const listeners = new Set<() => void>();

function set(p: Partial<WalkState>) {
  state = { ...state, ...p };
  listeners.forEach((l) => l());
}

export const getWalk = () => state;
export function useWalk() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state
  );
}

export const elapsedOf = (w: WalkState, now = Date.now()) => w.elapsedMs + (w.status === 'on' && w.resumedAt ? now - w.resumedAt : 0);

/** Distanza in metri tra due punti (formula dell'emisenoverso). */
export function distance(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Oltre questa velocità (circa 15 km/h) non si sta camminando né correndo: non si contano passi. */
export const MAX_FOOT_SPEED = 4.2;
/** Punti meno precisi di così vengono ignorati. */
export const MAX_ACCURACY = 40;

export interface Fix {
  lat: number;
  lon: number;
  t: number;
  accuracy: number;
}

/** Decide cosa fare con una nuova posizione. Pura, per i test. */
export function judge(prev: { lat: number; lon: number; t: number } | null, fix: Fix): { kind: 'first' | 'skip' | 'jitter' | 'vehicle' | 'move'; meters: number; speed?: number } {
  if (fix.accuracy > MAX_ACCURACY) return { kind: 'skip', meters: 0 };
  if (!prev) return { kind: 'first', meters: 0 };
  const d = distance(prev, fix);
  // Il GPS "balla" di qualche metro anche da fermi: si conta solo uno spostamento chiaro.
  if (d < Math.max(6, fix.accuracy * 0.6)) return { kind: 'jitter', meters: 0 };
  const dt = Math.max(1, (fix.t - prev.t) / 1000);
  const speed = d / dt;
  if (speed > MAX_FOOT_SPEED) return { kind: 'vehicle', meters: 0, speed };
  return { kind: 'move', meters: d, speed };
}

const strideM = () => Math.max(0.4, (getState().core.settings.strideCm ?? 75) / 100);

function commit(force = false) {
  const delta = state.steps - state.committed;
  if (delta > 0 && (force || delta >= 50)) {
    addGoal('steps', delta);
    set({ committed: state.committed + delta });
  }
}

function onFix(p: GeolocationPosition) {
  const fix: Fix = { lat: p.coords.latitude, lon: p.coords.longitude, t: p.timestamp || Date.now(), accuracy: p.coords.accuracy };
  const r = judge(last, fix);
  if (state.status === 'starting') set({ status: 'on', resumedAt: Date.now(), error: undefined });
  if (r.kind === 'skip') return set({ accuracy: fix.accuracy });
  if (r.kind === 'jitter') return set({ accuracy: fix.accuracy });
  last = { lat: fix.lat, lon: fix.lon, t: fix.t };
  if (r.kind === 'first') return set({ accuracy: fix.accuracy, path: [...state.path, [fix.lat, fix.lon] as [number, number]].slice(-3000) });
  if (r.kind === 'vehicle') return set({ accuracy: fix.accuracy, speed: r.speed, vehicle: true });
  const meters = state.meters + r.meters;
  set({ meters, steps: Math.round(meters / strideM()), accuracy: fix.accuracy, speed: r.speed, vehicle: false, path: [...state.path, [fix.lat, fix.lon] as [number, number]].slice(-3000) });
  commit();
}

function onError(e: GeolocationPositionError) {
  if (e.code === 1) {
    stopWatch();
    set({ status: state.meters > 0 ? 'paused' : 'idle', error: 'denied' });
  } else if (state.status === 'starting') {
    // Senza segnale continua a provare: lo diciamo e basta.
    set({ error: e.code === 3 ? 'slow' : 'unavailable' });
  }
}

function stopWatch() {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
}

async function keepAwake(on: boolean) {
  try {
    if (on && !wake && 'wakeLock' in navigator) {
      wake = await (navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen');
    } else if (!on && wake) {
      await wake.release();
      wake = null;
    }
  } catch {
    wake = null;
  }
}

if (typeof document !== 'undefined') {
  // Lo schermo acceso si perde quando l'app va in secondo piano: lo richiede al ritorno.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && state.status === 'on') {
      wake = null;
      keepAwake(true);
    }
  });
}

export function geoAvailable() {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator && (typeof isSecureContext === 'undefined' || isSecureContext);
}

function watch() {
  last = null; // dopo una pausa non si conta il "salto" fatto senza tracciare
  watchId = navigator.geolocation.watchPosition(onFix, onError, { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 });
  keepAwake(true);
}

export function startWalk() {
  if (!geoAvailable()) return set({ error: 'nogeo' });
  if (state.status === 'on' || state.status === 'starting') return;
  set({ ...idle(), status: 'starting', startedAt: Date.now() });
  watch();
}

export function pauseWalk() {
  if (state.status !== 'on' && state.status !== 'starting') return;
  stopWatch();
  keepAwake(false);
  commit(true);
  set({ status: 'paused', elapsedMs: elapsedOf(state), resumedAt: 0 });
}

export function resumeWalk() {
  if (state.status !== 'paused') return;
  set({ status: 'starting', error: undefined });
  watch();
}

/** Chiude la camminata e la salva tra quelle di oggi. */
export function stopWalk() {
  if (state.status === 'idle') return null;
  stopWatch();
  keepAwake(false);
  commit(true);
  const done = { start: state.startedAt, min: Math.round(elapsedOf(state) / 60_000), m: Math.round(state.meters), steps: state.steps };
  if (done.steps > 0) addWalk(done);
  state = idle();
  listeners.forEach((l) => l());
  return done;
}

/** Solo per i test. */
export function __resetWalk() {
  stopWatch();
  last = null;
  state = idle();
}
