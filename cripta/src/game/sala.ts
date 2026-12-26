// La sala dei trofei di casa: una stanza a est della cucina dove i cimeli compaiono da soli. Tutto si
// ricava da ciò che il salvataggio registra già (boss battuti, rivincite, pesci, armi, campioni,
// imprese): niente campi nuovi, e chi gioca da prima li trova tutti al loro posto.
// Solo dati: la pianta (piedistalli e targhe) e cosa c'è sopra. Il disegno è in render/trofei.ts.
import { AURA } from './aura';
import { BARRU } from './barru';
import { BOSSES, ENEMY_BY_ID } from './enemies';
import { FISH, FISH_DEF, fmtKg, sizeLabel } from './fish';
import { ITEM_BY_ID } from './items';
import type { PropSpot } from './dungeon';
import { bossVictories, fmtTime, rankLabel } from './rematch';
import type { Profile } from './save';
import { ARMA_BY_ID, ARMI } from './weapons';
import { TROPHIES } from './bestiary';

/** Un posto della sala: piedistallo, bacheca o rastrelliera (caselle piene) e la casella da cui si legge la targa. */
export interface PostoSala {
  /** cosa ci va: 'boss:<id>', 'pesci', 'armi', 'campioni', 'imprese' */
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** davanti alla targa */
  px: number;
  py: number;
}

/** Prima colonna della stanza (il suo muro è la vecchia parete est della casa) e larghezza interna. */
export const SALA_X = 26;
export const SALA_W = 15;

/** Boss nell'ordine della sala: in fondo Barrù al centro, attorno le Ombre, poi le grotte. */
const FONDO = ['boss-ratto', 'boss-ragno', 'boss-cavaliere', BARRU, 'boss-golem', 'boss-scorpione', 'boss-wyrm'];
const MEZZO = ['boss-spore', 'boss-troll', 'boss-cristallo', 'boss-verme', 'boss-ares', 'boss-vigilio'];

export const POSTI_SALA: PostoSala[] = (() => {
  const P: PostoSala[] = [];
  const put = (key: string, x: number, y: number, w: number, h: number) => P.push({ key, x, y, w, h, px: x + (w >> 1), py: y + h });
  const X = SALA_X;
  // parete di fondo: sette posti, Barrù è largo due caselle
  [0, 2, 4, 6, 9, 11, 13].forEach((dx, i) => put(`boss:${FONDO[i]}`, X + dx + (i === 3 ? 0.5 : 0), 1, i === 3 ? 2 : 1, 1));
  // fila di mezzo: tre e tre, col corridoio al centro
  [1, 3, 5, 9, 11, 13].forEach((dx, i) => put(`boss:${MEZZO[i]}`, X + dx, 5, 1, 1));
  // terza fila: pesci a sinistra, armi a destra
  put('pesci', X + 1, 9, 5, 1);
  put('armi', X + 9, 9, 5, 1);
  // in basso, contro la parete est: lo stendardo dei campioni e la vetrina delle imprese
  put('campioni', X + 9, 13, 2, 1);
  put('imprese', X + 12, 13, 2, 1);
  // contro la parete ovest, fuori dal passaggio: Ottone, venuto su dai sotterranei
  put('boss:boss-custode', X, 11, 1, 1);
  // dirimpetto, contro la parete est: il pallone di Avrà Aura
  put(`boss:${AURA}`, X + SALA_W - 1, 11, 1, 1);
  return P;
})();
// il posto di Barrù sta fra due caselle: piene tutte e due
for (const p of POSTI_SALA) if (p.key === `boss:${BARRU}`) (p.x = SALA_X + 6), (p.px = SALA_X + 7);

/** Boss che un domani non hanno un posto disegnato: si leggono comunque nell'elenco della sala. */
export const bossDellaSala = (): string[] => [...new Set([...FONDO, ...MEZZO, ...BOSSES.map((b) => b.id), BARRU, AURA])].filter((id) => ENEMY_BY_ID[id]);

export interface SalaData {
  /** boss battuti: vittorie e tempo migliore in secondi */
  boss: Record<string, { v: number; best?: number }>;
  /** pesci leggendari presi, col peso del più grosso (0: preso prima che si pesassero) */
  pesci: Record<string, number>;
  /** il pesce comune più grosso per la sua specie */
  grosso?: { id: string; kg: number };
  armi: string[];
  campioni: number;
  imprese: number;
}

const LEGG_PESCI = FISH.filter((f) => ITEM_BY_ID[f.id]?.rarity === 3).map((f) => f.id);
export const LEGG_ARMI = ARMI.filter((a) => a.rarity === 'leggendaria').map((a) => a.id);
export const PESCI_SALA = LEGG_PESCI;
export const SOGLIE_CAMPIONI = [1, 10, 25, 50, 100];

/** Cosa c'è nella sala di questo profilo. */
export function salaDi(p: Profile): SalaData {
  const boss: SalaData['boss'] = {};
  for (const id of new Set([...p.bosses, ...Object.keys(p.bossRanks ?? {})])) {
    const v = bossVictories(p, id);
    if (v > 0 && ENEMY_BY_ID[id]?.boss) boss[id] = { v, ...(p.bossRanks?.[id]?.best ? { best: p.bossRanks[id].best } : {}) };
  }
  // vecchi salvataggi: il bestiario ricorda anche chi non era ancora nella lista dei boss
  for (const [id, n] of Object.entries(p.bestiario)) if (n > 0 && ENEMY_BY_ID[id]?.boss && !boss[id]) boss[id] = { v: 1 };
  const rec = p.recordPesci ?? {};
  const pesci: Record<string, number> = {};
  for (const id of LEGG_PESCI) if ((p.pesca[id] ?? 0) > 0 || rec[id] > 0) pesci[id] = Math.max(0, rec[id] ?? 0);
  let grosso: SalaData['grosso'];
  for (const [id, kg] of Object.entries(rec)) if (FISH_DEF[id] && !LEGG_PESCI.includes(id) && kg > (grosso?.kg ?? 0)) grosso = { id, kg };
  return { boss, pesci, ...(grosso ? { grosso } : {}), armi: LEGG_ARMI.filter((a) => p.armi.includes(a)), campioni: Math.floor(p.stat.elite ?? 0), imprese: p.trofei.filter((t) => TROPHIES.some((x) => x.id === t)).length };
}

/** Quanti cimeli sono esposti (per il diario e la targa all'ingresso) e quanti possono essere. */
export function contaCimeli(s: SalaData): number {
  return Object.keys(s.boss).length + Object.keys(s.pesci).length + s.armi.length + (s.campioni > 0 ? 1 : 0) + (s.imprese > 0 ? 1 : 0) + (s.grosso ? 1 : 0);
}
export const totaleCimeli = () => bossDellaSala().length + LEGG_PESCI.length + LEGG_ARMI.length + 3;

// ───────────────────────── in due ─────────────────────────
// La disposizione dei mobili viaggia già fra i due giocatori ("posti"): i cimeli del padrone di casa
// ci salgono sopra in una riga sola, così anche l'ospite li vede.

export const CHIAVE_SALA = '@sala';
export const salaInPosti = (p: Profile): Record<string, string> => ({ ...(p.casa?.posti ?? {}), [CHIAVE_SALA]: JSON.stringify(salaDi(p)) });

/** I cimeli arrivati coi mobili, controllati (dall'altro telefono può arrivare qualsiasi cosa). */
export function leggiSala(posti: Record<string, string> | undefined): SalaData | undefined {
  const raw = posti?.[CHIAVE_SALA];
  if (typeof raw !== 'string' || raw.length > 6000) return undefined;
  try {
    const r = JSON.parse(raw) as Partial<SalaData>;
    const num = (v: unknown, m = 1e6) => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(m, v) : 0);
    const boss: SalaData['boss'] = {};
    for (const [id, b] of Object.entries(r.boss ?? {})) if (ENEMY_BY_ID[id]?.boss && num(b?.v)) boss[id] = { v: Math.floor(num(b.v, 9999)), ...(num(b.best) ? { best: num(b.best) } : {}) };
    const pesci: Record<string, number> = {};
    for (const [id, kg] of Object.entries(r.pesci ?? {})) if (LEGG_PESCI.includes(id)) pesci[id] = num(kg, 999);
    return {
      boss,
      pesci,
      ...(r.grosso && FISH_DEF[r.grosso.id] && num(r.grosso.kg) ? { grosso: { id: r.grosso.id, kg: num(r.grosso.kg, 999) } } : {}),
      armi: (Array.isArray(r.armi) ? r.armi : []).filter((a) => LEGG_ARMI.includes(a)),
      campioni: Math.floor(num(r.campioni)),
      imprese: Math.min(TROPHIES.length, Math.floor(num(r.imprese))),
    };
  } catch {
    return undefined;
  }
}

// ───────────────────────── targhe ─────────────────────────

/** Le frasi incise sotto i cimeli dei boss. */
const INCISIONI: Record<string, string> = {
  'boss-ratto': 'Portava la corona storta. Adesso è dritta.',
  'boss-ragno': 'Otto occhi, e nessuno ha visto arrivare la lama.',
  'boss-cavaliere': 'L’elmo è vuoto. Lo era anche prima.',
  'boss-golem': 'Scalda ancora la stanza, nelle notti d’inverno.',
  'boss-scorpione': 'Non toccare la punta.',
  'boss-wyrm': 'La neve sul muso non si scioglie mai.',
  'boss-spore': 'Ogni primavera ne nasce uno piccolo accanto.',
  'boss-troll': 'Brontola nel sonno. È legno, ma brontola.',
  'boss-cristallo': 'Al tramonto riempie il muro di arcobaleni.',
  'boss-verme': 'Centoventi denti. Li abbiamo contati due volte.',
  'boss-ares': 'Torna sempre. Intanto, la sua maschera di brace.',
  'boss-vigilio': 'La corona del Re Senza Sepolcro. Nessuno la indossi.',
  'boss-custode': 'Ogni tanto fa clac. Nessuno ha più la chiave per fermarlo.',
  [BARRU]: 'Il berretto del Gigante delle Nebbie. Ci sta dentro una barca.',
  [AURA]: 'Il pallone del Gigante del Tramonto. Di notte si legge senza candela.',
};

export interface Targa {
  key: string;
  titolo: string;
  /** righe piccole: grado, tempo, peso */
  righe: string[];
  testo: string;
  /** false: il posto è ancora vuoto */
  c: boolean;
  icona: { mostro: string } | { item: string } | { arma: string } | { px: string };
}

export function targa(key: string, s: SalaData | undefined): Targa {
  const [k, id] = key.split(':');
  if (k === 'boss' && ENEMY_BY_ID[id]) {
    const b = s?.boss[id];
    if (!b) return { key, titolo: 'Piedistallo vuoto', righe: ['Aspetta un boss'], testo: 'C’è già il chiodo, manca solo il vinto. La targa si inciderà da sola.', c: false, icona: { px: 'lucchetto' } };
    return {
      key,
      titolo: ENEMY_BY_ID[id].name,
      righe: [b.v === 1 ? 'Sconfitto una volta' : `Sconfitto ${b.v} volte`, ...(b.v > 1 ? [`Rivincita vinta: ${rankLabel(Math.min(5, b.v - 1))}`] : []), ...(b.best ? [`Tempo migliore: ${fmtTime(b.best)}`] : [])],
      testo: INCISIONI[id] ?? 'Qui giace ciò che resta di una grande battaglia.',
      c: true,
      icona: { mostro: id },
    };
  }
  if (k === 'pesci') {
    if (id && s && (id in s.pesci || s.grosso?.id === id)) {
      const kg = s.pesci[id] ?? s.grosso?.kg ?? 0;
      return { key, titolo: ITEM_BY_ID[id].name, righe: [kg ? `Peso: ${fmtKg(kg)} · ${sizeLabel(id, kg)}` : 'Il peso non l’ha segnato nessuno', FISH_DEF[id].where], testo: id in s.pesci ? 'Un pesce leggendario, impagliato con la bocca aperta: anche lui non ci credeva.' : 'Il più pesante fra i pesci di tutti i giorni.', c: true, icona: { item: id } };
    }
    const n = Object.keys(s?.pesci ?? {}).length;
    return { key, titolo: 'La parete dei pesci', righe: [`Leggendari: ${n} su ${LEGG_PESCI.length}`], testo: n || s?.grosso ? 'I pesci leggendari e il più grosso di tutti gli altri.' : 'Assi levigate e ganci vuoti. Aspettano un pesce leggendario.', c: n > 0 || !!s?.grosso, icona: { item: 'carpa-dorata' } };
  }
  if (k === 'armi') {
    if (id && ARMA_BY_ID[id] && s?.armi.includes(id)) return { key, titolo: ARMA_BY_ID[id].name, righe: ['Arma leggendaria'], testo: ARMA_BY_ID[id].lore, c: true, icona: { arma: id } };
    const n = s?.armi.length ?? 0;
    return { key, titolo: 'La rastrelliera delle leggende', righe: [`Armi leggendarie: ${n} su ${LEGG_ARMI.length}`], testo: n ? 'Copie fedeli: quelle vere stanno in mano a chi le usa.' : 'Ganci d’ottone, ancora lucidi. Aspettano un’arma leggendaria.', c: n > 0, icona: { arma: LEGG_ARMI[0] } };
  }
  if (k === 'campioni') {
    const n = s?.campioni ?? 0;
    const next = SOGLIE_CAMPIONI.find((x) => x > n);
    return { key, titolo: 'Lo stendardo dei campioni', righe: [n === 1 ? 'Un campione abbattuto' : `Campioni abbattuti: ${n}`, ...(next ? [`Il prossimo teschio a ${next}`] : ['Tutti i teschi al loro posto'])], testo: n ? 'Un teschio d’ottone per ogni traguardo. Lo stendardo si fa più pesante, e più bello.' : 'Un’asta nuda. Chi porta un nome, là fuori, può vestirla.', c: n > 0, icona: { px: 'teschio' } };
  }
  const n = s?.imprese ?? 0;
  return { key: 'imprese', titolo: 'La vetrina delle imprese', righe: [`Imprese riscosse: ${n} su ${TROPHIES.length}`], testo: n ? 'Una coppa per ogni impresa riscossa nel Bestiario.' : 'Ripiani vuoti e vetro pulito. Le coppe arrivano riscuotendo le imprese nel Bestiario.', c: n > 0, icona: { px: 'torre' } };
}

/** L'elenco completo della sala, posto per posto. */
export function targhe(s: SalaData | undefined): Targa[] {
  const out = bossDellaSala().map((id) => targa(`boss:${id}`, s));
  if (Object.keys(s?.pesci ?? {}).length || s?.grosso) for (const id of [...Object.keys(s!.pesci), ...(s!.grosso ? [s!.grosso.id] : [])]) out.push(targa(`pesci:${id}`, s));
  else out.push(targa('pesci', s));
  if (s?.armi.length) for (const id of s.armi) out.push(targa(`armi:${id}`, s));
  else out.push(targa('armi', s));
  out.push(targa('campioni', s), targa('imprese', s));
  return out;
}

/** Le targhe da leggere camminando: una davanti a ogni posto, col nome del cimelio. */
export const targheProps = (s?: SalaData): PropSpot[] => POSTI_SALA.map((p) => ({ x: p.px, y: p.py, kind: 'targa' as const, key: p.key, name: targa(p.key, s).titolo }));
