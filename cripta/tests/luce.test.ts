import { describe, expect, it } from 'vitest';
import { darkGroundLuma, daylight, lightAt, newLightRig } from '../src/render/sky';

// Ora del gioco → momento del giorno, come in main.ts (tempo 240 = mezzogiorno, 840 = mezzanotte)
const phase = (tempo: number) => (tempo / 1200 + 0.3) % 1;

describe('luce del mondo aperto', () => {
  it('la notte più buia resta leggibile, con qualsiasi tempo', () => {
    const r = newLightRig();
    let worst = 1;
    let at = 0;
    // tutto il giorno a passi di 3 minuti di gioco, col meteo più cupo (temporale: dim 0,4)
    for (let i = 0; i < 480; i++) {
      for (const dim of [0, 0.1, 0.22, 0.4]) {
        const v = darkGroundLuma(lightAt(i / 480, r), dim);
        if (v < worst) {
          worst = v;
          at = i / 480;
        }
      }
    }
    // erba scura in ombra, notte fonda e temporale: almeno ~1/6 della luminosità (sRGB)
    expect(worst, `minimo ${worst.toFixed(3)} alle ${(at * 24).toFixed(1)}h`).toBeGreaterThan(0.16);
  });

  it('di notte il buio è blu, non nero', () => {
    const r = lightAt(phase(840));
    expect(r.moon).toBe(1);
    expect(r.lift.b).toBeGreaterThan(r.lift.r * 2);
    expect(r.key.b).toBeGreaterThan(r.key.r);
    expect(r.sky.b).toBeGreaterThan(r.sky.r);
  });

  it('mezzogiorno bianco, tramonto oro, ombre del giorno blu', () => {
    const noon = lightAt(phase(240));
    const dusk = lightAt(phase(552));
    expect(noon.moon).toBe(0);
    expect(noon.golden).toBeLessThan(0.05);
    expect(dusk.golden).toBeGreaterThan(0.4);
    // il sole del tramonto è molto più arancio di quello di mezzogiorno
    expect(dusk.key.r / dusk.key.b).toBeGreaterThan((noon.key.r / noon.key.b) * 2);
    // la luce del cielo (che riempie le ombre) è più blu del sole
    expect(noon.sky.b / noon.sky.r).toBeGreaterThan(noon.key.b / noon.key.r);
    // i raggi di luce sono più forti col sole basso
    expect(dusk.rays).toBeGreaterThan(noon.rays);
  });

  it('il sole va da est a ovest e la direzione cambia solo a piccoli passi', () => {
    const morning = lightAt(phase(60));
    const evening = lightAt(phase(500));
    expect(daylight(phase(60))).toBeGreaterThan(0.9);
    expect(morning.dir.x).toBeGreaterThan(0.2);
    expect(evening.dir.x).toBeLessThan(-0.2);
    // fra due fotogrammi vicini la direzione è identica (niente ombre che strisciano)
    const a = lightAt(0.5).dir.clone();
    const b = lightAt(0.5 + 0.0004).dir.clone();
    expect(a.equals(b)).toBe(true);
  });
});
