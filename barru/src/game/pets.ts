// Compagni animali: chi sono, cosa costano, come seguono la squadra e come aiutano in battaglia.
// Niente grafica (il modello è in render/pets.ts). Il motore (combat.ts) chiama `updatePet` per
// ogni unità di tipo 'compagno' e passa da `World.petApi` per muoverla e colpire.
import type { GameEvent, HeroSlot, Unit, World } from './combat';
import type { Profile } from './save';
import { petABordo } from './barca';
import type { Offer, Bought } from './shops';

export type PetSpecies =
  | 'lupo'
  | 'corvo'
  | 'gatto'
  | 'cinghiale'
  | 'gufo'
  | 'draghetto'
  | 'ares'
  // cuccioli dei boss: ognuno arriva una volta sola, alla prima vittoria sul genitore
  | 'ratto'
  | 'ossa'
  | 'ragnetta'
  | 'scorpione'
  | 'wyrm'
  | 'fungo'
  | 'golem'
  | 'troll'
  | 'quarzo'
  | 'verme'
  | 'chiavetta';

/**
 * L'effetto del dono di un compagno sul bersaglio (render/view.ts lo disegna): ognuno ha la sua
 * forma, non solo il suo colore. Lo stesso nome dice anche cosa porta addosso quando evolve.
 */
export type PetFx = 'morso' | 'brina' | 'piume' | 'ombra' | 'braci' | 'luna' | 'fuoco' | 'fatuo' | 'oro' | 'spettro' | 'tela' | 'veleno' | 'aurora' | 'spore' | 'smeraldo' | 'muschio' | 'quarzo' | 'sabbia' | 'molla';

export interface PetDef {
  id: PetSpecies;
  name: string;
  /** nome che riceve appena comprato */
  defaultName: string;
  desc: string;
  /** il suo dono, in breve */
  perk: string;
  price: number;
  fame: number;
  /** vita e attacco come frazione di quelli dell'eroe che segue */
  hp: number;
  atk: number;
  spd: number;
  r: number;
  /** portata del morso o dello sputo (caselle oltre i raggi) */
  range: number;
  /** attacchi al secondo */
  rate: number;
  crit: number;
  /** vola: passa sopra muri e alberi */
  fly: boolean;
  color: string;
  /** non si compra: è un dono (il boss `boss` lo lascia alla prima vittoria) */
  gift?: boolean;
  /** il boss genitore (solo i cuccioli) */
  boss?: string;
  /** effetto del dono: forma e colori (chiaro, pieno) */
  fx: PetFx;
  fxColor: string;
  /** forma evoluta: nome e dono più forte */
  evoName: string;
  evoPerk: string;
}

export const PETS: PetDef[] = [
  { id: 'lupo', name: 'Lupo grigio', defaultName: 'Zanna', desc: 'Fedele e instancabile, morde e non molla.', perk: 'Il morso rallenta i nemici.', price: 600, fame: 1, hp: 0.55, atk: 0.22, spd: 4.4, r: 0.3, range: 0.45, rate: 1.1, crit: 0.05, fly: false, color: '#9aa5b1', fx: 'morso', fxColor: '#cfe8ff', evoName: 'Lupo di Brina', evoPerk: 'Il morso gela: rallenta molto e a volte inchioda il nemico nel ghiaccio.' },
  { id: 'corvo', name: 'Corvo', defaultName: 'Gracchio', desc: 'Vola avanti, becca gli occhi e porta a casa tutto ciò che luccica.', perk: 'Trova monete mentre esplori.', price: 500, fame: 1, hp: 0.3, atk: 0.15, spd: 5, r: 0.22, range: 0.5, rate: 1.4, crit: 0.08, fly: true, color: '#2a2a33', fx: 'piume', fxColor: '#ffd23f', evoName: 'Corvo dell’Oro', evoPerk: 'Piume d’oro: trova monete il doppio delle volte e le beccate abbagliano.' },
  { id: 'gatto', name: 'Gatto selvatico', defaultName: 'Ombra', desc: 'Silenzioso, sornione, artigli come rasoi.', perk: 'Colpi critici frequenti.', price: 700, fame: 3, hp: 0.4, atk: 0.2, spd: 4.6, r: 0.24, range: 0.4, rate: 1.5, crit: 0.35, fly: false, color: '#8a6a48', fx: 'ombra', fxColor: '#b98cff', evoName: 'Gatto Ombralama', evoPerk: 'Artigli d’ombra: ancora più critici, e ogni graffio fa sanguinare.' },
  { id: 'cinghiale', name: 'Cinghialetto', defaultName: 'Tartufo', desc: 'Piccolo ma testardo: carica a testa bassa.', perk: 'La carica spinge via i nemici.', price: 800, fame: 4, hp: 0.8, atk: 0.22, spd: 4, r: 0.32, range: 0.4, rate: 0.8, crit: 0.05, fly: false, color: '#6b4a34', fx: 'braci', fxColor: '#ff9a3c', evoName: 'Cinghiale di Brace', evoPerk: 'Setole di brace: la carica spinge più lontano e lascia il nemico in fiamme.' },
  { id: 'gufo', name: 'Gufo reale', defaultName: 'Saggio', desc: 'Vede al buio e sente l’oro sotto terra.', perk: 'Cura piano la squadra e fiuta i tesori.', price: 900, fame: 5, hp: 0.35, atk: 0.12, spd: 4.6, r: 0.24, range: 0.5, rate: 1, crit: 0.05, fly: true, color: '#b08a5a', fx: 'luna', fxColor: '#cfe4ff', evoName: 'Gufo Lunare', evoPerk: 'Piume di luna: cura molto di più e fiuta i tesori più lontano.' },
  { id: 'draghetto', name: 'Draghetto di brace', defaultName: 'Favilla', desc: 'Un cucciolo di drago dei Picchi di Cenere. Sputa scintille.', perk: 'Sputa fuoco che brucia.', price: 1600, fame: 8, hp: 0.5, atk: 0.24, spd: 4.4, r: 0.28, range: 2.6, rate: 0.9, crit: 0.05, fly: true, color: '#c8452a', fx: 'fuoco', fxColor: '#ff8a3c', evoName: 'Drago di Fiamma', evoPerk: 'Il soffio diventa una vampata: brucia più a lungo e chi sta attorno al bersaglio.' },
  { id: 'ares', name: 'Ares', defaultName: 'Ares', desc: 'Il gatto di Barrù, da prima della Notte della Nebbia. Tre giorni nella cenere ad aspettare, e quando ti ha visto ha fatto finta di niente per quasi un minuto.', perk: 'Le zampate accendono fiamme azzurre che bruciano anche chi sta attorno al bersaglio.', price: 0, fame: 0, hp: 1.2, atk: 0.45, spd: 5, r: 0.34, range: 0.5, rate: 1.4, crit: 0.2, fly: false, color: '#ff8c1a', gift: true, fx: 'fatuo', fxColor: '#6ad0ff', evoName: 'Ares Fuocofatuo', evoPerk: 'Il fuoco fatuo divampa: la fiammata azzurra è più larga e brucia di più.' },
  { id: 'ratto', name: 'Rattino d’argento', defaultName: 'Spicciolo', desc: 'Il cucciolo del Re dei Ratti: pelo d’argento, una coroncina storta e gli occhi furbi di chi sa dove sono nascosti i soldi.', perk: 'Morso dorato: fa sanguinare e a volte strappa qualche moneta.', price: 0, fame: 0, hp: 0.5, atk: 0.22, spd: 5, r: 0.24, range: 0.4, rate: 1.5, crit: 0.12, fly: false, color: '#c8ccd6', gift: true, boss: 'boss-ratto', fx: 'oro', fxColor: '#ffd23f', evoName: 'Principe dei Ratti', evoPerk: 'Corona d’oro vero: le ferite sanguinano di più e le monete piovono più spesso.' },
  { id: 'ossa', name: 'Ossicino', defaultName: 'Ossicino', desc: 'Lo scudiero del Cavaliere d’Ossa: un cagnolino di ossa bianche con un fuoco spettrale viola al posto del cuore.', perk: 'Morso spettrale: spaventa il nemico (si blocca un attimo) e lo rallenta.', price: 0, fame: 0, hp: 0.65, atk: 0.22, spd: 4.4, r: 0.28, range: 0.45, rate: 1.1, crit: 0.08, fly: false, color: '#e8e2d2', gift: true, boss: 'boss-cavaliere', fx: 'spettro', fxColor: '#b48cff', evoName: 'Mastino Spettrale', evoPerk: 'Ululato dall’oltretomba: la paura dura di più e colpisce chi sta attorno.' },
  { id: 'ragnetta', name: 'Ragnetta delle Volte', defaultName: 'Trina', desc: 'La figlia della Regina delle Volte: color acquamarina, otto zampette svelte e una tela che luccica come brina.', perk: 'Tira la tela da lontano: il nemico rallenta molto e a volte resta impigliato.', price: 0, fame: 0, hp: 0.45, atk: 0.2, spd: 4.6, r: 0.26, range: 2.4, rate: 1, crit: 0.06, fly: false, color: '#4ad0c0', gift: true, boss: 'boss-ragno', fx: 'tela', fxColor: '#d8fff8', evoName: 'Tessitrice d’Argento', evoPerk: 'La tela si allarga: impiglia anche i nemici vicini al bersaglio.' },
  { id: 'scorpione', name: 'Scorpioncino di giada', defaultName: 'Pungo', desc: 'Il cucciolo dell’Imperatore delle Sabbie: verde giada, chele piccole e un pungiglione d’oro.', perk: 'Il pungiglione avvelena a lungo.', price: 0, fame: 0, hp: 0.6, atk: 0.22, spd: 4.4, r: 0.28, range: 0.5, rate: 1.1, crit: 0.08, fly: false, color: '#3aa86a', gift: true, boss: 'boss-scorpione', fx: 'veleno', fxColor: '#9dff5a', evoName: 'Scorpione Imperiale', evoPerk: 'Veleno imperiale: più forte, e la nube avvelena anche chi sta vicino.' },
  { id: 'wyrm', name: 'Wyrmino d’aurora', defaultName: 'Aurora', desc: 'Il piccolo del Wyrm di Brina: scaglie lilla e un soffio che brilla dei colori dell’aurora.', perk: 'Soffio d’aurora da lontano: rallenta e a volte congela il nemico.', price: 0, fame: 0, hp: 0.5, atk: 0.23, spd: 4.4, r: 0.28, range: 2.5, rate: 0.9, crit: 0.05, fly: true, color: '#b89cff', gift: true, boss: 'boss-wyrm', fx: 'aurora', fxColor: '#c8a8ff', evoName: 'Wyrm dell’Aurora', evoPerk: 'Il soffio gela tutto attorno al bersaglio.' },
  { id: 'fungo', name: 'Funghetto', defaultName: 'Porcino', desc: 'Una spora della Madre delle Spore che ha messo le zampe: cappello rosso a pois e un’allegria contagiosa.', perk: 'Le spore dorate avvelenano i nemici e curano un poco chi segue.', price: 0, fame: 0, hp: 0.55, atk: 0.19, spd: 4, r: 0.26, range: 0.45, rate: 1, crit: 0.05, fly: false, color: '#e04a3a', gift: true, boss: 'boss-spore', fx: 'spore', fxColor: '#ffe07a', evoName: 'Re dei Funghi', evoPerk: 'Una nube di spore: cura di più e avvelena tutti quelli vicini.' },
  { id: 'golem', name: 'Sassolino di smeraldo', defaultName: 'Sassolino', desc: 'Una scheggia del Cuore di Lava che si è raffreddata: pietra grigia, cuore di smeraldo, pugni pesanti.', perk: 'Il pugno stordisce e scuote il terreno attorno.', price: 0, fame: 0, hp: 0.9, atk: 0.22, spd: 3.8, r: 0.32, range: 0.5, rate: 0.75, crit: 0.05, fly: false, color: '#8a8a94', gift: true, boss: 'boss-golem', fx: 'smeraldo', fxColor: '#4dffa0', evoName: 'Colosso di Smeraldo', evoPerk: 'Pugni di smeraldo: lo stordimento dura di più e l’onda arriva più lontano.' },
  { id: 'troll', name: 'Trollino', defaultName: 'Grumino', desc: 'Il figlio di Re Grumolo: pelle blu muschio, zanne storte e una clava più grande di lui.', perk: 'La clava spinge via i nemici e lui si rimargina da solo.', price: 0, fame: 0, hp: 0.95, atk: 0.2, spd: 4, r: 0.32, range: 0.5, rate: 0.8, crit: 0.05, fly: false, color: '#4a8aa0', gift: true, boss: 'boss-troll', fx: 'muschio', fxColor: '#9be15d', evoName: 'Troll di Muschio', evoPerk: 'Si rimargina in fretta e la clava stordisce.' },
  { id: 'quarzo', name: 'Quarzino', defaultName: 'Quarzino', desc: 'Una gemma del Colosso di Cristallo che ha preso vita: quarzo rosa, zampe di pietra e una luce tenera dentro.', perk: 'Scaglia schegge di quarzo che rimbalzano su altri due nemici.', price: 0, fame: 0, hp: 0.6, atk: 0.21, spd: 4.2, r: 0.28, range: 2.2, rate: 0.9, crit: 0.1, fly: false, color: '#ff9ad8', gift: true, boss: 'boss-cristallo', fx: 'quarzo', fxColor: '#ffb8e8', evoName: 'Quarzo Regale', evoPerk: 'Le schegge rimbalzano su quattro nemici e colpiscono più forte.' },
  { id: 'verme', name: 'Vermicello delle dune', defaultName: 'Dunetto', desc: 'Il piccolo del Grande Verme: lilla con anelli d’oro, sbuca dalla sabbia dove meno te lo aspetti.', perk: 'Sbuca sotto il nemico: lo lancia in aria (stordito) e sabbia attorno.', price: 0, fame: 0, hp: 0.6, atk: 0.22, spd: 4.4, r: 0.26, range: 0.5, rate: 0.9, crit: 0.05, fly: false, color: '#c8a0e0', gift: true, boss: 'boss-verme', fx: 'sabbia', fxColor: '#ffd9a0', evoName: 'Verme delle Tempeste', evoPerk: 'Ogni assalto alza una tempesta di sabbia che colpisce tutti attorno.' },
  { id: 'chiavetta', name: 'Chiavetta', defaultName: 'Tic', desc: 'Il cucciolo di bronzo che Ottone teneva nel petto: rame rosato, zampe a molla e, sulla schiena, la chiave che cercavano tutti.', perk: 'La molla si carica a ogni colpo: ogni tre scatta, spinge via il nemico e lo stordisce.', price: 0, fame: 0, hp: 0.85, atk: 0.22, spd: 4.2, r: 0.3, range: 0.5, rate: 1, crit: 0.06, fly: false, color: '#e0966a', gift: true, boss: 'boss-custode', fx: 'molla', fxColor: '#8fe8ff', evoName: 'Chiave Maestra', evoPerk: 'La molla scatta ogni due colpi e travolge anche chi sta attorno.' },
];
export const PET_BY_ID = Object.fromEntries(PETS.map((p) => [p.id, p])) as Record<PetSpecies, PetDef>;
/** boss → il cucciolo che lascia alla prima vittoria (Vigilio no: è il re dei morti, non ha figli) */
export const BOSS_CUB: Record<string, PetSpecies> = Object.fromEntries(PETS.filter((p) => p.boss).map((p) => [p.boss!, p.id]));

export interface PetAccDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  /** colore per il modello */
  color: string;
  kind: 'collare' | 'bandana';
  atk?: number;
  hp?: number;
  spd?: number;
}
export const PET_ACCS: PetAccDef[] = [
  { id: 'collare', name: 'Collare di cuoio', desc: 'Con la medaglietta: vita del compagno +15%.', price: 120, color: '#7a4a22', kind: 'collare', hp: 0.15 },
  { id: 'collare-borchie', name: 'Collare borchiato', desc: 'Borchie d’ottone: attacco del compagno +15%.', price: 260, color: '#2a2224', kind: 'collare', atk: 0.15 },
  { id: 'bandana-rossa', name: 'Bandana rossa', desc: 'Fa paura a nessuno, ma corre più svelto: velocità +12%.', price: 150, color: '#c0242c', kind: 'bandana', spd: 0.12 },
  { id: 'bandana-blu', name: 'Bandana blu notte', desc: 'Ricamata con le stelle: vita +8% e attacco +8%.', price: 220, color: '#26407a', kind: 'bandana', hp: 0.08, atk: 0.08 },
];
export const PET_ACC_BY_ID = Object.fromEntries(PET_ACCS.map((a) => [a.id, a])) as Record<string, PetAccDef>;

/** Cibo per compagni: fa crescere il legame (e il livello del compagno). */
export const PET_FOOD = { id: 'bocconcino', name: 'Bocconcini di carne', price: 30, bond: 35 } as const;

/** Un compagno posseduto (nel profilo). */
export interface OwnedPet {
  sp: PetSpecies;
  name: string;
  acc?: string;
  /** legame: cresce con carezze e bocconcini, dà i livelli */
  bond: number;
  /** evoluto (al livello massimo): più grande, skin nuova, dono più forte */
  evo?: true;
}

/** Quello che serve per far comparire un compagno nel mondo (anche dall'altro giocatore). */
export interface PetSpec {
  sp: PetSpecies;
  name: string;
  acc?: string;
  lvl: number;
  evo?: boolean;
}

/** Stato del compagno sull'unità: va anche all'altro giocatore (per disegnarlo). */
export interface PetState {
  sp: PetSpecies;
  name: string;
  acc?: string;
  lvl: number;
  /** il nemico indicato con un segno */
  ordine?: number;
  /** secondi (interi) di riposo dopo essere stato abbattuto */
  rest: number;
  /** secondi di coccole (si siede e fa le fusa) */
  pat: number;
  /** forma evoluta */
  evo?: 1;
  /** sta evolvendo: secondi che mancano al lampo finale (la luce lo avvolge) */
  evoT?: number;
}

export const PET_MAX_LVL = 5;
export const BOND_PER_LVL = 100;
export const PET_REST = 20;
export const PET_NAME_MAX = 14;
/** quanto dura la luce che avvolge il compagno prima del lampo dell'evoluzione */
export const EVO_TIME = 2.4;
/** forma evoluta: vita e attacco in più, scala del modello */
export const EVO_HP = 1.25;
export const EVO_ATK = 1.2;
export const EVO_SCALE = 1.15;

export function petLevel(bond: number): number {
  return Math.max(1, Math.min(PET_MAX_LVL, 1 + Math.floor(Math.max(0, bond) / BOND_PER_LVL)));
}

export function cleanPetName(s: unknown, fallback: string): string {
  if (typeof s !== 'string') return fallback;
  const t = s.replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, PET_NAME_MAX);
  return t || fallback;
}

/** Il compagno attivo del profilo, pronto da far comparire (null: nessuno). */
export function activePetSpec(p: Profile): PetSpec | null {
  const pets = p.pets ?? [];
  const i = p.activePet ?? -1;
  const o = pets[i];
  if (!o) return null;
  const s: PetSpec = { sp: o.sp, name: o.name, acc: o.acc, lvl: petLevel(o.bond) };
  if (o.evo) s.evo = true;
  return s;
}

/** Il compagno attivo è al livello massimo ma non ha ancora evoluto. */
export function petReadyToEvolve(p: Profile): boolean {
  const o = (p.pets ?? [])[p.activePet ?? -1];
  return !!o && !o.evo && petLevel(o.bond) >= PET_MAX_LVL;
}

/** Il compagno attivo evolve (nel profilo). Restituisce il suo nome, o null se non può. */
export function evolveOwnedPet(p: Profile): OwnedPet | null {
  if (!petReadyToEvolve(p)) return null;
  const o = p.pets![p.activePet!];
  o.evo = true;
  return o;
}

/** Pulisce la parte dei compagni di un profilo caricato. */
export function cleanPets(p: Profile): void {
  const raw = Array.isArray(p.pets) ? p.pets : [];
  p.pets = raw
    .filter((o): o is OwnedPet => !!o && typeof o === 'object' && typeof (o as OwnedPet).sp === 'string' && !!PET_BY_ID[(o as OwnedPet).sp])
    .slice(0, 30)
    .map((o) => {
      const c: OwnedPet = { sp: o.sp, name: cleanPetName(o.name, PET_BY_ID[o.sp].defaultName), acc: typeof o.acc === 'string' && PET_ACC_BY_ID[o.acc] ? o.acc : undefined, bond: typeof o.bond === 'number' && isFinite(o.bond) ? Math.max(0, Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond)) : 0 };
      // si evolve solo al livello massimo: un segno rimasto su un compagno più basso non conta
      if (o.evo === true && petLevel(c.bond) >= PET_MAX_LVL) c.evo = true;
      return c;
    });
  for (const o of p.pets) if (o.acc === undefined) delete o.acc;
  const a = p.activePet;
  p.activePet = typeof a === 'number' && Number.isInteger(a) && a >= 0 && a < p.pets.length ? a : p.pets.length ? 0 : undefined;
  if (p.activePet === undefined) delete p.activePet;
  p.petFood = typeof p.petFood === 'number' && isFinite(p.petFood) ? Math.max(0, Math.min(99, Math.floor(p.petFood))) : 0;
  p.petAccs = Array.isArray(p.petAccs) ? [...new Set(p.petAccs.filter((x) => typeof x === 'string' && PET_ACC_BY_ID[x]))] : [];
  // cuccioli dei boss ricevuti: dal vecchio segno di Ares e da quelli che si hanno già
  const cubs = new Set(Array.isArray(p.cubs) ? p.cubs.filter((b): b is string => typeof b === 'string' && !!BOSS_CUB[b]) : []);
  if (p.aresCub === true) cubs.add('boss-ares');
  delete p.aresCub;
  // ogni cucciolo è uno solo: se ne restassero due (salvataggi vecchi), tiene il primo
  const act = p.pets[p.activePet ?? -1];
  const seen = new Set<PetSpecies>();
  p.pets = p.pets.filter((o) => {
    const d = PET_BY_ID[o.sp];
    if (!d.gift) return true;
    if (d.boss) cubs.add(d.boss);
    if (seen.has(o.sp)) return false;
    seen.add(o.sp);
    return true;
  });
  const ai = act ? p.pets.indexOf(act) : -1;
  p.activePet = ai >= 0 ? ai : p.pets.length ? 0 : undefined;
  if (p.activePet === undefined) delete p.activePet;
  if (cubs.size) p.cubs = [...cubs];
  else delete p.cubs;
}

/** Il cucciolo di questo boss è già arrivato (o il boss non ne ha). */
export function cubReceived(p: Profile, bossId: string): boolean {
  return !BOSS_CUB[bossId] || (p.cubs ?? []).includes(bossId);
}

/**
 * Il boss resta giù dopo la vittoria solo se ha già lasciato il suo cucciolo: chi lo aveva battuto
 * prima che i cuccioli esistessero lo ritrova una volta, e alla vittoria il cucciolo arriva.
 */
export function bossStaysDefeated(p: Profile, bossId: string): boolean {
  return p.bosses.includes(bossId) && cubReceived(p, bossId);
}

/** Un boss sconfitto: la prima volta lascia il suo cucciolo, che si unisce subito alla squadra. */
export function giveBossCub(p: Profile, bossId: string): OwnedPet | null {
  const sp = BOSS_CUB[bossId];
  if (!sp || cubReceived(p, bossId)) return null;
  (p.cubs ??= []).push(bossId);
  const pets = (p.pets ??= []);
  if (pets.some((o) => o.sp === sp)) return null;
  const o: OwnedPet = { sp, name: PET_BY_ID[sp].defaultName, bond: 0 };
  pets.push(o);
  p.activePet = pets.length - 1;
  return o;
}

/** Ares sconfitto (vecchio nome, resta per comodità). */
export function giveAresCub(p: Profile): string | null {
  return giveBossCub(p, 'boss-ares')?.name ?? null;
}

/** Un bocconcino al compagno attivo: più legame. */
export function feedPet(p: Profile): string | null {
  const o = (p.pets ?? [])[p.activePet ?? -1];
  if (!o) return 'Non hai un compagno';
  if ((p.petFood ?? 0) <= 0) return 'Non hai bocconcini: li vende Ottavia';
  const before = petLevel(o.bond);
  p.petFood = (p.petFood ?? 0) - 1;
  o.bond = Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond + PET_FOOD.bond);
  const after = petLevel(o.bond);
  return after > before ? `${o.name} sale al livello ${after}!` : null;
}

/** Una carezza: un po' di legame. */
export function patPet(p: Profile): boolean {
  const o = (p.pets ?? [])[p.activePet ?? -1];
  if (!o) return false;
  const before = petLevel(o.bond);
  o.bond = Math.min(BOND_PER_LVL * PET_MAX_LVL, o.bond + 4);
  return petLevel(o.bond) > before;
}

// ───────────────────────── bottega di Ottavia ─────────────────────────

export function petOffers(p: Profile): Offer[] {
  const out: Offer[] = [];
  const owned = new Set((p.pets ?? []).map((o) => o.sp));
  for (const d of PETS) {
    if (d.gift) continue;
    out.push({
      id: `pet:${d.id}`,
      name: d.name,
      desc: `${d.desc} ${d.perk}`,
      price: d.price,
      tag: 'compagno',
      owned: owned.has(d.id),
      locked: p.fame < d.fame ? `serve fama ${d.fame}` : undefined,
    });
  }
  out.push({ id: 'pet-food', name: PET_FOOD.name, desc: `Rafforzano il legame: il compagno sale di livello. Ne hai ${p.petFood ?? 0}.`, price: PET_FOOD.price, tag: 'cibo', locked: (p.petFood ?? 0) >= 99 ? 'ne hai troppi' : undefined });
  for (const a of PET_ACCS) out.push({ id: `acc:${a.id}`, name: a.name, desc: a.desc, price: a.price, tag: a.kind, owned: (p.petAccs ?? []).includes(a.id) });
  return out;
}

/** Comprato alla bottega di Ottavia (le monete sono già state tolte). */
export function buyPetOffer(id: string, p: Profile): Bought | string {
  if (id.startsWith('pet:')) {
    const d = PET_BY_ID[id.slice(4) as PetSpecies];
    if (!d || d.gift) return 'Non c’è più';
    const pets = (p.pets ??= []);
    pets.push({ sp: d.id, name: d.defaultName, bond: 0 });
    // il primo compagno viene subito con te; gli altri aspettano nel serraglio di casa
    if (p.activePet === undefined) p.activePet = pets.length - 1;
    return { msg: `${d.name} è tuo! Si chiama ${d.defaultName}: puoi cambiargli nome toccandolo`, pet: true };
  }
  if (id === 'pet-food') {
    p.petFood = (p.petFood ?? 0) + 1;
    return { msg: `Bocconcini: ne hai ${p.petFood}` };
  }
  if (id.startsWith('acc:')) {
    const a = PET_ACC_BY_ID[id.slice(4)];
    if (!a) return 'Non c’è più';
    (p.petAccs ??= []).push(a.id);
    // va subito al compagno attivo se non ha già qualcosa addosso
    const o = (p.pets ?? [])[p.activePet ?? -1];
    if (o && !o.acc) o.acc = a.id;
    return { msg: `${a.name}: ${o && o.acc === a.id ? `lo indossa ${o.name}` : 'mettilo dal menu del compagno'}`, pet: true };
  }
  return 'Non c’è più';
}

// ───────────────────────── nel mondo ─────────────────────────

/** Accessi al motore che servono ai compagni (vedi World.petApi). */
export interface PetApi {
  newUnit(defId: string, x: number, z: number): Unit;
  move(u: Unit, dx: number, dz: number): boolean;
  stun(u: Unit, t: number): void;
  slow(u: Unit, t: number, amt: number): void;
  burn(u: Unit, t: number, dps: number): void;
  freeze(u: Unit, t: number): void;
  push(src: { x: number; z: number }, u: Unit, amount: number): void;
  freeSpot(x: number, z: number, r: number): { x: number; z: number };
  coins(x: number, z: number, value: number): void;
  solid(x: number, z: number): boolean;
  /** un cerchio di raggio r lì tocca un muro */
  blocked(x: number, z: number, r: number): boolean;
  rand(): number;
}

/** stato interno (non va in rete): velocità della molla, bersaglio, tempi */
interface Mem {
  vx: number;
  vz: number;
  tgt: number;
  hitT: number;
  rest: number;
  perkT: number;
  stuckT: number;
  lastD: number;
  healT: number;
}
const MEM = new WeakMap<Unit, Mem>();
function mem(u: Unit): Mem {
  let m = MEM.get(u);
  if (!m) MEM.set(u, (m = { vx: 0, vz: 0, tgt: -1, hitT: -1, rest: 0, perkT: 20, stuckT: 0, lastD: 0, healT: 0 }));
  return m;
}

const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

/** L'eroe in campo del giocatore a cui appartiene il compagno. */
export function leaderOf(w: World, u: Unit): Unit | null {
  if (u.pteam === w.team) return w.hero;
  if (w.p2 && u.pteam === w.p2.team) return w.p2.hero;
  return null;
}

/** Il compagno di una squadra nel mondo, se c'è. */
export function petOf(w: World, team: HeroSlot[]): Unit | null {
  return w.units.find((u) => u.kind === 'compagno' && u.pteam === team && !u.dead) ?? null;
}

/** Fa comparire (o cambia, o toglie con null) il compagno di una squadra accanto al suo eroe. */
export function spawnPet(w: World, team: HeroSlot[], spec: PetSpec | null): Unit | null {
  const old = petOf(w, team);
  const keepPos = old ? { x: old.x, z: old.z, face: old.face } : null;
  // lo stesso compagno che adesso evolve: resta lì e la luce lo avvolge (si vede anche dall'altro giocatore)
  const evolving = !!old?.pet && !!spec?.evo && !old.pet.evo && old.pet.sp === spec.sp;
  const carryEvoT = old?.pet?.evoT;
  if (old) {
    old.dead = true;
    w.units = w.units.filter((u) => u !== old);
  }
  if (!spec || !PET_BY_ID[spec.sp] || !w.open) return null;
  const leader = team === w.team ? w.hero : w.p2 && w.p2.team === team ? w.p2.hero : null;
  if (!leader) return null;
  const d = PET_BY_ID[spec.sp];
  const api = w.petApi;
  const spot = keepPos ?? api.freeSpot(leader.x - Math.sin(leader.face) * 1.2, leader.z - Math.cos(leader.face) * 1.2, d.r);
  const u = api.newUnit(d.id, spot.x, spot.z);
  u.pteam = team;
  u.face = keepPos?.face ?? leader.face;
  u.r = d.r;
  u.awake = true;
  const acc = spec.acc ? PET_ACC_BY_ID[spec.acc] : undefined;
  const lv = Math.max(1, Math.min(PET_MAX_LVL, spec.lvl | 0));
  const slot = team[0];
  const baseHp = slot ? slot.stats.hp : 300;
  const baseAtk = slot ? slot.stats.atk : 30;
  u.maxHp = u.hp = Math.round(baseHp * d.hp * (1 + 0.12 * (lv - 1)) * (1 + (acc?.hp ?? 0)));
  u.atk = baseAtk * d.atk * (1 + 0.1 * (lv - 1)) * (1 + (acc?.atk ?? 0));
  u.def = slot ? slot.stats.def * 0.5 : 2;
  u.spd = d.spd * (1 + (acc?.spd ?? 0));
  u.rate = d.rate;
  u.range = d.range;
  u.crit = d.crit;
  u.ranged = d.range > 1;
  u.attackCd = 0.5;
  u.pet = { sp: d.id, name: cleanPetName(spec.name, d.defaultName), acc: acc?.id, lvl: lv, rest: 0, pat: 0 };
  if (!u.pet.acc) delete u.pet.acc;
  if (spec.evo && lv >= PET_MAX_LVL) {
    if (evolving && carryEvoT) u.pet.evoT = carryEvoT;
    else if (evolving) {
      u.pet.evoT = EVO_TIME;
      w.events.push({ k: 'evoluzione', id: u.id, x: u.x, z: u.z, color: d.fxColor, name: u.pet.name, phase: 'carica' });
    } else evoStats(u);
  }
  w.units.push(u);
  if (!keepPos) w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.7, color: '#ffe6b8' });
  return u;
}

/** Forma evoluta: più vita e attacco, un po' più svelto. */
function evoStats(u: Unit) {
  if (!u.pet) return;
  u.pet.evo = 1;
  delete u.pet.evoT;
  u.maxHp = Math.round(u.maxHp * EVO_HP);
  u.hp = u.maxHp;
  u.atk *= EVO_ATK;
  u.spd *= 1.06;
}

/** Il compagno viene abbattuto: non muore, si sdraia a riposare e poi torna. */
export function petDown(w: World, u: Unit) {
  const m = mem(u);
  if (m.rest > 0) return;
  m.rest = PET_REST;
  m.tgt = -1;
  m.hitT = -1;
  u.hp = 1;
  u.stun = 0;
  u.burn = 0;
  u.bleed = 0;
  u.slow = 0;
  u.moving = false;
  if (u.pet) (u.pet.rest = PET_REST), (u.pet.pat = 0);
  w.events.push({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il compagno'} è stremato e si riposa`, color: '#ffd8a0' });
}

/** A riposo dopo essere stato abbattuto, o mentre evolve: non combatte e non si fa colpire. */
export function petResting(u: Unit): boolean {
  return !!u.pet && (u.pet.rest > 0 || (u.pet.evoT ?? 0) > 0);
}

/** Una carezza: il compagno si siede, fa le fusa e ringrazia. */
export function petPat(w: World, u: Unit) {
  if (!u.pet || u.pet.rest > 0) return;
  u.pet.pat = 2.2;
  mem(u).vx = mem(u).vz = 0;
  u.moving = false;
  const l = leaderOf(w, u);
  if (l) u.face = Math.atan2(l.x - u.x, l.z - u.z);
  w.events.push({ k: 'testo', x: u.x, z: u.z, text: '♥', color: '#ff7aa8' });
}

const PERK_TEXT: Record<PetSpecies, string> = { lupo: 'Morso!', gatto: 'Graffio!', cinghiale: 'Carica!', corvo: 'Becco!', gufo: 'Artigli!', draghetto: 'Fuoco!', ares: 'Fuoco fatuo!', ratto: 'Morso d’oro!', ossa: 'Buh!', ragnetta: 'Tela!', scorpione: 'Puntura!', wyrm: 'Aurora!', fungo: 'Spore!', golem: 'Pugno!', troll: 'Clavata!', quarzo: 'Schegge!', verme: 'Sbuco!', chiavetta: 'Tic, tac… clac!' };
const EVO_TEXT = 'Evoluzione!';

/** Un passo del compagno: segue l'eroe come una molla, combatte i nemici vicini, usa il suo dono. */
export function updatePet(w: World, u: Unit, dt: number) {
  const p = u.pet;
  const leader = leaderOf(w, u);
  if (!p || !leader) {
    // il suo giocatore se n'è andato
    u.dead = true;
    return;
  }
  const d = PET_BY_ID[p.sp];
  const m = mem(u);
  const api = w.petApi;
  // in barca sta sulla prua
  if (p.evoT === undefined && petABordo(leader, u)) {
    m.vx = m.vz = 0;
    return;
  }
  if (p.pat > 0) p.pat = Math.max(0, p.pat - dt);
  // evoluzione: fermo, la luce lo avvolge; al lampo cambia forma
  if (p.evoT !== undefined) {
    u.moving = false;
    m.vx = m.vz = 0;
    m.tgt = -1;
    m.hitT = -1;
    p.evoT = Math.max(0, Math.round((p.evoT - dt) * 1000) / 1000);
    if (p.evoT <= 0) {
      evoStats(u);
      w.events.push({ k: 'evoluzione', id: u.id, x: u.x, z: u.z, color: d.fxColor, name: p.name, phase: 'lampo' });
      w.events.push({ k: 'testo', x: u.x, z: u.z, text: EVO_TEXT, color: d.fxColor });
      w.events.push({ k: 'suono', s: 'suprema' });
    }
    return;
  }
  // riposo dopo essere stato abbattuto: sdraiato, si rimette piano in forze
  if (m.rest > 0) {
    m.rest -= dt;
    u.hp = Math.min(u.maxHp, 1 + (u.maxHp - 1) * (1 - Math.max(0, m.rest) / PET_REST));
    u.moving = false;
    const s = Math.max(0, Math.ceil(m.rest));
    if (s !== p.rest) p.rest = s;
    // se l'eroe si allontana parecchio, lo raggiunge (sempre sdraiato) per non perdersi
    if (dist(u.x, u.z, leader.x, leader.z) > 16) teleport(w, u, leader, d);
    if (m.rest <= 0) {
      m.rest = 0;
      p.rest = 0;
      u.hp = u.maxHp;
      w.events.push({ k: 'testo', x: u.x, z: u.z, text: `${p.name} è di nuovo in piedi!`, color: '#9fe7ff' });
    }
    return;
  }
  const dl = dist(u.x, u.z, leader.x, leader.z);
  // troppo lontano (salti, pietre del viaggio, porte): ricompare accanto all'eroe
  if (dl > 14 || (dl > 6 && m.stuckT > 1.6) || m.stuckT > 2.5) {
    teleport(w, u, leader, d);
    return;
  }
  // incastrato in un muro o in un albero (spinte, salti): esce nel posto libero più vicino
  if (!d.fly && api.blocked(u.x, u.z, u.r)) {
    const p2 = api.freeSpot(u.x, u.z, u.r);
    u.x = p2.x;
    u.z = p2.z;
  }
  // dono passivo: il gufo cura e fiuta tesori, il corvo trova monete
  perkTick(w, u, leader, d, m, dt);
  if (p.pat > 0) {
    u.moving = false;
    m.vx *= 0.8;
    m.vz *= 0.8;
    return;
  }
  u.attackCd -= dt;
  // il colpo parte dopo la carica (anticipazione dell'animazione)
  if (m.hitT >= 0) {
    m.hitT -= dt;
    if (m.hitT < 0) strike(w, u, d, m);
  }
  const foe = pickFoe(w, u, leader, m);
  let tx: number;
  let tz: number;
  let maxSpd = u.spd * (u.slow > 0 ? 1 - u.slowAmt : 1);
  if (u.stun > 0 || u.freeze > 0) {
    u.moving = false;
    return;
  }
  if (foe) {
    const fd = dist(u.x, u.z, foe.x, foe.z);
    // Ares salta addosso: gli basta essere vicino, anche col pozzo in mezzo
    const reach = u.range + u.r + foe.r + (p.sp === 'ares' ? 0.9 : 0);
    u.face = Math.atan2(foe.x - u.x, foe.z - u.z);
    if (fd <= reach + 0.05) {
      // a portata: fermo, colpisce quando è pronto
      m.vx *= 0.7;
      m.vz *= 0.7;
      if (u.attackCd <= 0 && m.hitT < 0) {
        u.attackCd = 1 / u.rate;
        u.atkAnim = 0;
        m.hitT = 0.2;
      }
      tx = u.x;
      tz = u.z;
    } else {
      // si avvicina fino alla portata, girando attorno al nemico dal lato dell'eroe
      const k = (fd - reach * 0.85) / fd;
      tx = u.x + (foe.x - u.x) * k;
      tz = u.z + (foe.z - u.z) * k;
      maxSpd *= 1.25;
    }
  } else {
    // posto dietro l'eroe, un po' di lato: non intralcia la strada e resta in vista
    const side = (u.id % 2 ? 1 : -1) * 0.75;
    const f = leader.face;
    const back = leader.moving ? 1.35 : 1.05;
    tx = leader.x - Math.sin(f) * back + Math.cos(f) * side;
    tz = leader.z - Math.cos(f) * back - Math.sin(f) * side;
    // corre di più se è rimasto indietro
    if (dl > 3.5) maxSpd *= 1.6;
    else if (dl > 2) maxSpd *= 1.2;
    // dietro a chi cavalca corre a perdifiato
    if (leader.mount && dl > 1.6) maxSpd = Math.max(maxSpd, 7 + dl);
  }
  // bloccato da un albero o uno spigolo: gira attorno all'ostacolo, di lato
  if (m.stuckT > 0.3 && !d.fly) {
    const ang = (m.stuckT % 2.4 < 1.2 ? 1 : -1) * (u.id % 2 ? 1.2 : -1.2);
    const ox = tx - u.x;
    const oz = tz - u.z;
    const c = Math.cos(ang);
    const sn = Math.sin(ang);
    tx = u.x + ox * c - oz * sn;
    tz = u.z + ox * sn + oz * c;
  }
  // molla smorzata verso il punto: parte morbido, frena senza oscillare
  const K = foe ? 30 : 16;
  const C = 2 * Math.sqrt(K) * 0.95;
  m.vx += (K * (tx - u.x) - C * m.vx) * dt;
  m.vz += (K * (tz - u.z) - C * m.vz) * dt;
  const sp = Math.hypot(m.vx, m.vz);
  if (sp > maxSpd) (m.vx *= maxSpd / sp), (m.vz *= maxSpd / sp);
  const speed = Math.min(sp, maxSpd);
  const before = { x: u.x, z: u.z };
  if (speed > 0.05) {
    if (d.fly) {
      u.x += m.vx * dt;
      u.z += m.vz * dt;
    } else api.move(u, m.vx * dt, m.vz * dt);
  }
  const movedD = dist(before.x, before.z, u.x, u.z);
  u.moving = movedD / Math.max(1e-4, dt) > 0.35;
  if (u.moving && !foe) u.face = Math.atan2(m.vx, m.vz);
  else if (!foe && !u.moving && dl < 3) {
    // fermo: si gira piano verso l'eroe
    const want = Math.atan2(leader.x - u.x, leader.z - u.z);
    let da = want - u.face;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    u.face += da * Math.min(1, dt * 3);
  }
  // bloccato contro un muro mentre vorrebbe muoversi
  if (speed > 1 && movedD < speed * dt * 0.3) m.stuckT += dt;
  else if (movedD > speed * dt * 0.6) m.stuckT = Math.max(0, m.stuckT - dt);
}

function teleport(w: World, u: Unit, leader: Unit, d: PetDef) {
  const m = mem(u);
  const spot = w.petApi.freeSpot(leader.x - Math.sin(leader.face) * 1.1, leader.z - Math.cos(leader.face) * 1.1, d.r);
  w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.5, color: '#ffe6b8' });
  u.x = spot.x;
  u.z = spot.z;
  m.vx = m.vz = 0;
  m.stuckT = 0;
  m.tgt = -1;
  w.events.push({ k: 'boom', x: u.x, z: u.z, r: 0.6, color: '#ffe6b8' });
}

/** Il nemico da attaccare: solo quelli già in battaglia vicino all'eroe (non sveglia i campi). */
function pickFoe(w: World, u: Unit, leader: Unit, m: Mem): Unit | null {
  // mandato con un segno: va anche lontano, finché il bersaglio è in piedi
  if (u.pet?.ordine !== undefined) {
    const t = w.units.find((o) => o.id === u.pet!.ordine);
    if (t && !t.dead && t.team === 'mostri' && dist(t.x, t.z, leader.x, leader.z) < 18) return (t.awake = true), t;
    delete u.pet.ordine;
  }
  if (m.tgt >= 0) {
    const t = w.units.find((o) => o.id === m.tgt);
    if (t && !t.dead && t.team === 'mostri' && t.awake && dist(t.x, t.z, leader.x, leader.z) < 8) return t;
    m.tgt = -1;
  }
  let best: Unit | null = null;
  let bd = 7;
  for (const o of w.units) {
    if (o.dead || o.team !== 'mostri' || !o.awake || o.returning) continue;
    const dl = dist(o.x, o.z, leader.x, leader.z);
    if (dl > 6.5) continue;
    const dd = dist(o.x, o.z, u.x, u.z);
    if (dd < bd) (bd = dd), (best = o);
  }
  if (best) m.tgt = best.id;
  return best;
}

/** Nemici attorno a un punto (escluso `but`), per i doni ad area. */
function around(w: World, t: Unit, r: number, fn: (o: Unit) => void, max = 6) {
  let n = 0;
  for (const o of w.units) {
    if (n >= max) break;
    if (o === t || o.dead || o.team !== t.team || o.kind === 'compagno') continue;
    if (dist(o.x, o.z, t.x, t.z) > r + o.r) continue;
    fn(o);
    n++;
  }
}

function bleed(t: Unit, secs: number, dps: number) {
  t.bleed = Math.max(t.bleed, secs);
  t.bleedDps = Math.max(t.bleedDps, dps);
}

/** Il colpo arriva: danno e dono della specie (più forte nella forma evoluta). */
function strike(w: World, u: Unit, d: PetDef, m: Mem) {
  const t = w.units.find((o) => o.id === m.tgt);
  if (!t || t.dead) return;
  const api = w.petApi;
  if (dist(u.x, u.z, t.x, t.z) > u.range + u.r + t.r + (d.id === 'ares' ? 1.4 : 0.5)) return;
  const evo = !!u.pet?.evo;
  const E = evo ? 1 : 0;
  let mul = 1;
  if (d.id === 'cinghiale') mul = 1.2;
  if (d.id === 'draghetto' || d.id === 'quarzo') mul = 0.7;
  if (d.id === 'gatto' && evo && api.rand() < 0.15) mul = 1.6;
  const fx = (r: number, big = evo) => w.events.push({ k: 'dono-compagno', fx: d.fx, x: t.x, z: t.z, sx: u.x, sz: u.z, r, color: d.fxColor, big });
  const dmg = w.damage(u, t, u.atk * mul, { fromHit: true, color: d.fxColor });
  if (dmg <= 0) return;
  switch (d.id) {
    case 'lupo':
      if (!t.dead) api.slow(t, 2 + E, 0.4 + 0.15 * E);
      if (evo) {
        if (!t.dead && api.rand() < 0.2) api.freeze(t, 0.8);
        fx(0.7);
      }
      break;
    case 'corvo':
      if (evo) {
        if (!t.dead) api.stun(t, 0.25);
        fx(0.6);
      }
      break;
    case 'gatto':
      if (evo) {
        if (!t.dead) bleed(t, 3, u.atk * 0.2);
        fx(0.6);
      }
      break;
    case 'cinghiale':
      if (!t.dead) {
        api.push(u, t, 1.3 + 0.6 * E);
        api.stun(t, 0.3);
        if (evo) api.burn(t, 3, u.atk * 0.25);
      }
      if (evo) fx(0.9);
      break;
    case 'gufo':
      if (evo) fx(0.6);
      break;
    case 'draghetto':
      if (!t.dead) api.burn(t, 3 + E, u.atk * (0.3 + 0.1 * E));
      w.events.push({ k: 'boom', x: t.x, z: t.z, r: 0.5 + 0.4 * E, color: '#ff8a3c' });
      if (evo)
        around(w, t, 1.4, (o) => {
          w.damage(u, o, u.atk * 0.35, { fromHit: true, color: '#ff8a3c' });
          if (!o.dead) api.burn(o, 2, u.atk * 0.15);
        });
      fx(0.8 + 0.4 * E);
      break;
    case 'ares':
      // zampata di fuoco fatuo: il bersaglio prende fuoco e la fiammata azzurra lambisce chi gli sta attorno
      if (!t.dead) api.burn(t, 3, u.atk * (0.25 + 0.1 * E));
      w.events.push({ k: 'boom', x: t.x, z: t.z, r: 1.1 + 0.4 * E, color: '#6ad0ff' });
      around(w, t, 1.6 + 0.6 * E, (o) => {
        w.damage(u, o, u.atk * 0.45, { fromHit: true, color: '#6ad0ff' });
        if (!o.dead) api.burn(o, 2, u.atk * 0.15);
      });
      // crescendo impara: dal secondo livello stordisce col ruggito, dal terzo la fiammata si allarga
      if ((u.pet?.lvl ?? 1) >= 2 && api.rand() < 0.22) {
        w.events.push({ k: 'testo', x: u.x, z: u.z, text: 'ROOOAR!', color: '#7fd0ff' }, { k: 'suono', s: 'ruggito' });
        if (!t.dead && !t.boss) api.stun(t, 1.1);
        around(w, t, 3, (o) => void (o.boss || api.stun(o, 0.9)));
      }
      if (((u.pet?.lvl ?? 1) >= 3 && api.rand() < 0.3) || u.pet?.ordine === t.id) {
        w.events.push({ k: 'boom', x: t.x, z: t.z, r: 2.4, color: '#4aa8ff' });
        if (!t.dead) w.damage(u, t, u.atk * 0.8, { fromHit: true, color: '#6ad0ff' });
        around(w, t, 2.6, (o) => {
          w.damage(u, o, u.atk * 0.8, { fromHit: true, color: '#6ad0ff' });
          if (!o.dead) api.burn(o, 3, u.atk * 0.2);
        });
      }
      fx(1.1 + 0.4 * E);
      break;
    case 'ratto':
      if (!t.dead) bleed(t, 3 + E, u.atk * (0.22 + 0.1 * E));
      if (api.rand() < 0.12 + 0.1 * E) {
        const v = 1 + Math.floor(api.rand() * (2 + (u.pet?.lvl ?? 1)));
        api.coins(t.x, t.z, v);
        w.events.push({ k: 'suono', s: 'moneta' });
      }
      fx(0.6);
      break;
    case 'ossa': {
      const scare = (o: Unit) => {
        if (o.dead) return;
        api.stun(o, 0.45 + 0.25 * E);
        api.slow(o, 2.5, 0.35);
      };
      scare(t);
      if (evo) around(w, t, 1.5, scare, 4);
      fx(0.8 + 0.5 * E);
      break;
    }
    case 'ragnetta': {
      const web = (o: Unit) => {
        if (o.dead) return;
        api.slow(o, 2.5, 0.6);
        if (api.rand() < 0.22) api.stun(o, 0.8);
      };
      web(t);
      if (evo) around(w, t, 1.6, web, 4);
      fx(0.8 + 0.5 * E);
      break;
    }
    case 'scorpione':
      if (!t.dead) api.burn(t, 5 + E, u.atk * (0.2 + 0.08 * E));
      if (evo) around(w, t, 1.4, (o) => api.burn(o, 3, u.atk * 0.15), 4);
      fx(0.7 + 0.5 * E);
      break;
    case 'wyrm': {
      const frost = (o: Unit) => {
        if (o.dead) return;
        api.slow(o, 2.5, 0.45);
        if (api.rand() < 0.15 + 0.1 * E) api.freeze(o, 0.9);
      };
      frost(t);
      if (evo)
        around(w, t, 1.6, (o) => {
          w.damage(u, o, u.atk * 0.3, { fromHit: true, color: d.fxColor });
          frost(o);
        });
      fx(0.8 + 0.6 * E);
      break;
    }
    case 'fungo': {
      const poison = (o: Unit) => !o.dead && api.burn(o, 3, u.atk * 0.18);
      poison(t);
      if (evo) around(w, t, 1.6, poison);
      const l = leaderOf(w, u);
      if (l && !l.dead && l.hp < l.maxHp) w.heal(l, l.maxHp * (0.012 + 0.01 * E));
      fx(0.9 + 0.5 * E);
      break;
    }
    case 'golem': {
      if (!t.dead) api.stun(t, 0.5 + 0.3 * E);
      around(w, t, 1.3 + 0.7 * E, (o) => {
        w.damage(u, o, u.atk * 0.35, { fromHit: true, color: d.fxColor });
        if (!o.dead) api.stun(o, 0.25);
      }, 4);
      w.events.push({ k: 'scuoti', amount: 0.08 + 0.06 * E });
      fx(1 + 0.6 * E);
      break;
    }
    case 'troll':
      if (!t.dead) {
        api.push(u, t, 1.2);
        if (evo) api.stun(t, 0.4);
      }
      fx(0.8 + 0.3 * E);
      break;
    case 'quarzo': {
      // la scheggia rimbalza sui nemici più vicini, uno dopo l'altro
      let from = t;
      const hit = new Set<Unit>([t]);
      for (let i = 0; i < 2 + 2 * E; i++) {
        let best: Unit | null = null;
        let bd = 3.2;
        for (const o of w.units) {
          if (o.dead || o.team !== t.team || o.kind === 'compagno' || hit.has(o)) continue;
          const dd = dist(o.x, o.z, from.x, from.z);
          if (dd < bd) (bd = dd), (best = o);
        }
        if (!best) break;
        hit.add(best);
        w.damage(u, best, u.atk * (0.45 + 0.15 * E), { fromHit: true, color: d.fxColor });
        w.events.push({ k: 'dono-compagno', fx: 'quarzo', x: best.x, z: best.z, sx: from.x, sz: from.z, r: 0.5, color: d.fxColor, big: evo });
        from = best;
      }
      fx(0.6);
      break;
    }
    case 'chiavetta': {
      // la molla: si carica colpo dopo colpo e scatta
      u.combo = (u.combo ?? 0) + 1;
      if (u.combo < 3 - E) {
        fx(0.45);
        break;
      }
      u.combo = 0;
      if (!t.dead) {
        api.push(u, t, 1.4);
        api.stun(t, 0.6);
      }
      around(w, t, 1 + 0.9 * E, (o) => w.damage(u, o, u.atk * (0.6 + 0.2 * E), { fromHit: true, color: d.fxColor }), 4);
      fx(1 + 0.6 * E);
      break;
    }
    case 'verme':
      if (!t.dead) api.stun(t, 0.6);
      around(w, t, 1.2 + 0.8 * E, (o) => w.damage(u, o, u.atk * (0.3 + 0.15 * E), { fromHit: true, color: d.fxColor }), 5);
      fx(0.9 + 0.7 * E);
      break;
  }
  if (api.rand() < 0.12) w.events.push({ k: 'testo', x: u.x, z: u.z, text: PERK_TEXT[d.id], color: '#ffe6b8' });
  w.events.push({ k: 'suono', s: d.fx === 'fuoco' || d.fx === 'fatuo' ? 'fuoco' : d.fly ? 'ali' : 'morso' });
}

/** Doni che non c'entrano col morso: cure del gufo, tesori, monete del corvo. */
function perkTick(w: World, u: Unit, leader: Unit, d: PetDef, m: Mem, dt: number) {
  const ev = (e: GameEvent) => w.events.push(e);
  const evo = !!u.pet?.evo;
  if (d.id === 'gufo' && !leader.dead && leader.hp < leader.maxHp) {
    m.healT += dt;
    if (m.healT >= 2) {
      m.healT = 0;
      w.heal(leader, leader.maxHp * 0.012 * (1 + 0.1 * ((u.pet?.lvl ?? 1) - 1)) * (evo ? 1.7 : 1));
    }
  }
  // il trollino si rimargina da solo
  if (d.id === 'troll' && u.hp < u.maxHp) {
    m.healT += dt;
    if (m.healT >= 1.5) {
      m.healT = 0;
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (evo ? 0.05 : 0.025));
    }
  }
  m.perkT -= dt;
  if (m.perkT > 0) return;
  const fighting = m.tgt >= 0;
  if (fighting) {
    m.perkT = 5;
    return;
  }
  if (d.id === 'corvo') {
    m.perkT = (35 + w.petApi.rand() * 20) * (evo ? 0.5 : 1);
    if (!leader.moving && w.petApi.rand() < 0.3) return;
    const value = 2 + Math.floor(w.petApi.rand() * (3 + (u.pet?.lvl ?? 1)));
    w.petApi.coins(u.x, u.z, value);
    ev({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il corvo'} ha trovato ${value} monete!`, color: '#ffd23f' });
    ev({ k: 'suono', s: 'moneta' });
  } else if (d.id === 'gufo') {
    m.perkT = 45;
    // il forziere chiuso più vicino entro 40 caselle
    let best: { x: number; z: number } | null = null;
    let bd = evo ? 60 : 40;
    for (const pk of w.pickups) {
      if (pk.kind !== 'forziere' || pk.open || !pk.loot) continue;
      const dd = dist(pk.x, pk.z, leader.x, leader.z);
      if (dd < bd && dd > 4) (bd = dd), (best = pk);
    }
    if (best) ev({ k: 'testo', x: u.x, z: u.z, text: `${u.pet?.name ?? 'Il gufo'}: tesoro a ${dirName(best.x - leader.x, best.z - leader.z)}!`, color: '#ffd23f' });
  } else m.perkT = 60;
}

/** Punto cardinale verso cui guarda un vettore (z cresce verso sud sulla mappa). */
export function dirName(dx: number, dz: number): string {
  const a = Math.atan2(dx, -dz); // 0 = nord, in senso orario
  const names = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  return names[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}
