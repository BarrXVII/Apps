import { describe, expect, it } from 'vitest';
import { CLIPS, KEYS, sample, type ClipId } from '../src/anim/poses';
import { haGesto } from '../src/anim/gesti';
import { solve } from '../src/anim/rig';
import { FIGHTERS } from '../src/game/fighters';
import { MOVES } from '../src/game/moves';

const CLIP = (Object.keys(CLIPS) as ClipId[]).filter(haGesto);
describe('gesti personali', () => {
  it('stessa guardia e stesso colpo: ogni lottatore lo fa con un corpo diverso', () => {
    const uguali: string[] = [];
    for (const id of Object.values(MOVES).map((m) => m.clip)) for (let a = 0; a < FIGHTERS.length; a++) for (let b = a + 1; b < FIGHTERS.length; b++) {
      let d = 0; for (let t = 1; t < CLIPS[id].len; t += 2) { const p = sample(id, 'striker', t, FIGHTERS[a].id), q = sample(id, 'striker', t, FIGHTERS[b].id); d = Math.max(d, Math.abs(p.lean - q.lean) + Math.abs(p.head - q.head) + Math.abs(p.aN - q.aN) + Math.abs(p.aF - q.aF) + 60 * Math.abs(p.tw - q.tw)); }
      if (d < 40) uguali.push(`${id} ${FIGHTERS[a].id} ${FIGHTERS[b].id}`);
    }
    expect(uguali).toEqual([]);
  });
  it('le pose sono sempre numeri buoni, e chi combatte in piedi non sprofonda', () => {
    const male: string[] = [];
    for (const f of FIGHTERS) for (const id of CLIP) for (let t = 0; t <= CLIPS[id].len; t++) {
      const p = sample(id, f.style, t, f.id), j = solve(p, f.build);
      if (KEYS.some((k) => !Number.isFinite(p[k])) || (Math.abs(p.rot) < 5 && Math.max(j.head.y, j.chest.y, j.haN.y, j.haF.y) > 16)) { male.push(`${f.id} ${id} ${t}`); break; }
    }
    expect(male).toEqual([]);
  });
  it('anche le tecniche di uno stesso lottatore si caricano in modi diversi', () => {
    for (const f of FIGHTERS) for (const [a, b] of [['lancio', 'scaglia'], ['scaglia', 'pugnodrago'], ['lancio', 'terremoto'], ['artiglio', 'scaglia']] as [ClipId, ClipId][]) { const p = sample(a, f.style, 14, f.id), q = sample(b, f.style, 14, f.id); expect(Math.abs(p.aN - q.aN) + Math.abs(p.aF - q.aF) + Math.abs(p.lean - q.lean), `${f.id} ${a} ${b}`).toBeGreaterThan(30); }
  });
  it('alla fine si torna alla guardia', () => {
    for (const f of FIGHTERS) for (const m of Object.values(MOVES)) { if (m.clip.startsWith('air')) continue; const p = sample(m.clip, f.style, 99, f.id), g = sample('jab', f.style, 0, f.id); for (const k of ['lean', 'hy', 'aN', 'aF', 'tw'] as const) expect(p[k], `${f.id} ${m.clip} ${k}`).toBeCloseTo(g[k]); }
  });
});
