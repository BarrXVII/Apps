// Il mistero di Pietranera: indizi, bivi morali, finali, visioni, scene dei boss e villaggio che cambia.
// Solo dati e regole: nessuna grafica, si testa senza browser.
//
// La storia segreta: prima che Pietranera esistesse, queste terre erano di Vigilio, il Re Senza
// Sepolcro, un re che comprò alla morte il diritto di non essere mai sepolto. Per fermarlo, sette
// bestie antiche (le Ombre) furono legate a un sigillo come catene viventi, e sopra il sigillo fu
// costruita la fontana della piazza. Per trecento inverni Vigilio ha sussurrato alle sue catene
// finché sono impazzite: ogni Ombra abbattuta è una catena spezzata. Chi ha svegliato le Ombre
// non voleva distruggere il villaggio: voleva che qualcuno venisse a ucciderle.
import { LUOGHI } from '../prima/storia';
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

export const SPOTS: StorySpot[] = LUOGHI;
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

/** niente più caccia agli indizi: la storia si scopre con le missioni */
export const CLUES: ClueDef[] = [];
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
  return CLUES.length > 0 && CLUES.every((c) => story(p).indizi.includes(c.id));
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

export const BIVI: BivioDef[] = [];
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

export const VISIONS: Record<string, VisionDef> = {};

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
  'boss-ratto': { title: 'Re dei Ratti', epithet: 'Il guardiano del granaio', line: 'Squiiit! Tu! Ancora tu! Il grano è MIO!', color: '#ffd166' },
  'boss-ragno': { title: 'Regina delle Volte', epithet: 'Seconda Catena', line: 'Ho tessuto per trecento anni. Ora tesso per lui.', color: '#ff0054' },
  'boss-cavaliere': { title: 'Cavaliere d’Ossa', epithet: 'Il maestro', line: 'Ho giurato di fermarti, ragazzo. Alza il martello.', color: '#ff4d4d' },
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
  'boss-voce': { title: 'La Voce', epithet: 'Quella che ti dà ragione', line: 'Hai visto? Senza di me sei solo uno grande e grosso che chiede scusa.', color: '#dff0ff' },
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
  valchiara: 'aperto',
  santacroce: 'morte',
  borgobrace: 'fuoco',
  cadelponte: 'aperto',
  mulini: 'aperto',
  tollo: 'aperto',
  fontescura: 'strano',
  malanome: 'strano',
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
