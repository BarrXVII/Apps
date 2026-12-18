// Viaggi e valigia: liste suggerite in base al tipo di viaggio, alla durata e al mezzo.
import { diffDays, fromISO, today, type ISODate } from './dates';
import { uid, type Capsule, type PackCat, type PackItem, type Transport, type Trip, type TripCheck, type TripKind } from './types';

export const PACK_CATS: { id: PackCat; label: string; emoji: string }[] = [
  { id: 'documenti', label: 'Documenti e soldi', emoji: '🪪' },
  { id: 'vestiti', label: 'Vestiti', emoji: '👕' },
  { id: 'igiene', label: 'Bagno', emoji: '🪥' },
  { id: 'salute', label: 'Salute', emoji: '💊' },
  { id: 'tech', label: 'Elettronica', emoji: '🔌' },
  { id: 'extra', label: 'Altro', emoji: '🎒' },
];

export const TRIP_KINDS: { id: TripKind; label: string; emoji: string }[] = [
  { id: 'mare', label: 'Mare', emoji: '🏖️' },
  { id: 'montagna', label: 'Montagna', emoji: '⛰️' },
  { id: 'neve', label: 'Neve', emoji: '🎿' },
  { id: 'citta', label: 'Città', emoji: '🏙️' },
  { id: 'lavoro', label: 'Lavoro', emoji: '💼' },
  { id: 'campeggio', label: 'Campeggio', emoji: '⛺' },
];

export const TRANSPORTS: { id: Transport; label: string; emoji: string }[] = [
  { id: 'aereo', label: 'Aereo', emoji: '✈️' },
  { id: 'treno', label: 'Treno', emoji: '🚆' },
  { id: 'auto', label: 'Auto', emoji: '🚗' },
  { id: 'nave', label: 'Nave', emoji: '⛴️' },
  { id: 'bus', label: 'Bus', emoji: '🚌' },
];

export const TRIP_EMOJIS = ['🧳', '✈️', '🏖️', '⛰️', '🏙️', '🗼', '🗽', '🏰', '🌴', '🎿', '⛺', '🚗', '🚆', '🛳️', '🎡', '🍕', '🌍', '❤️'];

type Seed = [name: string, emoji: string, cat: PackCat, qty?: number | ((n: number) => number)];
const perDay = (max = 7) => (n: number) => Math.max(1, Math.min(max, n + 1));

const BASE: Seed[] = [
  ['Carta d’identità', '🪪', 'documenti'],
  ['Portafoglio e carte', '💳', 'documenti'],
  ['Chiavi di casa', '🔑', 'documenti'],
  ['Mutande', '🩲', 'vestiti', perDay(10)],
  ['Calzini', '🧦', 'vestiti', perDay(10)],
  ['Magliette', '👕', 'vestiti', perDay(7)],
  ['Pantaloni', '👖', 'vestiti', (n) => Math.max(1, Math.min(3, Math.ceil(n / 3)))],
  ['Pigiama', '🌙', 'vestiti'],
  ['Felpa', '🧥', 'vestiti'],
  ['Scarpe comode', '👟', 'vestiti'],
  ['Spazzolino e dentifricio', '🪥', 'igiene'],
  ['Deodorante', '🧴', 'igiene'],
  ['Shampoo e bagnoschiuma', '🧼', 'igiene'],
  ['Spazzola o pettine', '💇', 'igiene'],
  ['Medicine di tutti i giorni', '💊', 'salute'],
  ['Cerotti', '🩹', 'salute'],
  ['Caricabatterie del telefono', '🔌', 'tech'],
  ['Power bank', '🔋', 'tech'],
  ['Cuffie', '🎧', 'tech'],
  ['Borraccia', '🥤', 'extra'],
  ['Sacchetto per i panni sporchi', '🛍️', 'extra'],
];

const BY_KIND: Record<TripKind, Seed[]> = {
  mare: [['Costume', '🩱', 'vestiti', 2], ['Telo mare', '🏖️', 'extra'], ['Crema solare', '🧴', 'salute'], ['Occhiali da sole', '🕶️', 'extra'], ['Infradito', '🩴', 'vestiti'], ['Cappello', '👒', 'vestiti'], ['Doposole', '🧴', 'igiene']],
  montagna: [['Scarponcini', '🥾', 'vestiti'], ['Giacca a vento', '🧥', 'vestiti'], ['Zaino piccolo', '🎒', 'extra'], ['Crema solare', '🧴', 'salute'], ['Pile', '🧶', 'vestiti']],
  neve: [['Giacca da neve', '🧥', 'vestiti'], ['Pantaloni da neve', '👖', 'vestiti'], ['Guanti', '🧤', 'vestiti'], ['Berretto', '🧢', 'vestiti'], ['Sciarpa o scaldacollo', '🧣', 'vestiti'], ['Calzettoni', '🧦', 'vestiti', 3], ['Burrocacao', '💄', 'salute'], ['Maschera o occhiali', '🥽', 'extra']],
  citta: [['Scarpe per camminare', '👟', 'vestiti'], ['Ombrello', '☂️', 'extra'], ['Vestito per la sera', '👗', 'vestiti'], ['Zainetto', '🎒', 'extra']],
  lavoro: [['Computer', '💻', 'tech'], ['Caricatore del computer', '🔌', 'tech'], ['Camicie', '👔', 'vestiti', perDay(5)], ['Scarpe eleganti', '👞', 'vestiti'], ['Biglietti da visita', '📇', 'documenti'], ['Documenti di lavoro', '📁', 'documenti']],
  campeggio: [['Tenda', '⛺', 'extra'], ['Sacco a pelo', '🛌', 'extra'], ['Torcia', '🔦', 'tech'], ['Antizanzare', '🦟', 'salute'], ['Coltellino', '🔪', 'extra'], ['Fornelletto', '🔥', 'extra']],
};

const BY_TRANSPORT: Record<Transport, Seed[]> = {
  aereo: [['Carta d’imbarco', '🎫', 'documenti'], ['Passaporto (se serve)', '🛂', 'documenti'], ['Liquidi in busta (max 100 ml)', '🧪', 'igiene'], ['Cuscino da viaggio', '💤', 'extra']],
  treno: [['Biglietto del treno', '🎫', 'documenti'], ['Snack per il viaggio', '🥨', 'extra']],
  auto: [['Patente', '🚘', 'documenti'], ['Libretto e assicurazione', '📄', 'documenti'], ['Caricatore da auto', '🔌', 'tech'], ['Playlist scaricata', '🎵', 'tech']],
  nave: [['Biglietto della nave', '🎫', 'documenti'], ['Pastiglie per il mal di mare', '💊', 'salute']],
  bus: [['Biglietto del bus', '🎫', 'documenti'], ['Snack per il viaggio', '🥨', 'extra']],
};

const CHECKS_BASE = ['Butta la spazzatura', 'Svuota il frigo di quello che scade', 'Chiudi il gas e l’acqua', 'Stacca le prese', 'Innaffia le piante o chiedi a qualcuno', 'Chiudi finestre e porte', 'Scarica mappe e musica offline'];
const CHECKS_BY: Partial<Record<Transport, string[]>> = {
  aereo: ['Fai il check-in online', 'Pesa la valigia'],
  treno: ['Controlla l’orario del treno'],
  auto: ['Fai benzina e controlla le gomme'],
};

/** Notti del viaggio (almeno 1). */
export const nightsOf = (t: Pick<Trip, 'from' | 'to'>) => (t.from && t.to ? Math.max(1, diffDays(t.to, t.from)) : 3);

/** Lista suggerita: senza doppioni, con le quantità adatte alla durata. */
export function suggestItems(kinds: TripKind[], transport: Transport, nights: number): PackItem[] {
  const seen = new Set<string>();
  const out: PackItem[] = [];
  for (const [name, emoji, cat, q] of [...BASE, ...kinds.flatMap((k) => BY_KIND[k]), ...BY_TRANSPORT[transport]]) {
    if (seen.has(name)) continue;
    seen.add(name);
    out.push({ id: uid(), name, emoji, cat, qty: typeof q === 'function' ? q(nights) : (q ?? 1), packed: false });
  }
  return out;
}

export function suggestChecks(transport: Transport): TripCheck[] {
  return [...(CHECKS_BY[transport] ?? []), ...CHECKS_BASE].map((text) => ({ id: uid(), text, done: false }));
}

/** Emoji per un oggetto scritto a mano. */
const GUESS: [RegExp, string, PackCat][] = [
  [/maglia|t-?shirt|top/i, '👕', 'vestiti'], [/camicia/i, '👔', 'vestiti'], [/pantalon|jeans|leggings/i, '👖', 'vestiti'], [/gonna|vestit/i, '👗', 'vestiti'],
  [/scarp|sneaker|stival/i, '👟', 'vestiti'], [/costume|bikini/i, '🩱', 'vestiti'], [/giacc|cappott|giubb/i, '🧥', 'vestiti'], [/calz/i, '🧦', 'vestiti'], [/cappell|berretto/i, '🧢', 'vestiti'],
  [/trucc|mascara|rossett/i, '💄', 'igiene'], [/profum/i, '🌸', 'igiene'], [/rasoio|lamett/i, '🪒', 'igiene'], [/phon|asciugacap|piastra/i, '💨', 'igiene'], [/crema|lozione/i, '🧴', 'igiene'], [/lenti|occhiali/i, '👓', 'salute'],
  [/medicin|farmac|pillol|tachipirina|vitamin/i, '💊', 'salute'], [/caric|cavo|adattat|presa/i, '🔌', 'tech'], [/computer|portatile|pc|laptop/i, '💻', 'tech'], [/tablet|ipad|kindle/i, '📱', 'tech'], [/macchina fotografica|fotocamera/i, '📷', 'tech'],
  [/passaport|document|carta d|patente|bigliett/i, '🎫', 'documenti'], [/soldi|contanti|bancomat|carta di credito/i, '💶', 'documenti'],
  [/libro|romanzo/i, '📚', 'extra'], [/gioc|carte da gioco/i, '🎲', 'extra'], [/ombrell/i, '☂️', 'extra'], [/regal/i, '🎁', 'extra'], [/cibo|snack|panin/i, '🥪', 'extra'],
];
export function guessItem(name: string): { emoji: string; cat: PackCat } {
  const g = GUESS.find(([r]) => r.test(name));
  return g ? { emoji: g[1], cat: g[2] } : { emoji: '📦', cat: 'extra' };
}

export const packedCount = (t: Trip) => t.items.filter((i) => i.packed).length;
export const isFull = (t: Trip) => t.items.length > 0 && t.items.every((i) => i.packed);

/** Capsula per la valigia chiusa: più è grande, più è rara. */
export function tripReward(t: Trip): Capsule {
  const n = t.items.length;
  return n >= 40 ? 'diamond' : n >= 25 ? 'gold' : n >= 10 ? 'silver' : 'bronze';
}

/** Testo del conto alla rovescia. */
export function countdown(t: Trip, d: ISODate = today()): string {
  if (!t.from) return 'Senza data';
  const n = diffDays(t.from, d);
  if (n > 1) return `Mancano ${n} giorni`;
  if (n === 1) return 'Si parte domani!';
  if (n === 0) return 'Si parte oggi!';
  if (t.to && d <= t.to) return 'In viaggio 🌴';
  return 'Viaggio finito';
}

export const isPast = (t: Trip, d: ISODate = today()) => !!(t.to ?? t.from) && (t.to ?? t.from)! < d;

/** Viaggi in arrivo (entro `days` giorni) con la valigia ancora aperta. */
export const tripsSoon = (trips: Trip[], d: ISODate = today(), days = 3) =>
  trips.filter((t) => t.from && !isFull(t) && diffDays(t.from, d) >= 0 && diffDays(t.from, d) <= days);

const pad = (n: number) => String(n).padStart(2, '0');
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/** Il viaggio nel Calendario: dal giorno di partenza al ritorno, con un avviso la sera prima alle 18. */
export function tripICS(t: Trip): string {
  const from = t.from ?? today();
  const end = fromISO(t.to ?? from);
  end.setDate(end.getDate() + 1);
  const ymd = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Spunta//Viaggi//IT', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', `UID:spunta-trip-${t.id}@spunta.local`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${from.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${ymd(end)}`,
    `SUMMARY:${esc(`${t.emoji} ${t.dest}`)}`,
  ];
  const desc = [t.time && `Partenza alle ${t.time}`, t.stay && `Alloggio: ${t.stay}`, t.booking && `Prenotazione: ${t.booking}`, t.note].filter(Boolean).join('\n');
  if (desc) lines.push(`DESCRIPTION:${esc(desc)}`);
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`Domani si parte per ${t.dest}: hai fatto la valigia?`)}`, 'TRIGGER:-PT6H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR');
  return lines.join('\r\n');
}
