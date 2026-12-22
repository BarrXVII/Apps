import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CavalliLayer } from '../src/render/cavalli';

const pezzi = (o: THREE.Object3D) => {
  const l: THREE.Object3D[] = [];
  o.traverse((c) => (c as THREE.Mesh).isMesh && l.push(c));
  return l;
};

describe('cavalcature: il modello sotto l’eroe', () => {
  it('la preparazione dei campioni non smonta le bestie vere', () => {
    const c = new CavalliLayer(new THREE.Scene(), { solid: () => false } as never);
    // il caricamento smonta tutto quello che riceve: due giri, come in gioco
    for (let i = 0; i < 2; i++) for (const o of c.warmObjects()) for (const p of pezzi(o)) p.removeFromParent();
    const pronte = (c as unknown as { pronte: Map<string, { rig: { root: THREE.Object3D } }[]> }).pronte;
    expect(pronte.size).toBe(4);
    for (const [id, l] of pronte) expect(pezzi(l[0].rig.root).length, id).toBeGreaterThan(0);
  });
});
