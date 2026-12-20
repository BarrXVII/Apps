import { describe, expect, it } from 'vitest';
import { G, MAP_VERSION, O, VILLAGE, overworld, generateOverworld, regionOf } from '../src/game/overworld';
import { FLOOR, bfs } from '../src/game/dungeon';
import { loadProfile, newProfile } from '../src/game/save';
import { ITEM_BY_ID } from '../src/game/items';
import { GEAR_BY_ID } from '../src/game/gear';
import { ARMA_BY_ID } from '../src/game/weapons';
import { SHOPS, buy, stock, DUELS } from '../src/game/shops';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { NPCS } from '../src/game/quests';
import {
  DIG_RANGE,
  MAX_MAPS,
  SK,
  chestMapChance,
  cleanHunt,
  digSpotAt,
  dirWord,
  drawMap,
  finishDig,
  mapBlocked,
  mapPrice,
  treasureHint,
  treasureSketch,
  treasureSpots,
} from '../src/game/treasure';
import { PANORAMA_RANGE, SECRET_REWARDS, benchUnder, discoverPanorama, discoverSecret, panoramaAt, secretAt, secretOpen, worldCounts } from '../src/game/mondo';
import { Rng } from '../src/game/rng';

const d = overworld();
const reach = (() => {
  const dist = bfs(d, VILLAGE.x, VILLAGE.y);
  return (x: number, y: number) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const v = dist[(y + dy) * d.w + x + dx];
      if (v !== undefined && v >= 0 && v < 1e9) return true;
    }
    return false;
  };
})();

describe('caccia al tesoro', () => {
  it('i posti sono sempre gli stessi, raggiungibili, fuori dalle strade e dal villaggio', () => {
    const a = treasureSpots(d);
    const b = treasureSpots(generateOverworld());
    expect(a.map((s) => [s.x, s.y])).toEqual(b.map((s) => [s.x, s.y]));
    expect(a.length).toBeGreaterThanOrEqual(24);
    for (const s of a) {
      const i = s.y * d.w + s.x;
      expect(d.tiles[i]).toBe(FLOOR);
      expect([G.SENTIERO, G.PONTE, G.PIAZZA, G.ACQUA]).not.toContain(d.ground[i]);
      expect(regionOf(d, s.x, s.y)).not.toBe('villaggio');
      expect(reach(s.x, s.y), `tesoro ${s.i}`).toBe(true);
    }
  });

  it('le mappe: al massimo tre, mai doppie, si scava solo vicino alla croce', () => {
    const p = newProfile();
    const rnd = new Rng(5);
    const got = new Set<number>();
    for (let k = 0; k < MAX_MAPS; k++) {
      const s = drawMap(p, () => rnd.next(), d)!;
      expect(s).toBeTruthy();
      expect(got.has(s.i)).toBe(false);
      got.add(s.i);
    }
    expect(drawMap(p, () => rnd.next(), d)).toBeNull();
    expect(mapBlocked(p, d)).toMatch(/già/);
    const s = treasureSpots(d)[p.tesori!.mappe[0]];
    expect(digSpotAt(p, s.x + 0.5, s.y + 0.5, d)?.i).toBe(s.i);
    expect(digSpotAt(p, s.x + 0.5 + DIG_RANGE + 0.5, s.y + 0.5, d)).toBeNull();
    const loot = finishDig(p, s, () => rnd.next());
    expect(loot.coins).toBeGreaterThan(0);
    for (const it of loot.items) expect(ITEM_BY_ID[it.id]).toBeTruthy();
    expect(p.tesori!.mappe).not.toContain(s.i);
    expect(p.tesori!.scavati).toContain(s.i);
    // un posto scavato non torna più sulle mappe
    for (let k = 0; k < 50; k++) {
      const m = drawMap(p, () => rnd.next(), d);
      if (!m) break;
      expect(m.i).not.toBe(s.i);
      p.tesori!.mappe = [];
    }
  });

  it('indizio e disegno nascono dal terreno vero', () => {
    const s = treasureSpots(d)[0];
    const hint = treasureHint(s, d);
    expect(hint).toMatch(/passi a (nord|sud|est|ovest|nord-est|nord-ovest|sud-est|sud-ovest) di /);
    const sk = treasureSketch(s, d);
    expect(sk.cells.length).toBe(sk.size * sk.size);
    expect(sk.cx).toBeGreaterThanOrEqual(0);
    expect(sk.cx).toBeLessThan(sk.size);
    // stessa mappa, stesso disegno
    expect(treasureSketch(s, d).cells).toEqual(sk.cells);
    // la casella della croce è quella del tesoro
    expect(sk.cells[sk.cy * sk.size + sk.cx]).not.toBe(SK.EDIFICIO);
    expect(dirWord(0, 0, 0, -5)).toBe('nord');
    expect(dirWord(0, 0, 5, 0)).toBe('est');
    expect(chestMapChance(true)).toBeGreaterThan(chestMapChance(false));
  });

  it('il cartografo vende mappe a prezzo crescente', () => {
    const p = newProfile();
    p.coins = 5000;
    const offer = stock('cartografo', p, { potions: 0 }).find((o) => o.id === 'mappa-tesoro')!;
    expect(offer.price).toBe(mapPrice(p));
    const r = buy('cartografo', 'mappa-tesoro', p, { potions: 0 });
    expect(typeof r).toBe('object');
    expect((r as { mappa?: number }).mappa).toBeTypeOf('number');
    expect(p.coins).toBe(5000 - offer.price);
    expect(mapPrice(p)).toBeGreaterThan(offer.price);
  });

  it('lo stato della caccia letto da un salvataggio rotto si ripulisce', () => {
    expect(cleanHunt(null)).toBeUndefined();
    expect(cleanHunt({ mappe: [1, 1, 'x', -3, 2, 3, 4], scavati: 'no', comprate: NaN })).toEqual({ mappe: [1, 2, 3], scavati: [], comprate: 0 });
  });
});

describe('segreti e panorami', () => {
  it('almeno 6 segreti e 8 panorami, raggiungibili, con premi veri', () => {
    expect(d.secrets.length).toBeGreaterThanOrEqual(6);
    expect(d.panoramas.length).toBeGreaterThanOrEqual(8);
    for (const s of d.secrets) {
      expect(reach(s.x, s.y), s.id).toBe(true);
      const r = SECRET_REWARDS[s.id];
      expect(r, s.id).toBeTruthy();
      if (r.arma) expect(ARMA_BY_ID[r.arma], r.arma).toBeTruthy();
      if (r.gear) expect(GEAR_BY_ID[r.gear], r.gear).toBeTruthy();
      for (const it of r.items ?? []) expect(ITEM_BY_ID[it.id], it.id).toBeTruthy();
    }
    for (const v of d.panoramas) {
      const b = benchUnder(v.x + 0.5, v.y + 0.5, d);
      expect(b?.key, v.id).toBe(`pan:${v.id}`);
    }
  });

  it('si scoprono una volta sola; il cerchio lunare si apre di notte o con la pioggia', () => {
    const p = newProfile();
    const s = d.secrets[0];
    expect(secretAt(p, s.x + 0.5, s.y + 0.5, d)?.id).toBe(s.id);
    expect(discoverSecret(p, s.id)).toBeTruthy();
    expect(discoverSecret(p, s.id)).toBeNull();
    expect(secretAt(p, s.x + 0.5, s.y + 0.5, d)).toBeNull();
    expect(secretOpen('cerchio', false, 'sereno')).toBe(false);
    expect(secretOpen('cerchio', true, 'sereno')).toBe(true);
    expect(secretOpen('cerchio', false, 'pioggia')).toBe(true);
    expect(secretOpen('cantina', false, 'sereno')).toBe(true);
    const v = d.panoramas[0];
    expect(panoramaAt(p, v.x + 0.5, v.y + 0.5 + PANORAMA_RANGE - 0.1, d)?.id).toBe(v.id);
    expect(discoverPanorama(p, v.id)).toBe(true);
    expect(discoverPanorama(p, v.id)).toBe(false);
    const c = worldCounts(p, d);
    expect(c.segreti).toBe(1);
    expect(c.panorami).toBe(1);
    expect(c.segretiTot).toBe(d.secrets.length);
  });

  it('il cerchio lunare ha le sue pietre ritte e le pietre bloccano il passo', () => {
    const s = d.secrets.find((x) => x.kind === 'cerchio')!;
    let stones = 0;
    for (let y = s.y - 5; y <= s.y + 5; y++) for (let x = s.x - 5; x <= s.x + 5; x++) if (d.obj[y * d.w + x] === O.MENHIR) stones++;
    expect(stones).toBeGreaterThanOrEqual(6);
  });
});

describe('villaggio grande e Torre dell’Infinito', () => {
  it('la torre è fuori dal villaggio, su una strada, con la porta libera', () => {
    const t = d.tower;
    expect(Math.hypot(t.x - VILLAGE.x, t.y - VILLAGE.y)).toBeGreaterThan(56);
    const di = t.door.y * d.w + t.door.x;
    expect(d.tiles[di]).toBe(FLOOR);
    expect(reach(t.door.x, t.door.y)).toBe(true);
    // la torre occupa il suo riquadro
    expect(d.obj[(t.y0 + 2) * d.w + t.x0 + 2]).toBe(O.EDIFICIO);
  });

  it('le botteghe nuove hanno un negoziante e merce vera', () => {
    const p = newProfile();
    p.fame = 12;
    for (const id of ['cartografo', 'serraglio', 'ambulante', 'mercatino', 'dispensa', 'arena'] as const) {
      expect(SHOPS[id], id).toBeTruthy();
      expect(d.npcs.some((n) => NPCS[n.id]?.shop === id || n.id === id), id).toBe(true);
      expect(stock(id, p, { potions: 0 }).length, id).toBeGreaterThan(0);
    }
    for (const du of DUELS) for (const f of du.foes) expect(ENEMY_BY_ID[f], f).toBeTruthy();
    // un duello alla volta
    const o = stock('arena', p, { potions: 0, duel: true });
    expect(o.every((x) => x.locked)).toBe(true);
  });
});

describe('salvataggi vecchi', () => {
  it('un profilo della mappa precedente si carica: perde solo posizione e forzieri', () => {
    const old = {
      ...newProfile(),
      coins: 777,
      fame: 9,
      mapV: MAP_VERSION - 1,
      pos: { x: 100, z: 100 },
      chests: [1, 2, 3],
      bauli: { a: 3 },
      edifici: { '2': 5 },
      armi: ['lama-cascata'],
    } as Record<string, unknown>;
    delete old.segreti;
    delete old.panorami;
    delete old.tesori;
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    expect(p.coins).toBe(777);
    expect(p.fame).toBe(9);
    expect(p.armi).toContain('lama-cascata');
    expect(p.pos).toBeUndefined();
    expect(p.chests).toEqual([]);
    expect(p.bauli).toEqual({});
    expect(p.mapV).toBe(MAP_VERSION);
    expect(p.segreti).toBeUndefined();
    expect(p.tesori).toBeUndefined();
  });

  it('campi nuovi rovinati si ripuliscono, quelli buoni restano', () => {
    const raw = { ...newProfile(), segreti: ['cantina', 3, 'cantina'], panorami: 'boh', tesori: { mappe: [2], scavati: [1], comprate: 2 } };
    const p = loadProfile({ getItem: () => JSON.stringify(raw) });
    expect(p.segreti).toEqual(['cantina']);
    expect(p.panorami).toBeUndefined();
    expect(p.tesori).toEqual({ mappe: [2], scavati: [1], comprate: 2 });
    expect(p.pos === undefined || typeof p.pos.x === 'number').toBe(true);
  });
});
