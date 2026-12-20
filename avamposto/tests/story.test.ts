import { describe, it, expect } from 'vitest';
import { Game } from '../src/game/game';
import { STORY } from '../src/game/story';
import { PLOTS, CORE } from '../src/world/map';
import { TILE } from '../src/world/defs';
import { newSurvivor } from '../src/game/stats';

const STATS = { FOR: 5, PER: 5, RES: 5, CAR: 5, INT: 5, AGI: 5, SOR: 5 };

function drain(g: Game, choice?: string) {
  for (let k = 0; k < 20; k++) {
    const evs = g.events.splice(0);
    if (!evs.length) return;
    for (const e of evs) if (e.t === 'dialog') { if (e.choice) e.onChoice?.(choice ?? e.choice.options[0].id); e.done?.(); }
  }
}
function tick(g: Game, sec: number, choice?: string) { for (let t = 0; t < sec * 20; t++) { g.update(0.05); drain(g, choice); } }
function goTo(g: Game, x: number, y: number, level: number) { g.player.x = x; g.player.y = y; g.player.level = level; }

function playStory(choiceOttavio: string, ending: string) {
  const g = new Game();
  g.newGame('T', { ...STATS }, { skin: '#c8946a', hair: '#333', hairStyle: 'short', gear: 'none', gearCol: '#000', shirt: '#555', pants: '#333' });
  drain(g);
  g.op.stock = { legno: 999, rottami: 999, metallo: 999, stoffa: 999, componenti: 999, medicine: 999, carburante: 999, acqua: 999, cibo: 999, bossoli: 999 };
  const log: string[] = [];
  let guard = 0;
  while (g.currentStep() && guard++ < 200) {
    const st = g.currentStep()!;
    if (st.id === 's8_libero') break;
    const before = g.step;
    log.push(st.id);
    const choice = st.id === 's5_ottavio' ? choiceOttavio : ending;
    switch (st.kind) {
      case 'interact': case 'multi': {
        const props = g.map.props.filter((p) => p.tag === st.target || (st.kind === 'multi' && p.tag?.startsWith(st.target!) && !p.state));
        expect(props.length, st.id).toBeGreaterThan(0);
        const pr = props[0];
        if (st.target === 'falo') { g.pd.pack.legno = 10; }
        goTo(g, (pr.x + pr.w / 2) * TILE, (pr.y + pr.h) * TILE + 6, pr.level);
        const it = g.propInteraction(pr);
        expect(it, st.id + ' interazione').toBeTruthy();
        g.doInteraction(it!);
        break;
      }
      case 'collect': g.pd.pack.legno = 20; g.checkStepPassive(); break;
      case 'build': {
        if (st.target === 'letto') { for (let j = -8; j < 8; j++) for (let i = -8; i < 8; i++) if (g.currentStep() === st && g.place('letto', CORE.x + i, CORE.y + j) === null) { /* fatto */ } }
        else { let n = 0; for (let j = -9; j < 9 && n < 8; j++) for (let i = -9; i < 9 && n < 8; i++) if (g.place('muro_legno', CORE.x + i, CORE.y + j) === null) n++; }
        break;
      }
      case 'goto': { const m = g.marker()!; expect(m, st.id).toBeTruthy(); goTo(g, m.x, m.y, 0); g.checkStepPassive(); break; }
      case 'talk': {
        tick(g, 0.5, choice);
        let a = g.actors.find((x) => (x.kind === st.target || x.survivor?.unique === st.target) && !x.dead);
        if (!a) { const m = g.marker(); expect(m, st.id + ' marker').toBeTruthy(); goTo(g, m!.x, m!.y + 20, m!.level); tick(g, 1, choice); a = g.actors.find((x) => (x.kind === st.target || x.survivor?.unique === st.target) && !x.dead); }
        expect(a, st.id + ' attore').toBeTruthy();
        // ripulisci i dintorni
        for (const z of g.actors) if (z.team === 'zombie' || z.team === 'hostile') { z.dead = true; z.deadT = 99; }
        goTo(g, a!.x, a!.y + 12, a!.level);
        if (a!.survivor) g.storyEvent('talk', st.target!); else g.talkNpc(a!);
        break;
      }
      case 'village': {
        const plot = PLOTS.find((p) => p.kinds.includes(st.target!) && !g.op.built[p.id] && !g.op.building.some((b) => b.plot === p.id))!;
        expect(plot, st.id).toBeTruthy();
        if (g.op.level < 4) g.op.level = 4;
        const err = g.startVillage(plot.id, st.target!);
        expect(err, st.id + ' ' + err).toBeNull();
        for (let i = 0; i < 400 && !g.op.built[plot.id]; i++) g.updateConstruction(0.5);
        drain(g, choice);
        break;
      }
      case 'recruit': { while (g.op.survivors.length < (st.n ?? 1)) g.recruit(newSurvivor(g.rng)); g.checkStepPassive(); break; }
      case 'kill': {
        const m = g.marker(); expect(m, st.id).toBeTruthy();
        goTo(g, m!.x, m!.y + 40, m!.level);
        tick(g, 1.5, choice);
        const a = g.actors.find((x) => x.kind === st.target && !x.dead);
        expect(a, st.id + ' boss').toBeTruthy();
        g.damage(a!, 99999, g.player);
        break;
      }
      case 'survive': {
        goTo(g, (CORE.x + 1) * TILE, (CORE.y + 3) * TILE, 0);
        g.hour = 16.9; tick(g, 2, choice);
        expect(g.op.raid, st.id + ' annuncio').toBeTruthy();
        g.hour = 21.95; tick(g, 2, choice);
        expect(g.op.raid?.active, st.id + ' attivo').toBe(true);
        for (const id of g.op.raid!.ids) { const a = g.actors.find((x) => x.id === id); if (a) g.damage(a, 99999, g.player); }
        tick(g, 1, choice);
        break;
      }
      case 'craft': { const err = g.craft('r_' + st.target); expect(err, st.id + ' ' + err).toBeNull(); break; }
      case 'level': g.checkLevel(); g.checkStepPassive(); break;
    }
    tick(g, 0.6, choice);
    drain(g, choice);
    if (g.step === before) {
      // seconda chance per step multipli
      if (st.kind === 'multi') continue;
      throw new Error(`Bloccato su ${st.id} (${st.kind} ${st.target}) dopo ${log.join(' > ')}`);
    }
  }
  return { g, log };
}

describe('storia completa', () => {
  it('perdona Ottavio e distruggi ECO', () => {
    const { g, log } = playStory('perdona', 'distruggi');
    expect(log.length).toBeGreaterThan(20);
    expect(g.ending).toBe('distruggi');
    expect(g.currentStep()?.id).toBe('s8_libero');
    expect(g.op.survivors.length).toBeGreaterThanOrEqual(3);
  });
  it('esilia Ottavio e controlla ECO', () => {
    const { g } = playStory('esilia', 'controlla');
    expect(g.ending).toBe('controlla');
    expect(g.op.survivors.some((s) => s.unique === 'ottavio')).toBe(false);
  });
});
void STORY;
