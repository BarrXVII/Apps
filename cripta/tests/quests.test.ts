import { describe, expect, it } from 'vitest';
import { QUESTS, QUEST_BY_ID, NPCS, ITEM_NAMES, GRIMOIRE_COST, accept, talk, turnIn, onKill, onCollect, onVisit, onTalk, offers, grantXp, xpToNext, enemyXp, learn, npcMark, FAME_CAP, type QuestProfile } from '../src/game/quests';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { overworld, LAIRS, REGIONS, VILLAGE, CAVE_BOSSES } from '../src/game/overworld';
import { CAVE_POOL } from '../src/game/interiors';
import { TECHNIQUES, TECH_CAT, heroById, equippedPair, effectiveStats } from '../src/game/heroes';
import { World, makeSlot } from '../src/game/combat';
import { SPOT_BY_ID, FINAL_BOSS } from '../src/game/story';

const fresh = (): QuestProfile => ({ xp: 0, fame: 1, points: 0, coins: 0, grimoire: [], quests: {}, freePacks: [] });

describe('dati delle missioni', () => {
  it('ogni missione ha NPC, requisiti e obiettivi validi', () => {
    const d = overworld();
    for (const q of QUESTS) {
      expect(NPCS[q.giver], q.id).toBeTruthy();
      for (const r of q.requires) expect(QUEST_BY_ID[r], `${q.id} richiede ${r}`).toBeTruthy();
      const o = q.objective;
      if (o.kind === 'uccidi') for (const e of o.enemies) expect(ENEMY_BY_ID[e], e).toBeTruthy();
      // i boss hanno una tana nel mondo o una grotta con la loro sala
      if (o.kind === 'boss') expect(LAIRS[o.enemy] || d.buildings.some((b) => b.boss === o.enemy) || o.enemy === FINAL_BOSS, o.enemy).toBeTruthy();
      if (o.kind === 'raccogli') {
        expect(ITEM_NAMES[o.item]).toBeTruthy();
        // sulla mappa ce ne sono abbastanza
        expect(d.items.filter((i) => i.item === o.item).length).toBeGreaterThanOrEqual(o.count);
      }
      if (o.kind === 'parla') expect(NPCS[o.npc]).toBeTruthy();
      // luoghi del mondo o luoghi della storia (agganciati a un luogo del mondo)
      if (o.kind === 'esplora') for (const pl of o.places) expect(d.landmarks.some((l) => l.id === pl) || !!SPOT_BY_ID[pl], pl).toBe(true);
      // i mostri da uccidere esistono davvero nella regione indicata
      if (o.kind === 'uccidi') {
        const camps = d.camps.filter((c) => !o.region || c.region === o.region);
        const inCave = d.buildings.some((b) => b.boss && (!o.region || b.region === o.region) && CAVE_POOL[b.boss].some((e) => o.enemies.includes(e)));
        expect(inCave || camps.some((c) => c.enemies.some((e) => o.enemies.includes(e))), q.id).toBe(true);
      }
    }
    // ogni NPC sta sulla mappa
    for (const id of Object.keys(NPCS)) expect(d.npcs.some((n) => n.id === id), id).toBe(true);
  });

  it('si può giocare tutta la storia: ogni conversazione ha un\'uscita, ogni ricompensa si paga una volta', () => {
    const p = fresh();
    let guard = 0;
    // le missioni con una condizione in più (eroi leggendari, dopo il finale) le prova tests/storia.test.ts
    const plain = QUESTS.filter((q) => !q.gate);
    while (Object.values(p.quests).filter((s) => s.s === 'fatta').length < plain.length && guard++ < 200) {
      let progressed = false;
      for (const npc of Object.keys(NPCS)) {
        onTalk(p, npc);
        const t = talk(p, npc);
        expect(t.choices.length).toBeGreaterThan(0);
        expect(t.choices.some((c) => c.kind === 'chiudi' || c.kind === 'consegna' || c.kind === 'accetta')).toBe(true);
        for (const c of t.choices) {
          if (c.kind === 'accetta') progressed = accept(p, c.quest) || progressed;
          if (c.kind === 'consegna') {
            expect(turnIn(p, c.quest)).not.toBeNull();
            expect(turnIn(p, c.quest)).toBeNull();
            progressed = true;
          }
        }
      }
      // completa gli obiettivi delle missioni attive
      for (const q of QUESTS) {
        const st = p.quests[q.id];
        if (!st || st.s !== 'attiva') continue;
        const o = q.objective;
        if (o.kind === 'uccidi') for (let i = 0; i < o.count; i++) onKill(p, o.enemies[0], o.region ?? 'bosco');
        if (o.kind === 'boss') onKill(p, o.enemy, LAIRS[o.enemy]?.region ?? CAVE_BOSSES[o.enemy]);
        if (o.kind === 'raccogli') for (let i = 0; i < o.count; i++) onCollect(p, o.item);
        if (o.kind === 'esplora') for (const pl of o.places) onVisit(p, pl);
        progressed = true;
      }
      if (!progressed) break;
    }
    for (const q of plain) expect(p.quests[q.id]?.s, q.id).toBe('fatta');
    expect(p.freePacks).toContain('oro');
    // a storia finita nessuno ha più nulla da offrire
    for (const npc of Object.keys(NPCS)) {
      expect(offers(p, npc)).toEqual([]);
      expect(npcMark(p, npc)).toBe('');
    }
  });

  it('uccidere nella regione sbagliata non conta', () => {
    const p = fresh();
    accept(p, 'granaio');
    onKill(p, 'topo', 'bosco');
    expect(p.quests.granaio.n).toBe(0);
    onKill(p, 'topo', 'prati');
    expect(p.quests.granaio.n).toBe(1);
  });
});

describe('progressione', () => {
  it('ogni livello dà un punto abilità e la fama si ferma al massimo', () => {
    const p = fresh();
    const up = grantXp(p, xpToNext(1) + xpToNext(2));
    expect(up).toBe(2);
    expect(p.fame).toBe(3);
    expect(p.points).toBe(2);
    grantXp(p, 1e9);
    expect(p.fame).toBe(FAME_CAP);
    expect(p.points).toBe(FAME_CAP - 1);
  });

  it('tabella: storia + secondarie + un giro dei campi portano a metà strada, non al massimo', () => {
    const d = overworld();
    const p = fresh();
    const rows: string[] = [];
    let total = 0;
    for (const q of QUESTS) total += q.reward.xp;
    let kills = 0;
    for (const c of d.camps) for (const e of c.enemies) kills += enemyXp(ENEMY_BY_ID[e].hp, ENEMY_BY_ID[e].atk, c.tier, !!c.boss);
    grantXp(p, total + kills);
    for (let L = 1; L < FAME_CAP; L += 3) rows.push(`liv ${L}: ${xpToNext(L)} XP`);
    if (process.env.SIM) console.log(rows.join('\n'), `\nmissioni ${total} XP + campi ${kills} XP → fama ${p.fame}, ${p.points} punti`);
    expect(p.fame).toBeGreaterThanOrEqual(10);
    expect(p.fame).toBeLessThan(FAME_CAP);
    // abbastanza punti (livelli + missioni) per buona parte del Grimorio di una categoria
    // (la squadra ne usa due o tre: comprarle tutte non deve essere possibile in un giro solo)
    const allPoints = p.points + QUESTS.reduce((s, q) => s + q.reward.points, 0);
    const perCat: Record<string, number> = {};
    for (const [id, c] of Object.entries(GRIMOIRE_COST)) perCat[TECH_CAT[id]] = (perCat[TECH_CAT[id]] ?? 0) + c;
    const biggest = Math.max(...Object.values(perCat));
    expect(allPoints).toBeGreaterThan(biggest * 1.2);
    expect(allPoints).toBeLessThan(Object.values(GRIMOIRE_COST).reduce((a, b) => a + b, 0));
  });

  it('i mostri valgono di più nelle regioni difficili', () => {
    const t = ENEMY_BY_ID.topo;
    expect(enemyXp(t.hp, t.atk, REGIONS.cenere.tier)).toBeGreaterThan(enemyXp(t.hp, t.atk, REGIONS.prati.tier));
  });

  it('la fama rafforza gli eroi', () => {
    const def = heroById('bruno');
    expect(effectiveStats(def, 1, 11).hp).toBeGreaterThan(effectiveStats(def, 1, 1).hp * 1.35);
  });
});

describe('Grimorio e abilità', () => {
  it('le tecniche costano punti e si imparano una volta', () => {
    const p = fresh();
    expect(learn(p, 'meteora')).toBe(false);
    p.points = 5;
    expect(learn(p, 'meteora')).toBe(true);
    expect(p.points).toBe(5 - GRIMOIRE_COST.meteora);
    expect(learn(p, 'meteora')).toBe(false);
    for (const id of Object.keys(GRIMOIRE_COST)) expect(TECHNIQUES[id], id).toBeTruthy();
  });

  it('i due tasti abilità sono sempre diversi', () => {
    const def = heroById('bruno');
    const [a, b] = equippedPair(def, 1, 'incudine', 'incudine', ['vortice']);
    expect(a.id).toBe('incudine');
    expect(b?.id).toBe('vortice');
    // a livello 1 senza Grimorio c'è un solo tasto
    expect(equippedPair(def, 1, undefined, undefined, [])[1]).toBeNull();
    // una tecnica del Grimorio si equipaggia sugli eroi della sua categoria
    const slot = makeSlot('lia', 1, 'base', 'grandine', { skill2: 'raffica', grimoire: ['grandine'] });
    expect(slot.skill.id).toBe('grandine');
    expect(slot.skill2?.id).toBe('raffica');
  });
});

describe('mondo aperto', () => {
  const team = () => ['bruno', 'lia', 'nina'].map((id) => makeSlot(id, 3, 'base', undefined, { grimoire: ['meteora'] }));

  it('popola i campi, tiene lontani i mostri dal villaggio e non apre scale', () => {
    const w = new World(overworld(), team(), 1);
    const foes = w.units.filter((u) => u.team === 'mostri');
    expect(foes.length).toBeGreaterThan(80);
    expect(foes.filter((u) => u.boss).length).toBe(7);
    for (const f of foes) expect(Math.hypot(f.x - VILLAGE.x, f.z - VILLAGE.y)).toBeGreaterThan(15);
    for (let i = 0; i < 600; i++) w.step(1 / 60);
    expect(w.state).toBe('gioco');
  });

  it('i boss già sconfitti non tornano', () => {
    const w = new World(overworld(), team(), 1, undefined, { bossesDown: ['boss-ratto', 'boss-golem'] });
    const ids = w.units.filter((u) => u.boss).map((u) => u.defId).sort();
    expect(ids).toEqual(['boss-cavaliere', 'boss-ragno', 'boss-scorpione', 'boss-spore', 'boss-wyrm']);
  });

  it('senza premere, l\'eroe non attacca; premendo colpisce il nemico davanti e conta l\'uccisione', () => {
    const w = new World(overworld(), team(), 2);
    const foe = w.units.find((u) => u.team === 'mostri' && !u.boss && u.defId === 'topo')!;
    const h = w.hero;
    // eroe accanto al topo, girato verso di lui
    h.x = foe.x - 1;
    h.z = foe.z;
    h.face = Math.PI / 2;
    foe.hp = foe.maxHp = 30;
    foe.atk = 0;
    for (let i = 0; i < 60; i++) w.step(1 / 60);
    expect(foe.hp).toBe(30);
    w.input.attack = true;
    const events: string[] = [];
    for (let i = 0; i < 240 && !foe.dead; i++) {
      w.step(1 / 60);
      for (const e of w.events) if (e.k === 'uccisione') events.push(`${e.defId}@${e.region}:${e.xp}`);
      w.events.length = 0;
    }
    expect(foe.dead).toBe(true);
    expect(events.length).toBe(1);
    expect(events[0]).toMatch(/^topo@(prati|bosco):\d+$/);
  });

  it('un tocco veloce non va perso: resta in memoria finché il colpo è pronto', () => {
    const w = new World(overworld(), team(), 3);
    const h = w.hero;
    h.attackCd = 0.2;
    w.input.attackTap = true;
    let swung = false;
    for (let i = 0; i < 30; i++) {
      w.step(1 / 60);
      if (h.atkAnim < 0.05) swung = true;
    }
    expect(swung).toBe(true);
  });

  it('il secondo tasto usa la seconda abilità con una ricarica sua', () => {
    const w = new World(overworld(), team(), 4);
    w.input.skill2 = true;
    w.step(1 / 60);
    const s = w.team[w.active];
    expect(s.skill2).not.toBeNull();
    expect(s.skillCd2).toBeGreaterThan(0);
    expect(s.skillCd).toBe(0);
  });

  it('un mostro che perde l\'eroe torna al campo e si cura', () => {
    const w = new World(overworld(), team(), 5);
    const foe = w.units.find((u) => u.team === 'mostri' && !u.boss && u.defId === 'topo')!;
    const h = w.hero;
    h.x = foe.x + 2;
    h.z = foe.z;
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    expect(foe.awake).toBe(true);
    foe.hp = foe.maxHp * 0.5;
    // l'eroe scappa lontano (teletrasporto al villaggio)
    w.restoreTeam(VILLAGE.x + 0.5, VILLAGE.y + 3.5);
    for (let i = 0; i < 60 * 8; i++) w.step(1 / 60);
    expect(foe.awake).toBe(false);
    expect(foe.hp).toBe(foe.maxHp);
    expect(Math.hypot(foe.x - foe.homeX, foe.z - foe.homeZ)).toBeLessThan(1.5);
  });

  it('i campi svuotati si ripopolano quando l\'eroe è lontano', () => {
    const w = new World(overworld(), team(), 6);
    const before = w.units.filter((u) => u.team === 'mostri').length;
    const victim = w.units.find((u) => u.team === 'mostri' && !u.boss && u.camp >= 0 && Math.hypot(u.x - w.hero.x, u.z - w.hero.z) > 40)!;
    for (const u of w.units) if (u.camp === victim.camp) w.kill(u, null);
    // le melme si dividono: togliamo anche i pezzi
    for (const u of w.units) if (u.small) w.kill(u, null);
    w.step(1 / 60);
    expect(w.units.filter((u) => u.team === 'mostri' && !u.dead).length).toBeLessThan(before);
    for (let i = 0; i < 90; i++) w.step(1);
    expect(w.units.filter((u) => u.team === 'mostri' && u.camp === victim.camp && !u.dead).length).toBeGreaterThan(0);
  });

  it('gli oggetti delle missioni si raccolgono e lo dicono', () => {
    const w = new World(overworld(), team(), 7);
    const h = w.hero;
    w.addQuestItems([{ item: 'fiore-lunare', x: Math.floor(h.x) + 1, y: Math.floor(h.z) }]);
    const got: string[] = [];
    for (let i = 0; i < 120; i++) {
      w.step(1 / 60);
      for (const e of w.events) if (e.k === 'raccolto') got.push(e.item);
      w.events.length = 0;
    }
    expect(got).toEqual(['fiore-lunare']);
  });
});
