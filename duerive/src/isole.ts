// Il viaggio: otto isole, otto capitani. Ognuno ha il suo mazzo, il suo mare e il suo modo di combattere.
import type { IdCarta, IdEroe, IdFigura } from './carte';
import type { Testa } from './ia';
import type { Campo } from './sim';

export interface Isola { nome: string; capitano: string; figura: IdFigura; campo: Campo; motto: string; mazzo: IdCarta[]; eroe: IdEroe; livello: number; testa: Testa; premio?: IdCarta; /** posto sulla mappa, in percento */ x: number; y: number }
const facile: Testa = { ogni: 3, errore: 7, soglia: 5.5, magie: false, suprema: 0.5, eroe: 4.5, sveglio: 5, prove: 0 };
const medio: Testa = { ogni: 3, errore: 8, soglia: 7.5, magie: true, suprema: 1, eroe: 3, sveglio: 2, prove: 2 };
const bravo: Testa = { ogni: 1.5, errore: 4, soglia: 7, magie: true, suprema: 1.5, eroe: 1.5, sveglio: 0, prove: 4 };
const maestro: Testa = { ogni: 0.6, errore: 1.5, soglia: 6, magie: true, suprema: 2, eroe: 0.5, sveglio: -2.5, prove: 8 };

export const ISOLE: Isola[] = [
  { nome: 'Cala Vongola', capitano: 'Mozzo Pippo', figura: 'mozzo', campo: 'isola', motto: 'È il suo primo giorno da capitano. Attacca piano e si distrae spesso.', mazzo: ['scudiero', 'arcieri', 'fungacci', 'cinghiale', 'balestra', 'bombardiere', 'corvi', 'strega'], eroe: 'bruna', livello: 1, testa: facile, premio: 'castoro', x: 24, y: 88 },
  { nome: 'Bosco Fungo', capitano: 'Nonna Porcina', figura: 'fungacci', campo: 'isola', motto: 'Ti sommerge di funghetti. Porta qualcosa che colpisca in area.', mazzo: ['fungacci', 'fungaia', 'arcieri', 'scudiero', 'corvi', 'castoro', 'bombardiere', 'gelo'], eroe: 'vesper', livello: 1, testa: { ...facile, ogni: 2.2, errore: 5, soglia: 5, gusti: { fungacci: 4, fungaia: 5 } }, premio: 'granchio', x: 70, y: 79 },
  { nome: 'Scogli Neri', capitano: 'Corvo Guercio', figura: 'corvi', campo: 'notte', motto: 'Colpisce di notte e dal cielo. Chi guarda solo a terra perde.', mazzo: ['corvi', 'medusa', 'arcieri', 'strega', 'spettro', 'fungacci', 'scudiero', 'gelo'], eroe: 'vesper', livello: 2, testa: { ...medio, prove: 1, gusti: { corvi: 4, spettro: 3, medusa: 1 } }, premio: 'spettro', x: 30, y: 66 },
  { nome: 'Banco della Marea', capitano: 'Donna Scirocco', figura: 'polena', campo: 'marea', motto: 'Aspetta che l’acqua copra i ponticelli, poi ti travolge al centro.', mazzo: ['onda', 'granchio', 'scudiero', 'arcieri', 'balestra', 'strega', 'cinghiale', 'castoro'], eroe: 'bruna', livello: 2, testa: { ...medio, gusti: { granchio: 4, onda: 2 } }, premio: 'onda', x: 74, y: 55 },
  { nome: 'Picco Brina', capitano: 'Gelsomina Gelo', figura: 'vesper', campo: 'neve', motto: 'Congela, cura e logora. Chi ha fretta finisce nel ghiaccio.', mazzo: ['gelo', 'medusa', 'golem', 'arcieri', 'scudiero', 'balestra', 'strega', 'fungacci'], eroe: 'vesper', livello: 3, testa: { ...medio, ogni: 2, errore: 6, gusti: { gelo: 2, medusa: 3, golem: 2 } }, premio: 'medusa', x: 27, y: 43 },
  { nome: 'Cratere Brontolone', capitano: 'Mastro Botto', figura: 'bombardiere', campo: 'notte', motto: 'Per lui ogni problema si risolve con una bomba. I ponti tremano.', mazzo: ['bombardiere', 'meteora', 'golem', 'talpa', 'strega', 'scudiero', 'corvi', 'balestra'], eroe: 'bruna', livello: 4, testa: { ...bravo, gusti: { meteora: 2, bombardiere: 3, golem: 2 } }, premio: 'talpa', x: 71, y: 32 },
  { nome: 'Porto dei Tamburi', capitano: 'Zio Rullo', figura: 'castoro', campo: 'neve', motto: 'Batte il ritmo e carica con i più grossi che ha.', mazzo: ['tamburo', 'golem', 'granchio', 'cinghiale', 'scudiero', 'arcieri', 'medusa', 'meteora'], eroe: 'bruna', livello: 5, testa: { ...bravo, ogni: 1, errore: 3, gusti: { tamburo: 4, golem: 3, granchio: 3 } }, premio: 'tamburo', x: 29, y: 20 },
  { nome: 'Isola del Kraken', capitano: 'L’Ammiraglio', figura: 'capitano', campo: 'marea', motto: 'Nessuno ha mai affondato il suo galeone. Usa tutto, e lo usa bene.', mazzo: ['onda', 'spettro', 'granchio', 'medusa', 'arcieri', 'meteora', 'bombardiere', 'scudiero'], eroe: 'vesper', livello: 6, testa: maestro, x: 70, y: 9 },
];
