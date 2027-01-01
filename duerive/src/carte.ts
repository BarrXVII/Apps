// Tutte le carte e gli eroi, come dati. Le misure sono in caselle, i tempi in secondi.
export type IdCarta =
  | 'scudiero' | 'arcieri' | 'golem' | 'fungacci' | 'cinghiale' | 'strega'
  | 'corvi' | 'bombardiere' | 'meteora' | 'gelo' | 'balestra' | 'fungaia'
  | 'medusa' | 'talpa' | 'castoro' | 'granchio' | 'spettro' | 'onda' | 'tamburo';
export type IdEroe = 'bruna' | 'vesper';
/** le difese: coffa con la vedetta, cannone sulla zattera, polena che sputa acqua, e il galeone che non deve cadere */
export type IdTorre = 'coffa' | 'zattera' | 'polena' | 'galeone';
export type IdFigura = IdCarta | IdEroe | IdTorre | 'mozzo' | 'capitano' | 'baule0' | 'baule1' | 'baule2';

export interface Combattente {
  hp: number;
  danno: number;
  /** secondi fra un colpo e l'altro */
  cadenza: number;
  /** secondi fra l'inizio del gesto e il colpo che parte */
  gesto: number;
  /** distanza fra i bordi dei due corpi */
  gittata: number;
  velocita: number;
  raggio: number;
  /** mezza lunghezza lungo x, per chi non è rotondo (il galeone) */
  mezza?: number;
  massa: number;
  bersagli: 'terra' | 'tutti' | 'edifici';
  vola?: boolean;
  /** salta il fiume senza ponte */
  salta?: boolean;
  /** raggio del danno ad area */
  area?: number;
  /** velocità del proiettile: se manca, il colpo è corpo a corpo */
  proiettile?: number;
  /** quante crepe fa a un ponte quando ci cade sopra il colpo (3 = crolla) */
  crepe?: number;
  /** il ponte crolla appena finisce di attraversarlo */
  sfondaPonte?: boolean;
  morte?: { danno: number; raggio: number };
  /** viaggia sottoterra: finché scava nessuno lo tocca */
  scava?: boolean;
  /** invisibile finché non colpisce per la prima volta */
  velato?: boolean;
  /** quanto passa dei colpi tirati da lontano (0.5 = metà) */
  scudo?: number;
  /** non combatte: segue i compagni e li cura */
  cura?: { quanto: number; raggio: number; ogni: number };
  /** appena arriva va a sistemare un ponte, poi combatte */
  ripara?: boolean;
}

export interface Carta {
  id: IdCarta;
  nome: string;
  tipo: 'truppa' | 'magia' | 'edificio';
  costo: number;
  testo: string; /** che tipo è, in una riga */ chi: string;
  quanti?: number;
  corpo?: Combattente;
  /** per gli edifici: quanto restano in piedi */
  durata?: number;
  genera?: { id: IdCarta; quanti: number; ogni: number };
  /** per gli edifici: chi sta vicino va più veloce */
  ritmo?: number;
  magia?: { danno: number; raggio: number; ritardo: number; gelo?: number; crepe?: number; /** avanza per questi metri e spinge indietro */ corre?: number };
}

const c = (x: Carta) => x;

export const CARTE: Record<IdCarta, Carta> = {
  scudiero: c({
    id: 'scudiero', nome: 'Scudiero', tipo: 'truppa', costo: 3,
    chi: 'Serio e di poche parole. Ha giurato di non fare mai un passo indietro.',
    testo: 'Regge i colpi e protegge chi sta dietro.',
    corpo: { hp: 660, danno: 74, cadenza: 1.2, gesto: 0.42, gittata: 0.7, velocita: 1.38, raggio: 0.5, massa: 5, bersagli: 'terra' },
  }),
  arcieri: c({
    id: 'arcieri', nome: 'Arciere gemelle', tipo: 'truppa', costo: 3, quanti: 2,
    chi: 'Gemelle furbe e sempre in gara: litigano su chi ha la mira migliore.',
    testo: 'Due arciere: colpiscono da lontano, anche chi vola.',
    corpo: { hp: 155, danno: 41, cadenza: 1, gesto: 0.4, gittata: 5, velocita: 1.32, raggio: 0.4, massa: 3, bersagli: 'tutti', proiettile: 13 },
  }),
  golem: c({
    id: 'golem', nome: 'Golem', tipo: 'truppa', costo: 6,
    chi: 'Brontolone e lentissimo. Si è svegliato dopo mille anni, di malumore.',
    testo: 'Punta solo alle difese nemiche. È così pesante che il ponte crolla appena è passato.',
    corpo: { hp: 2250, danno: 134, cadenza: 2, gesto: 0.75, gittata: 0.7, velocita: 0.96, raggio: 0.85, massa: 18, bersagli: 'edifici', sfondaPonte: true, morte: { danno: 120, raggio: 2.2 } },
  }),
  fungacci: c({
    id: 'fungacci', nome: 'Fungacci', tipo: 'truppa', costo: 2, quanti: 4,
    chi: 'Dispettosi e rumorosi. Ridono di tutto, soprattutto dei guai altrui.',
    testo: 'Quattro funghi veloci e dispettosi. Deboli, ma tanti.',
    corpo: { hp: 90, danno: 44, cadenza: 1.1, gesto: 0.3, gittata: 0.5, velocita: 2.28, raggio: 0.32, massa: 2, bersagli: 'terra' },
  }),
  cinghiale: c({
    id: 'cinghiale', nome: 'Cinghiale', tipo: 'truppa', costo: 4,
    chi: 'Sempre arrabbiato, nessuno sa perché. Nemmeno lui.',
    testo: 'Corre dritto alle difese nemiche e salta il fiume: i ponti non gli servono.',
    corpo: { hp: 760, danno: 138, cadenza: 1.6, gesto: 0.5, gittata: 0.7, velocita: 2.34, raggio: 0.6, massa: 7, bersagli: 'edifici', salta: true },
  }),
  strega: c({
    id: 'strega', nome: 'Strega di Brace', tipo: 'truppa', costo: 5,
    chi: 'Calma come la cenere. Né amica né nemica: guarda e aspetta.',
    testo: 'Le sue fiammate colpiscono tutti quelli vicini al bersaglio.',
    corpo: { hp: 370, danno: 95, cadenza: 1.5, gesto: 0.55, gittata: 5, velocita: 1.26, raggio: 0.45, massa: 4, bersagli: 'tutti', proiettile: 9, area: 1.6 },
  }),
  corvi: c({
    id: 'corvi', nome: 'Corvi corazzati', tipo: 'truppa', costo: 3, quanti: 3,
    chi: 'Ladri orgogliosi. Gli elmi li hanno rubati, e si vede.',
    testo: 'Tre corvi con l’elmo. Volano sopra il fiume e sopra le spade.',
    corpo: { hp: 96, danno: 40, cadenza: 1, gesto: 0.3, gittata: 0.8, velocita: 2.1, raggio: 0.4, massa: 2, bersagli: 'tutti', vola: true },
  }),
  bombardiere: c({
    id: 'bombardiere', nome: 'Bombardiere', tipo: 'truppa', costo: 4,
    chi: 'Matto da legare. Ama il botto più del bersaglio.',
    testo: 'Lancia bombe lontanissimo. Quelle che cadono sui ponti li crepano.',
    corpo: { hp: 235, danno: 108, cadenza: 2.3, gesto: 0.7, gittata: 6.5, velocita: 1.2, raggio: 0.45, massa: 4, bersagli: 'terra', proiettile: 7, area: 1.6, crepe: 1 },
  }),
  meteora: c({
    id: 'meteora', nome: 'Meteora', tipo: 'magia', costo: 4,
    chi: 'Un pezzo di stella caduto, ancora furioso per il viaggio.',
    testo: 'Cade dove vuoi. Spezza i ponticelli con chi c’è sopra; il ponte grande regge al primo colpo.',
    magia: { danno: 300, raggio: 2.4, ritardo: 1.1, crepe: 3 },
  }),
  gelo: c({
    id: 'gelo', nome: 'Gelo', tipo: 'magia', costo: 3,
    chi: 'Raccolto dove il sole non arriva da cento inverni.',
    testo: 'Congela tutto per tre secondi, navi comprese.',
    magia: { danno: 60, raggio: 3, ritardo: 0.5, gelo: 3 },
  }),
  balestra: c({
    id: 'balestra', nome: 'Balestrone', tipo: 'edificio', costo: 4, durata: 32,
    chi: 'Costruita da uno che non si fidava di nessuno.',
    testo: 'Una balestra fissa che colpisce terra e cielo. Dura 32 secondi.',
    corpo: { hp: 800, danno: 60, cadenza: 0.9, gesto: 0.25, gittata: 5.5, velocita: 0, raggio: 0.8, massa: 999, bersagli: 'tutti', proiettile: 15 },
  }),
  fungaia: c({
    id: 'fungaia', nome: 'Fungaia', tipo: 'edificio', costo: 4, durata: 40,
    chi: 'Casa, nido e fortino. Dentro non dorme mai nessuno.',
    testo: 'Ogni 6 secondi spuntano due Fungacci.',
    corpo: { hp: 640, danno: 0, cadenza: 9, gesto: 0, gittata: 0, velocita: 0, raggio: 0.9, massa: 999, bersagli: 'terra' },
    genera: { id: 'fungacci', quanti: 2, ogni: 6 },
  }),
  medusa: c({
    id: 'medusa', nome: 'Medusa Lanterna', tipo: 'truppa', costo: 4,
    chi: 'Dolce e materna. Canta piano e le ferite si chiudono.',
    testo: 'Non combatte: galleggia dietro ai compagni e li cura tutti.',
    corpo: { hp: 360, danno: 0, cadenza: 1, gesto: 0, gittata: 0, velocita: 1.7, raggio: 0.5, massa: 3, bersagli: 'terra', vola: true, cura: { quanto: 46, raggio: 3.2, ogni: 1.2 } },
  }),
  talpa: c({
    id: 'talpa', nome: 'Talpa Minatrice', tipo: 'truppa', costo: 4,
    chi: 'Timida e mezza cieca, ma sottoterra non sbaglia mai strada.',
    testo: 'Scava sotto il fiume e spunta davanti a una difesa. Finché è sottoterra nessuno la tocca.',
    corpo: { hp: 520, danno: 74, cadenza: 1.3, gesto: 0.4, gittata: 0.7, velocita: 1.8, raggio: 0.55, massa: 6, bersagli: 'edifici', scava: true },
  }),
  castoro: c({
    id: 'castoro', nome: 'Castoro Carpentiere', tipo: 'truppa', costo: 3,
    chi: 'Perfezionista. Se un’asse è storta non dorme la notte.',
    testo: 'Ripara il ponte messo peggio e lo rinforza contro i crolli. Poi mena col martello.',
    corpo: { hp: 640, danno: 84, cadenza: 1.1, gesto: 0.4, gittata: 0.7, velocita: 1.7, raggio: 0.5, massa: 5, bersagli: 'terra', ripara: true },
  }),
  granchio: c({
    id: 'granchio', nome: 'Granchio Corazza', tipo: 'truppa', costo: 5,
    chi: 'Permaloso. Cammina di lato, ma non scappa mai.',
    testo: 'Attraversa il fiume sul fondo. Frecce e cannonate gli fanno metà danno.',
    corpo: { hp: 960, danno: 88, cadenza: 1.5, gesto: 0.5, gittata: 0.7, velocita: 1.2, raggio: 0.8, massa: 11, bersagli: 'terra', salta: true, scudo: 0.5 },
  }),
  spettro: c({
    id: 'spettro', nome: 'Spettro Corsaro', tipo: 'truppa', costo: 4,
    chi: 'Corsaro beffardo: è morto ridendo e non ha più smesso.',
    testo: 'Cammina sull’acqua e nessuno lo vede finché non colpisce.',
    corpo: { hp: 420, danno: 150, cadenza: 1.5, gesto: 0.5, gittata: 0.9, velocita: 1.6, raggio: 0.45, massa: 4, bersagli: 'terra', salta: true, velato: true },
  }),
  onda: c({
    id: 'onda', nome: 'Onda Anomala', tipo: 'magia', costo: 3,
    chi: 'Il mare quando perde la pazienza.',
    testo: 'Corre in avanti e trascina indietro tutti i nemici a terra. Le navi non si spostano.',
    magia: { danno: 140, raggio: 2.6, ritardo: 0.35, corre: 9 },
  }),
  tamburo: c({
    id: 'tamburo', nome: 'Tamburo di Guerra', tipo: 'edificio', costo: 3, durata: 32, ritmo: 5.4,
    chi: 'Il suo battito tiene svegli i vivi e anche i morti.',
    testo: 'Chi combatte vicino al tamburo corre e colpisce più in fretta. Dura 32 secondi.',
    corpo: { hp: 760, danno: 0, cadenza: 9, gesto: 0, gittata: 0, velocita: 0, raggio: 0.8, massa: 999, bersagli: 'terra' },
  }),
};

export const ELENCO = Object.keys(CARTE) as IdCarta[];
export const MAZZO_INIZIALE: IdCarta[] = ['scudiero', 'arcieri', 'golem', 'fungacci', 'strega', 'corvi', 'meteora', 'balestra'];

export interface Eroe {
  id: IdEroe;
  nome: string;
  titolo: string;
  testo: string; /** che tipo è, in una riga */ chi: string;
  suprema: string;
  testoSuprema: string;
  corpo: Combattente;
}

export const EROI: Record<IdEroe, Eroe> = {
  bruna: {
    id: 'bruna', nome: 'Bruna', titolo: 'la Fabbra', chi: 'Fiera e spavalda. Ride in faccia al pericolo, poi gli dà una martellata.', testo: 'Resistente. Sta davanti e colpisce più nemici insieme.',
    suprema: 'Martello del Cielo', testoSuprema: 'Un martello enorme cade dove si trova Bruna: danno, stordimento e ponti distrutti.',
    corpo: { hp: 1800, danno: 138, cadenza: 1.3, gesto: 0.45, gittata: 0.9, velocita: 1.92, raggio: 0.55, massa: 8, bersagli: 'terra', area: 1.1 },
  },
  vesper: {
    id: 'vesper', nome: 'Vesper', titolo: 'l’Arciera', chi: 'Fredda e altezzosa. Parla poco e non sbaglia quasi mai.', testo: 'Fragile. Colpisce da lontano, anche chi vola.',
    suprema: 'Falco di Tempesta', testoSuprema: 'Un falco di fulmini attraversa il campo e travolge tutto quello che incontra.',
    corpo: { hp: 425, danno: 42, cadenza: 0.95, gesto: 0.35, gittata: 5, velocita: 1.92, raggio: 0.45, massa: 5, bersagli: 'tutti', proiettile: 16 },
  },
};

export const TORRI: Record<IdTorre, Combattente> = {
  coffa: { hp: 820, danno: 42, cadenza: 0.8, gesto: 0.25, gittata: 7.4, velocita: 0, raggio: 0.95, massa: 999, bersagli: 'tutti', proiettile: 16 },
  zattera: { hp: 1350, danno: 80, cadenza: 1.7, gesto: 0.4, gittata: 5.4, velocita: 0, raggio: 1.6, massa: 999, bersagli: 'terra', proiettile: 10, area: 1.2 },
  polena: { hp: 900, danno: 52, cadenza: 1.1, gesto: 0.35, gittata: 6.6, velocita: 0, raggio: 1.05, massa: 999, bersagli: 'tutti', proiettile: 12 },
  galeone: { hp: 2100, danno: 64, cadenza: 1.05, gesto: 0.3, gittata: 6, velocita: 0, raggio: 1.65, mezza: 2.1, massa: 999, bersagli: 'tutti', proiettile: 14 },
};
export const NOMI_TORRI: Record<IdTorre, string> = { coffa: 'Coffa', zattera: 'Zattera', polena: 'Polena', galeone: 'Galeone' };
/** dove stanno, viste dal giocatore in basso; il nemico ha le stesse, ruotate di mezzo giro */
export const POSTI: { id: IdTorre; x: number; z: number }[] = [
  { id: 'coffa', x: -7.4, z: 7.6 }, { id: 'zattera', x: 1.3, z: 9.4 }, { id: 'polena', x: 7.2, z: 12.6 }, { id: 'galeone', x: -2.4, z: 18.6 },
];

export const LIVELLO_MAX = 10;
/** moltiplicata passo per passo: così due telefoni diversi danno lo stesso numero fino all'ultima cifra */
export const forza = (livello: number) => { let k = 1; for (let i = 1; i < livello; i++) k *= 1.1; return k; };
/** monete per passare da questo livello al prossimo */
export const prezzo = (livello: number) => Math.round((50 * Math.pow(1.5, livello - 1)) / 5) * 5;
