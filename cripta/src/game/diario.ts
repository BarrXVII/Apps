// Il diario del viaggio: un libro che si scrive da solo con quello che il giocatore ha fatto davvero.
// Solo regole e testi, niente grafica (la finestra è ui/diario.ts, gli agganci in main.ts).
//
// ── Come funziona ──
// Quasi tutte le pagine si ricavano dal PROFILO: ogni regola guarda il salvataggio e dice quali
// momenti risultano già accaduti; quelli che non sono ancora nel libro si scrivono con la data di
// adesso (`aggiorna`, chiamata ogni paio di secondi). Così il diario non può raccontare cose mai
// successe e nessun sistema deve ricordarsi di avvisarlo. Per i pochi momenti che il profilo non
// ricorda (un incontro, un viaggio in due) c'è `annota(p, 'regola', [argomenti], dove)`.
//
// ── Come aggiungere una pagina (isole, sotterranei, cavalcature…) ──
// Una voce in REGOLE e basta:
//   { id: 'isola', cap: 'luoghi', trova: (p) => p.isole ?? [],
//     testo: ([id]) => ({ titolo: ISOLE[id].name, testo: '…', icona: { px: 'onda' } }) },
// - `trova` restituisce gli argomenti dei momenti già accaduti: 'x' oppure 'x:y' (niente altri ':');
//   con `soglia(n, [1, 10, 50])` si scrive solo ai traguardi. Manca `trova`: la pagina arriva solo
//   da `annota`.
// - `ricorda` (facoltativa) salva due parole del momento (squadra, tempo, peso): il testo le riceve in `v.x`.
// - `testo` si calcola quando si sfoglia: si può riscrivere anche per le pagine già salvate.
// - una regola o un argomento sconosciuti restano nel salvataggio ma non si mostrano.
import { AVAMPOSTO_BY_ID } from './avamposti';
import { AURA } from './aura';
import { BARRU } from './barru';
import { errante } from './erranti';
import { DAYS_PER_SEASON, FESTA_BY_ID, SEASONS, calendarAt, dayIndex, type FestaId } from './calendar';
import { MOUNT_BY_ID, type MountId } from './cavalcature';
import { ENEMY_BY_ID } from './enemies';
import { FISH_DEF, fmtKg, sizeK } from './fish';
import { ELEM_INFO, MAX_FORGE, type Elem } from './forge';
import { HERO_BY_ID } from './heroes';
import { ITEM_BY_ID } from './items';
import { ISOLA_NAME, type IsolaId } from './mare';
import { SECRET_REWARDS } from './mondo';
import { REGIONS, overworld, type RegionId } from './overworld';
import { BOSS_CUB, PET_BY_ID, type PetSpecies } from './pets';
import { NPCS, QUESTS } from './quests';
import { fmtTime, rankLabel } from './rematch';
import type { Profile } from './save';
import { SOTTO } from './sotterranei';
import { contaCimeli, salaDi } from './sala';
import { BIVIO_BY_ID, CLUES, ENDING_BY_ID, SECRET } from './story';
import { ARMA_BY_ID } from './weapons';
import { SEASON_IDS, type SeasonId } from './calendar';

/** Una pagina scritta. */
export interface Voce {
  /** regola e argomenti: 'boss:boss-ratto' */
  k: string;
  /** quando, nel tempo del mondo (vedi calendar.ts); -1: prima che esistesse il diario */
  t: number;
  /** dove */
  l?: string;
  /** l'amico con cui si giocava in due */
  c?: string;
  /** due parole del momento (vedi `ricorda`) */
  x?: string[];
  /** data già scritta (pagine di prima che le stagioni si accorciassero) */
  d?: string;
}

export interface Diario {
  voci: Voce[];
  /** quante pagine sono già state lette */
  lette?: number;
}

export type Capitolo = 'battaglie' | 'compagni' | 'luoghi' | 'mestieri' | 'storia' | 'amici';
export const CAPITOLI: { id: Capitolo; nome: string; px: string }[] = [
  { id: 'battaglie', nome: 'Battaglie', px: 'spada' },
  { id: 'compagni', nome: 'Compagni', px: 'cuore' },
  { id: 'luoghi', nome: 'Luoghi', px: 'torre' },
  { id: 'mestieri', nome: 'Mestieri', px: 'ingranaggio' },
  { id: 'storia', nome: 'Storia', px: 'libro' },
  { id: 'amici', nome: 'Amici e feste', px: 'coppia' },
];

/** L'immagine della pagina: icona pixel, oggetto, compagno, mostro, eroe o arma. */
export type Icona = { px: string } | { item: string } | { pet: PetSpecies; evo?: boolean } | { mostro: string } | { eroe: string } | { arma: string };

export interface Testo {
  titolo: string;
  testo: string;
  icona: Icona;
}

export interface Regola {
  id: string;
  cap: Capitolo;
  /** gli argomenti dei momenti già accaduti secondo il salvataggio */
  trova?(p: Profile): readonly string[];
  /** cosa ricordare del momento (solo quando accade davvero, non per il passato) */
  ricorda?(p: Profile, args: string[]): string[];
  /** null: non si può (più) raccontare, la pagina non si mostra */
  testo(args: string[], v: Voce): Testo | null;
}

/** Il traguardo più alto raggiunto (uno solo): i precedenti sono già stati scritti quando sono arrivati. */
export function soglia(n: number | undefined, passi: readonly number[]): string[] {
  let best = 0;
  for (const s of passi) if ((n ?? 0) >= s) best = s;
  return best ? [String(best)] : [];
}

const list = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}`);
const squadra = (p: Profile) => list(p.team.map((id) => HERO_BY_ID[id]?.name).filter(Boolean));
const boss = (id: string) => (ENEMY_BY_ID[id]?.boss ? ENEMY_BY_ID[id].name : null);
const num = (s: string) => Number(s) || 0;
const chi = (squadra?: string) => (squadra ? ` In campo c’erano ${squadra}.` : '');
const forgiate = (p: Profile) => Object.entries(p.forgia ?? {});

/** Una riga per ogni boss alla prima vittoria (chi non c'è usa quella comune: aggiungine una per i nuovi). */
const RIGA_BOSS: Record<string, string> = {
  'boss-ratto': 'La corona è rotolata fra gli squittii. Nella tana, all’improvviso, silenzio.',
  'boss-cavaliere': 'L’armatura si è svuotata pezzo dopo pezzo. Dentro non c’era più nessuno da molto tempo.',
  'boss-ragno': 'Otto zampe si sono chiuse come una mano. Mi tolgo ancora la tela dai capelli.',
  'boss-scorpione': 'Il pungiglione si è piantato nella sabbia per l’ultima volta.',
  'boss-wyrm': 'Il suo ultimo soffio era solo neve.',
  'boss-spore': 'Le spore sono ricadute piano, come polvere in una stanza chiusa.',
  'boss-troll': 'È caduto borbottando. La terra ha tremato più di lui.',
  'boss-cristallo': 'Si è spezzato con un suono di vetro, e la grotta ha brillato tutta insieme.',
  'boss-verme': 'La sabbia si è richiusa sopra di lui, e questa volta è rimasta ferma.',
  'boss-ares': 'Le braci si sono abbassate. Mi ha guardato come fanno i gatti: tornerà quando vorrà lui.',
  'boss-golem': 'Il cuore di lava si è fatto scuro, poi freddo. Ci ho posato sopra la mano.',
  'boss-custode': 'La lanterna nel petto si è abbassata piano. In mano gli è rimasta solo la forma di una chiave.',
  'boss-vigilio': 'Il Re Senza Sepolcro in ginocchio. Trecento anni, e poi quest’attimo.',
};
/** Una riga per ogni bestia da sella, il giorno in cui arriva in stalla. */
const RIGA_SELLA: Record<MountId, string> = {
  destriero: 'Ho preso Fulmine da Ulderico. Al primo trotto ho perso una staffa, al secondo la vergogna.',
  lupo: 'Brina mi ha guardato negli occhi a lungo. Poi ha abbassato la testa, e ho capito che potevo salire.',
  cinghiale: 'Macigno pesa più di me e di tutta la squadra messa insieme. Non chiede permesso, e nemmeno io.',
  cervo: 'Un cervo color della luna mi ha scelto. Non l’ho comprato: mi aspettava, Chiaraluna.',
};
/** Una riga per ogni regione, quando se ne sveglia la pietra del viaggio. */
const RIGA_PIETRA: Partial<Record<RegionId, string>> = {
  villaggio: 'La pietra della piazza si è accesa: da ovunque, adesso, c’è una strada per tornare.',
  prati: 'Erba alta e vento. La pietra si è accesa piano, come una lampada.',
  bosco: 'Fra gli alberi qualcosa sussurrava. La pietra ha risposto con la sua luce.',
  palude: 'Con gli stivali nel fango ho svegliato la pietra. Le rane hanno smesso di cantare.',
  cimitero: 'Una luce azzurra fra le tombe dei re. Per una volta non era un fantasma.',
  cenere: 'La pietra scottava. Attorno, cenere dappertutto e la montagna che brontolava.',
  dune: 'Ho dovuto scavarla dalla sabbia con le mani, ma si è accesa.',
  gelo: 'Ho rotto il ghiaccio che la copriva. Sotto, la pietra era tiepida.',
  selva: 'Funghi alti come case, e in mezzo la pietra che si accende.',
};

const RIGA_STAGIONE: Record<SeasonId, [string, string]> = {
  primavera: ['La neve si scioglie', 'Stamattina gocciolava tutto: i tetti, i rami, il naso di Nonna Berta. A mezzogiorno i prati erano già pieni di fiori.'],
  estate: ['Il primo giorno d’estate', 'Il sole non voleva più andarsene. Al villaggio sono spuntati i girasoli e nell’erba ronzava qualcosa.'],
  autunno: ['Cadono le foglie', 'All’alba gli alberi erano verdi, a colazione erano d’oro. Ho attraversato un mucchio di foglie di corsa, e non me ne vergogno.'],
  inverno: ['La prima neve', 'Ha cominciato piano, all’alba. Quando mi sono voltato, dietro di me c’erano solo le mie orme.'],
};
/** le isole, viste la prima volta */
const RIGA_ISOLA: Record<IsolaId, string> = {
  faro: 'Il primo scoglio fuori dal pontile. Una torre senza luce, una casa senza tetto, e un diario lasciato aperto per chi sapesse leggere.',
  galeone: 'Un galeone spezzato in due nella curva della sabbia. L’equipaggio non se n’è mai andato.',
  atollo: 'Un anello di sabbia e palme, e in mezzo una laguna chiara. Le conche più grandi di una porta.',
  senzanome: 'Nessuna carta la segna. Il muschio brilla sotto i piedi, e in mezzo al cerchio di pietre qualcuno riposa.',
};

const MARE_PAGINA: Record<string, Testo> = {
  faro: { titolo: 'La luce è tornata', testo: 'Ho rimontato la lente e la lampada ha preso al primo colpo. Il fascio ha girato una volta, e a sud la nebbia si è aperta come una tenda.', icona: { px: 'torre' } },
  conche: { titolo: 'Le tre voci della marea', testo: 'Il gigante, il bambino, la madre. L’ostrica si è aperta e la laguna ha cantato con noi.', icona: { px: 'musica' } },
  verita: { titolo: 'Livia', testo: 'Teodoro non nascondeva un tesoro. Teneva accesa una luce, perché sua figlia non restasse al buio.', icona: { px: 'candelabro' } },
  tartaruga: { titolo: 'Nonna Marea', testo: 'Credevo fosse un isolotto. Poi ha aperto un occhio, grande come uno scudo, e mi ha guardato con tutta la calma del mondo.', icona: { px: 'cuore' } },
};

export const REGOLE: Regola[] = [
  {
    id: 'inizio',
    cap: 'storia',
    trova: (p) => (p.runs > 0 ? ['1'] : []),
    ricorda: (p) => [squadra(p)],
    testo: (_, v) => ({ titolo: 'Il viaggio comincia', testo: `Pietranera, una strada e una squadra.${v.x?.[0] ? ` Con me: ${v.x[0]}.` : ''} Da qualche parte bisogna pur partire.`, icona: { px: 'penna' } }),
  },
  // ── battaglie ──
  {
    id: 'boss',
    cap: 'battaglie',
    trova: (p) => p.bosses.filter((b) => !errante(b) && boss(b)),
    ricorda: (p, [id]) => [squadra(p), p.bossRanks?.[id]?.best ? fmtTime(p.bossRanks[id].best!) : ''],
    testo: ([id], v) => {
      const n = boss(id);
      if (!n) return null;
      return { titolo: `Vittoria: ${n}`, testo: `${RIGA_BOSS[id] ?? 'Alla fine, in piedi c’eravamo noi.'}${chi(v.x?.[0])}${v.x?.[1] ? ` È finita in ${v.x[1]}.` : ''}`, icona: { mostro: id } };
    },
  },
  {
    id: 'rivincita',
    cap: 'battaglie',
    // grado combattuto = vittorie prima di questa: con v vittorie il grado più alto battuto è v-1
    trova: (p) => Object.entries(p.bossRanks ?? {}).filter(([id, r]) => r.v > 1 && boss(id)).map(([id, r]) => `${id}:${Math.min(5, r.v - 1)}`),
    ricorda: (p) => [squadra(p)],
    testo: ([id, r], v) => {
      const n = boss(id);
      return n && num(r) ? { titolo: `Rivincita: ${n}`, testo: `Era tornato più forte, di ${rankLabel(num(r))}. Non è bastato.${chi(v.x?.[0])}`, icona: { mostro: id } } : null;
    },
  },
  {
    id: 'barru-visto',
    cap: 'battaglie',
    testo: () => ({ titolo: 'Un gigante nella nebbia', testo: 'Prima i passi, che scuotevano la terra. Poi la nebbia, e dentro la nebbia lui: Barrù, con il berretto e la mano sollevata. «Ma che vuoi?»', icona: { mostro: BARRU } }),
  },
  {
    id: 'barru',
    cap: 'battaglie',
    trova: (p) => (p.bosses.includes(BARRU) ? ['1'] : []),
    ricorda: (p) => [squadra(p)],
    testo: (_, v) => ({ titolo: 'Barrù è crollato', testo: `Il Gigante delle Nebbie è venuto giù piano, come una torre. Dove è caduto la nebbia si è aperta.${chi(v.x?.[0])}`, icona: { mostro: BARRU } }),
  },
  {
    id: 'aura-visto',
    cap: 'battaglie',
    testo: () => ({ titolo: 'Il sole nel pallone', testo: 'Un tonfo, poi un altro, sempre più vicini. In mezzo alla strada un gigante con la felpa viola palleggiava con un pezzo di sole. «Oh! La senti l’aura?»', icona: { mostro: AURA } }),
  },
  {
    id: 'aura',
    cap: 'battaglie',
    trova: (p) => (p.bosses.includes(AURA) ? ['1'] : []),
    ricorda: (p) => [squadra(p)],
    testo: (_, v) => ({ titolo: 'Partita finita con Avrà Aura', testo: `Il Gigante del Tramonto ha perso, e il pallone è rotolato via illuminando i sassi. Poi, finalmente, è scesa la sera.${chi(v.x?.[0])}`, icona: { mostro: AURA } }),
  },
  {
    id: 'campioni',
    cap: 'battaglie',
    trova: (p) => soglia(p.stat.elite, [1, 10, 25, 50, 100]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Il primo campione', testo: 'Aveva un nome, un’aura e un trucco tutto suo. Un mostro così non si dimentica.', icona: { px: 'teschio' } } : { titolo: `${n} campioni abbattuti`, testo: `I mostri con un nome cominciano a conoscere il mio: ne ho battuti ${n}.`, icona: { px: 'teschio' } }),
  },
  {
    id: 'mostri',
    cap: 'battaglie',
    trova: (p) => soglia(Object.values(p.bestiario).reduce((a, n) => a + n, 0), [100, 500, 1000, 5000]),
    testo: ([n]) => ({ titolo: `${n} mostri`, testo: `Ho smesso di contarli a ${n}. Il bestiario no.`, icona: { px: 'spada' } }),
  },
  {
    id: 'torre',
    cap: 'battaglie',
    trova: (p) => soglia(p.torre?.best, [1, 5, 10, 20, 30, 50, 100]),
    ricorda: (p) => [squadra(p)],
    testo: ([n], v) => (num(n) === 1 ? { titolo: 'La Torre dell’Infinito', testo: `Ho varcato il portone della torre che non finisce.${chi(v.x?.[0])}`, icona: { px: 'torre' } } : { titolo: `Torre dell’Infinito, piano ${n}`, testo: `Da quassù non si vede né la cima né il fondo. Piano ${n}.${chi(v.x?.[0])}`, icona: { px: 'torre' } }),
  },
  {
    id: 'sotto',
    cap: 'luoghi',
    trova: (p) => Array.from({ length: p.sotto?.fondo ?? 0 }, (_, i) => String(i + 1)),
    testo: ([n]) => {
      const s = SOTTO[num(n) - 1];
      const t = [
        'Sotto il pozzo dei Fondatori non c’era acqua: c’era una scala. In fondo, canali di mattoni e qualcosa di bianco che nuotava.',
        'Pareti intere di loculi, un nome per ognuno. Le candele si sono accese al mio passaggio, una dopo l’altra.',
        'Il caldo prima, poi il rumore: magli che battono da trecento anni senza nessuno che li fermi.',
        'Statue senza volto, in fila. In fondo una porta tonda, e davanti alla porta qualcuno che aspettava una chiave.',
      ];
      return s ? { titolo: s.name, testo: t[s.n - 1], icona: { px: 'torre' } } : null;
    },
  },
  {
    id: 'sigillo',
    cap: 'battaglie',
    trova: (p) => (p.sotto?.sigilli ?? []).map(String),
    ricorda: (p) => [squadra(p)],
    testo: ([n], v) => {
      const g = SOTTO[num(n) - 1]?.guardia;
      return g ? { titolo: `Il sigillo ${g.di}`, testo: `Teneva la scala per scendere ancora. Adesso il sigillo è mio, e la scala è libera.${chi(v.x?.[0])}`, icona: { px: 'lucchetto' } } : null;
    },
  },
  // ── compagni ed eroi ──
  {
    id: 'cucciolo',
    cap: 'compagni',
    trova: (p) => (p.cubs ?? []).filter((b) => BOSS_CUB[b]),
    testo: ([b]) => {
      const d = PET_BY_ID[BOSS_CUB[b]];
      return d ? { titolo: d.name, testo: d.desc, icona: { pet: d.id } } : null;
    },
  },
  {
    id: 'compagno',
    cap: 'compagni',
    trova: (p) => [...new Set((p.pets ?? []).filter((o) => !PET_BY_ID[o.sp]?.gift).map((o) => o.sp))],
    testo: ([sp]) => {
      const d = PET_BY_ID[sp as PetSpecies];
      return d ? { titolo: `Un nuovo compagno: ${d.name}`, testo: d.desc, icona: { pet: d.id } } : null;
    },
  },
  {
    id: 'cavalcatura',
    cap: 'compagni',
    trova: (p) => (p.stalla?.mie ?? []).filter((id) => MOUNT_BY_ID[id]),
    testo: ([id]) => {
      const m = MOUNT_BY_ID[id as MountId];
      return m ? { titolo: `In sella: ${m.nick}`, testo: RIGA_SELLA[m.id], icona: { px: 'cavallo' } } : null;
    },
  },
  {
    id: 'evoluzione',
    cap: 'compagni',
    trova: (p) => [...new Set((p.pets ?? []).filter((o) => o.evo).map((o) => o.sp))],
    ricorda: (p, [sp]) => [p.pets?.find((o) => o.sp === sp && o.evo)?.name ?? ''],
    testo: ([sp], v) => {
      const d = PET_BY_ID[sp as PetSpecies];
      return d ? { titolo: d.evoName, testo: `Una luce ha avvolto ${v.x?.[0] || 'il mio compagno'}. Quando si è spenta, davanti a me c’era qualcosa di nuovo: ${d.evoName}.`, icona: { pet: d.id, evo: true } } : null;
    },
  },
  {
    id: 'eroe',
    cap: 'compagni',
    trova: (p) => Object.keys(p.heroes).filter((id) => HERO_BY_ID[id]?.rarity === 'leggendaria'),
    testo: ([id]) => {
      const d = HERO_BY_ID[id];
      return d ? { titolo: `${d.name} è dei nostri`, testo: `${d.title}. Una leggenda si è unita alla compagnia.`, icona: { eroe: id } } : null;
    },
  },
  {
    id: 'fama',
    cap: 'compagni',
    trova: (p) => soglia(p.fame, [5, 10, 20, 30, 40, 50]),
    testo: ([n]) => ({ titolo: `Fama ${n}`, testo: 'Nelle locande si parla di noi, e qualcuno ormai ci riconosce per strada.', icona: { px: 'fulmine' } }),
  },
  // ── luoghi ──
  {
    id: 'pietra',
    cap: 'luoghi',
    trova: (p) => p.pietre.filter((r) => REGIONS[r as RegionId] || AVAMPOSTO_BY_ID[r]),
    testo: ([r]) => {
      const d = REGIONS[r as RegionId], a = AVAMPOSTO_BY_ID[r];
      return d || a ? { titolo: a?.name ?? d.name, testo: a?.diario ?? RIGA_PIETRA[d?.id] ?? 'Ho svegliato la pietra del viaggio: da oggi so come tornare qui.', icona: { px: 'sole' } } : null;
    },
  },
  // ── mare ──
  {
    id: 'barca',
    cap: 'luoghi',
    trova: (p) => (p.mare?.barca ? ['1'] : []),
    testo: () => ({ titolo: 'La Rondine è di nuovo in mare', testo: 'Quattro pepite di ferro, tela, pece e le mani di Nerina. La barca ha toccato l’acqua ed è rimasta a galla. Quasi non ci credevo.', icona: { px: 'onda' } }),
  },
  {
    id: 'isola',
    cap: 'luoghi',
    trova: (p) => p.mare?.viste ?? [],
    testo: ([id]) => (RIGA_ISOLA[id as IsolaId] ? { titolo: ISOLA_NAME[id as IsolaId], testo: RIGA_ISOLA[id as IsolaId], icona: { px: 'onda' } } : null),
  },
  {
    id: 'mare',
    cap: 'luoghi',
    trova: (p) => (p.mare?.fatti ?? []).filter((f) => MARE_PAGINA[f]),
    testo: ([f]) => MARE_PAGINA[f] ?? null,
  },
  {
    id: 'vedetta',
    cap: 'luoghi',
    trova: (p) => ((p.panorami ?? []).some((v) => v.startsWith('torre-vedetta')) ? ['1'] : []),
    testo: () => ({ titolo: 'In cima alla Torre di Guardia', testo: 'Ho salito la scala fino alla terrazza e ho riposato sulla panchina. Da lassù Pietranera sta in una mano.', icona: { px: 'torre' } }),
  },
  {
    id: 'panorami',
    cap: 'luoghi',
    trova: (p) => soglia((p.panorami ?? []).filter((v) => !v.startsWith('torre-vedetta')).length, [1, 5, 10]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Una panchina con vista', testo: 'Ogni tanto bisogna sedersi e guardare. Ho trovato il primo panorama.', icona: { px: 'sole' } } : { titolo: `${n} panorami`, testo: `Ho riposato gli occhi in ${n} posti diversi.`, icona: { px: 'sole' } }),
  },
  {
    id: 'segreto',
    cap: 'luoghi',
    trova: (p) => (p.segreti ?? []).filter((s) => SECRET_REWARDS[s]),
    testo: ([id]) => {
      const s = overworld().secrets.find((x) => x.id === id);
      const r = SECRET_REWARDS[id];
      return s && r ? { titolo: s.name, testo: r.lore, icona: { px: 'luna' } } : null;
    },
  },
  {
    id: 'tesori',
    cap: 'luoghi',
    trova: (p) => soglia(p.tesori?.scavati.length, [1, 5, 10, 20]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'La croce sulla mappa', testo: 'Ho scavato dove diceva la mappa, e il tesoro c’era davvero.', icona: { px: 'pergamena' } } : { titolo: `${n} tesori dissotterrati`, testo: `La pala è consumata, il borsello no: ${n} tesori.`, icona: { px: 'pergamena' } }),
  },
  // ── mestieri: forgia, armi, pesca, casa, commerci ──
  {
    id: 'forgia',
    cap: 'mestieri',
    trova: (p) => (forgiate(p).some(([, f]) => f.lv > 0) ? ['1'] : []),
    testo: () => ({ titolo: 'Martello e scintille', testo: 'Gualtiero ha preso i miei materiali e la mia arma, e me l’ha ridata migliore. La prima forgiatura.', icona: { px: 'ingranaggio' } }),
  },
  {
    id: 'capolavoro',
    cap: 'mestieri',
    trova: (p) => forgiate(p).filter(([, f]) => f.lv >= MAX_FORGE).map(([id]) => id),
    testo: ([id]) => (ARMA_BY_ID[id] ? { titolo: `${ARMA_BY_ID[id].name} +${MAX_FORGE}`, testo: 'L’ultimo colpo di martello. Di più, dice Gualtiero, il metallo non può dare.', icona: { arma: id } } : null),
  },
  {
    id: 'elemento',
    cap: 'mestieri',
    trova: (p) => [...new Set(forgiate(p).map(([, f]) => f.el).filter((e): e is Elem => !!e))],
    testo: ([el]) => {
      const e = ELEM_INFO[el as Elem];
      return e ? { titolo: `L’arma e l’elemento: ${e.name}`, testo: `L’essenza è entrata nel metallo. Da oggi ${e.short}.`, icona: { item: e.essence } } : null;
    },
  },
  {
    id: 'gemma',
    cap: 'mestieri',
    trova: (p) => (forgiate(p).some(([, f]) => f.gems.some(Boolean)) ? ['1'] : []),
    testo: () => ({ titolo: 'La prima gemma', testo: 'È scattata nell’incastro con un suono di cristallo.', icona: { item: 'rubino' } }),
  },
  {
    id: 'arma',
    cap: 'mestieri',
    trova: (p) => p.armi.filter((a) => ARMA_BY_ID[a]?.rarity === 'leggendaria'),
    testo: ([id]) => (ARMA_BY_ID[id] ? { titolo: ARMA_BY_ID[id].name, testo: ARMA_BY_ID[id].lore, icona: { arma: id } } : null),
  },
  {
    id: 'pesce',
    cap: 'mestieri',
    trova: (p) => Object.keys(p.pesca).filter((id) => p.pesca[id] > 0 && FISH_DEF[id] && ITEM_BY_ID[id]?.rarity === 3),
    ricorda: (p, [id]) => [p.recordPesci?.[id] ? fmtKg(p.recordPesci[id]) : ''],
    testo: ([id], v) => (ITEM_BY_ID[id] ? { titolo: ITEM_BY_ID[id].name, testo: `Un pesce leggendario, all’amo della mia canna.${v.x?.[0] ? ` Pesava ${v.x[0]}.` : ''}`, icona: { item: id } } : null),
  },
  {
    id: 'pescione',
    cap: 'mestieri',
    trova: (p) => Object.entries(p.recordPesci ?? {}).filter(([id, kg]) => FISH_DEF[id] && sizeK(id, kg) > 0.8 && ITEM_BY_ID[id]?.rarity !== 3).map(([id]) => id),
    ricorda: (p, [id]) => [p.recordPesci?.[id] ? fmtKg(p.recordPesci[id]) : ''],
    testo: ([id], v) => (ITEM_BY_ID[id] ? { titolo: `${ITEM_BY_ID[id].name}: un gigante`, testo: `Tirava come un mulo.${v.x?.[0] ? ` ${v.x[0]}!` : ''} Nessuno mi crederà, per questo lo scrivo.`, icona: { item: id } } : null),
  },
  {
    id: 'carovana',
    cap: 'mestieri',
    trova: (p) => soglia(p.stat.carovane, [1, 5, 15, 30]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'La scorta alla carovana', testo: 'Ho camminato accanto al carro fino alla sosta. Il mercante ha pagato, e ha aperto il telone.', icona: { px: 'cavallo' } } : { titolo: `${n} carovane al sicuro`, testo: `Il mercante ormai mi aspetta prima di partire: ${n} viaggi insieme.`, icona: { px: 'cavallo' } }),
  },
  {
    id: 'cucina',
    cap: 'mestieri',
    trova: (p) => soglia(p.stat.cucinati, [1, 25, 100]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Il primo piatto', testo: 'Cucinato nella mia cucina, sul mio fuoco.', icona: { px: 'carne' } } : { titolo: `${n} piatti cucinati`, testo: 'La casa sa sempre di buono.', icona: { px: 'carne' } }),
  },
  {
    id: 'casa',
    cap: 'mestieri',
    trova: (p) => soglia(Object.keys(p.casa?.posti ?? {}).length, [1, 6]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Il primo mobile', testo: 'Una casa vuota è solo un tetto. Oggi ho cominciato ad arredarla.', icona: { px: 'candelabro' } } : { titolo: 'Casa dolce casa', testo: 'Sei mobili al loro posto. Adesso, quando torno, torno a casa.', icona: { px: 'candelabro' } }),
  },
  // ── sala dei trofei, orto e bacheca ──
  {
    id: 'sala',
    cap: 'mestieri',
    trova: (p) => soglia(contaCimeli(salaDi(p)), [3, 10, 20]),
    testo: ([n]) => (num(n) === 3 ? { titolo: 'La sala dei trofei', testo: 'Oltre la cucina c’è una stanza di piedistalli vuoti. Tre, da oggi, non lo sono più.', icona: { px: 'torre' } } : { titolo: `${n} cimeli nella sala`, testo: 'Ogni targa è una sera tornata a casa tardi. La sala dei trofei comincia a farsi stretta.', icona: { px: 'torre' } }),
  },
  {
    id: 'orto',
    cap: 'mestieri',
    trova: (p) => soglia(p.stat.raccolti, [1, 10, 50, 150]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Il primo raccolto', testo: 'Un seme, un po’ d’acqua, un po’ di pazienza. L’orto di Pietranera ha fatto il resto.', icona: { item: 'carota' } } : { titolo: `${n} raccolti`, testo: 'Ortensia dice che ho il pollice verde. Io ho soprattutto le ginocchia marroni.', icona: { item: 'zucca' } }),
  },
  {
    id: 'commissioni',
    cap: 'amici',
    trova: (p) => soglia(p.stat.commissioni, [1, 10, 30, 100]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'La prima commissione', testo: 'Un foglio appuntato in bacheca, un pacco consegnato, un paesano contento. Non serve sempre una spada.', icona: { px: 'pergamena' } } : { titolo: `${n} commissioni`, testo: 'Ormai appuntano i fogli e sanno già chi li staccherà.', icona: { px: 'pergamena' } }),
  },
  {
    id: 'taglie',
    cap: 'battaglie',
    trova: (p) => soglia(p.stat.taglie, [1, 5, 20, 50]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'La prima taglia', testo: 'Il manifesto diceva «Ricercato». Adesso qualcuno ci ha scritto sopra «Catturato».', icona: { px: 'teschio' } } : { titolo: `${n} taglie riscosse`, testo: 'I fuorilegge hanno cominciato a cambiare strada. O nome.', icona: { px: 'teschio' } }),
  },
  // ── storia ──
  {
    id: 'missione',
    cap: 'storia',
    trova: (p) => QUESTS.filter((q) => q.main && p.quests[q.id]?.s === 'fatta').map((q) => q.id),
    testo: ([id]) => {
      const q = QUESTS.find((x) => x.id === id);
      return q ? { titolo: q.title, testo: `${NPCS[q.giver]?.name ?? 'Qualcuno'}, al mio ritorno: «${q.done}»`, icona: { px: 'pergamena' } } : null;
    },
  },
  {
    id: 'favori',
    cap: 'storia',
    trova: (p) => soglia(QUESTS.filter((q) => !q.main && p.quests[q.id]?.s === 'fatta').length, [1, 5, 10, 20, 30]),
    testo: ([n]) => (num(n) === 1 ? { titolo: 'Un favore a qualcuno', testo: 'La prima missione per la gente di qui, lontano dalle grandi storie.', icona: { px: 'cuore' } } : { titolo: `${n} favori`, testo: `La gente di Pietranera ha chiesto aiuto ${n} volte, e ogni volta ho mantenuto la parola.`, icona: { px: 'cuore' } }),
  },
  {
    id: 'scelta',
    cap: 'storia',
    trova: (p) => Object.entries(p.storia?.scelte ?? {}).map(([b, o]) => `${b}:${o}`),
    testo: ([b, o]) => {
      const d = BIVIO_BY_ID[b];
      const op = d?.options.find((x) => x.id === o);
      return d && op ? { titolo: d.title, testo: `Toccava a me decidere. Ho scelto: ${op.label.replace(/[.:]+$/, '')}.`, icona: { px: 'candelabro' } } : null;
    },
  },
  {
    id: 'indizi',
    cap: 'storia',
    trova: (p) => ((p.storia?.indizi.length ?? 0) >= CLUES.length ? ['tutti'] : p.storia?.indizi.length ? ['primo'] : []),
    testo: ([w]) => (w === 'tutti' ? { titolo: SECRET.title, testo: 'Gli indizi si sono incastrati come le pietre di un arco. Adesso so chi è il Re Senza Sepolcro.', icona: { px: 'libro' } } : { titolo: 'Il primo indizio', testo: 'Qualcosa, sotto Pietranera, non torna. Ho cominciato a prendere appunti.', icona: { px: 'libro' } }),
  },
  {
    id: 'finale',
    cap: 'storia',
    trova: (p) => (p.storia?.finale ? [p.storia.finale] : []),
    testo: ([id]) => (ENDING_BY_ID[id] ? { titolo: ENDING_BY_ID[id].title, testo: ENDING_BY_ID[id].scene[0], icona: { px: 'luna' } } : null),
  },
  // ── amici e feste ──
  {
    // il primo giorno di ogni stagione vissuta (la scrive main.ts all'alba, con `annota`)
    id: 'stagione',
    cap: 'luoghi',
    testo: ([s, y]) => {
      const r = RIGA_STAGIONE[s as SeasonId];
      return r ? { titolo: num(y) > 1 ? `${r[0]} (anno ${y})` : r[0], testo: r[1], icona: { px: s } } : null;
    },
  },
  {
    id: 'festa',
    cap: 'amici',
    testo: ([f, y]) => {
      const d = FESTA_BY_ID[f as FestaId];
      return d ? { titolo: d.name, testo: `C’ero anch’io, in piazza: ${d.desc}.${num(y) > 1 ? ` Era l’anno ${y}.` : ''}`, icona: { px: 'fiore' } } : null;
    },
  },
  {
    id: 'sfida',
    cap: 'amici',
    // "festa:anno" con valore 1 è la sfida vinta (vedi feste.ts)
    trova: (p) => Object.entries(p.feste ?? {}).filter(([k, v]) => v >= 1 && /^[a-z]+:\d+$/.test(k) && FESTA_BY_ID[k.split(':')[0] as FestaId]).map(([k]) => k),
    testo: ([f]) => {
      const d = FESTA_BY_ID[f as FestaId];
      return d ? { titolo: `Sfida vinta: ${d.challenge}`, testo: `Alla ${d.name}, davanti a tutto il paese.`, icona: { px: 'fiore' } } : null;
    },
  },
  {
    id: 'insieme',
    cap: 'amici',
    testo: ([nome]) => ({ titolo: `In viaggio con ${nome || 'un amico'}`, testo: 'Due squadre, una strada sola. È cominciata oggi.', icona: { px: 'coppia' } }),
  },
  {
    id: 'scambio',
    cap: 'amici',
    // argomenti: amico e giorno (al massimo una pagina al giorno per amico); `x`: dato e ricevuto
    testo: ([nome], v) => ({ titolo: `Affari con ${nome || 'un amico'}`, testo: `${v.x?.[0] ? `Ho dato ${v.x[0]}` : 'Non ho dato niente'}${v.x?.[1] ? ` e ho ricevuto ${v.x[1]}` : v.x?.[0] ? ', senza volere niente in cambio' : ''}. Stretta di mano.`, icona: { px: 'coppia' } }),
  },
];
export const REGOLA_BY_ID: Record<string, Regola> = Object.fromEntries(REGOLE.map((r) => [r.id, r]));

// ───────────────────────── scrivere ─────────────────────────

/** Pagine tenute al massimo: oltre, si tolgono le più vecchie fra quelle che si ripetono. */
export const MAX_VOCI = 600;
const RIPETIBILI = /^(scambio|festa|insieme):/;

export interface Contesto {
  /** tempo del mondo in cui si gioca (in due: quello di chi ospita) */
  t: number;
  luogo?: string;
  amico?: string;
}

const diario = (p: Profile): Diario => (p.diario ??= { voci: [] });
const breve = (s: string, n: number) => s.slice(0, n);
const arg = (s: string) => s.replace(/:/g, ' ').trim().slice(0, 40);

function scrivi(p: Profile, k: string, c: Contesto, x?: string[]): Voce {
  const v: Voce = { k, t: Math.round(c.t) };
  if (c.luogo) v.l = breve(c.luogo, 60);
  if (c.amico) v.c = breve(c.amico, 12);
  if (x?.some(Boolean)) v.x = x.map((s) => breve(s, 120));
  const d = diario(p);
  d.voci.push(v);
  if (d.voci.length > MAX_VOCI) {
    const i = d.voci.findIndex((o) => RIPETIBILI.test(o.k));
    if (i >= 0) {
      d.voci.splice(i, 1);
      if (d.lette !== undefined && d.lette > i) d.lette--;
    }
  }
  return v;
}

/** chiavi già scritte: si rifà solo quando il libro cambia */
let setOf: Voce[] | null = null;
let setN = -1;
let setKeys = new Set<string>();
function chiavi(p: Profile): Set<string> {
  const v = diario(p).voci;
  if (setOf !== v || setN !== v.length) {
    setOf = v;
    setN = v.length;
    setKeys = new Set(v.map((o) => o.k));
  }
  return setKeys;
}

/** Scrive tutto ciò che nel salvataggio risulta accaduto e nel libro ancora non c'è. */
export function aggiorna(p: Profile, c: Contesto): Voce[] {
  const got = chiavi(p);
  const out: Voce[] = [];
  for (const r of REGOLE) {
    if (!r.trova) continue;
    for (const a of r.trova(p)) {
      const k = `${r.id}:${a}`;
      if (got.has(k)) continue;
      got.add(k);
      out.push(scrivi(p, k, c, c.t >= 0 ? r.ricorda?.(p, a.split(':')) : undefined));
    }
  }
  setN = diario(p).voci.length;
  return out;
}

/** Un momento che il salvataggio non ricorda da solo. Ogni combinazione si scrive una volta. */
export function annota(p: Profile, regola: string, args: string[], c: Contesto, x?: string[]): Voce | null {
  if (!REGOLA_BY_ID[regola]) return null;
  const k = `${regola}:${args.map(arg).join(':') || '1'}`;
  if (chiavi(p).has(k)) return null;
  return scrivi(p, k, c, x);
}

/** Un salvataggio di prima del diario: ciò che è già successo finisce fra i ricordi, senza data inventata. */
export function primaPagina(p: Profile): Diario {
  p.diario = { voci: [] };
  aggiorna(p, { t: -1 });
  p.diario.lette = p.diario.voci.length;
  return p.diario;
}

export function cleanDiario(raw: unknown): Diario | undefined {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as Diario).voci)) return undefined;
  const seen = new Set<string>();
  const voci: Voce[] = [];
  for (const o of (raw as Diario).voci as Partial<Voce>[]) {
    if (!o || typeof o.k !== 'string' || !/^[a-z-]+:./.test(o.k) || o.k.length > 140 || seen.has(o.k)) continue;
    seen.add(o.k);
    const v: Voce = { k: o.k, t: typeof o.t === 'number' && isFinite(o.t) ? o.t : -1 };
    if (typeof o.l === 'string') v.l = breve(o.l, 60);
    if (typeof o.c === 'string') v.c = breve(o.c, 12);
    if (Array.isArray(o.x)) v.x = o.x.slice(0, 4).map((s) => (typeof s === 'string' ? breve(s, 120) : ''));
    if (typeof o.d === 'string') v.d = breve(o.d, 60);
    voci.push(v);
  }
  const l = (raw as Diario).lette;
  const d: Diario = { voci };
  if (typeof l === 'number' && isFinite(l)) d.lette = Math.max(0, Math.min(voci.length, Math.floor(l)));
  return d;
}

// ───────────────────────── leggere ─────────────────────────

export interface Pagina extends Testo {
  v: Voce;
  cap: Capitolo;
  /** posto nel libro (per sapere se è già stata letta) */
  i: number;
  /** "Primavera, giorno 3" · dove · con chi */
  data: string;
  sotto: string;
}

export function dataDi(t: number): string {
  if (t < 0) return 'Prima di questo diario';
  const c = calendarAt(t);
  return `${SEASONS[c.season].name}, giorno ${c.dayInSeason} di ${DAYS_PER_SEASON} · anno ${c.year}`;
}

/** Versione del calendario: 3 = stagioni di cinque giorni (la 2 di due, prima ancora di sette). */
export const CAL_V = 3;
/** Le pagine di un salvataggio con un altro calendario: la data resta quella che si leggeva allora. */
export function dateFerme(d: Diario, calV?: number): void {
  const n = calV === 2 ? 2 : 7;
  for (const v of d.voci) {
    if (v.t < 0 || v.d) continue;
    const g = dayIndex(v.t);
    v.d = `${SEASONS[SEASON_IDS[Math.floor((g % (n * 4)) / n)]].name}, giorno ${(g % n) + 1} di ${n} · anno ${Math.floor(g / (n * 4)) + 1}`;
  }
}

/** Le pagine da mostrare, dalla prima all'ultima. */
export function pagine(p: Profile, cap?: Capitolo): Pagina[] {
  const out: Pagina[] = [];
  (p.diario?.voci ?? []).forEach((v, i) => {
    const [id, ...args] = v.k.split(':');
    const r = Object.hasOwn(REGOLA_BY_ID, id) ? REGOLA_BY_ID[id] : null;
    if (!r || (cap && r.cap !== cap)) return;
    let t: Testo | null = null;
    try {
      t = r.testo(args, v);
    } catch {
      /* una pagina che non si riesce a leggere non rovina il libro */
    }
    if (t) out.push({ ...t, v, i, cap: r.cap, data: v.d ?? dataDi(v.t), sotto: [v.l, v.c ? `con ${v.c}` : ''].filter(Boolean).join(' · ') });
  });
  return out;
}

/** Pagine scritte e non ancora lette. */
export function nuove(p: Profile): number {
  const d = p.diario;
  return d ? Math.max(0, d.voci.length - (d.lette ?? 0)) : 0;
}

export function segnaLette(p: Profile): void {
  if (p.diario) p.diario.lette = p.diario.voci.length;
}

/** Il giorno di gioco (per le pagine che si scrivono al massimo una volta al giorno). */
export const giorno = (t: number) => String(dayIndex(t));
