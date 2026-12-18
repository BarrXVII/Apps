import type { Phase } from './cycle';

export interface PhaseInfo {
  name: string;
  emoji: string;
  color: string;
  short: string;
  /** Cosa succede nel corpo. */
  body: string;
  /** Cosa potresti notare. */
  feel: string;
  /** Piccoli consigli. */
  tips: string[];
}

export const PHASES: Record<Phase, PhaseInfo> = {
  menstrual: {
    name: 'Mestruazioni',
    emoji: '🌑',
    color: 'var(--c-menstrual)',
    short: 'Il rivestimento dell\'utero si sfalda: inizia un nuovo ciclo.',
    body:
      'Estrogeni e progesterone sono ai livelli più bassi. Senza gravidanza, l\'endometrio (il rivestimento interno dell\'utero) si sfalda e viene eliminato con il flusso. Il giorno 1 del ciclo è il primo giorno di flusso vero (non lo spotting).',
    feel: 'Crampi, stanchezza, mal di schiena, voglia di stare tranquilla. Dal 2°–3° giorno l\'energia di solito risale.',
    tips: [
      'Calore sulla pancia e movimento leggero aiutano con i crampi.',
      'Cibi ricchi di ferro (legumi, verdure a foglia verde) aiutano a reintegrare.',
      'Un dolore che ti impedisce le attività normali merita una visita: non è "normale da sopportare".',
    ],
  },
  follicular: {
    name: 'Fase follicolare',
    emoji: '🌒',
    color: 'var(--c-follicular)',
    short: 'Gli estrogeni salgono e l\'energia cresce.',
    body:
      'L\'ormone FSH stimola le ovaie a far maturare alcuni follicoli; uno diventa dominante. Gli estrogeni aumentano e l\'endometrio si ricostruisce. Questa fase inizia con le mestruazioni e la sua durata è la parte più variabile del ciclo.',
    feel: 'Più energia, umore più stabile, pelle spesso più luminosa, più voglia di socialità e di nuove sfide.',
    tips: [
      'Un buon momento per allenamenti più intensi e progetti nuovi.',
      'Se il ciclo è irregolare, di solito è questa fase ad allungarsi o accorciarsi.',
    ],
  },
  ovulatory: {
    name: 'Ovulazione',
    emoji: '🌕',
    color: 'var(--c-ovulatory)',
    short: 'Un ovulo viene rilasciato: è il momento più fertile.',
    body:
      'Il picco di estrogeni provoca un picco dell\'ormone LH, e circa 24–36 ore dopo il follicolo rilascia l\'ovulo. L\'ovulo vive 12–24 ore, ma gli spermatozoi possono sopravvivere fino a 5 giorni: per questo la finestra fertile comprende i 5 giorni prima dell\'ovulazione e il giorno stesso.',
    feel: 'Muco cervicale chiaro ed elastico (tipo albume), libido più alta, a volte una fitta su un lato del basso ventre.',
    tips: [
      'Cerchi una gravidanza? Questi sono i giorni chiave; i test di ovulazione (LH) aiutano a individuarli.',
      'Non la cerchi? Le previsioni di un\'app NON sono un contraccettivo affidabile.',
    ],
  },
  luteal: {
    name: 'Fase luteale',
    emoji: '🌘',
    color: 'var(--c-luteal)',
    short: 'Il progesterone prepara l\'utero; verso la fine possono arrivare i sintomi premestruali.',
    body:
      'Il follicolo vuoto diventa corpo luteo e produce progesterone, che prepara l\'endometrio a un eventuale impianto. Questa fase dura di solito 12–14 giorni ed è abbastanza costante. Senza gravidanza, il corpo luteo si esaurisce, gli ormoni calano e arriva il ciclo.',
    feel: 'Temperatura basale un po\' più alta. Negli ultimi giorni: seno teso, gonfiore, voglia di dolci, irritabilità o umore basso (sindrome premestruale).',
    tips: [
      'Sonno regolare, meno sale e caffeina possono ridurre gonfiore e irritabilità.',
      'Annotare i sintomi qui aiuta Luna a scoprire i tuoi schemi premestruali.',
    ],
  },
};

export const DISCLAIMER =
  'Luna offre informazioni generali e stime, non diagnosi mediche, e non è un metodo contraccettivo. Per dubbi sulla tua salute rivolgiti a un medico o ginecologo.';
