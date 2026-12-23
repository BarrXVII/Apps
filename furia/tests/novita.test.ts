import { Guida } from '../src/game/tutorial';
import { sample } from '../src/anim/poses';
import { describe, expect, it } from 'vitest';
import { Ai } from '../src/game/ai';
import { ARENAS, WALL } from '../src/game/arenas';
import { BOSS } from '../src/game/boss';
import { ABILITY, FIGHTERS, FINALI, SUPERS, chiBuono, creatoBuono, defDi, pulito, type Chi, type Creato, type FighterId } from '../src/game/fighters';
import { Fight, IN, cloneState, type Ev, type Opts } from '../src/game/fight';
import { MOVES } from '../src/game/moves';

const base = { arena: 'tempio', seed: 5, need: 1, time: 90, armi: false, trappole: false, mods: {} } as const;
const mk = (a: FighterId, b: FighterId, o: Partial<Opts> = {}) => new Fight({ chars: [a, b], ...base, ...o });
const start = (F: Fight) => { while (F.s.phase !== 'lotta') F.step(0, 0); };
const near = (F: Fight, d = 80) => { F.s.f[0].x = -d / 2; F.s.f[1].x = d / 2; };
type K = number | ((i: number) => number);
const run = (F: Fight, n: number, a: K = 0, b: K = 0) => { const ev: Ev[] = []; const k = (v: K, i: number) => (typeof v === 'number' ? v : v(i)); for (let i = 0; i < n; i++) ev.push(...F.step(k(a, i), k(b, i))); return ev; };
const tocca = (n: number) => (i: number) => (i < 2 ? n : 0);
const creato: Creato = { n: 'Prova', c: 'boro', tinte: Array(7).fill('#aa3344'), g: 'onda', p: 'kenji', k: 'volt', s1: 'lupo', s2: 'iai', sup: 'marea', l: 'alto' };

describe('prese', () => {
  it('tutti afferrano chi para; chi preme pugno in tempo si libera; chi salta la evita', () => {
    for (const d of FIGHTERS) {
      const F = mk(d.id, 'kael'); start(F); near(F); run(F, 12, 0, IN.G);
      const ev = run(F, 90, tocca(IN.G | IN.P), IN.G);
      expect(ev.some((e) => e.t === 'lancio'), d.id).toBe(true); expect(F.s.f[1].hp, d.id).toBeLessThan(940);
    }
    let F = mk('kael', 'boro'); start(F); near(F); let h = F.s.f[1].hp;
    let ev = run(F, 80, tocca(IN.G | IN.P), (i) => (i % 5 === 4 ? IN.P : IN.G));
    expect(ev.some((e) => e.t === 'libero')).toBe(true); expect(F.s.f[1].hp).toBe(h);
    F = mk('kael', 'boro'); start(F); near(F); h = F.s.f[1].hp;
    ev = run(F, 60, tocca(IN.G | IN.P), IN.U); expect(ev.some((e) => e.t === 'grab')).toBe(false); expect(F.s.f[1].hp).toBe(h);
  });
});
describe('squadre e aiuti', () => {
  const sq = (): [Chi[], Chi[]] => [[{ id: 'kael', sk: 0 }, { id: 'zaira', sk: 0 }], [{ id: 'ora', sk: 0, st: 1 }, { id: 'boro', sk: 0 }]];
  it('cambio a comando, entrata dopo un ko, fine solo quando cadono tutti', () => {
    const F = new Fight({ ...base, squadre: sq(), finali: false }); start(F);
    let ev = run(F, 60, tocca(IN.A)); expect(ev.some((e) => e.t === 'cambio')).toBe(true); expect(F.def(0).id).toBe('zaira');
    F.s.f[0].fuU = F.s.f[1].fuU = 3; F.s.f[1].hp = 5; run(F, 40);
    near(F); ev = run(F, 200, tocca(IN.P)); expect(ev.some((e) => e.t === 'fuori')).toBe(true); expect(F.s.phase).toBe('lotta'); expect(F.def(1).id).toBe('boro');
    run(F, 60); near(F); F.s.f[1].hp = 5; F.s.f[1].inv = 0; ev = run(F, 60, tocca(IN.P)); expect(ev.some((e) => e.t === 'ko')).toBe(true); expect(F.s.win).toBe(0);
  });
  it('l’aiuto entra, colpisce una volta e poi va atteso', () => {
    const F = mk('kael', 'boro', { aiuti: [{ id: 'nyx', sk: 0 }, null] }); start(F); near(F, 260); const h = F.s.f[1].hp;
    const ev = run(F, 120, tocca(IN.A)); expect(ev.filter((e) => e.t === 'hit').length).toBe(1); expect(F.s.f[1].hp).toBeLessThan(h - 50); expect(F.s.e.length).toBe(0);
    expect(run(F, 30, tocca(IN.A)).some((e) => e.t === 'ent')).toBe(false);
  });
});
describe('furia, finali, oggetti, pareti', () => {
  it('la furia parte una volta sola con poca vita', () => {
    const F = mk('kael', 'boro'); start(F); near(F, 400); F.s.f[0].hp = 120; let ev = run(F, 60);
    expect(ev.filter((e) => e.t === 'furia').length).toBe(1); expect(F.s.f[0].fuT).toBeGreaterThan(200); ev = run(F, 700); expect(ev.some((e) => e.t === 'furia')).toBe(false); expect(F.s.f[0].fuT).toBe(0);
  });
  it('ogni finale va in scena e chiude la lotta; senza comando l’altro cade da solo', () => {
    for (const d of FIGHTERS) for (const fa of [true, false]) {
      const F = mk(d.id, 'boro'); start(F); near(F); F.s.f[1].hp = 3; F.s.f[1].fuU = 1;
      let ev = run(F, 30, tocca(IN.K)); expect(ev.some((e) => e.t === 'finisci'), d.id).toBe(true); expect(F.s.phase).toBe('lotta');
      ev = run(F, 420, (i) => (fa && i > 60 && i < 63 ? IN.S : 0)); expect(ev.some((e) => e.t === 'ko'), d.id).toBe(true); expect(ev.filter((e) => e.t === 'fin' && e.n === 9).length, d.id).toBe(fa ? 1 : 0);
      run(F, 200); expect(F.s.phase, d.id).toBe('fine'); expect(F.s.win).toBe(0); expect(F.s.f[0].y).toBe(0);
    }
    expect(new Set(Object.values(FINALI).map((f) => f.nome)).size).toBe(FIGHTERS.length); expect(Object.keys(SUPERS).length).toBe(FIGHTERS.length);
  });
  it('cassa raccolta e lanciata, lampione usato come arma', () => {
    for (const id of ['boro', 'kenji'] as const) {
      const F = mk(id, 'kael', { armi: true }); start(F); const c = F.s.e.find((e) => e.wk === 'cassa')!; F.s.f[0].x = c.x; F.s.f[1].x = c.x + 330;
      run(F, 30, tocca(IN.P)); expect(F.s.f[0].wk).toBe('cassa'); const h = F.s.f[1].hp; run(F, 70, tocca(IN.P)); expect(F.s.f[1].hp).toBeLessThan(h - 60); expect(F.s.f[0].wk).toBe(id === 'kenji' ? 'katana' : '');
      const p = F.s.e.find((e) => e.wk === 'palo')!; run(F, 60); F.s.f[0].x = p.x; F.s.f[1].x = p.x - 300; run(F, 30, tocca(IN.P)); expect(F.s.f[0].wk).toBe('palo');
    }
  });
  it('due schianti sulla stessa parete la sfondano e si continua di là, su ogni arena', () => {
    for (const a of ARENAS) {
      const F = mk('toro', 'nyx', { arena: a.id }); start(F); const ev: Ev[] = [];
      for (let k = 0; k < 2; k++) { F.s.f[0].x = 470; F.s.f[1].x = 552; F.s.f[0].en = 100; F.s.f[1].inv = 0; F.s.f[0].y = F.s.f[1].y = 0; ev.push(...run(F, 150, tocca(IN.S | IN.D))); }
      expect(ev.some((e) => e.t === 'crepa'), a.id).toBe(true); expect(ev.some((e) => e.t === 'zona'), a.id).toBe(true); expect(F.s.zona).toBe(1); expect(F.s.tr).toBeNull(); expect(F.s.phase).toBe('lotta');
    }
  });
});
describe('stili e lottatori creati', () => {
  it('il secondo stile cambia mosse e una tecnica, e ogni tecnica fa danno', () => {
    for (const d of FIGHTERS) {
      const x = defDi({ id: d.id, sk: 0, st: 1 }), y = defDi({ id: d.id, sk: 0 });
      expect([...x.p, ...x.k].join(), d.id).not.toBe([...y.p, ...y.k].join()); expect(x.style).not.toBe(y.style); expect(new Set([x.s1, x.s2, y.s1, y.s2]).size, d.id).toBe(3); expect(Object.keys(x.nomi!)).toHaveLength(1); expect([x.s1, x.s2]).toContain(Object.keys(x.nomi!)[0]);
      for (const down of [false, true]) { const ab = down ? x.s2 : x.s1; if (ab === 'pietra' || ab === 'iai') continue; const F = new Fight({ ...base, squadre: [[{ id: d.id, sk: 0, st: 1 }], [{ id: 'kael', sk: 0 }]] }); start(F); near(F, ['presa', 'mantra', 'fenice', 'raffica', 'muro', 'miraggio', 'assolo'].includes(ab) ? 85 : 170); F.s.f[0].en = 100; const h = F.s.f[1].hp; run(F, 190, tocca(IN.S | (down ? IN.D : 0))); expect(F.s.f[1].hp, `${d.id} ${ab}`).toBeLessThan(h - 15); }
    }
  });
  it('un lottatore creato è valido, si rifiuta quello rotto e il nome non può contenere codice', () => {
    expect(creatoBuono(creato)).toEqual(creato); for (const g of [{ ...creato, s1: 'getta' }, { ...creato, tinte: ['red'] }, { ...creato, p: 'x' }, { ...creato, s2: 'lupo' }, null, 3]) expect(creatoBuono(g)).toBeUndefined();
    expect(pulito('<img src=x>"\'', 20)).toBe('img srcx’'); expect(chiBuono({ id: 'boro', sk: 9, cr: creato })).toEqual({ id: 'boro', sk: 0, st: 0, cr: creato }); expect(chiBuono({ id: 'kael', sk: 0, cr: creato })).toBeNull();
    const F = new Fight({ ...base, squadre: [[{ id: 'boro', sk: 0, cr: creato }], [{ id: 'kael', sk: 0 }]] }); start(F); near(F, 220); F.s.f[0].en = 100; expect(run(F, 420, tocca(IN.X)).some((e) => e.t === 'superend')).toBe(true);
  });
  it('tutte le tecniche sono di qualcuno e hanno un nome', () => { for (const a of Object.keys(ABILITY)) if (a !== 'getta') expect(FIGHTERS.some((f) => [0, 1].some((st) => { const d = defDi({ id: f.id, sk: 0, st: st as 0 | 1 }); return d.s1 === a || d.s2 === a; })), a).toBe(true); for (const f of FIGHTERS) for (const m of [...f.p, ...f.k]) expect(MOVES[m]).toBeTruthy(); });
});
describe('giganti', () => {
  it('si battono, si può perdere, e i numeri restano sani', () => {
    for (const b of BOSS) for (const [L, seed] of [[0.9, 3], [0.05, 8]] as const) {
      const F = new Fight({ ...base, arena: b.arena, chars: ['kael', 'boro'], boss: b.id, time: 240, seed }); const A = new Ai(0, L, 2), B = new Ai(1, L, 3); let i = 0;
      for (; i < 60 * 300 && F.s.phase !== 'fine'; i++) { F.step(A.think(F), L < 0.5 && i % 3 ? 0 : B.think(F)); for (const f of F.s.f) if (!Number.isFinite(f.x + f.y + f.hp) || f.x > 300 || Math.abs(f.x) > WALL) throw new Error(`${b.id} ${f.st} ${f.x}`); }
      expect(F.s.phase, b.id).toBe('fine'); console.info(b.id, L, 'vince', F.s.win, 'secondi', Math.round(i / 60), 'boss', Math.round(F.s.b!.hp), F.s.f.map((f) => Math.round(f.hp)));
    }
  });
});
describe('ripetibile', () => {
  it('squadre, aiuti, giganti, creati e zone: stato copiato e stessi tasti danno la stessa lotta', () => {
    const casi: Partial<Opts>[] = [
      { squadre: [[{ id: 'zaira', sk: 0 }, { id: 'fosco', sk: 0, st: 1 }], [{ id: 'sahir', sk: 0 }, { id: 'boro', sk: 0, cr: creato }]], armi: true, trappole: true, arena: 'tetti' },
      { squadre: [[{ id: 'dissa', sk: 0 }], [{ id: 'ora', sk: 0 }]], aiuti: [{ id: 'toro', sk: 0 }, { id: 'vesna', sk: 0 }], armi: true, trappole: true, arena: 'vulcano', need: 2 },
      { squadre: [[{ id: 'marea', sk: 0 }], [{ id: 'kenji', sk: 0, st: 1 }]], boss: 'regina', arena: 'ghiaccio' },
    ];
    for (const c of casi) {
      const o: Opts = { ...base, ...c }, F = new Fight(o), G = new Fight(o), A = new Ai(0, 0.8, 3), B = new Ai(1, 0.7, 4);
      for (let i = 0; i < 7000; i++) { const a = A.think(F), b = B.think(F); F.step(a, b); if (i % 150 === 0) G.s = JSON.parse(JSON.stringify(cloneState(G.s))); G.step(a, b); }
      expect(G.s).toEqual(F.s);
    }
  });
});

describe('animazioni personali', () => {
  it('colpito, sopra e urlo sono diversi per ogni lottatore, a parità di corpo', () => {
    for (const [c, t] of [['hitAlto', 8], ['hitGiro', 8], ['hitBasso', 8], ['hitForte', 10], ['sopra', 26], ['urlo', 30]] as const) {
      const viste = new Set(FIGHTERS.map((f) => JSON.stringify(sample(c, 'striker', t, f.id)))); expect(viste.size, c).toBe(FIGHTERS.length);
    }
  });
});
describe('fine di una lotta', () => {
  it('la suprema premuta appena appare FINISCILO parte lo stesso', () => {
    const F = new Fight({ squadre: [[{ id: 'kael', sk: 0 }], [{ id: 'boro', sk: 0 }]], arena: 'tempio', seed: 4, need: 1, time: 90, armi: false, trappole: false, mods: {} });
    for (let i = 0; i < 600 && F.s.phase !== 'lotta'; i++) F.step(0, 0);
    const [a, b] = F.s.f; a.x = -45; b.x = 45; b.hp = 2; b.fuU = 3; F.step(IN.P, 0); for (let i = 0; i < 60 && !F.s.fin; i++) F.step(0, 0);
    expect(F.s.fin).toBeTruthy(); F.step(IN.X, 0); let go = false; for (let i = 0; i < 120 && !go; i++) { F.step(0, 0); go = !!F.s.fin?.go; } expect(go).toBe(true);
  });
});
describe('tutorial', () => {
  it('ogni lezione si può finire: nella contromossa il manichino afferra davvero', () => {
    for (const d of FIGHTERS) {
      const F = mk('kael', d.id, { training: true }), G = new Guida(false, () => {}); G.i = 5; start(F);
      for (let i = 0; i < 1500 && G.i === 5; i++) { const ev = F.step(F.s.f[0].st === 'tenuto' && i % 4 < 2 ? IN.P : 0, G.tasti(F)); G.passo(ev, F); }
      expect(G.i, d.id).toBe(6);
    }
  });
});
describe('tutorial intero', () => {
  it('si completa dalla prima all’ultima lezione', () => {
    const F = mk('kael', 'boro', { training: true, chars: undefined, squadre: [[{ id: 'kael', sk: 0 }], [{ id: 'boro', sk: 1 }]], aiuti: [{ id: 'zaira', sk: 0 }, null] }); let fatto = false; const G = new Guida(false, () => { fatto = true; }); start(F);
    for (let i = 0; i < 12000 && !fatto; i++) {
      const [a, b] = F.s.f, d = Math.abs(a.x - b.x), v = b.x > a.x ? IN.R : IN.L, t = i % 40 < 3, vic = d > 105 ? v : 0;
      const k = [i % 100 < 50 ? IN.R : IN.L, vic || (i % 16 < 3 ? IN.P : 0), vic || (i % 24 < 3 ? IN.K : 0), IN.G, vic || (t ? IN.G | IN.P : 0), a.st === 'tenuto' && i % 4 < 2 ? IN.P : 0, t ? IN.S : 0, t ? IN.A : 0, vic || (t ? IN.X : 0)][G.i];
      const ev = F.step(k, G.tasti(F)); if (F.o.training) { if (a.en < 100) a.en++; b.hp = Math.max(b.hp, 500); } G.passo(ev, F);
    }
    expect(G.i).toBe(8); expect(fatto).toBe(true);
  });
});
