import { describe, expect, it } from 'vitest';
import { QUESTS, QUEST_BY_ID, NPCS, accept, talk, turnIn, onKill, onCollect, onVisit, onTalk, offers, type QuestProfile } from '../src/game/quests';
import { LAIRS, CAVE_BOSSES, overworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { HEROES } from '../src/game/heroes';
import { loadProfile, newProfile } from '../src/game/save';
import {
  BIVI,
  CLUES,
  ENDINGS,
  FINAL_BOSS,
  SPOTS,
  VISIONS,
  BOSS_INTROS,
  addClue,
  choose,
  cleanStory,
  endingsOpen,
  hasSecret,
  morality,
  pendingBivio,
  reachEnding,
  sealStrength,
  story,
  villageStage,
  type StoryProfile,
} from '../src/game/story';
import { LEGEND_CHAPTERS, PERSONAL_LINES, STORY_QUESTS } from '../src/game/storyquests';
import { spotPos, cryptBuilding } from '../src/game/storymap';
import { HEART, addBond, alliesReady, claimGift, dailyTalk, discountOf, giveGift, hearts, pendingGifts, PERKS } from '../src/game/bonds';
import { pickBanter, PAIRS, type BanterHero } from '../src/game/banter';
import { vigilioPhase } from '../src/game/vigilio';
import { generateInterior } from '../src/game/interiors';
import { GEAR_BY_ID } from '../src/game/gear';
import { heroById } from '../src/game/heroes';

type P = QuestProfile & StoryProfile;
const LEGENDS = Object.keys(LEGEND_CHAPTERS);
const fresh = (heroes: string[] = []): P => ({
  xp: 0,
  fame: 1,
  points: 0,
  coins: 0,
  grimoire: [],
  quests: {},
  freePacks: [],
  bosses: [],
  heroes: Object.fromEntries(heroes.map((h) => [h, { level: 1, skins: ['base'] }])),
});

/** Gioca finché c'è qualcosa da fare: parla con tutti, accetta, completa, consegna. */
function playAll(p: P, onRound?: () => void) {
  for (let guard = 0; guard < 300; guard++) {
    let progressed = false;
    for (const npc of Object.keys(NPCS)) {
      onTalk(p, npc);
      const t = talk(p, npc);
      expect(t.choices.length).toBeGreaterThan(0);
      for (const c of t.choices) {
        if (c.kind === 'accetta') progressed = accept(p, c.quest) || progressed;
        if (c.kind === 'consegna') {
          expect(turnIn(p, c.quest)).not.toBeNull();
          progressed = true;
        }
      }
    }
    for (const q of QUESTS) {
      const st = p.quests[q.id];
      if (!st || st.s !== 'attiva') continue;
      const o = q.objective;
      if (o.kind === 'uccidi') for (let i = 0; i < o.count; i++) onKill(p, o.enemies[0], o.region ?? 'bosco');
      if (o.kind === 'boss') {
        onKill(p, o.enemy, LAIRS[o.enemy]?.region ?? CAVE_BOSSES[o.enemy] ?? 'cimitero');
        if (!p.bosses.includes(o.enemy)) p.bosses.push(o.enemy);
      }
      if (o.kind === 'raccogli') for (let i = 0; i < o.count; i++) onCollect(p, o.item);
      if (o.kind === 'esplora') for (const pl of o.places) onVisit(p, pl);
      progressed = true;
    }
    onRound?.();
    if (!progressed) break;
  }
}

describe('la storia di Pietranera', () => {
  it('ogni missione nuova si può iniziare e finire, finale e "dopo la guerra" compresi', () => {
    const p = fresh(LEGENDS);
    playAll(p, () => {
      // appena caduto il Re, si sceglie un finale (sempre possibile: il Custode)
      if (p.quests.cripta?.s === 'fatta' && !story(p).finale) expect(reachEnding(p, 'custode', () => 0)).toBe(true);
    });
    for (const q of QUESTS) expect(p.quests[q.id]?.s, q.id).toBe('fatta');
    for (const npc of Object.keys(NPCS)) expect(offers(p, npc)).toEqual([]);
  });

  it('le missioni degli eroi leggendari restano chiuse senza l\'eroe', () => {
    const p = fresh();
    playAll(p);
    for (const ch of Object.values(LEGEND_CHAPTERS)) for (const id of ch.quests) expect(p.quests[id], id).toBeUndefined();
    // e quelle di dopo la guerra senza un finale
    for (const q of STORY_QUESTS.filter((q) => q.id.startsWith('dopo-'))) expect(p.quests[q.id], q.id).toBeUndefined();
    expect(p.quests.cripta?.s).toBe('fatta');
  });

  it('ci sono almeno 6 missioni personali in 3 passi e un capitolo per ogni leggendario', () => {
    expect(Object.keys(PERSONAL_LINES).length).toBeGreaterThanOrEqual(6);
    for (const [npc, line] of Object.entries(PERSONAL_LINES)) {
      expect(line.length, npc).toBe(3);
      for (const id of line) expect(QUEST_BY_ID[id]?.giver, id).toBe(npc);
    }
    const legends = HEROES.filter((h) => h.rarity === 'leggendaria').map((h) => h.id);
    for (const id of legends) expect(LEGEND_CHAPTERS[id], id).toBeTruthy();
    for (const [hero, ch] of Object.entries(LEGEND_CHAPTERS)) {
      expect(ch.quests.length).toBeGreaterThanOrEqual(1);
      expect(ch.quests.length).toBeLessThanOrEqual(3);
      for (const s of ch.skins) expect(heroById(hero).skins.some((k) => k.id === s), `${hero}:${s}`).toBe(true);
      expect(GEAR_BY_ID[ch.gear], ch.gear).toBeTruthy();
    }
  });

  it('il boss finale esiste, ha una cripta con la sua sala e una scena d\'ingresso', () => {
    expect(ENEMY_BY_ID[FINAL_BOSS]?.boss).toBe(true);
    const d = overworld();
    const crypt = cryptBuilding(d);
    expect(crypt.boss).toBe(FINAL_BOSS);
    const inside = generateInterior(crypt, true, false);
    expect(inside.tiles.length).toBeGreaterThan(0);
    for (const id of Object.keys(ENEMY_BY_ID).filter((k) => ENEMY_BY_ID[k].boss)) expect(BOSS_INTROS[id], id).toBeTruthy();
    expect(vigilioPhase(3400, 3400)).toBe(1);
    expect(vigilioPhase(1800, 3400)).toBe(2);
    expect(vigilioPhase(600, 3400)).toBe(3);
  });

  it('ogni luogo della storia si trova sulla mappa, su una casella calpestabile', () => {
    const d = overworld();
    for (const s of SPOTS) {
      const pos = spotPos(d, s.id);
      expect(pos, s.id).toBeTruthy();
    }
    for (const id of Object.keys(VISIONS)) expect(SPOTS.some((s) => s.id === id), id).toBe(true);
    for (const c of CLUES) if (c.spot) expect(SPOTS.some((s) => s.id === c.spot), c.id).toBe(true);
  });
});

describe('bivi morali e finali', () => {
  it('ci sono almeno 5 bivi; le scelte si registrano una sola volta e pesano', () => {
    expect(BIVI.length).toBeGreaterThanOrEqual(5);
    const p = fresh();
    for (const b of BIVI) {
      expect(NPCS[b.npc], b.id).toBeTruthy();
      expect(b.options.length).toBeGreaterThanOrEqual(2);
      expect(QUEST_BY_ID[b.after] || ENEMY_BY_ID[b.after], b.after).toBeTruthy();
    }
    const b = BIVI[0];
    expect(pendingBivio(p, b.npc)).toBeNull();
    p.quests[b.after] = { s: 'fatta' };
    expect(pendingBivio(p, b.npc)?.id).toBe(b.id);
    const o = choose(p, b.id, b.options[0].id);
    expect(o).toBeTruthy();
    expect(story(p).scelte[b.id]).toBe(b.options[0].id);
    expect(choose(p, b.id, b.options[1].id)).toBeNull();
    expect(pendingBivio(p, b.npc)?.id).not.toBe(b.id);
  });

  it('almeno 3 finali, ognuno raggiungibile con le scelte giuste', () => {
    expect(ENDINGS.length).toBeGreaterThanOrEqual(3);
    for (const e of ENDINGS) {
      expect(e.scene.length).toBeGreaterThan(0);
      expect(e.epilogue.length).toBeGreaterThan(0);
    }
    // custode: sempre
    expect(endingsOpen(fresh(), () => 0).map((e) => e.id)).toEqual(['custode']);
    // sepoltura: tutti gli indizi e Osvaldo amico
    const a = fresh();
    for (const c of CLUES) addClue(a, c.id);
    expect(hasSecret(a)).toBe(true);
    addBond(a, 'becchino', 3 * HEART);
    expect(reachEnding(a, 'sepoltura', (n) => hearts(a, n))).toBe(true);
    expect(reachEnding(a, 'custode', () => 0)).toBe(false);
    // corona: due scelte spietate
    const b = fresh();
    let dark = 0;
    for (const bv of BIVI) {
      const o = bv.options.find((x) => (x.fx.ombra ?? 0) > 0);
      if (!o || dark >= 2) continue;
      choose(b, bv.id, o.id);
      dark += o.fx.ombra!;
    }
    expect(morality(b).ombra).toBeGreaterThanOrEqual(2);
    expect(reachEnding(b, 'corona', () => 0)).toBe(true);
    expect(villageStage(b).dark).toBe(true);
  });

  it('il villaggio cambia: crepe col sigillo, stendardi, la scala della Cripta, la festa', () => {
    const p = fresh();
    expect(villageStage(p).crack).toBe(0);
    expect(sealStrength(p)).toBe(7);
    p.bosses.push('boss-ratto', 'boss-ragno', 'boss-cavaliere');
    expect(villageStage(p).banners).toBe(3);
    expect(villageStage(p).crack).toBeGreaterThan(0);
    p.bosses.push('boss-golem', 'boss-scorpione', 'boss-wyrm', 'boss-spore');
    p.quests.madre = { s: 'fatta' };
    expect(villageStage(p).stairs).toBe(true);
    reachEnding(p, 'custode', () => 0);
    const v = villageStage(p);
    expect(v.festa).toBe(true);
    expect(v.stairs).toBe(false);
  });
});

describe('legami e amicizie', () => {
  it('cuori da 0 a 5: chiacchiere una volta al giorno, regali, missioni', () => {
    const p = fresh();
    expect(hearts(p, 'berta')).toBe(0);
    expect(dailyTalk(p, 'berta', '2026-12-20')).toBeGreaterThanOrEqual(0);
    const after = story(p).legami.berta.p;
    expect(after).toBeGreaterThan(0);
    dailyTalk(p, 'berta', '2026-12-20');
    expect(story(p).legami.berta.p).toBe(after);
    dailyTalk(p, 'berta', '2026-12-21');
    expect(story(p).legami.berta.p).toBeGreaterThan(after);
    const g = giveGift(p, 'berta', 'torta', '2026-12-21');
    expect(g.ok && g.taste).toBe('gradito');
    expect(giveGift(p, 'berta', 'torta', '2026-12-21').ok).toBe(false);
    addBond(p, 'berta', 1000);
    expect(hearts(p, 'berta')).toBe(5);
    expect(story(p).legami.berta.p).toBe(5 * HEART);
  });

  it('i livelli sbloccano sconti, doni e aiuti in battaglia', () => {
    const p = fresh();
    const shopNpc = Object.keys(PERKS).find((k) => PERKS[k].discount)!;
    expect(discountOf(p, shopNpc)).toBe(0);
    addBond(p, shopNpc, 3 * HEART);
    expect(discountOf(p, shopNpc)).toBeGreaterThan(0);
    const giver = Object.keys(PERKS).find((k) => PERKS[k].gift)!;
    addBond(p, giver, 5 * HEART);
    const gifts = pendingGifts(p, giver);
    expect(gifts.length).toBeGreaterThan(0);
    for (const g of gifts) claimGift(p, giver, g.level);
    expect(pendingGifts(p, giver)).toEqual([]);
    const ally = Object.keys(PERKS).find((k) => PERKS[k].ally)!;
    expect(alliesReady(p, '2026-12-20')).not.toContain(ally);
    addBond(p, ally, 5 * HEART);
    expect(alliesReady(p, '2026-12-20')).toContain(ally);
    story(p).aiuti[ally] = '2026-12-20';
    expect(alliesReady(p, '2026-12-20')).not.toContain(ally);
  });
});

describe('battute fra eroi', () => {
  const hero = (id: string): BanterHero => {
    const d = heroById(id);
    return { id, name: d.name, role: d.role, rarity: d.rarity };
  };

  it('le coppie precise parlano fra loro, in qualunque ordine', () => {
    const [a, b, l1, l2] = PAIRS[0];
    const team = [hero(b), hero(a)];
    const lines = pickBanter(team, { trigger: 'fermo' }, () => 0.1);
    expect(lines).toEqual([
      { who: 1, text: l1 },
      { who: 0, text: l2 },
    ]);
  });

  it('ogni squadra ha qualcosa da dire, senza ripetere le battute recenti', () => {
    for (const h of HEROES) {
      const lines = pickBanter([hero(h.id)], { trigger: 'regione', region: 'bosco' }, Math.random);
      expect(lines.length, h.id).toBeGreaterThan(0);
      expect(lines[0].who).toBe(0);
    }
    const team = [hero(HEROES[0].id)];
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const l = pickBanter(team, { trigger: 'fermo' }, Math.random, seen);
      expect(seen).not.toContain(l[0].text);
      seen.push(l[0].text);
    }
    for (const id of PAIRS.flatMap(([a, b]) => [a, b])) expect(HEROES.some((h) => h.id === id), id).toBe(true);
  });
});

describe('salvataggi', () => {
  it('un salvataggio vecchio senza storia si carica e tiene le missioni', () => {
    const old = { v: 1, coins: 321, quests: { granaio: { s: 'fatta' }, ragni: { s: 'attiva', n: 2 } }, heroes: { ugo: { level: 3, skins: ['base'], skin: 'base' } }, team: ['ugo'] };
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    expect(p.coins).toBe(321);
    expect(p.quests.granaio.s).toBe('fatta');
    expect(p.quests.ragni.s).toBe('attiva');
    expect(p.storia).toBeUndefined();
    // la storia si crea al primo uso, e un salvataggio vecchio ha subito il suo bivio dopo il granaio
    expect(pendingBivio(p, 'ortensia')?.id ?? pendingBivio(p, BIVI[0].npc)?.id).toBeTruthy();
  });

  it('lo stato della storia rotto o inventato viene ripulito', () => {
    const raw = { ...newProfile(), storia: { indizi: ['lettera-fontana', 'non-esiste', 3], scelte: { 'ladro-grano': 'nessuna', inventato: 'x' }, legami: { berta: { p: 9999 }, tito: { p: 'tanti' } }, finale: 'boh' } };
    const p = loadProfile({ getItem: () => JSON.stringify(raw) });
    expect(p.storia?.indizi).toEqual(['lettera-fontana']);
    expect(p.storia?.scelte).toEqual({});
    expect(p.storia?.legami.berta.p).toBe(100);
    expect(p.storia?.legami.tito).toBeUndefined();
    expect(p.storia?.finale).toBeUndefined();
    expect(cleanStory('rotto')).toBeUndefined();
    // e sopravvive a un altro giro
    const again = loadProfile({ getItem: () => JSON.stringify(p) });
    expect(again.storia).toEqual(p.storia);
  });
});
