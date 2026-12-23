// si copia in _b.test.ts e si lancia con vitest: vittorie fra IA di pari livello, quanto si vedono le novità, durezza dei giganti
import { it } from 'vitest';
import { Ai } from '../src/game/ai';
import { ARENAS } from '../src/game/arenas';
import { BOSS } from '../src/game/boss';
import { FIGHTERS, type Chi } from '../src/game/fighters';
import { Fight } from '../src/game/fight';
it('b', () => {
  const C: Chi[] = FIGHTERS.flatMap((f) => [{ id: f.id, sk: 0, st: 0 as const }, { id: f.id, sk: 0, st: 1 as const }]);
  const w = C.map(() => 0), n = C.map(() => 0); let len = 0, tot = 0, zone = 0, fur = 0, fin = 0, sfin = 0, grab = 0, lib = 0, ogg = 0;
  for (let a = 0; a < C.length; a++) for (let b = 0; b < C.length; b++) if (a !== b) for (const sd of [1, 2]) {
    const F = new Fight({ squadre: [[C[a]], [C[b]]], arena: ARENAS[(a + b * 3 + sd) % 8].id, seed: a * 31 + b * 7 + sd * 101, need: 1, time: 90, armi: true, trappole: true, mods: {} }), A = new Ai(0, 0.7, a + sd * 9), B = new Ai(1, 0.7, b + 50 + sd);
    let i = 0; for (; i < 9000 && F.s.phase !== 'ko' && F.s.phase !== 'fine'; i++) for (const e of F.step(A.think(F), B.think(F))) { if (e.t === 'zona') zone++; if (e.t === 'furia') fur++; if (e.t === 'finisci') fin++; if (e.t === 'fin' && e.n === 9) sfin++; if (e.t === 'grab') grab++; if (e.t === 'libero') lib++; if (e.t === 'pick') ogg++; }
    len += i; tot++; n[a]++; n[b]++; if (F.s.win === 0) w[a]++; else if (F.s.win === 1) w[b]++; else { w[a] += .5; w[b] += .5; }
  }
  console.info('sec', (len / tot / 60 / 0.9).toFixed(1), 'per lotta: zone', (zone / tot).toFixed(2), 'furie', (fur / tot).toFixed(2), 'finisci', (fin / tot).toFixed(2), 'finali', (sfin / tot).toFixed(2), 'prese', (grab / tot).toFixed(2), 'liberi', (lib / tot).toFixed(2), 'raccolte', (ogg / tot).toFixed(2));
  console.info(C.map((c, i) => `${c.id}${c.st} ${Math.round((w[i] / n[i]) * 100)}`).join('  '));
  for (const b of BOSS) for (const L of [0.3, 0.6, 0.9]) { let v = 0, t = 0; for (let k = 0; k < 24; k++) { const F = new Fight({ squadre: [[C[(k * 5) % 32]], [C[(k * 7 + 3) % 32]]], boss: b.id, arena: b.arena, seed: k + 1, need: 1, time: 180, armi: false, trappole: false, mods: {} }), A = new Ai(0, L, k), B = new Ai(1, L, k + 9); let i = 0; for (; i < 20000 && F.s.phase !== 'ko'; i++) F.step(A.think(F), B.think(F)); t += i; if (F.s.win === 0) v++; } console.info(b.id, L, 'vinte', v, '/24', Math.round(t / 24 / 54), 's'); }
}, 200000);
