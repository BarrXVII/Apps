// Le altre due colonne della bacheca di Pietranera, accanto ai tre incarichi del giorno (daily.ts):
// - commissioni: un abitante chiede qualcosa di preciso (verdura dell'orto, un pesce, un piatto, un
//   materiale) e lo si lascia alla bacheca; paga in monete, esperienza, simpatia e a volte semi;
// - taglie: due fuorilegge (campioni con nome, tratto e regione: elites.ts) che compaiono davvero in
//   un campo di quella regione finché la taglia è aperta, e un boss da battere (rivincite comprese).
// Cambiano con la data, come gli incarichi. Niente doppioni: se oggi gli incarichi chiedono già di
// pescare o cucinare, le commissioni chiedono altro; i ricercati non sono la bestia dell'incarico.
// Solo dati e regole, niente grafica.
import { addBond } from './bonds';
import { errante } from './erranti';
import type { DailyState } from './daily';
import { TRAITS, eliteName, pickTrait, type EliteTrait } from './elites';
import { ENEMY_BY_ID } from './enemies';
import { FISH_BY_REGION, ITEM_BY_ID, countItem, removeItem } from './items';
import { MAT_BY_ID, addMat, isMat, matCount, takeMats } from './materials';
import { COLTURA_BY_ID, COLTURE, MAX_SEMI, orto } from './orto';
import { CAVE_BOSSES, LAIRS, REGIONS, type Camp, type OverworldData, type RegionId } from './overworld';
import { NPCS } from './quests';
import { bossAway, bossRankNext } from './rematch';
import type { Profile } from './save';

export interface Commissione {
  id: string;
  npc: string;
  /** indice della richiesta (per la frase) */
  r: number;
  item: string;
  n: number;
  coins: number;
  xp: number;
  /** semi in regalo */
  seme?: string;
  fatta: boolean;
}

export interface Taglia {
  id: string;
  kind: 'campione' | 'boss';
  /** mostro o boss */
  enemy: string;
  region: RegionId;
  /** nome del ricercato */
  name: string;
  trait?: EliteTrait;
  /** indice del reato */
  c: number;
  coins: number;
  xp: number;
  mat?: { id: string; n: number };
  /** abbattuto */
  presa: boolean;
  riscossa: boolean;
}

export interface BachecaState {
  day: string;
  com: Commissione[];
  tag: Taglia[];
  /** i fogli di oggi sono stati letti: i covi compaiono sulla mappa */
  letta?: boolean;
}

type Tipo = 'orto' | 'pesce' | 'piatto' | 'materiale';
interface Richiesta {
  npc: string;
  item: string;
  n: [number, number];
  /** fama da cui si può chiedere */
  fama: number;
  tipo: Tipo;
  frase: string;
}
export const RICHIESTE: Richiesta[] = [
  { npc: 'berta', item: 'zucca', n: [1, 2], fama: 1, tipo: 'orto', frase: 'Voglio fare la torta di mia madre. La ricetta ce l’ho, le ginocchia per zappare no.' },
  { npc: 'ortensia', item: 'carota', n: [3, 5], fama: 1, tipo: 'orto', frase: 'Il mio asino non tira il carro se non vede una carota. E ne vuole più di una.' },
  { npc: 'antonella', item: 'cipolla', n: [4, 6], fama: 1, tipo: 'orto', frase: 'Stasera zuppa per tutta la locanda, e la dispensa piange. Per le cipolle, appunto.' },
  { npc: 'fabio', item: 'pomodoro', n: [3, 5], fama: 1, tipo: 'orto', frase: 'Qualcuno ha detto che la mia cucina è pallida. Mi serve del rosso.' },
  { npc: 'tito', item: 'fragole', n: [3, 5], fama: 1, tipo: 'orto', frase: 'Pago con la mia paghetta! …E con quella di mio cugino.' },
  { npc: 'mirta', item: 'erbe', n: [4, 6], fama: 1, tipo: 'orto', frase: 'Rosmarino, salvia, timo. Fresche, non quelle appese da tre inverni.' },
  { npc: 'becchino', item: 'cavolo', n: [2, 3], fama: 1, tipo: 'orto', frase: 'Al cimitero non cresce niente. Cioè, qualcosa cresce, ma non si mangia.' },
  { npc: 'capitano', item: 'farina', n: [3, 5], fama: 1, tipo: 'orto', frase: 'La guardia marcia sul pane. Senza farina la guardia si siede.' },
  { npc: 'fabio', item: 'trota', n: [2, 3], fama: 1, tipo: 'pesce', frase: 'Un cliente chiede trota da tre giorni. Oggi gli dico che arriva.' },
  { npc: 'becchino', item: 'anguilla', n: [2, 3], fama: 4, tipo: 'pesce', frase: 'Mi piacciono le anguille. Sono di poche parole.' },
  { npc: 'cuoca', item: 'luccio', n: [1, 2], fama: 3, tipo: 'pesce', frase: 'Un luccio intero, con tutti i denti. I denti sono per fare scena.' },
  { npc: 'mercante', item: 'pesce-oasi', n: [1, 2], fama: 8, tipo: 'pesce', frase: 'Ho un compratore al nord che non ha mai visto la sabbia. Pagherà per l’odore.' },
  { npc: 'cacciatrice', item: 'stufato', n: [1, 2], fama: 1, tipo: 'piatto', frase: 'Tre giorni di appostamento e solo pane secco. Portami qualcosa di caldo.' },
  { npc: 'bardo', item: 'focaccia', n: [2, 3], fama: 1, tipo: 'piatto', frase: 'L’ispirazione viene a stomaco pieno. Il mio è una sala da concerto vuota.' },
  { npc: 'sindaco', item: 'crostata', n: [1, 1], fama: 1, tipo: 'piatto', frase: 'Riunione del consiglio. Con un dolce litigano a bocca piena, e si capisce meno.' },
  { npc: 'fabbro', item: 'zuppa-cipolle', n: [1, 2], fama: 2, tipo: 'piatto', frase: 'Accanto alla forgia si suda. Mi serve una zuppa che faccia sudare di più.' },
  { npc: 'cecilia', item: 'frittelle', n: [2, 2], fama: 2, tipo: 'piatto', frase: 'Non sono per me. Va bene, sono per me.' },
  { npc: 'fabbro', item: 'ferro-grezzo', n: [3, 5], fama: 1, tipo: 'materiale', frase: 'Cinquanta ferri di cavallo per domani e ferro per dieci. Fai il conto tu.' },
  { npc: 'ginevra', item: 'quarzo', n: [1, 2], fama: 2, tipo: 'materiale', frase: 'Bottoni di quarzo, li vogliono tutte. Il quarzo invece non lo porta nessuno.' },
  { npc: 'aurelio', item: 'argento-lunare', n: [2, 3], fama: 5, tipo: 'materiale', frase: 'Una cornice d’argento per un quadro che vale meno della cornice. L’arte è così.' },
  { npc: 'maestra', item: 'quarzo', n: [2, 3], fama: 3, tipo: 'materiale', frase: 'Il Grimorio scricchiola. Servono cristalli per tenere ferme le pagine più nervose.' },
].filter((r) => ITEM_BY_ID[r.item] && NPCS[r.npc]) as Richiesta[];

/** Perché è ricercato: finiscono tutte sul manifesto. */
export const REATI = [
  'Ha svaligiato tre carri di mele. Le mele non le ha neanche mangiate.',
  'Ha rapito la capra del sindaco. La capra è tornata, lui no.',
  'Fa pagare il pedaggio su una strada che non è sua.',
  'Ha bevuto il pozzo dei prati. Tutto.',
  'Ha spaventato il postino: da un mese non arrivano lettere.',
  'Dorme nei granai e russa: le galline non fanno più uova.',
  'Ha rubato la campana della cappella e la suona di notte.',
  'Si è dichiarato re del bosco. Il bosco non è d’accordo.',
  'Ha morso il fabbro. Il fabbro ha morso lui. È finita in parità.',
  'Collezionava stivali. Con dentro i proprietari.',
];
const REATO_BOSS = ['È tornato nella sua tana, e la strada lì vicino è deserta.', 'I viandanti fanno il giro lungo pur di non passargli davanti.', 'Qualcuno deve ricordargli chi comanda qui.'];

export const reato = (t: Taglia) => (t.kind === 'boss' ? REATO_BOSS[t.c % REATO_BOSS.length] : REATI[t.c % REATI.length]);

function seeded(s: string) {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  x >>>= 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/** Dove sta un boss (tana, grotta, o in giro). */
export function casaBoss(id: string): RegionId | null {
  if (errante(id)) return null;
  return LAIRS[id]?.region ?? CAVE_BOSSES[id] ?? null;
}

const scala = (fame: number) => 1 + Math.min(fame, 30) * 0.05;

export function commissioniDi(day: string, fame: number, daily: DailyState | undefined): Commissione[] {
  const rnd = seeded(`${day}:commissioni`);
  for (let i = 0; i < 3; i++) rnd();
  const chiesti = new Set((daily?.tasks ?? []).map((t) => t.kind));
  const pescabile = (id: string) => Object.entries(FISH_BY_REGION).some(([r, l]) => REGIONS[r as RegionId].tier <= fame + 1 && l!.some(([f]) => f === id));
  let pool = RICHIESTE.map((r, i) => ({ r, i })).filter(({ r }) => r.fama <= fame && !(r.tipo === 'pesce' && (chiesti.has('pesca') || !pescabile(r.item))) && !(r.tipo === 'piatto' && chiesti.has('cucina')));
  const out: Commissione[] = [];
  const tipi = new Set<Tipo>();
  while (out.length < 3 && pool.length) {
    // un tipo diverso per ogni foglio, finché ce ne sono
    const fresh = pool.filter(({ r }) => !tipi.has(r.tipo));
    const from = fresh.length ? fresh : pool;
    const { r, i } = from[Math.floor(rnd() * from.length)];
    tipi.add(r.tipo);
    pool = pool.filter((q) => q.r.npc !== r.npc && q.r.item !== r.item);
    const n = r.n[0] + Math.floor(rnd() * (r.n[1] - r.n[0] + 1));
    const coins = Math.round((30 + ITEM_BY_ID[r.item].price * n * 2.2) * scala(fame));
    const c: Commissione = { id: `${day}-c${out.length}`, npc: r.npc, r: i, item: r.item, n, coins, xp: Math.round(coins * 0.8), fatta: false };
    if (rnd() < 0.5) c.seme = COLTURE[Math.floor(rnd() * COLTURE.length)].id;
    out.push(c);
  }
  return out;
}

export function taglieDi(day: string, p: Pick<Profile, 'fame' | 'bosses' | 'bossRanks' | 'tempo' | 'cubs'> & Profile, daily: DailyState | undefined): Taglia[] {
  const rnd = seeded(`${day}:taglie`);
  for (let i = 0; i < 3; i++) rnd();
  const fame = p.fame;
  const bestia = daily?.tasks.find((t) => t.kind === 'tipo')?.arg;
  let regs = (Object.keys(REGIONS) as RegionId[]).filter((r) => REGIONS[r].enemies.length && REGIONS[r].tier <= fame + 1);
  if (!regs.length) regs = ['prati'];
  const out: Taglia[] = [];
  const usati = new Set<string>();
  for (let k = 0; k < 2; k++) {
    const free = regs.filter((r) => !out.some((t) => t.region === r));
    // la seconda preferisce le terre più lontane fra quelle alla portata
    const from = free.length ? free : regs;
    const hard = [...from].sort((a, b) => REGIONS[b].tier - REGIONS[a].tier).slice(0, Math.max(1, Math.ceil(from.length / 2)));
    const pickFrom = k ? hard : from;
    const region = pickFrom[Math.floor(rnd() * pickFrom.length)];
    const pool = [...new Set(REGIONS[region].enemies)].filter((e) => e !== bestia && !usati.has(e));
    const list = pool.length ? pool : REGIONS[region].enemies;
    const enemy = list[Math.floor(rnd() * list.length)];
    usati.add(enemy);
    // due ricercati mai con lo stesso tratto
    let trait = pickTrait(ENEMY_BY_ID[enemy], rnd);
    for (let n = 0; n < 8 && out.some((t) => t.trait === trait); n++) trait = pickTrait(ENEMY_BY_ID[enemy], rnd);
    const name = eliteName(trait, rnd);
    const tier = REGIONS[region].tier;
    const coins = Math.round((90 + tier * 24) * (0.9 + rnd() * 0.25));
    out.push({ id: `${day}:${region}:${enemy}:${trait}:${name.split(' ')[0]}`, kind: 'campione', enemy, region, name, trait, c: Math.floor(rnd() * REATI.length), coins, xp: Math.round(coins * 0.9), mat: { id: TRAITS[trait].drop, n: tier >= 8 ? 2 : 1 }, presa: false, riscossa: false });
  }
  // un boss: prima quelli che oggi sono nella tana, poi gli altri (tornano entro un giorno di gioco)
  const boss = [...Object.keys(LAIRS), ...Object.keys(CAVE_BOSSES)].filter((b) => ENEMY_BY_ID[b] && REGIONS[casaBoss(b)!].tier <= fame + 1);
  const qui = boss.filter((b) => !bossAway(p, b));
  const from = qui.length ? qui : boss;
  if (from.length) {
    const enemy = from[Math.floor(rnd() * from.length)];
    const region = casaBoss(enemy)!;
    const tier = REGIONS[region].tier + bossRankNext(p, enemy);
    const coins = Math.round((180 + tier * 34) * (0.9 + rnd() * 0.2));
    out.push({ id: `${day}:boss:${enemy}`, kind: 'boss', enemy, region, name: ENEMY_BY_ID[enemy].name, c: Math.floor(rnd() * 3), coins, xp: Math.round(coins * 0.8), mat: { id: 'scaglia-antica', n: 1 }, presa: false, riscossa: false });
  }
  return out;
}

/** La bacheca di oggi: se il giorno è cambiato, fogli nuovi. Una taglia presa e non riscossa non si perde. */
export function ensureBacheca(p: Profile, day: string): BachecaState {
  const cur = p.bacheca;
  if (cur && cur.day === day) return cur;
  const vecchie = (cur?.tag ?? []).filter((t) => t.presa && !t.riscossa).slice(0, 3);
  return (p.bacheca = { day, com: commissioniDi(day, p.fame, p.daily), tag: [...vecchie, ...taglieDi(day, p, p.daily)] });
}

// ───────────────────────── commissioni ─────────────────────────

/** Quanti ne ha: nella bisaccia, o nella sacca se è un materiale. */
export const quanti = (p: Pick<Profile, 'inv' | 'mat'>, id: string) => (isMat(id) ? matCount(p, id) : countItem(p.inv, id));

/** Consegna: roba via e ricompensa nello stesso momento. Restituisce il perché no, o null. */
export function consegna(p: Profile, c: Commissione): string | null {
  if (c.fatta) return 'Già consegnata';
  if (quanti(p, c.item) < c.n) return `Te ne mancano ${c.n - quanti(p, c.item)}`;
  if (isMat(c.item)) {
    if (!takeMats(p, { [c.item]: c.n })) return 'Non ne hai abbastanza';
  } else if (!removeItem(p.inv, c.item, c.n)) return 'Non ne hai abbastanza';
  c.fatta = true;
  p.coins += c.coins;
  if (c.seme && COLTURA_BY_ID[c.seme]) {
    const s = orto(p).semi;
    s[c.seme] = Math.min(MAX_SEMI, (s[c.seme] ?? 0) + 3);
  }
  addBond(p, c.npc, 5);
  p.stat.commissioni = (p.stat.commissioni ?? 0) + 1;
  return null;
}

// ───────────────────────── taglie ─────────────────────────

/** Un ricercato da far comparire nel mondo. */
export interface Ricercato {
  id: string;
  enemy: string;
  region: RegionId;
  trait: EliteTrait;
  name: string;
}

export const ricercati = (b: BachecaState | undefined): Ricercato[] =>
  (b?.tag ?? []).filter((t) => t.kind === 'campione' && !t.presa && t.trait).map((t) => ({ id: t.id, enemy: t.enemy, region: t.region, trait: t.trait!, name: t.name }));

/** Il campo in cui si nasconde: sempre lo stesso per la stessa taglia (anche sulla mappa e in due). */
export function covo(d: Pick<OverworldData, 'camps'>, r: Pick<Ricercato, 'id' | 'region'>): Camp | null {
  const tutti = d.camps.filter((c) => c.region === r.region && !c.boss);
  // meglio dove non c'è già un altro campione: il ricercato si riconosce subito
  const soli = tutti.filter((c) => !c.elite);
  const camps = soli.length ? soli : tutti;
  return camps.length ? camps[Math.floor(seeded(`${r.id}:covo`)() * camps.length)] : null;
}

/** Un mostro è caduto: la taglia (se c'è) è compiuta. */
export function presaTaglia(b: BachecaState | undefined, e: { defId: string; wanted?: string; boss?: boolean }): Taglia | null {
  const t = b?.tag.find((x) => !x.presa && (x.kind === 'boss' ? !!e.boss && x.enemy === e.defId : !!e.wanted && x.id === e.wanted));
  if (!t) return null;
  t.presa = true;
  return t;
}

export function riscuoti(p: Profile, t: Taglia): string | null {
  if (t.riscossa) return 'Già riscossa';
  if (!t.presa) return 'È ancora in libertà';
  t.riscossa = true;
  p.coins += t.coins;
  if (t.mat) addMat(p, t.mat.id, t.mat.n);
  p.stat.taglie = (p.stat.taglie ?? 0) + 1;
  return null;
}

/** C'è qualcosa da fare subito alla bacheca (consegnare o riscuotere). */
export function daRitirare(p: Profile): number {
  const b = p.bacheca;
  if (!b) return 0;
  return b.com.filter((c) => !c.fatta && quanti(p, c.item) >= c.n).length + b.tag.filter((t) => t.presa && !t.riscossa).length;
}

// ───────────────────────── pulizia ─────────────────────────

const fin = (v: unknown): v is number => typeof v === 'number' && isFinite(v) && v >= 0;
const REG = (r: unknown): r is RegionId => typeof r === 'string' && !!REGIONS[r as RegionId];

/** Ricercati arrivati dall'altro giocatore: solo mostri veri, pochi, col nome pulito. */
export function cleanRicercati(raw: unknown): Ricercato[] {
  return (Array.isArray(raw) ? raw : [])
    .slice(0, 6)
    .filter((r) => r && typeof r === 'object' && typeof r.id === 'string' && r.id.length < 90 && ENEMY_BY_ID[r.enemy] && !ENEMY_BY_ID[r.enemy].boss && REG(r.region) && TRAITS[r.trait as EliteTrait] && typeof r.name === 'string')
    .map((r) => ({ id: r.id, enemy: r.enemy, region: r.region, trait: r.trait, name: r.name.replace(/[<>]/g, '').slice(0, 32) }));
}

export function cleanBacheca(raw: unknown): BachecaState | undefined {
  const r = raw as Partial<BachecaState> | null | undefined;
  if (!r || typeof r !== 'object' || typeof r.day !== 'string' || !Array.isArray(r.com) || !Array.isArray(r.tag)) return undefined;
  const com = (r.com as Partial<Commissione>[])
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string' && typeof c.npc === 'string' && NPCS[c.npc] && typeof c.item === 'string' && ITEM_BY_ID[c.item] && fin(c.n) && c.n >= 1 && fin(c.coins) && fin(c.xp))
    .slice(0, 6)
    .map((c) => ({ id: c.id!, npc: c.npc!, r: fin(c.r) ? c.r : 0, item: c.item!, n: Math.min(20, Math.floor(c.n!)), coins: Math.min(5000, c.coins!), xp: Math.min(5000, c.xp!), ...(c.seme && COLTURA_BY_ID[c.seme] ? { seme: c.seme } : {}), fatta: c.fatta === true }));
  const tag = (r.tag as Partial<Taglia>[])
    .filter((t) => t && typeof t === 'object' && typeof t.id === 'string' && (t.kind === 'boss' || (t.kind === 'campione' && t.trait && TRAITS[t.trait])) && typeof t.enemy === 'string' && ENEMY_BY_ID[t.enemy] && REG(t.region) && typeof t.name === 'string' && fin(t.coins) && fin(t.xp))
    .slice(0, 8)
    .map((t) => ({ id: t.id!, kind: t.kind!, enemy: t.enemy!, region: t.region!, name: t.name!, ...(t.trait ? { trait: t.trait } : {}), c: fin(t.c) ? Math.floor(t.c) : 0, coins: Math.min(9000, t.coins!), xp: Math.min(9000, t.xp!), ...(t.mat && MAT_BY_ID[t.mat.id] && fin(t.mat.n) ? { mat: { id: t.mat.id, n: Math.min(5, Math.floor(t.mat.n)) } } : {}), presa: t.presa === true, riscossa: t.riscossa === true }));
  return { day: r.day, com, tag, ...(r.letta === true ? { letta: true } : {}) };
}

