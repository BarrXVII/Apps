import { describe, expect, it, vi } from 'vitest';
import { HEROES, skinOf } from '../src/game/heroes';
import { buildHero } from '../src/render/models';
import { Riserva } from '../src/render/riserva';

const posa = (r: ReturnType<typeof buildHero>) => {
  const o: unknown[] = [];
  r.root.traverse((n) => o.push([n.position.toArray(), n.quaternion.toArray(), n.scale.toArray(), n.visible, Object.keys(n.userData).sort()]));
  return JSON.stringify([o, r.mats.map((m) => [m.color.getHex(), m.emissive.getHex(), m.emissiveIntensity, m.opacity])]);
};

describe('eroi in panchina', () => {
  const def = HEROES.find((h) => h.id === 'bruno')!;
  const fai = () => buildHero(def, skinOf(def, 'base'));

  it('chi rientra è lo stesso modello, com’era appena costruito', () => {
    const r = new Riserva(() => {});
    const a = r.prendi('bruno', fai);
    const prima = posa(a);
    a.root.scale.setScalar(0.001);
    a.root.rotation.set(1, 2, 3, 'YXZ');
    a.armR!.rotation.x = 2;
    a.root.userData.passo = { v: 3 };
    a.mats[0].emissive.set('#ff0000');
    expect(r.riponi(a)).toBe(true);
    expect(r.prendi('bruno', fai)).toBe(a);
    expect(posa(a)).toBe(prima);
  });

  it('due uguali in scena sono due modelli; i mostri non passano di qui; la panchina non cresce', () => {
    const butta = vi.fn();
    const r = new Riserva(butta);
    expect(r.prendi('x', fai)).not.toBe(r.prendi('x', fai));
    expect(r.riponi(fai())).toBe(false);
    for (let i = 0; i < 10; i++) r.riponi(r.prendi('k' + i, fai));
    expect(butta).toHaveBeenCalledTimes(2);
    expect(r.prepara('k9', fai)).toBe(false);
    expect(r.prepara('nuovo', fai)).toBe(true);
  });
});
