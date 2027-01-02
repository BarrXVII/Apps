/** Tutti i dati del gioco: percorso, zone, prezzi, costruzioni, carte, pedine. Nessuna grafica. */
export type Ambito = 'monte' | 'mare' | 'citta' | 'valle';
export type Tipo = 'raduno' | 'luogo' | 'bottega' | 'carta' | 'casello' | 'campo' | 'bivio' | 'bufera' | 'sagra';

export interface Zona { nome: string; ambito: Ambito; colore: string; costo: number }
export const ZONE: Zona[] = [
  { nome: 'Gran Sasso', ambito: 'monte', colore: '#2c64a8', costo: 55 },
  { nome: 'Colli di Teramo', ambito: 'citta', colore: '#b06a12', costo: 65 },
  { nome: 'Costa delle Pinete', ambito: 'mare', colore: '#23764a', costo: 75 },
  { nome: 'Le due città', ambito: 'citta', colore: '#b02a2c', costo: 140 },
  { nome: 'Terre del vino', ambito: 'valle', colore: '#6b1c4b', costo: 95 },
  { nome: 'Costa dei Trabocchi', ambito: 'mare', colore: '#0c7f8e', costo: 120 },
  { nome: 'Majella', ambito: 'monte', colore: '#6550a6', costo: 110 },
  { nome: 'Parco Nazionale', ambito: 'monte', colore: '#56661a', costo: 130 },
  { nome: 'Valle Peligna', ambito: 'valle', colore: '#bf4377', costo: 85 },
  { nome: 'Marsica', ambito: 'valle', colore: '#7b4826', costo: 60 },
];

export interface Casella { tipo: Tipo; nome: string; zona?: number; prezzo?: number; nota: string; poi: number[] }
const L = (nome: string, zona: number, prezzo: number, nota: string): Casella => ({ tipo: 'luogo', nome, zona, prezzo, nota, poi: [] });
const S = (tipo: Tipo, nome: string, nota: string, prezzo?: number): Casella => ({ tipo, nome, nota, prezzo, poi: [] });

/** L'anello in senso orario, dall'Aquila in alto a sinistra: il mare sta a destra, i parchi in basso. Dal Bivio partono due strade. */
export const CASELLE: Casella[] = [
  S('raduno', 'Collemaggio', 'Il raduno delle greggi, all’Aquila. Ogni volta che ci passi vendi la lana.'),
  L('Santo Stefano di Sessanio', 0, 92, 'Borgo di pietra a 1250 metri, già dei Medici.'),
  S('bottega', 'Zafferano di Navelli', 'L’oro rosso dell’altopiano: si raccoglie all’alba, un fiore alla volta.', 145),
  L('Rocca Calascio', 0, 104, 'Una delle rocche più alte d’Italia, 1460 metri.'),
  S('campo', 'Campo Imperatore', 'Il pascolo più grande: il gregge cresce di 2 pecore.'),
  S('bottega', 'Ceramiche di Castelli', 'Maioliche dipinte a mano ai piedi del Monte Camicia.', 145),
  L('Teramo', 1, 132, 'Il duomo, il teatro romano e le virtù del Primo Maggio.'),
  S('carta', 'Voci di piazza', 'Pesca una carta.'),
  L('Civitella del Tronto', 1, 124, 'La fortezza lunga mezzo chilometro, a guardia del confine.'),
  S('casello', 'Casello A14', 'Paghi 12 € per ogni luogo che possiedi, almeno 30.'),
  L('Roseto degli Abruzzi', 2, 148, 'Il lido delle rose.'),
  L('Pineto', 2, 156, 'La pineta sul mare e la Torre di Cerrano.'),
  L('Pescara', 3, 310, 'La città di D’Annunzio e Flaiano.'),
  S('carta', 'Voci di piazza', 'Pesca una carta.'),
  L('Chieti', 3, 268, 'Il Guerriero di Capestrano e la passeggiata della Villa.'),
  S('bivio', 'Il Bivio', 'Di qua il mare, di là i monti. Scegli tu.'),
  L('Tollo', 4, 178, 'Colline di vigne: qui nasce il Tullum.'),
  L('Ortona', 4, 192, 'Il castello aragonese a picco sul porto.'),
  L('San Vito Chietino', 5, 222, 'Il promontorio dannunziano e i suoi trabocchi.'),
  L('Fossacesia', 5, 228, 'San Giovanni in Venere guarda il mare.'),
  L('Vasto', 5, 246, 'Il brodetto, e il golfo visto dalla loggia.'),
  L('Pretoro', 6, 198, 'Il paese del lupo, appeso alla Majella.'),
  L('Guardiagrele', 6, 212, 'La presentosa, il ferro battuto e le sise delle monache.'),
  L('Pacentro', 6, 204, 'Le torri del castello e la corsa degli Zingari.'),
  S('bufera', 'Piano delle Cinque Miglia', 'Altopiano di tormente: al prossimo turno tiri un dado solo.'),
  L('Civitella Alfedena', 7, 242, 'Il borgo del lupo, sopra il lago di Barrea.'),
  L('Pescasseroli', 7, 262, 'La capitale del Parco e dell’orso marsicano.'),
  L('Scanno', 8, 164, 'Il lago a forma di cuore e il costume delle donne.'),
  S('sagra', 'Sagra di Cocullo', 'I serpari e la festa: un tuo luogo diventa la Sagra, affitto doppio.'),
  L('Sulmona', 8, 172, 'La città di Ovidio e dell’acquedotto medievale.'),
  S('bottega', 'Confetti di Sulmona', 'Fiori di zucchero e mandorle.', 145),
  L('Celano', 9, 112, 'Il castello Piccolomini che guarda il Fucino.'),
  L('Avezzano', 9, 126, 'Rinata dopo il terremoto del 1915, vicino al lago che non c’è più.'),
  L('Tagliacozzo', 9, 108, 'Piazza dell’Obelisco e la battaglia che cita Dante.'),
  S('carta', 'Voci di piazza', 'Pesca una carta.'),
];
export const RADUNO = 0, BIVIO = 15, MARE = 16, MONTE = 21, RIUNIONE = 24;
CASELLE.forEach((c, i) => { c.poi = [i + 1]; });
CASELLE[BIVIO].poi = [MARE, MONTE]; CASELLE[MONTE - 1].poi = [RIUNIONE]; CASELLE[CASELLE.length - 1].poi = [RADUNO];

export const COMPRABILI = CASELLE.map((_, i) => i).filter((i) => CASELLE[i].prezzo);
export const DI_ZONA = ZONE.map((_, z) => CASELLE.map((_, i) => i).filter((i) => CASELLE[i].zona === z));
export const BOTTEGHE = COMPRABILI.filter((i) => CASELLE[i].tipo === 'bottega');

/** Affitto = prezzo × questo numero, per livello (0 = base). Con la zona completa la base raddoppia. */
export const CURVA = [0.11, 0.48, 1.15, 2.1, 3.3];
export const BOTTEGA = { sosta: [28, 70, 135], passaggio: 7 };
export const PARTENZA = { soldi: 950, pecore: 4 }, LANA = { base: 90, pecora: 10 };
export const LIVELLI: Record<Ambito, string[]> = {
  monte: ['Chiosco', 'Ristorante', 'B&B', 'Rifugio'],
  mare: ['Chiosco', 'Ristorante', 'B&B', 'Trabocco'],
  citta: ['Chiosco', 'Ristorante', 'B&B', 'Teatro'],
  valle: ['Chiosco', 'Ristorante', 'B&B', 'Cantina'],
};
export const STAGIONI: { nome: string; ambito: Ambito; detto: string; dove: string }[] = [
  { nome: 'Primavera', ambito: 'citta', detto: 'Si torna in piazza', dove: 'città' },
  { nome: 'Estate', ambito: 'mare', detto: 'Tutti al mare', dove: 'mare' },
  { nome: 'Autunno', ambito: 'valle', detto: 'È tempo di vendemmia', dove: 'valli' },
  { nome: 'Inverno', ambito: 'monte', detto: 'La neve chiama i monti', dove: 'monti' },
];
export const MESI = ['marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre', 'gennaio', 'febbraio'];
export const MESI_BREVE = 24, MESI_MAX = 144;

export type Effetto = { soldi?: number; pecore?: number; perPecora?: number; daOgnuno?: number; perLivello?: number; perAmbito?: [Ambito, number]; avanti?: number; bufera?: true; stagione?: true; gratis?: true };
export const CARTE: { titolo: string; testo: string; fa: Effetto }[] = [
  { titolo: 'La busta di nonna', testo: 'Te l’ha infilata in tasca sulla porta. «E non dire niente a nonno.»', fa: { soldi: 60 } },
  { titolo: 'Cento, per cominciare', testo: 'Hai ordinato gli arrosticini per tutti. Nessuno ti ha fermato.', fa: { soldi: -50 } },
  { titolo: 'È passato il lupo', testo: 'Due pecore in meno. Il cane da guardia dice di non aver visto nulla.', fa: { pecore: -2 } },
  { titolo: 'Notte di agnelli', testo: 'Sei entrato nell’ovile in quattro, siete usciti in sette.', fa: { pecore: 3 } },
  { titolo: 'Si sposa il cugino', testo: 'Nove portate, due orchestre e una busta che non può essere leggera.', fa: { soldi: -70 } },
  { titolo: 'Genziana da esportazione', testo: 'Un turista di Monaco ha finito la damigiana e ne vuole un’altra.', fa: { soldi: 80 } },
  { titolo: 'Giorno di tosatura', testo: 'Forbici, polvere e belati: la lana si vende a 10 € a pecora.', fa: { perPecora: 10 } },
  { titolo: 'Sosta nel vicolo', testo: 'Il vigile è tuo cognato. Oggi, però, è in servizio.', fa: { soldi: -40 } },
  { titolo: 'Tormenta in arrivo', testo: 'Il pastore guarda il cielo, scuote la testa e rientra. Dovresti farlo anche tu.', fa: { bufera: true } },
  { titolo: 'L’orso nel pollaio', testo: 'Ha mangiato bene e ha chiuso il cancello. Il Parco ti rimborsa.', fa: { soldi: 70 } },
  { titolo: 'È il tuo onomastico', testo: 'Nessuno si presenta a mani vuote.', fa: { daOgnuno: 25 } },
  { titolo: 'Briscola al bar', testo: 'Avevi il tre, avevi l’asso, avevi torto. Offri tu.', fa: { daOgnuno: -20 } },
  { titolo: 'Reti piene', testo: 'Il mare è stato generoso con chi ci ha casa: 35 € per ogni tuo luogo di mare.', fa: { perAmbito: ['mare', 35] } },
  { titolo: 'Annata buona', testo: 'Il vino nuovo promette: 30 € per ogni tuo luogo delle valli.', fa: { perAmbito: ['valle', 30] } },
  { titolo: 'Settimana bianca', testo: 'Sci ai piedi e fila alla cassa: 30 € per ogni tuo luogo di monte.', fa: { perAmbito: ['monte', 30] } },
  { titolo: 'Tetti da rifare', testo: 'Prima della neve conviene: 18 € per ogni livello costruito.', fa: { perLivello: -18 } },
  { titolo: 'La scorciatoia del pastore', testo: '«Sempre dritto, non ti sbagli.» Vai avanti di 3 caselle.', fa: { avanti: 3 } },
  { titolo: 'Passaggio sul trattore', testo: 'Lento, ma ti porta avanti di 5 caselle. Tieniti.', fa: { avanti: 5 } },
  { titolo: 'Il tempo è impazzito', testo: 'Ieri il costume, oggi la sciarpa: la stagione cambia adesso.', fa: { stagione: true } },
  { titolo: 'Muratori in debito', testo: 'Gli hai offerto il pranzo per un mese. La prossima costruzione è gratis.', fa: { gratis: true } },
  { titolo: 'Il coro in trasferta', testo: 'Hai pagato il pullman, la cena e il basso che aveva perso il treno.', fa: { soldi: -55 } },
  { titolo: 'Tartufo nel prato', testo: 'Lo cercavano tutti nel bosco. Era accanto all’altalena.', fa: { soldi: 95 } },
];

export const PEDINE = [
  { id: 'pecora', nome: 'La Pecora' }, { id: 'orso', nome: 'L’Orso marsicano' }, { id: 'lupo', nome: 'Il Lupo' },
  { id: 'camoscio', nome: 'Il Camoscio' }, { id: 'arrosticino', nome: 'L’Arrosticino' }, { id: 'trabocco', nome: 'Il Trabocco' },
] as const;
export type PedinaId = typeof PEDINE[number]['id'];
/** colori dei giocatori: distinguibili fra loro e dai colori di zona grazie alla forma (bandiera) */
/** gli importi si scrivono all'italiana: 1.250 € (spazio che non va a capo) */
export const euro = (n: number) => `${n < 0 ? '−' : ''}${String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, '.')}\u00a0€`;
export const COLORI = ['#ec4a2a', '#2a7cf0', '#ffc21f', '#22a866'];
export const NOMI_CPU = ['Zi’ Nicola', 'Donna Filomena', 'Compare Rocco', 'Zia Concetta'];
