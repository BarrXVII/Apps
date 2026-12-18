// Scadenze in cucina: cibi e bevande con la data di scadenza.
import { addDays, diffDays, fmtDay, today, type ISODate } from './dates';
import type { PantryItem, PantryPlace } from './types';

export const PLACES: { id: PantryPlace; label: string; emoji: string }[] = [
  { id: 'frigo', label: 'Frigo', emoji: '🧊' },
  { id: 'freezer', label: 'Freezer', emoji: '❄️' },
  { id: 'dispensa', label: 'Dispensa', emoji: '🥫' },
  { id: 'bevande', label: 'Bevande', emoji: '🥤' },
];

export const FOOD_EMOJIS = ['🥛', '🧀', '🥚', '🧈', '🥩', '🍗', '🐟', '🥓', '🍞', '🍝', '🍚', '🥫', '🍪', '🍫', '🥣', '🍎', '🥦', '🥗', '🍅', '🍋', '🧃', '🥤', '💧', '🍷', '🍺', '☕', '🍦', '🍕', '🍿', '🥜'];

/** Emoji e posto indovinati dal nome o dalle categorie di Open Food Facts. */
const RULES: [RegExp, string, PantryPlace][] = [
  [/yogurt|yoghurt|skyr/i, '🥣', 'frigo'],
  [/latte(?! di cocco)|milk|panna|cream/i, '🥛', 'frigo'],
  [/formagg|cheese|mozzarell|parmig|ricotta|stracchino|grana|burrata/i, '🧀', 'frigo'],
  [/burro|butter|margarin/i, '🧈', 'frigo'],
  [/uova|uovo|eggs?\b/i, '🥚', 'frigo'],
  [/prosciut|salam|mortadell|wurstel|speck|bresaola|ham|sausage|pancett/i, '🥓', 'frigo'],
  [/pollo|tacchino|chicken|poultr/i, '🍗', 'frigo'],
  [/carne|manzo|maiale|macinat|meat|beef|pork/i, '🥩', 'frigo'],
  [/pesce|tonno|salmone|merluzz|fish|tuna|salmon|seafood/i, '🐟', 'dispensa'],
  [/gelat|ice.?cream|surgelat|frozen|bastoncin/i, '🍦', 'freezer'],
  [/pizza/i, '🍕', 'freezer'],
  [/acqua|water/i, '💧', 'bevande'],
  [/succo|juice|nettare|spremut/i, '🧃', 'bevande'],
  [/vino|wine|prosecco|spumante/i, '🍷', 'bevande'],
  [/birra|beer/i, '🍺', 'bevande'],
  [/caff[eè]|coffee|cappuccin/i, '☕', 'dispensa'],
  [/coca|aranciata|bibit|soda|tea\b|t[eè] fredd|energy|beverage|drink|bevand/i, '🥤', 'bevande'],
  [/pane|bread|piadin|crackers?|grissin|fette biscottate/i, '🍞', 'dispensa'],
  [/pasta|spaghett|penne|fusill|rigaton|tortellin|ravioli|gnocchi|lasagn/i, '🍝', 'dispensa'],
  [/riso|rice/i, '🍚', 'dispensa'],
  [/biscott|cookie|biscuit|merend|brioche|wafer/i, '🍪', 'dispensa'],
  [/cioccolat|chocolate|nutella|cacao/i, '🍫', 'dispensa'],
  [/cereal|muesli|corn ?flakes|granola/i, '🥣', 'dispensa'],
  [/pomodor|passata|sugo|pelati|tomato/i, '🍅', 'dispensa'],
  [/insalat|lattuga|rucola|salad/i, '🥗', 'frigo'],
  [/frutta|mela|banan|pera|aranc|fragol|fruit|apple/i, '🍎', 'frigo'],
  [/verdur|zucchin|carot|broccol|spinac|vegetable/i, '🥦', 'frigo'],
  [/patatin|chips|pop ?corn|snack/i, '🍿', 'dispensa'],
  [/arachid|frutta secca|nuts?\b|mandorl|noci/i, '🥜', 'dispensa'],
  [/lemon|limon/i, '🍋', 'frigo'],
  [/scatolet|legumi|fagiol|ceci|lenticch|canned/i, '🥫', 'dispensa'],
];
export function guessFood(text: string): { emoji: string; place: PantryPlace } {
  const r = RULES.find(([re]) => re.test(text));
  return r ? { emoji: r[1], place: r[2] } : { emoji: '🥫', place: 'dispensa' };
}

/* ---------- date lette dalle foto ---------- */
const MONTHS: Record<string, number> = {
  gen: 1, jan: 1, feb: 2, mar: 3, apr: 4, mag: 5, may: 5, giu: 6, jun: 6, lug: 7, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, ott: 10, oct: 10, nov: 11, dic: 12, dec: 12,
};
const pad = (n: number) => String(n).padStart(2, '0');
const lastDay = (y: number, m: number) => new Date(y, m, 0).getDate();

function mk(y: number, m: number, d: number | null): ISODate | null {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || y < 2000 || y > 2099) return null;
  const dd = d ?? lastDay(y, m);
  if (dd < 1 || dd > lastDay(y, m)) return null;
  return `${y}-${pad(m)}-${pad(dd)}`;
}

/** Corregge gli errori tipici della lettura (O al posto di 0, l al posto di 1…) solo vicino ai numeri. */
function clean(text: string) {
  return text
    .replace(/(?<=\d)[oOQD](?=[\d\s./-])|(?<=[\s./-])[oOQD](?=\d)/g, '0')
    .replace(/(?<=\d)[lIi|](?=[\d\s./-])|(?<=[\s./-])[lIi|](?=\d)/g, '1')
    .replace(/(?<=\d)[sS](?=\d)/g, '5')
    .replace(/(?<=\d)[B](?=\d)/g, '8')
    .replace(/[,·•]/g, '.');
}

export interface DateGuess {
  date: ISODate;
  /** Vicino a "scad", "entro", "exp"… */
  near: boolean;
}

/** Tutte le date plausibili nel testo letto, la più probabile per prima. */
export function findDates(raw: string, ref: ISODate = today()): DateGuess[] {
  const text = clean(raw);
  const found: { date: ISODate; at: number }[] = [];
  const push = (d: ISODate | null, at: number) => d && found.push({ date: d, at });
  let m: RegExpExecArray | null;
  // 2027-03-12
  for (const re = /\b(20\d{2})[./-](\d{1,2})[./-](\d{1,2})\b/g; (m = re.exec(text)); ) push(mk(+m[1], +m[2], +m[3]), m.index);
  // 12/03/2027, 12.03.27, 12-03-27, 12 03 27
  for (const re = /(?<![\d])(\d{1,2})\s?[./-]\s?(\d{1,2})\s?[./-]\s?(\d{4}|\d{2})(?!\d)/g; (m = re.exec(text)); ) push(mk(+m[3], +m[2], +m[1]), m.index);
  for (const re = /(?<![\d./-])(\d{2}) (\d{2}) (\d{2}|\d{4})(?![\d])/g; (m = re.exec(text)); ) push(mk(+m[3], +m[2], +m[1]), m.index);
  // 12 GEN 2027, 12GEN27, 12 JAN 27
  for (const re = /(?<!\d)(\d{1,2})\s?[./-]?\s?([A-Za-z]{3})[A-Za-z]*\.?\s?[./-]?\s?(\d{4}|\d{2})(?!\d)/g; (m = re.exec(text)); ) {
    const mo = MONTHS[m[2].toLowerCase()];
    if (mo) push(mk(+m[3], mo, +m[1]), m.index);
  }
  // GEN 2027 / 03/2027 / 03.27 (fine mese)
  for (const re = /(?<![\d./-])([A-Za-z]{3})[A-Za-z]*\.?\s?[./-]?\s?(\d{4}|\d{2})(?!\d)/g; (m = re.exec(text)); ) {
    const mo = MONTHS[m[1].toLowerCase()];
    if (mo) push(mk(+m[2], mo, null), m.index);
  }
  for (const re = /(?<![\d./-])(\d{1,2})\s?[./-]\s?(20\d{2})(?![\d./-])/g; (m = re.exec(text)); ) push(mk(+m[2], +m[1], null), m.index);
  // Date attaccate (120327) solo subito dopo una parola chiave.
  for (const re = /(?:scad\w*|entro|exp\w*|tmc|bb|best before|use by)[^\d]{0,12}(\d{2})(\d{2})(\d{2}|20\d{2})(?!\d)/gi; (m = re.exec(text)); ) push(mk(+m[3], +m[2], +m[1]), m.index);

  const keys = [...text.matchAll(/scad|entro|exp|tmc|best|use by|consum/gi)].map((k) => k.index ?? 0);
  const lo = addDays(ref, -365 * 2);
  const hi = addDays(ref, 365 * 8);
  const out: DateGuess[] = [];
  for (const f of found) {
    if (f.date < lo || f.date > hi || out.some((o) => o.date === f.date)) continue;
    out.push({ date: f.date, near: keys.some((k) => f.at - k >= 0 && f.at - k < 60) });
  }
  // Prima quelle vicino alle parole chiave, poi le future più vicine, poi le passate.
  return out.sort((a, b) => Number(b.near) - Number(a.near) || Number(b.date >= ref) - Number(a.date >= ref) || (a.date < b.date ? -1 : 1));
}

/** "Preferibilmente entro" (TMC) o "da consumarsi entro". */
export const isBestBefore = (raw: string) => /preferib|best before|\btmc\b|à consommer de préférence|mindestens/i.test(raw);

/* ---------- stato delle scadenze ---------- */
export const daysLeft = (x: Pick<PantryItem, 'expires'>, d: ISODate = today()) => diffDays(x.expires, d);

export function expiryLabel(x: Pick<PantryItem, 'expires'>, d: ISODate = today()): string {
  const n = daysLeft(x, d);
  if (n < -1) return `Scaduto da ${-n} giorni`;
  if (n === -1) return 'Scaduto ieri';
  if (n === 0) return 'Scade oggi';
  if (n === 1) return 'Scade domani';
  if (n <= 7) return `Tra ${n} giorni`;
  return fmtExp(x.expires, d);
}
export type ExpiryLevel = 'gone' | 'today' | 'soon' | 'ok';
export function expiryLevel(x: Pick<PantryItem, 'expires'>, d: ISODate = today()): ExpiryLevel {
  const n = daysLeft(x, d);
  return n < 0 ? 'gone' : n <= 1 ? 'today' : n <= 3 ? 'soon' : 'ok';
}

/** Giorno con l'anno se non è quest'anno. */
export const fmtExp = (d: ISODate, ref: ISODate = today()) => (d.slice(0, 4) === ref.slice(0, 4) ? fmtDay(d) : `${fmtDay(d)} ${d.slice(0, 4)}`);

/** Cose da usare presto (scadute o entro `days` giorni). */
export const expiringSoon = (items: PantryItem[], d: ISODate = today(), days = 2) => items.filter((x) => daysLeft(x, d) <= days).sort((a, b) => (a.expires < b.expires ? -1 : 1));

/* ---------- Open Food Facts ---------- */
export interface FoodInfo {
  name: string;
  brand?: string;
  emoji: string;
  place: PantryPlace;
  image?: string;
  quantity?: string;
}

/** Trasforma la risposta di Open Food Facts nei dati del prodotto. */
export function foodFromOFF(json: unknown): FoodInfo | null {
  const j = json as { status?: number; product?: Record<string, unknown> };
  const p = j?.product;
  if (!p || j.status === 0) return null;
  const str = (k: string) => (typeof p[k] === 'string' && (p[k] as string).trim()) || undefined;
  const name = str('product_name_it') ?? str('product_name') ?? str('generic_name_it') ?? str('generic_name');
  if (!name) return null;
  const brand = str('brands')?.split(',')[0].trim();
  const cats = Array.isArray(p.categories_tags) ? (p.categories_tags as string[]).join(' ') : '';
  const g = guessFood(`${name} ${cats}`);
  return { name, brand, ...g, image: str('image_front_small_url') ?? str('image_small_url'), quantity: str('quantity') };
}

export const OFF_FIELDS = 'product_name,product_name_it,generic_name,generic_name_it,brands,image_front_small_url,image_small_url,categories_tags,quantity';
export const offURL = (code: string) => `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`;

export async function lookupBarcode(code: string): Promise<FoodInfo | null> {
  const r = await fetch(offURL(code));
  if (!r.ok) return null;
  return foodFromOFF(await r.json());
}

/** Calendario: avviso alle 9 del giorno prima della scadenza. */
export function pantryICS(x: PantryItem): string {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Scadenze//IT', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:spunta-food-${x.id}@spunta.local`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${x.expires.replaceAll('-', '')}`,
    `SUMMARY:${esc(`${x.emoji} Scade: ${x.name}`)}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`${x.name} scade domani`)}`, 'TRIGGER:-PT15H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}
