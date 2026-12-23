// Oggetti della bisaccia: pozioni, cibi e bevande, con i loro effetti. Solo dati e regole,
// niente grafica: l'inventario è una lista di caselle con pile, come nei giochi di sopravvivenza.
import type { RegionId } from './overworld';
import { GEAR, gearPerks, type GearDef } from './gear';
import { GINGILLI } from '../prima/gingilli';
import { MATS, MAT_KIND_LABEL, MAT_BY_ID } from './materials';

export type ItemKind = 'pozione' | 'cibo' | 'bevanda' | 'equip' | 'arnese' | 'materiale' | 'gingillo';

/** Un piccolo potenziamento a tempo, per tutta la squadra del giocatore. */
export interface Boost {
  id: string;
  name: string;
  t: number;
  max: number;
  color: string;
  atk?: number;
  dr?: number;
  spd?: number;
  rate?: number;
  crit?: number;
  /** vita recuperata ogni secondo (frazione della vita massima) */
  regen?: number;
  /** recupero della resistenza più veloce (+0,5 = +50%) */
  staRegen?: number;
  /** la corsa non consuma resistenza */
  staFree?: boolean;
  /** galoppo più veloce per chi è in sella (+0,1 = +10%) */
  gal?: number;
  /** esperienza (fama) in più dai mostri sconfitti (+0,15 = +15%) */
  xp?: number;
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  desc: string;
  /** quanti ne stanno in una casella */
  stack: number;
  /** valore in monete nelle botteghe */
  price: number;
  rarity: 0 | 1 | 2 | 3;
  /** vita curata all'eroe in campo (frazione della vita massima) */
  heal?: number;
  /** resistenza recuperata (su 100) */
  sta?: number;
  /** fame saziata (su 100) */
  food?: number;
  /** sete tolta (su 100) */
  drink?: number;
  /** rimette in piedi gli eroi caduti della squadra con questa frazione di vita */
  revive?: number;
  boost?: Omit<Boost, 't'>;
  /** pesce crudo: si pesca, si cucina (mangiato così sazia poco) */
  raw?: boolean;
  /** piatto cucinato a casa: non si trova nei bauli né nelle botteghe */
  cooked?: boolean;
  /** pezzo d'equipaggiamento: occupa una casella, si indossa dalla schermata dell'equipaggiamento */
  gear?: GearDef;
  /** arnese da combattimento: si lancia davanti all'eroe */
  lancio?: 'bomba' | 'olio' | 'fumo' | 'tagliola';
  /** verdura dell'orto del villaggio: si coltiva e basta (niente botteghe né bauli) */
  orto?: boolean;
  /** cose delle feste e piatti di stagione: si vendono solo alla festa o alla locanda nella loro stagione */
  festa?: boolean;
  /** specialità di un avamposto: la vende solo il suo mercante */
  locale?: boolean;
}

const b = (id: string, name: string, secs: number, color: string, extra: Partial<Boost>): Omit<Boost, 't'> => ({ id, name, max: secs, color, ...extra });

/** La pozione rossa di sempre resta a parte (tasto della pozione): qui le altre. */
export const ITEMS: ItemDef[] = [
  // ── pozioni ──
  { id: 'pozione', name: 'Pozione di vita', kind: 'pozione', desc: 'La fiala rossa di sempre: cura molto e protegge per un attimo.', stack: 5, price: 45, rarity: 0, heal: 0.45 },
  { id: 'pozione-grande', name: 'Grande pozione di vita', kind: 'pozione', desc: 'Una bottiglia panciuta, densa come sciroppo.', stack: 5, price: 110, rarity: 1, heal: 0.8 },
  { id: 'pozione-forza', name: 'Pozione della forza', kind: 'pozione', desc: 'Sa di ferro e pepe. I muscoli si gonfiano.', stack: 5, price: 90, rarity: 1, boost: b('forza', 'Forza', 60, '#ff6b5c', { atk: 0.25 }) },
  { id: 'pozione-pietra', name: 'Pozione di pietra', kind: 'pozione', desc: 'La pelle diventa dura e grigia come una lapide.', stack: 5, price: 90, rarity: 1, boost: b('pietra', 'Pelle di pietra', 60, '#9fb0c4', { dr: 0.25 }) },
  { id: 'pozione-vento', name: 'Pozione del vento', kind: 'pozione', desc: 'Leggera come una piuma: si corre più veloci.', stack: 5, price: 80, rarity: 1, boost: b('vento', 'Passo di vento', 60, '#9fe7ff', { spd: 0.2 }) },
  { id: 'pozione-furia', name: 'Pozione della furia', kind: 'pozione', desc: 'Il cuore batte forte: colpi a raffica.', stack: 5, price: 100, rarity: 2, boost: b('furia', 'Furia', 45, '#ffb347', { rate: 0.25 }) },
  { id: 'pozione-fiato', name: 'Pozione del fiato', kind: 'pozione', desc: 'Per un po’ si corre senza stancarsi mai.', stack: 5, price: 85, rarity: 1, sta: 100, boost: b('fiato', 'Fiato infinito', 45, '#7dff9a', { staFree: true }) },
  // ── arnesi da combattimento: si lanciano davanti all'eroe ──
  { id: 'bomba', name: 'Bomba di polvere nera', kind: 'arnese', desc: 'Si accende, si lancia, si scappa. Esplode dopo un attimo e stordisce.', stack: 5, price: 40, rarity: 1, lancio: 'bomba' },
  { id: 'olio', name: 'Fiasca d’olio infuocato', kind: 'arnese', desc: 'Si rompe a terra e lascia una pozza di fiamme che brucia i mostri.', stack: 5, price: 35, rarity: 1, lancio: 'olio' },
  { id: 'fumogeno', name: 'Sacchetto di cenere', kind: 'arnese', desc: 'Una nube grigia: i mostri dentro restano storditi e confusi.', stack: 5, price: 30, rarity: 1, lancio: 'fumo' },
  { id: 'tagliola', name: 'Tagliola da caccia', kind: 'arnese', desc: 'Si posa a terra: il primo mostro che ci passa resta inchiodato.', stack: 5, price: 25, rarity: 0, lancio: 'tagliola' },
  { id: 'elisir-fenice', name: 'Elisir della fenice', kind: 'pozione', desc: 'Brucia di luce: rialza gli eroi caduti e cura tutti.', stack: 3, price: 320, rarity: 3, heal: 0.6, revive: 0.5 },
  // ── cibi: saziano e curano un poco; alcuni danno un piccolo aiuto ──
  { id: 'mela', name: 'Mela rossa', kind: 'cibo', desc: 'Croccante e succosa: rimette un po’ di vita.', stack: 10, price: 6, rarity: 0, food: 12, drink: 6, heal: 0.05 },
  { id: 'pane', name: 'Pagnotta', kind: 'cibo', desc: 'Pane nero del forno di Pietranera.', stack: 10, price: 10, rarity: 0, food: 25, heal: 0.08 },
  { id: 'funghi', name: 'Funghi arrosto', kind: 'cibo', desc: 'Raccolti nel bosco, cotti sulla brace.', stack: 10, price: 9, rarity: 0, food: 18, heal: 0.06 },
  { id: 'formaggio', name: 'Formaggio stagionato', kind: 'cibo', desc: 'Pizzica la lingua e aguzza lo sguardo.', stack: 10, price: 18, rarity: 1, food: 20, heal: 0.06, boost: b('formaggio', 'Occhio fino', 60, '#c77dff', { crit: 0.05 }) },
  { id: 'pesce', name: 'Pesce affumicato', kind: 'cibo', desc: 'Pescato nel Lago Nero.', stack: 10, price: 20, rarity: 1, food: 30, heal: 0.12, boost: b('pesce', 'Mani svelte', 60, '#ffb347', { rate: 0.08 }) },
  { id: 'torta', name: 'Torta di miele', kind: 'cibo', desc: 'Dolcissima: mette le ali ai piedi.', stack: 10, price: 24, rarity: 1, food: 30, heal: 0.1, boost: b('torta', 'Zucchero', 60, '#9fe7ff', { spd: 0.1 }) },
  { id: 'carne', name: 'Cosciotto arrosto', kind: 'cibo', desc: 'Grondante di grasso: si combatte meglio a pancia piena.', stack: 10, price: 30, rarity: 2, food: 40, heal: 0.15, boost: b('carne', 'Pancia piena', 90, '#ff6b5c', { atk: 0.1 }) },
  { id: 'stufato', name: 'Stufato del cacciatore', kind: 'cibo', desc: 'Caldo e denso: rimette in sesto piano piano.', stack: 10, price: 36, rarity: 2, food: 55, heal: 0.2, boost: b('stufato', 'Calore', 30, '#ff8a5c', { regen: 0.01 }) },
  // ── bevande: ridanno fiato; alcune danno un piccolo aiuto ──
  { id: 'acqua', name: 'Borraccia d’acqua', kind: 'bevanda', desc: 'Fresca di fonte.', stack: 10, price: 4, rarity: 0, drink: 45 },
  { id: 'latte', name: 'Latte di capra', kind: 'bevanda', desc: 'Fresco: ridà un po’ di vita.', stack: 10, price: 8, rarity: 0, drink: 30, food: 8 },
  { id: 'sidro', name: 'Boccale di sidro', kind: 'bevanda', desc: 'Frizzante e un po’ forte.', stack: 10, price: 14, rarity: 1, drink: 30, sta: 20, boost: b('sidro', 'Coraggio', 60, '#ffb347', { atk: 0.06 }) },
  { id: 'tisana', name: 'Tisana di menta', kind: 'bevanda', desc: 'Il respiro torna lungo e regolare.', stack: 10, price: 16, rarity: 1, drink: 35, sta: 30, boost: b('tisana', 'Respiro calmo', 90, '#7dff9a', { staRegen: 0.5 }) },
  { id: 'vino', name: 'Vino rosso', kind: 'bevanda', desc: 'Di una vigna dimenticata.', stack: 10, price: 18, rarity: 1, drink: 20, boost: b('vino', 'Brio', 60, '#c77dff', { crit: 0.06 }) },
  { id: 'idromele', name: 'Idromele dei nani', kind: 'bevanda', desc: 'Scalda le ossa come un’armatura.', stack: 10, price: 26, rarity: 2, drink: 30, sta: 25, boost: b('idromele', 'Scorza dura', 90, '#9fb0c4', { dr: 0.08 }) },
  // ── pesci crudi: si pescano nei laghi e nei fiumi, si cucinano a casa ──
  { id: 'trota', name: 'Trota di torrente', kind: 'cibo', raw: true, desc: 'Guizza nei fiumi dei prati e del bosco. Meglio cotta.', stack: 10, price: 12, rarity: 0, food: 8, heal: 0.03 },
  { id: 'carpa', name: 'Carpa', kind: 'cibo', raw: true, desc: 'Grassa e pigra, vive negli stagni.', stack: 10, price: 10, rarity: 0, food: 8, heal: 0.03 },
  { id: 'luccio', name: 'Luccio dentato', kind: 'cibo', raw: true, desc: 'Il re del Lago Nero: morde anche fuori dall’acqua.', stack: 10, price: 30, rarity: 1, food: 10, heal: 0.04 },
  { id: 'anguilla', name: 'Anguilla di palude', kind: 'cibo', raw: true, desc: 'Viscida e scura come l’acqua da cui esce.', stack: 10, price: 22, rarity: 1, food: 9, heal: 0.03 },
  { id: 'pesce-oasi', name: 'Pesce dell’oasi', kind: 'cibo', raw: true, desc: 'Scaglie color sabbia, carne dolcissima.', stack: 10, price: 28, rarity: 1, food: 9, heal: 0.04 },
  { id: 'salmone-brina', name: 'Salmone di brina', kind: 'cibo', raw: true, desc: 'Pescato sotto il ghiaccio: freddo come una lama.', stack: 10, price: 34, rarity: 2, food: 10, heal: 0.04 },
  { id: 'pesce-lanterna', name: 'Pesce lanterna', kind: 'cibo', raw: true, desc: 'Brilla nelle pozze della selva. Anche nella pancia.', stack: 10, price: 34, rarity: 2, food: 9, heal: 0.04 },
  { id: 'carpa-dorata', name: 'Carpa dorata', kind: 'cibo', raw: true, desc: 'Leggendaria: dicono porti fortuna a chi la mangia.', stack: 5, price: 160, rarity: 3, food: 12, heal: 0.06 },
  { id: 'persico', name: 'Persico reale', kind: 'cibo', raw: true, desc: 'Righe verdi e pinne arancio: il primo pesce di ogni bambino del villaggio.', stack: 10, price: 9, rarity: 0, food: 7, heal: 0.03 },
  { id: 'pesce-gatto', name: 'Pesce gatto', kind: 'cibo', raw: true, desc: 'Baffi lunghi e muso piatto: fruga nel fango della palude.', stack: 10, price: 14, rarity: 0, food: 9, heal: 0.03 },
  { id: 'pesce-brace', name: 'Pesce di brace', kind: 'cibo', raw: true, desc: 'Vive nelle pozze bollenti dei picchi: si cuoce da solo, quasi.', stack: 10, price: 32, rarity: 1, food: 10, heal: 0.05 },
  { id: 'storione', name: 'Storione corazzato', kind: 'cibo', raw: true, desc: 'Antico come le montagne, con placche d’osso sul dorso.', stack: 5, price: 60, rarity: 2, food: 14, heal: 0.06 },
  { id: 'pesce-spettro', name: 'Pesce spettro', kind: 'cibo', raw: true, desc: 'Si vede attraverso. Nuota negli stagni dove riposano i re.', stack: 5, price: 58, rarity: 2, food: 9, heal: 0.05 },
  { id: 'luccio-antico', name: 'Luccio antico', kind: 'cibo', raw: true, desc: 'Leggendario: dicono abbia ingoiato una barca intera, con il pescatore.', stack: 3, price: 220, rarity: 3, food: 16, heal: 0.08 },
  { id: 'sgombro', name: 'Sgombro', kind: 'cibo', raw: true, desc: 'Righe blu come le onde: corre al largo in banchi fitti.', stack: 10, price: 16, rarity: 0, food: 8, heal: 0.03 },
  { id: 'dentice', name: 'Dentice rosa', kind: 'cibo', raw: true, desc: 'Muso da brontolone, carne da festa. Non viene mai a riva.', stack: 10, price: 34, rarity: 1, food: 10, heal: 0.05 },
  { id: 'pesce-vela', name: 'Pesce vela', kind: 'cibo', raw: true, desc: 'La pinna sul dorso è grande come un lenzuolo. Tira come un cavallo.', stack: 5, price: 72, rarity: 2, food: 14, heal: 0.07 },
  { id: 're-abissi', name: 'Re degli abissi', kind: 'cibo', raw: true, desc: 'Sale dal fondo una volta ogni mille lune, e brilla come se si fosse portato dietro le stelle.', stack: 3, price: 380, rarity: 3, food: 20, heal: 0.12 },
  { id: 'pesce-drago', name: 'Pesce drago', kind: 'cibo', raw: true, desc: 'Squame rosse e oro, sbuffa vapore: pochissimi l’hanno visto davvero.', stack: 3, price: 320, rarity: 3, food: 18, heal: 0.1 },
  // ── piatti di casa: si cucinano ai fornelli, saziano tanto e danno aiuti più forti ──
  { id: 'trota-brace', name: 'Trota alla brace', kind: 'cibo', cooked: true, desc: 'Pelle croccante, limone e rosmarino.', stack: 10, price: 40, rarity: 1, food: 35, heal: 0.2, boost: b('trota-brace', 'Passo leggero', 150, '#9fe7ff', { spd: 0.12 }) },
  { id: 'spiedini', name: 'Spiedini di carpa', kind: 'cibo', cooked: true, desc: 'Infilzati e girati sul fuoco: si mangiano correndo.', stack: 10, price: 45, rarity: 1, food: 40, heal: 0.2, boost: b('spiedini', 'Mani rapide', 150, '#ffb347', { rate: 0.14 }) },
  { id: 'zuppa-pesce', name: 'Zuppa di pesce', kind: 'cibo', cooked: true, desc: 'Densa e fumante: rimette in piedi un esercito.', stack: 10, price: 60, rarity: 2, food: 55, drink: 15, heal: 0.3, boost: b('zuppa-pesce', 'Pancia calda', 120, '#ff8a5c', { regen: 0.012 }) },
  { id: 'anguilla-fumo', name: 'Anguilla affumicata', kind: 'cibo', cooked: true, desc: 'Affumicata nel camino: la pelle si fa dura.', stack: 10, price: 55, rarity: 2, food: 40, heal: 0.2, boost: b('anguilla-fumo', 'Pelle di cuoio', 180, '#9fb0c4', { dr: 0.14 }) },
  { id: 'luccio-erbe', name: 'Luccio alle erbe', kind: 'cibo', cooked: true, desc: 'Funghi del bosco e il re del lago: un piatto da guerrieri.', stack: 10, price: 70, rarity: 2, food: 50, heal: 0.25, boost: b('luccio-erbe', 'Zanne del lago', 180, '#ff6b5c', { atk: 0.18 }) },
  { id: 'tajine-oasi', name: 'Pesce dell’oasi in umido', kind: 'cibo', cooked: true, desc: 'Spezie del deserto e pane per la scarpetta.', stack: 10, price: 70, rarity: 2, food: 55, heal: 0.25, boost: b('tajine-oasi', 'Spezie', 180, '#ffd166', { atk: 0.1, spd: 0.1 }) },
  { id: 'salmone-latte', name: 'Salmone al latte', kind: 'cibo', cooked: true, desc: 'Cremoso e freddo come i ghiacci da cui viene.', stack: 10, price: 80, rarity: 3, food: 55, heal: 0.3, boost: b('salmone-latte', 'Sangue freddo', 180, '#c77dff', { crit: 0.1, dr: 0.08 }) },
  { id: 'lanterna-fritta', name: 'Pesce lanterna fritto', kind: 'cibo', cooked: true, desc: 'Brilla ancora nel piatto. E poi dentro di te.', stack: 10, price: 80, rarity: 3, food: 45, heal: 0.25, boost: b('lanterna-fritta', 'Luce interiore', 150, '#d6ff7a', { crit: 0.08, regen: 0.01 }) },
  { id: 'piatto-reale', name: 'Banchetto della carpa d’oro', kind: 'cibo', cooked: true, desc: 'Un piatto da re: vino rosso, oro e fortuna.', stack: 5, price: 300, rarity: 3, food: 80, drink: 20, heal: 0.6, boost: b('piatto-reale', 'Banchetto reale', 240, '#ffd23f', { atk: 0.2, dr: 0.15, regen: 0.012 }) },
  { id: 'infuso', name: 'Infuso di bacche', kind: 'bevanda', desc: 'Amaro e potente: sveglia anche i morti.', stack: 10, price: 30, rarity: 2, drink: 25, sta: 100, boost: b('infuso', 'Gambe svelte', 45, '#9fe7ff', { spd: 0.08 }) },
  // ── ingredienti da cucina: si comprano alla locanda, si mangiano anche così (ma rendono poco) ──
  { id: 'uova', name: 'Uova di gallina', kind: 'cibo', desc: 'Fresche di pollaio. Crude non sono un granché.', stack: 10, price: 6, rarity: 0, food: 6, heal: 0.02 },
  { id: 'farina', name: 'Sacchetto di farina', kind: 'cibo', desc: 'Macinata al mulino del Vespro: serve per impastare.', stack: 10, price: 7, rarity: 0, food: 3 },
  { id: 'erbe', name: 'Erbe aromatiche', kind: 'cibo', desc: 'Rosmarino, salvia e timo legati con lo spago.', stack: 10, price: 5, rarity: 0, food: 2, heal: 0.02 },
  { id: 'cipolla', name: 'Cipolla rossa', kind: 'cibo', desc: 'Fa piangere i cuochi e sorridere i commensali.', stack: 10, price: 4, rarity: 0, food: 5 },
  { id: 'miele', name: 'Vasetto di miele', kind: 'cibo', desc: 'Miele scuro di castagno, denso e profumato.', stack: 10, price: 14, rarity: 0, food: 10, sta: 10 },
  { id: 'spezie', name: 'Spezie d’oriente', kind: 'cibo', desc: 'Pepe, cannella e chiodi di garofano portati dalla carovana.', stack: 10, price: 22, rarity: 1, food: 1 },
  // ── dall'orto del villaggio (orto.ts): si coltivano, si cucinano, si consegnano alla bacheca ──
  { id: 'carota', name: 'Carota', kind: 'cibo', orto: true, desc: 'Croccante e dolce, con ancora un po’ di terra addosso.', stack: 10, price: 6, rarity: 0, food: 8, heal: 0.02 },
  { id: 'pomodoro', name: 'Pomodoro', kind: 'cibo', orto: true, desc: 'Rosso, caldo di sole: scoppia al primo morso.', stack: 10, price: 7, rarity: 0, food: 7, drink: 8 },
  { id: 'fragole', name: 'Fragole', kind: 'cibo', orto: true, desc: 'Piccole e profumate. Dal cestino ne mancano sempre un paio.', stack: 10, price: 8, rarity: 0, food: 6, drink: 5, sta: 8 },
  { id: 'cavolo', name: 'Cavolo nero', kind: 'cibo', orto: true, desc: 'Il gelo lo rende più dolce: l’unico che ride d’inverno.', stack: 10, price: 9, rarity: 0, food: 9, heal: 0.03 },
  { id: 'zucca', name: 'Zucca', kind: 'cibo', orto: true, desc: 'Pesante come un elmo e dolce come il miele.', stack: 10, price: 16, rarity: 1, food: 14, heal: 0.04 },
  { id: 'insalata-orto', name: 'Insalata dell’orto', kind: 'cibo', cooked: true, desc: 'Tutto quello che c’era nel letto stamattina: leggera, si corre meglio.', stack: 10, price: 28, rarity: 1, food: 28, drink: 12, heal: 0.14, boost: b('insalata-orto', 'Gambe leggere', 160, '#a8f070', { spd: 0.1, staRegen: 0.3 }) },
  { id: 'minestrone', name: 'Minestrone di Ortensia', kind: 'cibo', cooked: true, desc: 'Il cucchiaio ci sta in piedi da solo: rimette in sesto anche i becchini.', stack: 10, price: 44, rarity: 1, food: 55, drink: 25, heal: 0.25, boost: b('minestrone', 'Pancia piena', 200, '#ffb060', { regen: 0.012, dr: 0.06 }) },
  { id: 'pasta-pomodoro', name: 'Pasta al pomodoro', kind: 'cibo', cooked: true, desc: 'Farina, pomodori ed erbe: la semplicità che vince le guerre.', stack: 10, price: 42, rarity: 1, food: 50, heal: 0.2, boost: b('pasta-pomodoro', 'Buonumore', 180, '#ff7a5a', { atk: 0.12, rate: 0.06 }) },
  { id: 'vellutata-zucca', name: 'Vellutata di zucca', kind: 'cibo', cooked: true, desc: 'Liscia, arancione, fumante: scalda fino alle dita dei piedi.', stack: 10, price: 58, rarity: 2, food: 45, drink: 20, heal: 0.25, boost: b('vellutata-zucca', 'Calore d’autunno', 200, '#ffb04a', { dr: 0.14, regen: 0.006 }) },
  { id: 'crostata-fragole', name: 'Crostata di fragole', kind: 'cibo', cooked: true, desc: 'Berta dice che è migliore la sua. Berta mente.', stack: 10, price: 52, rarity: 2, food: 35, heal: 0.18, boost: b('crostata-fragole', 'Dolce memoria', 240, '#ff8aa0', { xp: 0.15, crit: 0.03 }) },
  // ── piatti nuovi della cucina ──
  { id: 'frittata', name: 'Frittata alle erbe', kind: 'cibo', cooked: true, desc: 'Gonfia e verde di erbe: leggera, si corre meglio.', stack: 10, price: 30, rarity: 1, food: 30, heal: 0.15, boost: b('frittata', 'Fiato lungo', 150, '#a8f070', { spd: 0.08, staRegen: 0.4 }) },
  { id: 'focaccia', name: 'Focaccia al rosmarino', kind: 'cibo', cooked: true, desc: 'Croccante sotto, morbida sopra: rimette in sesto piano piano.', stack: 10, price: 26, rarity: 1, food: 30, heal: 0.12, boost: b('focaccia', 'Forno caldo', 120, '#ffcf6a', { regen: 0.008 }) },
  { id: 'frittelle', name: 'Frittelle di miele', kind: 'cibo', cooked: true, desc: 'Dorate e appiccicose: le dita volano.', stack: 10, price: 38, rarity: 1, food: 30, heal: 0.12, boost: b('frittelle', 'Dita svelte', 150, '#ffb347', { rate: 0.12, spd: 0.05 }) },
  { id: 'zuppa-cipolle', name: 'Zuppa di cipolle', kind: 'cibo', cooked: true, desc: 'Pane abbrustolito e cipolle stufate: scalda come una corazza.', stack: 10, price: 34, rarity: 1, food: 45, drink: 15, heal: 0.18, boost: b('zuppa-cipolle', 'Scorza calda', 180, '#c8a070', { dr: 0.12, regen: 0.005 }) },
  { id: 'arrosto-spezie', name: 'Arrosto speziato', kind: 'cibo', cooked: true, desc: 'Cosciotto alle spezie d’oriente: brucia in bocca e nel braccio.', stack: 10, price: 75, rarity: 2, food: 55, heal: 0.25, boost: b('arrosto-spezie', 'Fuoco nelle vene', 180, '#ff5a3c', { atk: 0.2, crit: 0.05 }) },
  { id: 'pesce-glassato', name: 'Pesce glassato al miele', kind: 'cibo', cooked: true, desc: 'Dolce e salato: dicono renda più svegli, e più famosi.', stack: 10, price: 55, rarity: 2, food: 40, heal: 0.2, boost: b('pesce-glassato', 'Mente sveglia', 240, '#9fe7ff', { xp: 0.15 }) },
  { id: 'crostata', name: 'Crostata di mele', kind: 'cibo', cooked: true, desc: 'La ricetta di nonna Berta: chi la mangia racconta grandi imprese.', stack: 10, price: 60, rarity: 2, food: 40, heal: 0.18, boost: b('crostata', 'Gloria', 240, '#ffd166', { xp: 0.2, spd: 0.05 }) },
  { id: 'polenta', name: 'Polenta e funghi', kind: 'cibo', cooked: true, desc: 'Gialla e fumante sul tagliere: piedi piantati a terra.', stack: 10, price: 40, rarity: 1, food: 50, heal: 0.2, boost: b('polenta', 'Piedi saldi', 180, '#e8c84a', { dr: 0.1, atk: 0.06 }) },
  { id: 'brodo-erbe', name: 'Brodo del viandante', kind: 'bevanda', cooked: true, desc: 'Erbe bollite a lungo: ridà il fiato dopo ogni corsa.', stack: 10, price: 28, rarity: 1, drink: 40, food: 10, sta: 50, boost: b('brodo-erbe', 'Passo del viandante', 180, '#7dff9a', { staRegen: 0.7 }) },
  { id: 'vin-brule', name: 'Vin brulé', kind: 'bevanda', cooked: true, desc: 'Vino caldo con miele e spezie: l’occhio si fa fino e la mano rapida.', stack: 10, price: 65, rarity: 2, drink: 35, sta: 30, boost: b('vin-brule', 'Calore speziato', 180, '#d0406a', { crit: 0.1, rate: 0.08 }) },
  { id: 'spezzatino', name: 'Spezzatino del mercenario', kind: 'cibo', cooked: true, desc: 'Lo cucinava Brunilde nelle campagne d’inverno: forza, pelle dura e gloria.', stack: 10, price: 90, rarity: 2, food: 60, heal: 0.3, boost: b('spezzatino', 'Mercenario', 210, '#c0392b', { atk: 0.14, dr: 0.1, xp: 0.1 }) },
  { id: 'storione-erbe', name: 'Storione alle erbe', kind: 'cibo', cooked: true, desc: 'Carne soda come la sua corazza: niente ti scalfisce.', stack: 10, price: 95, rarity: 2, food: 55, heal: 0.3, boost: b('storione-erbe', 'Corazza d’osso', 210, '#8a9ab0', { dr: 0.2 }) },
  { id: 'brace-piccante', name: 'Pesce di brace piccante', kind: 'cibo', cooked: true, desc: 'Già caldo di suo, con le spezie diventa un incendio.', stack: 10, price: 70, rarity: 2, food: 45, heal: 0.22, boost: b('brace-piccante', 'Lingua di fuoco', 180, '#ff7a2c', { atk: 0.15, rate: 0.1 }) },
  { id: 'persico-fritto', name: 'Persico fritto', kind: 'cibo', cooked: true, desc: 'Filetti dorati come si fanno alla sagra del villaggio.', stack: 10, price: 32, rarity: 1, food: 35, heal: 0.15, boost: b('persico-fritto', 'Sagra', 150, '#ffe08a', { rate: 0.1, spd: 0.06 }) },
  { id: 'drago-fiammeggiante', name: 'Pesce drago fiammeggiante', kind: 'cibo', cooked: true, desc: 'Fuma ancora nel piatto. Chi lo mangia diventa leggenda.', stack: 5, price: 420, rarity: 3, food: 70, heal: 0.5, boost: b('drago-fiammeggiante', 'Cuore di drago', 300, '#ff3d2e', { atk: 0.25, crit: 0.1, xp: 0.25 }) },
  // ── feste del villaggio e piatti di stagione ──
  { id: 'frittelle-fiori', name: 'Frittelle di sambuco', kind: 'cibo', festa: true, desc: 'Fiori fritti nella pastella, solo alla Festa del Disgelo.', stack: 10, price: 22, rarity: 1, food: 25, heal: 0.12, boost: b('frittelle-fiori', 'Primavera', 120, '#ffb8d8', { spd: 0.08, staRegen: 0.3 }) },
  { id: 'sciroppo-sambuco', name: 'Sciroppo di sambuco', kind: 'bevanda', festa: true, desc: 'Dolce e fresco come un mattino di aprile.', stack: 10, price: 16, rarity: 1, drink: 40, sta: 30 },
  { id: 'ghirlanda-fiori', name: 'Ghirlanda del Disgelo', kind: 'pozione', festa: true, desc: 'Intrecciata in piazza: il suo profumo rimette in forze piano piano.', stack: 5, price: 60, rarity: 2, boost: b('ghirlanda-fiori', 'Profumo di fiori', 180, '#ff9ad0', { regen: 0.01 }) },
  { id: 'lanterna-carta', name: 'Lanterna di carta', kind: 'pozione', festa: true, desc: 'Si lascia volare con un desiderio: e il desiderio aguzza lo sguardo.', stack: 5, price: 55, rarity: 2, boost: b('lanterna-carta', 'Desiderio', 180, '#ffb84a', { crit: 0.08 }) },
  { id: 'gelato-more', name: 'Gelato di more', kind: 'cibo', festa: true, desc: 'Fatto con la neve dei ghiacci e le more del bosco.', stack: 10, price: 18, rarity: 1, food: 15, drink: 15, heal: 0.08, boost: b('gelato-more', 'Fresco', 90, '#c77dff', { rate: 0.06 }) },
  { id: 'limonata', name: 'Limonata', kind: 'bevanda', festa: true, desc: 'Aspra e gelata: rimette in forze.', stack: 10, price: 10, rarity: 0, drink: 55 },
  { id: 'caldarroste', name: 'Caldarroste', kind: 'cibo', festa: true, desc: 'Castagne bollenti in un cartoccio di giornale.', stack: 10, price: 14, rarity: 1, food: 22, heal: 0.08, boost: b('caldarroste', 'Mani calde', 90, '#ff9a4a', { dr: 0.05 }) },
  { id: 'torta-zucca', name: 'Torta di zucca', kind: 'cibo', festa: true, desc: 'Cannella, miele e la zucca più grossa del raccolto.', stack: 10, price: 30, rarity: 2, food: 40, heal: 0.18, boost: b('torta-zucca', 'Raccolto', 150, '#ffa040', { atk: 0.1, regen: 0.006 }) },
  { id: 'sidro-nuovo', name: 'Sidro nuovo', kind: 'bevanda', festa: true, desc: 'Il primo sidro dell’anno, torbido e frizzante.', stack: 10, price: 18, rarity: 1, drink: 35, sta: 30, boost: b('sidro-nuovo', 'Allegria', 90, '#ffd166', { atk: 0.08 }) },
  { id: 'dolcetti-ossa', name: 'Dolcetti a forma d’osso', kind: 'cibo', festa: true, desc: 'Biscotti di mandorla della Notte delle Zucche: croccano come ossa vere.', stack: 10, price: 16, rarity: 1, food: 18, heal: 0.08, boost: b('dolcetti-ossa', 'Brivido', 120, '#ff7a1a', { crit: 0.05, spd: 0.05 }) },
  { id: 'zucca-intagliata', name: 'Zucca intagliata', kind: 'pozione', festa: true, desc: 'Ghigna nel buio: i mostri ci pensano due volte prima di colpire.', stack: 3, price: 70, rarity: 2, boost: b('zucca-intagliata', 'Ghigno di zucca', 150, '#ff7a1a', { dr: 0.15 }) },
  { id: 'cioccolata-calda', name: 'Cioccolata calda', kind: 'bevanda', festa: true, desc: 'Densa da starci in piedi il cucchiaio.', stack: 10, price: 20, rarity: 1, drink: 30, food: 10, heal: 0.08, boost: b('cioccolata-calda', 'Calduccio', 120, '#a0603a', { staRegen: 0.4 }) },
  { id: 'pan-speziato', name: 'Pan speziato', kind: 'cibo', festa: true, desc: 'Miele, zenzero e chiodi di garofano: profuma di camino acceso, solo alla Notte del Ceppo.', stack: 10, price: 24, rarity: 1, food: 30, heal: 0.14, boost: b('pan-speziato', 'Calore del ceppo', 150, '#8fd8ff', { dr: 0.06, staRegen: 0.25 }) },
  { id: 'frittata-asparagi', name: 'Frittata di asparagi', kind: 'cibo', festa: true, desc: 'Piatto di primavera della locanda: asparagi selvatici del bosco.', stack: 10, price: 20, rarity: 1, food: 30, heal: 0.12, boost: b('frittata-asparagi', 'Germoglio', 90, '#9fe07a', { regen: 0.005 }) },
  { id: 'anguria', name: 'Fetta d’anguria', kind: 'cibo', festa: true, desc: 'Piatto d’estate della locanda: rimette in forze.', stack: 10, price: 12, rarity: 0, food: 15, drink: 35, heal: 0.06 },
  { id: 'zuppa-castagne', name: 'Zuppa di castagne', kind: 'cibo', festa: true, desc: 'Piatto d’autunno della locanda: densa e dolce.', stack: 10, price: 26, rarity: 1, food: 45, heal: 0.15, boost: b('zuppa-castagne', 'Pancia d’autunno', 120, '#c08040', { dr: 0.06 }) },
  { id: 'vin-brule-festa', name: 'Vin brulé della locanda', kind: 'bevanda', festa: true, desc: 'Piatto d’inverno della locanda: vino caldo con chiodi di garofano.', stack: 10, price: 22, rarity: 1, drink: 30, sta: 25, boost: b('vin-brule', 'Caldo dentro', 120, '#c04050', { atk: 0.06, dr: 0.04 }) },
  // ── specialità degli avamposti: ognuna si trova solo nel suo (niente bauli, niente botteghe) ──
  { id: 'focaccia-spighe', name: 'Focaccia delle Spighe', kind: 'cibo', locale: true, desc: 'Croccante sopra, morbida sotto, con le spighe intrecciate da Nunzia.', stack: 10, price: 26, rarity: 1, food: 38, heal: 0.1, boost: b('focaccia-spighe', 'Forza del grano', 90, '#ffd76a', { atk: 0.08 }) },
  { id: 'castagne-tronco', name: 'Castagne nel tronco', kind: 'cibo', locale: true, desc: 'Arrostite dentro un ceppo cavo: sanno di fumo e di bosco.', stack: 10, price: 24, rarity: 1, food: 28, heal: 0.08, boost: b('castagne-tronco', 'Occhio di vedetta', 90, '#a8c060', { crit: 0.06 }) },
  { id: 'infuso-giunco', name: 'Infuso di giunco', kind: 'bevanda', locale: true, desc: 'Verde, amaro, utile. Fiorenza non promette altro.', stack: 10, price: 24, rarity: 1, drink: 45, boost: b('infuso-giunco', 'Pelle di palude', 100, '#9fbf6a', { dr: 0.08 }) },
  { id: 'pane-veglia', name: 'Pane della veglia', kind: 'cibo', locale: true, desc: 'Si mangia in silenzio, e le ferite si chiudono piano.', stack: 10, price: 30, rarity: 1, food: 30, heal: 0.08, boost: b('pane-veglia', 'Quiete', 35, '#e8dcff', { regen: 0.01 }) },
  { id: 'peperone-brace', name: 'Peperone ripieno di brace', kind: 'cibo', locale: true, desc: 'Non è brace davvero. Quasi.', stack: 10, price: 32, rarity: 2, food: 30, heal: 0.1, boost: b('peperone-brace', 'Lingua di fuoco', 90, '#ff7a2a', { atk: 0.1 }) },
  { id: 'datteri-oasi', name: 'Datteri dell’oasi', kind: 'cibo', locale: true, desc: 'Dolci come un pomeriggio all’ombra.', stack: 10, price: 26, rarity: 1, food: 20, sta: 40, boost: b('datteri-oasi', 'Passo di carovana', 100, '#ffd080', { staRegen: 0.5 }) },
  { id: 'zuppa-focolare', name: 'Zuppa del focolare', kind: 'cibo', locale: true, desc: 'Bolle da prima che arrivasse Gunnar. Nessuno sa chi l’abbia cominciata.', stack: 10, price: 36, rarity: 2, food: 50, drink: 15, heal: 0.18, boost: b('zuppa-focolare', 'Ossa calde', 100, '#bfe0f0', { dr: 0.08 }) },
  { id: 'spiedo-viola', name: 'Spiedo di funghi viola', kind: 'cibo', locale: true, desc: 'Per un po’ si vede tutto un po’ viola, e tutto un po’ più lento.', stack: 10, price: 34, rarity: 2, food: 26, heal: 0.1, boost: b('spiedo-viola', 'Mano viola', 80, '#d08aff', { rate: 0.08 }) },
  { id: 'fritto-molo', name: 'Fritto del molo', kind: 'cibo', locale: true, desc: 'Nel cartoccio, col limone. I gabbiani fanno la fila.', stack: 10, price: 28, rarity: 1, food: 34, heal: 0.12, boost: b('fritto-molo', 'Vento in poppa', 90, '#6ad0e8', { spd: 0.09 }) },
  { id: 'zuppa-radici', name: 'Zuppa di radici', kind: 'cibo', locale: true, desc: 'La stessa di ieri, e di vent’anni fa. Chi la finisce torna a raccontarlo.', stack: 10, price: 28, rarity: 1, food: 48, heal: 0.12, boost: b('zuppa-radici', 'Storie del valico', 120, '#f0c890', { xp: 0.1 }) },
  { id: 'te-guado', name: 'Tè del guado', kind: 'bevanda', locale: true, desc: 'Menta d’acqua e un sassolino caldo sul fondo.', stack: 10, price: 24, rarity: 1, drink: 42, sta: 30, boost: b('te-guado', 'Piede leggero', 100, '#7ff0d0', { spd: 0.05, staRegen: 0.25 }) },
  { id: 'frittelle-ceppo', name: 'Frittelle del ceppo', kind: 'cibo', locale: true, desc: 'Mele e miele, fritte su un ceppo che fa da tavolo.', stack: 10, price: 28, rarity: 1, food: 32, heal: 0.1, boost: b('frittelle-ceppo', 'Lena da boscaiolo', 90, '#e8b070', { atk: 0.05, crit: 0.03 }) },
  { id: 'biada', name: 'Biada d’avena', kind: 'cibo', locale: true, desc: 'La tua cavalcatura ringrazia al galoppo. A te resta l’avena fra i denti.', stack: 10, price: 28, rarity: 1, food: 4, boost: b('biada', 'Bestia sazia', 180, '#e8c45a', { gal: 0.12 }) },
];

// i pezzi d'equipaggiamento sono oggetti come gli altri: uno per casella, unici
const GEAR_RARITY = { comune: 0, rara: 1, epica: 2, leggendaria: 3 } as const;
for (const g of GEAR) ITEMS.push({ id: g.id, name: g.name, kind: 'equip', desc: g.lore, stack: 1, price: [80, 180, 360, 700][GEAR_RARITY[g.rarity]], rarity: GEAR_RARITY[g.rarity], gear: g });

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
// i materiali della forgia hanno nome, icona e scheda come gli oggetti, ma stanno nella loro sacca
// (non in ITEMS: così non finiscono nelle botteghe, nei bauli di cibo o tra i premi a caso)
for (const m of MATS) ITEM_BY_ID[m.id] = { id: m.id, name: m.name, kind: 'materiale', desc: m.desc, stack: 999, price: [0, 8, 20, 45, 160][m.tier], rarity: Math.min(3, m.tier - 1) as 0 | 1 | 2 | 3 };
// qui non si ha fame né sete: quello che saziava rimette vita
for (const i of Object.values(ITEM_BY_ID)) {
  const n = (i.food ?? 0) + (i.drink ?? 0);
  if (n) i.heal = Math.max(i.heal ?? 0, Math.min(0.5, n / 160));
}
for (const g of GINGILLI) ITEM_BY_ID[g.id] = { id: g.id, name: g.name, kind: 'gingillo', desc: g.desc, stack: 20, price: g.price, rarity: g.rarity };
export const isGearItem = (id: string) => !!ITEM_BY_ID[id]?.gear;

export const RARITY_ITEM_COLOR = ['#c8c0b0', '#7fd6ff', '#c77dff', '#ffd23f'];
export const KIND_LABEL: Record<ItemKind, string> = { pozione: 'Pozione', cibo: 'Cibo', bevanda: 'Bevanda', equip: 'Equipaggiamento', arnese: 'Arnese', materiale: 'Materiale', gingillo: 'Gingillo' };

/** Le righe con l'effetto, da mostrare nell'inventario e nelle botteghe. */
export function effectLines(it: ItemDef): string[] {
  if (it.gear) return gearPerks(it.gear);
  const mat = MAT_BY_ID[it.id];
  if (mat) return [`${MAT_KIND_LABEL[mat.kind]} per la forgia`, `Dove: ${mat.from}`];
  const out: string[] = [];
  if (it.heal) out.push(`Vita +${Math.round(it.heal * 100)}%`);
  if (it.revive) out.push(`Rialza i caduti (${Math.round(it.revive * 100)}% vita)`);
  if (it.food) out.push(`Fame +${it.food}`);
  if (it.drink) out.push(`Sete +${it.drink}`);
  if (it.sta) out.push(it.sta >= 100 ? 'Resistenza piena' : `Resistenza +${it.sta}`);
  if (it.lancio) out.push(it.lancio === 'bomba' ? 'Esplode e stordisce' : it.lancio === 'olio' ? 'Pozza di fuoco' : it.lancio === 'fumo' ? 'Stordisce e rallenta' : 'Inchioda un mostro');
  const bo = it.boost;
  if (bo) {
    const parts: string[] = [];
    if (bo.atk) parts.push(`attacco +${Math.round(bo.atk * 100)}%`);
    if (bo.dr) parts.push(`danni subiti −${Math.round(bo.dr * 100)}%`);
    if (bo.gal) parts.push(`in sella +${Math.round(bo.gal * 100)}% di galoppo`);
    if (bo.spd) parts.push(`velocità +${Math.round(bo.spd * 100)}%`);
    if (bo.rate) parts.push(`colpi +${Math.round(bo.rate * 100)}%`);
    if (bo.crit) parts.push(`critico +${Math.round(bo.crit * 100)}%`);
    if (bo.regen) parts.push(`vita +${Math.round(bo.regen * 100)}% al secondo`);
    if (bo.staRegen) parts.push(`resistenza +${Math.round(bo.staRegen * 100)}% più veloce`);
    if (bo.staFree) parts.push('corsa senza fatica');
    if (bo.xp) parts.push(`XP dai mostri +${Math.round(bo.xp * 100)}%`);
    out.push(`${parts.join(', ')} per ${bo.max} s`);
  }
  return out;
}

// ───────────────────────── inventario ─────────────────────────

export interface Stack {
  id: string;
  n: number;
}

export const INV_SLOTS = 40;

/** Quanti `id` entrano ancora nella bisaccia (riempiendo le pile aperte e poi le caselle vuote). */
export function roomFor(inv: Stack[], id: string): number {
  const def = ITEM_BY_ID[id];
  if (!def) return 0;
  let room = 0;
  for (const s of inv) if (s.id === id) room += Math.max(0, def.stack - s.n);
  room += Math.max(0, INV_SLOTS - inv.length) * def.stack;
  return room;
}

/** Aggiunge fino a n oggetti; restituisce quanti ne sono entrati davvero. */
export function addItem(inv: Stack[], id: string, n: number): number {
  const def = ITEM_BY_ID[id];
  if (!def || n <= 0) return 0;
  let left = Math.min(n, roomFor(inv, id));
  const added = left;
  for (const s of inv) {
    if (left <= 0) break;
    if (s.id !== id || s.n >= def.stack) continue;
    const k = Math.min(left, def.stack - s.n);
    s.n += k;
    left -= k;
  }
  while (left > 0 && inv.length < INV_SLOTS) {
    const k = Math.min(left, def.stack);
    inv.push({ id, n: k });
    left -= k;
  }
  return added;
}

export function countItem(inv: Stack[], id: string): number {
  return inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
}

/** Toglie n oggetti (dalle pile più piccole); false se non ce ne sono abbastanza e non tocca nulla. */
export function removeItem(inv: Stack[], id: string, n = 1): boolean {
  if (countItem(inv, id) < n) return false;
  let left = n;
  const order = inv.map((s, i) => ({ s, i })).filter((o) => o.s.id === id).sort((a, b) => a.s.n - b.s.n);
  for (const o of order) {
    if (left <= 0) break;
    const k = Math.min(left, o.s.n);
    o.s.n -= k;
    left -= k;
  }
  for (let i = inv.length - 1; i >= 0; i--) if (inv[i].n <= 0) inv.splice(i, 1);
  return true;
}

/** Riordina: pozioni, poi cibi, poi bevande, i più rari prima; unisce le pile spezzate. */
export function sortInv(inv: Stack[]): void {
  const counts = new Map<string, number>();
  for (const s of inv) counts.set(s.id, (counts.get(s.id) ?? 0) + s.n);
  const ids = [...counts.keys()].filter((id) => ITEM_BY_ID[id]);
  const order: ItemKind[] = ['equip', 'pozione', 'cibo', 'bevanda'];
  ids.sort((a, b) => {
    const A = ITEM_BY_ID[a];
    const B = ITEM_BY_ID[b];
    return order.indexOf(A.kind) - order.indexOf(B.kind) || B.rarity - A.rarity || A.name.localeCompare(B.name);
  });
  inv.length = 0;
  for (const id of ids) addItem(inv, id, counts.get(id)!);
}

export function cleanInv(raw: unknown): Stack[] {
  const out: Stack[] = [];
  if (!Array.isArray(raw)) return out;
  for (const s of raw) if (s && typeof s.id === 'string' && ITEM_BY_ID[s.id] && s.id !== 'pozione' && typeof s.n === 'number' && s.n > 0) addItem(out, s.id, Math.floor(s.n));
  return out;
}

// ───────────────────────── forziere di casa (senza fondo) ─────────────────────────

/** Il forziere di casa non ha limiti: una sola pila per oggetto, grande quanto serve. */
export function stashPut(stash: Stack[], id: string, n: number): number {
  if (!ITEM_BY_ID[id] || id === 'pozione' || n <= 0) return 0;
  const s = stash.find((x) => x.id === id);
  if (s) s.n += n;
  else stash.push({ id, n });
  return n;
}

/** Mette nel forziere un'intera pila della bisaccia; restituisce quanti ne ha spostati. */
export function stashDeposit(stash: Stack[], inv: Stack[], id: string): number {
  const n = countItem(inv, id);
  if (!n || !removeItem(inv, id, n)) return 0;
  return stashPut(stash, id, n);
}

/** Riprende dal forziere quanti `id` entrano nella bisaccia. */
export function stashTake(stash: Stack[], inv: Stack[], id: string): number {
  const s = stash.find((x) => x.id === id);
  if (!s) return 0;
  const k = addItem(inv, id, s.n);
  s.n -= k;
  if (s.n <= 0) stash.splice(stash.indexOf(s), 1);
  return k;
}

/** Forziere letto dal salvataggio: oggetti che esistono, pile unite, niente limiti. */
export function cleanStash(raw: unknown): Stack[] {
  const out: Stack[] = [];
  if (!Array.isArray(raw)) return out;
  for (const s of raw) if (s && typeof s.id === 'string' && typeof s.n === 'number' && s.n > 0) stashPut(out, s.id, Math.floor(s.n));
  return out;
}

// ───────────────────────── bottino dei bauli ─────────────────────────

export interface Loot {
  coins: number;
  /** pozioni rosse (vanno nel tasto della pozione) */
  potions: number;
  items: Stack[];
}

/** Il bottino di un baule: più ricco nelle zone più pericolose. `rnd` restituisce numeri in [0,1). */
export function rollLoot(tier: number, rnd: () => number, rich = false): Loot {
  const t = Math.max(1, tier);
  const loot: Loot = { coins: Math.round((8 + t * 6) * (0.7 + rnd() * 0.6) * (rich ? 2 : 1)), potions: 0, items: [] };
  const pick = (kind: ItemKind | null) => {
    const pool = ITEMS.filter((i) => i.id !== 'pozione' && !i.raw && !i.cooked && !i.festa && !i.locale && !i.orto && !i.gear && (!kind || i.kind === kind));
    // le cose rare escono più spesso andando avanti
    const w = pool.map((i) => [6, 2.2 + t * 0.25, 0.6 + t * 0.18, 0.08 + t * 0.04][i.rarity] * (i.kind === 'pozione' ? 0.7 : 1));
    let r = rnd() * w.reduce((a, x) => a + x, 0);
    for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
    return pool[pool.length - 1];
  };
  const n = 2 + Math.floor(rnd() * 2) + (rich ? 2 : 0);
  const kinds: (ItemKind | null)[] = ['cibo', 'bevanda', null, null, 'cibo', 'pozione'];
  for (let i = 0; i < n; i++) {
    const it = pick(kinds[i] ?? null);
    const q = it.kind === 'pozione' ? 1 : 1 + Math.floor(rnd() * (it.rarity === 0 ? 3 : 2));
    const have = loot.items.find((s) => s.id === it.id);
    if (have) have.n += q;
    else loot.items.push({ id: it.id, n: q });
  }
  if (rnd() < 0.45 || rich) loot.potions = 1;
  return loot;
}

/** Cosa si trova più spesso in ogni regione (per i nomi dei bauli). */
export const CHEST_NAME: Partial<Record<RegionId, string>> = {
  prati: 'Baule del contadino',
  bosco: 'Cassa del bracconiere',
  palude: 'Scrigno muschioso',
  cimitero: 'Cassa funebre',
  cenere: 'Scrigno di ferro nero',
  dune: 'Forziere del carovaniere',
  gelo: 'Baule incrostato di brina',
  selva: 'Cassa coperta di muffa',
};

// ───────────────────────── fame e resistenza ─────────────────────────

export const STA_MAX = 100;
export const HUNGER_MAX = 100;
export const THIRST_MAX = 100;
/** fame persa al secondo (piena → vuota in circa 14 minuti) */
export const HUNGER_DRAIN = 0;
/** sete persa al secondo (piena → vuota in circa 9 minuti); correre non la cambia: corsa = resistenza */
export const THIRST_DRAIN = 0;
/** resistenza consumata al secondo correndo e recuperata da fermi/camminando */
export const STA_DRAIN = 20;
export const STA_REGEN = 26;
/** sotto questa soglia di fame o di sete la resistenza torna a metà velocità */
export const HUNGER_LOW = 25;
/** quanto più veloce si va correndo */
export const SPRINT_MUL = 1.6;

export interface Needs {
  sta: number;
  hunger: number;
  thirst: number;
  /** secondi prima che la resistenza riparta dopo aver corso */
  staWait: number;
  /** resistenza finita: non si corre finché non risale */
  exhausted: boolean;
  sprinting: boolean;
  boosts: Boost[];
  /** quando si è avvisato l'ultima volta della fame e della sete (per non ripeterlo) */
  warned: number;
  warnedT: number;
  starveT: number;
}

export function newNeeds(hunger = HUNGER_MAX, thirst = THIRST_MAX): Needs {
  const clamp = (v: number, m: number) => Math.max(0, Math.min(m, Number.isFinite(v) ? v : m));
  return { sta: STA_MAX, hunger: clamp(hunger, HUNGER_MAX), thirst: clamp(thirst, THIRST_MAX), staWait: 0, exhausted: false, sprinting: false, boosts: [], warned: 100, warnedT: 100, starveT: 0 };
}

// ───────────────────────── pesca e cucina ─────────────────────────

/** Che pesci abboccano in ogni regione, con il loro peso (più alto = più comune). */
export const FISH_BY_REGION: Partial<Record<RegionId, [string, number][]>> = {
  villaggio: [['carpa', 6], ['trota', 3], ['persico', 5]],
  prati: [['carpa', 5], ['trota', 5], ['persico', 4], ['luccio', 1], ['storione', 0.3]],
  bosco: [['trota', 6], ['luccio', 2.5], ['carpa', 2], ['storione', 0.5], ['luccio-antico', 0.06]],
  palude: [['anguilla', 6], ['pesce-gatto', 5], ['carpa', 3], ['luccio-antico', 0.08]],
  cimitero: [['anguilla', 4], ['luccio', 2], ['carpa', 2], ['pesce-spettro', 1]],
  cenere: [['anguilla', 3], ['luccio', 3], ['pesce-brace', 4], ['pesce-drago', 0.05]],
  dune: [['pesce-oasi', 6], ['carpa', 2]],
  gelo: [['salmone-brina', 6], ['trota', 2], ['pesce-drago', 0.05]],
  selva: [['pesce-lanterna', 6], ['anguilla', 2]],
  mare: [['sgombro', 7], ['dentice', 4], ['pesce-vela', 0.7], ['re-abissi', 0.05]],
};

/** Peschi un pesce: `rnd` in [0,1). Raramente abbocca la carpa dorata, ovunque. */
export function rollFish(region: RegionId, rnd: () => number): string {
  // (nel mare no: è d'acqua dolce)
  if (region !== 'mare' && rnd() < 0.025) return 'carpa-dorata';
  const pool = FISH_BY_REGION[region] ?? FISH_BY_REGION.prati!;
  let r = rnd() * pool.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of pool) if ((r -= w) <= 0) return id;
  return pool[pool.length - 1][0];
}


export interface Recipe {
  id: string;
  name: string;
  /** cosa serve: oggetto → quantità; `pesce` = un pesce crudo qualsiasi */
  inputs: Record<string, number>;
  out: string;
  n: number;
}

export const RECIPES: Recipe[] = [
  { id: 'trota-brace', name: 'Trota alla brace', inputs: { trota: 1 }, out: 'trota-brace', n: 1 },
  { id: 'spiedini', name: 'Spiedini di carpa', inputs: { carpa: 2 }, out: 'spiedini', n: 1 },
  { id: 'anguilla-fumo', name: 'Anguilla affumicata', inputs: { anguilla: 1 }, out: 'anguilla-fumo', n: 1 },
  { id: 'zuppa-pesce', name: 'Zuppa di pesce', inputs: { pesce: 2, acqua: 1 }, out: 'zuppa-pesce', n: 1 },
  { id: 'luccio-erbe', name: 'Luccio alle erbe', inputs: { luccio: 1, funghi: 1 }, out: 'luccio-erbe', n: 1 },
  { id: 'tajine-oasi', name: 'Pesce dell’oasi in umido', inputs: { 'pesce-oasi': 1, pane: 1 }, out: 'tajine-oasi', n: 1 },
  { id: 'salmone-latte', name: 'Salmone al latte', inputs: { 'salmone-brina': 1, latte: 1 }, out: 'salmone-latte', n: 1 },
  { id: 'lanterna-fritta', name: 'Pesce lanterna fritto', inputs: { 'pesce-lanterna': 1 }, out: 'lanterna-fritta', n: 1 },
  { id: 'piatto-reale', name: 'Banchetto della carpa d’oro', inputs: { 'carpa-dorata': 1, vino: 1 }, out: 'piatto-reale', n: 1 },
  { id: 'stufato', name: 'Stufato del cacciatore', inputs: { carne: 1, funghi: 1 }, out: 'stufato', n: 2 },
  { id: 'torta', name: 'Torta di miele', inputs: { pane: 1, mela: 2 }, out: 'torta', n: 1 },
  // ricette nuove, con gli ingredienti della locanda
  { id: 'frittata', name: 'Frittata alle erbe', inputs: { uova: 2, erbe: 1 }, out: 'frittata', n: 1 },
  { id: 'focaccia', name: 'Focaccia al rosmarino', inputs: { farina: 1, erbe: 1 }, out: 'focaccia', n: 2 },
  { id: 'frittelle', name: 'Frittelle di miele', inputs: { farina: 1, miele: 1, uova: 1 }, out: 'frittelle', n: 2 },
  { id: 'zuppa-cipolle', name: 'Zuppa di cipolle', inputs: { cipolla: 2, pane: 1, acqua: 1 }, out: 'zuppa-cipolle', n: 1 },
  { id: 'arrosto-spezie', name: 'Arrosto speziato', inputs: { carne: 1, spezie: 1 }, out: 'arrosto-spezie', n: 1 },
  { id: 'pesce-glassato', name: 'Pesce glassato al miele', inputs: { pesce: 1, miele: 1 }, out: 'pesce-glassato', n: 1 },
  { id: 'crostata', name: 'Crostata di mele', inputs: { farina: 1, mela: 2, uova: 1 }, out: 'crostata', n: 1 },
  { id: 'polenta', name: 'Polenta e funghi', inputs: { farina: 1, funghi: 2 }, out: 'polenta', n: 1 },
  { id: 'brodo-erbe', name: 'Brodo del viandante', inputs: { erbe: 2, acqua: 1 }, out: 'brodo-erbe', n: 1 },
  { id: 'vin-brule', name: 'Vin brulé', inputs: { vino: 1, spezie: 1, miele: 1 }, out: 'vin-brule', n: 2 },
  { id: 'spezzatino', name: 'Spezzatino del mercenario', inputs: { carne: 1, cipolla: 1, spezie: 1 }, out: 'spezzatino', n: 1 },
  { id: 'storione-erbe', name: 'Storione alle erbe', inputs: { storione: 1, erbe: 1 }, out: 'storione-erbe', n: 1 },
  { id: 'brace-piccante', name: 'Pesce di brace piccante', inputs: { 'pesce-brace': 1, spezie: 1 }, out: 'brace-piccante', n: 1 },
  { id: 'persico-fritto', name: 'Persico fritto', inputs: { persico: 2, farina: 1 }, out: 'persico-fritto', n: 1 },
  // dall'orto del villaggio
  { id: 'insalata-orto', name: 'Insalata dell’orto', inputs: { pomodoro: 1, carota: 1, erbe: 1 }, out: 'insalata-orto', n: 1 },
  { id: 'minestrone', name: 'Minestrone di Ortensia', inputs: { carota: 1, cavolo: 1, cipolla: 1, acqua: 1 }, out: 'minestrone', n: 1 },
  { id: 'pasta-pomodoro', name: 'Pasta al pomodoro', inputs: { farina: 1, pomodoro: 2, erbe: 1 }, out: 'pasta-pomodoro', n: 2 },
  { id: 'vellutata-zucca', name: 'Vellutata di zucca', inputs: { zucca: 1, latte: 1, cipolla: 1 }, out: 'vellutata-zucca', n: 2 },
  { id: 'crostata-fragole', name: 'Crostata di fragole', inputs: { farina: 1, fragole: 3, uova: 1 }, out: 'crostata-fragole', n: 1 },
  { id: 'drago-fiammeggiante', name: 'Pesce drago fiammeggiante', inputs: { 'pesce-drago': 1, spezie: 1 }, out: 'drago-fiammeggiante', n: 1 },
];

/** Esperienza in più dai mostri per i cibi attivi (somma dei bonus `xp`). */
export function xpBonus(boosts: readonly { xp?: number }[]): number {
  return boosts.reduce((a, b) => a + (b.xp ?? 0), 0);
}

export const RAW_FISH = ITEMS.filter((i) => i.raw).map((i) => i.id);

/** Quanti ingredienti di quel tipo ci sono (per `pesce` conta tutti i pesci crudi). */
export function haveFor(inv: Stack[], id: string): number {
  if (id === 'pesce') return RAW_FISH.reduce((a, f) => a + countItem(inv, f), 0);
  return countItem(inv, id);
}

/** I pesci "qualsiasi" da usare: prima i più comuni, la carpa dorata mai. */
function anyFish(inv: Stack[], n: number, reserved: Record<string, number>): [string, number][] | null {
  const out: [string, number][] = [];
  let left = n;
  const order = RAW_FISH.filter((f) => f !== 'carpa-dorata').sort((a, b) => ITEM_BY_ID[a].rarity - ITEM_BY_ID[b].rarity);
  for (const f of order) {
    if (left <= 0) break;
    const k = Math.min(left, countItem(inv, f) - (reserved[f] ?? 0));
    if (k > 0) out.push([f, k]), (left -= k);
  }
  return left > 0 ? null : out;
}

/** Cosa toglierebbe la ricetta dalla bisaccia, o null se manca qualcosa. */
export function recipeCost(inv: Stack[], r: Recipe): [string, number][] | null {
  const cost: [string, number][] = [];
  const reserved: Record<string, number> = {};
  for (const [id, n] of Object.entries(r.inputs)) {
    if (id === 'pesce') continue;
    if (countItem(inv, id) < n) return null;
    cost.push([id, n]);
    reserved[id] = n;
  }
  if (r.inputs.pesce) {
    const f = anyFish(inv, r.inputs.pesce, reserved);
    if (!f) return null;
    cost.push(...f);
  }
  return cost;
}

/**
 * Cucina in un colpo solo: controlla ingredienti e spazio (contando le caselle che si liberano),
 * poi toglie e aggiunge. Se qualcosa non va non tocca nulla.
 */
export function cook(inv: Stack[], r: Recipe): 'ok' | 'mancano' | 'piena' {
  const cost = recipeCost(inv, r);
  if (!cost) return 'mancano';
  const trial = inv.map((s) => ({ ...s }));
  for (const [id, n] of cost) removeItem(trial, id, n);
  if (roomFor(trial, r.out) < r.n) return 'piena';
  for (const [id, n] of cost) removeItem(inv, id, n);
  addItem(inv, r.out, r.n);
  return 'ok';
}
