// Edifici del villaggio: già fatti, si comprano con le risorse e si sbloccano con il livello dell'avamposto.

import { G, Wl, type RoofStyle } from '../world/defs';
import { makeBuilding, fixReach, PLOTS, type Plot, type WorldMap, type Building } from '../world/map';
import { mulberry32 } from '../core/util';
import type { Bag } from './items';
import type { Look } from '../art/characters';

export interface VillageDef {
  kind: string;
  name: string;
  desc: string;
  cost: Bag;
  level: number; // livello dell'avamposto richiesto
  roof: RoofStyle;
  outer: number;
  floor: number;
  floors: number;
  housing?: number;
  merchant?: string;
  outdoor?: boolean;
  story?: number; // capitolo minimo della storia
}

export const VILLAGE: Record<string, VillageDef> = {
  casa: { kind: 'casa', name: 'Casa', desc: 'Alloggio per 3 sopravvissuti.', cost: { legno: 30, rottami: 10, stoffa: 6 }, level: 1, roof: 'wood', outer: Wl.WOODW, floor: G.WOOD, floors: 1, housing: 3 },
  magazzino: { kind: 'magazzino', name: 'Magazzino', desc: 'Deposita il bottino. +1 livello dell\'avamposto quando c\'è anche una casa.', cost: { legno: 35, rottami: 15 }, level: 1, roof: 'metal', outer: Wl.WOODW, floor: G.CONCRETE, floors: 1 },
  orto: { kind: 'orto', name: 'Orti', desc: 'Lavoro da contadino: cibo ogni giorno.', cost: { legno: 15, acqua: 5 }, level: 2, roof: 'wood', outer: Wl.HEDGE, floor: G.FIELD, floors: 1, outdoor: true },
  pozzo: { kind: 'pozzo', name: 'Pozzo', desc: 'Acqua pulita ogni giorno.', cost: { legno: 10, rottami: 15, metallo: 4 }, level: 2, roof: 'wood', outer: Wl.NONE, floor: G.GRAVEL, floors: 1, outdoor: true },
  infermeria: { kind: 'infermeria', name: 'Infermeria', desc: 'Lavoro da medico, cura i feriti e ti rimette in sesto.', cost: { legno: 30, rottami: 20, medicine: 6 }, level: 2, roof: 'green', outer: Wl.BRICK, floor: G.TILES, floors: 1 },
  radio: { kind: 'radio', name: 'Torre Radio', desc: 'Capta sopravvissuti, incursioni in arrivo e... qualcos\'altro.', cost: { metallo: 18, componenti: 6, rottami: 20 }, level: 2, roof: 'flat', outer: Wl.CONCRETE, floor: G.METAL, floors: 1 },
  officina: { kind: 'officina', name: 'Officina', desc: 'Lavoro da meccanico, armi e munizioni migliori.', cost: { legno: 30, metallo: 20, componenti: 6 }, level: 3, roof: 'metal', outer: Wl.METALW, floor: G.CONCRETE, floors: 1 },
  caserma: { kind: 'caserma', name: 'Caserma', desc: 'Guardie più forti, sblocca le torrette.', cost: { legno: 40, metallo: 25, stoffa: 10 }, level: 3, roof: 'camo', outer: Wl.CONCRETE, floor: G.CONCRETE, floors: 1 },
  armeria: { kind: 'armeria', name: 'Armeria di Gina', desc: 'Una mercante d\'armi apre bottega.', cost: { legno: 25, metallo: 15, bossoli: 60 }, level: 3, roof: 'slate', outer: Wl.BRICK, floor: G.WOOD, floors: 1, merchant: 'gina' },
  emporio: { kind: 'emporio', name: 'Emporio di Tobia', desc: 'Cibo, acqua, medicine e consumabili.', cost: { legno: 25, rottami: 15, bossoli: 40 }, level: 3, roof: 'red', outer: Wl.WOODW, floor: G.WOOD, floors: 1, merchant: 'tobia' },
  rigattiere: { kind: 'rigattiere', name: 'Bottega del Rigattiere', desc: 'Compra e vende materiali da costruzione.', cost: { legno: 20, rottami: 25, bossoli: 30 }, level: 3, roof: 'scrap', outer: Wl.SCRAP, floor: G.CONCRETE, floors: 1, merchant: 'ferro' },
  laboratorio: { kind: 'laboratorio', name: 'Laboratorio', desc: 'Studia il segnale di ECO. Serve per la fine della storia.', cost: { metallo: 30, componenti: 15, medicine: 10 }, level: 4, roof: 'flat', outer: Wl.CONCRETE, floor: G.TILES, floors: 1, story: 6 },
};

export interface Merchant { id: string; name: string; look: Look; sells: { kind: 'weapon' | 'item' | 'ammo' | 'res'; id: string; n: number; price: number }[]; buys: string[]; greet: string; }

export const MERCHANTS: Record<string, Merchant> = {
  gina: {
    id: 'gina', name: 'Gina l\'Armaiola', greet: 'Ogni proiettile ha un prezzo. Ma il mio è onesto.',
    look: { skin: '#e0b088', hair: '#c89850', hairStyle: 'bun', gear: 'goggles', gearCol: '#3a3028', shirt: '#5a3a2a', pants: '#2a2a2e', vest: '#6a4a2a', outfit: 'motociclista' },
    sells: [
      { kind: 'ammo', id: 'leggere', n: 20, price: 18 }, { kind: 'ammo', id: 'cartucce', n: 8, price: 24 }, { kind: 'ammo', id: 'fucile', n: 20, price: 34 },
      { kind: 'weapon', id: 'revolver', n: 1, price: 180 }, { kind: 'weapon', id: 'shotgun', n: 1, price: 230 }, { kind: 'weapon', id: 'rifle', n: 1, price: 420 }, { kind: 'weapon', id: 'sniper', n: 1, price: 620 }, { kind: 'item', id: 'granata', n: 1, price: 70 },
    ],
    buys: ['weapon'],
  },
  tobia: {
    id: 'tobia', name: 'Tobia dell\'Emporio', greet: 'Fame? Sete? Ferite? Tobia ha tutto. Quasi.',
    look: { skin: '#c8946a', hair: '#6a6a6a', hairStyle: 'bald', gear: 'none', gearCol: '#000', shirt: '#e6e0d0', pants: '#4a3e2e', beard: true, vest: '#7a3a3a', outfit: 'cuoco' },
    sells: [
      { kind: 'item', id: 'scatoletta', n: 1, price: 10 }, { kind: 'item', id: 'borraccia', n: 1, price: 8 }, { kind: 'item', id: 'bende', n: 2, price: 22 }, { kind: 'item', id: 'medikit', n: 1, price: 60 },
      { kind: 'res', id: 'cibo', n: 5, price: 20 }, { kind: 'res', id: 'acqua', n: 5, price: 15 }, { kind: 'res', id: 'medicine', n: 2, price: 30 }, { kind: 'item', id: 'molotov', n: 1, price: 35 },
    ],
    buys: ['cibo', 'acqua', 'medicine'],
  },
  ferro: {
    id: 'ferro', name: 'Ferro il Rigattiere', greet: 'Tutto ha un valore, ragazzo. Anche la ruggine.',
    look: { skin: '#a87450', hair: '#1a1a1e', hairStyle: 'short', gear: 'hardhat', gearCol: '#d8b02a', shirt: '#3e4630', pants: '#3a3a42', vest: '#c9a42a', outfit: 'operaio' },
    sells: [
      { kind: 'res', id: 'legno', n: 10, price: 14 }, { kind: 'res', id: 'rottami', n: 10, price: 16 }, { kind: 'res', id: 'metallo', n: 5, price: 22 }, { kind: 'res', id: 'stoffa', n: 5, price: 14 },
      { kind: 'res', id: 'componenti', n: 2, price: 30 }, { kind: 'res', id: 'carburante', n: 3, price: 24 },
    ],
    buys: ['legno', 'rottami', 'metallo', 'stoffa', 'componenti', 'carburante'],
  },
};

export const SELL_PRICE: Record<string, number> = { legno: 1, rottami: 1, metallo: 3, stoffa: 2, componenti: 10, carburante: 5, cibo: 2, acqua: 1, medicine: 9 };

export function plotById(id: string): Plot { return PLOTS.find((p) => p.id === id)!; }

function seedOf(s: string) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h >>> 0; }

/** Costruisce l'edificio finito sul lotto. È deterministico: al caricamento si ricrea uguale. */
export function raiseVillage(m: WorldMap, plot: Plot, kind: string): Building | null {
  const d = VILLAGE[kind];
  const r = mulberry32(seedOf(plot.id + kind));
  // libera il lotto da cartelli e impalcature
  for (let j = 0; j < plot.h; j++) for (let i = 0; i < plot.w; i++) {
    const p = m.propAt(0, plot.x + i, plot.y + j);
    if (p) m.removeProp(p);
  }
  if (d.outdoor) {
    for (let j = 0; j < plot.h; j++) for (let i = 0; i < plot.w; i++) m.ground[m.idx(plot.x + i, plot.y + j)] = d.floor;
    if (kind === 'orto') {
      for (let j = 0; j < plot.h; j++) for (let i = 0; i < plot.w; i++) {
        const edge = i === 0 || j === 0 || i === plot.w - 1 || j === plot.h - 1;
        if (edge && !(j === 0 && (i === 3 || i === 4))) m.wall[m.idx(plot.x + i, plot.y + j)] = Wl.HEDGE;
      }
      for (let j = 1; j < plot.h - 1; j += 2) m.addProp({ kind: 'crops', x: plot.x + 1, y: plot.y + j, w: plot.w - 2, h: 1, level: 0, bld: -1, blocks: false, label: 'Orto', v: j });
    } else {
      m.addProp({ kind: 'well', x: plot.x + 1, y: plot.y + 1, w: 2, h: 2, level: 0, bld: -1, blocks: true, label: 'Pozzo', tag: 'v_pozzo' });
    }
    return null;
  }
  const b = makeBuilding(m, r, plot.x, plot.y, plot.w, plot.h, {
    name: d.name, kind: 'v_' + kind, floors: d.floors, roof: d.roof, outer: d.outer, floor: d.floor, door: plot.door, zone: 'avamposto', village: kind, partitions: false,
  });
  const inner = (fn: (x: number, y: number) => boolean) => {
    for (let j = 1; j < plot.h - 1; j++) for (let i = 1; i < plot.w - 1; i++) if (fn(plot.x + i, plot.y + j)) return;
  };
  const add = (kindP: string, w: number, h: number, label: string, tag?: string, prefer?: 'back' | 'side') => {
    inner((x, y) => {
      if (prefer === 'back') {
        const back = plot.door === 's' ? y === plot.y + 1 : plot.door === 'n' ? y === plot.y + plot.h - 2 : plot.door === 'e' ? x === plot.x + 1 : x === plot.x + plot.w - 2;
        if (!back) return false;
      }
      return !!m.addProp({ kind: kindP, x, y, w, h, level: 0, bld: b.id, blocks: true, label, tag });
    });
  };
  switch (kind) {
    case 'casa': add('bed', 1, 2, 'Letto', undefined, 'back'); add('bed', 1, 2, 'Letto', undefined, 'back'); add('bed', 1, 2, 'Letto', undefined, 'back'); add('table', 2, 1, 'Tavolo'); break;
    case 'magazzino': add('chest', 1, 1, 'Magazzino', 'v_magazzino', 'back'); add('woodcrate', 2, 1, 'Casse', undefined, 'back'); add('shelf', 1, 1, 'Scaffale', undefined, 'back'); break;
    case 'infermeria': add('bed', 1, 2, 'Lettino', 'v_infermeria', 'back'); add('bed', 1, 2, 'Lettino', undefined, 'back'); add('medcab', 1, 1, 'Armadietto', 'v_infermeria_banco', 'back'); break;
    case 'radio': add('radio', 1, 1, 'Radio', 'v_radio', 'back'); add('desk', 2, 1, 'Scrivania', undefined, 'back'); m.addProp({ kind: 'antenna', x: plot.x + plot.w - 2, y: plot.y + 1, w: 1, h: 1, level: 0, bld: b.id, blocks: true, label: 'Antenna' }); break;
    case 'officina': add('workbench', 2, 1, 'Officina', 'v_officina', 'back'); add('machine', 2, 2, 'Tornio', undefined, 'back'); break;
    case 'caserma': add('bunk', 1, 2, 'Branda', undefined, 'back'); add('bunk', 1, 2, 'Branda', undefined, 'back'); add('locker', 2, 1, 'Armadietti', 'v_caserma', 'back'); break;
    case 'laboratorio': add('desk', 2, 1, 'Banco del laboratorio', 'v_laboratorio', 'back'); add('machine', 2, 2, 'Analizzatore', undefined, 'back'); break;
    default: if (d.merchant) { add('counter', 2, 1, 'Bancone', 'v_' + kind, 'back'); add('shelf', 1, 1, 'Merce', undefined, 'back'); }
  }
  fixReach(m, b, 0, doorCell(plot));
  return b;
}

export function doorCell(plot: Plot): [number, number] {
  if (plot.door === 's') return [plot.x + Math.floor(plot.w / 2), plot.y + plot.h - 1];
  if (plot.door === 'n') return [plot.x + Math.floor(plot.w / 2), plot.y];
  if (plot.door === 'w') return [plot.x, plot.y + Math.floor(plot.h / 2)];
  return [plot.x + plot.w - 1, plot.y + Math.floor(plot.h / 2)];
}

export function plotSigns(m: WorldMap, built: Set<string>) {
  for (const p of PLOTS) {
    if (built.has(p.id)) continue;
    const [dx, dy] = doorCell(p);
    const sx = Math.min(p.x + p.w - 2, Math.max(p.x, dx - 1)), sy = p.door === 'n' ? p.y + 1 : p.door === 's' ? p.y + p.h - 2 : dy;
    if (!m.propAt(0, sx, sy)) m.addProp({ kind: 'sign', x: sx, y: sy, w: 2, h: 1, level: 0, bld: -1, blocks: true, label: 'Lotto edificabile', tag: 'lotto:' + p.id });
  }
}
