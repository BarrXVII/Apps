import { describe, expect, it } from 'vitest';
import { Ai } from '../src/game/ai';
import { ARENAS, WALL, type ArenaId } from '../src/game/arenas';
import { ABILITY, FIGHTERS, type FighterId } from '../src/game/fighters';
import { Fight, IN, cloneState, type Ev, type Opts } from '../src/game/fight';
import { MOVES } from '../src/game/moves';
import { CLIPS, STANCE, sample } from '../src/anim/poses';
import { solve } from '../src/anim/rig';

const mk = (a: FighterId, b: FighterId, o: Partial<Opts> = {}) => new Fight({ chars: [a, b], arena: 'tempio', seed: 5, need: 2, time: 75, armi: false, trappole: false, mods: {}, ...o });
const start = (F: Fight) => { while (F.s.phase !== 'lotta') F.step(0, 0); };
const near = (F: Fight, d = 90) => { F.s.f[0].x = -d / 2; F.s.f[1].x = d / 2; };
const run = (F: Fight, n: number, a: number | ((i: number) => number) = 0, b = 0) => { const ev: Ev[] = []; for (let i = 0; i < n; i++) ev.push(...F.step(typeof a === 'number' ? a : a(i), b)); return ev; };

describe('pose', () => {
  it('ogni mossa di ogni personaggio dà articolazioni valide, coi piedi non sotto terra in guardia', () => {
    for (const d of FIGHTERS) for (const c of Object.keys(CLIPS) as (keyof typeof CLIPS)[]) for (let t = 0; t <= CLIPS[c].len; t += 2) {
      const j = solve(sample(c, d.style, t), d.build);
      for (const k of ['hip', 'head', 'haN', 'haF', 'anN', 'anF', 'knN'] as const) expect(Number.isFinite(j[k].x + j[k].y), `${d.id} ${c} ${t} ${k}`).toBe(true);
    }
    for (const d of FIGHTERS) expect(Math.abs(solve(STANCE[d.style], d.build).anN.y + 7)).toBeLessThan(9);
  });
});

describe('combattimento', () => {
  it('sedici personaggi, tutti con due abilità, combo e suprema diverse', () => {
    expect(FIGHTERS.length).toBe(16);
    expect(new Set(FIGHTERS.flatMap((f) => [f.s1, f.s2])).size).toBe(FIGHTERS.length * 2);
    expect(new Set(FIGHTERS.map((f) => [...f.p, ...f.k].join())).size).toBe(FIGHTERS.length);
  });
  it('ogni mossa a terra raggiunge un avversario vicino', () => {
    for (const d of FIGHTERS) for (const [bits, name] of [[IN.P, 'p'], [IN.K, 'k'], [IN.P | IN.D, 'dp'], [IN.K | IN.D, 'dk']] as const) {
      const F = mk(d.id, 'kael'); start(F); near(F);
      const ev = run(F, 40, (i) => (i < 3 ? bits : 0));
      expect(ev.some((e) => e.t === 'hit' && e.who === 1), `${d.id} ${name}`).toBe(true);
    }
  });
  it('ogni abilità fa qualcosa di utile', () => {
    for (const d of FIGHTERS) for (const down of [false, true]) {
      const ab = down ? d.s2 : d.s1;
      if (ab === 'pietra' || ab === 'iai') continue;
      const F = mk(d.id, 'kael'); start(F); near(F, ab === 'presa' || ab === 'mantra' || ab === 'fenice' || ab === 'miraggio' || ab === 'assolo' || ab === 'riavvolgi' ? 85 : 170); F.s.f[0].en = 100;
      const hp = F.s.f[1].hp;
      run(F, 190, (i) => (i < 3 ? IN.S | (down ? IN.D : 0) : 0));
      expect(F.s.f[1].hp, `${d.id} ${ab}`).toBeLessThan(hp - 15);
      expect(F.s.f[0].en).toBeLessThan(100 - ABILITY[ab].cost + 30);
    }
  });
  it('Iaido risponde al colpo, Pelle di Pietra tiene duro', () => {
    let F = mk('kenji', 'kael'); start(F); near(F); F.s.f[0].en = 50;
    let ev = run(F, 45, (i) => (i < 3 ? IN.S | IN.D : 0), IN.P);
    expect(ev.some((e) => e.t === 'cast' && e.ab === 'iai' && e.n === 2)).toBe(true);
    expect(F.s.f[1].hp).toBeLessThan(900);
    F = mk('boro', 'kael'); start(F); F.s.f[0].en = 50;
    run(F, 60, (i) => (i < 3 ? IN.S | IN.D : 0)); near(F);
    ev = run(F, 14, 0, IN.P);
    expect(ev.some((e) => e.t === 'armor')).toBe(true); expect(F.s.f[0].st).toBe('idle');
  });
  it('ogni suprema colpisce, finisce e lascia tutti liberi; parata fa meno male', () => {
    for (const d of FIGHTERS) {
      const res = [0, IN.G].map((g) => {
        const F = mk(d.id, 'boro'); start(F); near(F, 220); F.s.f[0].en = 100;
        run(F, 12, 0, g);
        const ev = run(F, 460, (i) => (i < 3 ? IN.X : 0), g);
        expect(ev.some((e) => e.t === 'superend'), d.id).toBe(true);
        expect(F.s.sup).toBeNull();
        for (const f of F.s.f) expect(['idle', 'guard', 'vince'], `${d.id} ${f.st}`).toContain(f.st);
        return F.maxHp(1) - F.s.f[1].hp;
      });
      expect(res[0], d.id).toBeGreaterThan(220); expect(res[0]).toBeLessThan(520);
      expect(res[1]).toBeLessThan(res[0] * 0.6);
    }
  });
  it('parata, parata perfetta e colpi bassi', () => {
    let F = mk('kael', 'boro'); start(F); near(F); run(F, 20, 0, IN.G);
    let ev = run(F, 20, IN.P, IN.G);
    expect(ev.some((e) => e.t === 'block')).toBe(true); expect(F.s.f[1].hp).toBe(F.maxHp(1));
    F = mk('kael', 'boro'); start(F); near(F); run(F, 6, IN.P);
    ev = run(F, 14, 0, IN.G);
    expect(ev.some((e) => e.t === 'parry')).toBe(true); expect(F.s.f[0].st).toBe('stord');
    F = mk('kael', 'boro'); start(F); near(F); run(F, 20, 0, IN.G);
    ev = run(F, 24, IN.K | IN.D, IN.G);
    expect(ev.some((e) => e.t === 'hit')).toBe(true);
  });
  it('la combo di tre colpi si concatena e chiude con lo sbalzo', () => {
    for (const d of FIGHTERS) {
      const F = mk(d.id, 'kael'); start(F); near(F, 80);
      run(F, 110, (i) => (i % 6 < 2 ? IN.P : 0));
      expect(F.s.f[0].best, d.id).toBeGreaterThanOrEqual(3);
    }
  });
  it('modificatori, allenamento e vita di partenza', () => {
    const F = mk('kael', 'nyx', { training: true }); start(F); near(F);
    for (let i = 0; i < 3000; i++) F.step(i % 6 < 2 ? IN.P : 0, 0);
    expect(F.s.phase).toBe('lotta');
    expect(mk('kael', 'nyx', { hp0: 300 }).s.f[0].hp).toBe(300);
  });
});

describe('partite intere', () => {
  it('su ogni arena, con armi e trappole, arrivano in fondo senza numeri rotti', () => {
    ARENAS.forEach((a, n) => {
      const c0 = FIGHTERS[n].id, c1 = FIGHTERS[(n + 4) % 11].id;
      const F = mk(c0, c1, { arena: a.id as ArenaId, armi: true, trappole: true, seed: 31 + n });
      const A = new Ai(0, 0.7, n + 1), B = new Ai(1, 0.7, n + 9);
      let i = 0;
      for (; i < 60 * 60 * 9 && F.s.phase !== 'fine'; i++) {
        F.step(A.think(F), B.think(F));
        for (const f of F.s.f) { if (!Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp) || (Math.abs(f.x) > WALL && !F.s.tr) || f.y > 0.01 || f.y < -900) throw new Error(`${a.id} ${f.st} ${f.x} ${f.y}`); }
      }
      expect(F.s.phase, a.id).toBe('fine');
    });
  });
  it('stessi tasti, stessa partita; e lo stato copiato riparte uguale', () => {
    const go = () => { const F = mk('volt', 'mirta', { armi: true, trappole: true, arena: 'vulcano' }); const A = new Ai(0, 0.8, 3), B = new Ai(1, 0.5, 4); const log: number[][] = []; for (let i = 0; i < 2500; i++) { const k = [A.think(F), B.think(F)]; log.push(k); F.step(k[0], k[1]); } return { F, log }; };
    const x = go();
    const F = mk('volt', 'mirta', { armi: true, trappole: true, arena: 'vulcano' });
    x.log.forEach(([a, b], i) => { if (i % 200 === 0) F.s = JSON.parse(JSON.stringify(cloneState(F.s))); F.step(a, b); });
    expect(F.s).toEqual(x.F.s);
  });
  it('gli arti delle mosse esistono', () => { for (const m of Object.values(MOVES)) expect(m.a[1]).toBeLessThan(CLIPS[m.clip].len); });
});
