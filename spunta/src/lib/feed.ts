// Attualità per Pippo, da Wikipedia in italiano (API pubbliche, senza account).
// - "più letti": di cosa si parla in questi giorni (notizie, spettacolo, sport, social…);
// - "accadde oggi": eventi storici di questo giorno.
// Una sola richiesta al giorno, salvata in localStorage; senza internet si usano le curiosità interne.
import { today } from './dates';

export interface FeedItem {
  id: string;
  kind: 'trend' | 'onthisday' | 'news';
  text: string;
  title?: string;
  url?: string;
}

const KEY = 'spunta-feed-v1';
const SKIP = /^(Pagina principale|Speciale:|Special:|Wikipedia:|File:|Portale:|Aiuto:|Categoria:)/;

const firstSentence = (s: string, max = 230) => {
  const clean = s.replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(.{40,}?[.!?])(\s|$)/);
  const one = m ? m[1] : clean;
  return one.length > max ? one.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : one;
};
const stripHtml = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

/* eslint-disable @typescript-eslint/no-explicit-any */
export function parseFeatured(j: any): FeedItem[] {
  const out: FeedItem[] = [];
  for (const a of (j?.mostread?.articles ?? []).slice(0, 25)) {
    const title = a?.titles?.normalized ?? a?.normalizedtitle ?? a?.title;
    if (!title || SKIP.test(title) || !a.extract) continue;
    out.push({ id: `t:${title}`, kind: 'trend', title, text: firstSentence(a.extract), url: a?.content_urls?.mobile?.page });
  }
  for (const n of (j?.news ?? []).slice(0, 8)) {
    const text = n?.story ? stripHtml(n.story).trim() : '';
    if (text) out.push({ id: `n:${text.slice(0, 40)}`, kind: 'news', text: firstSentence(text, 260) });
  }
  out.push(...parseOnThisDay(j?.onthisday));
  return out;
}

export function parseOnThisDay(list: any): FeedItem[] {
  const out: FeedItem[] = [];
  for (const e of (Array.isArray(list) ? list : []).slice(0, 20)) {
    if (!e?.text || !e?.year) continue;
    out.push({ id: `o:${e.year}:${String(e.text).slice(0, 30)}`, kind: 'onthisday', title: String(e.year), text: firstSentence(String(e.text), 220) });
  }
  return out;
}

async function getJson(url: string, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json' } });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

let loading: Promise<FeedItem[]> | null = null;

/** Notizie di oggi (dalla copia salvata o da Wikipedia). Lista vuota se non disponibili. */
export function loadFeed(): Promise<FeedItem[]> {
  const day = today();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (saved?.day === day && Array.isArray(saved.items)) return Promise.resolve(saved.items);
  } catch {
    /* */
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve([]);
  return (loading ??= (async () => {
    const [y, m, d] = day.split('-');
    let items = parseFeatured(await getJson(`https://it.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`));
    if (!items.some((x) => x.kind === 'onthisday')) {
      const otd = await getJson(`https://it.wikipedia.org/api/rest_v1/feed/onthisday/events/${m}/${d}`);
      items = [...items, ...parseOnThisDay(otd?.events)];
    }
    if (items.length) {
      try {
        localStorage.setItem(KEY, JSON.stringify({ day, items }));
      } catch {
        /* */
      }
    }
    loading = null;
    return items;
  })());
}
