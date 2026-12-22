// Gli avamposti alleati: dodici posti amici sparsi per le Terre, uno almeno per regione più il porto
// di Nerina. Dentro la cinta si è al sicuro: nessun mostro entra, i colpi nemici si spengono sul
// confine, e la vita torna piano. In mezzo c'è la pietra del viaggio (quella della regione, con lo
// stesso nome di sempre: chi l'aveva già svegliata la ritrova sveglia).
//
// Tutto è deciso a tavolino: niente generatore casuale, così il resto della mappa (bauli, campi,
// vene, tesori) non si sposta di una casella. `conAvamposti` prende la mappa col mare già pronta,
// ripulisce ogni radura, alza la cinta lasciando aperte le strade e dispone tende, torrette e casse.
// Solo dati e regole, niente grafica (render/avamposti.ts). Attenzione ai giri d'import: overworld.ts
// importa questo file, quindi qui si usano le sue costanti solo dentro le funzioni.
import { FLOOR, WALL, type DungeonData, type PropSpot } from './dungeon';
import { G, LAIRS, O, REGIONS, isOverworld, regionOf, type Camp, type OverworldData, type RegionId } from './overworld';

export type AvampostoId = 'prati' | 'bosco' | 'palude' | 'cimitero' | 'cenere' | 'dune' | 'gelo' | 'selva' | 'porto' | 'valico' | 'sudest' | 'sudovest';

/** Cosa si può trovare in un avamposto (lo disegna render/avamposti.ts). */
export type PezzoTipo = 'falo' | 'casa' | 'tenda' | 'torretta' | 'casse' | 'armi' | 'carro' | 'branda' | 'panca' | 'speciale' | 'legna' | 'tavolo' | 'banco' | 'rastrelliera' | 'merce';

export interface Pezzo {
  k: PezzoTipo;
  /** angolo in alto a sinistra e misure in caselle */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** I banchi dei mercanti: provviste, armi del posto e, in sei avamposti, un mestiere in più. */
export type Banco = 'banco' | 'rastrelliera' | 'merce';

type Voluto = [k: PezzoTipo, dx: number, dy: number, w: number, h: number];

export interface AvampostoDef {
  id: AvampostoId;
  name: string;
  region: RegionId;
  /** casella al centro */
  x: number;
  y: number;
  /** raggio della cinta (0: rettangolo, vedi `box`) */
  r: number;
  /** cinta squadrata: caselle estreme comprese */
  box?: { x0: number; y0: number; x1: number; y1: number };
  /** dove va la pietra del viaggio, se quella di prima era altrove o non c'era (scarto dal centro) */
  pietra?: [number, number];
  /** suolo battuto attorno al fuoco */
  suolo?: number;
  /** abitanti: id in GENTE; ognuno sta di fianco al suo banco (provviste, armi, mestiere) */
  gente: { id: string; banco: Banco }[];
  pezzi: Voluto[];
  /** pagina del diario quando si sveglia la pietra (le regioni hanno già la loro) */
  diario?: string;
}

/** Cosa resta scritto sulla mappa dopo averli costruiti. */
export interface AvampostoPosto {
  def: AvampostoDef;
  /** la pietra del viaggio */
  pietra: { x: number; y: number };
  fuoco: { x: number; y: number };
  pezzi: Pezzo[];
  /** caselle della cinta */
  cinta: { x: number; y: number }[];
  /** varchi: angoli del cerchio lasciati aperti (cinta tonda) o caselle aperte (cinta squadrata) */
  aperte: { x: number; y: number }[];
}

const V = 9;
export const AVAMPOSTI: AvampostoDef[] = [
  {
    id: 'prati', name: 'Avamposto delle Spighe', region: 'prati', x: 211, y: 150, r: V, pietra: [4, -1], suolo: 1,
    gente: [{ id: 'av-nunzia', banco: 'banco' }, { id: 'av-oreste', banco: 'rastrelliera' }, { id: 'av-amaranta', banco: 'merce' }],
    pezzi: [['banco', -5, 1, 3, 1], ['rastrelliera', 5, -3, 2, 1], ['merce', -3, 6, 2, 1], ['casa', -4, -4, 4, 3], ['torretta', 5, -5, 2, 2], ['speciale', 5, 4, 2, 2], ['carro', -3, 6, 3, 1], ['casse', 6, 1, 1, 1], ['branda', -6, 3, 2, 1], ['panca', -3, 3, 1, 1]],
  },
  {
    id: 'bosco', name: 'Avamposto dei Tronchi', region: 'bosco', x: 74, y: 235, r: V, suolo: 1,
    gente: [{ id: 'av-bastiano', banco: 'banco' }, { id: 'av-ilaria', banco: 'rastrelliera' }, { id: 'av-gildo', banco: 'merce' }],
    pezzi: [['banco', -5, -1, 3, 1], ['rastrelliera', 3, -3, 2, 1], ['merce', -3, 0, 2, 1], ['casa', -4, -4, 4, 3], ['torretta', 6, -4, 2, 2], ['speciale', -6, 1, 2, 2], ['branda', -4, 7, 2, 1], ['panca', -3, 3, 1, 1], ['casse', 7, -1, 1, 1], ['casse', -7, -1, 1, 1]],
  },
  {
    id: 'palude', name: 'Avamposto delle Lanterne', region: 'palude', x: 374, y: 248, r: V, pietra: [-1, 5], suolo: 2,
    gente: [{ id: 'av-fiorenza', banco: 'banco' }, { id: 'av-quinto', banco: 'rastrelliera' }],
    pezzi: [['banco', -5, 1, 3, 1], ['rastrelliera', 4, 1, 2, 1], ['casa', 1, -5, 4, 3], ['torretta', -3, -6, 2, 2], ['speciale', 5, 3, 3, 2], ['casse', -4, 0, 1, 1], ['branda', 3, 6, 2, 1], ['panca', -3, 2, 1, 1], ['tavolo', -4, 3, 1, 1]],
  },
  {
    id: 'cimitero', name: 'Avamposto della Veglia', region: 'cimitero', x: 100, y: 61, r: V, suolo: 1,
    gente: [{ id: 'av-celso', banco: 'banco' }, { id: 'av-mafalda', banco: 'rastrelliera' }],
    pezzi: [['banco', -5, 0, 3, 1], ['rastrelliera', 4, 2, 2, 1], ['speciale', 3, -5, 4, 3], ['torretta', -3, -6, 2, 2], ['tenda', -5, 4, 3, 2], ['casse', 6, -1, 1, 1], ['branda', -4, 6, 2, 1], ['panca', 3, 2, 1, 1], ['tavolo', 6, 1, 1, 1], ['legna', 3, 6, 2, 1]],
  },
  {
    id: 'cenere', name: 'Avamposto della Brace', region: 'cenere', x: 325, y: 69, r: V, suolo: 1,
    gente: [{ id: 'av-dalia', banco: 'banco' }, { id: 'av-egidio', banco: 'rastrelliera' }, { id: 'av-brunello', banco: 'merce' }],
    pezzi: [['banco', -5, 1, 3, 1], ['rastrelliera', 3, -4, 2, 1], ['merce', 3, 2, 2, 1], ['casa', -5, 4, 4, 3], ['torretta', 6, 2, 2, 2], ['speciale', 2, 4, 3, 2], ['casse', 7, -1, 1, 1], ['branda', -6, -2, 2, 1], ['panca', 4, 1, 1, 1], ['legna', 5, 5, 1, 1]],
  },
  {
    id: 'dune', name: 'Avamposto dell’Oasi', region: 'dune', x: 224, y: 391, r: V,
    gente: [{ id: 'av-leila', banco: 'banco' }, { id: 'av-samir', banco: 'rastrelliera' }, { id: 'av-zahra', banco: 'merce' }],
    pezzi: [['banco', 5, 0, 3, 1], ['rastrelliera', -6, -3, 2, 1], ['merce', 1, 4, 2, 1], ['speciale', 5, 4, 3, 2], ['tenda', 4, -3, 3, 2], ['torretta', -6, 3, 2, 2], ['casse', 2, 6, 1, 1], ['branda', -4, 5, 2, 1], ['panca', 3, 2, 1, 1], ['tavolo', 0, -7, 1, 1]],
  },
  {
    id: 'gelo', name: 'Avamposto del Focolare', region: 'gelo', x: 73, y: 394, r: V, suolo: 1,
    gente: [{ id: 'av-gunnar', banco: 'banco' }, { id: 'av-astrid', banco: 'rastrelliera' }],
    pezzi: [['banco', 1, 6, 3, 1], ['rastrelliera', 3, 3, 2, 1], ['torretta', -5, -3, 2, 2], ['speciale', 4, -2, 2, 1], ['tenda', 4, -3, 3, 2], ['legna', 7, 0, 1, 1], ['branda', 4, 0, 2, 1], ['panca', 2, 3, 1, 1], ['casse', -5, -3, 1, 1]],
  },
  {
    id: 'selva', name: 'Avamposto delle Spore', region: 'selva', x: 356, y: 390, r: V, suolo: 1,
    gente: [{ id: 'av-folco', banco: 'banco' }, { id: 'av-micol', banco: 'rastrelliera' }],
    pezzi: [['banco', 4, -1, 3, 1], ['rastrelliera', -4, 2, 2, 1], ['casa', -4, -4, 4, 4], ['speciale', 1, -6, 2, 2], ['torretta', -6, 0, 2, 2], ['casse', -3, 6, 1, 1], ['branda', -1, 4, 2, 1], ['panca', -3, 3, 1, 1], ['tavolo', 2, -4, 1, 1]],
  },
  {
    id: 'porto', name: 'Porto di Nerina', region: 'palude', x: 414, y: 270, r: 0, box: { x0: 406, y0: 261, x1: 433, y1: 278 }, pietra: [3, 5], suolo: 3,
    gente: [{ id: 'av-marinella', banco: 'banco' }, { id: 'av-salvo', banco: 'rastrelliera' }, { id: 'av-nando', banco: 'merce' }],
    pezzi: [['banco', -4, 0, 3, 1], ['rastrelliera', -2, -4, 2, 1], ['merce', 3, 1, 2, 1], ['speciale', 1, -7, 3, 3], ['torretta', -7, -7, 2, 2], ['tavolo', 4, -3, 2, 1], ['casse', 5, 2, 2, 1], ['tenda', -6, 5, 3, 2], ['branda', -2, 6, 2, 1], ['panca', -5, 3, 1, 1], ['casse', -2, -5, 1, 1], ['legna', -8, -3, 1, 1], ['casse', 6, 6, 1, 1]],
    diario: 'Reti stese, odore di pece, e la pietra accesa accanto alle barche. Nerina dice che adesso il porto è anche casa nostra.',
  },
  {
    id: 'valico', name: 'Avamposto del Valico', region: 'cimitero', x: 238, y: 61, r: V, pietra: [5, 1], suolo: 1,
    gente: [{ id: 'av-costanza', banco: 'banco' }, { id: 'av-ruggero', banco: 'rastrelliera' }, { id: 'av-fiammetta', banco: 'merce' }],
    pezzi: [['banco', 3, -3, 3, 1], ['rastrelliera', -6, -2, 2, 1], ['merce', 3, 3, 2, 1], ['casa', -4, 3, 4, 3], ['torretta', 5, -2, 2, 2], ['speciale', 1, 5, 2, 2], ['casse', 7, 1, 1, 1], ['branda', 0, 7, 2, 1], ['panca', -3, 5, 1, 1]],
    diario: 'Fra le tombe e la cenere, un fuoco acceso. Ruggero guarda la strada da vent’anni e dice che non passa più nessuno. Poi sono passato io.',
  },
  {
    id: 'sudest', name: 'Avamposto del Guado', region: 'palude', x: 333, y: 306, r: V, pietra: [5, 5], suolo: 1,
    gente: [{ id: 'av-zita', banco: 'banco' }, { id: 'av-amedeo', banco: 'rastrelliera' }],
    pezzi: [['banco', -4, -1, 3, 1], ['rastrelliera', 4, -1, 2, 1], ['casa', -1, -5, 4, 3], ['torretta', -4, 6, 2, 2], ['speciale', 6, 1, 3, 2], ['casse', -5, 1, 1, 1], ['branda', 4, 3, 2, 1], ['panca', -3, 2, 1, 1], ['legna', 7, -1, 1, 1]],
    diario: 'Tre strade e un guado. Zita conta chi passa con dei sassolini in un barattolo: il mio era il primo della settimana.',
  },
  {
    id: 'sudovest', name: 'Avamposto dei Boscaioli', region: 'bosco', x: 131, y: 300, r: V, pietra: [2, -4], suolo: 1,
    gente: [{ id: 'av-delfino', banco: 'banco' }, { id: 'av-ersilia', banco: 'rastrelliera' }],
    pezzi: [['banco', -4, -1, 3, 1], ['rastrelliera', 1, 7, 2, 1], ['casa', 5, -3, 4, 3], ['torretta', -2, -6, 2, 2], ['speciale', 0, -7, 3, 1], ['branda', 5, -2, 2, 1], ['panca', -2, 2, 1, 1], ['casse', -5, 6, 1, 1]],
    diario: 'Trucioli dappertutto e una sega che canta. Ersilia mi ha fatto sedere su un ceppo «comodo»: era comodo davvero.',
  },
];

export const AVAMPOSTO_BY_ID: Record<string, AvampostoDef> = Object.fromEntries(AVAMPOSTI.map((a) => [a.id, a]));

/** Il nome del posto dove porta una pietra del viaggio (il suo avamposto, o il villaggio). */
export function nomePietra(id: string): string {
  return AVAMPOSTO_BY_ID[id]?.name ?? REGIONS[id as RegionId]?.name ?? id;
}
/** Quante pietre del viaggio ci sono in tutto (villaggio compreso). */
export const PIETRE_TOTALI = AVAMPOSTI.length + 1;

/** Quanto manca al confine sicuro dell'avamposto, in caselle: negativo se si è dentro. */
export function distanza(a: AvampostoDef, x: number, z: number): number {
  if (!a.box) return Math.hypot(x - a.x - 0.5, z - a.y - 0.5) - a.r - 0.6;
  const b = a.box;
  const dx = Math.max(b.x0 - x, x - b.x1 - 1);
  const dz = Math.max(b.y0 - z, z - b.y1 - 1);
  return Math.max(dx, dz) <= 0 ? Math.max(dx, dz) : Math.hypot(Math.max(0, dx), Math.max(0, dz));
}

/** L'avamposto col confine più vicino, e quanto dista. */
export function piuVicino(x: number, z: number): { a: AvampostoDef; d: number } {
  let a = AVAMPOSTI[0], d = Infinity;
  for (const q of AVAMPOSTI) {
    const e = distanza(q, x, z);
    if (e < d) ((d = e), (a = q));
  }
  return { a, d };
}

/** L'avamposto in cui si trova questo punto, o null. */
export function avampostoAt(d: DungeonData, x: number, z: number): AvampostoDef | null {
  if (!isOverworld(d) || !d.avamposti) return null;
  for (const q of AVAMPOSTI) {
    if (Math.abs(x - q.x) > 22 || Math.abs(z - q.y) > 14) continue;
    if (distanza(q, x, z) <= 0) return q;
  }
  return null;
}

/** Terra amica: il villaggio di Pietranera e gli avamposti. Qui i mostri non mettono piede. */
export function zonaSicura(d: DungeonData, x: number, z: number): boolean {
  return isOverworld(d) && (regionOf(d, x, z) === 'villaggio' || !!avampostoAt(d, x, z));
}

/** Un punto spinto fuori dal confine (almeno `m` caselle in là), dalla parte dove già stava. */
export function fuoriDa(a: AvampostoDef, x: number, z: number, m: number): { x: number; z: number } {
  if (distanza(a, x, z) >= m) return { x, z };
  const cx = a.x + 0.5, cz = a.y + 0.5;
  let ux = x - cx, uz = z - cz;
  // dal porto si esce verso terra
  if (a.box && ux > -1) ux = -1;
  const l = Math.hypot(ux, uz) || 1;
  if (l < 0.01) uz = 1;
  let k = l;
  while (distanza(a, cx + (ux / l) * k, cz + (uz / l) * k) < m && k < 60) k += 0.25;
  return { x: cx + (ux / l) * k, z: cz + (uz / l) * k };
}

/** Quanto sta lontana dalla strada, almeno, una pietra del viaggio (il basamento è largo poco più di una casella). */
export const PIETRA_STRADA = 1.5;

/** Quanto lontano dal confine stanno i campi dei mostri. */
export const CAMPO_LONTANO = 9;

/** Costruisce gli avamposti sulla mappa intera (`d` e la terraferma dipinta `d.mare.costa`; mai `terra`). */
export function conAvamposti(d: OverworldData): OverworldData {
  const costa = d.mare?.costa;
  const W = d.w;
  const at = (x: number, y: number) => y * W + x;
  const metti = (x: number, y: number, o: { obj?: number; ground?: number; tile?: number }) => {
    for (const m of costa && x < costa.w ? [d, costa] : [d]) {
      const i = y * m.w + x;
      if (o.obj !== undefined) m.obj[i] = o.obj;
      if (o.ground !== undefined) m.ground[i] = o.ground;
      if (o.tile !== undefined) m.tiles[i] = o.tile;
    }
  };
  const strada = (x: number, y: number) => d.ground[at(x, y)] === G.SENTIERO || d.ground[at(x, y)] === G.PONTE;
  const acqua = (x: number, y: number) => d.ground[at(x, y)] === G.ACQUA || d.ground[at(x, y)] === G.MARE;
  const vicinoStrada = (x: number, y: number) => {
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (strada(x + a, y + b)) return true;
    return false;
  };
  /** quanto dista il bordo della strada più vicina dal centro di questa casella */
  const bordoStrada = (x: number, y: number) => {
    let m = 99;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (strada(x + a, y + b)) m = Math.min(m, Math.hypot(Math.max(Math.abs(a) - 0.5, 0), Math.max(Math.abs(b) - 0.5, 0)));
    return m;
  };
  const posti: AvampostoPosto[] = [];
  for (const def of AVAMPOSTI) {
    const { x: cx, y: cy, r, box } = def;
    const x0 = box ? box.x0 : cx - r - 2, x1 = box ? box.x1 : cx + r + 2;
    const y0 = box ? box.y0 : cy - r - 2, y1 = box ? box.y1 : cy + r + 2;
    // la cinta del porto chiude il lato di terra: a est ci pensano la scogliera e il mare
    const suCinta = (x: number, y: number) => (box ? x < 421 && (x === box.x0 || y === box.y0 || y === box.y1) : Math.abs(Math.hypot(x - cx, y - cy) - r) < 0.5);
    const dentro = (x: number, y: number) => (box ? x > box.x0 && x < 421 && y > box.y0 && y < box.y1 : Math.hypot(x - cx, y - cy) <= r - 0.5);
    // 1. radura: via alberi, rocce e rovine (un po' anche fuori, perché le chiome non coprano la cinta)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= Math.min(x1, 420); x++) {
        const o = d.obj[at(x, y)];
        if (o === O.EDIFICIO || (box ? false : Math.hypot(x - cx, y - cy) > r + 1.9)) continue;
        if (o !== O.NULLA && (o < O.DECOR || !dentro(x, y) || suCinta(x, y))) metti(x, y, { obj: O.NULLA, tile: FLOOR });
      }
    // 2. la pietra: quella della regione, spostata se era lontana, o una nuova
    let pietra = d.props.find((p) => p.kind === 'pietra' && p.name === def.id);
    if (def.pietra) {
      const p = { x: cx + def.pietra[0], y: cy + def.pietra[1] };
      if (pietra) {
        d.props[d.props.indexOf(pietra)] = pietra = { ...pietra, ...p };
      } else d.props.push((pietra = { ...p, kind: 'pietra', name: def.id } as PropSpot));
    }
    // il basamento non tocca mai la strada: se ci arriva, la pietra si sposta nel posto libero più vicino
    if (bordoStrada(pietra!.x, pietra!.y) < PIETRA_STRADA) {
      const o = pietra!;
      let best: { x: number; y: number } | null = null, bd = 1e9;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= Math.min(x1, 420); x++) {
          const e = Math.hypot(x - o.x, y - o.y);
          if (e >= bd || bordoStrada(x, y) < PIETRA_STRADA) continue;
          let libero = true;
          for (let b = -2; b <= 2 && libero; b++) for (let a = -2; a <= 2 && libero; a++) libero = dentro(x + a, y + b) && !acqua(x + a, y + b) && d.tiles[at(x + a, y + b)] === FLOOR;
          if (!libero || [...d.props, ...d.npcs, ...d.items, ...d.chests, ...d.altars].some((q) => (q as unknown) !== o && Math.hypot(q.x - x, q.y - y) < 2.5)) continue;
          ((bd = e), (best = { x, y }));
        }
      if (best) d.props[d.props.indexOf(o)] = pietra = { ...o, ...(best as { x: number; y: number }) };
    }
    const st = pietra!;
    // 3. la cinta: aperta dove passa una strada, e sempre almeno due ingressi
    const giro: { x: number; y: number; a: number; su: boolean }[] = [];
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!suCinta(x, y) || acqua(x, y) || d.tiles[at(x, y)] !== FLOOR) continue;
        giro.push({ x, y, a: Math.atan2(y - cy, x - cx), su: !vicinoStrada(x, y) });
      }
    giro.sort((p, q) => p.a - q.a);
    let varchi = 0;
    for (let i = 0; i < giro.length; i++) if (!giro[i].su && giro[(i + giro.length - 1) % giro.length].su) varchi++;
    if (varchi < 2) {
      // un secondo ingresso dalla parte opposta al primo
      const m = giro.find((g) => !g.su) ?? giro[0];
      const vuole = m.a + Math.PI;
      for (const g of giro) if (Math.cos(g.a - vuole) > Math.cos(2 / Math.max(6, r || 9))) g.su = false;
    }
    for (const g of giro) if (g.su) metti(g.x, g.y, { obj: O.AVAMPOSTO, tile: WALL });
    // 4. i pezzi: ognuno il più vicino possibile al suo posto, con una casella libera attorno
    const occ = new Set<number>();
    const segna = (x: number, y: number, w: number, h: number, m: number) => {
      for (let b = y - m; b < y + h + m; b++) for (let a = x - m; a < x + w + m; a++) occ.add(at(a, b));
    };
    segna(st.x, st.y, 1, 1, 2);
    for (const q of [...d.props, ...d.npcs, ...d.items, ...d.chests, ...d.altars]) if (q !== st && Math.abs(q.x - cx) < 24 && Math.abs(q.y - cy) < 14) segna(q.x, q.y, 1, 1, 1);
    const sta = (x: number, y: number, w: number, h: number) => {
      for (let b = y; b < y + h; b++)
        for (let a = x; a < x + w; a++) {
          if (!dentro(a, b) || occ.has(at(a, b)) || acqua(a, b) || d.tiles[at(a, b)] !== FLOOR || vicinoStrada(a, b)) return false;
          // un passo libero fra i pezzi e la cinta
          for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) if (d.obj[at(a + p, b + q)] === O.AVAMPOSTO) return false;
        }
      return true;
    };
    const cerca = (dx: number, dy: number, w: number, h: number, via?: Set<number>) => {
      let best: { x: number; y: number } | null = null, bd = 1e9;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= Math.min(x1, 420); x++) {
          const e = Math.hypot(x + (w - 1) / 2 - cx - dx, y + (h - 1) / 2 - cy - dy);
          if (e < bd - 1e-6 && sta(x, y, w, h) && !(via && (via.has(at(x, y)) || via.has(at(x + w - 1, y))))) ((bd = e), (best = { x, y }));
        }
      return best as { x: number; y: number } | null;
    };
    const fuoco = cerca(0, 0, 1, 1) ?? { x: cx, y: cy };
    metti(fuoco.x, fuoco.y, { obj: O.AVAMPOSTO, tile: WALL });
    segna(fuoco.x, fuoco.y, 1, 1, 2);
    const pezzi: Pezzo[] = [{ k: 'falo', ...fuoco, w: 1, h: 1 }];
    /** il mercante sta di fianco al suo banco (o davanti, a un angolo): mai su strada, mai addosso a un altro */
    const accanto = (q: Pezzo) => {
      const destra = fuoco.x >= q.x + q.w / 2;
      const lati = destra ? [[q.w, 0], [-1, 0], [q.w, 1], [-1, 1]] : [[-1, 0], [q.w, 0], [-1, 1], [q.w, 1]];
      for (const [a, b] of [...lati, [0, 1], [q.w - 1, 1]]) {
        const x = q.x + a, y = q.y + b;
        if (!dentro(x, y) || strada(x, y) || acqua(x, y) || d.tiles[at(x, y)] !== FLOOR) continue;
        if (Math.hypot(x - st.x, y - st.y) < 2.3 || d.npcs.some((n) => Math.hypot(n.x - x, n.y - y) < 2)) continue;
        return { x, y };
      }
      return null;
    };
    // prima le cose grandi e quelle che servono (un letto, un posto a sedere), poi il contorno
    const prima: PezzoTipo[] = ['casa', 'speciale', 'torretta', 'banco', 'rastrelliera', 'branda', 'merce', 'tenda', 'panca'];
    const alti = new Set<number>();
    const alto = (k: PezzoTipo) => k === 'banco' || k === 'rastrelliera' || k === 'merce';
    const conto = (k: PezzoTipo) => (prima.indexOf(k) + prima.length + 1) % (prima.length + 1);
    for (const [k, dx, dy, w, h] of [...def.pezzi].sort((p, q) => conto(p[0]) - conto(q[0]))) {
      const p = cerca(dx, dy, w, h, alto(k) ? alti : undefined);
      if (!p) continue;
      pezzi.push({ k, ...p, w, h });
      segna(p.x, p.y, w, h, 1);
      // i banchi sono alti: una fila in più libera sopra e sotto, così uno non copre la merce dell'altro
      if (alto(k)) for (let b = p.y - 2; b < p.y + h + 2; b++) for (let a = p.x - 1; a <= p.x + w; a++) alti.add(at(a, b));
      if (k === 'panca') {
        d.props.push({ x: p.x, y: p.y, kind: 'sedia', name: 'Panchina', face: Math.atan2(fuoco.x - p.x, fuoco.y - p.y) });
        continue;
      }
      for (let b = p.y; b < p.y + h; b++) for (let a = p.x; a < p.x + w; a++) metti(a, b, { obj: O.AVAMPOSTO, tile: WALL });
      const chi = def.gente.find((g) => g.banco === k);
      const posto = chi && accanto({ k, ...p, w, h });
      if (chi && posto) {
        d.npcs.push({ id: chi.id, ...posto, face: Math.max(-0.5, Math.min(0.5, (p.x + w / 2 - posto.x - 0.5) * 0.2)) });
        segna(posto.x, posto.y, 1, 1, 0);
      }
      if (k === 'branda') d.props.push({ x: p.x, y: p.y, kind: 'letto', name: 'Branda da campo' });
    }
    // 5. terra battuta fra il fuoco, la pietra e i pezzi
    if (def.suolo) {
      const g = def.suolo === 2 ? G.TAVOLATO : def.suolo === 3 ? G.SABBIA : G.PIETRA;
      const centro = def.suolo === 2 ? 3.6 : 2.7;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= Math.min(x1, 420); x++) {
          if (!dentro(x, y) || strada(x, y) || acqua(x, y)) continue;
          const o = d.obj[at(x, y)];
          const q = Math.hypot(x - fuoco.x, y - fuoco.y) + Math.sin(x * 2.3 + y * 1.7) * 0.45;
          const s = Math.hypot(x - st.x, y - st.y);
          if (q < centro || s < 1.6) metti(x, y, o >= O.DECOR ? { ground: g, obj: O.NULLA } : { ground: g });
        }
    }
    posti.push({ def, pietra: { x: st.x, y: st.y }, fuoco, pezzi, cinta: giro.filter((g) => g.su).map(({ x, y }) => ({ x, y })), aperte: giro.filter((g) => !g.su).map(({ x, y }) => ({ x, y })) });
  }
  // 6. i campi dei mostri troppo vicini si spostano (stesso numero, stessa regione), mai cancellati
  d.camps = spostaCampi(d);
  d.avamposti = posti;
  return d;
}

function spostaCampi(d: OverworldData): Camp[] {
  const out = [...d.camps];
  const at = (x: number, y: number) => y * d.w + x;
  const largo = (x: number, y: number) => {
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (d.tiles[at(x + a, y + b)] !== FLOOR) return false;
    return true;
  };
  const tana = Object.values(LAIRS);
  const evita = [...d.props, ...d.npcs, ...d.chests, ...d.items, ...d.altars, ...d.landmarks, ...d.buildings.map((b) => b.door)];
  for (let i = 0; i < out.length; i++) {
    const c = out[i];
    if (c.boss || c.region === 'mare' || piuVicino(c.x + 0.5, c.y + 0.5).d >= CAMPO_LONTANO) continue;
    let best: { x: number; y: number } | null = null, bd = 1e9;
    for (let y = c.y - 40; y <= c.y + 40; y++)
      for (let x = c.x - 40; x <= c.x + 40; x++) {
        const e = Math.hypot(x - c.x, y - c.y);
        if (e >= bd || x < 4 || y < 4 || x > 416 || y > d.h - 5) continue;
        if (regionOf(d, x, y) !== c.region || d.ground[at(x, y)] === G.SENTIERO || d.ground[at(x, y)] === G.PONTE || d.ground[at(x, y)] === G.ACQUA || !largo(x, y)) continue;
        if (piuVicino(x + 0.5, y + 0.5).d < CAMPO_LONTANO) continue;
        if (out.some((o, j) => j !== i && Math.hypot(o.x - x, o.y - y) < 7.5) || tana.some((l) => Math.hypot(l.x - x, l.y - y) < 14)) continue;
        if (evita.some((o) => Math.hypot(o.x - x, o.y - y) < 5)) continue;
        ((bd = e), (best = { x, y }));
      }
    if (best) out[i] = { ...c, ...(best as { x: number; y: number }) };
  }
  return out;
}
