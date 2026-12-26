// Il mistero di Pietranera: indizi, bivi morali, finali, visioni, scene dei boss e villaggio che cambia.
// Solo dati e regole: nessuna grafica, si testa senza browser.
//
// La storia segreta: prima che Pietranera esistesse, queste terre erano di Vigilio, il Re Senza
// Sepolcro, un re che comprò alla morte il diritto di non essere mai sepolto. Per fermarlo, sette
// bestie antiche (le Ombre) furono legate a un sigillo come catene viventi, e sopra il sigillo fu
// costruita la fontana della piazza. Per trecento inverni Vigilio ha sussurrato alle sue catene
// finché sono impazzite: ogni Ombra abbattuta è una catena spezzata. Chi ha svegliato le Ombre
// non voleva distruggere il villaggio: voleva che qualcuno venisse a ucciderle.
import type { RegionId } from './overworld';

// ───────────────────────── stato nel salvataggio ─────────────────────────

/** Amicizia con un abitante: punti (0-100), ultimo giorno di chiacchiere e di regalo. */
export interface Bond {
  p: number;
  day?: string;
  gift?: string;
}

/** Tutto ciò che la storia ricorda: sta in un solo campo del profilo. */
export interface StoryState {
  /** indizi letti */
  indizi: string[];
  /** bivi morali: id del bivio → id dell'opzione scelta */
  scelte: Record<string, string>;
  /** amicizie con gli abitanti */
  legami: Record<string, Bond>;
  /** visioni già viste */
  visioni: string[];
  /** scene d'ingresso dei boss già viste (la seconda volta sono più brevi) */
  intro: string[];
  /** doni delle amicizie già ricevuti, come "npc:livello" */
  doni: string[];
  /** ultimo giorno in cui un amico è accorso in battaglia, per npc */
  aiuti: Record<string, string>;
  /** finale raggiunto */
  finale?: string;
}

export function newStory(): StoryState {
  return { indizi: [], scelte: {}, legami: {}, visioni: [], intro: [], doni: [], aiuti: {} };
}

const strList = (v: unknown, max = 200) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(0, max) : []);

/** Ripulisce lo stato letto dal salvataggio: tutto quello che manca o è rotto torna vuoto. */
export function cleanStory(raw: unknown): StoryState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const s = newStory();
  s.indizi = strList(r.indizi).filter((id) => CLUE_BY_ID[id]);
  s.visioni = strList(r.visioni);
  s.intro = strList(r.intro);
  s.doni = strList(r.doni);
  if (r.scelte && typeof r.scelte === 'object')
    for (const [k, v] of Object.entries(r.scelte as Record<string, unknown>)) if (typeof v === 'string' && BIVIO_BY_ID[k]?.options.some((o) => o.id === v)) s.scelte[k] = v;
  if (r.legami && typeof r.legami === 'object')
    for (const [k, v] of Object.entries(r.legami as Record<string, unknown>)) {
      const b = v as Partial<Bond> | null;
      if (!b || typeof b.p !== 'number' || !isFinite(b.p)) continue;
      s.legami[k] = { p: Math.max(0, Math.min(100, Math.round(b.p))) };
      if (typeof b.day === 'string') s.legami[k].day = b.day;
      if (typeof b.gift === 'string') s.legami[k].gift = b.gift;
    }
  if (r.aiuti && typeof r.aiuti === 'object') for (const [k, v] of Object.entries(r.aiuti as Record<string, unknown>)) if (typeof v === 'string') s.aiuti[k] = v;
  if (typeof r.finale === 'string' && ENDING_BY_ID[r.finale]) s.finale = r.finale;
  return s;
}

/** Ciò che serve del profilo (tenuto separato per i test). */
export interface StoryProfile {
  coins: number;
  quests: Record<string, { s: string }>;
  bosses: string[];
  heroes: Record<string, { skins?: string[] }>;
  storia?: StoryState;
}

export const story = (p: StoryProfile): StoryState => (p.storia ??= newStory());
export const done = (p: StoryProfile, q: string) => p.quests[q]?.s === 'fatta';

// ───────────────────────── luoghi della storia ─────────────────────────

/** Un luogo della storia agganciato a qualcosa che già esiste sulla mappa (mai coordinate fisse). */
export interface SpotAnchor {
  kind: 'landmark' | 'npc' | 'prop' | 'lair';
  id: string;
}

export interface StorySpot {
  id: string;
  name: string;
  anchor: SpotAnchor;
  /** spostamento in caselle dal punto d'aggancio (si cerca poi la casella libera più vicina) */
  dx: number;
  dz: number;
  /** colore del segno nel mondo */
  color: string;
  /** testo del pulsante "usa" */
  action: string;
}

export const SPOTS: StorySpot[] = [
  { id: 'fontana', name: 'Fontana del Giuramento', anchor: { kind: 'prop', id: 'fontana' }, dx: 0, dz: 2.6, color: '#7dffcf', action: 'Guarda la fontana' },
  { id: 'quercia-lettera', name: 'Radici della Quercia', anchor: { kind: 'landmark', id: 'quercia-cava' }, dx: 2, dz: 2, color: '#ffd166', action: 'Fruga tra le radici' },
  { id: 'torre-lapide', name: 'Lapide spezzata', anchor: { kind: 'landmark', id: 'torre' }, dx: -3, dz: 2, color: '#b98cff', action: 'Tocca la lapide' },
  { id: 'lago-bottiglia', name: 'Riva del Lago Nero', anchor: { kind: 'landmark', id: 'lago-nero' }, dx: 0, dz: 5, color: '#7fd6ff', action: 'Raccogli la bottiglia' },
  { id: 'cratere-tavola', name: 'Tavola di basalto', anchor: { kind: 'landmark', id: 'cratere' }, dx: -3, dz: 3, color: '#ff8a3c', action: 'Leggi le incisioni' },
  { id: 'oasi-pergamena', name: 'Colonna sepolta', anchor: { kind: 'landmark', id: 'oasi' }, dx: 3, dz: -2, color: '#ffd23f', action: 'Scava nella sabbia' },
  { id: 'gelo-runa', name: 'Runa nel ghiaccio', anchor: { kind: 'landmark', id: 'lago-gelato' }, dx: 3, dz: 3, color: '#bfe8ff', action: 'Tocca la runa' },
  { id: 'fungo-radice', name: 'Radice che pulsa', anchor: { kind: 'landmark', id: 'fungo-antico' }, dx: -3, dz: 2, color: '#b46aff', action: 'Tocca la radice' },
  // le tre pietre del giuramento (capitolo finale)
  { id: 'pietra-ovest', name: 'Pietra del Giuramento (ovest)', anchor: { kind: 'landmark', id: 'quercia-cava' }, dx: -3, dz: -2, color: '#7dffcf', action: 'Tocca la pietra' },
  { id: 'pietra-nord', name: 'Pietra del Giuramento (nord)', anchor: { kind: 'landmark', id: 'torre' }, dx: 3, dz: -3, color: '#7dffcf', action: 'Tocca la pietra' },
  { id: 'pietra-est', name: 'Pietra del Giuramento (est)', anchor: { kind: 'landmark', id: 'cratere' }, dx: 3, dz: -2, color: '#7dffcf', action: 'Tocca la pietra' },
  // missioni personali
  { id: 'tomba-senza-nome', name: 'Tomba senza nome', anchor: { kind: 'landmark', id: 'torre' }, dx: -2, dz: 5, color: '#b8c4ff', action: 'Ascolta la tomba' },
  { id: 'nascondiglio-tito', name: 'Cespuglio che si muove', anchor: { kind: 'landmark', id: 'quercia-cava' }, dx: 4, dz: -3, color: '#ffd166', action: 'Guarda dietro il cespuglio' },
  { id: 'pietra-canto', name: 'Pietra che canta', anchor: { kind: 'landmark', id: 'ponte' }, dx: -3, dz: -2, color: '#ffd166', action: 'Ascolta la pietra' },
  { id: 'rifugio-ilario', name: 'Rifugio sotto la roccia', anchor: { kind: 'landmark', id: 'cratere' }, dx: -4, dz: -3, color: '#ff8a3c', action: 'Entra nel rifugio' },
  { id: 'elmo-annegato', name: 'Elmo nel fango', anchor: { kind: 'landmark', id: 'lago-nero' }, dx: -4, dz: 3, color: '#7fd6ff', action: 'Raccogli l’elmo' },
  { id: 'nido-mirta', name: 'Aiuola della sorella', anchor: { kind: 'npc', id: 'mirta' }, dx: 2, dz: 1, color: '#7dff9a', action: 'Pianta il seme' },
  // i capitoli degli eroi leggendari
  { id: 'trono-corvi', name: 'Trono dei Corvi', anchor: { kind: 'landmark', id: 'torre' }, dx: 0, dz: -4, color: '#9b5de5', action: 'Siediti sul trono' },
  { id: 'stella-caduta', name: 'Stella caduta', anchor: { kind: 'landmark', id: 'lago-gelato' }, dx: -3, dz: -3, color: '#d8d0ff', action: 'Raccogli la stella' },
  { id: 'uovo-drago', name: 'Guscio d’uovo di drago', anchor: { kind: 'landmark', id: 'cratere' }, dx: 0, dz: 5, color: '#ff5a00', action: 'Tocca il guscio' },
  { id: 'citta-sommersa', name: 'Campanile sommerso', anchor: { kind: 'landmark', id: 'lago-nero' }, dx: 4, dz: -3, color: '#3ad8ff', action: 'Suona la campana' },
  { id: 'meridiana', name: 'Meridiana del Sole', anchor: { kind: 'landmark', id: 'oasi' }, dx: -3, dz: 3, color: '#ffe066', action: 'Leggi la meridiana' },
];
export const SPOT_BY_ID: Record<string, StorySpot> = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

// ───────────────────────── indizi del mistero ─────────────────────────

export interface ClueDef {
  id: string;
  title: string;
  /** che cos'è: lettera, libro, rovina, frammento */
  kind: 'lettera' | 'libro' | 'rovina' | 'frammento' | 'segreto';
  text: string;
  /** dove si trova: un luogo (da toccare), un boss (cade da lui), un'amicizia o un bivio */
  spot?: string;
  boss?: string;
  bond?: { npc: string; level: number };
  /** quando compare (missione fatta) */
  after?: string;
}

export const CLUES: ClueDef[] = [
  {
    id: 'lettera-fontana',
    title: 'Lettera senza firma',
    kind: 'lettera',
    spot: 'fontana',
    after: 'granaio',
    text: '«A chi verrà dopo di me. La fontana non dà acqua: dà tempo. Ogni goccia che cade è un giorno in più in cui Lui resta sotto. Se l’acqua si fa nera, non bevetela. Se la pietra si crepa, contate le Ombre che restano.» La carta è vecchia di secoli, ma l’inchiostro è ancora umido.',
  },
  {
    id: 'cronaca-quercia',
    title: 'Cronaca dei cacciatori',
    kind: 'libro',
    spot: 'quercia-lettera',
    after: 'quercia',
    text: 'Un quaderno di cuoio tra le radici: «Il Re dei Ratti non è nato topo. Era il cane del castellano, legato alla prima catena perché fedele. Giurò di rosicchiare chiunque si avvicinasse al sigillo. Adesso rosicchia chiunque.»',
  },
  {
    id: 'frammento-ratto',
    title: 'Primo anello di catena',
    kind: 'frammento',
    boss: 'boss-ratto',
    text: 'Dalla corona di paglia del Re dei Ratti è caduto un anello di ferro nero, freddo come una lapide. Inciso all’interno: «I». Quando lo stringi, dalla piazza del villaggio arriva un rumore di pietra che si spacca.',
  },
  {
    id: 'bottiglia-lago',
    title: 'Messaggio nella bottiglia',
    kind: 'lettera',
    spot: 'lago-bottiglia',
    after: 'regina',
    text: '«La Regina delle Volte tesseva le reti sopra il sigillo perché nessuno cadesse dentro. Le abbiamo pagate con le nostre lacrime, una all’anno. Se un giorno smetterà di tessere per noi, vorrà dire che qualcuno le ha parlato da sotto. — Ultima sacerdotessa del lago»',
  },
  {
    id: 'frammento-cavaliere',
    title: 'Il giuramento del Cavaliere',
    kind: 'frammento',
    boss: 'boss-cavaliere',
    text: 'Dentro l’elmo del Cavaliere d’Ossa, graffiato con la punta di una spada: «Proteggerò il villaggio dal re che dorme sotto la fontana.» Le ultime parole sono state raschiate via, e sopra qualcuno ha scritto: «quale villaggio? quale re?»',
  },
  {
    id: 'lapide-torre',
    title: 'La lapide spezzata',
    kind: 'rovina',
    spot: 'torre-lapide',
    after: 'cavaliere',
    text: 'Sulla lapide c’è un nome cancellato a martellate e una data: l’anno in cui fu fondata Pietranera. Sotto, in lettere più piccole: «Qui NON giace Vigilio, che non volle giacere.»',
  },
  {
    id: 'tavola-cratere',
    title: 'La tavola di basalto',
    kind: 'rovina',
    spot: 'cratere-tavola',
    after: 'cuore',
    text: 'Sette figure incise attorno a un cerchio: un ratto, un ragno, un cavaliere, un cuore di fuoco, uno scorpione, un drago, un fungo. In mezzo al cerchio un re senza volto, con la corona rovesciata. Sette catene vanno dalle bestie al re. Una scritta: «Finché le catene vivono, Lui non vive.»',
  },
  {
    id: 'pergamena-oasi',
    title: 'Pergamena dell’oasi',
    kind: 'libro',
    spot: 'oasi-pergamena',
    after: 'sabbie',
    text: '«Il Re Vigilio comprò dalla Morte il diritto di non essere sepolto. La Morte accettò, ma pretese un prezzo: finché non avrà una tomba, non avrà pace. Per questo non può essere ucciso, solo legato. E chi lo seppellisce davvero, con il suo nome e con le sue mani, lo libera e ci libera.»',
  },
  {
    id: 'runa-gelo',
    title: 'La runa nel ghiaccio',
    kind: 'rovina',
    spot: 'gelo-runa',
    after: 'brina',
    text: 'Sotto il ghiaccio c’è un uomo con un mantello da mercante, congelato mentre scappava. Stringe un registro: nomi, cifre e la parola «anime» scritta cento volte. In fondo, un sigillo di ceralacca viola. Lo stesso che usa il Collezionista.',
  },
  {
    id: 'radice-fungo',
    title: 'La radice che ricorda',
    kind: 'rovina',
    spot: 'fungo-radice',
    after: 'madre',
    text: 'La radice pulsa come un cuore. Quando la tocchi, una voce di donna, antica e stanca: «Ho seminato le Ombre per legarlo, non per punire voi. Ora che sono caduta, la settima catena è spezzata. Correte alla fontana. Correte.»',
  },
  {
    id: 'diario-berta',
    title: 'Il diario della nonna di Berta',
    kind: 'segreto',
    bond: { npc: 'berta', level: 3 },
    text: 'Berta ti affida un diario rilegato in pelle: «Mia nonna era la custode della fontana. Ogni sera versava un mestolo d’acqua sul selciato e diceva un nome sottovoce. Io ero piccola e non l’ho mai capito. Il nome era… Vigilio Malaterra.»',
  },
  {
    id: 'confessione',
    title: 'La confessione del Collezionista',
    kind: 'segreto',
    bond: { npc: 'collezionista', level: 2 },
    text: '«Sì, compravo anime. Non per me: per Lui. Ogni anima venduta era una goccia d’inchiostro con cui il Re riscriveva le sue catene. Mi aveva promesso un posto alla sua tavola. Ma ho visto il suo volto, una volta. Non ha volto. Non c’è nessuna tavola.»',
  },
];
export const CLUE_BY_ID: Record<string, ClueDef> = Object.fromEntries(CLUES.map((c) => [c.id, c]));

/** Il segreto che si scopre con tutti gli indizi. */
export const SECRET = {
  title: 'Il nome vero',
  text: 'Gli indizi si incastrano come le pietre di un arco. Il Re Senza Sepolcro si chiama Vigilio Malaterra, ed è stato il primo signore di queste terre. Non può essere ucciso: solo legato, oppure sepolto. Se qualcuno pronuncerà il suo nome davanti a una fossa scavata da mani che hanno seppellito mille morti, Vigilio avrà finalmente la tomba che ha rifiutato… e le sette Ombre potranno riposare.',
};

export function cluesFound(p: StoryProfile): number {
  return story(p).indizi.length;
}
export function hasSecret(p: StoryProfile): boolean {
  return CLUES.every((c) => story(p).indizi.includes(c.id));
}
/** Un indizio è "pronto": si può trovare adesso (il luogo è aperto, il boss è caduto, l'amicizia basta). */
export function clueAvailable(p: StoryProfile, c: ClueDef, hearts: (npc: string) => number): boolean {
  if (story(p).indizi.includes(c.id)) return false;
  if (c.after && !done(p, c.after)) return false;
  if (c.boss) return p.bosses.includes(c.boss);
  if (c.bond) return hearts(c.bond.npc) >= c.bond.level;
  return true;
}
export function addClue(p: StoryProfile, id: string): boolean {
  const s = story(p);
  if (!CLUE_BY_ID[id] || s.indizi.includes(id)) return false;
  s.indizi.push(id);
  return true;
}

// ───────────────────────── il sigillo ─────────────────────────

/** Le sette catene: i boss della storia principale. */
export const CHAINS = ['boss-ratto', 'boss-ragno', 'boss-cavaliere', 'boss-golem', 'boss-scorpione', 'boss-wyrm', 'boss-spore'];

/** Forza del sigillo, da 7 (intatto) a 0 (spezzato): ogni Ombra abbattuta lo indebolisce. */
export function sealStrength(p: StoryProfile): number {
  return CHAINS.filter((b) => !p.bosses.includes(b)).length;
}

/** Cosa si vede guardando la fontana, a seconda di quante catene restano. */
export function fountainText(p: StoryProfile): string {
  if (story(p).finale) return story(p).finale === 'corona' ? 'La fontana è asciutta. Sul fondo, la tua ombra porta una corona.' : 'L’acqua scorre limpida. Qualcuno ha lasciato dei fiori sul bordo.';
  const s = sealStrength(p);
  if (s === 7) return 'L’acqua della fontana scorre tranquilla. Sul bordo, sette incavi a forma di bestia: un ratto, un ragno, un cavaliere, un cuore, uno scorpione, un drago, un fungo.';
  if (s >= 5) return `Una crepa sottile attraversa la vasca. Degli incavi sul bordo, ${7 - s} si sono anneriti. L’acqua sa di ferro.`;
  if (s >= 3) return `Le crepe salgono lungo la colonna. ${7 - s} incavi su sette sono neri. Di notte, chi abita in piazza sente bussare da sotto il selciato.`;
  if (s >= 1) return `La pietra si è aperta come una ferita: ${s === 1 ? 'resta un solo incavo' : `restano solo ${s} incavi`} ancora chiar${s === 1 ? 'o' : 'i'}. L’acqua è nera e tiepida, e scorre all’insù.`;
  return 'Il sigillo è spezzato. La fontana è uno squarcio nel selciato, e dal buio sale una scala di pietra. Qualcuno, laggiù, ti sta aspettando.';
}

// ───────────────────────── bivi morali ─────────────────────────

export interface ChoiceEffect {
  /** misericordia (+) o durezza (−) */
  cuore?: number;
  /** patti oscuri */
  ombra?: number;
  coins?: number;
  potions?: number;
  /** punti d'amicizia per npc */
  bonds?: Record<string, number>;
  clue?: string;
  gear?: string;
}

export interface BivioOption {
  id: string;
  label: string;
  /** cosa risponde chi ti ha posto la scelta */
  reply: string;
  fx: ChoiceEffect;
}

export interface BivioDef {
  id: string;
  npc: string;
  title: string;
  /** quando si apre: missione fatta (o boss sconfitto) */
  after: string;
  text: string;
  options: BivioOption[];
}

export const BIVI: BivioDef[] = [
  {
    id: 'ladro-grano',
    npc: 'ortensia',
    title: 'Il ladro di grano',
    after: 'granaio',
    text: 'Ortensia tiene per il colletto un ragazzino magro come un chiodo, con le tasche piene di grano. «L’ho preso nel granaio che hai appena liberato! Viene dai prati bruciati, dice. Che ne facciamo? Decidi tu, eroe: io sono troppo arrabbiata.»',
    options: [
      { id: 'perdona', label: 'Lascialo andare, e dagli del pane', reply: 'Ortensia sbuffa, poi gli mette in mano una pagnotta. «Va’, prima che cambi idea.» Il ragazzino scappa, ma si volta a guardarti come si guarda un santo.', fx: { cuore: 1, bonds: { ortensia: -6, tito: 10 } } },
      { id: 'lavoro', label: 'Ripagherà lavorando nel campo', reply: '«Un mese a zappare le rape. Così impara.» Il ragazzino annuisce, serio. Ortensia è quasi contenta.', fx: { bonds: { ortensia: 10 } } },
      { id: 'capitana', label: 'Portalo dalla Capitana Ilde', reply: 'La Capitana ti allunga una moneta d’argento per il disturbo. Il ragazzino non piange, ma non ti guarda più.', fx: { ombra: 1, coins: 40, bonds: { capitano: 8, ortensia: 4, tito: -6 } } },
    ],
  },
  {
    id: 'uova-regina',
    npc: 'cacciatrice',
    title: 'Le uova della Regina',
    after: 'regina',
    text: 'Agnese ha le mani sporche di tela. «Nella tana della Regina ci sono le uova. Una cinquantina, grandi come mele. Se si schiudono, tra un anno la palude sarà di nuovo loro. Ma sono… piccoli. Non hanno fatto niente, ancora. Tu che dici?»',
    options: [
      { id: 'brucia', label: 'Bruciale tutte', reply: '«È la cosa giusta. Lo so che è la cosa giusta.» Agnese accende la torcia e non dice altro per tutto il giorno.', fx: { bonds: { cacciatrice: 8 } } },
      { id: 'risparmia', label: 'Risparmiale: sono solo piccoli', reply: 'Agnese ti guarda a lungo. «Allora le porto a Melusina. Lei saprà tenerle buone.» Più tardi, nella palude, i piccoli ragni tessono reti che fermano gli annegati.', fx: { cuore: 2, bonds: { melusina: 14, cacciatrice: -4 } } },
    ],
  },
  {
    id: 'ossa-cavaliere',
    npc: 'becchino',
    title: 'Le ossa del Cavaliere',
    after: 'cavaliere',
    text: 'Osvaldo si toglie il cilindro. «Le ossa del Cavaliere sono ancora sul lastricato. Un re, mille anni fa. Il Collezionista mi ha offerto trecento monete per lo scheletro intero. Trecento! Ma io sono un becchino, non un rigattiere. Dimmi tu.»',
    options: [
      { id: 'seppellisci', label: 'Seppelliscilo con onore', reply: 'Osvaldo scava tutta la notte. All’alba sulla tomba c’è una spada piantata nella terra, e per la prima volta da settimane il cimitero tace.', fx: { cuore: 1, bonds: { becchino: 16 } } },
      { id: 'vendi', label: 'Vendilo al Collezionista', reply: 'Il Collezionista conta le monete una a una e ti sorride con troppi denti. Osvaldo si rimette il cilindro senza dire niente.', fx: { ombra: 1, coins: 300, bonds: { becchino: -12, collezionista: 14 } } },
    ],
  },
  {
    id: 'patto-collezionista',
    npc: 'collezionista',
    title: 'Il patto del Collezionista',
    after: 'cavaliere',
    text: '«Un’anima come la tua vale un regno, eroe. Non te la chiedo tutta: solo un’ombra, un angolino che non userai mai. In cambio, seicento monete sonanti, e un segreto sul re che dorme sotto la vostra piazza.» Il registro è già aperto. La penna gocciola viola.',
    options: [
      { id: 'firma', label: 'Firma il patto', reply: '«Splendido.» La penna ti punge il dito. Senti freddo, poi niente. Il segreto te lo sussurra all’orecchio, con un alito che sa di terra.', fx: { ombra: 2, coins: 600, clue: 'confessione', bonds: { collezionista: 20 } } },
      { id: 'rifiuta', label: 'Rifiuta', reply: '«Peccato. Il registro resta aperto. Gli eroi cambiano idea, prima o poi.»', fx: { cuore: 1 } },
      { id: 'smaschera', label: 'Raccontalo alla Capitana Ilde', reply: 'Il Collezionista chiude il registro di scatto. «Delatore.» Da quel giorno, Ilde mette una guardia davanti alla sua bancarella. Ti ringrazia con una stretta di mano da spaccare le ossa.', fx: { cuore: 1, bonds: { capitano: 18, collezionista: -20 } } },
    ],
  },
  {
    id: 'cuore-lava',
    npc: 'cinerino',
    title: 'Il nucleo del Cuore di Lava',
    after: 'cuore',
    text: 'Il nucleo del Cuore di Lava brucia ancora, in una brocca di ferro. Cinerino lo guarda con gli occhi lucidi. «Con questo forgio un anello che spacca le montagne.» Ma Mirta ti ha scritto: «Arrivano i profughi del sud e l’inverno è vicino. Quel fuoco scalderebbe tutto il villaggio per dieci anni.»',
    options: [
      { id: 'forgia', label: 'Dallo a Cinerino per la forgia', reply: 'Cinerino batte il martello per tre giorni e tre notti. L’anello che ti consegna è caldo come una mano.', fx: { gear: 'anello-lava', bonds: { cinerino: 20, mirta: -6 } } },
      { id: 'villaggio', label: 'Portalo al villaggio per l’inverno', reply: 'Mirta mette il nucleo in un braciere al centro della piazza. Quella sera nessuno ha freddo, e i bambini dei profughi ballano attorno al fuoco.', fx: { cuore: 2, potions: 2, bonds: { mirta: 16, cinerino: -4 } } },
    ],
  },
  {
    id: 'profughi',
    npc: 'sindaco',
    title: 'I profughi del sud',
    after: 'sabbie',
    text: 'Il Podestà Ermenegildo agita una pergamena. «Quaranta profughi dalle Dune di Sale! Quaranta bocche! Il granaio è appena tornato pieno. Io dico di mandarli alla città vecchia, oltre i monti. Tu sei l’eroe: se dici di tenerli, il villaggio ti ascolterà. Ma le tende le paghi tu.»',
    options: [
      { id: 'accogli', label: 'Accoglili (100 monete per le tende)', reply: 'Le tende spuntano attorno alla piazza come funghi. Il Podestà brontola, ma la sera lo vedi portare coperte di nascosto.', fx: { cuore: 2, coins: -100, bonds: { sindaco: -4, mirta: 8, esploratrice: 12 } } },
      { id: 'respingi', label: 'Mandali alla città vecchia', reply: 'Il Podestà ti mette in mano cento monete «per il disturbo». I profughi ripartono all’alba. Selvaggia non ti saluta.', fx: { ombra: 1, coins: 100, bonds: { sindaco: 12, esploratrice: -10 } } },
    ],
  },
  {
    id: 'segreto-tito',
    npc: 'tito',
    title: 'Il segreto di Tito',
    after: 'p-tito-2',
    text: 'Tito ha le ginocchia sbucciate e una spada di legno spezzata. «Ti prego, ti prego, non dirlo alla Capitana che ti seguivo! Mi chiuderebbe in casa fino a cent’anni! Io… volevo solo vedere come si fa l’eroe.»',
    options: [
      { id: 'mantieni', label: 'Manterrò il segreto', reply: 'Tito ti abbraccia una gamba. «Giuro che non lo faccio più!» Lo rifarà. Ma adesso si fida di te più che di chiunque.', fx: { bonds: { tito: 16, capitano: -4 } } },
      { id: 'racconta', label: 'Ilde deve saperlo: è per il tuo bene', reply: 'Tito piange, poi si asciuga il naso. La Capitana non lo chiude in casa: lo mette in fila con le guardie. «Se vuoi fare l’eroe, prima impari a tenere lo scudo.»', fx: { cuore: 1, bonds: { tito: 4, capitano: 12 } } },
    ],
  },
];
export const BIVIO_BY_ID: Record<string, BivioDef> = Object.fromEntries(BIVI.map((b) => [b.id, b]));

/** Bivio in attesa con un abitante (uno alla volta). */
export function pendingBivio(p: StoryProfile, npc: string): BivioDef | null {
  const s = story(p);
  return BIVI.find((b) => b.npc === npc && !s.scelte[b.id] && (done(p, b.after) || p.bosses.includes(b.after))) ?? null;
}

/** Applica una scelta: la registra e restituisce gli effetti da eseguire (monete, amicizie, oggetti). */
export function choose(p: StoryProfile, bivio: string, opt: string): BivioOption | null {
  const b = BIVIO_BY_ID[bivio];
  const o = b?.options.find((x) => x.id === opt);
  const s = story(p);
  if (!b || !o || s.scelte[bivio]) return null;
  s.scelte[bivio] = opt;
  if (o.fx.coins) p.coins = Math.max(0, p.coins + o.fx.coins);
  if (o.fx.clue) addClue(p, o.fx.clue);
  return o;
}

/** Somma di misericordia e di patti oscuri delle scelte fatte. */
export function morality(p: StoryProfile): { cuore: number; ombra: number } {
  let cuore = 0;
  let ombra = 0;
  for (const [id, opt] of Object.entries(story(p).scelte)) {
    const fx = BIVIO_BY_ID[id]?.options.find((o) => o.id === opt)?.fx;
    cuore += fx?.cuore ?? 0;
    ombra += fx?.ombra ?? 0;
  }
  return { cuore, ombra };
}

// ───────────────────────── finali ─────────────────────────

export interface EndingDef {
  id: string;
  title: string;
  /** la scelta come appare dopo la battaglia */
  label: string;
  /** perché è (o non è) possibile, in chiaro per il giocatore */
  need: string;
  scene: string[];
  epilogue: string[];
}

export const ENDINGS: EndingDef[] = [
  {
    id: 'sepoltura',
    title: 'L’ultima sepoltura',
    label: 'Pronuncia il suo nome: «Vigilio Malaterra». Osvaldo, scava.',
    need: 'Serve il nome vero (tutti gli indizi) e l’amicizia di Osvaldo il becchino (3 cuori).',
    scene: [
      'Il Re Senza Sepolcro è in ginocchio, e la sua corona rovesciata rotola sul pavimento della Cripta.',
      '«Vigilio Malaterra», dici. Il nome rimbomba tra le volte come una campana. Il re senza volto alza la testa: per la prima volta, ha un volto. È un vecchio stanchissimo.',
      'Osvaldo scende le scale con la pala in spalla. Non dice niente. Scava, una palata dopo l’altra, mentre fuori sorge il sole.',
      '«Trecento anni», sussurra Vigilio. «Avevo così paura del buio della terra.» Poi si sdraia nella fossa, da solo, e chiude gli occhi.',
      'Sette ombre leggere salgono dalla Cripta verso l’alba: un ratto, un ragno, un cavaliere, un cuore di fuoco, uno scorpione, un drago, un fungo. Libere.',
    ],
    epilogue: [
      'La fontana di Pietranera torna a dare acqua limpida. Sul bordo, Osvaldo ha inciso un nome che nessuno aveva più detto.',
      'Le bestie delle terre si calmano. Agnese dice che nel bosco si sente di nuovo il canto degli uccelli, e Lucio ha finalmente trovato la rima giusta per la sua ballata.',
      'Il villaggio ricostruisce, ripara, festeggia. E ogni sera, prima di cena, qualcuno versa un mestolo d’acqua sul selciato, per ricordare.',
    ],
  },
  {
    id: 'custode',
    title: 'Il Custode della Fontana',
    label: 'Richiudi il sigillo. Qualcuno dovrà restare di guardia.',
    need: 'Sempre possibile.',
    scene: [
      'Il Re Senza Sepolcro crolla, ma non muore: non può morire. Le sue ombre già si ricompongono negli angoli della Cripta.',
      'Nonna Berta scende le scale, piano, appoggiata al suo bastone. «Mia nonna era la custode. Sua madre, prima di lei. Tocca a me, adesso.»',
      'Non c’è modo di convincerla. Berta si siede sul trono vuoto, davanti al re addormentato, e comincia a cantare una ninna nanna che nessuno conosce più.',
      'La pietra si richiude sopra di loro. La fontana torna a gocciolare: un giorno in più, ogni goccia.',
    ],
    epilogue: [
      'Pietranera è salva, per ora. La fontana gocciola, e ogni goccia è un giorno guadagnato.',
      'Nessuno occupa la casa di Berta. Tito ci porta i fiori ogni mattina, e Mirta tiene accesa una candela sulla sua finestra.',
      'Di notte, se ti siedi sul bordo della fontana, senti una ninna nanna salire dal selciato. Non è triste. È una promessa.',
    ],
  },
  {
    id: 'corona',
    title: 'La Corona di Cenere',
    label: 'Raccogli la corona rovesciata. Il trono è vuoto.',
    need: 'Serve aver stretto patti oscuri (2 scelte spietate o un patto firmato).',
    scene: [
      'La corona di Vigilio rotola fino ai tuoi piedi. È leggera, leggerissima. Sussurra.',
      '«Prendila», dice il re senza volto, e la sua voce ha il tuo stesso timbro. «Non devi seppellire nessuno. Non devi lasciare nessuno di guardia. Devi solo… regnare.»',
      'Te la metti in testa. Il freddo ti entra nelle ossa, poi nel cuore, poi passa. Vigilio si sbriciola in cenere, e la cenere si inchina.',
      'Quando risali in piazza, il sole è velato. Tutti si inginocchiano. Nessuno ti guarda negli occhi.',
    ],
    epilogue: [
      'Pietranera prospera sotto il nuovo signore: nessun mostro osa più avvicinarsi alle mura. Nessuno osa più fare molte cose.',
      'Le botteghe non chiudono mai, le tasse sono basse, le guardie sono ovunque. Lucio ha smesso di cantare.',
      'La fontana è asciutta. Sul fondo, la tua ombra porta una corona. E ogni tanto, quando nessuno guarda, sussurra.',
    ],
  },
];
export const ENDING_BY_ID: Record<string, EndingDef> = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));

/** Quali finali si possono scegliere, dati indizi, scelte e amicizie. */
export function endingsOpen(p: StoryProfile, hearts: (npc: string) => number): EndingDef[] {
  const m = morality(p);
  return ENDINGS.filter((e) => {
    if (e.id === 'sepoltura') return hasSecret(p) && hearts('becchino') >= 3;
    if (e.id === 'corona') return m.ombra >= 2;
    return true;
  });
}

export function reachEnding(p: StoryProfile, id: string, hearts: (npc: string) => number): boolean {
  if (story(p).finale || !endingsOpen(p, hearts).some((e) => e.id === id)) return false;
  story(p).finale = id;
  return true;
}

export const CREDITS: [string, string][] = [
  ['Cripta', 'Terre di Pietranera'],
  ['Una storia di', 'ratti, ragni, re e becchini'],
  ['Con', 'Nonna Berta · Osvaldo · Tito · Lucio · Silvano · Mirta · la Capitana Ilde'],
  ['E con', 'Fabio, Antonella e Pippo, la calopsite'],
  ['Le sette Ombre', 'Re dei Ratti · Regina delle Volte · Cavaliere d’Ossa · Cuore di Lava · Imperatore delle Sabbie · Wyrm di Brina · Madre delle Spore'],
  ['Il Re Senza Sepolcro', 'Vigilio Malaterra'],
  ['Grazie per aver giocato', 'Il mondo resta aperto: Pietranera ha ancora bisogno di te.'],
];

// ───────────────────────── visioni ─────────────────────────

export interface VisionDef {
  id: string;
  title: string;
  /** righe narrate, una alla volta */
  lines: string[];
}

export const VISIONS: Record<string, VisionDef> = {
  fontana: {
    id: 'fontana',
    title: 'Trecento inverni fa',
    lines: [
      'La piazza non c’è ancora. C’è solo una collina nera, e sette bestie enormi legate a catene che scendono nella terra.',
      'Una donna con un mestolo di legno versa acqua su una pietra piatta. «Dormi, re. Dormi, e non sognare.»',
      'Da sotto la pietra, una voce che sorride: «Io non dormo mai. Io aspetto.»',
    ],
  },
  'pietra-ovest': {
    id: 'pietra-ovest',
    title: 'Il primo giuramento',
    lines: ['Un cane enorme, col pelo grigio, si accuccia davanti alla pietra. Il castellano gli accarezza la testa.', '«Custodisci. Non lasciar passare nessuno.» Il cane abbaia una volta. È un sì che durerà trecento anni.'],
  },
  'pietra-nord': {
    id: 'pietra-nord',
    title: 'Il secondo giuramento',
    lines: ['Un cavaliere in armatura nera si inginocchia, la spada piantata nella terra.', '«Proteggerò il villaggio dal re che dorme sotto la fontana. Lo giuro sulla mia morte.»', 'Lontano, qualcuno ride piano. Il cavaliere non lo sente.'],
  },
  'pietra-est': {
    id: 'pietra-est',
    title: 'Il terzo giuramento',
    lines: ['La montagna si apre e ne esce un cuore di roccia fusa che batte, batte, batte.', 'La donna col mestolo lo guarda senza paura. «Finché batti tu, lui non si muove.»', 'Il cuore batte più forte. Poi la visione brucia, e torni nel presente.'],
  },
  'torre-lapide': {
    id: 'torre-lapide',
    title: 'Il re che non volle giacere',
    lines: ['Un funerale senza morto. La bara è vuota, il popolo piange per finta.', 'In fondo alla processione, un uomo con la corona rovesciata guarda la sua stessa tomba e scuote la testa.', '«Non mi avrete. Né voi, né la terra.» E la lapide si spacca in due.'],
  },
  'gelo-runa': {
    id: 'gelo-runa',
    title: 'Il mercante in fuga',
    lines: ['Un uomo col mantello viola corre nella neve, stringendo un registro.', 'Alle sue spalle, l’ombra di una corona si allunga sul ghiaccio.', '«Avevi promesso!», grida l’uomo. Il ghiaccio si chiude sopra di lui.'],
  },
  'fungo-radice': {
    id: 'fungo-radice',
    title: 'La Madre che seminava',
    lines: ['Una donna fatta di muschio pianta semi neri nella terra, uno per ogni Ombra.', '«Vi lego a lui perché lui non si sleghi. Perdonatemi, figli miei.»', 'I semi germogliano. Sette catene. Sette carcerieri. Sette prigionieri.'],
  },
  'tomba-senza-nome': {
    id: 'tomba-senza-nome',
    title: 'La voce sotto le lapidi',
    lines: ['Le lapidi del cimitero sussurrano tutte insieme, come un coro stonato.', '«Non è lui che ci sveglia», dicono. «È quello che sta sotto la piazza. Ci chiama. Ci chiama.»'],
  },
  'pietra-canto': {
    id: 'pietra-canto',
    title: 'La ballata vera',
    lines: ['Un cantastorie, identico a Lucio ma con trecento anni in più, suona sotto la pioggia.', '«Sette catene e un re senza volto, chi lo seppellisce sarà sciolto…»', 'Il cantastorie alza gli occhi, e ti guarda dritto. «Finiscila tu, la canzone.»'],
  },
  'elmo-annegato': {
    id: 'elmo-annegato',
    title: 'La pattuglia perduta',
    lines: ['Cinque guardie con lo stemma di Pietranera attraversano il guado di notte.', 'Dal lago sale un canto dolce. Una dopo l’altra, le guardie posano le lance ed entrano in acqua.', 'L’ultima si volta e grida un nome: «Ilde!» Poi il lago si chiude.'],
  },
  'trono-corvi': {
    id: 'trono-corvi',
    title: 'Il re dei corvi',
    lines: ['Re Morvane siede su questo stesso trono, giovane, coi capelli neri come penne.', 'Un uomo senza volto gli porge una corona rovesciata. «Regnerai per sempre, se mi aiuti.»', 'Morvane la getta via. I suoi corvi si alzano in volo tutti insieme. «Io regno sui vivi. Tieniti i tuoi morti.»'],
  },
  'citta-sommersa': {
    id: 'citta-sommersa',
    title: 'La città sotto il lago',
    lines: ['Campanili, piazze, giardini di corallo. Una città intera, sott’acqua.', 'Thalassa, con la corona di perle, guarda il suo popolo trasformarsi in annegati, uno a uno.', '«Chi vi ha chiamati?», chiede. La risposta sale dal fondo, da molto più lontano del lago.'],
  },
};

/** Spot che apre una visione la prima volta che lo si tocca. */
export function visionAt(p: StoryProfile, spot: string): VisionDef | null {
  const v = VISIONS[spot];
  return v && !story(p).visioni.includes(v.id) ? v : null;
}

// ───────────────────────── scene d'ingresso dei boss ─────────────────────────

export interface BossIntro {
  title: string;
  epithet: string;
  /** frase detta entrando */
  line: string;
  color: string;
}

export const BOSS_INTROS: Record<string, BossIntro> = {
  'boss-ratto': { title: 'Re dei Ratti', epithet: 'Prima Catena', line: 'Squiiit! Il mio regno è fatto di ossa rosicchiate!', color: '#ffd166' },
  'boss-ragno': { title: 'Regina delle Volte', epithet: 'Seconda Catena', line: 'Ho tessuto per trecento anni. Ora tesso per lui.', color: '#ff0054' },
  'boss-cavaliere': { title: 'Cavaliere d’Ossa', epithet: 'Terza Catena', line: 'Ho giurato di proteggere… di proteggere… chi?', color: '#ff4d4d' },
  'boss-golem': { title: 'Cuore di Lava', epithet: 'Quarta Catena', line: 'BUM. BUM. BUM.', color: '#ff6b00' },
  'boss-scorpione': { title: 'Imperatore delle Sabbie', epithet: 'Quinta Catena', line: 'La sabbia ricorda chi la calpesta.', color: '#ffd23f' },
  'boss-wyrm': { title: 'Wyrm di Brina', epithet: 'Sesta Catena', line: 'Il tuo fiato è caldo. Ancora per poco.', color: '#bfe8ff' },
  'boss-spore': { title: 'Madre delle Spore', epithet: 'Settima Catena', line: 'Respira, piccolo. Ogni respiro è mio.', color: '#7dffb0' },
  'boss-troll': { title: 'Re Troll Grumolo', epithet: 'Signore dell’Antro', line: 'GRUMOLO ha fame. GRUMOLO mangia eroi.', color: '#ffd23f' },
  'boss-cristallo': { title: 'Colosso di Cristallo', epithet: 'Canto delle Miniere', line: '…', color: '#e0b0ff' },
  'boss-verme': { title: 'Grande Verme', epithet: 'Bocca delle Dune', line: 'La terra trema. Il Verme sale.', color: '#ffd23f' },
  'boss-ares': { title: 'Ares', epithet: 'il Gatto di Brace', line: 'Mrrraaaow… ROOOAR!', color: '#ffb347' },
  'boss-custode': { title: 'Ottone', epithet: 'il Guardiano senza Chiave', line: 'CHI VA LÀ. FORNIRE LA CHIAVE.', color: '#8fe8ff' },
  'boss-barru': { title: 'Barrù', epithet: 'il Gigante delle Nebbie', line: 'Ma che vuoi? Ma chi ti conosce? Vieni qua, vieni!', color: '#cfd8e3' },
  'boss-aura': { title: 'Avrà Aura', epithet: 'il Gigante del Tramonto', line: 'La senti? È la mia aura. Vieni a prenderla!', color: '#ffc52e' },
  'boss-vigilio': { title: 'Vigilio', epithet: 'il Re Senza Sepolcro', line: 'Grazie per aver spezzato le mie catene. Ora inginocchiati.', color: '#7dffcf' },
};

// ───────────────────────── il villaggio che cambia ─────────────────────────

/** Cosa si vede nel villaggio a questo punto della storia (lo legge chi disegna). */
export interface VillageStage {
  /** crepe della fontana: 0 intatta … 3 squarciata */
  crack: 0 | 1 | 2 | 3;
  /** stendardi della vittoria in piazza (uno per Ombra abbattuta, al massimo 7) */
  banners: number;
  /** tende dei profughi accolti */
  tents: boolean;
  /** bancarelle nuove al mercato (dopo il Cuore di Lava il commercio riprende) */
  stalls: boolean;
  /** braciere del nucleo di lava in piazza */
  brazier: boolean;
  /** case riparate e ghirlande: dopo il finale buono */
  festa: boolean;
  /** villaggio cupo: macerie e guardie (finale della corona) */
  dark: boolean;
  /** scala che scende nella Cripta (sigillo spezzato, prima del finale) */
  stairs: boolean;
}

export function villageStage(p: StoryProfile): VillageStage {
  const s = p.storia;
  const seal = sealStrength(p);
  const fin = s?.finale;
  const broken = seal === 0 && done(p, 'madre');
  return {
    crack: fin ? 0 : seal >= 7 ? 0 : seal >= 5 ? 1 : seal >= 1 ? 2 : 3,
    banners: Math.min(7, 7 - seal),
    tents: s?.scelte.profughi === 'accogli',
    stalls: done(p, 'cuore'),
    brazier: s?.scelte['cuore-lava'] === 'villaggio',
    festa: fin === 'sepoltura' || fin === 'custode',
    dark: fin === 'corona',
    stairs: broken && !fin,
  };
}

// ───────────────────────── regioni (per le chiacchiere fra eroi) ─────────────────────────

export const REGION_MOOD: Record<RegionId, string> = {
  villaggio: 'casa',
  prati: 'aperto',
  bosco: 'buio',
  palude: 'umido',
  cimitero: 'morte',
  cenere: 'fuoco',
  dune: 'caldo',
  gelo: 'freddo',
  selva: 'strano',
  mare: 'aperto',
};

// ───────────────────────── la Cripta sotto il villaggio ─────────────────────────

/** Id dell'edificio finto della Cripta (nessun edificio vero della mappa ha un id così alto). */
export const CRYPT_ID = 9000;
export const FINAL_BOSS = 'boss-vigilio';

// ───────────────────────── gioco in due ─────────────────────────

/** Messaggi della storia fra chi ospita e chi si unisce (le scelte restano di chi ospita). */
export type StoryNet =
  | { k: 'visione'; id: string }
  | { k: 'scelta'; bivio: string; speaker: string; title: string; text: string; options: { id: string; label: string }[] }
  | { k: 'chiudi-scelta'; bivio: string }
  | { k: 'voto'; bivio: string; opt: string }
  | { k: 'esito'; text: string }
  | { k: 'finale'; id: string };
