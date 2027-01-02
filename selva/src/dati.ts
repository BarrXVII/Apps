/** Cose, ricette, pezzi e numeri del gioco. Niente grafica qui dentro. */
export type Cosa = 'ramo' | 'pietra' | 'fibra' | 'corda' | 'bacche' | 'erba' | 'carne' | 'arrosto' | 'razione' | 'benda' | 'pelle' | 'osso' | 'rottame' | 'freccia' | 'batteria' | 'valvola' | 'antenna' | 'stoffa' | 'nastro' | 'chiodi' | 'lattina' | 'acqua' | 'secca' | 'ambra' | 'coniglio' | 'coniglioarrosto' | 'zanna' | 'pesce' | 'pescearrosto' | 'patata' | 'patatacotta' | 'zucca' | 'stufato' | 'zuppa' | 'vellutata' | 'marmellata' | 'tisana' | 'cristallo' | 'pigna' | 'ghiaccio' | 'lana' | 'uovo' | 'latte' | 'frittata' | 'formaggio' | 'gallina' | 'capretta';
export type Attrezzo = 'ascia' | 'mazza' | 'lancia' | 'arco' | 'torcia' | 'progetto' | 'roncola' | 'frantuma' | 'balestra' | 'canna' | 'fischietto' | 'fotocamera' | 'piccozza';
export type Dote = 'asciaferro' | 'lanciaferro' | 'corazza' | 'zaino' | 'borraccia' | 'elmo' | 'corazzaferro' | 'stivali' | 'mantello' | 'lampada' | 'lame' | 'corona' | 'mappa' | 'maschera' | 'walkie' | 'voltopallido' | 'amuleto' | 'sella' | 'pelliccia' | 'ramponi';
export interface VoceCosa { nome: string; max: number; uso?: string }
export const COSE: Record<Cosa, VoceCosa> = {
  ramo: { nome: 'Rami', max: 80 }, pietra: { nome: 'Pietre', max: 80 }, fibra: { nome: 'Fibre', max: 60 }, corda: { nome: 'Corda', max: 20 },
  bacche: { nome: 'Bacche', max: 20, uso: 'sfamano poco, dissetano un po’' }, erba: { nome: 'Achillea', max: 20, uso: 'serve per le bende' }, carne: { nome: 'Carne cruda', max: 12, uso: 'cuocila sul falò' }, coniglio: { nome: 'Carne di coniglio', max: 12, uso: 'cuocila sul falò' }, coniglioarrosto: { nome: 'Coniglio arrosto', max: 12, uso: 'sfama parecchio' }, arrosto: { nome: 'Carne arrosto', max: 12, uso: 'sfama molto' }, razione: { nome: 'Razione', max: 8, uso: 'sfama molto' }, benda: { nome: 'Bende', max: 8, uso: 'ridanno vita' },
  pelle: { nome: 'Pelli', max: 20 }, osso: { nome: 'Ossa', max: 30 }, rottame: { nome: 'Rottami', max: 80 }, freccia: { nome: 'Frecce', max: 40 },
  batteria: { nome: 'Batteria', max: 1 }, valvola: { nome: 'Valvola', max: 1 }, antenna: { nome: 'Antenna', max: 1 },
  stoffa: { nome: 'Stoffa', max: 30 }, nastro: { nome: 'Nastro adesivo', max: 10 }, chiodi: { nome: 'Chiodi', max: 80 }, lattina: { nome: 'Scatoletta', max: 8, uso: 'sfama bene' }, acqua: { nome: 'Bottiglia d’acqua', max: 6, uso: 'disseta molto' }, secca: { nome: 'Carne secca', max: 12, uso: 'sfama, non va mai a male' }, ambra: { nome: 'Ambra', max: 30, uso: 'la Gente del Lago la scambia volentieri' },
  ghiaccio: { nome: 'Ghiaccio eterno', max: 20, uso: 'serve per la piccozza; sul fuoco diventa acqua' }, lana: { nome: 'Lana', max: 30 }, uovo: { nome: 'Uova', max: 12, uso: 'cuocile sul falò' }, latte: { nome: 'Latte', max: 8, uso: 'disseta e sfama' }, frittata: { nome: 'Frittata', max: 12 }, formaggio: { nome: 'Formaggio', max: 12 }, gallina: { nome: 'Gallina', max: 4, uso: 'mettila in un pollaio' }, capretta: { nome: 'Capretta', max: 2, uso: 'mettila in un ovile' },
  pigna: { nome: 'Pigne', max: 20, uso: 'piantale sui ceppi: il bosco ricresce' }, cristallo: { nome: 'Cristalli', max: 30 }, zanna: { nome: 'Zanne', max: 30 }, pesce: { nome: 'Pesce', max: 12, uso: 'cuocilo sul falò' }, pescearrosto: { nome: 'Pesce arrosto', max: 12 }, patata: { nome: 'Patate', max: 20 }, patatacotta: { nome: 'Patate cotte', max: 12 }, zucca: { nome: 'Zucche', max: 10 }, stufato: { nome: 'Stufato', max: 6 }, zuppa: { nome: 'Zuppa di pesce', max: 6 }, vellutata: { nome: 'Vellutata di zucca', max: 6 }, marmellata: { nome: 'Marmellata', max: 12 }, tisana: { nome: 'Tisana di achillea', max: 6 },
};
/** Quanto ridà ogni cibo. */
export const CIBI: Partial<Record<Cosa, { fame: number; sete?: number; vita?: number; calore?: number }>> = { bacche: { fame: 9, sete: 6 }, patatacotta: { fame: 24 }, latte: { fame: 14, sete: 26 }, frittata: { fame: 34 }, formaggio: { fame: 46, vita: 8 }, marmellata: { fame: 22, sete: 4 }, coniglioarrosto: { fame: 28 }, secca: { fame: 30 }, pescearrosto: { fame: 32 }, lattina: { fame: 38 }, arrosto: { fame: 42 }, razione: { fame: 45 }, vellutata: { fame: 40, sete: 20, calore: 40 }, zuppa: { fame: 55, sete: 25, vita: 25 }, stufato: { fame: 80, calore: 35, vita: 12 }, tisana: { fame: 2, sete: 40, vita: 25, calore: 40 } };
export type Costo = Partial<Record<Cosa | 'tronco', number>>;
export const ATTREZZI: Record<Attrezzo, { nome: string; uso: string }> = {
  ascia: { nome: 'Dentona', uso: 'abbatte gli alberi' }, mazza: { nome: 'Mazza', uso: 'spacca i massi, migliora e ripara la base' }, lancia: { nome: 'Lancia', uso: 'tiene lontano chi attacca' }, arco: { nome: 'Arco', uso: 'tieni premuto per tendere' }, torcia: { nome: 'Torcia', uso: 'fa luce, scalda e spaventa' }, progetto: { nome: 'Progetto', uso: 'costruisce la base' },
  roncola: { nome: 'Zannuta', uso: 'veloce, il terzo colpo di fila vale doppio' }, frantuma: { nome: 'Frantumaossa', uso: 'lenta e tremenda, colpisce tutti quelli davanti' }, balestra: { nome: 'Balestra', uso: 'un dardo alla volta, dritto e forte' }, canna: { nome: 'Canna da pesca', uso: 'mira l’acqua e lancia' },
  fischietto: { nome: 'Fischietto d’osso', uso: 'tre richiami: cervo, belve, Pallidi' }, fotocamera: { nome: 'Macchina fotografica', uso: 'scatta ricordi da appendere in casa' },
  piccozza: { nome: 'Piccozza', uso: 'spacca roccia e ghiaccio, gela e rallenta chi colpisce' },
};
/** Le armi da mischia: danno, con la miglioria, portata, fiato, spinta. */
export const ARMI: Partial<Record<Attrezzo, { danno: number; forte?: [Dote, number]; portata: number; fiato: number; spinta: number }>> = { ascia: { danno: 24, forte: ['asciaferro', 40], portata: 2.7, fiato: 6, spinta: 1 }, mazza: { danno: 28, portata: 2.7, fiato: 9, spinta: 1.6 }, lancia: { danno: 32, forte: ['lanciaferro', 56], portata: 3.5, fiato: 6, spinta: 1 }, torcia: { danno: 14, portata: 2.7, fiato: 6, spinta: 1 }, piccozza: { danno: 44, portata: 2.7, fiato: 7, spinta: 0.9 }, roncola: { danno: 27, portata: 2.6, fiato: 4, spinta: 0.5 }, frantuma: { danno: 78, portata: 3, fiato: 16, spinta: 2.7 } };
/** Quanto passa di un colpo con quello che si ha addosso. */
export const difesa = (d: Dote[]) => (d.includes('corazzaferro') ? 0.52 : d.includes('corazza') ? 0.67 : 1) * (d.includes('elmo') ? 0.85 : 1) * (d.includes('corona') ? 0.9 : 1);
/** L'ordine con cui si raccontano all'altro giocatore: si aggiunge solo in fondo. */
export const DOTI: Dote[] = ['asciaferro', 'lanciaferro', 'corazza', 'zaino', 'borraccia', 'elmo', 'corazzaferro', 'stivali', 'mantello', 'lampada', 'lame', 'corona', 'mappa', 'maschera', 'walkie', 'voltopallido', 'amuleto', 'sella', 'pelliccia', 'ramponi'];
export interface Ricetta { id: string; nome: string; nota: string; costo: Costo; banco?: boolean; /** si fa al pentolone acceso */ pentola?: boolean; da: { cosa: Cosa; n: number } | { attrezzo: Attrezzo } | { dote: Dote } }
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
  { id: 'mappa', nome: 'Mappa', nota: 'Un foglio bianco: si disegna da sola dove cammini', costo: { fibra: 6, bacche: 2, ramo: 1 }, da: { dote: 'mappa' } },
  { id: 'maschera', nome: 'Maschera da sub', nota: 'Sott’acqua il fiato dura più del doppio', costo: { rottame: 3, stoffa: 2, nastro: 2, lattina: 1 }, banco: true, da: { dote: 'maschera' } },
  { id: 'borraccia', nome: 'Borraccia', nota: 'Quattro sorsi da portare con te', costo: { pelle: 2, corda: 1 }, da: { dote: 'borraccia' } },
  { id: 'zaino', nome: 'Zaino grande', nota: 'Raddoppia quello che porti nello zaino', costo: { pelle: 4, corda: 4 }, banco: true, da: { dote: 'zaino' } },
  { id: 'asciaferro', nome: 'Denti d’acciaio', nota: 'La Dentona abbatte in metà dei colpi e ferisce di più', costo: { rottame: 8, ramo: 4, corda: 2 }, banco: true, da: { dote: 'asciaferro' } },
  { id: 'lanciaferro', nome: 'Punta di ferro', nota: 'La lancia ferisce molto di più', costo: { rottame: 6, corda: 2 }, banco: true, da: { dote: 'lanciaferro' } },
  { id: 'corazza', nome: 'Corazza d’osso', nota: 'Ogni colpo ricevuto fa un terzo in meno', costo: { osso: 8, pelle: 3, corda: 2 }, banco: true, da: { dote: 'corazza' } },
  { id: 'roncola', nome: 'Zannuta', nota: 'Falce veloce: il terzo colpo di fila vale doppio', costo: { rottame: 10, zanna: 3, stoffa: 2 }, banco: true, da: { attrezzo: 'roncola' } },
  { id: 'frantuma', nome: 'Frantumaossa', nota: 'Lenta e tremenda: travolge tutti quelli che hai davanti', costo: { osso: 10, zanna: 6, pietra: 8, corda: 4 }, banco: true, da: { attrezzo: 'frantuma' } },
  { id: 'balestra', nome: 'Balestra', nota: 'Usa le frecce, tira dritto e fortissimo, poi va ricaricata', costo: { rottame: 14, ramo: 6, corda: 5, chiodi: 6 }, banco: true, da: { attrezzo: 'balestra' } },
  { id: 'canna', nome: 'Canna da pesca', nota: 'Per il lago e per il mare', costo: { ramo: 4, corda: 2, osso: 1 }, da: { attrezzo: 'canna' } },
  { id: 'fischietto', nome: 'Fischietto d’osso', nota: 'Chiama i cervi, scaccia i lupi, inganna i Pallidi', costo: { osso: 3, corda: 1 }, da: { attrezzo: 'fischietto' } },
  { id: 'walkie', nome: 'Coppia di radioline', nota: 'In due: parlatevi a voce anche da lontano. Basta che le faccia uno', costo: { rottame: 10, nastro: 2, chiodi: 4 }, banco: true, da: { dote: 'walkie' } },
  { id: 'voltopallido', nome: 'Volto pallido', nota: 'Una maschera d’osso: nella notte della luna rossa ti credono dei loro', costo: { osso: 6, pelle: 2, ambra: 2 }, banco: true, da: { dote: 'voltopallido' } },
  { id: 'elmo', nome: 'Elmo di teschio', nota: 'Toglie un altro 15% a ogni colpo', costo: { osso: 8, zanna: 2, pelle: 2 }, banco: true, da: { dote: 'elmo' } },
  { id: 'corazzaferro', nome: 'Corazza di ferro', nota: 'Dimezza i colpi, al posto di quella d’osso', costo: { rottame: 24, pelle: 4, chiodi: 12, nastro: 2 }, banco: true, da: { dote: 'corazzaferro' } },
  { id: 'sella', nome: 'Sella', nota: 'Per cavalcare un cervo che si fida', costo: { pelle: 4, corda: 3, stoffa: 1 }, banco: true, da: { dote: 'sella' } },
  { id: 'stivali', nome: 'Stivali imbottiti', nota: 'Corri di più, cadi senza farti male quasi mai', costo: { pelle: 4, stoffa: 3, corda: 1 }, banco: true, da: { dote: 'stivali' } },
  { id: 'pelliccia', nome: 'Pelliccia d’alta quota', nota: 'Con questa il gelo della Cima Bianca quasi non si sente', costo: { lana: 8, pelle: 4, corda: 2 }, banco: true, da: { dote: 'pelliccia' } },
  { id: 'ramponi', nome: 'Ramponi', nota: 'Cammini spedito sulla neve della montagna', costo: { rottame: 6, zanna: 4, corda: 2 }, banco: true, da: { dote: 'ramponi' } },
  { id: 'piccozza', nome: 'Piccozza', nota: 'Spacca roccia e ghiaccio, e rallenta chi colpisce', costo: { ghiaccio: 5, rottame: 8, ramo: 3, corda: 2 }, banco: true, da: { attrezzo: 'piccozza' } },
  { id: 'formaggio', nome: 'Formaggio', nota: 'Sfama molto e non va a male', costo: { latte: 2 }, pentola: true, da: { cosa: 'formaggio', n: 1 } },
  { id: 'mantello', nome: 'Mantello di pelliccia', nota: 'Il freddo ti toglie meno della metà', costo: { pelle: 8, corda: 2, ambra: 1 }, banco: true, da: { dote: 'mantello' } },
  { id: 'lame', nome: 'Lame di cristallo', nota: 'Tutte le armi da mischia fanno un terzo di danno in più', costo: { cristallo: 12, corda: 3, nastro: 1 }, banco: true, da: { dote: 'lame' } },
  { id: 'lampada', nome: 'Lampada frontale', nota: 'Fa luce da sola al buio e lascia le mani libere', costo: { cristallo: 4, rottame: 8, pelle: 1 }, banco: true, da: { dote: 'lampada' } },
  { id: 'stufato', nome: 'Stufato', nota: 'Sfama quasi da solo e scalda', costo: { carne: 1, patata: 2 }, pentola: true, da: { cosa: 'stufato', n: 1 } },
  { id: 'zuppa', nome: 'Zuppa di pesce', nota: 'Sfama, disseta e cura', costo: { pesce: 1, patata: 1, erba: 1 }, pentola: true, da: { cosa: 'zuppa', n: 1 } },
  { id: 'vellutata', nome: 'Due vellutate di zucca', nota: 'Scaldano molto, per le notti fredde', costo: { zucca: 1, erba: 1 }, pentola: true, da: { cosa: 'vellutata', n: 2 } },
  { id: 'marmellata', nome: 'Tre marmellate', nota: 'Bacche che pesano poco e sfamano il doppio', costo: { bacche: 9 }, pentola: true, da: { cosa: 'marmellata', n: 3 } },
  { id: 'tisana', nome: 'Tisana di achillea', nota: 'Disseta, scalda e cura', costo: { erba: 3 }, pentola: true, da: { cosa: 'tisana', n: 1 } },
];
/** Il capitolo del quaderno dove sta una ricetta. */
export const CAPITOLI = ['Attrezzi e armi', 'Addosso', 'Materiali', 'Cucina'] as const;
export const capitolo = (r: Ricetta): (typeof CAPITOLI)[number] => (r.pentola ? 'Cucina' : 'cosa' in r.da ? 'Materiali' : r.id === 'mappa' || 'attrezzo' in r.da || r.id.endsWith('ferro') && !r.id.startsWith('corazza') ? 'Attrezzi e armi' : 'Addosso');

/** Pezzi della base: si incastrano su una griglia, come mattoncini. */
export type Tipo = 'fondamenta' | 'muro' | 'porta' | 'finestra' | 'parapetto' | 'pavimento' | 'tetto' | 'scale' | 'arco' | 'portone' | 'finestrone' | 'mezzomuro' | 'timpano' | 'lucernario' | 'chiocciola' | 'balcone' | 'feritoia' | 'oblo' | 'colmo' | 'angolo' | 'padiglione' | 'curvo' | 'diagonale' | 'pavtri' | 'pavtondo' | 'tettocono' | 'palafitta' | 'ponte' | 'nido' | 'pioli' | 'levatoio' | 'saracinesca';
export const PEZZI: Record<Tipo, { nome: string; rami: number; tronchi: number; pietre: number; ferro: number; vita: number }> = {
  fondamenta: { nome: 'Fondamenta', rami: 8, tronchi: 3, pietre: 12, ferro: 6, vita: 1.6 }, muro: { nome: 'Muro', rami: 6, tronchi: 2, pietre: 10, ferro: 5, vita: 1 }, porta: { nome: 'Porta', rami: 7, tronchi: 2, pietre: 10, ferro: 5, vita: 0.8 }, finestra: { nome: 'Finestra', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 0.9 },
  parapetto: { nome: 'Parapetto', rami: 4, tronchi: 1, pietre: 5, ferro: 3, vita: 0.7 }, pavimento: { nome: 'Pavimento', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, tetto: { nome: 'Tetto', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, scale: { nome: 'Scale', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 },
  arco: { nome: 'Arco', rami: 6, tronchi: 2, pietre: 9, ferro: 4, vita: 0.9 }, portone: { nome: 'Portone', rami: 10, tronchi: 3, pietre: 10, ferro: 6, vita: 1 }, finestrone: { nome: 'Finestrone', rami: 6, tronchi: 2, pietre: 7, ferro: 4, vita: 0.75 }, mezzomuro: { nome: 'Mezzo muro', rami: 4, tronchi: 1, pietre: 6, ferro: 3, vita: 0.8 }, timpano: { nome: 'Timpano', rami: 4, tronchi: 1, pietre: 6, ferro: 3, vita: 0.8 }, lucernario: { nome: 'Lucernario', rami: 6, tronchi: 2, pietre: 7, ferro: 4, vita: 0.8 },
  chiocciola: { nome: 'Scala a chiocciola', rami: 9, tronchi: 3, pietre: 9, ferro: 5, vita: 1 }, balcone: { nome: 'Balcone', rami: 8, tronchi: 3, pietre: 9, ferro: 5, vita: 0.9 }, feritoia: { nome: 'Feritoia', rami: 6, tronchi: 2, pietre: 9, ferro: 5, vita: 1 }, oblo: { nome: 'Oblò', rami: 7, tronchi: 2, pietre: 9, ferro: 4, vita: 0.85 },
  colmo: { nome: 'Tetto a due falde', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, angolo: { nome: 'Tetto d’angolo', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, padiglione: { nome: 'Tetto a punta', rami: 8, tronchi: 3, pietre: 9, ferro: 5, vita: 1 },
  curvo: { nome: 'Muro curvo', rami: 8, tronchi: 3, pietre: 12, ferro: 6, vita: 1.1 }, diagonale: { nome: 'Muro in diagonale', rami: 8, tronchi: 3, pietre: 12, ferro: 6, vita: 1.1 }, pavtri: { nome: 'Pavimento a triangolo', rami: 4, tronchi: 1, pietre: 5, ferro: 3, vita: 0.8 }, pavtondo: { nome: 'Pavimento tondo', rami: 5, tronchi: 2, pietre: 7, ferro: 4, vita: 0.9 }, tettocono: { nome: 'Tetto a cono', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 },
  palafitta: { nome: 'Palafitta', rami: 10, tronchi: 4, pietre: 14, ferro: 7, vita: 1.4 }, ponte: { nome: 'Ponte', rami: 6, tronchi: 2, pietre: 9, ferro: 4, vita: 1 }, nido: { nome: 'Piattaforma sull’albero', rami: 9, tronchi: 3, pietre: 8, ferro: 5, vita: 1.2 }, pioli: { nome: 'Scala a pioli', rami: 5, tronchi: 1, pietre: 4, ferro: 2, vita: 0.6 },
  levatoio: { nome: 'Ponte levatoio', rami: 14, tronchi: 4, pietre: 12, ferro: 8, vita: 1.4 }, saracinesca: { nome: 'Saracinesca', rami: 12, tronchi: 3, pietre: 10, ferro: 8, vita: 1.5 },
};
/** Vernici e rivestimenti: il numero è salvato col pezzo. Le tinte valgono per tutto, le altre solo dove hanno senso. */
export interface Finitura { id: number; nome: string; nota: string; costo: Costo; tinta?: number; su?: 'muri' | 'tetti' }
export const FINITURE: Finitura[] = [{ id: 1, nome: 'Calce', nota: 'Bianca, per qualsiasi pezzo', costo: { pietra: 1 }, tinta: 0xf0ead8 }, { id: 2, nome: 'Ocra', nota: 'Gialla, per qualsiasi pezzo', costo: { fibra: 1 }, tinta: 0xe0a945 }, { id: 3, nome: 'Rosso mattone', nota: 'Dalle bacche, per qualsiasi pezzo', costo: { bacche: 1 }, tinta: 0xb64a38 }, { id: 4, nome: 'Azzurro', nota: 'Per qualsiasi pezzo', costo: { bacche: 1 }, tinta: 0x5f93b5 }, { id: 5, nome: 'Verde bosco', nota: 'Dalle foglie, per qualsiasi pezzo', costo: { fibra: 1 }, tinta: 0x5f8a50 }, { id: 6, nome: 'Catrame', nota: 'Nero, per qualsiasi pezzo', costo: { pigna: 1 }, tinta: 0x4a4644 }, { id: 7, nome: 'Intonaco', nota: 'Muro liscio con le travi a vista', costo: { pietra: 2, fibra: 2 }, su: 'muri' }, { id: 8, nome: 'Paglia', nota: 'Per i tetti', costo: { fibra: 4 }, su: 'tetti' }, { id: 9, nome: 'Tegole', nota: 'Di terracotta, per i tetti', costo: { pietra: 4 }, su: 'tetti' }];
export const GRADI = ['Rami', 'Tronchi', 'Pietra', 'Ferro'] as const, VITA_GRADO = [60, 300, 700, 1400];
export const vitaPezzo = (t: Tipo, g: number) => Math.round(VITA_GRADO[g] * PEZZI[t].vita);
/** Quanto costa portare un pezzo al grado g (0 = piazzarlo). */
export const costoGrado = (t: Tipo, g: number): Costo => { const p = PEZZI[t]; return g === 0 ? { ramo: p.rami } : g === 1 ? { tronco: p.tronchi } : g === 2 ? { pietra: p.pietre } : { rottame: p.ferro }; };

/** Oggetti che si posano dove si vuole. */
export type Arredo = 'falo' | 'sacco' | 'banco' | 'cassa' | 'catasta' | 'barile' | 'fiaccola' | 'spine' | 'palizzata' | 'radio' | 'letto' | 'tenda' | 'scaffale' | 'tavolo' | 'sedia' | 'tappeto' | 'lanterna' | 'camino' | 'orto' | 'essiccatoio' | 'trappola' | 'pozzo' | 'staccionata' | 'trofeo' | 'quadro' | 'peso' | 'rotolo' | 'campana' | 'leva' | 'gabbia' | 'schiaccia' | 'tagliola' | 'cappio' | 'frusta' | 'filo' | 'baule' | 'credenza' | 'armadio' | 'rastrelliera' | 'pentola' | 'zattera' | 'carrello' | 'teleferica' | 'parafulmine' | 'argano' | 'fosso' | 'botola' | 'passaggio' | 'mulino' | 'idro' | 'palo' | 'lampadina' | 'recinto' | 'pollaio' | 'ovile' | 'testa' | 'pescemuro';
/** Quanti tipi di cose tiene ogni mobile. */
export const DEPOSITI: Partial<Record<Arredo, number>> = { cassa: 10, scaffale: 10, credenza: 14, baule: 18, armadio: 24 };
/** Quanti tronchi tiene ogni legnaia. A mano se ne portano tre, mai nello zaino. */
export const LEGNAIE: Partial<Record<Arredo, number>> = { catasta: 24, rastrelliera: 12, carrello: 10, teleferica: 12 };
export const IN_SPALLA = 3;
/** Cosa diventa la carne sul fuoco e in quanti secondi. */
export const COTTURA: Partial<Record<Cosa, { in: Cosa; t: number }>> = { coniglio: { in: 'coniglioarrosto', t: 9 }, carne: { in: 'arrosto', t: 14 }, pesce: { in: 'pescearrosto', t: 8 }, patata: { in: 'patatacotta', t: 10 }, uovo: { in: 'frittata', t: 6 }, ghiaccio: { in: 'acqua', t: 8 } };
/** Cosa si può piantare nell'orto: quanto costa, quanto rende. Il segno è salvato con l'orto. */
/** Un pezzo smontato rende metà del materiale di cui è fatto adesso, meno se è rovinato: mai più di quanto è costato. Il mezzo tronco che avanza diventa rami. */
export const resaPezzo = (t: Tipo, g: number, vita: number): Costo => { const c = costoGrado(t, g), k = 0.5 * Math.max(0, Math.min(1, vita / vitaPezzo(t, g))); if (c.tronco === undefined) { const q = Object.keys(c)[0] as Cosa, n = Math.floor(c[q]! * k + 1e-6); return n ? { [q]: n } : {}; } const n = Math.floor(c.tronco * k + 1e-6), r = Math.floor((c.tronco * k - n) * 4 + 1e-6); return { ...(n ? { tronco: n } : {}), ...(r ? { ramo: r } : {}) }; };
/** Cose uniche o delicate: tornano intere. */
const INTERE: (keyof Costo)[] = ['batteria', 'valvola', 'antenna', 'cristallo', 'lattina'];
/** Un mobile smontato rende metà di quello che è costato, meno se è rovinato. */
export const resaArredo = (t: Arredo, vita: number): Costo => { const c = ARREDI[t].costo, k = 0.5 * Math.max(0, Math.min(1, vita / ARREDI[t].vita)), o: Costo = {}; for (const q of Object.keys(c) as (keyof Costo)[]) { const n = INTERE.includes(q) ? c[q]! : Math.floor(c[q]! * k + 1e-6); if (n) o[q] = (o[q] ?? 0) + n; if (q === 'tronco') { const r = Math.floor((c.tronco! * k - Math.floor(c.tronco! * k + 1e-6)) * 4 + 1e-6); if (r) o.ramo = (o.ramo ?? 0) + r; } } return o; };
export const COLTURE: { segno: number; cosa: Cosa; semi: number; resa: Partial<Record<Cosa, number>> }[] = [{ segno: 0, cosa: 'bacche', semi: 2, resa: { bacche: 7, erba: 2 } }, { segno: 2, cosa: 'patata', semi: 1, resa: { patata: 5 } }, { segno: 3, cosa: 'zucca', semi: 1, resa: { zucca: 3 } }];
/** Il segno di un orto vuoto. */
export const INCOLTO = 4;
export const ARREDI: Record<Arredo, { nome: string; nota: string; costo: Costo; vita: number; r: number; h: number; solido: boolean }> = {
  falo: { nome: 'Falò', nota: 'Scalda, cuoce, tiene lontani i Pallidi', costo: { ramo: 6, pietra: 5 }, vita: 80, r: 0.6, h: 0.4, solido: false },
  sacco: { nome: 'Sacco a pelo', nota: 'Dormi fino all’alba e torni qui se muori', costo: { fibra: 12 }, vita: 50, r: 0.8, h: 0.25, solido: false },
  banco: { nome: 'Banco da lavoro', nota: 'Per gli attrezzi migliori', costo: { tronco: 2, ramo: 8, pietra: 6 }, vita: 200, r: 0.75, h: 1, solido: true },
  cassa: { nome: 'Cassa', nota: 'Tieni al sicuro quello che non porti', costo: { tronco: 2, ramo: 6 }, vita: 200, r: 0.6, h: 0.68, solido: true },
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
  carrello: { nome: 'Carrello', nota: 'Porta 10 tronchi: lo spingi camminando', costo: { tronco: 2, ramo: 8, fibra: 8 }, vita: 160, r: 0.75, h: 0.9, solido: true },
  teleferica: { nome: 'Teleferica', nota: 'Mettine due, da 6 a 70 metri: manda i tronchi o vacci tu', costo: { tronco: 3, ramo: 6, fibra: 14, rottame: 2 }, vita: 260, r: 0.75, h: 2.4, solido: true },
  argano: { nome: 'Argano', nota: 'Muove ponti levatoi e saracinesche entro 16 metri', costo: { tronco: 1, ramo: 8, rottame: 3, corda: 2 }, vita: 220, r: 0.55, h: 1.1, solido: true },
  fosso: { nome: 'Fossato', nota: 'Rallenta e ferisce chi ci passa. Si mette in fila', costo: { ramo: 10, pietra: 4 }, vita: 400, r: 1.5, h: 0.4, solido: false },
  botola: { nome: 'Botola', nota: 'Sul pavimento a terra: scavi sotto una cantina vera', costo: { tronco: 2, ramo: 6, rottame: 2 }, vita: 400, r: 0.62, h: 0.14, solido: false },
  passaggio: { nome: 'Passaggio segreto', nota: 'Un masso finto fuori di casa, collegato alla tua cantina', costo: { pietra: 14, tronco: 2, corda: 1 }, vita: 600, r: 0.9, h: 1.3, solido: true },
  mulino: { nome: 'Mulino a vento', nota: 'Dà corrente a 6 lampade, di più quando tira vento', costo: { tronco: 4, ramo: 10, rottame: 8, stoffa: 3 }, vita: 320, r: 0.95, h: 5.6, solido: true },
  idro: { nome: 'Ruota ad acqua', nota: 'Nell’acqua bassa: corrente per 10 lampade, sempre', costo: { tronco: 4, ramo: 12, rottame: 8 }, vita: 320, r: 0.9, h: 1.4, solido: true },
  palo: { nome: 'Palo della luce', nota: 'I cavi si tendono da soli, fino a 16 metri', costo: { tronco: 1, rottame: 1, corda: 1 }, vita: 120, r: 0.15, h: 4.2, solido: true },
  lampadina: { nome: 'Lampada elettrica', nota: 'Luce forte, con l’interruttore. Vuole corrente', costo: { rottame: 2, cristallo: 1 }, vita: 50, r: 0.2, h: 1.5, solido: false },
  recinto: { nome: 'Recinto elettrico', nota: 'Dà la scossa a chi lo tocca, se ha corrente', costo: { ramo: 4, rottame: 3, corda: 1 }, vita: 180, r: 1.5, h: 1.6, solido: true },
  parafulmine: { nome: 'Parafulmine', nota: 'Attira i fulmini: protegge 45 metri di bosco e di base', costo: { rottame: 6, ramo: 4, corda: 2 }, vita: 200, r: 0.6, h: 4, solido: true },
  zattera: { nome: 'Zattera', nota: 'Si mette in acqua. Ci si sale in due', costo: { tronco: 3, corda: 4, ramo: 6 }, vita: 200, r: 1.5, h: 0.4, solido: false },
  sedia: { nome: 'Sedia', nota: 'Siediti: riprendi vita più in fretta', costo: { ramo: 5, chiodi: 2 }, vita: 70, r: 0.32, h: 0.5, solido: false },
  tappeto: { nome: 'Tappeto', nota: 'Pelle e stoffa, scalda la stanza', costo: { pelle: 2, stoffa: 3 }, vita: 40, r: 1.1, h: 0.05, solido: false },
  lanterna: { nome: 'Lanterna', nota: 'Luce calda che non si spegne mai', costo: { rottame: 3, stoffa: 1, nastro: 1 }, vita: 60, r: 0.2, h: 1.9, solido: false },
  camino: { nome: 'Camino', nota: 'Come il falò, ma brucia il doppio e non teme la pioggia', costo: { pietra: 24 }, vita: 500, r: 0.75, h: 2.4, solido: true },
  orto: { nome: 'Orto', nota: 'Pianta bacche, patate o zucche. Innaffiato cresce il triplo', costo: { ramo: 8, bacche: 4, erba: 2 }, vita: 90, r: 1.15, h: 0.35, solido: false },
  pentola: { nome: 'Pentolone', nota: 'Sul fuoco: stufati, zuppe, marmellate e tisane', costo: { rottame: 8, pietra: 6, ramo: 4 }, vita: 200, r: 0.6, h: 0.9, solido: true },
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
  quadro: { nome: 'Quadro', nota: 'Si appende al muro e mostra una tua foto', costo: { ramo: 3 }, vita: 30, r: 0.42, h: 0.5, solido: false },
  testa: { nome: 'Testa di animale', nota: 'Un trofeo da parete: scegli fra le bestie che hai cacciato', costo: { ramo: 4, osso: 2 }, vita: 40, r: 0.4, h: 0.6, solido: false },
  pescemuro: { nome: 'Pesce da parete', nota: 'Il pesce più grosso che hai preso, col suo peso', costo: { ramo: 3, pesce: 1 }, vita: 40, r: 0.4, h: 0.5, solido: false },
  pollaio: { nome: 'Pollaio', nota: 'Fino a 4 galline: uova ogni mattina se hanno da mangiare', costo: { tronco: 2, ramo: 14, fibra: 8 }, vita: 200, r: 1.35, h: 1.45, solido: true },
  ovile: { nome: 'Ovile', nota: 'Fino a 4 capre: latte ogni mattina e lana ogni tre giorni', costo: { tronco: 4, ramo: 16, fibra: 10 }, vita: 260, r: 1.75, h: 1.45, solido: true },
  peso: { nome: 'Masso appeso', nota: 'Oscilla e travolge tutto quello che ha davanti', costo: { tronco: 2, pietra: 12, corda: 3 }, vita: 220, r: 1.1, h: 3.8, solido: false },
  rotolo: { nome: 'Tronchi in discesa', nota: 'Tre tronchi che rotolano per quattordici metri', costo: { tronco: 3, ramo: 5, corda: 2 }, vita: 200, r: 1.3, h: 1.2, solido: false },
  campana: { nome: 'Campana d’allarme', nota: 'Legala a una trappola: suona e li confonde un momento', costo: { rottame: 5, ramo: 4, corda: 1 }, vita: 120, r: 0.3, h: 2.2, solido: true },
  leva: { nome: 'Leva', nota: 'Legala a una trappola e falla scattare tu', costo: { ramo: 4, pietra: 2, corda: 1 }, vita: 100, r: 0.3, h: 1.1, solido: true },
  filo: { nome: 'Filo coi barattoli', nota: 'Suona se qualcuno lo attraversa. Legalo ad altre trappole per farle scattare', costo: { ramo: 2, corda: 1, lattina: 1 }, vita: 50, r: 1.5, h: 0.5, solido: false },
};
/** Chi fa scattare cosa, a che distanza, quanto fa male e per quanto trattiene. */
export const TRAPPOLE: Partial<Record<Arredo, { chi: Genere[]; r: number; male: number; tiene: number; modo?: 'appeso' }>> = {
  peso: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'stambecco', 'cinghiale', 'lupo', 'lupobianco', 'orso'], r: 1.15, male: 140, tiene: 0 }, rotolo: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'stambecco', 'cinghiale', 'lupo', 'lupobianco', 'orso'], r: 1.2, male: 95, tiene: 0 }, campana: { chi: [], r: 0, male: 0, tiene: 0 }, leva: { chi: [], r: 0, male: 0, tiene: 0 },
  trappola: { chi: ['lepre'], r: 0.7, male: 999, tiene: 0 }, gabbia: { chi: ['lepre', 'volpe'], r: 0.8, male: 0, tiene: 0 }, schiaccia: { chi: ['cervo', 'stambecco', 'cinghiale', 'lupo', 'lupobianco', 'orso', 'volpe', 'pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'ocra', 'lago'], r: 0.85, male: 130, tiene: 1.5 }, tagliola: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'stambecco', 'cinghiale', 'lupo', 'lupobianco', 'orso', 'volpe'], r: 0.85, male: 38, tiene: 8 },
  cappio: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'ocra', 'lago'], r: 1, male: 8, tiene: 14, modo: 'appeso' }, frusta: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'radice', 'ocra', 'lago', 'cervo', 'stambecco', 'cinghiale', 'lupo', 'lupobianco', 'orso'], r: 1.45, male: 88, tiene: 0 }, filo: { chi: ['pallido', 'gelido', 'sfondatore', 'scalatore', 'fromboliere', 'capo', 'radice', 'ocra', 'cinghiale', 'lupo', 'lupobianco', 'orso'], r: 1.6, male: 0, tiene: 0 },
};
/** Quanto può essere lunga una corda fra due trappole. */
export const FUNE = 12;
/** Oggetti lunghi tre metri che si agganciano uno in fila all'altro. */
export const inFila = (t: Arredo) => t === 'palizzata' || t === 'staccionata' || t === 'fosso' || t === 'recinto';
/** Quello che la Gente del Lago accetta in cambio. */
export const BARATTI: { chiede: Partial<Record<Cosa, number>>; dona: Partial<Record<Cosa, number>>; /** chi lo propone */ chi?: 'lago' | 'ocra' | 'mercante'; /** da quanta stima in su */ stima?: number }[] = [
  { chiede: { arrosto: 2 }, dona: { ambra: 3 } }, { chiede: { pelle: 2 }, dona: { ambra: 4 } }, { chiede: { ambra: 2 }, dona: { benda: 2 } }, { chiede: { ambra: 3 }, dona: { corda: 4 } }, { chiede: { ambra: 4 }, dona: { stoffa: 8 } }, { chiede: { ambra: 5 }, dona: { freccia: 12 } }, { chiede: { ambra: 6 }, dona: { rottame: 12 } }, { chiede: { ambra: 6 }, dona: { nastro: 2, chiodi: 10 } }, { chiede: { pesce: 2 }, dona: { ambra: 3 } }, { chiede: { ambra: 2 }, dona: { patata: 4 } }, { chiede: { ambra: 3 }, dona: { zucca: 2 } }, { chiede: { ambra: 5 }, dona: { zanna: 4 } },
  { chiede: { ambra: 3 }, dona: { lattina: 4 }, stima: 1 }, { chiede: { ambra: 7 }, dona: { stufato: 2 }, stima: 2 }, { chiede: { ambra: 9 }, dona: { cristallo: 1 }, stima: 3 }, { chiede: { ambra: 10 }, dona: { chiodi: 40, nastro: 4 }, stima: 4 },
  { chiede: { ambra: 4 }, dona: { gallina: 1 }, stima: 1 }, { chiede: { ambra: 7 }, dona: { capretta: 1 }, stima: 2 }, { chiede: { lana: 3 }, dona: { ambra: 4 }, stima: 1 }, { chiede: { formaggio: 2 }, dona: { ambra: 4 } },
  { chiede: { ambra: 3 }, dona: { gallina: 1 }, chi: 'mercante' }, { chiede: { ambra: 6 }, dona: { capretta: 1 }, chi: 'mercante' }, { chiede: { ambra: 6 }, dona: { lana: 5 }, chi: 'mercante' }, { chiede: { ambra: 5 }, dona: { cristallo: 2 }, chi: 'mercante' }, { chiede: { ambra: 4 }, dona: { ghiaccio: 2 }, chi: 'mercante' }, { chiede: { ambra: 3 }, dona: { benda: 4 }, chi: 'mercante' }, { chiede: { ambra: 4 }, dona: { chiodi: 20 }, chi: 'mercante' }, { chiede: { cristallo: 1 }, dona: { ambra: 4 }, chi: 'mercante' }, { chiede: { lana: 2 }, dona: { ambra: 3 }, chi: 'mercante' }, { chiede: { zanna: 3 }, dona: { ambra: 4 }, chi: 'mercante' }, { chiede: { uovo: 4 }, dona: { ambra: 3 }, chi: 'mercante' },
  { chiede: { osso: 4 }, dona: { ambra: 3 }, chi: 'ocra' }, { chiede: { ambra: 2 }, dona: { pietra: 20 }, chi: 'ocra' }, { chiede: { ambra: 3 }, dona: { freccia: 12 }, chi: 'ocra' }, { chiede: { zanna: 2 }, dona: { ambra: 5 }, chi: 'ocra' }, { chiede: { ambra: 4 }, dona: { secca: 5 }, chi: 'ocra', stima: 1 }, { chiede: { ambra: 5 }, dona: { pelle: 4 }, chi: 'ocra', stima: 2 }, { chiede: { ambra: 8 }, dona: { zanna: 6 }, chi: 'ocra', stima: 3 }, { chiede: { ambra: 10 }, dona: { rottame: 30 }, chi: 'ocra', stima: 4 },
];
export const GIORNO = 600, ALBA = 6, TRAMONTO = 20;
/** Le ore di luce scorrono più piano di quelle di buio. */
export const oreAlSecondo = (ora: number) => (ora >= ALBA && ora < TRAMONTO ? 14 / 400 : 10 / 200);
export const notte = (ora: number) => ora < ALBA - 0.5 || ora >= TRAMONTO + 0.5;
/** Quanti attaccano nella notte n e se arriva una Radice. */
export const assalto = (n: number) => ({ pallidi: n < 2 ? 0 : Math.min(9, 2 + Math.ceil(n / 2)), radici: n < 4 || n % 2 ? 0 : Math.min(3, 1 + Math.floor(n / 12)) });
/** Le prime Radici sono ancora giovani: meno vita fino alla decima notte. */
export const radiceGiovane = (n: number) => Math.min(1, 0.45 + n * 0.055);
/** Di quanto crescono i colpi dei nemici col passare dei giorni. */
export const ferocia = (n: number) => 1 + Math.min(0.6, Math.max(0, n - 2) * 0.035);
/** Quanti si buttano addosso insieme durante un assalto: pochi le prime notti. */
export const addosso = (n: number) => Math.min(5, 2 + Math.floor(n / 5));
/** Quanto picchiano sui muri: le prime notti provano, poi fanno sul serio. */
export const furia = (n: number) => Math.min(1.2, 0.55 + n * 0.045);
/** Dopo quante ore chi assale si stanca e se ne va: le prime notti presto, poi quasi all'alba. */
export const ritirata = (n: number, dura: number) => Math.min(8, 1.2 + n * 0.4 + dura * 0.8);
/** Quanto fa un colpo contro un muro: rami, tronchi, pietra, ferro. Le mani si fermano sulla pietra, le Radici e l'ariete sul ferro. */
export const SFONDA = { mani: [1, 0.7, 0.5, 0.35], peso: [1, 0.7, 0.55, 0.35] } as const;
export type Genere = 'pallido' | 'capo' | 'radice' | 'cervo' | 'lepre' | 'volpe' | 'cinghiale' | 'lupo' | 'orso' | 'ocra' | 'lago' | 'strisciante' | 're' | 'sfondatore' | 'scalatore' | 'fromboliere' | 'fido' | 'aiutante' | 'monta' | 'stambecco' | 'lupobianco' | 'gelido' | 'mercante';
/** Chi viene insieme ai Pallidi quando le notti si fanno serie. */
export const rinforzi = (n: number) => ({ fromboliere: n < 3 ? 0 : Math.min(3, Math.floor((n - 1) / 2)), scalatore: n < 5 ? 0 : Math.min(3, 1 + Math.floor((n - 5) / 3)), sfondatore: n < 6 || n % 3 ? 0 : Math.min(2, Math.floor(n / 6)) });
/** Quanto è dura la partita: danni subiti, vita dei nemici, quanti ne arrivano, ogni quanto attaccano insieme, quanto rompono. */
export const DUREZZA = [{ nome: 'Facile', danno: 0.55, vita: 0.8, quanti: 0.65, insieme: -1, rompe: 0.6 }, { nome: 'Normale', danno: 0.8, vita: 1, quanti: 1, insieme: 0, rompe: 1 }, { nome: 'Difficile', danno: 1.2, vita: 1.22, quanti: 1.3, insieme: 1, rompe: 1.3 }];
/** Il quaderno: chi vive sull'isola, dove, come comportarsi e cosa lascia. */
export const BESTIARIO: Record<Genere, { nome: string; gruppo: 'Animali' | 'Nemici' | 'Tribù'; indole: string; dove: string; testo: string; dopo: Partial<Record<Cosa, number>> }> = {
  lepre: { nome: 'Coniglio', gruppo: 'Animali', indole: 'Scappa', dove: 'Prati e radure', testo: 'Ti sente a dieci metri. Accucciati, oppure usa laccio e gabbia. La carne si cuoce sul falò.', dopo: { coniglio: 1, pelle: 1 } }, cervo: { nome: 'Cervo', gruppo: 'Animali', indole: 'Scappa', dove: 'Boschi radi', testo: 'Corre più di te: serve l’arco, controvento e senza fretta.', dopo: { carne: 4, pelle: 2, osso: 2 } }, volpe: { nome: 'Volpe', gruppo: 'Animali', indole: 'Scappa', dove: 'Margini del bosco', testo: 'Curiosa ma prudente. La pelle vale bene dalla Gente del Lago.', dopo: { carne: 1, pelle: 2 } },
  cinghiale: { nome: 'Cinghiale', gruppo: 'Animali', indole: 'Carica se ti avvicini', dove: 'Sottobosco', testo: 'Abbassa la testa e parte dritto. Mettigli un albero in mezzo.', dopo: { carne: 3, pelle: 1, zanna: 2 } }, lupo: { nome: 'Lupo', gruppo: 'Animali', indole: 'Caccia in branco', dove: 'Boschi fitti, più audace di notte', testo: 'Ti gira attorno, poi balza. Il fuoco lo tiene lontano.', dopo: { carne: 1, pelle: 2, zanna: 1 } }, orso: { nome: 'Orso', gruppo: 'Animali', indole: 'Difende il suo spazio', dove: 'Colline a nord', testo: 'Se ruggisce, indietreggia. In corpo a corpo vince quasi sempre lui.', dopo: { carne: 6, pelle: 4, osso: 3, zanna: 4 } },
  stambecco: { nome: 'Stambecco', gruppo: 'Animali', indole: 'Scappa', dove: 'Cima Bianca, sulla montagna a nord', testo: 'Vive solo dove c’è sempre la neve. La sua lana serve per la pelliccia d’alta quota.', dopo: { carne: 3, lana: 4, pelle: 1, osso: 2 } }, lupobianco: { nome: 'Lupo bianco', gruppo: 'Animali', indole: 'Caccia in branco', dove: 'Cima Bianca', testo: 'Più grosso e testardo del lupo di bosco. Nella neve lo vedi solo quando si muove.', dopo: { carne: 2, pelle: 3, zanna: 2, lana: 1 } },
  gelido: { nome: 'Gelido', gruppo: 'Nemici', indole: 'Attacca e raffredda', dove: 'Cima Bianca', testo: 'Un Pallido rimasto troppo a lungo lassù. Ogni colpo ti toglie calore: tieni la torcia in mano, il fuoco gli fa il doppio del male.', dopo: { osso: 2, ghiaccio: 2, ambra: 2 } },
  mercante: { nome: 'Mercante', gruppo: 'Tribù', indole: 'Di passaggio', dove: 'Dove accende il fuoco, qualche giorno sì e qualche no', testo: 'Arriva al mattino, resta fino al tramonto e poi riparte. Ha merce che nessun villaggio vende: galline, capre, lana.', dopo: {} },
  sfondatore: { nome: 'Sfondatore', gruppo: 'Nemici', indole: 'Abbatte porte e muri', dove: 'Negli assalti, dalla sesta notte', testo: 'Porta un ariete di tronco. È lento: fermalo prima che arrivi alla porta, o colpiscilo mentre prende la rincorsa.', dopo: { osso: 4, corda: 2, zanna: 2 } },
  scalatore: { nome: 'Scalatore', gruppo: 'Nemici', indole: 'Scavalca i muri', dove: 'Negli assalti, dalla quinta notte', testo: 'Appoggia una scala e sale. Se lo colpisci mentre è sulla scala, cade e resta stordito.', dopo: { ramo: 6, corda: 1, osso: 2 } },
  fromboliere: { nome: 'Lanciasassi', gruppo: 'Nemici', indole: 'Tira da lontano', dove: 'Negli assalti, dalla terza notte', testo: 'Resta a distanza e lancia sassi. Mettiti dietro un muro, oppure alza la guardia e vagli addosso.', dopo: { pietra: 5, osso: 1, ambra: 1 } },
  aiutante: { nome: 'Aiutante', gruppo: 'Tribù', indole: 'Lavora per te', dove: 'Dove lo mandi', testo: 'Si assume parlando con la Gente del Lago, con stima 2 e 8 ambre. Fa legna, ripara la base, cucina, cura orto e animali, oppure fa la guardia di notte.', dopo: {} }, monta: { nome: 'Il tuo cervo', gruppo: 'Animali', indole: 'Si fa cavalcare', dove: 'Vicino a te', testo: 'Lancia tre manciate di bacche a un cervo selvatico e si fiderà. Con una sella corre quasi il doppio di te. Non entra in acqua alta né nelle grotte.', dopo: {} },
  fido: { nome: 'Il tuo lupo', gruppo: 'Animali', indole: 'Cammina con te', dove: 'Al tuo fianco', testo: 'Lancia tre pasti a un lupo selvatico e si fiderà. Ringhia quando sente i nemici e li morde. Se è sfinito si rialza da solo.', dopo: {} },
  pallido: { nome: 'Pallido', gruppo: 'Nemici', indole: 'Attacca, soprattutto di notte', dove: 'Cerchio a ovest, poi ovunque', testo: 'Prima osserva, poi accerchia. Teme il fuoco. Un cappio lo lascia appeso a testa in giù.', dopo: { osso: 2, fibra: 3 } }, capo: { nome: 'Capo dei Pallidi', gruppo: 'Nemici', indole: 'Attacca a vista', dove: 'Tana a nord-ovest', testo: 'Porta un teschio di cervo e non teme il fuoco. Sorveglia il bottino più ricco.', dopo: { osso: 5, ambra: 5, zanna: 4 } }, re: { nome: 'Re Pallido', gruppo: 'Nemici', indole: 'Dorme finché non lo svegli', dove: 'Altare del Cerchio dei Pallidi', testo: 'Si sveglia di notte se posi i tre idoli sull’altare. Salta, chiama i suoi e fa uscire zanne da terra. Dopo ogni mossa resta senza fiato.', dopo: { zanna: 12, osso: 10, cristallo: 6 } },
  strisciante: { nome: 'Strisciante', gruppo: 'Nemici', indole: 'Cieco, attacca quello che sente', dove: 'Nelle grotte', testo: 'Vive al buio da così tanto che ha perso gli occhi. Se cammini chinato ti passa accanto; se corri o batti sulla roccia ti trova.', dopo: { osso: 2, pelle: 1, zanna: 1 } },
radice: { nome: 'Radice', gruppo: 'Nemici', indole: 'Sfonda i muri', dove: 'Sotto terra, dalla quarta notte', testo: 'Il legno non la ferma. Il fuoco le fa il doppio del male.', dopo: { ramo: 12, rottame: 8, fibra: 8 } },
  lago: { nome: 'Gente del Lago', gruppo: 'Tribù', indole: 'Amichevole', dove: 'Villaggio sulla riva del lago', testo: 'Pescano e barattano in ambra. Se li colpisci, per quel giorno non trattano più.', dopo: { ambra: 2, stoffa: 1 } }, ocra: { nome: 'Popolo dell’Ocra', gruppo: 'Tribù', indole: 'Diffidente', dove: 'Villaggio a ovest', testo: 'Avvertono una volta sola. Sei ambre in dono e il villaggio è aperto anche per te.', dopo: { ambra: 2, corda: 1 } },
};
export type Stagione = 'autunno' | 'inverno' | 'primavera' | 'estate';
export const STAGIONI: Record<Stagione, { nome: string; nota: string }> = { autunno: { nome: 'Autunno', nota: 'Foglie rosse e aria fresca' }, inverno: { nome: 'Inverno', nota: 'Il lago gela, niente bacche: vestiti e accendi fuochi' }, primavera: { nome: 'Primavera', nota: 'Tornano le bacche e gli animali' }, estate: { nome: 'Estate', nota: 'Fa caldo: si beve di più' } };
/** Sedici giorni all'anno: autunno 1-6, inverno 7-10, primavera 11-13, estate 14-16. */
export const stagione = (giorno: number): Stagione => { const g = (giorno - 1) % 16; return g < 6 ? 'autunno' : g < 10 ? 'inverno' : g < 13 ? 'primavera' : 'estate'; };
/** Quanta neve c'è, da 0 a 1: arriva e si scioglie in mezza giornata. */
export const neve = (giorno: number, ora: number) => { const t = ((giorno - 1) % 16) + ((ora - 6 + 24) % 24) / 24, l = (v: number) => Math.min(1, Math.max(0, v)); return l((t - 6) / 0.3) * (1 - l((t - 10) / 0.3)); };
/** Quanto sono verdi le chiome, da 0 a 1. */
export const verde = (giorno: number, ora: number) => { const t = ((giorno - 1) % 16) + ((ora - 6 + 24) % 24) / 24, l = (v: number) => Math.min(1, Math.max(0, v)); return giorno < 10 ? 0 : t < 6 ? 1 - l(t / 0.4) : l((t - 10) / 0.4); };
/** Quello che spacca roccia, cristalli e ghiaccio. */
export const SPACCA = (a: string) => a === 'mazza' || a === 'frantuma' || a === 'piccozza';
