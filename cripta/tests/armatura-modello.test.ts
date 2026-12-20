import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildHero } from '../src/render/models';
import { HEROES, skinOf } from '../src/game/heroes';
import { GEAR, SLOTS } from '../src/game/gear';
import { gearKey, makeSlot } from '../src/game/combat';

// i pezzi vengono fusi con il resto del modello: si contano i vertici
const meshes = (o: THREE.Object3D) => {
  let n = 0;
  o.traverse((c) => ((c as THREE.Mesh).isMesh ? (n += (c as THREE.Mesh).geometry.attributes.position.count) : 0));
  return n;
};

describe('armatura addosso al modello 3D', () => {
  it('ogni eroe si costruisce con un set completo di ogni rarità, con pezzi in più', () => {
    const sets = SLOTS.map((s) => GEAR.filter((g) => g.slot === s));
    for (const def of HEROES) {
      const base = meshes(buildHero(def, skinOf(def, 'base')).root);
      for (let i = 0; i < 4; i++) {
        // senza elmo (l'elmo toglie i capelli, quindi conta a parte) il modello ha solo pezzi in più
        const set = sets.slice(1).map((l) => l[Math.min(i, l.length - 1)]);
        const rig = buildHero(def, skinOf(def, 'base'), undefined, set);
        expect(meshes(rig.root)).toBeGreaterThan(base);
      }
    }
  });

  it('ogni pezzo da solo si costruisce senza errori', () => {
    const def = HEROES[0];
    for (const g of GEAR) expect(() => buildHero(def, skinOf(def, 'base'), undefined, [g])).not.toThrow();
  });

  it('il cambio di un pezzo cambia la chiave che fa rifare il modello', () => {
    const a = makeSlot('bruno', 3, 'base', undefined, { gear: [GEAR.find((g) => g.id === 'elmo-ferro')] });
    const b = makeSlot('bruno', 3, 'base', undefined, { gear: [GEAR.find((g) => g.id === 'elmo-ossa')] });
    const c = makeSlot('bruno', 3, 'base', undefined, { gear: [GEAR.find((g) => g.id === 'elmo-ferro')] });
    expect(gearKey(a)).not.toBe(gearKey(b));
    expect(gearKey(a)).toBe(gearKey(c));
  });
});
