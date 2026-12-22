import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Fendenti } from '../src/render/fendente';
import { MOSSE, mosseDi } from '../src/render/mosse';
import { HEROES } from '../src/game/heroes';
import { canale, mossa, mossaInCorso, passoAttore, recita, sobbalzo } from '../src/render/recita';
import type { Rig } from '../src/render/models';

describe('mosse base', () => {
  it('ogni eroe ha tre colpi, col contatto entro un decimo di secondo', () => {
    for (const h of HEROES) {
      const m = MOSSE[h.id];
      expect(m, h.id).toBeTruthy();
      expect(new Set(m.map((x) => x.nome)).size).toBe(3);
      for (const x of m) expect(x.contatto, x.nome).toBeLessThanOrEqual(0.1);
    }
    const nomi = HEROES.flatMap((h) => MOSSE[h.id].map((m) => m.nome));
    expect(new Set(nomi).size).toBe(nomi.length);
  });
  it('un arma trovata di altro tipo cambia le mosse', () => {
    expect(mosseDi('bruno', 'martello', 'katana')).toBe(MOSSE.kaito);
    expect(mosseDi('elios', 'arco', 'arco')).toBe(MOSSE.elios);
  });
});

describe('recita', () => {
  const m = mossa('prova', { contatto: 0.05, fine: 0.3, chiavi: [[0.02, { giro: 1 }], [0.05, { giro: -0.5 }], [0.3, { giro: 0 }]] });
  it('passa dalla posa di contatto e poi si spegne', () => {
    const rig = {} as Rig;
    recita(rig, m);
    for (let i = 0; i < 5; i++) passoAttore(rig, 0.01, false);
    expect(canale(rig.att!, 'giro')).toBeCloseTo(-0.5, 1);
    for (let i = 0; i < 300; i++) passoAttore(rig, 0.02, true);
    expect(mossaInCorso(rig)).toBeFalsy();
  });
  it('il sobbalzo torna a zero', () => {
    const rig = {} as Rig;
    (rig as { root: THREE.Object3D }).root = new THREE.Object3D();
    sobbalzo(rig, 1, 0, 1);
    passoAttore(rig, 0.03, true);
    expect(Math.abs(rig.att!.px) + Math.abs(rig.att!.pz)).toBeGreaterThan(0);
    for (let i = 0; i < 200; i++) passoAttore(rig, 0.02, true);
    expect(Math.abs(rig.att!.px) + Math.abs(rig.att!.pz)).toBeLessThan(0.01);
  });
});

describe('fendenti', () => {
  it('mille tagli non fanno crescere la scena', () => {
    const s = new THREE.Scene(), f = new Fendenti(s), n = s.children.length;
    for (let i = 0; i < 1000; i++) f.taglia({ x: 0, z: 0, dir: i, r: 2, colore: '#fff', tipo: i % 2 ? 'giro' : 'artigli' });
    f.tick(0.016);
    expect(s.children.length).toBe(n);
  });
});
