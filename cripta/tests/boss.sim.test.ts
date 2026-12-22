import { it } from 'vitest';
import { generateOverworld, LAIRS, REGIONS } from '../src/game/overworld';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { ENEMY_BY_ID, floorScale } from '../src/game/enemies';
import { ARMI } from '../src/game/weapons';
import { HERO_BY_ID } from '../src/game/heroes';

// Bot contro i quattro boss: tempo per ucciderli, colpi presi, morti. Gira con SIM=1.
const d = generateOverworld();
const REG: Record<string, string> = { 'boss-ratto': 'prati', 'boss-ragno': 'bosco', 'boss-cavaliere': 'cimitero', 'boss-golem': 'cenere', 'boss-scorpione': 'dune', 'boss-wyrm': 'gelo', 'boss-spore': 'selva', 'boss-ares': 'cimitero', 'boss-custode': 'selva' };

export function bossFight(boss: string, team: string[], level: number, fame: number, armed: boolean, seed: number, rank = 0) {
  const region = REG[boss];
  const slots = team.map((id) => {
    const cls = HERO_BY_ID[id].attack;
    const a = armed ? ARMI.find((x) => x.cls === cls && x.from.kind === 'forziere' && (x.from as { region: string }).region === region) : undefined;
    return makeSlot(id, level, 'base', undefined, { fame, arma: a?.id });
  });
  const w = new World(d, slots, seed, newRunState());
  // i boss delle grotte si provano nello spiazzo di un covo della stessa regione
  const l = LAIRS[boss] ?? Object.values(LAIRS).find((x) => x.region === region)!;
  w.units = w.units.filter((u) => u.team !== 'mostri');
  w.hero.x = l.x + 0.5;
  w.hero.z = l.y + 4.5;
  const tier = REGIONS[region as keyof typeof REGIONS].tier + 1;
  const b = w.spawnEnemy(ENEMY_BY_ID[boss], l.x + 0.5, l.y + 0.5, floorScale(tier), false, tier);
  if (rank) w.applyRank(b, rank);
  b.awake = true;
  let t = 0;
  let hitsTaken = 0;
  let dmgTaken = 0;
  let heroAttacks = 0;
  let hitsDealt = 0;
  while (t < 300 && !b.dead && w.team.some((s) => s.alive)) {
    const h = w.hero;
    const dd = Math.hypot(b.x - h.x, b.z - h.z);
    w.input.attack = dd < h.range + 1.6;
    const want = h.range * 0.8;
    w.input.mx = dd > want ? (b.x - h.x) / dd : 0;
    w.input.mz = dd > want ? (b.z - h.z) / dd : 0;
    w.input.skill = w.input.skill2 = w.input.ult = dd < 6;
    if (h.hp < h.maxHp * 0.3) {
      const other = w.team.findIndex((s, i) => i !== w.active && s.alive && s.hp > s.stats.hp * 0.5);
      if (other >= 0) w.input.swap = other;
    }
    w.step(1 / 30);
    for (const e of w.events) {
      if (e.k === 'danno' && !e.heal && e.team === 'eroi') (hitsTaken++, (dmgTaken += e.amount));
      if (e.k === 'colpo' && Math.hypot(e.x - b.x, e.z - b.z) < 0.01) heroAttacks++;
      if (e.k === 'danno' && !e.heal && e.team === 'mostri' && Math.hypot(e.x - b.x, e.z - b.z) < 0.01) hitsDealt++;
    }
    w.events.length = 0;
    t += 1 / 30;
  }
  const s0 = w.team[0].stats;
  return { win: b.dead, t, deaths: w.team.filter((s) => !s.alive).length, hitsTaken, avgHit: hitsTaken ? dmgTaken / hitsTaken : 0, heroHp: s0.hp, bossHp: b.maxHp, heroAttacks, hitsDealt };
}

it.skipIf(!process.env.SIM)('boss', () => {
  const plans: [string, number][] = (process.env.BOSSES ?? 'boss-ratto:4,boss-ragno:7,boss-cavaliere:12,boss-golem:16,boss-scorpione:17,boss-wyrm:19,boss-spore:21,boss-ares:14').split(',').map((s) => { const [b, f] = s.split(':'); return [b, +f]; });
  const teams = [['bruno', 'lia', 'nina'], ['tobia', 'selene', 'ada'], ['kaito', 'vesper', 'fiamma']];
  for (const [boss, fame] of plans) {
    for (const level of [1, 3, 5]) {
      for (const armed of [false, true]) {
        const rows = [];
        for (const team of teams) for (let s = 0; s < 3; s++) rows.push(bossFight(boss, team, level, fame, armed, s * 17 + 3));
        const wins = rows.filter((r) => r.win);
        const avg = (f: (r: (typeof rows)[0]) => number, rs = rows) => (rs.length ? rs.reduce((a, r) => a + f(r), 0) / rs.length : 0);
        process.stderr.write(
          `${boss.padEnd(15)} fama ${String(fame).padStart(2)} liv ${level} ${armed ? 'arma' : '    '} | vinte ${wins.length}/${rows.length} tempo ${avg((r) => r.t, wins).toFixed(0)}s morti ${avg((r) => r.deaths).toFixed(1)} colpi presi ${avg((r) => r.hitsTaken).toFixed(0)} danno medio ${avg((r) => r.avgHit).toFixed(0)} (vita eroe ${avg((r) => r.heroHp).toFixed(0)}) boss vita ${rows[0].bossHp}\n`,
        );
      }
    }
  }
}, 900000);

// Rivincite: lo stesso boss ai gradi 0…5 (SIM=1 RIVINCITE=1). Colpi necessari = colpi dell'eroe andati a segno.
it.skipIf(!process.env.RIVINCITE)('rivincite', () => {
  const plans: [string, number, number][] = (process.env.BOSSES ?? 'boss-ratto:4:3,boss-golem:16:5,boss-ares:14:5').split(',').map((s) => { const [b, f, l] = s.split(':'); return [b, +f, +l]; });
  const teams = [['bruno', 'lia', 'nina'], ['tobia', 'selene', 'ada'], ['kaito', 'vesper', 'fiamma']];
  for (const [boss, fame, level] of plans) {
    for (let rank = 0; rank <= 5; rank++) {
      const rows = [];
      for (const team of teams) for (let s = 0; s < 3; s++) rows.push(bossFight(boss, team, level, fame + rank * 2, true, s * 17 + 3, rank));
      const wins = rows.filter((r) => r.win);
      const avg = (f: (r: (typeof rows)[0]) => number, rs = rows) => (rs.length ? rs.reduce((a, r) => a + f(r), 0) / rs.length : 0);
      process.stderr.write(`RIV ${boss.padEnd(14)} grado ${rank} fama ${fame + rank * 2} liv ${level} | vinte ${wins.length}/${rows.length} colpi necessari ${avg((r) => r.hitsDealt, wins).toFixed(0)} tempo ${avg((r) => r.t, wins).toFixed(0)}s morti ${avg((r) => r.deaths).toFixed(1)} colpi presi ${avg((r) => r.hitsTaken).toFixed(0)} boss vita ${rows[0].bossHp}\n`);
    }
  }
}, 900000);
