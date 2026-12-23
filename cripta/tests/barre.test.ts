import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Barre, nuovaVita } from '../src/render/barre';

const area = (g: THREE.BufferGeometry, t: number, asse: 'z' | 'y') => {
  const p = g.attributes.position, ix = g.index!;
  const [a, b, c] = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, ix.getX(t * 3 + k)));
  return b.sub(a).cross(c.sub(a))[asse];
};

describe('barre della vita e macchie', () => {
  const scena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  const b = new Barre(scena, new THREE.CircleGeometry(0.42, 8), new THREE.MeshBasicMaterial());
  const [barre, ombre] = scena.children as THREE.Mesh[];

  it('guardano la camera e il cielo: al contrario non si vedrebbero', () => {
    cam.position.set(0, 0, 10);
    b.metti({ ...nuovaVita(), visible: true, k: 0.5, e: 0.4 }, { visible: true, x: 0, y: 0, z: 0, s: 1 });
    b.scrivi(cam);
    expect(barre.geometry.drawRange.count).toBe(5 * 6);
    for (let t = 0; t < 10; t++) expect(area(barre.geometry, t, 'z')).toBeGreaterThan(0);
    for (let t = 0; t < 8; t++) expect(area(ombre.geometry, t, 'y')).toBeGreaterThan(0);
  });

  it('metà vita = metà barra rossa, attaccata a sinistra; piena vita e nessuno in scena = niente', () => {
    b.metti({ ...nuovaVita(), visible: true, k: 0.5 }, undefined);
    b.scrivi(cam);
    const p = barre.geometry.attributes.position;
    expect(p.getX(8)).toBeCloseTo(-0.33);
    expect(p.getX(9)).toBeCloseTo(0);
    b.metti(nuovaVita(), undefined);
    b.scrivi(cam);
    expect(barre.visible || ombre.visible).toBe(false);
  });
});
