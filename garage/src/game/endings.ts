import type { EndingId, GameState } from './types';
import { eur } from './events';
import { valuation } from './core';

export interface Ending {
  id: EndingId;
  emoji: string;
  title: string;
  good: boolean;
  text: (s: GameState) => string;
}

export const ENDINGS: Record<EndingId, Ending> = {
  grattacielo: {
    id: 'grattacielo',
    emoji: '🏙️',
    title: 'Il grattacielo',
    good: true,
    text: (s) =>
      `${s.name} vale più di un miliardo di euro. Dal garage al grattacielo in ${s.month} mesi: il vostro logo ora si accende ogni sera sull’ultimo piano. La tua quota vale ${eur(valuation(s) * s.equity)}. Tua madre ora dice a tutti che “lavori con i computer”.`,
  },
  acquisita: {
    id: 'acquisita',
    emoji: '🤝',
    title: 'Venduta a Titan',
    good: true,
    text: (s) =>
      `Titan compra ${s.name} per ${eur(s.flags.salePrice ?? valuation(s))}. Tu incassi ${eur((s.flags.salePrice ?? valuation(s)) * s.equity)}. Sei ricco, e dopo sei mesi il tuo prodotto viene chiuso “per concentrarsi sulle priorità”.`,
  },
  solida: {
    id: 'solida',
    emoji: '🏡',
    title: 'Piccola ma solida',
    good: true,
    text: (s) => `Cinque anni dopo, ${s.name} non è arrivata al grattacielo, ma guadagna più di quanto spende. Nessuna copertina, nessun miliardo, ma un team che ti stima e clienti contenti.`,
  },
  zombie: {
    id: 'zombie',
    emoji: '🧟',
    title: 'Startup zombie',
    good: false,
    text: (s) => `Cinque anni dopo, ${s.name} è ancora viva, ma solo grazie ai soldi degli investitori. Non cresce, non chiude. Ogni lunedì è uguale al precedente.`,
  },
  fallimento: {
    id: 'fallimento',
    emoji: '💸',
    title: 'Cassa vuota',
    good: false,
    text: (s) => `Al mese ${s.month} i soldi sono finiti. ${s.name} chiude. Hai imparato più in questi mesi che in dieci anni: la prossima startup andrà meglio.`,
  },
  scandalo: {
    id: 'scandalo',
    emoji: '🗞️',
    title: 'Travolti dallo scandalo',
    good: false,
    text: (s) => `La reputazione di ${s.name} è a zero. Gli utenti cancellano l’account, i clienti stracciano i contratti. Fiducia persa, azienda persa.`,
  },
  fuga: {
    id: 'fuga',
    emoji: '🚪',
    title: 'Tutti a casa',
    good: false,
    text: (s) => `Il team di ${s.name} se n’è andato. Un’azienda di IA senza persone è solo un abbonamento ai server.`,
  },
  autorita: {
    id: 'autorita',
    emoji: '⛔',
    title: 'Bloccati dall’Autorità',
    good: false,
    text: (s) => `Troppi incidenti, troppa poca sicurezza: l’Autorità per l’IA sospende ${s.name} in tutta Europa. La sicurezza non era un optional.`,
  },
};

export const ENDING_ORDER: EndingId[] = ['grattacielo', 'acquisita', 'solida', 'zombie', 'fallimento', 'scandalo', 'fuga', 'autorita'];
