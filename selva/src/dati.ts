/** Cose, ricette, pezzi e numeri del gioco. Niente grafica qui dentro. */
export type Cosa = 'ramo' | 'pietra' | 'fibra' | 'corda' | 'bacche' | 'erba' | 'carne' | 'arrosto' | 'razione' | 'benda' | 'pelle' | 'osso' | 'rottame' | 'freccia' | 'batteria' | 'valvola' | 'antenna' | 'stoffa' | 'nastro' | 'chiodi' | 'lattina' | 'acqua' | 'secca' | 'ambra' | 'coniglio' | 'coniglioarrosto';
export type Attrezzo = 'ascia' | 'mazza' | 'lancia' | 'arco' | 'torcia' | 'progetto';
export type Dote = 'asciaferro' | 'lanciaferro' | 'corazza' | 'zaino' | 'borraccia';
export interface VoceCosa { nome: string; max: number; uso?: string }
export const COSE: Record<Cosa, VoceCosa> = {
  ramo: { nome: 'Rami', max: 80 }, pietra: { nome: 'Pietre', max: 80 }, fibra: { nome: 'Fibre', max: 60 }, corda: { nome: 'Corda', max: 20 },
  bacche: { nome: 'Bacche', max: 20, uso: 'sfamano poco, dissetano un po’' }, erba: { nome: 'Achillea', max: 20, uso: 'serve per le bende' }, carne: { nome: 'Carne cruda', max: 12, uso: 'cuocila sul falò' }, coniglio: { nome: 'Carne di coniglio', max: 12, uso: 'cuocila sul falò' }, coniglioarrosto: { nome: 'Coniglio arrosto', max: 12, uso: 'sfama parecchio' }, arrosto: { nome: 'Carne arrosto', max: 12, uso: 'sfama molto' }, razione: { nome: 'Razione', max: 8, uso: 'sfama molto' }, benda: { nome: 'Bende', max: 8, uso: 'ridanno vita' },
  pelle: { nome: 'Pelli', max: 20 }, osso: { nome: 'Ossa', max: 30 }, rottame: { nome: 'Rottami', max: 80 }, freccia: { nome: 'Frecce', max: 40 },
  batteria: { nome: 'Batteria', max: 1 }, valvola: { nome: 'Valvola', max: 1 }, antenna: { nome: 'Antenna', max: 1 },
  stoffa: { nome: 'Stoffa', max: 30 }, nastro: { nome: 'Nastro adesivo', max: 10 }, chiodi: { nome: 'Chiodi', max: 80 }, lattina: { nome: 'Scatoletta', max: 8, uso: 'sfama bene' }, acqua: { nome: 'Bottiglia d’acqua', max: 6, uso: 'disseta molto' }, secca: { nome: 'Carne secca', max: 12, uso: 'sfama, non va mai a male' }, ambra: { nome: 'Ambra', max: 30, uso: 'la Gente del Lago la scambia volentieri' },
};
export type Costo = Partial<Record<Cosa | 'tronco', number>>;
export const ATTREZZI: Record<Attrezzo, { nome: string; uso: string }> = {
  ascia: { nome: 'Dentona', uso: 'abbatte gli alberi' }, mazza: { nome: 'Mazza', uso: 'spacca i massi, migliora e ripara la base' }, lancia: { nome: 'Lancia', uso: 'tiene lontano chi attacca' }, arco: { nome: 'Arco', uso: 'tieni premuto per tendere' }, torcia: { nome: 'Torcia', uso: 'fa luce, scalda e spaventa' }, progetto: { nome: 'Progetto', uso: 'costruisce la base' },
};
export interface Ricetta { id: string; nome: string; nota: string; costo: Costo; banco?: boolean; da: { cosa: Cosa; n: number } | { attrezzo: Attrezzo } | { dote: Dote } }
export const RICETTE: Ricetta[] = [
  { id: 'corda', nome: 'Corda', nota: 'Tiene insieme quasi tutto', costo: { fibra: 3 }, da: { cosa: 'corda', n: 1 } },
  { id: 'mazza', nome: 'Mazza', nota: 'Spacca i massi e migliora i pezzi della base', costo: { ramo: 3, pietra: 4, corda: 1 }, da: { attrezzo: 'mazza' } },
  { id: 'torcia', nome: 'Torcia', nota: 'Luce, calore e un po’ di rispetto', costo: { ramo: 2, fibra: 4 }, da: { attrezzo: 'torcia' } },
  { id: 'lancia', nome: 'Lancia', nota: 'Colpisce da più lontano della Dentona', costo: { ramo: 4, pietra: 2, corda: 1 }, da: { attrezzo: 'lancia' } },
  { id: 'arco', nome: 'Arco', nota: 'Per cacciare e per non farli avvicinare', costo: { ramo: 5, corda: 3 }, da: { attrezzo: 'arco' } },
  { id: 'freccia', nome: 'Cinque frecce', nota: 'Quelle che non si spezzano si riprendono', costo: { ramo: 4, pietra: 2 }, da: { cosa: 'freccia', n: 5 } },
  { id: 'benda', nome: 'Benda', nota: 'Ridà 45 di vita', costo: { fibra: 3, erba: 1 }, da: { cosa: 'benda', n: 1 } },
  { id: 'bendastoffa', nome: 'Benda di stoffa', nota: 'Ridà 45 di vita', costo: { stoffa: 2 }, da: { cosa: 'benda', n: 1 } },
  { id: 'stoffa', nome: 'Tela grezza', nota: 'Per letti, tende e tappeti', costo: { fibra: 6 }, da: { cosa: 'stoffa', n: 2 } },
  { id: 'chiodi', nome: 'Otto chiodi', nota: 'Tengono insieme mobili e portoni', costo: { rottame: 2 }, banco: true, da: { cosa: 'chiodi', n: 8 } },
  { id: 'borraccia', nome: 'Borraccia', nota: 'Quattro sorsi da portare con te', costo: { pelle: 2, corda: 1 }, da: { dote: 'borraccia' } },
  { id: 'zaino', nome: 'Zaino grande', nota: 'Raddoppia quello che porti nello zaino', costo: { pelle: 4, corda: 4 }, banco: true, da: { dote: 'zaino' } },
  { id: 'asciaferro', nome: 'Denti d’acciaio', nota: 'La Dentona abbatte in metà dei colpi e ferisce di più', costo: { rottame: 8, ramo: 4, corda: 2 }, banco: true, da: { dote: 'asciaferro' } },
  { id: 'lanciaferro', nome: 'Punta di ferro', nota: 'La lancia ferisce molto di più', costo: { rottame: 6, corda: 2 }, banco: true, da: { dote: 'lanciaferro' } },
  { id: 'corazza', nome: 'Corazza d’osso', nota: 'Ogni colpo ricevuto fa un terzo in meno', costo: { osso: 8, pelle: 3, corda: 2 }, banco: true, da: { dote: 'corazza' } },
];

/** Pezzi della base: si incastrano su una griglia, come mattoncini. */
export type Tipo = 'fondamenta' | 'muro' | 'porta' | 'finestra' | 'parapetto' | 'pavimento' | 'tetto' | 'scale' | 'arco' | 'portone' | 'finestrone' | 'mezzomuro' | 'timpano' | 'lucernario';
export const PEZZI: Record<Tipo, { nome: string; rami: number; tronchi: number; pietre: number; ferro: number; vita: number }> = {
  fondamenta: { nome: 'Fondamenta', rami: 8, tronchi: 3, pietre: 12, ferro: 6, vita: 1.6 }, muro: { nome: 'Muro', rami: 6, tronchi: 2, pietre: 10, ferro: 5, vita: 1 }, porta: { nome: 'Porta', rami: 7, tronchi: 2, pietre: 10, ferro: 5, vita: 0.8 }, finestra: { nome: 'Finestra', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 0.9 },
  parapetto: { nome: 'Parapetto', rami: 4, tronchi: 1, pietre: 5, ferro: 3, vita: 0.7 }, pavimento: { nome: 'Pavimento', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, tetto: { nome: 'Tetto', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, scale: { nome: 'Scale', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 },
  arco: { nome: 'Arco', rami: 6, tronchi: 2, pietre: 9, ferro: 4, vita: 0.9 }, portone: { nome: 'Portone', rami: 10, tronchi: 3, pietre: 10, ferro: 6, vita: 1 }, finestrone: { nome: 'Finestrone', rami: 6, tronchi: 2, pietre: 7, ferro: 4, vita: 0.75 }, mezzomuro: { nome: 'Mezzo muro', rami: 4, tronchi: 1, pietre: 6, ferro: 3, vita: 0.8 }, timpano: { nome: 'Timpano', rami: 4, tronchi: 1, pietre: 6, ferro: 3, vita: 0.8 }, lucernario: { nome: 'Lucernario', rami: 6, tronchi: 2, pietre: 7, ferro: 4, vita: 0.8 },
};
export const GRADI = ['Rami', 'Tronchi', 'Pietra', 'Ferro'] as const, VITA_GRADO = [60, 300, 700, 1400];
export const vitaPezzo = (t: Tipo, g: number) => Math.round(VITA_GRADO[g] * PEZZI[t].vita);
/** Quanto costa portare un pezzo al grado g (0 = piazzarlo). */
export const costoGrado = (t: Tipo, g: number): Costo => { const p = PEZZI[t]; return g === 0 ? { ramo: p.rami } : g === 1 ? { tronco: p.tronchi } : g === 2 ? { pietra: p.pietre } : { rottame: p.ferro }; };

/** Oggetti che si posano dove si vuole. */
export type Arredo = 'falo' | 'sacco' | 'banco' | 'cassa' | 'catasta' | 'barile' | 'fiaccola' | 'spine' | 'palizzata' | 'radio' | 'letto' | 'tenda' | 'scaffale' | 'tavolo' | 'sedia' | 'tappeto' | 'lanterna' | 'camino' | 'orto' | 'essiccatoio' | 'trappola' | 'pozzo' | 'staccionata' | 'trofeo' | 'gabbia' | 'schiaccia' | 'tagliola' | 'cappio' | 'frusta' | 'filo' | 'baule' | 'credenza' | 'armadio' | 'rastrelliera';
/** Quanti tipi di cose tiene ogni mobile. */
export const DEPOSITI: Partial<Record<Arredo, number>> = { cassa: 10, scaffale: 10, credenza: 14, baule: 18, armadio: 24 };
/** Quanti tronchi tiene ogni legnaia. A mano se ne portano tre, mai nello zaino. */
export const LEGNAIE: Partial<Record<Arredo, number>> = { catasta: 24, rastrelliera: 12 };
export const IN_SPALLA = 3;
/** Cosa diventa la carne sul fuoco e in quanti secondi. */
export const COTTURA: Partial<Record<Cosa, { in: Cosa; t: number }>> = { coniglio: { in: 'coniglioarrosto', t: 9 }, carne: { in: 'arrosto', t: 14 } };
export const ARREDI: Record<Arredo, { nome: string; nota: string; costo: Costo; vita: number; r: number; h: number; solido: boolean }> = {
  falo: { nome: 'Falò', nota: 'Scalda, cuoce, tiene lontani i Pallidi', costo: { ramo: 6, pietra: 5 }, vita: 80, r: 0.6, h: 0.4, solido: false },
  sacco: { nome: 'Sacco a pelo', nota: 'Dormi fino all’alba e torni qui se muori', costo: { fibra: 12 }, vita: 50, r: 0.8, h: 0.25, solido: false },
  banco: { nome: 'Banco da lavoro', nota: 'Per gli attrezzi migliori', costo: { tronco: 2, ramo: 8, pietra: 6 }, vita: 200, r: 0.75, h: 1, solido: true },
  cassa: { nome: 'Cassa', nota: 'Tieni al sicuro quello che non porti', costo: { tronco: 2, ramo: 6 }, vita: 200, r: 0.6, h: 0.55, solido: true },
  catasta: { nome: 'Catasta', nota: 'Regge 24 tronchi; chi costruisce vicino li prende da qui', costo: { ramo: 4 }, vita: 200, r: 1, h: 0.9, solido: true },
  barile: { nome: 'Raccogli pioggia', nota: 'Acqua da bere senza uscire', costo: { tronco: 2, corda: 2 }, vita: 150, r: 0.55, h: 1, solido: true },
  fiaccola: { nome: 'Fiaccola', nota: 'Luce che resta accesa', costo: { ramo: 2, fibra: 3 }, vita: 40, r: 0.15, h: 1.5, solido: false },
  spine: { nome: 'Spine', nota: 'Feriscono chi ci passa sopra', costo: { ramo: 8 }, vita: 160, r: 0.9, h: 0.5, solido: false },
  palizzata: { nome: 'Palizzata', nota: 'Tre metri di tronchi appuntiti, si aggancia alla vicina', costo: { tronco: 3 }, vita: 420, r: 1.5, h: 3, solido: true },
  radio: { nome: 'Radio', nota: 'Chiama aiuto. Anche loro la sentono', costo: { batteria: 1, valvola: 1, antenna: 1, rottame: 10 }, vita: 300, r: 0.5, h: 0.9, solido: true },
  letto: { nome: 'Letto', nota: 'Dormi qui: ti svegli guarito e sazio di sonno', costo: { tronco: 2, stoffa: 6, chiodi: 6 }, vita: 160, r: 0.95, h: 0.55, solido: true },
  tenda: { nome: 'Tenda', nota: 'Riparo e letto in un colpo solo', costo: { stoffa: 8, ramo: 6, corda: 2 }, vita: 90, r: 1.3, h: 1.6, solido: false },
  scaffale: { nome: 'Scaffale', nota: 'Una cassa in piedi, contro il muro', costo: { tronco: 1, ramo: 6, chiodi: 8 }, vita: 150, r: 0.5, h: 1.8, solido: true },
  tavolo: { nome: 'Tavolo', nota: 'Per una casa vera', costo: { tronco: 1, ramo: 4, chiodi: 4 }, vita: 140, r: 0.7, h: 0.78, solido: true },
  sedia: { nome: 'Sedia', nota: 'Siediti: riprendi vita più in fretta', costo: { ramo: 5, chiodi: 2 }, vita: 70, r: 0.32, h: 0.5, solido: false },
  tappeto: { nome: 'Tappeto', nota: 'Pelle e stoffa, scalda la stanza', costo: { pelle: 2, stoffa: 3 }, vita: 40, r: 1.1, h: 0.05, solido: false },
  lanterna: { nome: 'Lanterna', nota: 'Luce calda che non si spegne mai', costo: { rottame: 3, stoffa: 1, nastro: 1 }, vita: 60, r: 0.2, h: 1.9, solido: false },
  camino: { nome: 'Camino', nota: 'Come il falò, ma brucia il doppio e non teme la pioggia', costo: { pietra: 24 }, vita: 500, r: 0.75, h: 2.4, solido: true },
  orto: { nome: 'Orto', nota: 'Dà bacche e achillea ogni giorno', costo: { ramo: 8, bacche: 4, erba: 2 }, vita: 90, r: 1.15, h: 0.35, solido: false },
  essiccatoio: { nome: 'Essiccatoio', nota: 'Fa seccare la carne: sfama e non serve il fuoco', costo: { ramo: 8, corda: 2 }, vita: 90, r: 0.8, h: 1.6, solido: true },
  trappola: { nome: 'Laccio', nota: 'Prende conigli, anche mentre sei lontano', costo: { ramo: 6, corda: 2 }, vita: 70, r: 0.5, h: 0.5, solido: false },
  pozzo: { nome: 'Pozzo', nota: 'Acqua dolce dove vuoi', costo: { pietra: 30, tronco: 2, corda: 3 }, vita: 600, r: 0.95, h: 1, solido: true },
  staccionata: { nome: 'Staccionata', nota: 'Bassa, si aggancia alla vicina', costo: { ramo: 5 }, vita: 90, r: 1.5, h: 1.1, solido: true },
  trofeo: { nome: 'Trofeo', nota: 'Il tuo vanto davanti a casa', costo: { osso: 6, ramo: 2, corda: 1 }, vita: 80, r: 0.3, h: 2.1, solido: true },
  baule: { nome: 'Baule', nota: 'Tiene 18 tipi di cose', costo: { tronco: 3, rottame: 4, chiodi: 6 }, vita: 280, r: 0.65, h: 0.75, solido: true },
  credenza: { nome: 'Credenza', nota: 'Tiene 14 tipi di cose, bella in cucina', costo: { tronco: 2, ramo: 8, chiodi: 8 }, vita: 180, r: 0.65, h: 1, solido: true },
  armadio: { nome: 'Armadio', nota: 'Tiene 24 tipi di cose, il più capiente', costo: { tronco: 3, ramo: 8, chiodi: 14 }, vita: 260, r: 0.6, h: 2.05, solido: true },
  rastrelliera: { nome: 'Rastrelliera', nota: 'Regge 12 tronchi in piedi, occupa poco posto', costo: { ramo: 10, corda: 2 }, vita: 180, r: 0.8, h: 1.3, solido: true },
  gabbia: { nome: 'Gabbia con esca', nota: 'Le bacche attirano conigli e volpi: la porta cade alle loro spalle', costo: { ramo: 12, corda: 2, bacche: 3 }, vita: 110, r: 0.75, h: 0.8, solido: false },
  schiaccia: { nome: 'Tronco a caduta', nota: 'Per la selvaggina grossa: chi passa sotto resta schiacciato', costo: { tronco: 3, ramo: 4, corda: 2 }, vita: 200, r: 1, h: 1.4, solido: false },
  tagliola: { nome: 'Tagliola', nota: 'Scatta alla gamba e blocca per otto secondi', costo: { rottame: 6, chiodi: 4 }, vita: 120, r: 0.5, h: 0.2, solido: false },
  cappio: { nome: 'Cappio', nota: 'Appende a testa in giù Pallidi e guerrieri', costo: { tronco: 1, ramo: 4, corda: 4 }, vita: 120, r: 0.6, h: 0.3, solido: false },
  frusta: { nome: 'Palo frustante', nota: 'Un palo teso pieno di punte: ferisce e scaraventa via', costo: { tronco: 1, ramo: 8, corda: 3 }, vita: 150, r: 0.9, h: 1.2, solido: false },
  filo: { nome: 'Filo coi barattoli', nota: 'Suona se qualcuno lo attraversa, e non si consuma', costo: { ramo: 2, corda: 1, lattina: 1 }, vita: 50, r: 1.5, h: 0.5, solido: false },
};
/** Chi fa scattare cosa, a che distanza, quanto fa male e per quanto trattiene. */
export const TRAPPOLE: Partial<Record<Arredo, { chi: Genere[]; r: number; male: number; tiene: number; modo?: 'appeso' }>> = {
  trappola: { chi: ['lepre'], r: 0.7, male: 999, tiene: 0 }, gabbia: { chi: ['lepre', 'volpe'], r: 0.8, male: 0, tiene: 0 }, schiaccia: { chi: ['cervo', 'cinghiale', 'lupo', 'orso', 'volpe', 'pallido', 'capo', 'ocra', 'lago'], r: 0.85, male: 130, tiene: 1.5 }, tagliola: { chi: ['pallido', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'cinghiale', 'lupo', 'orso', 'volpe'], r: 0.85, male: 38, tiene: 8 },
  cappio: { chi: ['pallido', 'ocra', 'lago'], r: 1, male: 8, tiene: 14, modo: 'appeso' }, frusta: { chi: ['pallido', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'cinghiale', 'lupo', 'orso'], r: 1.45, male: 88, tiene: 0 }, filo: { chi: ['pallido', 'capo', 'radice', 'ocra', 'cinghiale', 'lupo', 'orso'], r: 1.6, male: 0, tiene: 0 },
};
/** Oggetti lunghi tre metri che si agganciano uno in fila all'altro. */
export const inFila = (t: Arredo) => t === 'palizzata' || t === 'staccionata';
/** Quello che la Gente del Lago accetta in cambio. */
export const BARATTI: { chiede: Partial<Record<Cosa, number>>; dona: Partial<Record<Cosa, number>> }[] = [
  { chiede: { arrosto: 2 }, dona: { ambra: 3 } }, { chiede: { pelle: 2 }, dona: { ambra: 4 } }, { chiede: { ambra: 2 }, dona: { benda: 2 } }, { chiede: { ambra: 3 }, dona: { corda: 4 } }, { chiede: { ambra: 4 }, dona: { stoffa: 8 } }, { chiede: { ambra: 5 }, dona: { freccia: 12 } }, { chiede: { ambra: 6 }, dona: { rottame: 12 } }, { chiede: { ambra: 6 }, dona: { nastro: 2, chiodi: 10 } },
];
export const GIORNO = 600, ALBA = 6, TRAMONTO = 20;
/** Le ore di luce scorrono più piano di quelle di buio. */
export const oreAlSecondo = (ora: number) => (ora >= ALBA && ora < TRAMONTO ? 14 / 400 : 10 / 200);
export const notte = (ora: number) => ora < ALBA - 0.5 || ora >= TRAMONTO + 0.5;
/** Quanti attaccano nella notte n e se arriva una Radice. */
export const assalto = (n: number) => ({ pallidi: n < 2 ? 0 : Math.min(9, 1 + Math.floor((n - 1) * 1.15)), radici: n < 4 ? 0 : n % 2 === 0 ? Math.min(3, Math.floor(n / 4)) : 0 });
export type Genere = 'pallido' | 'capo' | 'radice' | 'cervo' | 'lepre' | 'volpe' | 'cinghiale' | 'lupo' | 'orso' | 'ocra' | 'lago';
/** Il quaderno: chi vive sull'isola, dove, come comportarsi e cosa lascia. */
export const BESTIARIO: Record<Genere, { nome: string; gruppo: 'Animali' | 'Nemici' | 'Tribù'; indole: string; dove: string; testo: string; dopo: Partial<Record<Cosa, number>> }> = {
  lepre: { nome: 'Coniglio', gruppo: 'Animali', indole: 'Scappa', dove: 'Prati e radure', testo: 'Ti sente a dieci metri. Accucciati, oppure usa laccio e gabbia. La carne si cuoce sul falò.', dopo: { coniglio: 1, pelle: 1 } }, cervo: { nome: 'Cervo', gruppo: 'Animali', indole: 'Scappa', dove: 'Boschi radi', testo: 'Corre più di te: serve l’arco, controvento e senza fretta.', dopo: { carne: 4, pelle: 2, osso: 2 } }, volpe: { nome: 'Volpe', gruppo: 'Animali', indole: 'Scappa', dove: 'Margini del bosco', testo: 'Curiosa ma prudente. La pelle vale bene dalla Gente del Lago.', dopo: { carne: 1, pelle: 2 } },
  cinghiale: { nome: 'Cinghiale', gruppo: 'Animali', indole: 'Carica se ti avvicini', dove: 'Sottobosco', testo: 'Abbassa la testa e parte dritto. Mettigli un albero in mezzo.', dopo: { carne: 3, pelle: 1, osso: 1 } }, lupo: { nome: 'Lupo', gruppo: 'Animali', indole: 'Caccia in branco', dove: 'Boschi fitti, più audace di notte', testo: 'Ti gira attorno, poi balza. Il fuoco lo tiene lontano.', dopo: { carne: 1, pelle: 2, osso: 1 } }, orso: { nome: 'Orso', gruppo: 'Animali', indole: 'Difende il suo spazio', dove: 'Colline a nord', testo: 'Se ruggisce, indietreggia. In corpo a corpo vince quasi sempre lui.', dopo: { carne: 6, pelle: 4, osso: 3 } },
  pallido: { nome: 'Pallido', gruppo: 'Nemici', indole: 'Attacca, soprattutto di notte', dove: 'Cerchio a ovest, poi ovunque', testo: 'Prima osserva, poi accerchia. Teme il fuoco. Un cappio lo lascia appeso a testa in giù.', dopo: { osso: 2, fibra: 3 } }, capo: { nome: 'Capo dei Pallidi', gruppo: 'Nemici', indole: 'Attacca a vista', dove: 'Tana a nord-ovest', testo: 'Porta un teschio di cervo e non teme il fuoco. Sorveglia il bottino più ricco.', dopo: { osso: 5, ambra: 5, pelle: 2 } }, radice: { nome: 'Radice', gruppo: 'Nemici', indole: 'Sfonda i muri', dove: 'Sotto terra, dalla quarta notte', testo: 'Il legno non la ferma. Il fuoco le fa il doppio del male.', dopo: { ramo: 12, rottame: 8, fibra: 8 } },
  lago: { nome: 'Gente del Lago', gruppo: 'Tribù', indole: 'Amichevole', dove: 'Villaggio sulla riva del lago', testo: 'Pescano e barattano in ambra. Se li colpisci, per quel giorno non trattano più.', dopo: { ambra: 2, stoffa: 1 } }, ocra: { nome: 'Popolo dell’Ocra', gruppo: 'Tribù', indole: 'Diffidente', dove: 'Villaggio a ovest', testo: 'Avvertono una volta sola. Sei ambre in dono e il villaggio è aperto anche per te.', dopo: { ambra: 2, corda: 1 } },
};
