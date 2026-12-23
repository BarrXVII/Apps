// Le isole del Mare delle Nebbie: cosa si sa di loro, cosa ci si trova, il mistero del faro spento.
// Qui ci sono lo stato nel profilo (di ognuno il suo, anche in due) e le regole; il gioco le chiama da
// src/isole.ts, la mappa è in game/mare.ts, la barca in game/barca.ts. Niente grafica.
//
// Il filo del mistero: diario del guardiano (Scoglio del Faro) → lente (Secca del Galeone) → faro
// acceso → la nebbia si apre → Isola Senza Nome → la verità → Nerina.
import { Rng } from './rng';
import type { Stack } from './items';
import { addMats, matCount, materialDrops, takeMats, type MatHolder } from './materials';
import { ISOLA_IDS, largo, rivaAt, type IsolaId, type Mare, type Posto } from './mare';
import type { Ormeggio } from './barca';

export type FattoMare = 'diario' | 'lente' | 'faro' | 'conche' | 'verita' | 'nerina' | 'tartaruga';
const FATTI: FattoMare[] = ['diario', 'lente', 'faro', 'conche', 'verita', 'nerina', 'tartaruga'];

export interface MareStato {
  /** la barca è rimessa a nuovo */
  barca?: boolean;
  /** dove è stata lasciata (assente: al pontile) */
  pos?: Ormeggio;
  /** isole su cui si è messo piede, nell'ordine */
  viste: IsolaId[];
  /** cose fatte */
  fatti: FattoMare[];
  /** casse alla deriva già ripescate: giorno → numeri */
  casse?: { g: number; n: number[] };
  /** banchi di pesci: quando ci si è pescato l'ultima volta (`tempo`) */
  banchi?: Record<string, number>;
  /** ultimo giorno in cui la tartaruga ha regalato qualcosa */
  tarta?: number;
}

export interface MareHolder extends MatHolder {
  mare?: MareStato;
  tempo: number;
  coins: number;
}

export const mareDi = (p: MareHolder): MareStato => (p.mare ??= { viste: [], fatti: [] });
export const fatto = (p: MareHolder, f: FattoMare) => !!p.mare?.fatti.includes(f);
/** Segna una cosa fatta; falso se lo era già. */
export function segna(p: MareHolder, f: FattoMare): boolean {
  const m = mareDi(p);
  if (m.fatti.includes(f)) return false;
  m.fatti.push(f);
  return true;
}

/** Pulisce lo stato al caricamento: solo cose conosciute, numeri veri. */
export function cleanMare(v: unknown): MareStato | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const lista = <T extends string>(x: unknown, ok: readonly T[]) => (Array.isArray(x) ? [...new Set(x)].filter((s): s is T => ok.includes(s as T)) : []);
  const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const out: MareStato = { viste: lista(o.viste, ISOLA_IDS), fatti: lista(o.fatti, FATTI) };
  if (o.barca === true) out.barca = true;
  const p = o.pos as Ormeggio | undefined;
  if (p && num(p.x) && num(p.z) && num(p.f)) out.pos = { x: p.x, z: p.z, f: p.f };
  const c = o.casse as { g: unknown; n: unknown } | undefined;
  if (c && num(c.g) && Array.isArray(c.n)) out.casse = { g: c.g, n: c.n.filter(num) };
  if (o.banchi && typeof o.banchi === 'object') {
    out.banchi = {};
    for (const [k, t] of Object.entries(o.banchi as object)) if (num(t) && Object.keys(out.banchi).length < 40) out.banchi[k] = t;
  }
  if (num(o.tarta)) out.tarta = o.tarta;
  return out.barca || out.viste.length || out.fatti.length ? out : undefined;
}

// ───────────────────────── la barca ─────────────────────────

export const BARCA_MONETE = 300;
export const BARCA_MAT: Record<string, number> = { 'ferro-grezzo': 4 };

/** Perché non si può rimettere in mare la Rondine, oppure null. */
export function barcaBlocco(p: MareHolder): string | null {
  if (p.mare?.barca) return 'La Rondine è già in acqua';
  if (matCount(p, 'ferro-grezzo') < BARCA_MAT['ferro-grezzo']) return `Servono ${BARCA_MAT['ferro-grezzo']} pepite di ferro grezzo (ne hai ${matCount(p, 'ferro-grezzo')})`;
  if (p.coins < BARCA_MONETE) return `Servono ${BARCA_MONETE} monete`;
  return null;
}
/** Paga e ripara: tutto o niente. */
export function riparaBarca(p: MareHolder): boolean {
  if (barcaBlocco(p) || !takeMats(p, BARCA_MAT)) return false;
  p.coins -= BARCA_MONETE;
  mareDi(p).barca = true;
  return true;
}

// ───────────────────────── le isole ─────────────────────────

/** Mette piede su un'isola: vero la prima volta. */
export function scopri(p: MareHolder, id: IsolaId): boolean {
  const m = mareDi(p);
  if (m.viste.includes(id)) return false;
  m.viste.push(id);
  return true;
}
/** L'isola si può vedere sulla carta? (solo dopo esserci stati) */
export const nota = (p: MareHolder, id: IsolaId) => !!p.mare?.viste.includes(id);

/** Righe d'arrivo: quello che si vede e si sente mettendo piede a terra. */
export const ISOLA_RIGA: Record<IsolaId, string> = {
  faro: 'Gabbiani, vento e una torre senza luce',
  galeone: 'Legno spezzato, e passi di chi non respira più',
  atollo: 'Il mare qui canta, se lo ascolti nell’ordine giusto',
  senzanome: 'Nessuna carta la segna',
};

export interface Premio {
  coins: number;
  arma?: string;
  gear?: string;
  mats?: Stack[];
  items?: Stack[];
}

/** I premi unici, uno per giocatore. I materiali della forgia vengono da `materialDrops('isola')`. */
export function premio(f: 'lente' | 'conche' | 'verita' | 'nerina', rnd: () => number): Premio {
  switch (f) {
    case 'lente':
      return { coins: 260, gear: 'stivali-corsaro', mats: materialDrops('isola', 7, rnd) };
    case 'conche':
      return { coins: 380, gear: 'anello-maree', mats: [...materialDrops('isola', 9, rnd), { id: 'zaffiro', n: 1 }] };
    case 'verita':
      return { coins: 650, arma: 'sciabola-nebbie', mats: [...materialDrops('isola', 11, rnd), { id: 'cuore-titano', n: 1 }, { id: 'scaglia-antica', n: 2 }] };
    case 'nerina':
      return { coins: 200, items: [{ id: 'zuppa-pesce', n: 3 }] };
  }
}

/** Le conche si suonano in quest'ordine: lo dice la lastra del santuario. */
export const CONCHE = ['conca-gigante', 'conca-bimbo', 'conca-madre'];
export const CONCA_NOME: Record<string, string> = { 'conca-gigante': 'Conca grande', 'conca-bimbo': 'Conca piccola', 'conca-madre': 'Conca rosata' };
/** Suona una conca: la nuova sequenza (vuota se ha sbagliato) e se è completa. */
export function suona(seq: readonly string[], id: string): { seq: string[]; esito: 'bene' | 'male' | 'fatto' } {
  if (CONCHE[seq.length] !== id) return { seq: CONCHE[0] === id ? [id] : [], esito: 'male' };
  const s = [...seq, id];
  return { seq: s, esito: s.length === CONCHE.length ? 'fatto' : 'bene' };
}

/** Il posto notevole a portata di mano. */
export function postoAt(m: Mare, x: number, z: number, r = 1.75): Posto | null {
  let best: Posto | null = null;
  let bd = r;
  for (const p of m.posti) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) ((bd = d), (best = p));
  }
  return best;
}

export const TESTI = {
  diario: [
    '«Notte 211. La lente è lucida, il fuoco alto. Finché gira, l’isola resta dov’è: la vedo, laggiù a sud, col suo muschio che brilla.»',
    '«Notte 212. Un galeone senza bandiera è entrato nella cala. Il capitano vuole sapere cosa c’è sull’isola. Gli ho detto: niente. Non mi ha creduto.»',
    '«Notte 213. Mi hanno preso la lente. Il faro è buio e la nebbia si è chiusa. Che Dio li perdoni: senza luce, da qui, non si torna a casa.» — Teodoro, guardiano',
  ],
  lente: 'Nella cabina, una lente grande come uno scudo, avvolta nella bandiera. Il giornale di bordo si ferma a metà di una riga: «La nebbia si è chiusa. Giriamo in tondo da tre giorni. Quel vecchio sapeva…»',
  lastra: ['Una lastra di corallo, consumata dalle onde:', '«La marea parla per prima con la voce del gigante, risponde quella del bambino, chiude quella della madre. Allora l’ostrica si apre.»'],
  conche: 'Tre voci, una sola nota. L’acqua della laguna si ritira, il guscio del santuario si apre piano, e dentro c’è un anello che sa di sale.',
  verita: [
    'Sulla pietra, in mezzo al cerchio, un nome solo: Livia. E sotto, più piccolo: «figlia di Teodoro. Il mare me l’ha data, il mare l’ha tenuta».',
    'Non c’era nessun tesoro da nascondere. C’era lei. Il faro teneva l’isola al suo posto, perché un padre potesse vederla ogni notte.',
    'Accanto, piantata nella terra, la sciabola del capitano che l’aveva cercata per avidità. Adesso la luce è tornata: Livia non è più sola.',
  ],
  nerina: 'Nerina legge due volte il nome, poi guarda il mare. «Livia era la sorella di mia nonna. Dicevano che era partita. E invece era lì, con la luce accesa…» Si asciuga gli occhi col grembiule. «Tieni. Cucinata adesso. E la Rondine è tua, finché galleggia.»',
};

// ───────────────────────── al largo ─────────────────────────

/** Banchi di pesci: girano i gabbiani, si pesca meglio. Si esauriscono per un po'. */
export const BANCHI: { id: string; x: number; z: number }[] = [
  { id: 'b0', x: 447, z: 292 },
  { id: 'b1', x: 487, z: 264 },
  { id: 'b2', x: 509, z: 214 },
  { id: 'b3', x: 558, z: 286 },
  { id: 'b4', x: 478, z: 353 },
];
export const BANCO_R = 5;
export const BANCO_SECS = 240;
export const banchiPronti = (p: MareHolder) => BANCHI.filter((b) => p.tempo - (p.mare?.banchi?.[b.id] ?? -1e9) >= BANCO_SECS);
export const bancoAt = (p: MareHolder, x: number, z: number) => banchiPronti(p).find((b) => Math.hypot(b.x - x, b.z - z) < BANCO_R) ?? null;
export function pescaBanco(p: MareHolder, id: string) {
  (mareDi(p).banchi ??= {})[id] = p.tempo;
}

/** Casse alla deriva del giorno: posti sempre uguali per tutti, diversi ogni giorno. */
export const CASSE = 6;
export function casse(m: Mare, giorno: number): { i: number; x: number; z: number }[] {
  const rng = new Rng((0xca55e + giorno * 7919) >>> 0);
  const out: { i: number; x: number; z: number }[] = [];
  for (let t = 0; t < 400 && out.length < CASSE; t++) {
    const x = rng.range(434, 566), z = rng.range(188, 380);
    if (largo(x, z) > 0.75 || rivaAt(m, x, z) > -3.5) continue;
    if (m.scogli.some((s) => Math.hypot(s.x - x, s.z - z) < 4) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 24)) continue;
    out.push({ i: out.length, x, z });
  }
  return out;
}
export const cassaPresa = (p: MareHolder, giorno: number, i: number) => p.mare?.casse?.g === giorno && p.mare.casse.n.includes(i);
/** Ripesca una cassa: monete e qualche materiale; null se era già stata presa. */
export function ripesca(p: MareHolder, giorno: number, i: number, rnd: () => number): { coins: number; mats: Stack[] } | null {
  if (cassaPresa(p, giorno, i)) return null;
  const m = mareDi(p);
  if (m.casse?.g !== giorno) m.casse = { g: giorno, n: [] };
  m.casse.n.push(i);
  const mats = addMats(p, rnd() < 0.3 ? materialDrops('isola', 8, rnd).slice(0, 2) : materialDrops('baule', 6, rnd));
  return { coins: 25 + Math.floor(rnd() * 46), mats };
}

/** Nonna Marea, la tartaruga grande come un'isola: ogni giorno in un punto diverso del mare. */
const GIRO_TARTA: [number, number][] = [[489, 292], [520, 258], [482, 208], [566, 262], [470, 312]];
export function tartaruga(giorno: number): { x: number; z: number; f: number } {
  const i = ((giorno * 3 + 1) % GIRO_TARTA.length + GIRO_TARTA.length) % GIRO_TARTA.length;
  const [x, z] = GIRO_TARTA[i];
  return { x, z, f: i * 1.3 };
}
export const TARTA_R = 4.6;
/** Il dono di oggi (materiali del mare), oppure null se l'ha già fatto. */
export function donoTarta(p: MareHolder, giorno: number, rnd: () => number): Stack[] | null {
  const m = mareDi(p);
  if (m.tarta === giorno) return null;
  m.tarta = giorno;
  segna(p, 'tartaruga');
  return addMats(p, materialDrops('isola', 9, rnd));
}
