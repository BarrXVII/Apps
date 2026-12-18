import type { ActionId, FounderId, Role, SectorId } from './types';

export interface Sector {
  id: SectorId;
  emoji: string;
  name: string;
  pitch: string;
  /** Prezzo mensile per utente pagante (€). */
  price: number;
  /** Quota di utenti che paga. */
  conversion: number;
  /** Utenti massimi raggiungibili. */
  market: number;
  /** Nuovi utenti al mese con statistiche medie. */
  baseGrowth: number;
  /** Costo dei server per utente al mese (€). */
  serveCost: number;
  /** Quanto pesa un incidente: settori a rischio alto ne soffrono di più. */
  risk: number;
  traits: string[];
}

export const SECTORS: Record<SectorId, Sector> = {
  tutor: {
    id: 'tutor',
    emoji: '🎓',
    name: 'Tutor per studenti',
    pitch: 'Un insegnante privato con l’IA, sempre disponibile, per ogni materia.',
    price: 12,
    conversion: 0.1,
    market: 7_000_000,
    baseGrowth: 9_000,
    serveCost: 0.6,
    risk: 1,
    traits: ['Cresce in fretta', 'Prezzo basso', 'Scuole e genitori ti osservano'],
  },
  clinica: {
    id: 'clinica',
    emoji: '🩺',
    name: 'Assistente per medici',
    pitch: 'Riassume le visite, suggerisce esami, libera tempo ai medici.',
    price: 89,
    conversion: 0.35,
    market: 250_000,
    baseGrowth: 700,
    serveCost: 14,
    risk: 1.8,
    traits: ['Clienti che pagano bene', 'Cresce piano', 'Un errore costa caro'],
  },
  agenti: {
    id: 'agenti',
    emoji: '🤖',
    name: 'Agenti per aziende',
    pitch: 'Assistenti che lavorano da soli: ordini, email, fatture, clienti.',
    price: 149,
    conversion: 0.2,
    market: 250_000,
    baseGrowth: 1_100,
    serveCost: 15,
    risk: 1.4,
    traits: ['Contratti ricchi', 'Server costosi', 'Gli agenti a volte esagerano'],
  },
  studio: {
    id: 'studio',
    emoji: '🎬',
    name: 'Studio video con l’IA',
    pitch: 'Video, immagini e voci da una frase. Per creator e piccoli brand.',
    price: 15,
    conversion: 0.1,
    market: 6_000_000,
    baseGrowth: 12_000,
    serveCost: 0.85,
    risk: 1.3,
    traits: ['Virale', 'Server molto costosi', 'Rischio deepfake'],
  },
};

export interface Founder {
  id: FounderId;
  emoji: string;
  name: string;
  bonus: string;
}

export const FOUNDERS: Record<FounderId, Founder> = {
  ricercatrice: { id: 'ricercatrice', emoji: '🧪', name: 'Ex ricercatrice', bonus: 'Addestrare il modello rende il 30% in più' },
  venditore: { id: 'venditore', emoji: '🗣️', name: 'Venditore nato', bonus: 'Marketing più efficace e investitori più generosi' },
  idealista: { id: 'idealista', emoji: '🌱', name: 'Idealista', bonus: 'Parti con più reputazione, e il team ti segue anche nei momenti duri' },
};

export interface ActionDef {
  id: ActionId;
  emoji: string;
  name: string;
  desc: string;
}

export const ACTIONS: ActionDef[] = [
  { id: 'addestra', emoji: '🧠', name: 'Addestra il modello', desc: 'Più qualità. Costa GPU, e più il modello è bravo più costa migliorarlo.' },
  { id: 'prodotto', emoji: '🛠️', name: 'Nuove funzioni', desc: 'Un po’ di qualità, nuovi utenti e un po’ di hype.' },
  { id: 'marketing', emoji: '📣', name: 'Campagna marketing', desc: 'Tanto hype, quindi più utenti. Costa 25.000 €.' },
  { id: 'sicurezza', emoji: '🛡️', name: 'Test di sicurezza', desc: 'Meno incidenti, meno guai con le autorità.' },
  { id: 'investitori', emoji: '💼', name: 'Cerca investitori', desc: 'Prova a chiudere un round. Ogni round cede una parte dell’azienda.' },
  { id: 'pausa', emoji: '🏖️', name: 'Pausa per il team', desc: 'Il morale risale. Si lavora un po’ meno.' },
  { id: 'verde', emoji: '🌿', name: 'Energia rinnovabile', desc: 'Server a energia pulita: reputazione e meno costi nel tempo. 40.000 €.' },
];

export const ROLES: Record<Role, { emoji: string; name: string; does: string }> = {
  ricerca: { emoji: '🔬', name: 'Ricerca', does: 'Migliora il modello ogni mese' },
  ingegneria: { emoji: '⚙️', name: 'Ingegneria', does: 'Prodotto più stabile, meno utenti persi' },
  crescita: { emoji: '📈', name: 'Crescita', does: 'Porta nuovi utenti' },
  sicurezza: { emoji: '🛡️', name: 'Sicurezza', does: 'Tiene alta la sicurezza' },
};

export const SALARY = 7_000;
export const HIRE_COST = 4_000;
export const MAX_HIRES_PER_MONTH = 3;
export const ACTIONS_PER_MONTH = 2;
export const MAX_MONTHS = 60;
export const GOAL = 1_000_000_000;

/** Le sedi: a ogni traguardo di valutazione la startup trasloca. L'ultima è la vittoria. */
export const HQ = [
  { min: 0, emoji: '🔧', name: 'Garage', move: '' },
  { min: 5_000_000, emoji: '☕', name: 'Coworking', move: 'Addio garage! Vi trasferite in un coworking, con caffè gratis e sedie che non cigolano.' },
  { min: 30_000_000, emoji: '🏠', name: 'Ufficio', move: 'Un ufficio tutto vostro, con il logo sulla porta.' },
  { min: 120_000_000, emoji: '🏢', name: 'Piano intero', move: 'Vi prendete un intero piano di un palazzo in centro.' },
  { min: 400_000_000, emoji: '🏫', name: 'Campus', move: 'Un campus con giardino, mensa e una sala riunioni a forma di garage, per ricordare da dove venite.' },
  { min: GOAL, emoji: '🏙️', name: 'Grattacielo', move: '' },
];

export const ROUND_NAMES = ['Seed', 'Serie A', 'Serie B', 'Serie C', 'Serie D', 'Pre-IPO', 'Round finale'];
/** Valutazione minima per avere un'offerta, per round. */
export const ROUND_MIN = [2_000_000, 12_000_000, 50_000_000, 150_000_000, 350_000_000, 600_000_000, 800_000_000];
export const INVESTORS = ['Vortex Capital', 'Rondine Ventures', 'Tramontana Partners', 'Fondo Aurora', 'Kappa Growth', 'Titan Ventures', 'Orbita Capital'];

export const STAT_LABELS: Record<string, string> = {
  quality: 'Qualità',
  safety: 'Sicurezza',
  reputation: 'Reputazione',
  morale: 'Morale',
  hype: 'Hype',
  green: 'Energia pulita',
};

export const NEWS: string[] = [
  'Titan presenta un modello “mille volte più grande”. Nessuno sa a cosa serva.',
  'Gli occhiali smart superano i tablet nelle vendite di Natale.',
  'L’Ufficio europeo per l’IA pubblica nuove linee guida sull’AI Act.',
  'Un procione entra in un data center di Milano. “Nessun danno, ha solo mangiato un cavo.”',
  'I prezzi delle GPU scendono del 10%. Gli analisti: “Durerà poco”.',
  'Sondaggio: il 62% degli italiani usa un assistente IA almeno una volta a settimana.',
  'Una startup di Torino raccoglie 40 milioni per un’IA che scrive canzoni neomelodiche.',
  'I data center consumano più energia di un piccolo Paese, dice un nuovo rapporto.',
  'Le scuole discutono: l’IA va vietata o insegnata?',
  'Primo processo in Europa per un video deepfake usato in una truffa.',
  'Il trend del mese: chiedere all’IA di descrivere la propria città “come un film horror”.',
  'Un fondo americano apre un ufficio a Milano: “Cerchiamo la prossima startup europea da un miliardo”.',
  'Nuova bolla? Le startup di IA valgono in media 40 volte i ricavi.',
  'Un nonno di 92 anni diventa virale spiegando come usa l’IA per l’orto.',
  'Le aziende assumono “addestratori di agenti”: è il lavoro più cercato dell’anno.',
  'I modelli open source raggiungono quelli chiusi in quasi tutti i test.',
  'Le bollette dei data center finiscono in Parlamento.',
  'Hackathon record a Bologna: 3.000 sviluppatori, 48 ore, 1 macchinetta del caffè.',
  'Uno studio: chi usa l’IA per i compiti impara di più se l’IA fa domande invece di dare risposte.',
  'Gli smart glasses con assistente vocale arrivano anche in farmacia.',
];
