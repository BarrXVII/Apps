// Modalità gravidanza: calcoli e contenuti settimana per settimana.
import { addDays, diffDays, today, type ISODate } from './dates';
import type { Contraction, Pregnancy } from './types';
import type { ChipGroup } from './options';

/** Durata convenzionale: 280 giorni (40 settimane) dall'ultimo ciclo. */
export const PREGNANCY_DAYS = 280;

export function dueFromLmp(lmp: ISODate): ISODate {
  return addDays(lmp, PREGNANCY_DAYS);
}

export function lmpFromDue(due: ISODate): ISODate {
  return addDays(due, -PREGNANCY_DAYS);
}

/** Da una data dell'ecografia e dall'età gestazionale misurata quel giorno. */
export function lmpFromUltrasound(scanDate: ISODate, weeks: number, days: number): ISODate {
  return addDays(scanDate, -(weeks * 7 + days));
}

export interface PregnancyStatus {
  /** Giorni trascorsi dall'ultimo ciclo (età gestazionale). */
  gaDays: number;
  /** Settimane compiute (es. 12 in "12+3"). */
  weeks: number;
  days: number;
  /** Settimana in corso (1–42), quella usata per i contenuti. */
  currentWeek: number;
  trimester: 1 | 2 | 3;
  daysToDue: number;
  /** Avanzamento 0–1 sulle 40 settimane. */
  progress: number;
}

export function pregnancyStatus(p: Pregnancy, now: ISODate = today()): PregnancyStatus {
  const lmp = lmpFromDue(p.dueDate);
  const gaDays = Math.max(0, diffDays(lmp, now));
  const weeks = Math.floor(gaDays / 7);
  const days = gaDays % 7;
  const currentWeek = Math.min(42, weeks + 1);
  return {
    gaDays,
    weeks,
    days,
    currentWeek,
    trimester: trimesterOf(currentWeek),
    daysToDue: diffDays(now, p.dueDate),
    progress: Math.min(1, gaDays / PREGNANCY_DAYS),
  };
}

export function trimesterOf(week: number): 1 | 2 | 3 {
  return week <= 13 ? 1 : week <= 27 ? 2 : 3;
}

export const TRIMESTERS = {
  1: { name: 'Primo trimestre', range: 'settimane 1–13', text: "Si formano tutti gli organi del bambino. Per la mamma è spesso il periodo di nausea, stanchezza e seno dolorante: gli ormoni cambiano molto in fretta." },
  2: { name: 'Secondo trimestre', range: 'settimane 14–27', text: "Di solito il periodo più sereno: la nausea passa, torna l'energia e la pancia inizia a vedersi. Arrivano i primi movimenti del bambino." },
  3: { name: 'Terzo trimestre', range: 'settimane 28–40', text: "Il bambino cresce e matura i polmoni. Il corpo si prepara al parto: possono comparire stanchezza, mal di schiena, gonfiore e contrazioni di prova." },
} as const;

export interface WeekInfo {
  week: number;
  emoji: string;
  /** "un chicco di riso", "un limone"... */
  size: string;
  /** Lunghezza e peso indicativi. */
  measure: string;
  baby: string;
  mom: string;
}

// Misure indicative: fino alla 20ª settimana dalla testa al sedere, poi dalla testa ai piedi.
const W: [number, string, string, string, string, string][] = [
  [4, '🌱', 'un seme di papavero', '~1 mm', "L'embrione si annida nell'utero e inizia a formare la placenta.", "Il test di gravidanza può diventare positivo: è il momento in cui il ciclo sarebbe dovuto arrivare."],
  [5, '🫘', 'un seme di sesamo', '~2 mm', 'Si forma il tubo neurale, da cui nasceranno cervello e midollo spinale. Il cuore inizia a battere.', "Possono comparire stanchezza, seno teso e bisogno di urinare spesso. Se non lo fai già, l'acido folico è importante."],
  [6, '🫛', 'un chicco di lenticchia', '~5 mm', 'Si abbozzano braccia, gambe, occhi e orecchie. Il cuore batte forte.', 'Spesso arriva la nausea, non solo al mattino. Pasti piccoli e frequenti aiutano.'],
  [7, '🫐', 'un mirtillo', '~1 cm', 'Il cervello cresce velocemente. Si formano mani e piedi, ancora a forma di paletta.', 'Nausea, avversioni ad alcuni odori e sbalzi d’umore sono comuni.'],
  [8, '🍇', 'un acino di uva', '~1,6 cm', "Le dita iniziano a separarsi. Il bambino fa i primi movimenti, ma è troppo piccolo per sentirli.", "L'utero è grande come un'arancia. È il periodo della prima visita, se non l'hai ancora fatta."],
  [9, '🫒', "un'oliva", '~2,3 cm', 'Si formano palpebre, naso e labbra. I muscoli iniziano a funzionare.', 'Stanchezza e nausea possono essere al massimo. Riposa quando puoi.'],
  [10, '🍓', 'una fragola', '~3 cm · 4 g', "Gli organi principali sono formati: da qui in poi crescono e maturano. Da embrione diventa feto.", 'Il volume del sangue aumenta: le vene possono vedersi di più.'],
  [11, '🍋', 'un lime', '~4 cm · 7 g', 'Le ossa iniziano a indurirsi. Compaiono le unghie.', "Periodo dell'ecografia del primo trimestre e dello screening (11–13 settimane)."],
  [12, '🍑', 'una prugna', '~5,5 cm · 14 g', 'I riflessi si sviluppano: apre e chiude le mani, succhia.', 'Per molte la nausea inizia a calmarsi. Il rischio di aborto spontaneo cala molto.'],
  [13, '🍋', 'un limone', '~7 cm · 23 g', 'Si formano le corde vocali e le impronte digitali.', "Fine del primo trimestre: spesso torna un po' di energia."],
  [14, '🍑', 'una pesca', '~8,5 cm · 43 g', 'Fa espressioni con il viso e inizia a muovere gli occhi.', "L'appetito torna: punta su pasti vari ed equilibrati, non per due."],
  [15, '🍎', 'una mela', '~10 cm · 70 g', 'Sente la luce attraverso le palpebre chiuse. Si muove molto.', 'Possono comparire naso chiuso e gengive sensibili, effetto degli ormoni.'],
  [16, '🥑', 'un avocado', '~11,5 cm · 100 g', 'Il cuore pompa circa 25 litri di sangue al giorno. Le gambe crescono.', "Alcune donne, soprattutto alla seconda gravidanza, sentono i primi movimenti leggeri."],
  [17, '🍐', 'una pera', '~13 cm · 140 g', 'Si forma il grasso sotto la pelle, che lo terrà al caldo.', 'La pancia si vede. Può comparire qualche dolore ai lati della pancia: sono i legamenti che si allungano.'],
  [18, '🫑', 'un peperone', '~14 cm · 190 g', 'Può sentire i suoni: il tuo battito e la tua voce.', 'Molte sentono i primi movimenti, come bollicine o farfalle.'],
  [19, '🥭', 'un mango', '~15 cm · 240 g', 'La pelle si ricopre di vernice caseosa, una crema che la protegge.', "Periodo dell'ecografia morfologica (19–21 settimane)."],
  [20, '🍌', 'una banana', '~25 cm · 300 g', 'Metà strada! Da qui si misura dalla testa ai piedi. Alterna sonno e veglia.', "L'utero arriva all'altezza dell'ombelico."],
  [21, '🥕', 'una carota', '~27 cm · 360 g', 'Deglutisce il liquido amniotico e allena l’intestino.', 'I movimenti diventano più chiari e regolari.'],
  [22, '🥥', 'una papaya', '~28 cm · 430 g', 'Labbra, sopracciglia e palpebre sono ben formate.', 'Possono comparire smagliature: idratare la pelle aiuta il fastidio.'],
  [23, '🍆', 'una melanzana', '~29 cm · 500 g', 'Inizia a sentire il movimento: quando cammini lo culli.', 'Può comparire gonfiore a piedi e caviglie, soprattutto la sera.'],
  [24, '🌽', 'una pannocchia', '~30 cm · 600 g', 'I polmoni sviluppano le diramazioni interne. Il viso è quasi completo.', 'Periodo della curva glicemica, se il medico la prescrive (24–28 settimane).'],
  [25, '🥦', 'un cavolfiore', '~34 cm · 660 g', 'Le mani sono abili: afferra il cordone, si tocca il viso.', 'Bruciore di stomaco e difficoltà a dormire sono frequenti.'],
  [26, '🥬', 'una lattuga', '~35 cm · 760 g', 'Apre gli occhi per la prima volta.', 'Possono iniziare le contrazioni di prova (Braxton Hicks): pancia dura, indolore e irregolare.'],
  [27, '🥦', 'un broccolo', '~36 cm · 875 g', 'Il cervello è molto attivo, alterna cicli di sonno regolari.', 'Fine del secondo trimestre. Il mal di schiena può farsi sentire.'],
  [28, '🍆', 'una melanzana grande', '~37,5 cm · 1 kg', 'Sbatte le palpebre e può avere il singhiozzo, che senti come piccoli colpi ritmici.', 'Inizio del terzo trimestre. Da ora conta i movimenti: impara il suo ritmo abituale.'],
  [29, '🎃', 'una zucca piccola', '~38,5 cm · 1,15 kg', 'Muscoli e polmoni continuano a maturare. Calcio per le ossa.', 'Respiri più corti: l’utero spinge verso il diaframma.'],
  [30, '🥥', 'una noce di cocco', '~40 cm · 1,3 kg', 'Il cervello forma le pieghe che gli serviranno per imparare.', 'Stanchezza e sonno disturbato possono tornare.'],
  [31, '🍍', 'un ananas', '~41 cm · 1,5 kg', 'Gira la testa da un lato all’altro. Ha tutti e cinque i sensi.', 'Le contrazioni di prova possono diventare più frequenti.'],
  [32, '🥬', 'una verza', '~42,5 cm · 1,7 kg', 'Si esercita a respirare e succhiare. Unghie complete.', 'Può essere il momento di iniziare il corso di preparazione al parto.'],
  [33, '🍈', 'un melone retato', '~44 cm · 1,9 kg', 'Il sistema immunitario si rafforza con gli anticorpi che gli passi.', 'Dormire sul fianco, meglio il sinistro, è più comodo e consigliato.'],
  [34, '🍈', 'un melone', '~45 cm · 2,1 kg', 'Il sistema nervoso centrale e i polmoni continuano a maturare.', "Prepara la borsa per l'ospedale nelle prossime settimane."],
  [35, '🍈', 'un melone cantalupo', '~46 cm · 2,4 kg', 'Spazio sempre più stretto: si muove meno a scatti, ma i movimenti non devono diminuire.', 'Periodo del tampone per lo streptococco (35–37 settimane).'],
  [36, '🥬', 'una lattuga romana', '~47 cm · 2,6 kg', 'Di solito si gira a testa in giù. Perde la peluria sulla pelle.', 'Il bambino può scendere nel bacino: respiri meglio, ma urini più spesso.'],
  [37, '🥒', 'un cetriolo grande', '~48,5 cm · 2,9 kg', 'È a termine precoce: gli organi sono pronti per la vita fuori.', 'Possono comparire perdite più dense: è il tappo mucoso che si prepara.'],
  [38, '🎃', 'una zucca', '~49,5 cm · 3,1 kg', 'Accumula grasso e allena i riflessi di suzione e presa.', 'Riposa e tieni a portata di mano i numeri utili.'],
  [39, '🍉', 'un’anguria piccola', '~50 cm · 3,3 kg', 'È pronto a nascere. Il cervello continua a crescere velocemente.', 'Impara a riconoscere i segnali del travaglio: contrazioni regolari, rottura delle acque.'],
  [40, '🍉', 'un’anguria', '~51 cm · 3,5 kg', 'Termine! Solo una piccola parte dei bambini nasce proprio alla data presunta.', 'Dalla data presunta il medico controlla più spesso te e il bambino (tracciato).'],
  [41, '🍉', 'un’anguria', '~51 cm · 3,6 kg', 'Il bambino è pronto e sta bene, ma serve qualche controllo in più.', "Oltre il termine: l'ospedale ti seguirà con controlli ravvicinati e valuterà quando indurre il parto."],
];

export const WEEKS: WeekInfo[] = W.map(([week, emoji, size, measure, baby, mom]) => ({ week, emoji, size, measure, baby, mom }));

export function weekInfo(week: number): WeekInfo {
  if (week < 4) {
    return {
      week,
      emoji: '✨',
      size: 'ancora invisibile',
      measure: '—',
      baby: week < 3 ? "Le settimane si contano dall'ultimo ciclo: in questa fase la fecondazione non è ancora avvenuta." : "Avviene la fecondazione: l'ovulo fecondato si divide e scende verso l'utero.",
      mom: 'Ancora nessun segnale: il corpo si sta preparando.',
    };
  }
  return WEEKS.find((w) => w.week === Math.min(week, 41))!;
}

/* ---------- Visite ed esami (percorso tipico in Italia) ---------- */

export interface ChecklistItem {
  id: string;
  title: string;
  /** Settimane consigliate [da, a]. */
  weeks: [number, number];
  desc: string;
  /** Solo in alcuni casi o su indicazione del medico. */
  ifNeeded?: boolean;
}

export const CHECKLIST: ChecklistItem[] = [
  { id: 'first_visit', title: 'Prima visita ostetrica', weeks: [6, 10], desc: "Con ginecologo/a, ostetrica o consultorio. Si apre il percorso e si ricevono le impegnative per gli esami gratuiti." },
  { id: 'folic', title: 'Acido folico', weeks: [1, 12], desc: 'Fino alla 12ª settimana, per prevenire difetti del tubo neurale. Dose indicata dal medico.' },
  { id: 'blood_t1', title: 'Esami del sangue del 1° trimestre', weeks: [6, 13], desc: 'Emocromo, gruppo sanguigno e fattore Rh, glicemia, toxoplasmosi, rosolia, HIV, sifilide, epatite C, esame delle urine.' },
  { id: 'us_t1', title: 'Ecografia del 1° trimestre', weeks: [11, 13], desc: "Conferma l'epoca della gravidanza e la data presunta del parto." },
  { id: 'screening', title: 'Screening combinato (bitest + translucenza nucale)', weeks: [11, 13], desc: 'Stima la probabilità di alcune anomalie cromosomiche. In alternativa si può valutare il test del DNA fetale (NIPT).' },
  { id: 'urine_monthly', title: 'Esame delle urine (mensile)', weeks: [14, 40], desc: 'Di solito ogni mese, insieme alla toxoplasmosi se non sei immune.' },
  { id: 'us_morpho', title: 'Ecografia morfologica', weeks: [19, 21], desc: 'Controlla in dettaglio organi, crescita, placenta e liquido amniotico.' },
  { id: 'ogtt', title: 'Curva glicemica (OGTT)', weeks: [24, 28], desc: 'Per il diabete gestazionale, se ci sono fattori di rischio.', ifNeeded: true },
  { id: 'anti_d', title: 'Test di Coombs e profilassi anti-D', weeks: [28, 28], desc: 'Solo se sei Rh negativo.', ifNeeded: true },
  { id: 'course', title: 'Corso di preparazione al parto', weeks: [28, 34], desc: 'Spesso gratuito nei consultori. Si può fare anche in coppia.' },
  { id: 'blood_t3', title: 'Esami del sangue del 3° trimestre', weeks: [33, 37], desc: 'Emocromo, epatite B, HIV, sifilide, epatite C e altri secondo indicazione.' },
  { id: 'us_t3', title: 'Ecografia del 3° trimestre', weeks: [30, 34], desc: 'Controlla crescita e posizione del bambino, se il medico la ritiene utile.', ifNeeded: true },
  { id: 'epidural', title: "Visita per l'anestesia (epidurale)", weeks: [33, 36], desc: "Se vuoi l'epidurale, molti ospedali chiedono una visita e alcuni esami prima." },
  { id: 'gbs', title: 'Tampone vagino-rettale (streptococco B)', weeks: [35, 37], desc: 'Se positivo, durante il travaglio si fa un antibiotico.' },
  { id: 'bag', title: "Borsa per l'ospedale", weeks: [34, 36], desc: 'Documenti ed esami, cose per te e per il bambino.' },
  { id: 'ctg', title: 'Tracciato (CTG) e controlli a termine', weeks: [40, 41], desc: "Dalla data presunta l'ospedale controlla il battito del bambino e il liquido amniotico." },
];

/* ---------- Diario ---------- */

export const PREG_SYMPTOMS: ChipGroup[] = [
  {
    id: 'p_body',
    title: 'Come sta il corpo',
    emoji: '🤍',
    open: true,
    items: [
      { id: 'p_nausea', label: 'Nausea', emoji: '🤢' },
      { id: 'p_vomit', label: 'Vomito', emoji: '🤮' },
      { id: 'p_fatigue', label: 'Stanchezza', emoji: '😴' },
      { id: 'p_dizziness', label: 'Capogiri', emoji: '😵' },
      { id: 'p_headache', label: 'Mal di testa', emoji: '🤕' },
      { id: 'p_breasts', label: 'Seno dolorante', emoji: '🍈' },
      { id: 'p_leaking_breasts', label: 'Perdite dal seno', emoji: '🍼' },
      { id: 'p_short_breath', label: 'Fiato corto', emoji: '🫁' },
      { id: 'p_palpitations', label: 'Palpitazioni', emoji: '💓' },
      { id: 'p_hot', label: 'Sempre accaldata', emoji: '🥵' },
    ],
  },
  {
    id: 'p_pain',
    title: 'Dolori',
    emoji: '〰️',
    items: [
      { id: 'p_backache', label: 'Mal di schiena', emoji: '🦴' },
      { id: 'p_sciatica', label: 'Sciatica', emoji: '⚡' },
      { id: 'p_round_ligament', label: 'Fitte ai lati della pancia', emoji: '📍' },
      { id: 'p_pelvic_pressure', label: 'Peso nel bacino', emoji: '⬇️' },
      { id: 'p_pubic_pain', label: 'Dolore al pube', emoji: '🦿' },
      { id: 'p_ribs', label: 'Dolore alle costole', emoji: '🩻' },
      { id: 'p_cramps', label: 'Crampi alle gambe', emoji: '🦵' },
      { id: 'p_carpal', label: 'Formicolio alle mani', emoji: '✋' },
    ],
  },
  {
    id: 'p_digestion',
    title: 'Digestione',
    emoji: '🫄',
    items: [
      { id: 'p_heartburn', label: 'Bruciore di stomaco', emoji: '🔥' },
      { id: 'p_constipation', label: 'Stitichezza', emoji: '🚽' },
      { id: 'p_bloating', label: 'Gonfiore addominale', emoji: '🎈' },
      { id: 'p_hemorrhoids', label: 'Emorroidi', emoji: '🍑' },
      { id: 'p_urination', label: 'Urino spesso', emoji: '💧' },
      { id: 'p_saliva', label: 'Tanta saliva', emoji: '💦' },
      { id: 'p_metallic', label: 'Sapore metallico', emoji: '🥄' },
    ],
  },
  {
    id: 'p_appetite',
    title: 'Appetito',
    emoji: '🍽️',
    items: [
      { id: 'p_cravings', label: 'Voglie', emoji: '🍫' },
      { id: 'p_aversion', label: 'Avversioni', emoji: '🙅' },
      { id: 'p_hungry', label: 'Tanta fame', emoji: '🍝' },
      { id: 'p_no_appetite', label: 'Poca fame', emoji: '🥄' },
      { id: 'p_smell', label: 'Olfatto sensibile', emoji: '👃' },
      { id: 'p_thirst', label: 'Tanta sete', emoji: '🥤' },
    ],
  },
  {
    id: 'p_skin',
    title: 'Pelle, gambe e circolazione',
    emoji: '✨',
    items: [
      { id: 'p_swelling', label: 'Piedi e caviglie gonfi', emoji: '🦶' },
      { id: 'p_varicose', label: 'Vene varicose', emoji: '🕸️' },
      { id: 'p_restless_legs', label: 'Gambe senza riposo', emoji: '🦵' },
      { id: 'p_stretch', label: 'Smagliature', emoji: '〰️' },
      { id: 'p_itchy_belly', label: 'Prurito alla pancia', emoji: '🤰' },
      { id: 'p_skin_dark', label: 'Macchie sulla pelle', emoji: '🟤' },
      { id: 'p_acne', label: 'Acne', emoji: '🔴' },
      { id: 'p_glow', label: 'Pelle luminosa', emoji: '🌟' },
      { id: 'p_nosebleed', label: 'Sangue dal naso', emoji: '👃' },
      { id: 'p_gums', label: 'Gengive che sanguinano', emoji: '🦷' },
      { id: 'p_congestion', label: 'Naso chiuso', emoji: '🤧' },
    ],
  },
  {
    id: 'p_sleep',
    title: 'Sonno e mente',
    emoji: '🌙',
    items: [
      { id: 'p_insomnia', label: 'Dormo male', emoji: '🌙' },
      { id: 'p_sleep_good', label: 'Dormito bene', emoji: '😴' },
      { id: 'p_vivid_dreams', label: 'Sogni intensi', emoji: '💭' },
      { id: 'p_snoring', label: 'Russo', emoji: '😪' },
      { id: 'p_baby_brain', label: 'Smemorata', emoji: '🧠' },
      { id: 'p_nesting', label: 'Istinto del nido', emoji: '🪺' },
    ],
  },
  {
    id: 'p_baby',
    title: 'Pancia e bambino',
    emoji: '👶',
    open: true,
    items: [
      { id: 'p_movements', label: 'Movimenti del bambino', emoji: '👣' },
      { id: 'p_strong_kicks', label: 'Calci forti', emoji: '🦶' },
      { id: 'p_hiccups', label: 'Singhiozzo del bambino', emoji: '🫧' },
      { id: 'p_braxton', label: 'Contrazioni di prova', emoji: '🫨' },
      { id: 'p_belly_hard', label: 'Pancia dura', emoji: '🪨' },
      { id: 'p_baby_dropped', label: 'Pancia scesa', emoji: '⬇️' },
      { id: 'p_discharge', label: 'Perdite chiare', emoji: '💦' },
      { id: 'p_mucus_plug', label: 'Tappo mucoso', emoji: '🫙' },
    ],
  },
  {
    id: 'p_alert',
    title: 'Da controllare subito',
    emoji: '⚠️',
    items: [
      { id: 'p_less_moves', label: 'Si muove meno', emoji: '⚠️', alert: true },
      { id: 'p_bleeding', label: 'Perdite di sangue', emoji: '🩸', alert: true },
      { id: 'p_fluid', label: 'Perdita di liquido', emoji: '🌊', alert: true },
      { id: 'p_pain', label: 'Dolore forte', emoji: '⚡', alert: true },
      { id: 'p_severe_headache', label: 'Mal di testa forte', emoji: '🤯', alert: true },
      { id: 'p_vision', label: 'Disturbi della vista', emoji: '👁️', alert: true },
      { id: 'p_sudden_swelling', label: 'Viso o mani gonfi', emoji: '🎈', alert: true },
      { id: 'p_fever', label: 'Febbre', emoji: '🌡️', alert: true },
      { id: 'p_itch_hands', label: 'Prurito forte a mani e piedi', emoji: '🖐️', alert: true },
      { id: 'p_burning_urine', label: 'Bruciore a urinare', emoji: '🔥', alert: true },
      { id: 'p_regular_contractions', label: 'Contrazioni regolari', emoji: '⏱️', alert: true },
    ],
  },
  {
    id: 'p_care',
    title: 'Cura di sé',
    emoji: '🌿',
    items: [
      { id: 'p_vitamins', label: 'Vitamine / acido folico', emoji: '💊', track: true },
      { id: 'p_iron', label: 'Ferro', emoji: '🧲', track: true },
      { id: 'p_water', label: 'Bevuto tanta acqua', emoji: '💧', track: true },
      { id: 'p_healthy_food', label: 'Mangiato sano', emoji: '🥗', track: true },
      { id: 'p_walk', label: 'Camminata', emoji: '🚶‍♀️', track: true },
      { id: 'p_prenatal_yoga', label: 'Yoga / ginnastica', emoji: '🧘', track: true },
      { id: 'p_swim', label: 'Piscina', emoji: '🏊‍♀️', track: true },
      { id: 'p_rest', label: 'Riposata', emoji: '🛋️', track: true },
      { id: 'p_cream', label: 'Crema per la pancia', emoji: '🧴', track: true },
      { id: 'p_pelvic_floor', label: 'Esercizi pavimento pelvico', emoji: '🌀', track: true },
    ],
  },
  {
    id: 'p_moments',
    title: 'Momenti',
    emoji: '📸',
    items: [
      { id: 'p_appointment', label: 'Visita oggi', emoji: '🩺', track: true },
      { id: 'p_ultrasound', label: 'Ecografia', emoji: '🖥️', track: true },
      { id: 'p_heartbeat', label: 'Sentito il battito', emoji: '💗', track: true },
      { id: 'p_belly_photo', label: 'Foto della pancia', emoji: '📸', track: true },
      { id: 'p_talk_baby', label: 'Parlato al bambino', emoji: '🗣️', track: true },
      { id: 'p_partner_felt', label: 'Il partner ha sentito i calci', emoji: '🤝', track: true },
      { id: 'p_shopping', label: 'Spesa per il bambino', emoji: '🛍️', track: true },
      { id: 'p_course', label: 'Corso preparto', emoji: '📚', track: true },
      { id: 'p_news', label: 'Dato la notizia', emoji: '🎉', track: true },
    ],
  },
];

export const PREG_ALERT_IDS = new Set(PREG_SYMPTOMS.flatMap((g) => g.items.filter((i) => i.alert).map((i) => i.id)));

export const WHEN_TO_CALL = [
  'Perdite di sangue dalla vagina',
  'Perdita di liquido (rottura delle acque)',
  'Il bambino si muove meno del solito o smette di muoversi (dalla 24ª settimana circa)',
  'Dolore forte o continuo alla pancia',
  'Febbre sopra i 38 °C',
  'Mal di testa forte, disturbi della vista o gonfiore improvviso di viso e mani',
  'Contrazioni regolari prima della 37ª settimana',
  'Prurito forte a mani e piedi, soprattutto di notte',
];

export const PREG_DISCLAIMER =
  "Luna dà informazioni generali e indicative, non sostituisce ostetrica, ginecologo/a o medico. Ogni gravidanza è diversa: segui sempre le indicazioni di chi ti segue. In caso di emergenza chiama il 112 o vai al pronto soccorso ostetrico.";

/* ---------- Contrazioni ---------- */

export interface ContractionSummary {
  count: number;
  /** Durata media in secondi delle ultime contrazioni concluse. */
  avgDuration: number | null;
  /** Intervallo medio tra un inizio e l'altro, in minuti. */
  avgInterval: number | null;
  /** Regola 5-1-1: ogni ≤5 minuti, durata ≥1 minuto, per almeno 1 ora. */
  rule511: boolean;
}

export function summarizeContractions(list: Contraction[], now = Date.now()): ContractionSummary {
  const lastHour = list.filter((c) => c.end && c.start >= now - 60 * 60_000).sort((a, b) => a.start - b.start);
  const recent = lastHour.slice(-6);
  const durations = recent.map((c) => (c.end! - c.start) / 1000);
  const intervals = recent.slice(1).map((c, i) => (c.start - recent[i].start) / 60_000);
  const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const allIntervals = lastHour.slice(1).map((c, i) => (c.start - lastHour[i].start) / 60_000);
  const rule511 =
    lastHour.length >= 8 &&
    lastHour[lastHour.length - 1].start - lastHour[0].start >= 50 * 60_000 &&
    allIntervals.every((m) => m <= 5.5) &&
    lastHour.every((c) => (c.end! - c.start) / 1000 >= 45);
  return { count: lastHour.length, avgDuration: avg(durations), avgInterval: avg(intervals), rule511 };
}

export function newPregnancy(lmp: ISODate): Pregnancy {
  return {
    lmp,
    dueDate: dueFromLmp(lmp),
    dueSource: 'lmp',
    startedAt: Date.now(),
    diary: {},
    checklist: {},
    kicks: [],
    contractions: [],
    weights: [],
  };
}

export function normalizePregnancy(p: Pregnancy): Pregnancy {
  return {
    ...p,
    dueDate: p.dueDate ?? dueFromLmp(p.lmp),
    dueSource: p.dueSource ?? 'lmp',
    diary: p.diary ?? {},
    checklist: p.checklist ?? {},
    kicks: p.kicks ?? [],
    contractions: p.contractions ?? [],
    weights: p.weights ?? [],
  };
}
