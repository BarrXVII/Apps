// La storia principale: capitoli, obiettivi, dialoghi e colpi di scena.

export interface Line { who: string; text: string; }
export interface Choice { label: string; id: string; }

export type StepKind = 'interact' | 'talk' | 'collect' | 'build' | 'village' | 'recruit' | 'kill' | 'goto' | 'survive' | 'level' | 'craft' | 'multi';

export interface Step {
  id: string;
  chapter: number;
  goal: string;
  kind: StepKind;
  target?: string;
  n?: number;
  start?: Line[];
  end?: Line[];
  choice?: { prompt: string; options: Choice[] };
  hint?: string;
}

export const CHAPTERS = [
  'Risveglio', 'Il primo fuoco', 'Voci nella radio', 'Il Re dei Corvi', 'Il Canto', 'La talpa', 'Progetto ECO', 'L\'ultima frequenza', 'La città ribelle',
];

const ELIA = 'Elia (radio)';

export const STORY: Step[] = [
  // ---------- Capitolo 0 ----------
  {
    id: 's0_ambulanza', chapter: 0, kind: 'interact', target: 'ambulanza', goal: 'Fruga nell\'ambulanza ribaltata',
    start: [
      { who: 'Tu', text: 'La testa... Fischia tutto. Un\'ambulanza ribaltata sulla statale. Ho ancora l\'ago della flebo nel braccio.' },
      { who: 'Tu', text: 'Non ricordo come mi chiamo. Non ricordo niente. Solo un suono, come un canto, che mi gira in testa.' },
    ],
    end: [{ who: 'Tu', text: 'Una pistola, delle bende e una piastrina: «S. — PROGETTO ECO». Accanto, un simbolo: un\'onda dentro un cerchio.' }],
    hint: 'Avvicinati e premi Usa.',
  },
  {
    id: 's0_radio', chapter: 0, kind: 'interact', target: 'radio_stazione', goal: 'Una radio gracchia nella stazione di servizio',
    end: [
      { who: ELIA, text: '...se qualcuno mi sente... qui è Elia, del Consorzio Aurora. Le zone sicure sono piene. Non venite.' },
      { who: ELIA, text: 'Se sei vivo, fortifica dove sei. Accendi un fuoco: i morti lo temono e i vivi lo cercano. Ti richiamerò su questa frequenza.' },
    ],
  },
  { id: 's0_legna', chapter: 0, kind: 'collect', target: 'legno', n: 8, goal: 'Raccogli legna', hint: 'Abbatti alberi, smonta mobili e cumuli: avvicinati e tieni premuto Usa.' },
  {
    id: 's0_falo', chapter: 0, kind: 'interact', target: 'falo', goal: 'Accendi il Falò (5 legna)',
    end: [{ who: 'Tu', text: 'Un fuoco. Un punto da cui ricominciare. Da qui in poi questo posto è mio: l\'Avamposto.' }],
  },
  { id: 's0_muri', chapter: 0, kind: 'build', target: 'muro', n: 4, goal: 'Costruisci muri attorno al Falò', hint: 'Premi Costruisci, scegli un pezzo, tocca il terreno e conferma.' },
  { id: 's0_letto', chapter: 0, kind: 'build', target: 'letto', n: 1, goal: 'Costruisci una branda' },
  {
    id: 's0_notte', chapter: 0, kind: 'survive', goal: 'Sopravvivi alla prima notte',
    start: [{ who: ELIA, text: 'Hai acceso il fuoco? Bene. Ma la luce attira anche loro. Stanotte arriveranno. Tieniti pronto.' }],
    hint: 'Gli zombie arrivano alle 22. Puoi dormire nella branda per far passare il tempo.',
  },
  // ---------- Capitolo 1 ----------
  {
    id: 's1_segnale', chapter: 1, kind: 'goto', target: 'casa_marta', goal: 'Raggiungi la casa assediata a Borgo Salici',
    start: [
      { who: ELIA, text: 'Sei ancora vivo. Sei più duro di quanto pensassi.' },
      { who: ELIA, text: 'Ho captato un SOS da Borgo Salici, a nord. Un\'infermiera, chiusa al primo piano di una casa circondata dai morti.' },
    ],
  },
  {
    id: 's1_marta', chapter: 1, kind: 'talk', target: 'marta', goal: 'Libera la casa e parla con Marta (primo piano)',
    end: [
      { who: 'Marta', text: 'Pensavo di morire quassù. Grazie... davvero.' },
      { who: 'Marta', text: 'Prima che cominciasse ho visto un elicottero bianco atterrare al San Rocco. Con la scritta AURORA. Scaricava casse, non caricava persone.' },
      { who: 'Marta', text: 'Ho le mani ferme e so ricucire. Se hai un posto per me, vengo.' },
    ],
  },
  { id: 's1_casa', chapter: 1, kind: 'village', target: 'casa', goal: 'Costruisci una Casa nel villaggio', hint: 'Avvicinati a un cartello «Lotto edificabile» e premi Usa.' },
  { id: 's1_magazzino', chapter: 1, kind: 'village', target: 'magazzino', goal: 'Costruisci il Magazzino' },
  { id: 's1_tre', chapter: 1, kind: 'recruit', n: 3, goal: 'Raduna 3 sopravvissuti', hint: 'Cerca i segnali SOS sulla mappa: chi salvi può unirsi a te.' },
  // ---------- Capitolo 2 ----------
  {
    id: 's2_radio', chapter: 2, kind: 'village', target: 'radio', goal: 'Costruisci la Torre Radio',
    start: [{ who: 'Marta', text: 'Con una vera radio potremmo trovare altri sopravvissuti. E parlare meglio con il tuo amico Elia.' }],
  },
  {
    id: 's2_cassa', chapter: 2, kind: 'interact', target: 'cassa_aurora', goal: 'Recupera la cassa all\'Ospedale San Rocco (primo piano)',
    start: [
      { who: ELIA, text: 'Finalmente una linea pulita. Ascolta: al San Rocco c\'è una cassa di vaccini sperimentali di Aurora.' },
      { who: ELIA, text: 'I Corvi, una banda di predoni, ci stanno girando attorno. Recuperala tu: ne daremo una parte anche alla tua gente.' },
    ],
    end: [{ who: 'Tu', text: 'Pesa troppo per essere medicine. Ronza, se ci appoggio l\'orecchio. E sopra c\'è lo stesso simbolo della mia piastrina.' }],
  },
  {
    id: 's2_consegna', chapter: 2, kind: 'interact', target: 'v_radio', goal: 'Porta la cassa alla Torre Radio dell\'avamposto',
    end: [
      { who: ELIA, text: 'Ottimo lavoro. Lasciala fuori dalle mura: stanotte un nostro mezzo passerà a prenderla.' },
      { who: 'Ottavio', text: 'Ehi, voi del falò! Mi chiamo Ottavio, faccio il meccanico. Vi ho visti dalla statale. Aggiusto qualsiasi cosa, giuro.' },
      { who: 'Tu', text: 'Benvenuto, Ottavio. C\'è sempre bisogno di mani buone.' },
    ],
  },
  // ---------- Capitolo 3 ----------
  {
    id: 's3_assalto', chapter: 3, kind: 'survive', goal: 'Respingi l\'assalto dei Corvi',
    start: [
      { who: 'Voce sconosciuta', text: 'Ehi, falò! Sono Rasoio. Quella cassa era nostra: ce l\'avevano promessa.' },
      { who: 'Rasoio', text: 'Stanotte veniamo a riprendercela. Con gli interessi.' },
    ],
  },
  {
    id: 's3_rasoio', chapter: 3, kind: 'kill', target: 'rasoio', goal: 'Assalta la Fortezza dei Corvi e sconfiggi Rasoio',
    start: [{ who: 'Marta', text: 'La cassa è sparita stanotte. Nessuno ha visto il mezzo di Aurora. I Corvi stanno a est, sulla statale. Finiamola.' }],
    end: [
      { who: 'Rasoio', text: 'Credi... di essere l\'eroe? Ah... Aurora ci paga in medicine per svuotare i villaggi.' },
      { who: 'Rasoio', text: 'Noi rubiamo le casse e le portiamo dove ci dicono. Loro accendono il Canto... e i morti arrivano come un fiume.' },
      { who: 'Rasoio', text: 'Chiedi alla tua amica radio... cosa c\'era dentro quella cassa.' },
    ],
  },
  {
    id: 's3_kira', chapter: 3, kind: 'talk', target: 'kira', goal: 'Libera la prigioniera nella baracca di Rasoio',
    end: [
      { who: 'Kira', text: 'Tre settimane legata qui dentro. Ero vedetta alla Base Orione, prima che cadesse.' },
      { who: 'Kira', text: 'So sparare a quattrocento metri. E so chi c\'è dietro tutto questo: gente vestita di bianco, con le maschere a gas.' },
      { who: 'Kira', text: 'Portami via di qui e ti presto il mio fucile.' },
    ],
  },
  // ---------- Capitolo 4 ----------
  { id: 's4_officina', chapter: 4, kind: 'village', target: 'officina', goal: 'Costruisci l\'Officina', start: [{ who: 'Kira', text: 'Se vogliamo colpire chi muove le orde ci servono armi vere. Un\'officina, per cominciare.' }] },
  {
    id: 's4_ripetitori', chapter: 4, kind: 'multi', target: 'ripetitore', n: 3, goal: 'Sabota i 3 ripetitori della Fonderia Vulcano',
    start: [
      { who: 'Kira', text: 'Di notte, dalla Zona Industriale arriva un ronzio. Le orde si muovono verso quel suono come falene.' },
      { who: 'Kira', text: 'Viene dalla Fonderia Vulcano. La sorveglia la Compagnia Ferro: mercenari. Gente pagata bene.' },
    ],
  },
  { id: 's4_capitano', chapter: 4, kind: 'kill', target: 'capitano', goal: 'Sconfiggi il Capitano Ferro' },
  {
    id: 's4_documenti', chapter: 4, kind: 'interact', target: 'documento_eco', goal: 'Leggi i documenti sul ballatoio della fonderia',
    end: [
      { who: 'Documento', text: 'PROGETTO ECO — rapporto 47. Le frequenze di richiamo guidano gli infetti con una precisione di duecento metri.' },
      { who: 'Documento', text: 'Applicazione: bonifica degli insediamenti non autorizzati. Responsabile scientifico: dott. S. — Direttore: E. Varga.' },
      { who: 'Tu', text: 'Dottor S... Come la mia piastrina.' },
      { who: ELIA, text: 'Non credere a quei fogli. La Compagnia Ferro era fuori controllo. Aurora vuole solo salvare chi può essere salvato.' },
    ],
  },
  // ---------- Capitolo 5 ----------
  {
    id: 's5_notte', chapter: 5, kind: 'survive', goal: 'Sopravvivi all\'attacco: qualcuno ha sabotato le mura',
    start: [
      { who: 'Marta', text: 'Qualcuno ha segato i pali delle mura. Non sono stati gli zombie: i tagli sono puliti.' },
      { who: 'Marta', text: 'E la radio capta il Canto. Stanotte arrivano da tutte le parti.' },
    ],
  },
  {
    id: 's5_indizio', chapter: 5, kind: 'interact', target: 'radio_nascosta', goal: 'Cerca indizi nell\'avamposto',
    end: [{ who: 'Tu', text: 'Una radio di Aurora, nascosta sotto le assi. Accanto, i turni di guardia scritti a mano. È la calligrafia di Ottavio.' }],
  },
  {
    id: 's5_ottavio', chapter: 5, kind: 'talk', target: 'ottavio', goal: 'Affronta Ottavio',
    end: [
      { who: 'Ottavio', text: 'Mi hanno promesso un posto nella zona sicura per mia figlia. Bastava dirgli quante guardie avevamo. E segare due pali...' },
      { who: 'Ottavio', text: 'Elia sente tutto quello che diciamo. Mi dispiace. Mi dispiace davvero.' },
    ],
    choice: { prompt: 'Che ne fai di Ottavio?', options: [{ label: 'Esilialo dall\'avamposto', id: 'esilia' }, { label: 'Perdonalo: ci darà i codici di Aurora', id: 'perdona' }] },
  },
  // ---------- Capitolo 6 ----------
  {
    id: 's6_tessera', chapter: 6, kind: 'interact', target: 'tessera', goal: 'Trova la tessera nel Comando della Base Orione (primo piano)',
    start: [{ who: 'Kira', text: 'Se ECO ha un cuore, è sotto la Base Orione. Il comandante teneva le chiavi del bunker nel suo ufficio.' }],
    end: [{ who: 'Tu', text: 'Una tessera magnetica con il simbolo di Aurora. E un registratore, ancora acceso, sulla scrivania accanto.' }],
  },
  {
    id: 's6_registrazione', chapter: 6, kind: 'interact', target: 'registrazione', goal: 'Ascolta il registratore',
    end: [
      { who: 'Registrazione', text: 'Registro personale del responsabile scientifico S., giorno 112. Varga ha usato ECO sulla città.' },
      { who: 'Registrazione', text: 'Non per bonificare: per spingere i sopravvissuti nelle zone sicure, dove diventano manodopera. Cavie. Ho preso la chiave del nucleo.' },
      { who: 'Registrazione', text: 'Scappo stanotte con un\'ambulanza. Se mi prendono... che qualcuno spenga il Canto.' },
      { who: 'Tu', text: 'È la mia voce. Sono io. Ho costruito io il Canto.' },
      { who: 'Elia (radio)', text: 'Finalmente ti ricordi, S. Ti ho guidato passo dopo passo: mi hai riportato la cassa senza nemmeno saperlo.' },
      { who: 'Elia Varga', text: 'Sì, sono io il direttore. E stanotte la tua piccola città ribelle diventerà un esempio per tutti.' },
    ],
  },
  { id: 's6_assedio', chapter: 6, kind: 'survive', goal: 'Resisti all\'assedio di Aurora', start: [{ who: 'Elia Varga', text: 'Ascolta, S. Il Canto più forte che tu abbia mai scritto. Suona per te.' }] },
  // ---------- Capitolo 7 ----------
  { id: 's7_lab', chapter: 7, kind: 'village', target: 'laboratorio', goal: 'Costruisci il Laboratorio', start: [{ who: 'Marta', text: 'Se tu l\'hai costruito, tu puoi spegnerlo. Ti serve un laboratorio. Ti serve tempo. Te lo daremo noi.' }] },
  { id: 's7_disturbatore', chapter: 7, kind: 'craft', target: 'disturbatore', goal: 'Costruisci il Disturbatore nel Laboratorio' },
  { id: 's7_bunker', chapter: 7, kind: 'interact', target: 'porta_bunker', goal: 'Apri il Bunker Aurora alla Base Orione', start: [{ who: 'Kira', text: 'Tessera e disturbatore. Andiamo a chiudere questa storia.' }] },
  {
    id: 's7_pastore', chapter: 7, kind: 'kill', target: 'pastore', goal: 'Sconfiggi il Pastore',
    start: [{ who: 'Il Pastore', text: 'Il gregge torna sempre dal pastore. Anche tu, S. Anche tu sei tornato.' }],
  },
  {
    id: 's7_nucleo', chapter: 7, kind: 'interact', target: 'nucleo_eco', goal: 'Raggiungi il Nucleo ECO',
    end: [
      { who: 'Elia Varga', text: 'Fermati, S. Con ECO potresti comandare i morti. Nessuno toccherebbe più la tua città. Pensaci.' },
    ],
    choice: { prompt: 'Il Nucleo ECO pulsa davanti a te.', options: [{ label: 'Distruggi ECO per sempre', id: 'distruggi' }, { label: 'Prendi il controllo del Canto', id: 'controlla' }] },
  },
  { id: 's8_libero', chapter: 8, kind: 'level', n: 6, goal: 'Fai crescere la città ribelle (livello 6)' },
];

export const STEP_INDEX: Record<string, number> = Object.fromEntries(STORY.map((s, i) => [s.id, i]));

export const ENDINGS: Record<string, Line[]> = {
  distruggi: [
    { who: 'Tu', text: 'No. Il Canto finisce qui.' },
    { who: 'Elia Varga', text: 'Stupido... senza ECO i morti andranno dove vogliono. Anche da te.' },
    { who: 'Tu', text: 'Meglio un mondo pericoloso che un mondo con un padrone.' },
    { who: 'Marta', text: 'Le orde si sparpagliano: senza il Canto sono solo morti che vagano. Siamo liberi. Davvero liberi.' },
  ],
  controlla: [
    { who: 'Tu', text: 'Hai ragione, Varga. Ma il direttore adesso sono io.' },
    { who: 'Elia Varga', text: 'Cosa... cosa stai facendo? Il segnale... sta venendo verso di me...' },
    { who: 'Kira', text: 'Le orde si sono voltate verso le zone sicure di Aurora. Spero tu sappia quello che fai.' },
    { who: 'Tu', text: 'Nessuno toccherà mai più la nostra città.' },
  ],
};
