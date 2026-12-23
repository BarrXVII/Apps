// Arredare casa: Mastro Tullio, il falegname di Pietranera, vende mobili e decorazioni che si
// sistemano nei posti liberi della casa. Alcuni danno un piccolo bonus a tutta la squadra finché
// restano in casa (trofei dei boss, rastrelliera, manichino...). I trofei si sbloccano battendo i boss.
import { FLOOR, WALL } from './dungeon';
import { generateHouse, type Furn, type FurnKind, type HouseData } from './house';
import { leggiSala, targheProps } from './sala';
import type { GearDef } from './gear';
import { BOSSES } from './enemies';

/** Un posto libero in casa dove si può mettere un mobile. */
export interface HouseSpot {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** verso dove guarda il mobile (0 = sud) */
  face: number;
}

export const SPOTS: HouseSpot[] = [
  { id: 'camera', name: 'Camera, accanto al baule', x: 1, y: 6, w: 1, h: 2, face: Math.PI / 2 },
  { id: 'camino-sx', name: 'Soggiorno, a sinistra del camino', x: 10, y: 1, w: 2, h: 1, face: 0 },
  { id: 'camino-dx', name: 'Soggiorno, a destra del camino', x: 15, y: 1, w: 2, h: 1, face: 0 },
  { id: 'cucina-est', name: 'Cucina, parete est', x: 24, y: 6, w: 1, h: 2, face: -Math.PI / 2 },
  { id: 'sala-est-1', name: 'Sala grande, parete est (alto)', x: 24, y: 9, w: 1, h: 2, face: -Math.PI / 2 },
  { id: 'sala-est-2', name: 'Sala grande, parete est (basso)', x: 24, y: 11, w: 1, h: 2, face: -Math.PI / 2 },
  { id: 'sala-ovest', name: 'Sala grande, parete ovest', x: 1, y: 15, w: 1, h: 2, face: Math.PI / 2 },
  { id: 'ingresso-sx-1', name: 'Ingresso, a sinistra (lontano)', x: 3, y: 17, w: 2, h: 1, face: Math.PI },
  { id: 'ingresso-sx-2', name: 'Ingresso, a sinistra (vicino)', x: 7, y: 17, w: 2, h: 1, face: Math.PI },
  { id: 'ingresso-dx-1', name: 'Ingresso, a destra (vicino)', x: 16, y: 17, w: 2, h: 1, face: Math.PI },
  { id: 'ingresso-dx-2', name: 'Ingresso, a destra (lontano)', x: 19, y: 17, w: 2, h: 1, face: Math.PI },
  { id: 'centro', name: 'Centro della sala grande', x: 6, y: 12, w: 2, h: 2, face: 0 },
];

export const SPOT_BY_ID: Record<string, HouseSpot> = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

export interface FurnDef {
  id: string;
  name: string;
  /** modello usato in casa */
  kind: FurnKind;
  price: number;
  desc: string;
  /** bonus a tutta la squadra finché il mobile è in casa */
  bonus?: { atk?: number; def?: number; hp?: number; crit?: number; rate?: number; spd?: number };
  /** boss che bisogna aver sconfitto per comprarlo (i trofei) */
  boss?: string;
  /** colore del dettaglio (trofei: colore del boss) */
  color?: string;
}

export const FURNITURE: FurnDef[] = [
  { id: 'rastrelliera', name: 'Rastrelliera d’armi', kind: 'rastrelliera', price: 450, desc: 'Lance e spade sempre a portata di mano.', bonus: { atk: 0.04 } },
  { id: 'manichino', name: 'Manichino con armatura', kind: 'manichino', price: 450, desc: 'Un’armatura lucidata ogni sera.', bonus: { def: 6 } },
  { id: 'acquario', name: 'Acquario', kind: 'acquario', price: 600, desc: 'Ci nuotano i pesci che hai pescato.', bonus: { hp: 0.04 } },
  { id: 'statua', name: 'Statua dell’eroe', kind: 'statua', price: 900, desc: 'Marmo bianco, posa fiera, naso un po’ storto.', bonus: { crit: 0.03 } },
  { id: 'organo', name: 'Organo a canne', kind: 'organo', price: 1200, desc: 'Musica che mette le ali ai piedi.', bonus: { spd: 0.04 } },
  { id: 'braciere', name: 'Braciere di ferro', kind: 'braciere', price: 250, desc: 'Brucia piano tutta la notte.', bonus: { def: 3 } },
  { id: 'libreria', name: 'Libreria in noce', kind: 'libreria', price: 300, desc: 'Ancora più libri, ancora più polvere.', bonus: { rate: 0.03 } },
  { id: 'candelabro', name: 'Candelabro', kind: 'candelabro', price: 150, desc: 'Tre bracci, tre ceri, tanta atmosfera.' },
  { id: 'pianta', name: 'Pianta in vaso', kind: 'pianta', price: 80, desc: 'Verde e allegra. Va annaffiata, ogni tanto.' },
  { id: 'poltrona', name: 'Poltrona imbottita', kind: 'poltrona', price: 180, desc: 'Ci si sprofonda dentro.' },
  { id: 'botti', name: 'Botti di sidro', kind: 'botti', price: 200, desc: 'Due botti in più. Non si sa mai.' },
  { id: 'casse', name: 'Casse del mercante', kind: 'casse', price: 100, desc: 'Casse impilate: fa subito magazzino.' },
  ...BOSSES.filter((b) => ['boss-ratto', 'boss-ragno', 'boss-cavaliere', 'boss-golem', 'boss-scorpione', 'boss-wyrm', 'boss-spore', 'boss-troll', 'boss-cristallo', 'boss-verme', 'boss-ares', 'boss-custode'].includes(b.id)).map(
    (b): FurnDef => ({ id: `trofeo-${b.id}`, name: `Trofeo: ${b.name}`, kind: 'trofeo', price: 150, desc: `Il ricordo della vittoria su ${b.name}.`, bonus: { atk: 0.02 }, boss: b.id, color: b.color }),
  ),
];

export const FURN_BY_ID: Record<string, FurnDef> = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));

/** Tutti i bonus dei mobili sistemati, come se fossero un unico pezzo d'equipaggiamento. */
export function houseBonus(posti: Record<string, string> | undefined): GearDef | undefined {
  if (!posti) return undefined;
  const b = { atk: 0, def: 0, hp: 0, crit: 0, rate: 0, spd: 0 };
  let any = false;
  const seen = new Set<string>();
  for (const id of Object.values(posti)) {
    const f = FURN_BY_ID[id];
    if (!f?.bonus || seen.has(id)) continue;
    seen.add(id);
    any = true;
    for (const k of Object.keys(b) as (keyof typeof b)[]) b[k] += f.bonus[k] ?? 0;
  }
  if (!any) return undefined;
  return { id: 'casa', name: 'Casa arredata', slot: 'anello', rarity: 'comune', tier: 0, color: '#000', trim: '#000', lore: '', ...b };
}

export function bonusLines(f: FurnDef): string[] {
  const b = f.bonus;
  if (!b) return ['Solo arredo'];
  const p: string[] = [];
  if (b.atk) p.push(`Attacco +${Math.round(b.atk * 100)}%`);
  if (b.def) p.push(`Difesa +${b.def}`);
  if (b.hp) p.push(`Vita +${Math.round(b.hp * 100)}%`);
  if (b.crit) p.push(`Critico +${Math.round(b.crit * 100)}%`);
  if (b.rate) p.push(`Colpi +${Math.round(b.rate * 100)}%`);
  if (b.spd) p.push(`Velocità +${Math.round(b.spd * 100)}%`);
  return p;
}

/** La casa con i mobili sistemati: un'altra copia dei dati, con i posti occupati pieni. */
export function furnishedHouse(posti: Record<string, string> | undefined): HouseData {
  const base = generateHouse();
  const entries = Object.entries(posti ?? {}).filter(([s, f]) => SPOT_BY_ID[s] && FURN_BY_ID[f]);
  const sala = leggiSala(posti);
  if (!entries.length && !sala) return base;
  const tiles = base.tiles.slice();
  const furniture: Furn[] = [...base.furniture];
  for (const [sid, fid] of entries) {
    const s = SPOT_BY_ID[sid];
    const f = FURN_BY_ID[fid];
    furniture.push({ kind: f.kind, x: s.x, y: s.y, w: s.w, h: s.h, face: s.face, color: f.color, tag: f.id });
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (tiles[y * base.w + x] === FLOOR) tiles[y * base.w + x] = WALL;
  }
  if (!sala) return { ...base, tiles, furniture };
  // i cimeli della sala dei trofei, con il loro nome sulle targhe
  const nomi = new Map(targheProps(sala).map((t) => [t.key, t.name]));
  return { ...base, tiles, furniture, sala, props: base.props.map((p) => (p.kind === 'targa' ? { ...p, name: nomi.get(p.key) } : p)) };
}
