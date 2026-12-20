import { describe, expect, it } from 'vitest';
import { isNewSkin, markNewSkin, newSkinCount, seenSkins } from '../src/game/skins';
import { loadProfile, newProfile } from '../src/game/save';

describe('skin nuove', () => {
  it('restano segnate finché non guardi quell’eroe', () => {
    const p = newProfile();
    markNewSkin(p, 'bruno', 'oro');
    markNewSkin(p, 'bruno', 'oro');
    markNewSkin(p, 'lia', 'notte');
    expect(newSkinCount(p)).toBe(2);
    expect(newSkinCount(p, 'bruno')).toBe(1);
    expect(isNewSkin(p, 'bruno', 'oro')).toBe(true);
    seenSkins(p, 'bruno');
    expect(isNewSkin(p, 'bruno', 'oro')).toBe(false);
    expect(newSkinCount(p)).toBe(1);
  });
  it('un salvataggio vecchio senza il campo si carica', () => {
    const p = newProfile() as unknown as Record<string, unknown>;
    delete p.skinNuove;
    expect(loadProfile({ getItem: () => JSON.stringify(p) }).skinNuove).toEqual([]);
  });
});
