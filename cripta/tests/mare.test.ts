import { describe, expect, it } from 'vitest';
import { G, O, OW_H, OW_W, generateOverworld, overworld, regionOf } from '../src/game/overworld';
import { bfs, FLOOR } from '../src/game/dungeon';
import { BANCO, ISOLA_IDS, MARE_W, MOLO_Y, RIVA_X, isolaAt, largo, rivaAt } from '../src/game/mare';
import { BANCHI, casse, postoAt, tartaruga } from '../src/game/isole';
import { treasureSpots } from '../src/game/treasure';
import { veinSpots } from '../src/game/veins';
import { barruRoute } from '../src/game/barru';
import { piuVicino } from '../src/game/avamposti';

const base = generateOverworld();
const d = overworld();
const m = d.mare!;
const at = (x: number, y: number) => y * d.w + x;

describe('la terraferma non cambia', () => {
  it('fuori dal varco nella scogliera ogni casella è quella di prima', () => {
    expect(RIVA_X).toBe(OW_W);
    expect([d.w, d.h]).toEqual([MARE_W, OW_H]);
    const diversi: string[] = [];
    for (let y = 0; y < OW_H; y++)
      for (let x = 0; x < OW_W; x++) {
        const i = y * OW_W + x, j = at(x, y);
        if (base.tiles[i] === d.tiles[j] && base.ground[i] === d.ground[j] && base.obj[i] === d.obj[j] && base.region[i] === d.region[j]) continue;
        // (gli avamposti hanno la loro prova: tests/avamposti.test.ts)
        if (piuVicino(x + 0.5, y + 0.5).d < 3) continue;
        if (x < 398 || y < MOLO_Y - 9 || y > MOLO_Y + 9) diversi.push(`${x},${y}`);
      }
    expect(diversi).toEqual([]);
  });
  it('case, forzieri, grotte, abitanti, oggetti e campi sono gli stessi, nello stesso ordine', () => {
    for (const k of ['houses', 'chests', 'buildings', 'landmarks', 'secrets', 'panoramas', 'altars', 'items', 'stalls'] as const) expect(d[k], k).toEqual(base[k]);
    for (const k of ['npcs', 'lamps'] as const) expect(d[k].slice(0, base[k].length), k).toEqual(base[k]);
    // due pietre stanno nel loro avamposto e qualche campo si è fatto più in là: stesso ordine, stessi nomi
    const senza = (l: { x: number; y: number; kind?: string }[], k: string) => l.slice(0, base[k as 'props'].length).map((p) => (k === 'camps' || p.kind === 'pietra' ? { ...p, x: 0, y: 0 } : p));
    for (const k of ['props', 'camps'] as const) expect(senza(d[k], k), k).toEqual(senza(base[k], k));
    expect(d.start).toEqual(base.start);
    expect(d.watchtower).toEqual(base.watchtower);
  });
  it('tesori, vene e giro di Barrù restano dov’erano', () => {
    const p = <T,>(f: (x: typeof d) => T) => [JSON.stringify(f(d)), JSON.stringify(f(base))];
    for (const f of [treasureSpots, veinSpots, barruRoute] as ((x: typeof d) => unknown)[]) {
      const [a, b] = p(f);
      expect(a === b, f.name).toBe(true);
    }
  });
  it('il varco non tocca tesori, vene, forzieri e oggetti', () => {
    for (const q of [...treasureSpots(d), ...veinSpots(d), ...base.chests, ...base.props, ...base.items]) expect(d.tiles[at(q.x, q.y)], `${q.x},${q.y}`).toBe(base.tiles[q.y * OW_W + q.x]);
  });
  it('è sempre la stessa mappa', () => {
    expect(overworld()).toBe(d);
    expect(d.camps.every((c, i) => c.id === i)).toBe(true);
  });
});

describe('il pontile e le isole', () => {
  const terra = bfs(d, d.start.x, d.start.y);
  it('al pontile si arriva a piedi dal villaggio, sulle isole no', () => {
    expect(terra[at(m.molo.x1, m.molo.y0)]).toBeGreaterThan(0);
    expect(terra[at(m.molo.nerina.x, m.molo.nerina.y + 1)]).toBeGreaterThan(0);
    for (const i of m.isole) expect(terra[at(i.ormeggio.x, i.ormeggio.y)], i.id).toBe(-1);
  });
  it('ogni isola ha approdo, bauli, campi e posti raggiungibili a piedi dal suo ormeggio (l’atollo dalla barca)', () => {
    expect(m.isole.map((i) => i.id)).toEqual(ISOLA_IDS);
    for (const i of m.isole) {
      expect(d.tiles[at(i.ormeggio.x, i.ormeggio.y)], i.id).toBe(FLOOR);
      expect(rivaAt(m, i.ormeggio.bx, i.ormeggio.bz)).toBeLessThan(-1.2);
      expect(Math.hypot(i.ormeggio.x + 0.5 - i.ormeggio.bx, i.ormeggio.y + 0.5 - i.ormeggio.bz), i.id).toBeLessThan(3);
      const r = bfs(d, i.ormeggio.x, i.ormeggio.y);
      const vicino = (x: number, y: number) => {
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (r[at(Math.floor(x) + ox, Math.floor(y) + oy)] >= 0) return true;
        return false;
      };
      for (const p of d.props.filter((q) => q.key?.startsWith(`isola:${i.id}:`))) expect(vicino(p.x, p.y), `${p.key} ${p.x},${p.y}`).toBe(true);
      for (const c of d.camps.filter((q) => q.region === 'mare' && Math.hypot(q.x - i.x, q.y - i.y) < i.r)) expect(vicino(c.x, c.y), `campo ${i.id} ${c.x},${c.y}`).toBe(true);
      for (const p of m.posti.filter((q) => q.isola === i.id && q.id !== 'santuario-maree')) expect(vicino(p.x, p.z), p.id).toBe(true);
      expect(isolaAt(m, i.x, i.y)?.id).toBe(i.id);
    }
  });
  it('dal pontile si naviga fino a ogni ormeggio, alla laguna del santuario e fino al largo', () => {
    // allagamento con passo 0,5 tenendo la chiglia lontana dalla riva
    const S = 2, w = (MARE_W - RIVA_X) * S, h = OW_H * S;
    const seen = new Uint8Array(w * h);
    const ok = (x: number, z: number) => rivaAt(m, x, z) < -1 && largo(x, z) < 1 && !m.scogli.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 1.15) && !(x < m.molo.x1 + 2 && z > m.molo.y0 - 1 && z < m.molo.y1 + 2);
    const q = [Math.round(m.molo.bz * S) * w + Math.round((m.molo.bx - RIVA_X) * S)];
    seen[q[0]] = 1;
    while (q.length) {
      const i = q.pop()!;
      const x = i % w, y = (i / w) | 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ox, ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[ny * w + nx] || !ok(RIVA_X + nx / S, ny / S)) continue;
        seen[ny * w + nx] = 1;
        q.push(ny * w + nx);
      }
    }
    const arriva = (x: number, z: number, r: number) => {
      for (let a = -r; a <= r; a += 0.5) for (let b = -r; b <= r; b += 0.5) if (seen[Math.round((z + b) * S) * w + Math.round((x + a - RIVA_X) * S)]) return true;
      return false;
    };
    for (const i of m.isole) expect(arriva(i.ormeggio.bx, i.ormeggio.bz, 1), i.id).toBe(true);
    const sa = m.posti.find((p) => p.id === 'santuario-maree')!;
    expect(arriva(sa.x, sa.z, 6), 'laguna').toBe(true);
    for (const b of BANCHI) expect(arriva(b.x, b.z, 1), b.id).toBe(true);
    for (let g = 0; g < 30; g++) {
      const c = casse(m, g);
      expect(c.length).toBe(6);
      for (const k of c) expect(arriva(k.x, k.z, 1), `cassa ${g}/${k.i}`).toBe(true);
      const t = tartaruga(g);
      expect(rivaAt(m, t.x, t.z), `tartaruga ${g}`).toBeLessThan(-7);
      expect(m.scogli.some((s) => Math.hypot(s.x - t.x, s.z - t.z) < 6)).toBe(false);
    }
  });
  it('l’Isola Senza Nome sta tutta dentro il banco di nebbia, le altre fuori', () => {
    const s = m.isole.find((i) => i.id === 'senzanome')!;
    expect(Math.hypot(s.x - BANCO.x, s.y - BANCO.z) + s.r).toBeLessThan(BANCO.r);
    for (const i of m.isole) if (i !== s) expect(Math.hypot(i.x - BANCO.x, i.y - BANCO.z) - i.r, i.id).toBeGreaterThan(BANCO.r);
  });
  it('sull’isola il mare è regione "mare" e le caselle libere non hanno ostacoli', () => {
    expect(regionOf(d, 463, 243)).toBe('mare');
    for (let i = 0; i < d.tiles.length; i++) if (i % d.w >= RIVA_X && d.tiles[i] === FLOOR) expect(d.obj[i] === O.NULLA || d.obj[i] >= O.DECOR).toBe(true);
    expect(d.ground[at(m.molo.x1, m.molo.y0)]).toBe(G.MARE);
    expect(postoAt(m, m.posti[0].x, m.posti[0].z)?.id).toBe(m.posti[0].id);
  });
});
