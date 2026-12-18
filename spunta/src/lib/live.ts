// Sincronizzazione in tempo reale tra i due telefoni di "Insieme".
// Passa da una bacheca pubblica gratuita (ntfy.sh) con un nome segreto; i dati partono già cifrati
// (AES-GCM, chiave che hanno solo i due telefoni), quindi il servizio vede solo caratteri senza senso.
// Funziona mentre l'app è aperta; i messaggi restano sulla bacheca circa 12 ore.
import type { Couple, ListItem, SplitItem, CollSummary } from './types';
import type { SyncPayload } from './couple';

export const LIVE_HOST = 'https://ntfy.sh';
/** Lunghezza massima di un messaggio sulla bacheca (il servizio accetta fino a 4096 byte). */
export const MAX_MSG = 3800;
const PREFIX = 'S1.';

const b64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
const unb64 = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

export function newRoom() {
  const r = crypto.getRandomValues(new Uint8Array(18));
  const k = crypto.getRandomValues(new Uint8Array(32));
  return { topic: 'spunta-' + b64(r).replaceAll('-', 'x').replaceAll('_', 'y'), key: b64(k) };
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  return new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());
}
const keyOf = (key: string) => crypto.subtle.importKey('raw', unb64(key) as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);

/** Comprime e cifra: ne esce testo che solo chi ha la chiave può leggere. */
export async function seal(obj: unknown, key: string): Promise<string> {
  let raw = new TextEncoder().encode(JSON.stringify(obj));
  const z = typeof CompressionStream !== 'undefined';
  if (z) raw = await pipe(raw, new CompressionStream('deflate-raw'));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(key), raw as BufferSource));
  const out = new Uint8Array(13 + ct.length);
  out[0] = z ? 1 : 0;
  out.set(iv, 1);
  out.set(ct, 13);
  return PREFIX + b64(out);
}

export async function open<T>(text: string, key: string): Promise<T | null> {
  if (!text.startsWith(PREFIX)) return null;
  try {
    const all = unb64(text.slice(PREFIX.length));
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(1, 13) }, await keyOf(key), all.subarray(13)));
    const raw = all[0] === 1 ? await pipe(plain, new DecompressionStream('deflate-raw')) : plain;
    return JSON.parse(new TextDecoder().decode(raw)) as T;
  } catch {
    return null;
  }
}

/** Cosa c'è da mandare: tutto, oppure solo quello cambiato dopo `since`. */
export function changesOf(c: Couple, myName: string, since = 0, coll?: CollSummary): SyncPayload | null {
  const items = c.items.filter((x) => x.at > since);
  const list = c.list.filter((x) => x.at > since);
  const gone = Object.fromEntries(Object.entries(c.gone).filter(([, t]) => t > since));
  const trades = (c.trades ?? []).filter((t) => t.at > since);
  if (since && !items.length && !list.length && !trades.length && !Object.keys(gone).length) return null;
  return { v: 1, from: { id: c.me, name: myName }, to: { id: c.partner, name: c.partner ? c.names[c.partner] : undefined }, items, list, gone, at: Date.now(), trades, coll };
}

/** Divide un aggiornamento in pezzi che stanno in un messaggio della bacheca, già cifrati. */
export async function sealChunks(p: SyncPayload, key: string): Promise<string[]> {
  const whole = await seal(p, key);
  if (whole.length <= MAX_MSG) return [whole];
  const entries: ({ k: 'i'; x: SplitItem } | { k: 'l'; x: ListItem })[] = [...p.items.map((x) => ({ k: 'i' as const, x })), ...p.list.map((x) => ({ k: 'l' as const, x }))];
  if (entries.length <= 1) return [whole];
  const half = Math.ceil(entries.length / 2);
  const part = (es: typeof entries, gone: Record<string, number>): SyncPayload => ({
    ...p,
    items: es.filter((e) => e.k === 'i').map((e) => e.x as SplitItem),
    list: es.filter((e) => e.k === 'l').map((e) => e.x as ListItem),
    gone,
  });
  return [...(await sealChunks(part(entries.slice(0, half), p.gone), key)), ...(await sealChunks(part(entries.slice(half), {}), key))];
}

/* ---------- collegamento alla bacheca ---------- */
export type LiveStatus = 'off' | 'connecting' | 'on' | 'error';

export interface LiveHandlers {
  onPayload: (p: SyncPayload, msgId: string) => void;
  onStatus: (s: LiveStatus) => void;
}

/** Ascolta la bacheca; si ricollega da solo. Restituisce la funzione per smettere. */
export function listen(topic: string, key: string, since: string | undefined, h: LiveHandlers): () => void {
  let es: EventSource | null = null;
  let stopped = false;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let last = since;
  let wait = 2000;
  let fails = 0;
  const connect = () => {
    if (stopped) return;
    h.onStatus('connecting');
    es = new EventSource(`${LIVE_HOST}/${topic}/sse?since=${encodeURIComponent(last ?? '12h')}`);
    es.onopen = () => {
      wait = 2000;
      fails = 0;
      h.onStatus('on');
    };
    es.onmessage = async (ev) => {
      try {
        const m = JSON.parse(ev.data) as { id: string; event: string; message?: string };
        if (m.event !== 'message' || !m.message) return;
        last = m.id;
        const p = await open<SyncPayload>(m.message, key);
        if (p?.v === 1) h.onPayload(p, m.id);
      } catch {
        /* messaggio non nostro */
      }
    };
    es.onerror = () => {
      es?.close();
      if (stopped) return;
      // Una connessione che si chiude e si riapre è normale: "senza connessione" solo dopo vari tentativi.
      h.onStatus(++fails >= 3 ? 'error' : 'connecting');
      retry = setTimeout(connect, wait);
      wait = Math.min(wait * 2, 60_000);
    };
  };
  connect();
  return () => {
    stopped = true;
    if (retry) clearTimeout(retry);
    es?.close();
    h.onStatus('off');
  };
}

export async function publish(topic: string, texts: string[]): Promise<boolean> {
  let ok = true;
  for (const t of texts) {
    try {
      const r = await fetch(`${LIVE_HOST}/${topic}`, { method: 'POST', body: t });
      ok &&= r.ok;
    } catch {
      ok = false;
    }
  }
  return ok;
}
