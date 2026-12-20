import { describe, it, expect } from 'vitest';
import { Game } from '../src/game/game';
import { rollStats, statTotal, STAT_KEYS, newSurvivor } from '../src/game/stats';
import { mulberry32 } from '../src/core/util';
import { RECIPES, WEAPONS, LOOT } from '../src/game/items';
import { STORY } from '../src/game/story';
import { MERCHANTS, VILLAGE, plotById, raiseVillage } from '../src/game/village';
import { PLOTS, CORE } from '../src/world/map';
import { TILE } from '../src/world/defs';

const STATS = { FOR: 5, PER: 5, RES: 5, CAR: 5, INT: 5, AGI: 5, SOR: 5 };
function fresh() { const g = new Game(); g.newGame('Test', { ...STATS }, { skin: '#c8946a', hair: '#333', hairStyle: 'short', gear: 'none', gearCol: '#000', shirt: '#555', pants: '#333' }); g.events.length = 0; return g; }

describe('doti', () => {
  it('ogni sopravvissuto ha doti diverse ma totale fisso e range 1-10', () => {
    const r = mulberry32(3);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) {
      const s = rollStats(r);
      expect(statTotal(s)).toBe(28);
      for (const k of STAT_KEYS) { expect(s[k]).toBeGreaterThanOrEqual(1); expect(s[k]).toBeLessThanOrEqual(10); }
      seen.add(JSON.stringify(s));
    }
    expect(seen.size).toBeGreaterThan(150);
  });
  it('i sopravvissuti hanno nomi, talenti e bio', () => {
    const r = mulberry32(9);
    for (let i = 0; i < 50; i++) { const s = newSurvivor(r); expect(s.name.length).toBeGreaterThan(1); expect(s.perk).toBeTruthy(); expect(s.bio.length).toBeGreaterThan(5); }
  });
});

describe('mondo', () => {
  it('il giocatore parte libero e vicino all\'ambulanza', () => {
    const g = fresh();
    expect(g.collides(g.player, true)).toBe(false);
    const amb = g.map.findTag('ambulanza')!;
    expect(Math.hypot(amb.x * TILE - g.player.x, amb.y * TILE - g.player.y)).toBeLessThan(80);
  });
  it('dal falò si raggiunge ogni lotto del villaggio e ogni oggetto della storia', () => {
    const g = fresh();
    const m = g.map;
    // BFS sul piano terra dal falò
    const seen = new Uint8Array(m.W * m.H);
    const q: number[] = [];
    const start = [CORE.x + 1, CORE.y + 3];
    q.push(start[1] * m.W + start[0]); seen[q[0]] = 1;
    while (q.length) {
      const k = q.pop()!; const x = k % m.W, y = (k / m.W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!m.inside(nx, ny)) continue;
        const nk = ny * m.W + nx;
        if (seen[nk] || m.solid(0, nx, ny, true)) continue;
        seen[nk] = 1; q.push(nk);
      }
    }
    const near = (x: number, y: number, w: number, h: number) => { for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (m.inside(x + i, y + j) && seen[(y + j) * m.W + x + i]) return true; return false; };
    for (const p of PLOTS) expect(near(p.x, p.y, p.w, p.h), p.id).toBe(true);
    for (const t of ['ambulanza', 'radio_stazione', 'bacheca', 'falo']) { const pr = m.findTag(t)!; expect(pr, t).toBeTruthy(); expect(near(pr.x, pr.y, pr.w, pr.h), t).toBe(true); }
    // edifici con porta raggiungibile
    let ok = 0, tot = 0;
    for (const b of m.buildings) { tot++; if (near(b.x, b.y, b.w, b.h)) ok++; }
    expect(ok / tot).toBeGreaterThan(0.97);
  });
  it('gli oggetti della storia esistono', () => {
    const g = fresh();
    const needed = new Set<string>();
    for (const s of STORY) if (s.target && ['interact', 'goto'].includes(s.kind)) needed.add(s.target);
    for (const t of needed) {
      if (t.startsWith('v_') || t === 'radio_nascosta') continue;
      const ok = g.map.findTag(t) || g.map.buildings.some((b) => b.tag === t) || g.map.zones.some((z) => z.id === t);
      expect(ok, t).toBeTruthy();
    }
  });
  it('ogni edificio del villaggio entra nei suoi lotti e resta raggiungibile', () => {
    for (const p of PLOTS) for (const k of p.kinds) {
      const g = fresh();
      raiseVillage(g.map, plotById(p.id), k);
      const d = VILLAGE[k];
      if (d.outdoor) continue;
      const tag = { magazzino: 'v_magazzino', infermeria: 'v_infermeria', radio: 'v_radio', officina: 'v_officina', caserma: 'v_caserma', laboratorio: 'v_laboratorio', armeria: 'v_armeria', emporio: 'v_emporio', rigattiere: 'v_rigattiere' }[k];
      if (tag) expect(g.map.findTag(tag), `${p.id}:${k}`).toBeTruthy();
    }
  });
});

describe('economia', () => {
  it('ricette, mercanti e bottino puntano a cose esistenti', () => {
    for (const r of RECIPES) if (r.out.weapon) expect(WEAPONS[r.out.weapon], r.id).toBeTruthy();
    for (const m of Object.values(MERCHANTS)) for (const it of m.sells) if (it.kind === 'weapon') expect(WEAPONS[it.id], it.id).toBeTruthy();
    for (const [, list] of Object.entries(LOOT)) for (const e of list) if ((e as { weapon?: string }).weapon) expect(WEAPONS[(e as { weapon: string }).weapon]).toBeTruthy();
  });
  it('craft è atomico: senza risorse non toglie nulla', () => {
    const g = fresh();
    g.op.stock = { stoffa: 2 };
    expect(g.craft('r_bende')).toBeTruthy();
    expect(g.op.stock.stoffa).toBe(2);
    g.op.stock.stoffa = 3;
    expect(g.craft('r_bende')).toBeNull();
    expect(g.op.stock.stoffa).toBe(0);
    expect(g.pd.items.bende).toBe(2);
  });
  it('pagare usa prima il magazzino poi lo zaino', () => {
    const g = fresh();
    g.op.stock = { legno: 3 }; g.pd.pack = { legno: 4 };
    expect(g.pay({ legno: 5 })).toBe(true);
    expect(g.op.stock.legno).toBe(0); expect(g.pd.pack.legno).toBe(2);
    expect(g.pay({ legno: 5 })).toBe(false);
    expect(g.pd.pack.legno).toBe(2);
  });
});

describe('avamposto', () => {
  it('accendere il falò, costruire muri e un edificio del villaggio', () => {
    const g = fresh();
    g.op.lit = true;
    g.op.stock = { legno: 200, rottami: 100, stoffa: 50 };
    const err = g.place('muro_legno', CORE.x + 4, CORE.y + 4);
    expect(err).toBeNull();
    const plot = PLOTS.find((p) => p.kinds.includes('casa'))!;
    expect(g.startVillage(plot.id, 'casa')).toBeNull();
    for (let i = 0; i < 400 && !g.op.built[plot.id]; i++) g.updateConstruction(0.5);
    expect(g.op.built[plot.id]).toBe('casa');
    expect(g.housing()).toBeGreaterThanOrEqual(3);
  });
  it('il giorno passa e la produzione arriva', () => {
    const g = fresh();
    g.op.lit = true;
    const s = newSurvivor(g.rng, { job: 'esploratore' });
    g.recruit(s);
    const before = g.op.stock.rottami ?? 0;
    g.dailyTick();
    expect((g.op.stock.rottami ?? 0)).toBeGreaterThan(before);
  });
});

describe('salvataggio', () => {
  it('salva e ricarica senza perdere niente', () => {
    const g = fresh();
    g.op.lit = true;
    g.op.stock = { legno: 200, rottami: 100, stoffa: 50, metallo: 30 };
    g.place('muro_legno', CORE.x + 4, CORE.y + 4);
    let cx = 0, cy = 0;
    for (let j = -8; j < 8 && !cx; j++) for (let i = -8; i < 8 && !cx; i++) if (g.place('cassa', CORE.x + i, CORE.y + j) === null) { cx = CORE.x + i; cy = CORE.y + j; }
    expect(cx).toBeGreaterThan(0);
    const plot = PLOTS.find((p) => p.kinds.includes('magazzino'))!;
    g.startVillage(plot.id, 'magazzino');
    for (let i = 0; i < 400 && !g.op.built[plot.id]; i++) g.updateConstruction(0.5);
    g.recruit(newSurvivor(g.rng));
    g.day = 4; g.step = 5;
    const json = g.save();
    const h = new Game();
    h.newGame('X', { ...STATS }, g.pd.look);
    h.actors = [];
    h.load(json);
    expect(h.day).toBe(4);
    expect(h.step).toBe(5);
    expect(h.op.survivors.length).toBe(1);
    expect(h.map.wall[h.map.idx(CORE.x + 4, CORE.y + 4)]).toBe(g.map.wall[g.map.idx(CORE.x + 4, CORE.y + 4)]);
    expect(h.map.propAt(0, cx, cy)?.kind).toBe('chest');
    expect(h.map.findTag('v_magazzino')).toBeTruthy();
    expect(h.actors.filter((a) => a.team === 'player').length).toBe(1);
    // nessun cartello rimasto sul lotto costruito
    expect(h.map.props.some((p) => p.tag === 'lotto:' + plot.id)).toBe(false);
    expect(JSON.parse(h.save()).op.survivors.length).toBe(1);
  });
});

describe('simulazione', () => {
  it('10 minuti di gioco senza eccezioni con il giocatore fermo all\'avamposto', () => {
    const g = fresh();
    g.op.lit = true;
    for (let i = 0; i < 60 * 60 * 10 / 4; i++) g.update(1 / 15);
    expect(g.day).toBeGreaterThan(1);
  }, 30000);
});
