import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { animateRig, type Rig, type AttackStyle } from '../src/render/models';
import { swing, recoilCurve, backOut } from '../src/render/motion';

// Un modello minimo con tutte le parti che animateRig muove.
function fakeRig(style: AttackStyle): Rig {
  const g = () => new THREE.Group();
  const body = g();
  return { root: g(), body, legL: g(), legR: g(), armL: g(), armR: g(), head: g(), jaw: g(), sway: [g(), g()], mats: [], height: 1, hover: 0, kind: 'umano', style };
}

const STYLES: AttackStyle[] = ['fendente', 'affondo', 'tiro', 'incanto', 'schianto', 'morso', 'artiglio'];

describe('movimento naturale', () => {
  it('il colpo ha anticipazione, poi scatta più in fretta di come torna', () => {
    expect(swing(0.1).antic).toBeGreaterThan(0);
    expect(swing(0.1).atk).toBe(0);
    // metà del colpo arriva subito dopo la carica; il ritorno dura molto di più
    const rise = [...Array(100).keys()].map((i) => i / 100).find((p) => swing(p).atk >= 0.5)!;
    const fall = [...Array(100).keys()].map((i) => i / 100).find((p) => p > 0.45 && swing(p).atk <= 0.5)!;
    expect(rise - 0.22).toBeLessThan(fall - rise);
    expect(swing(1).atk).toBe(0);
  });

  it('le curve partono e arrivano dove devono, il contraccolpo rimbalza oltre il riposo', () => {
    expect(backOut(0)).toBeCloseTo(0);
    expect(backOut(1)).toBeCloseTo(1);
    expect(Math.max(...[...Array(50).keys()].map((i) => backOut(i / 50)))).toBeGreaterThan(1);
    expect(recoilCurve(0)).toBeCloseTo(1);
    expect(Math.min(...[...Array(50).keys()].map((i) => recoilCurve(i / 50)))).toBeLessThan(0);
    expect(recoilCurve(1)).toBeCloseTo(0);
  });

  for (const style of STYLES) {
    for (const combo of [1, 2, 3]) {
      it(`${style} (colpo ${combo}): nessuno scatto tra un fotogramma e l'altro, volume conservato`, () => {
        const rig = fakeRig(style);
        const dt = 1 / 60;
        let prev: number[] | null = null;
        for (let i = 0; i <= 40; i++) {
          const t = 5 + i * dt;
          animateRig(rig, t, false, i * dt, 9, 1, 0, combo);
          const pose = [rig.armR!.rotation.x, rig.armL!.rotation.x, rig.body.rotation.x, rig.body.position.z, rig.body.scale.y];
          if (prev) for (let j = 0; j < pose.length; j++) {
            // il giro completo del colpo finale ruota il corpo su Y, qui guardiamo solo braccia e busto
            // un colpo vero è veloce (fino a ~70° a fotogramma), ma senza pose che saltano
            expect(Math.abs(pose[j] - prev[j]), `parte ${j} al fotogramma ${i}`).toBeLessThan(1.2);
          }
          prev = pose;
          const s = rig.body.scale;
          expect(s.x * s.y * s.z).toBeGreaterThan(0.95);
          expect(s.x * s.y * s.z).toBeLessThan(1.06);
        }
      });
    }
  }

  it('il mantello arriva in ritardo e oltrepassa la posa (follow-through)', () => {
    const rig = fakeRig('fendente');
    const cape = () => (rig.body.userData as { cape: number }).cape;
    const vals: number[] = [];
    // fermo, poi cammina, poi si ferma di nuovo
    for (let i = 0; i <= 90; i++) {
      animateRig(rig, 5 + i / 60, i >= 10 && i < 50, 9, 9, 1, 0, 1);
      vals.push(cape());
    }
    expect(vals[9]).toBeCloseTo(0);
    // appena parte, il mantello non scatta subito in posizione
    expect(vals[11]).toBeLessThan(0.32 * 0.5);
    // supera la posa di marcia prima di assestarsi
    expect(Math.max(...vals.slice(10, 50))).toBeGreaterThan(0.33);
    // quando l'eroe si ferma, oscilla oltre lo zero prima di posarsi
    expect(Math.min(...vals.slice(50))).toBeLessThan(-0.02);
  });
});
