// I trofei di Barrù. Solo dati: il premio si riscuote dal Taccuino.
import { COMBO } from './combo';
import { PAESI, fama } from './fama';
import type { Trophy } from '../game/bestiary';
import type { Profile } from '../game/save';
import { FISH } from '../game/fish';
import { ARMI_BARRU } from './armi';
import { NODI } from './albero';
import { PERSONE } from './gente';
import { BORGHI } from '../game/valle';
import { PRINCIPALI, SECONDARIE } from './storia';

const fatte = (p: Profile, l: { id: string }[]) => l.filter((q) => p.quests[q.id]?.s === 'fatta').length;
const st = (p: Profile, k: string) => p.stat[k] ?? 0;
const T = (id: string, name: string, desc: string, n: number, v: (p: Profile) => number, coins: number, item?: string): Trophy => ({ id, name, desc, check: (p) => [Math.min(n, v(p)), n], coins, ...(item ? { item } : {}) });
export const TROFEI: Trophy[] = [
  T('t-casa', 'Di nuovo in piedi', 'Completa «Tre giorni di silenzio»', 1, (p) => fatte(p, [{ id: 'tre-giorni' }]), 40),
  T('t-capitoli', 'Metà della verità', 'Completa sette missioni principali', 7, (p) => fatte(p, PRINCIPALI), 300),
  T('t-nome', 'Il mio nome è Barrù', 'Finisci la storia', PRINCIPALI.length, (p) => fatte(p, PRINCIPALI), 1500),
  T('t-mano', 'Una mano a tutti', 'Completa tutte le missioni secondarie', SECONDARIE.length, (p) => fatte(p, SECONDARIE), 1000),
  T('t-persone', 'Conosco tutti', 'Parla con ogni abitante della regione', PERSONE.length, (p) => p.conosciuti?.length ?? 0, 600),
  T('t-pietre', 'La valle ricucita', 'Sveglia tutte le pietre del viaggio', BORGHI.length + 1, (p) => p.pietre.length, 400),
  T('t-kill50', 'Attenti al martello', 'Sconfiggi 50 mostri', 50, (p) => Object.values(p.bestiario).reduce((a, n) => a + n, 0), 120),
  T('t-kill400', 'Il più temuto', 'Sconfiggi 400 mostri', 400, (p) => Object.values(p.bestiario).reduce((a, n) => a + n, 0), 700),
  T('t-boss', 'Cinque ombre in meno', 'Sconfiggi i cinque signori della regione', 5, (p) => p.bosses.length, 1200),
  T('t-segni', 'Calligrafo', 'Fai riuscire 100 segni', 100, (p) => st(p, 'segni'), 350),
  T('t-albero', 'Niente da imparare', 'Impara tutto l’albero di Barrù', NODI.length, (p) => p.heroes.barru?.talents?.length ?? 0, 1500),
  T('t-armi10', 'Il muro si riempie', 'Possiedi 10 armi', 10, (p) => p.armi.length, 300),
  T('t-armi', 'L’arsenale di Pietranera', 'Trova tutte le quaranta armi', ARMI_BARRU.length, (p) => p.armi.length, 2500),
  T('t-segrete', 'Fuori dalle mappe', 'Trova le cinque armi segrete', 5, (p) => ARMI_BARRU.filter((a) => a.from.kind === 'segreto' && p.armi.includes(a.id)).length, 900),
  T('t-pesca', 'La Contessa approva', 'Pesca 15 pesci', 15, (p) => Object.values(p.pesca).reduce((a, n) => a + n, 0), 200),
  T('t-pesci', 'Uno per specie', 'Pesca otto specie diverse', 8, (p) => Math.min(FISH.length, Object.values(p.pesca).filter((n) => n > 0).length), 500),
  T('t-gingilli', 'Un tesoro inutile', 'Vendi 25 oggetti ai mercanti', 25, (p) => st(p, 'venduti'), 250),
  T('t-ares', 'Quattro zampe', 'Accarezza Ares dieci volte', 10, (p) => st(p, 'carezze'), 200),
  T('t-carichi', 'Facchino della corona', 'Porta a destinazione 8 carichi', 8, (p) => st(p, 'carichi'), 200),
  T('t-lanci', 'Consegna a domicilio', 'Colpisci 10 mostri lanciando barili o casse', 10, (p) => st(p, 'lanci'), 300),
  T('t-panchine', 'Un momento di pace', 'Siediti a tutti i belvedere', 4, (p) => p.belvedere?.length ?? 0, 250),
  T('t-gigante', 'Aria di montagna', 'Diventa il Gigante dieci volte', 10, (p) => st(p, 'gigante'), 300),
  T('t-combo', 'Frasi intere', 'Scopri tutte le combinazioni di segni', COMBO.length, (p) => p.combo?.length ?? 0, 800),
  T('t-veglie', 'Chi veglia', 'Veglia tre notti di nebbia fino all’alba', 3, (p) => st(p, 'veglie'), 500),
  T('t-tollo', 'Cinque camini', 'Ricostruisci tutta Tollo', 5, (p) => p.tollo?.filter((c) => c.ok).length ?? 0, 900),
  T('t-amato', 'Uno di casa', 'Fatti voler bene davvero in un borgo', 80, (p) => Math.max(0, ...PAESI.map((b) => Math.round(fama(p, b)))), 600),
  T('t-uova', 'Ma cosa ho visto', 'Trova tutte le stranezze della regione', 6, (p) => p.sorprese?.length ?? 0, 777),
];
