import { describe, expect, it } from 'vitest';
import { generateOverworld, G, MAP_VERSION, OW_W, VILLAGE } from '../src/game/overworld';
import { bfs, FLOOR } from '../src/game/dungeon';
import { treasureSpots } from '../src/game/treasure';
import { NPCS } from '../src/game/quests';
import { SHOPS } from '../src/game/shops';

const d = generateOverworld();
const dist0 = bfs(d, VILLAGE.x, VILLAGE.y + 2);
// la terrazza della Torre di Guardia si raggiunge dalla scala esterna (si sale col pulsante "usa")
const deck = bfs(d, d.watchtower.top.x, d.watchtower.top.y);
const dist = dist0.map((v, i) => (v >= 0 ? v : dist0[d.watchtower.foot.y * OW_W + d.watchtower.foot.x] >= 0 && deck[i] >= 0 ? 1 : -1));
const reach = (x: number, y: number) => dist[y * OW_W + x] >= 0;

describe('tutto si raggiunge a piedi dalla piazza del villaggio', () => {
  it('porte delle case e degli edifici, mercanti, pietre del viaggio e la Torre dell’Infinito', () => {
    const bad: string[] = [];
    for (const hs of d.houses) {
      const mx = hs.x + Math.floor(hs.w / 2);
      const door = hs.door === 0 ? [mx, hs.y + hs.h] : hs.door === 2 ? [mx, hs.y - 1] : hs.door === 1 ? [hs.x + hs.w, hs.y + Math.floor(hs.h / 2)] : [hs.x - 1, hs.y + Math.floor(hs.h / 2)];
      if (!reach(door[0], door[1]) && !(hs.open && (reach(door[0] + 1, door[1]) || reach(door[0] - 1, door[1])))) bad.push(`casa ${hs.shop ?? ''}@${hs.x},${hs.y}`);
    }
    for (const b of d.buildings) if (!reach(b.door.x, b.door.y)) bad.push(`edificio ${b.name}`);
    for (const n of d.npcs) if (NPCS[n.id]?.shop && !reach(n.x, n.y)) bad.push(`mercante ${n.id}`);
    for (const p of d.props) if (p.kind === 'pietra' && !reach(p.x, p.y)) bad.push(`pietra ${p.name}`);
    if (!reach(d.tower.door.x, d.tower.door.y)) bad.push('torre');
    expect(bad).toEqual([]);
  });
  it('panchine, punti panoramici, posti segreti e tesori sepolti', () => {
    const bad: string[] = [];
    for (const p of d.props) if (p.kind === 'sedia' && p.name?.startsWith('Panchina') && !reach(p.x, p.y)) bad.push(`panchina@${p.x},${p.y}`);
    for (const v of d.panoramas) if (!reach(v.x, v.y)) bad.push(`panorama ${v.id}`);
    for (const s of d.secrets) if (!reach(s.x, s.y)) bad.push(`segreto ${s.id}`);
    for (const t of treasureSpots(d)) if (!reach(t.x, t.y)) bad.push(`tesoro ${t.i}`);
    expect(bad).toEqual([]);
  });
});

describe('il villaggio grande e la Torre dell’Infinito', () => {
  it('la mappa è più grande e ha una nuova versione', () => {
    expect(d.w).toBeGreaterThanOrEqual(400);
    expect(d.h).toBeGreaterThanOrEqual(430);
    expect(MAP_VERSION).toBeGreaterThanOrEqual(10);
  });
  it('mercato con le bancarelle, arena, Serraglio, cartografo e i mercanti nuovi con la loro bottega', () => {
    expect(d.stalls.length).toBeGreaterThanOrEqual(4);
    for (const id of ['ambulante', 'mercante', 'cuoca', 'arena', 'serraglista', 'cartografo']) {
      expect(d.npcs.some((n) => n.id === id), id).toBe(true);
      const shop = NPCS[id].shop!;
      expect(SHOPS[shop], id).toBeTruthy();
    }
    expect(d.houses.some((h) => h.shop === 'serraglio')).toBe(true);
    expect(d.houses.some((h) => h.shop === 'cartografo')).toBe(true);
    expect(d.houses.filter((h) => !h.shop).length).toBeGreaterThanOrEqual(25);
    // l'arena è un recinto tondo con la sabbia dentro
    expect(d.ground[d.arena.y * d.w + d.arena.x]).toBe(G.SABBIA);
  });
  it('la torre sta appena fuori dal villaggio, a nord-est, con la porta libera su una strada', () => {
    const t = d.tower;
    const r = Math.hypot(t.x - VILLAGE.x, t.y - VILLAGE.y);
    expect(r).toBeGreaterThan(56);
    expect(r).toBeLessThan(90);
    expect(t.x).toBeGreaterThan(VILLAGE.x);
    expect(t.y).toBeLessThan(VILLAGE.y);
    expect(d.tiles[t.door.y * d.w + t.door.x]).toBe(FLOOR);
    expect(d.tiles[t.y * d.w + t.x]).not.toBe(FLOOR);
    let road = false;
    for (let dy = 0; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (d.ground[(t.door.y + dy) * d.w + t.door.x + dx] === G.SENTIERO) road = true;
    expect(road).toBe(true);
  });
  it('almeno 8 punti panoramici con la loro panchina e almeno 6 posti segreti', () => {
    expect(d.panoramas.length).toBeGreaterThanOrEqual(8);
    for (const v of d.panoramas) expect(d.props.some((p) => p.x === v.x && p.y === v.y && p.kind === 'sedia' && p.key === `pan:${v.id}`), v.id).toBe(true);
    expect(d.secrets.length).toBeGreaterThanOrEqual(6);
    expect(new Set(d.secrets.map((s) => s.kind)).size).toBe(d.secrets.length);
  });
});
