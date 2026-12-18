import type { Flow } from './types';

export const FLOWS: { id: Flow; label: string; drops: number }[] = [
  { id: 'spotting', label: 'Spotting', drops: 0 },
  { id: 'light', label: 'Leggero', drops: 1 },
  { id: 'medium', label: 'Medio', drops: 2 },
  { id: 'heavy', label: 'Abbondante', drops: 3 },
];

export interface Chip {
  id: string;
  label: string;
  emoji: string;
  /** Azione o abitudine (non un sintomo): esclusa dagli schemi dei sintomi. */
  track?: boolean;
  /** Segnale da far controllare a un medico. */
  alert?: boolean;
}

export interface ChipGroup {
  id: string;
  title: string;
  emoji: string;
  items: Chip[];
  /** Aperto di default nel foglio di annotazione. */
  open?: boolean;
}

// Gli id già usati restano invariati: le annotazioni salvate continuano a funzionare.
export const MOODS: Chip[] = [
  { id: 'happy', label: 'Felice', emoji: '😊' },
  { id: 'calm', label: 'Calma', emoji: '😌' },
  { id: 'energetic', label: 'Energica', emoji: '⚡' },
  { id: 'confident', label: 'Sicura di me', emoji: '💪' },
  { id: 'motivated', label: 'Motivata', emoji: '🚀' },
  { id: 'focused', label: 'Concentrata', emoji: '🎯' },
  { id: 'grateful', label: 'Grata', emoji: '🥰' },
  { id: 'romantic', label: 'Romantica', emoji: '💕' },
  { id: 'playful', label: 'Giocosa', emoji: '😜' },
  { id: 'excited', label: 'Emozionata', emoji: '🤩' },
  { id: 'sensitive', label: 'Sensibile', emoji: '🥺' },
  { id: 'tearful', label: 'Piango facilmente', emoji: '😭' },
  { id: 'sad', label: 'Triste', emoji: '😢' },
  { id: 'lonely', label: 'Sola', emoji: '🫂' },
  { id: 'irritable', label: 'Irritabile', emoji: '😤' },
  { id: 'angry', label: 'Arrabbiata', emoji: '😠' },
  { id: 'anxious', label: 'Ansiosa', emoji: '😰' },
  { id: 'worried', label: 'Preoccupata', emoji: '😟' },
  { id: 'stressed', label: 'Stressata', emoji: '😫' },
  { id: 'overwhelmed', label: 'Sopraffatta', emoji: '🌊' },
  { id: 'mood_swings', label: "Sbalzi d'umore", emoji: '🎢' },
  { id: 'apathetic', label: 'Apatica', emoji: '😐' },
  { id: 'unmotivated', label: 'Svogliata', emoji: '🫠' },
  { id: 'confused', label: 'Confusa', emoji: '😵‍💫' },
  { id: 'guilty', label: 'In colpa', emoji: '😔' },
  { id: 'low_self_esteem', label: 'Poca autostima', emoji: '🙈' },
  { id: 'panic', label: 'Attacco di panico', emoji: '😱' },
  { id: 'low_energy', label: 'Scarica', emoji: '🪫' },
];

export const SYMPTOM_GROUPS: ChipGroup[] = [
  {
    id: 'pain',
    title: 'Dolore',
    emoji: '〰️',
    open: true,
    items: [
      { id: 'cramps', label: 'Crampi', emoji: '〰️' },
      { id: 'stomach_ache', label: 'Mal di pancia', emoji: '🌀' },
      { id: 'pelvic_pain', label: 'Dolore pelvico', emoji: '📌' },
      { id: 'ovulation_pain', label: 'Dolore ovulatorio', emoji: '📍' },
      { id: 'headache', label: 'Mal di testa', emoji: '🤕' },
      { id: 'migraine', label: 'Emicrania', emoji: '🧠' },
      { id: 'backache', label: 'Mal di schiena', emoji: '🦴' },
      { id: 'breasts', label: 'Seno teso', emoji: '🍒' },
      { id: 'joint_pain', label: 'Dolori articolari', emoji: '🦿' },
      { id: 'muscle_pain', label: 'Dolori muscolari', emoji: '💢' },
      { id: 'heavy_legs', label: 'Gambe pesanti', emoji: '🦵' },
      { id: 'neck_pain', label: 'Collo e spalle', emoji: '🙆' },
      { id: 'painful_sex', label: 'Dolore nei rapporti', emoji: '💔' },
      { id: 'painful_urination', label: 'Bruciore a urinare', emoji: '🔥' },
    ],
  },
  {
    id: 'pain_level',
    title: 'Intensità del dolore',
    emoji: '🌡️',
    items: [
      { id: 'pain_mild', label: 'Lieve', emoji: '🟢' },
      { id: 'pain_moderate', label: 'Moderato', emoji: '🟡' },
      { id: 'pain_severe', label: 'Forte', emoji: '🟠' },
      { id: 'pain_unbearable', label: 'Insopportabile', emoji: '🔴', alert: true },
      { id: 'pain_missed_day', label: 'Mi ha fermata (scuola/lavoro)', emoji: '🛌' },
    ],
  },
  {
    id: 'period',
    title: 'Mestruazioni',
    emoji: '🩸',
    items: [
      { id: 'clots', label: 'Coaguli', emoji: '🫧' },
      { id: 'clots_large', label: 'Coaguli grandi', emoji: '⭕', alert: true },
      { id: 'flow_dark', label: 'Sangue scuro', emoji: '🟤' },
      { id: 'flow_bright', label: 'Sangue rosso vivo', emoji: '🔴' },
      { id: 'leak', label: "Perdite fuori dall'assorbente", emoji: '😬' },
      { id: 'change_hourly', label: 'Cambio ogni ora', emoji: '⏱️', alert: true },
      { id: 'pad', label: 'Assorbente', emoji: '🩹', track: true },
      { id: 'tampon', label: 'Tampone', emoji: '🧻', track: true },
      { id: 'cup', label: 'Coppetta', emoji: '🥃', track: true },
      { id: 'period_underwear', label: 'Mutande mestruali', emoji: '🩲', track: true },
      { id: 'liner', label: 'Salvaslip', emoji: '🎀', track: true },
    ],
  },
  {
    id: 'discharge',
    title: 'Perdite',
    emoji: '💧',
    items: [
      { id: 'cm_dry', label: 'Asciutto', emoji: '🏜️', track: true },
      { id: 'cm_sticky', label: 'Appiccicose', emoji: '🍯', track: true },
      { id: 'cm_creamy', label: 'Cremose', emoji: '🥛', track: true },
      { id: 'cm_watery', label: 'Acquose', emoji: '💧', track: true },
      { id: 'cm_eggwhite', label: 'Albume', emoji: '🥚', track: true },
      { id: 'cm_spotting', label: 'Tracce di sangue', emoji: '🩸' },
      { id: 'cm_unusual', label: 'Colore insolito', emoji: '🟢' },
      { id: 'cm_clumpy', label: 'Grumose', emoji: '🧀' },
    ],
  },
  {
    id: 'intimate',
    title: 'Salute intima',
    emoji: '🌸',
    items: [
      { id: 'itching', label: 'Prurito', emoji: '🌶️' },
      { id: 'burning', label: 'Bruciore', emoji: '🔥' },
      { id: 'unusual_odor', label: 'Odore insolito', emoji: '👃' },
      { id: 'vaginal_dryness', label: 'Secchezza', emoji: '🏜️' },
      { id: 'swelling_intimate', label: 'Gonfiore', emoji: '🎈' },
      { id: 'cystitis', label: 'Cistite', emoji: '🚻' },
      { id: 'yeast', label: 'Candida', emoji: '🍄' },
    ],
  },
  {
    id: 'digestion',
    title: 'Digestione',
    emoji: '🫄',
    items: [
      { id: 'bloating', label: 'Gonfiore', emoji: '🎈' },
      { id: 'nausea', label: 'Nausea', emoji: '🤢' },
      { id: 'vomit', label: 'Vomito', emoji: '🤮' },
      { id: 'constipation', label: 'Stitichezza', emoji: '🧱' },
      { id: 'diarrhea', label: 'Diarrea', emoji: '🚽' },
      { id: 'gas', label: 'Aria nella pancia', emoji: '💨' },
      { id: 'heartburn', label: 'Bruciore di stomaco', emoji: '🔥' },
    ],
  },
  {
    id: 'appetite',
    title: 'Appetito',
    emoji: '🍽️',
    items: [
      { id: 'cravings', label: 'Voglia di dolce', emoji: '🍫' },
      { id: 'cravings_salty', label: 'Voglia di salato', emoji: '🥨' },
      { id: 'cravings_carbs', label: 'Voglia di carboidrati', emoji: '🍕' },
      { id: 'increased_appetite', label: 'Più fame', emoji: '🍝' },
      { id: 'low_appetite', label: 'Poca fame', emoji: '🥄' },
      { id: 'thirst', label: 'Tanta sete', emoji: '🥤' },
    ],
  },
  {
    id: 'skin',
    title: 'Pelle e capelli',
    emoji: '✨',
    items: [
      { id: 'acne', label: 'Acne', emoji: '🔴' },
      { id: 'oily_skin', label: 'Pelle grassa', emoji: '✨' },
      { id: 'dry_skin', label: 'Pelle secca', emoji: '🍂' },
      { id: 'glowing_skin', label: 'Pelle luminosa', emoji: '🌟' },
      { id: 'oily_hair', label: 'Capelli grassi', emoji: '💇' },
      { id: 'hair_loss', label: 'Caduta dei capelli', emoji: '🪮' },
      { id: 'cold_sore', label: 'Herpes labiale', emoji: '👄' },
    ],
  },
  {
    id: 'body',
    title: 'Corpo',
    emoji: '🫀',
    items: [
      { id: 'water_retention', label: 'Ritenzione idrica', emoji: '💦' },
      { id: 'hot_flashes', label: 'Vampate', emoji: '🥵' },
      { id: 'night_sweats', label: 'Sudorazione notturna', emoji: '🌛' },
      { id: 'chills', label: 'Brividi', emoji: '🥶' },
      { id: 'fever', label: 'Febbre', emoji: '🌡️' },
      { id: 'dizziness', label: 'Capogiri', emoji: '😵' },
      { id: 'palpitations', label: 'Palpitazioni', emoji: '💓' },
      { id: 'cold_hands', label: 'Mani e piedi freddi', emoji: '🧊' },
      { id: 'allergy', label: 'Allergia', emoji: '🤧' },
      { id: 'cold', label: 'Raffreddore', emoji: '🤒' },
    ],
  },
  {
    id: 'energy',
    title: 'Energia e sonno',
    emoji: '🌙',
    items: [
      { id: 'fatigue', label: 'Stanchezza', emoji: '🥱' },
      { id: 'drowsy', label: 'Sonnolenza', emoji: '💤' },
      { id: 'brain_fog', label: 'Mente annebbiata', emoji: '🌫️' },
      { id: 'poor_focus', label: 'Poca concentrazione', emoji: '🔀' },
      { id: 'insomnia', label: 'Insonnia', emoji: '🌙' },
      { id: 'sleep_good', label: 'Dormito bene', emoji: '😴', track: true },
      { id: 'sleep_bad', label: 'Dormito male', emoji: '🥴' },
      { id: 'vivid_dreams', label: 'Sogni intensi', emoji: '💭' },
      { id: 'nap', label: 'Pisolino', emoji: '🛋️', track: true },
    ],
  },
  {
    id: 'sex',
    title: 'Sessualità',
    emoji: '💞',
    items: [
      { id: 'sex', label: 'Rapporto', emoji: '💞', track: true },
      { id: 'sex_protected', label: 'Protetto', emoji: '🛡️', track: true },
      { id: 'sex_unprotected', label: 'Non protetto', emoji: '❗', track: true },
      { id: 'solo', label: 'Da sola', emoji: '💫', track: true },
      { id: 'orgasm', label: 'Orgasmo', emoji: '🎆', track: true },
      { id: 'libido_high', label: 'Libido alta', emoji: '🔥' },
      { id: 'libido_low', label: 'Libido bassa', emoji: '🧊' },
    ],
  },
  {
    id: 'tests',
    title: 'Fertilità e test',
    emoji: '🧪',
    items: [
      { id: 'lh_positive', label: 'Test LH +', emoji: '🧪', track: true },
      { id: 'lh_negative', label: 'Test LH −', emoji: '⚪', track: true },
      { id: 'preg_test_pos', label: 'Test gravidanza +', emoji: '➕', track: true },
      { id: 'preg_test_neg', label: 'Test gravidanza −', emoji: '➖', track: true },
      { id: 'trying', label: 'Cerchiamo un bambino', emoji: '👶', track: true },
    ],
  },
  {
    id: 'meds',
    title: 'Contraccezione e farmaci',
    emoji: '💊',
    items: [
      { id: 'pill', label: 'Pillola presa', emoji: '💊', track: true },
      { id: 'pill_missed', label: 'Pillola dimenticata', emoji: '⏰', track: true },
      { id: 'pill_late', label: 'Pillola in ritardo', emoji: '🕒', track: true },
      { id: 'patch', label: 'Cerotto', emoji: '🩹', track: true },
      { id: 'ring', label: 'Anello', emoji: '💍', track: true },
      { id: 'emergency_pill', label: 'Pillola del giorno dopo', emoji: '🚨', track: true },
      { id: 'painkiller', label: 'Antidolorifico', emoji: '💊', track: true },
      { id: 'antibiotic', label: 'Antibiotico', emoji: '🧫', track: true },
      { id: 'iron', label: 'Ferro', emoji: '🧲', track: true },
      { id: 'supplements', label: 'Integratori', emoji: '🌿', track: true },
      { id: 'hot_water_bottle', label: 'Borsa calda', emoji: '♨️', track: true },
    ],
  },
  {
    id: 'lifestyle',
    title: 'Stile di vita',
    emoji: '🌿',
    items: [
      { id: 'walk', label: 'Camminata', emoji: '🚶‍♀️', track: true },
      { id: 'workout', label: 'Allenamento', emoji: '🏋️', track: true },
      { id: 'running', label: 'Corsa', emoji: '🏃‍♀️', track: true },
      { id: 'yoga', label: 'Yoga / stretching', emoji: '🧘', track: true },
      { id: 'swim', label: 'Nuoto', emoji: '🏊‍♀️', track: true },
      { id: 'dance', label: 'Ballo', emoji: '💃', track: true },
      { id: 'water_good', label: 'Bevuto tanta acqua', emoji: '💧', track: true },
      { id: 'healthy_food', label: 'Mangiato sano', emoji: '🥗', track: true },
      { id: 'junk_food', label: 'Cibo spazzatura', emoji: '🍟', track: true },
      { id: 'caffeine', label: 'Tanta caffeina', emoji: '☕', track: true },
      { id: 'alcohol', label: 'Alcol', emoji: '🍷', track: true },
      { id: 'smoking', label: 'Fumo', emoji: '🚬', track: true },
      { id: 'meditation', label: 'Meditazione', emoji: '🕯️', track: true },
      { id: 'selfcare', label: 'Coccole per me', emoji: '🛁', track: true },
    ],
  },
  {
    id: 'events',
    title: 'Giornata',
    emoji: '📅',
    items: [
      { id: 'stress_work', label: 'Stress lavoro/studio', emoji: '📚', track: true },
      { id: 'exam', label: 'Esame / scadenza', emoji: '📝', track: true },
      { id: 'travel', label: 'Viaggio', emoji: '✈️', track: true },
      { id: 'jet_lag', label: 'Fuso orario', emoji: '🌍', track: true },
      { id: 'friends', label: 'Con gli amici', emoji: '🥂', track: true },
      { id: 'date', label: 'Appuntamento', emoji: '🌹', track: true },
      { id: 'argument', label: 'Litigio', emoji: '⚡', track: true },
      { id: 'sick', label: 'Malata', emoji: '🤒', track: true },
      { id: 'doctor', label: 'Visita medica', emoji: '🩺', track: true },
      { id: 'vacation', label: 'Vacanza', emoji: '🏖️', track: true },
    ],
  },
];
