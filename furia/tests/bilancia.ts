// npx vite-node non serve: si lancia con vitest (BIL=1) — tabella delle vittorie fra IA di pari livello
import { it } from 'vitest';
import { Ai } from '../src/game/ai';
import { FIGHTERS } from '../src/game/fighters';
import { Fight } from '../src/game/fight';
it('tabella', () => {
  const w = FIGHTERS.map(() => 0), n = FIGHTERS.map(() => 0); let len = 0, c = 0;
  for (let a = 0; a < 11; a++) for (let b = 0; b < 11; b++) if (a !== b) for (let k = 0; k < 6; k++) {
    const F = new Fight({ chars: [FIGHTERS[a].id, FIGHTERS[b].id], arena: 'tempio', seed: k * 77 + a * 5 + b, need: 1, time: 75, armi: false, trappole: false, mods: {} });
    const A = new Ai(0, 0.7, k + a * 13 + 1), B = new Ai(1, 0.7, k * 3 + b * 7 + 2);
    let i = 0; while (F.s.phase !== 'fine' && i++ < 12000) F.step(A.think(F), B.think(F));
    n[a]++; n[b]++; if (F.s.wins[0]) w[a]++; else if (F.s.wins[1]) w[b]++; len += i; c++;
  }
  console.log('durata media s', (len / c / 60).toFixed(1)); console.log(FIGHTERS.map((f, i) => `${f.id} ${(w[i] / n[i] * 100).toFixed(0)}%`).join('  '));
}, 60000);
