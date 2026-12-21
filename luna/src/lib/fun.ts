// Svago: widget, minigiochi e i loro dati (salvati con le impostazioni).
import { addDays, diffDays, today, type ISODate } from './dates';
import type { SignId } from './horoscope';

export type WidgetId = 'moon' | 'horoscope' | 'water' | 'habits' | 'gratitude' | 'breathing';

export const WIDGETS: { id: WidgetId; name: string; emoji: string }[] = [
  { id: 'moon', name: 'Frase e fase della luna', emoji: '🌙' },
  { id: 'horoscope', name: 'Oroscopo lunare', emoji: '🔮' },
  { id: 'water', name: 'Acqua', emoji: '💧' },
  { id: 'habits', name: 'Abitudini', emoji: '✅' },
  { id: 'gratitude', name: 'Gratitudine', emoji: '🌻' },
  { id: 'breathing', name: 'Respirazione', emoji: '🫧' },
];

export interface Habit {
  id: string;
  label: string;
  emoji: string;
}

export interface WordState {
  date: ISODate;
  guesses: string[];
  done: boolean;
}

export interface FunData {
  /** Widget mostrati in fondo alla home, in ordine. */
  homeWidgets: WidgetId[];
  waterGoal: number;
  water: Record<ISODate, number>;
  habits: Habit[];
  habitLog: Record<ISODate, string[]>;
  gratitude: Record<ISODate, string[]>;
  quizBest: number;
  quizPlayed: number;
  memoryBest: Record<string, { moves: number; seconds: number }>;
  bubblesBest: number;
  word?: WordState;
  wordStats: { played: number; won: number; streak: number; best: number; lastWin?: ISODate };
  /** Segno zodiacale per l'oroscopo lunare. */
  sign?: SignId;
  /** Unisci i fiori: punteggio migliore e livello più alto raggiunto. */
  mergeBest: number;
  mergeTop: number;
  /** Puzzle scorrevole: record per misura della griglia ("3", "4", "5"). */
  puzzleBest: Record<string, { moves: number; seconds: number }>;
  /** Trova le differenze: tempo migliore (s) per scena. */
  diffBest: Record<string, number>;
  snakeBest: number;
}

export const DEFAULT_HABITS: Habit[] = [
  { id: 'h_vitamins', label: 'Vitamine', emoji: '💊' },
  { id: 'h_walk', label: 'Camminata', emoji: '🚶‍♀️' },
  { id: 'h_stretch', label: 'Stretching', emoji: '🧘' },
  { id: 'h_veggies', label: 'Frutta e verdura', emoji: '🥦' },
  { id: 'h_noscreen', label: 'Niente telefono a letto', emoji: '📵' },
];

export const DEFAULT_FUN: FunData = {
  homeWidgets: ['moon', 'water'],
  waterGoal: 8,
  water: {},
  habits: DEFAULT_HABITS,
  habitLog: {},
  gratitude: {},
  quizBest: 0,
  quizPlayed: 0,
  memoryBest: {},
  bubblesBest: 0,
  wordStats: { played: 0, won: 0, streak: 0, best: 0 },
  mergeBest: 0,
  mergeTop: 0,
  puzzleBest: {},
  diffBest: {},
  snakeBest: 0,
};

export function funOf(s: { fun?: Partial<FunData> } | null | undefined): FunData {
  const f = s?.fun ?? {};
  return { ...DEFAULT_FUN, ...f, wordStats: { ...DEFAULT_FUN.wordStats, ...(f.wordStats ?? {}) } };
}

/** Giorni consecutivi fino a oggi (o ieri, se oggi non è ancora segnato). */
export function streak(has: (d: ISODate) => boolean, now: ISODate = today()): number {
  let d = has(now) ? now : addDays(now, -1);
  let n = 0;
  while (has(d) && n < 3650) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/* ---------- Luna reale ---------- */

const SYNODIC = 29.530588853;
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);

export const MOON_PHASES = [
  { name: 'Luna nuova', emoji: '🌑', text: 'Tempo di nuovi inizi e di intenzioni.' },
  { name: 'Luna crescente', emoji: '🌒', text: 'Le idee prendono forma: fai un piccolo passo.' },
  { name: 'Primo quarto', emoji: '🌓', text: 'Momento di agire e superare un ostacolo.' },
  { name: 'Gibbosa crescente', emoji: '🌔', text: 'Quasi piena: aggiusta, rifinisci, abbi pazienza.' },
  { name: 'Luna piena', emoji: '🌕', text: 'Luce piena: celebra quello che hai fatto.' },
  { name: 'Gibbosa calante', emoji: '🌖', text: 'Tempo di gratitudine e condivisione.' },
  { name: 'Ultimo quarto', emoji: '🌗', text: 'Lascia andare ciò che non serve più.' },
  { name: 'Luna calante', emoji: '🌘', text: 'Rallenta, riposa e ricaricati.' },
];

export function moonPhase(date = new Date()) {
  const age = ((((date.getTime() - NEW_MOON_REF) / 86400000) % SYNODIC) + SYNODIC) % SYNODIC;
  const idx = Math.floor(((age + SYNODIC / 16) / SYNODIC) * 8) % 8;
  const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  return { ...MOON_PHASES[idx], age, illumination, daysToFull: Math.round((((SYNODIC / 2 - age) % SYNODIC) + SYNODIC) % SYNODIC) };
}

/* ---------- Frasi del giorno ---------- */

export const QUOTES = [
  'Il tuo corpo non è un problema da risolvere: è una casa da ascoltare.',
  'Riposare è produttivo quanto fare.',
  'Puoi essere un capolavoro e un lavoro in corso, nello stesso momento.',
  'Oggi basta fare del tuo meglio, anche se il tuo meglio è poco.',
  'Ogni fase ha la sua forza, anche quella lenta.',
  'Trattati con la gentilezza che riservi alle persone che ami.',
  'Non devi meritarti il riposo.',
  'Piccoli passi sono comunque passi.',
  'Bevi un bicchiere d’acqua e fai un respiro profondo: ricominciamo da qui.',
  'La luna non brilla sempre piena, eppure è sempre lì.',
  'Ascolta cosa ti chiede il corpo prima che debba urlarlo.',
  'Va bene dire di no.',
  'Sei più forte di quanto pensi, e anche più delicata: entrambe le cose sono belle.',
  'Fai una cosa oggi di cui la te di domani ti ringrazierà.',
  'Le emozioni sono ospiti: lasciale entrare, poi lasciale andare.',
  'Celebra i progressi, non solo i traguardi.',
  'La calma è una scelta che si allena.',
  'Non paragonare il tuo capitolo 1 al capitolo 20 di qualcun altro.',
  'Il sole sorge anche dopo la notte più lunga.',
  'Prenditi cura di te come di un fiore: luce, acqua e pazienza.',
  'Sei abbastanza, esattamente così.',
  'Oggi scegli una cosa sola e falla con calma.',
  'Ridere è una medicina gratuita.',
  'Il tuo ritmo va bene: non è una gara.',
  'Respira dentro la calma, respira fuori la fretta.',
  'Le giornate storte non sono vite storte.',
  'Hai superato il 100% dei tuoi giorni difficili finora.',
  'Lascia che oggi sia leggero.',
  'Ogni ciclo è un nuovo inizio.',
  'Sii la persona che ti avrebbe fatto bene incontrare.',
  'Un abbraccio, una tisana, una coperta: le cose semplici funzionano.',
  'Il tuo valore non dipende da quanto produci.',
];

export function dayIndex(d: ISODate = today()) {
  return Math.abs(diffDays('2024-01-01', d));
}

export const quoteOfDay = (d: ISODate = today()) => QUOTES[dayIndex(d) % QUOTES.length];

/* ---------- Quiz ---------- */

export interface QuizQ {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

const VF = ['Vero', 'Falso'];

export const QUIZ: QuizQ[] = [
  { q: 'Un ciclo mestruale normale dura sempre 28 giorni.', options: VF, answer: 1, why: 'Negli adulti è normale un ciclo tra 21 e 35 giorni. 28 è solo una media.' },
  { q: "L'ovulazione avviene di solito circa 14 giorni prima delle mestruazioni successive.", options: VF, answer: 0, why: 'La fase dopo l’ovulazione (luteale) è la più costante: dura in genere 12–14 giorni.' },
  { q: 'Gli spermatozoi possono sopravvivere nel corpo fino a circa 5 giorni.', options: VF, answer: 0, why: 'Per questo la finestra fertile comprende i 5 giorni prima dell’ovulazione.' },
  { q: "Quanto vive l'ovulo dopo l'ovulazione?", options: ['12–24 ore', '3 giorni', 'Una settimana', 'Fino al ciclo successivo'], answer: 0, why: 'L’ovulo può essere fecondato solo per circa un giorno.' },
  { q: 'Quanto dura circa la finestra fertile?', options: ['1 giorno', '6 giorni', '14 giorni', 'Tutto il ciclo'], answer: 1, why: 'I 5 giorni prima dell’ovulazione più il giorno stesso.' },
  { q: 'Il muco cervicale più fertile somiglia a…', options: ['Albume d’uovo', 'Colla', 'Niente, è asciutto', 'Crema densa'], answer: 0, why: 'Trasparente ed elastico: aiuta gli spermatozoi a muoversi.' },
  { q: "Quale ormone ha un picco poco prima dell'ovulazione?", options: ['Insulina', 'LH', 'Melatonina', 'Cortisolo'], answer: 1, why: 'Il picco di LH (ormone luteinizzante) è quello che rilevano i test di ovulazione.' },
  { q: 'Il progesterone aumenta nella fase luteale.', options: VF, answer: 0, why: 'Lo produce il corpo luteo dopo l’ovulazione per preparare l’utero.' },
  { q: "Dopo l'ovulazione la temperatura basale…", options: ['Scende', 'Sale leggermente', 'Resta uguale', 'Sale di 2 gradi'], answer: 1, why: 'Sale di circa 0,2–0,5 °C per effetto del progesterone.' },
  { q: 'È possibile rimanere incinta durante le mestruazioni.', options: VF, answer: 0, why: 'È raro, ma con cicli corti l’ovulazione può arrivare presto e gli spermatozoi sopravvivono giorni.' },
  { q: 'Quanto sangue si perde in media in un ciclo?', options: ['Circa 1 litro', 'Da 30 a 80 ml circa', 'Meno di un cucchiaino', '500 ml'], answer: 1, why: 'Sembra di più, ma in genere sono pochi cucchiai. Oltre gli 80 ml si parla di flusso abbondante.' },
  { q: 'Come si chiama il dolore mestruale?', options: ['Dismenorrea', 'Amenorrea', 'Menarca', 'Menopausa'], answer: 0, why: 'Amenorrea è l’assenza del ciclo, menarca il primo ciclo.' },
  { q: 'I crampi mestruali sono causati soprattutto dalle prostaglandine.', options: VF, answer: 0, why: 'Fanno contrarre l’utero. Gli antinfiammatori agiscono proprio su di loro.' },
  { q: 'Il calore sulla pancia può alleviare i crampi.', options: VF, answer: 0, why: 'Una borsa calda rilassa i muscoli e funziona bene per molte persone.' },
  { q: 'Durante il ciclo bisogna evitare ogni attività fisica.', options: VF, answer: 1, why: 'Il movimento leggero spesso riduce crampi e tensione. Ascolta il corpo.' },
  { q: 'La sindrome premestruale compare nei giorni prima del ciclo.', options: VF, answer: 0, why: 'Gonfiore, irritabilità e seno teso nella fase luteale, poi passano con il flusso.' },
  { q: "Cos'è l'endometriosi?", options: ['Un’infezione', 'Tessuto simile all’endometrio fuori dall’utero', 'Un tipo di pillola', 'Un ciclo troppo corto'], answer: 1, why: 'Può causare dolore forte: un dolore che blocca le attività va sempre fatto valutare.' },
  { q: 'Cicli molto irregolari possono essere un segno di PCOS (ovaio policistico).', options: VF, answer: 0, why: 'Non è l’unica causa possibile: il medico lo valuta con visita ed esami.' },
  { q: 'Ogni quanto va cambiato un tampone?', options: ['Ogni 4–8 ore', 'Una volta al giorno', 'Ogni 30 minuti', 'Quando è pieno, anche dopo 12 ore'], answer: 0, why: 'Non oltre 8 ore, per ridurre il rischio (raro) di sindrome da shock tossico.' },
  { q: 'Lo stress può ritardare il ciclo.', options: VF, answer: 0, why: 'Lo stress può spostare l’ovulazione e quindi il ciclo successivo.' },
  { q: 'Quale ormone misura il test di gravidanza?', options: ['hCG', 'LH', 'Estrogeno', 'Prolattina'], answer: 0, why: 'L’hCG viene prodotto dopo l’impianto dell’embrione.' },
  { q: 'Da quando è più affidabile un test di gravidanza?', options: ['Il giorno dopo il rapporto', 'Dal primo giorno di ritardo', 'Dopo 3 mesi', 'Solo dal medico'], answer: 1, why: 'Prima i livelli di hCG possono essere troppo bassi per essere rilevati.' },
  { q: "Le settimane di gravidanza si contano dal primo giorno dell'ultimo ciclo.", options: VF, answer: 0, why: 'È la convenzione medica: per questo alla fecondazione si è già a circa 2 settimane.' },
  { q: 'Quanto dura convenzionalmente una gravidanza?', options: ['36 settimane', '40 settimane', '9 mesi esatti', '42 settimane'], answer: 1, why: '280 giorni dall’ultimo ciclo. Si nasce a termine tra 37 e 42 settimane.' },
  { q: "L'acido folico è consigliato già prima del concepimento.", options: VF, answer: 0, why: 'Riduce il rischio di difetti del tubo neurale, che si forma nelle prime settimane.' },
  { q: 'Come si chiama la prima mestruazione?', options: ['Menopausa', 'Menarca', 'Ovulazione', 'Climaterio'], answer: 1, why: 'Arriva in media tra i 10 e i 15 anni.' },
  { q: 'Si parla di menopausa dopo 12 mesi di fila senza ciclo.', options: VF, answer: 0, why: 'Gli anni prima, con cicli irregolari, si chiamano perimenopausa.' },
  { q: "Qual è l'età media della menopausa in Italia?", options: ['Circa 40 anni', 'Circa 50–51 anni', 'Circa 60 anni', 'Circa 45 anni'], answer: 1, why: 'Prima dei 40 anni si parla di menopausa precoce.' },
  { q: 'Quando si sentono di solito i primi movimenti del bambino?', options: ['Alla 8ª settimana', 'Tra la 16ª e la 22ª settimana', 'Alla 35ª settimana', 'Solo durante il parto'], answer: 1, why: 'Prima alla seconda gravidanza, più tardi alla prima.' },
  { q: 'Le contrazioni di Braxton Hicks sono irregolari e di solito indolori.', options: VF, answer: 0, why: 'Sono “prove” dell’utero. Quelle del travaglio diventano regolari, più forti e vicine.' },
  { q: 'Mestruazioni abbondanti possono portare a carenza di ferro.', options: VF, answer: 0, why: 'Stanchezza e pallore possono essere un segnale: se ne parla con il medico.' },
  { q: 'Fare la doccia durante il ciclo fa male.', options: VF, answer: 1, why: 'È un vecchio mito: lavarsi fa bene e l’acqua calda può anche alleviare i crampi.' },
  { q: 'Le amiche che vivono insieme sincronizzano il ciclo.', options: VF, answer: 1, why: 'Gli studi non lo confermano: le coincidenze sono frequenti perché i cicli variano.' },
  { q: 'La pillola anticoncezionale protegge dalle infezioni sessualmente trasmissibili.', options: VF, answer: 1, why: 'Protegge solo dalla gravidanza. Dalle infezioni protegge il preservativo.' },
  { q: 'Il sanguinamento nella pausa della pillola è una vera mestruazione.', options: VF, answer: 1, why: 'È un sanguinamento da sospensione degli ormoni: con la pillola non c’è ovulazione.' },
  { q: 'Quale ormone sale nella fase follicolare?', options: ['Estrogeni', 'Progesterone', 'hCG', 'Ossitocina'], answer: 0, why: 'I follicoli in crescita producono estrogeni, che ispessiscono l’endometrio.' },
  { q: 'Qualche goccia di sangue a metà ciclo può comparire intorno all’ovulazione.', options: VF, answer: 0, why: 'Si chiama spotting ovulatorio. Se è frequente o abbondante, meglio parlarne col medico.' },
  { q: 'Nei primi anni dopo il menarca il ciclo irregolare è comune.', options: VF, answer: 0, why: 'Il sistema ormonale ha bisogno di qualche anno per stabilizzarsi.' },
  { q: 'Quanto dura in media la fase luteale?', options: ['3–5 giorni', '12–14 giorni', '20–25 giorni', 'Cambia ogni mese di molto'], answer: 1, why: 'Di solito tra 10 e 16 giorni, abbastanza costante nella stessa persona.' },
  { q: 'Mangiare cioccolato causa i crampi mestruali.', options: VF, answer: 1, why: 'Nessuna prova: anzi, il cacao contiene magnesio. Con moderazione, goditelo.' },
  { q: 'Da dove viene la parola "mestruazione"?', options: ['Dal latino “mensis”, mese', 'Dal greco “metron”, misura', 'Da un nome di una dea', 'Dall’arabo'], answer: 0, why: 'Perché si ripete circa ogni mese, come il ciclo della luna.' },
  { q: 'Il ciclo lunare dura circa…', options: ['24 giorni', '29,5 giorni', '35 giorni', '31 giorni'], answer: 1, why: 'Simile a un ciclo medio, ma non è dimostrato che i due siano collegati.' },
];

/* ---------- Parola del giorno ---------- */

export const WORDS = [
  'CALMA', 'SONNO', 'ACQUA', 'FIORE', 'SOGNO', 'BACIO', 'AMICA', 'CUORE', 'VENTO', 'CIELO', 'PIUMA', 'VERDE', 'MIELE', 'PESCA', 'MANGO',
  'DANZA', 'CORSA', 'NUOTO', 'PASSO', 'GIOIA', 'FORZA', 'CORPO', 'MENTE', 'ANIMA', 'PELLE', 'OVULO', 'UTERO', 'CICLO', 'NOTTE', 'TERRA',
  'BOSCO', 'PRATO', 'GATTO', 'LETTO', 'TAZZA', 'CREMA', 'BAGNO', 'MENTA', 'CACAO', 'TORTA', 'PASTA', 'PIZZA', 'AMORE', 'DOLCE', 'CALDO',
  'LIEVE', 'BELLA', 'BRAVA', 'FORTE', 'RITMO', 'TEMPO', 'CANTO', 'LIBRO', 'ISOLA', 'MONTE', 'COLLE', 'VALLE', 'FIUME', 'PERLA', 'PIANO',
  'MAGIA', 'FIABA', 'DRAGO', 'BRINA', 'VIOLA', 'ANICE', 'ZUCCA', 'LATTE', 'BURRO', 'FARRO', 'FUNGO', 'OLIVA', 'DONNA', 'MADRE', 'NONNA',
  'MAMMA', 'CULLA', 'BIMBO', 'NANNA', 'SORSO', 'PAUSA', 'GEMMA', 'RAGGI', 'ONORE', 'LUNGO', 'TENDA', 'SEDIA', 'NUOVA', 'FESTA', 'REGNO',
  'POSTO', 'CAMPO', 'MARZO', 'CIGNO', 'FOLLA', 'GUSTO', 'ODORE', 'SALSA', 'TONNO', 'PORTA', 'VASCA', 'SPUMA', 'ARPIA',
].filter((w, i, a) => w.length === 5 && a.indexOf(w) === i);

export const wordOfDay = (d: ISODate = today()) => WORDS[(dayIndex(d) * 7 + 3) % WORDS.length];

export type LetterMark = 'hit' | 'near' | 'miss';

/** Confronta un tentativo con la parola (gestisce le lettere ripetute). */
export function scoreGuess(guess: string, target: string): LetterMark[] {
  const res: LetterMark[] = Array(5).fill('miss');
  const left: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) res[i] = 'hit';
    else left[target[i]] = (left[target[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'hit') continue;
    if (left[guess[i]]) {
      res[i] = 'near';
      left[guess[i]]--;
    }
  }
  return res;
}

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
