/** Cose, ricette, pezzi e numeri del gioco. Niente grafica qui dentro. */
export type Cosa = 'ramo' | 'pietra' | 'fibra' | 'corda' | 'bacche' | 'erba' | 'carne' | 'arrosto' | 'razione' | 'benda' | 'pelle' | 'osso' | 'rottame' | 'freccia' | 'batteria' | 'valvola' | 'antenna';
export type Attrezzo = 'ascia' | 'mazza' | 'lancia' | 'arco' | 'torcia' | 'progetto';
export type Dote = 'asciaferro' | 'lanciaferro' | 'corazza' | 'zaino' | 'borraccia';
export interface VoceCosa { nome: string; max: number; uso?: string }
export const COSE: Record<Cosa, VoceCosa> = {
  ramo: { nome: 'Rami', max: 80 }, pietra: { nome: 'Pietre', max: 80 }, fibra: { nome: 'Fibre', max: 60 }, corda: { nome: 'Corda', max: 20 },
  bacche: { nome: 'Bacche', max: 20, uso: 'sfamano poco, dissetano un po’' }, erba: { nome: 'Achillea', max: 20, uso: 'serve per le bende' }, carne: { nome: 'Carne cruda', max: 12, uso: 'cuocila sul falò' }, arrosto: { nome: 'Carne arrosto', max: 12, uso: 'sfama molto' }, razione: { nome: 'Razione', max: 8, uso: 'sfama molto' }, benda: { nome: 'Bende', max: 8, uso: 'ridanno vita' },
  pelle: { nome: 'Pelli', max: 20 }, osso: { nome: 'Ossa', max: 30 }, rottame: { nome: 'Rottami', max: 80 }, freccia: { nome: 'Frecce', max: 40 },
  batteria: { nome: 'Batteria', max: 1 }, valvola: { nome: 'Valvola', max: 1 }, antenna: { nome: 'Antenna', max: 1 },
};
export type Costo = Partial<Record<Cosa | 'tronco', number>>;
export const ATTREZZI: Record<Attrezzo, { nome: string; uso: string }> = {
  ascia: { nome: 'Ascia', uso: 'abbatte gli alberi' }, mazza: { nome: 'Mazza', uso: 'spacca i massi, migliora e ripara la base' }, lancia: { nome: 'Lancia', uso: 'tiene lontano chi attacca' }, arco: { nome: 'Arco', uso: 'tieni premuto per tendere' }, torcia: { nome: 'Torcia', uso: 'fa luce, scalda e spaventa' }, progetto: { nome: 'Progetto', uso: 'costruisce la base' },
};
export interface Ricetta { id: string; nome: string; nota: string; costo: Costo; banco?: boolean; da: { cosa: Cosa; n: number } | { attrezzo: Attrezzo } | { dote: Dote } }
export const RICETTE: Ricetta[] = [
  { id: 'corda', nome: 'Corda', nota: 'Tiene insieme quasi tutto', costo: { fibra: 3 }, da: { cosa: 'corda', n: 1 } },
  { id: 'mazza', nome: 'Mazza', nota: 'Spacca i massi e migliora i pezzi della base', costo: { ramo: 3, pietra: 4, corda: 1 }, da: { attrezzo: 'mazza' } },
  { id: 'torcia', nome: 'Torcia', nota: 'Luce, calore e un po’ di rispetto', costo: { ramo: 2, fibra: 4 }, da: { attrezzo: 'torcia' } },
  { id: 'lancia', nome: 'Lancia', nota: 'Colpisce da più lontano dell’ascia', costo: { ramo: 4, pietra: 2, corda: 1 }, da: { attrezzo: 'lancia' } },
  { id: 'arco', nome: 'Arco', nota: 'Per cacciare e per non farli avvicinare', costo: { ramo: 5, corda: 3 }, da: { attrezzo: 'arco' } },
  { id: 'freccia', nome: 'Cinque frecce', nota: 'Quelle che non si spezzano si riprendono', costo: { ramo: 4, pietra: 2 }, da: { cosa: 'freccia', n: 5 } },
  { id: 'benda', nome: 'Benda', nota: 'Ridà 45 di vita', costo: { fibra: 3, erba: 1 }, da: { cosa: 'benda', n: 1 } },
  { id: 'borraccia', nome: 'Borraccia', nota: 'Quattro sorsi da portare con te', costo: { pelle: 2, corda: 1 }, da: { dote: 'borraccia' } },
  { id: 'zaino', nome: 'Zaino grande', nota: 'Raddoppia quello che porti, sei tronchi invece di quattro', costo: { pelle: 4, corda: 4 }, banco: true, da: { dote: 'zaino' } },
  { id: 'asciaferro', nome: 'Ascia di ferro', nota: 'Abbatte in metà dei colpi e ferisce di più', costo: { rottame: 8, ramo: 4, corda: 2 }, banco: true, da: { dote: 'asciaferro' } },
  { id: 'lanciaferro', nome: 'Punta di ferro', nota: 'La lancia ferisce molto di più', costo: { rottame: 6, corda: 2 }, banco: true, da: { dote: 'lanciaferro' } },
  { id: 'corazza', nome: 'Corazza d’osso', nota: 'Ogni colpo ricevuto fa un terzo in meno', costo: { osso: 8, pelle: 3, corda: 2 }, banco: true, da: { dote: 'corazza' } },
];

/** Pezzi della base: si incastrano su una griglia, come mattoncini. */
export type Tipo = 'fondamenta' | 'muro' | 'porta' | 'finestra' | 'parapetto' | 'pavimento' | 'tetto' | 'scale';
export const PEZZI: Record<Tipo, { nome: string; rami: number; tronchi: number; pietre: number; ferro: number; vita: number }> = {
  fondamenta: { nome: 'Fondamenta', rami: 8, tronchi: 3, pietre: 12, ferro: 6, vita: 1.6 }, muro: { nome: 'Muro', rami: 6, tronchi: 2, pietre: 10, ferro: 5, vita: 1 }, porta: { nome: 'Porta', rami: 7, tronchi: 2, pietre: 10, ferro: 5, vita: 0.8 }, finestra: { nome: 'Finestra', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 0.9 },
  parapetto: { nome: 'Parapetto', rami: 4, tronchi: 1, pietre: 5, ferro: 3, vita: 0.7 }, pavimento: { nome: 'Pavimento', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, tetto: { nome: 'Tetto', rami: 6, tronchi: 2, pietre: 8, ferro: 4, vita: 1 }, scale: { nome: 'Scale', rami: 7, tronchi: 2, pietre: 8, ferro: 4, vita: 1 },
};
export const GRADI = ['Rami', 'Tronchi', 'Pietra', 'Ferro'] as const, VITA_GRADO = [60, 300, 700, 1400];
export const vitaPezzo = (t: Tipo, g: number) => Math.round(VITA_GRADO[g] * PEZZI[t].vita);
/** Quanto costa portare un pezzo al grado g (0 = piazzarlo). */
export const costoGrado = (t: Tipo, g: number): Costo => { const p = PEZZI[t]; return g === 0 ? { ramo: p.rami } : g === 1 ? { tronco: p.tronchi } : g === 2 ? { pietra: p.pietre } : { rottame: p.ferro }; };

/** Oggetti che si posano dove si vuole. */
export type Arredo = 'falo' | 'sacco' | 'banco' | 'cassa' | 'catasta' | 'barile' | 'fiaccola' | 'spine' | 'palizzata' | 'radio';
export const ARREDI: Record<Arredo, { nome: string; nota: string; costo: Costo; vita: number; r: number; h: number; solido: boolean }> = {
  falo: { nome: 'Falò', nota: 'Scalda, cuoce, tiene lontani i Pallidi', costo: { ramo: 6, pietra: 5 }, vita: 80, r: 0.6, h: 0.4, solido: false },
  sacco: { nome: 'Sacco a pelo', nota: 'Dormi fino all’alba e torni qui se muori', costo: { fibra: 12 }, vita: 50, r: 0.8, h: 0.25, solido: false },
  banco: { nome: 'Banco da lavoro', nota: 'Per gli attrezzi migliori', costo: { tronco: 2, ramo: 8, pietra: 6 }, vita: 200, r: 0.75, h: 1, solido: true },
  cassa: { nome: 'Cassa', nota: 'Tieni al sicuro quello che non porti', costo: { tronco: 2, ramo: 6 }, vita: 200, r: 0.6, h: 0.55, solido: true },
  catasta: { nome: 'Catasta', nota: 'Tiene 24 tronchi; da qui li prende chi costruisce vicino', costo: { ramo: 4 }, vita: 200, r: 1, h: 0.9, solido: true },
  barile: { nome: 'Raccogli pioggia', nota: 'Acqua da bere senza uscire', costo: { tronco: 2, corda: 2 }, vita: 150, r: 0.55, h: 1, solido: true },
  fiaccola: { nome: 'Fiaccola', nota: 'Luce che resta accesa', costo: { ramo: 2, fibra: 3 }, vita: 40, r: 0.15, h: 1.5, solido: false },
  spine: { nome: 'Spine', nota: 'Feriscono chi ci passa sopra', costo: { ramo: 8 }, vita: 160, r: 0.9, h: 0.5, solido: false },
  palizzata: { nome: 'Palizzata', nota: 'Tre metri di tronchi appuntiti, si aggancia alla vicina', costo: { tronco: 3 }, vita: 420, r: 1.5, h: 3, solido: true },
  radio: { nome: 'Radio', nota: 'Chiama aiuto. Anche loro la sentono', costo: { batteria: 1, valvola: 1, antenna: 1, rottame: 10 }, vita: 300, r: 0.5, h: 0.9, solido: true },
};
export const GIORNO = 600, ALBA = 6, TRAMONTO = 20;
/** Le ore di luce scorrono più piano di quelle di buio. */
export const oreAlSecondo = (ora: number) => (ora >= ALBA && ora < TRAMONTO ? 14 / 400 : 10 / 200);
export const notte = (ora: number) => ora < ALBA - 0.5 || ora >= TRAMONTO + 0.5;
/** Quanti attaccano nella notte n e se arriva una Radice. */
export const assalto = (n: number) => ({ pallidi: n < 2 ? 0 : Math.min(9, 1 + Math.floor((n - 1) * 1.15)), radici: n < 4 ? 0 : n % 2 === 0 ? Math.min(3, Math.floor(n / 4)) : 0 });
