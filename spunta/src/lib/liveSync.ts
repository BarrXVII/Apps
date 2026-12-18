// Motore della sincronizzazione in tempo reale: ascolta il canale e manda le modifiche di "Insieme".
import { useSyncExternalStore } from 'react';
import { collSummary, getState, receiveSync, toast, updateRoom } from './store';
import { changesOf, listen, publish, sealChunks, type LiveStatus } from './live';
import { partnerName } from './couple';

let status: LiveStatus = 'off';
let lastGotAt = 0;
const subs = new Set<() => void>();
const setStatus = (s: LiveStatus) => {
  status = s;
  subs.forEach((f) => f());
};
export const useLiveStatus = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => void subs.delete(f);
    },
    () => status
  );
export const liveLastGot = () => lastGotAt;

const FULL_EVERY = 6 * 3600_000;
let stop: (() => void) | null = null;
let current = '';
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushing = false;

async function push(full = false) {
  const s = getState();
  const room = s.couple.room;
  if (!room || !s.couple.live || pushing) return;
  const since = full ? 0 : room.pushedAt ?? 0;
  const startedAt = Date.now();
  const p = changesOf(s.couple, s.core.name || 'Io', since, collSummary(s));
  if (!p) return;
  pushing = true;
  try {
    const ok = await publish(room.topic, await sealChunks(p, room.key));
    if (ok) updateRoom(full ? { pushedAt: startedAt, fullAt: startedAt } : { pushedAt: startedAt });
  } finally {
    pushing = false;
  }
}

/** Da chiamare dopo una modifica: manda le novità dopo un attimo (raggruppando i tocchi veloci). */
function schedulePush(delay = 1200) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => push(), delay);
}

function maybeFull() {
  const r = getState().couple.room;
  if (r && Date.now() - (r.fullAt ?? 0) > FULL_EVERY) push(true);
}

function sync() {
  const s = getState();
  const c = s.couple;
  const key = c.room && c.live ? `${c.room.topic}|${c.room.key}` : '';
  if (key !== current) {
    stop?.();
    stop = null;
    current = key;
    if (key && c.room) {
      stop = listen(c.room.topic, c.room.key, c.room.lastId, {
        onStatus: setStatus,
        onPayload: (p, id) => {
          const me = getState().couple.me;
          updateRoom({ lastId: id });
          if (p.from.id === me) return;
          const r = receiveSync(p);
          if (r.ok) {
            lastGotAt = Date.now();
            subs.forEach((f) => f());
            if (r.partnerNew) {
              push(true);
              toast(`Collegato in tempo reale con ${p.from.name}! 🎉`, '👫');
            }
            else if (r.added) toast(`${p.from.name || partnerName(getState().couple)}: ${r.added === 1 ? 'una novità' : `${r.added} novità`} in «Insieme»`, '👫');
          }
        },
      });
      maybeFull();
    } else setStatus('off');
  }
  // Ci sono modifiche mie non ancora mandate?
  if (c.room && c.live) {
    const since = c.room.pushedAt ?? 0;
    const dirty = c.items.some((x) => x.at > since) || c.list.some((x) => x.at > since) || Object.values(c.gone).some((t) => t > since) || (c.trades ?? []).some((t) => t.at > since);
    if (dirty) schedulePush();
  }
}

let started = false;
/** Avvia il motore (una volta sola, all'apertura dell'app). */
export function startLiveSync(subscribe: (f: () => void) => () => void) {
  if (started) return;
  started = true;
  subscribe(sync);
  sync();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      // Al ritorno nell'app: riconnessione pulita e, se serve, invio completo.
      stop?.();
      stop = null;
      current = '';
      sync();
    } else if (pushTimer) {
      clearTimeout(pushTimer);
      push();
    }
  });
}

