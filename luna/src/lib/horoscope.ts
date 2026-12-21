// Oroscopo lunare giocoso: segno + fase reale della luna + fase del ciclo.
// Solo per divertimento: i testi sono combinati in modo deterministico dal giorno.
import type { Phase } from './cycle';
import { fromISO, today, type ISODate } from './dates';
import { MOON_PHASES, moonPhase } from './fun';

export type SignId =
  | 'aries' | 'taurus' | 'gemini' | 'cancer' | 'leo' | 'virgo'
  | 'libra' | 'scorpio' | 'sagittarius' | 'capricorn' | 'aquarius' | 'pisces';

export interface Sign {
  id: SignId;
  name: string;
  emoji: string;
  /** Primo giorno del segno [mese, giorno]. */
  from: [number, number];
  element: 'Fuoco' | 'Terra' | 'Aria' | 'Acqua';
  lines: [string, string, string];
}

export const SIGNS: Sign[] = [
  { id: 'aries', name: 'Ariete', emoji: '♈', from: [3, 21], element: 'Fuoco', lines: ['La tua grinta oggi apre porte che sembravano chiuse.', 'Hai voglia di partire in quarta: scegli una sola cosa e falla bene.', "Un po' di impazienza nell'aria: respira prima di rispondere."] },
  { id: 'taurus', name: 'Toro', emoji: '♉', from: [4, 20], element: 'Terra', lines: ['Il comfort è la tua superpotenza: coccolati senza sensi di colpa.', 'Costanza premiata: quello che coltivi da tempo dà un piccolo frutto.', 'Una cena buona e una coperta morbida risolvono più di quanto pensi.'] },
  { id: 'gemini', name: 'Gemelli', emoji: '♊', from: [5, 21], element: 'Aria', lines: ['Mille idee in testa: scrivile, domani sceglierai le migliori.', 'Una chiacchierata inaspettata ti mette di buon umore.', 'Curiosità alle stelle: impara una cosa nuova, anche piccola.'] },
  { id: 'cancer', name: 'Cancro', emoji: '♋', from: [6, 21], element: 'Acqua', lines: ['La tua sensibilità oggi è un radar: fidati di quello che senti.', 'Casa dolce casa: un angolo ordinato ti fa respirare meglio.', 'Qualcuno ha bisogno della tua dolcezza, ma ricordati anche di te.'] },
  { id: 'leo', name: 'Leone', emoji: '♌', from: [7, 23], element: 'Fuoco', lines: ['Brilli anche senza accorgertene: accetta i complimenti.', 'Giornata da protagonista: indossa quello che ti fa sentire bella.', 'Il tuo calore contagia chi ti sta vicino.'] },
  { id: 'virgo', name: 'Vergine', emoji: '♍', from: [8, 23], element: 'Terra', lines: ['Una lista ben fatta oggi vale oro.', 'Perfetto non serve: "fatto bene" basta e avanza.', 'Prenditi cura dei dettagli, ma lascia spazio a una sorpresa.'] },
  { id: 'libra', name: 'Bilancia', emoji: '♎', from: [9, 23], element: 'Aria', lines: ["Cerchi armonia: trovala in una cosa bella da guardare.", 'Una decisione rimandata oggi diventa più leggera.', 'Il tuo fascino diplomatico scioglie una piccola tensione.'] },
  { id: 'scorpio', name: 'Scorpione', emoji: '♏', from: [10, 23], element: 'Acqua', lines: ['Intuito affilato: leggi tra le righe.', 'Emozioni intense, ma sono anche la tua forza.', 'Un segreto ben custodito ti fa sorridere.'] },
  { id: 'sagittarius', name: 'Sagittario', emoji: '♐', from: [11, 22], element: 'Fuoco', lines: ["Voglia d'avventura: anche una strada nuova per tornare a casa vale.", 'Il tuo ottimismo oggi è contagioso.', 'Sogna in grande e fai il primo passo piccolo.'] },
  { id: 'capricorn', name: 'Capricorno', emoji: '♑', from: [12, 22], element: 'Terra', lines: ['Passo dopo passo arrivi in cima, come sempre.', "Oggi concediti di essere fiera di quanto hai fatto.", 'Ricordati che anche il riposo fa parte del piano.'] },
  { id: 'aquarius', name: 'Acquario', emoji: '♒', from: [1, 20], element: 'Aria', lines: ['Idee originali in arrivo: non censurarle.', 'Un gesto gentile verso qualcuno torna indietro moltiplicato.', 'Ti senti un po\' fuori dal coro? È proprio lì che brilli.'] },
  { id: 'pisces', name: 'Pesci', emoji: '♓', from: [2, 19], element: 'Acqua', lines: ['Fantasia in libertà: musica, disegno o un bel film.', 'Sogni vividi: annotali al risveglio.', 'La tua empatia oggi è un abbraccio per chi ti sta vicino.'] },
];

export const signById = (id: SignId) => SIGNS.find((s) => s.id === id)!;

/** Segno zodiacale dalla data di nascita. */
export function signFromDate(d: ISODate): SignId {
  const dt = fromISO(d);
  const md = (dt.getMonth() + 1) * 100 + dt.getDate();
  const sorted = [...SIGNS].sort((a, b) => a.from[0] * 100 + a.from[1] - (b.from[0] * 100 + b.from[1]));
  let cur = sorted[sorted.length - 1]; // Capricorno, che scavalca l'anno
  for (const s of sorted) if (md >= s.from[0] * 100 + s.from[1]) cur = s;
  return cur.id;
}

const MOON_LINES = [
  'Con la luna nuova è il momento di un desiderio: pensalo forte.',
  'La luna crescente spinge i progetti: semina un\'intenzione.',
  'Primo quarto: un piccolo ostacolo si supera con leggerezza.',
  'La luna quasi piena chiede pazienza: manca poco.',
  'Luna piena: le emozioni sono amplificate, festeggia qualcosa.',
  'La luna inizia a calare: condividi quello che hai.',
  "Ultimo quarto: lascia andare un pensiero che pesa.",
  'Luna calante: rallenta e ricarica le batterie.',
];

const CYCLE_LINES: Record<Phase | 'pregnancy' | 'none', string> = {
  menstrual: 'Il tuo corpo chiede calma: oggi le stelle approvano il divano.',
  follicular: "L'energia sale: le stelle ti vedono piena di iniziativa.",
  ovulatory: 'Sei magnetica: è il giorno perfetto per farti notare.',
  luteal: 'Introspezione in arrivo: proteggi i tuoi spazi con dolcezza.',
  pregnancy: 'Stai crescendo una piccola stella: le altre ti fanno il tifo.',
  none: 'Le stelle ti augurano una giornata leggera.',
};

const COLORS = ['Rosa cipria', 'Lavanda', 'Pesca', 'Verde salvia', 'Azzurro cielo', 'Corallo', 'Oro', 'Bianco latte', 'Lilla', 'Albicocca', 'Blu notte', 'Menta'];
const RITUALS = [
  'una tisana calda', 'dieci minuti di stretching', 'una passeggiata al tramonto', 'una playlist che ami',
  'un bagno o una doccia lunga', 'scrivere tre cose belle', 'un messaggio a un\'amica', 'una maschera viso',
  'andare a letto mezz\'ora prima', 'un pezzo di cioccolato fondente', 'ballare da sola in camera', 'un libro e una coperta',
];
const AREAS = ['Amore', 'Energia', 'Benessere', 'Fortuna'] as const;

/** Numero pseudo-casuale stabile per giorno e segno. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export interface Horoscope {
  sign: Sign;
  moon: (typeof MOON_PHASES)[number] & { illumination: number };
  text: string[];
  stars: { area: (typeof AREAS)[number]; value: number }[];
  color: string;
  number: number;
  ritual: string;
}

export function horoscope(sign: SignId, phase: Phase | 'pregnancy' | null, date: ISODate = today()): Horoscope {
  const s = signById(sign);
  const rnd = seeded(`${date}:${sign}`);
  const moon = moonPhase(new Date(fromISO(date).getTime() + 12 * 3600_000));
  const idx = MOON_PHASES.findIndex((m) => m.name === moon.name);
  const boost = phase === 'ovulatory' || phase === 'follicular' ? 1 : phase === 'menstrual' ? -1 : 0;
  return {
    sign: s,
    moon,
    text: [s.lines[Math.floor(rnd() * 3)], MOON_LINES[idx], CYCLE_LINES[phase ?? 'none']],
    stars: AREAS.map((area) => ({ area, value: Math.max(2, Math.min(5, 2 + Math.floor(rnd() * 4) + (area === 'Energia' ? boost : 0))) })),
    color: COLORS[Math.floor(rnd() * COLORS.length)],
    number: 1 + Math.floor(rnd() * 33),
    ritual: RITUALS[Math.floor(rnd() * RITUALS.length)],
  };
}

export const HOROSCOPE_DISCLAIMER = "Solo per divertimento: l'oroscopo non ha basi scientifiche e non dice nulla sulla tua salute.";
