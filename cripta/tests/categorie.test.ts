import { describe, expect, it } from 'vitest';
import { HEROES, TECH_CAT, TECHNIQUES, categoryOf, canUseTechnique, skillOptions, heroById, CATEGORIES } from '../src/game/heroes';
import { GRIMOIRE_COST } from '../src/game/quests';
import { MERCHANT_TECHS } from '../src/game/shops';
import { makeSlot } from '../src/game/combat';

describe('categorie di eroi e tecniche', () => {
  it('ogni eroe ha una categoria e ogni categoria ha eroi e tecniche', () => {
    for (const c of CATEGORIES) {
      expect(HEROES.some((h) => categoryOf(h) === c.id), c.id).toBe(true);
      expect(Object.values(TECH_CAT).filter((x) => x === c.id).length, c.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('ogni tecnica del Grimorio e dei mercanti ha una categoria', () => {
    for (const id of [...Object.keys(GRIMOIRE_COST), ...MERCHANT_TECHS]) {
      expect(TECH_CAT[id], id).toBeTruthy();
      expect(TECHNIQUES[id], id).toBeTruthy();
    }
  });

  it('le tecniche che un eroe sblocca salendo di livello sono della sua categoria', () => {
    for (const h of HEROES) {
      for (const o of skillOptions(h).slice(1)) expect(TECH_CAT[o.ability.id], `${h.id} ${o.ability.id}`).toBe(categoryOf(h));
    }
  });

  it('una tecnica d’Assalto la usa Bruno ma non Lia né Nina', () => {
    expect(canUseTechnique(heroById('bruno'), 'vortice')).toBe(true);
    expect(canUseTechnique(heroById('lia'), 'vortice')).toBe(false);
    expect(canUseTechnique(heroById('nina'), 'vortice')).toBe(false);
    // equipaggiata su un eroe di un'altra categoria ripiega sulla sua abilità
    const s = makeSlot('lia', 1, 'base', 'vortice', { grimoire: ['vortice'] });
    expect(s.skill.id).not.toBe('vortice');
    expect(skillOptions(heroById('lia'), ['vortice', 'grandine']).map((o) => o.ability.id)).not.toContain('vortice');
  });
});
