// Bot nei primi tre piani dei sotterranei: vita minima, morti, tempo. Gira con SIM=1.
// Cammina davvero (campo di distanze sulla pianta), si avvicina al mostro più vicino e usa tutto;
// non schiva i colpi annunciati: chi gioca bene prende meno danni di così.
import { it } from 'vitest';
import { FLOOR } from '../src/game/dungeon';
import { floorScale } from '../src/game/enemies';
import { generateInterior } from '../src/game/interiors';
import { overworld } from '../src/game/overworld';
import { storyBuilding } from '../src/game/storymap';
import { SOTTO, sottoId } from '../src/game/sotterranei';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { HERO_BY_ID } from '../src/game/heroes';
import { ARMI } from '../src/game/weapons';

const MAP = overworld();
function discesa(n: number, tier: number, team: string[], level: number, fame: number, armi: boolean, seme: number) {
  const b = { ...storyBuilding(MAP, sottoId(seme, n))!, tier };
  const d = generateInterior(b, true);
  const g = SOTTO[n - 1].guardia!;
  const w = new World(d, team.map((id) => makeSlot(id, level, 'base', undefined, { fame, arma: armi ? ARMI.find((a) => a.cls === HERO_BY_ID[id].attack && a.from.kind === 'forziere')?.id : undefined })), seme, newRunState());
  const c = w.units.find((u) => u.defId === g.enemy && d.sotto!.stanze.some((r) => r.ruolo === 'sigillo' && u.x >= r.x && u.x < r.x + r.w && u.z >= r.y && u.z < r.y + r.h));
  if (!c) throw new Error('manca il campione');
  w.makeElite(c, g.forza, g.trait, g.name);
  const W = d.w;
  const F = (i: number) => d.tiles[i] === FLOOR;
  let t = 0, minimo = 1, camp = new Int32Array(0), passo = 0;
  while (t < 420 && w.team.some((s) => s.alive)) {
    const h = w.hero;
    const vivi = w.units.filter((u) => u.team === 'mostri' && !u.dead);
    if (!vivi.length) break;
    if (passo++ % 10 === 0) {
      camp = new Int32Array(W * d.h).fill(-1);
      const q = vivi.map((u) => Math.floor(u.z) * W + Math.floor(u.x));
      q.forEach((i) => (camp[i] = 0));
      for (let k = 0; k < q.length; k++) for (const j of [q[k] - 1, q[k] + 1, q[k] - W, q[k] + W]) if (camp[j] === -1 && F(j)) (camp[j] = camp[q[k]] + 1), q.push(j);
    }
    const u = vivi.reduce((a, x) => (Math.hypot(x.x - h.x, x.z - h.z) < Math.hypot(a.x - h.x, a.z - h.z) ? x : a));
    const dd = Math.hypot(u.x - h.x, u.z - h.z);
    // linea libera larga quanto l'eroe: niente assalti attraverso canali e colonne
    let vista = dd < 7;
    for (let k = 0.2; k < dd && vista; k += 0.2)
      for (const [ox, oz] of [[0.34, 0.34], [-0.34, 0.34], [0.34, -0.34], [-0.34, -0.34]]) {
        const X = h.x + ((u.x - h.x) * k) / dd, Z = h.z + ((u.z - h.z) * k) / dd;
        if (Math.hypot(u.x - X, u.z - Z) > u.r + 0.4 && !F(Math.floor(Z + oz) * W + Math.floor(X + ox))) vista = false;
      }
    let tx = u.x, tz = u.z;
    if (!vista) {
      const hx = Math.floor(h.x), hz = Math.floor(h.z);
      let best = camp[hz * W + hx] < 0 ? 1e9 : camp[hz * W + hx];
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = camp[(hz + oz) * W + hx + ox];
        if (v >= 0 && v < best) (best = v), (tx = hx + ox + 0.5), (tz = hz + oz + 0.5);
      }
    }
    const l = Math.hypot(tx - h.x, tz - h.z) || 1;
    const vai = !vista || dd > h.range * 0.8;
    w.input.mx = vai ? (tx - h.x) / l : 0;
    w.input.mz = vai ? (tz - h.z) / l : 0;
    w.input.attack = vista && dd < h.range + u.r + 0.6;
    w.input.skill = w.input.skill2 = w.input.ult = vista && dd < 6;
    if (h.hp < h.maxHp * 0.3) {
      const o = w.team.findIndex((s, i) => i !== w.active && s.alive && s.hp > s.stats.hp * 0.5);
      if (o >= 0) w.input.swap = o;
    }
    w.step(1 / 30);
    w.events.length = 0;
    if (!w.hero.dead) minimo = Math.min(minimo, w.hero.hp / w.hero.maxHp);
    t += 1 / 30;
  }
  if (process.env.DOVE && t >= 420) {
    const h = w.hero;
    process.stderr.write(`  fermo ${team[0]} piano ${n} seme ${seme} eroe ${h.x.toFixed(2)},${h.z.toFixed(2)} campo ${camp[Math.floor(h.z) * W + Math.floor(h.x)]} mostri ${w.units.filter((u) => u.team === 'mostri' && !u.dead).map((u) => `${u.defId} ${u.x.toFixed(1)},${u.z.toFixed(1)} ${u.state} ${u.awake}`).join(' | ')}\n`);
  }
  return { ok: !w.units.some((u) => u.team === 'mostri' && !u.dead), t, morti: w.team.filter((s) => !s.alive).length, minimo };
}

it.skipIf(!process.env.SIM)('sotterranei', () => {
  const teams = [['bruno', 'lia', 'nina'], ['tobia', 'selene', 'ada'], ['kaito', 'vesper', 'fiamma']];
  // [piano, livelli da provare, [livello degli eroi, fama] attorno a chi ci arriva con la storia]
  const piani: [number, number[], [number, number][]][] = [[1, [6, 8], [[1, 4], [2, 6], [3, 7]]], [2, [8, 10], [[2, 9], [3, 11], [4, 12]]], [3, [11], [[3, 14], [4, 16], [5, 17]]]];
  for (const [n, tiers, eroi] of piani)
    for (const tier of tiers)
      for (const [lv, fama] of eroi)
        for (const armi of [false, true]) {
          const r = teams.flatMap((t) => [1, 2, 3].map((s) => discesa(n, tier, t, lv, fama, armi, s * 7)));
          const m = (f: (x: (typeof r)[0]) => number) => r.reduce((a, x) => a + f(x), 0) / r.length;
          process.stderr.write(`piano ${n} liv ${tier} (vita x${floorScale(tier).hp.toFixed(2)} colpo x${floorScale(tier).atk.toFixed(2)}) | eroi ${lv}★ fama ${fama} ${armi ? 'armi' : '    '} | puliti ${r.filter((x) => x.ok).length}/${r.length} morti ${m((x) => x.morti).toFixed(1)} vita minima ${(m((x) => x.minimo) * 100).toFixed(0)}% tempo ${m((x) => x.t).toFixed(0)}s\n`);
        }
}, 900000);
