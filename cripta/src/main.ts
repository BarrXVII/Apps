import { ENEMY_BY_ID } from './game/enemies';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/jacquard-12/400.css';
import './styles.css';
import { MAX_POTIONS, World, makeSlot, newRunState, type GameEvent, type RunState } from './game/combat';
import { HEROES, heroById } from './game/heroes';
import { LAIRS, REGIONS, VILLAGE, overworld, regionOf, type Building, type OverworldData, type RegionId } from './game/overworld';
import { FAME_CAP, ITEM_NAMES, NPCS, QUEST_BY_ID, settleDone, accept, grantXp, itemsNeeded, npcMark, nextGiver, onCollect, onKill, onTalk, onVisit, progressLabel, talk, tracked, turnIn, xpToNext, type QuestDef } from './game/quests';
import { minimapImage } from './render/overworld';
import { dialogueBox, grimoireDialog, journalDialog, mapDialog, shopDialog, type MapMode, type MapView } from './ui/rpg';
import { MERCHANTS, SHOPS, buy, stock, type ShopId } from './game/shops';
import { armoryDialog, weaponFoundDialog } from './ui/armory';
import { ARMA_BY_ID, bossWeapon, chestPool, type ArmaDef } from './game/weapons';
import { enemyPortrait, portrait } from './render/portraits';
import { openPack, PACKS, type PackId } from './game/packs';
import { Rng, randomSeed } from './game/rng';
import { walkable } from './game/dungeon';
import { generateHouse, type HouseData } from './game/house';
import { addItem, removeItem, rollLoot, sortInv, newNeeds, type Loot } from './game/items';
import { RESPAWN_SECS, generateInterior } from './game/interiors';
import { inventoryDialog, lootDialog } from './ui/inventory';
import { claimDaily, fixTeam, loadProfile, saveProfile, type Profile } from './game/save';
import { GameView } from './render/view';
import { Hud } from './ui/hud';
import { collectionScreen, hubScreen, packsScreen, teamScreen, type MenuApp } from './ui/menus';
import { openingOverlay } from './ui/opening';
import { h } from './ui/dom';
import { play, playMusic, setSound, setVolumes, suspendAudio, unlockAudio } from './audio';
import { QUALITY_DETAIL, loadSettings, optionsDialog, type Settings } from './ui/settings';
import { savesDialog } from './ui/saves';
import { today } from './game/save';
import { applySnapshot, hostGame, joinGame, packSnapshot, slotFromSpec, smoothMirror, type Link, type Msg, type SlotSpec } from './net/coop';
import { coopDialog } from './ui/coop';
import { catalogDialog } from './ui/catalog';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const fx = document.getElementById('fx') as HTMLElement;
const ui = document.getElementById('ui') as HTMLElement;

const profile: Profile = loadProfile();
claimDaily(profile);
fixTeam(profile);
saveProfile(profile);
setSound(profile.sound);

const view = new GameView(canvas, fx);
let world: World | null = null;
/** il mondo aperto, tenuto da parte mentre si è dentro casa (world è allora l'interno) */
let outside: World | null = null;
const HOUSE = generateHouse();
/** L'interno in cui si trova la squadra (casa o edificio del mondo) e l'edificio, se non è casa. */
let inside: HouseData = HOUSE;
let insideBld: Building | null = null;
/** bauli rimasti a metà (quello che non entrava nella bisaccia), finché il baule non si riempie di nuovo */
const lootLeft = new Map<string, Loot>();
let chestT = 0;
/** l'eroe nel mondo aperto: dentro casa è quello rimasto davanti alla porta */
const outHero = () => (outside ?? world)!.hero;
let run: RunState | null = null;
let paused = false;
/** finestra aperta sopra il gioco (dialogo, diario, grimorio): il mondo si ferma */
let modal = false;
const MAP: OverworldData = overworld();
let screen: 'hub' | 'buste' | 'collezione' | 'squadra' | 'gioco' = 'hub';
const menuRoot = h('div', { class: 'menus' });
ui.append(menuRoot);
const hud = new Hud(ui, { pause: () => pauseMenu(), journal: () => openJournal(), map: () => openMap(), bag: () => openInventory() });
hud.detach();

const app: MenuApp = {
  profile,
  save: () => saveProfile(profile),
  show,
  explore: startWorld,
  coop: openCoop,
  openPack: doOpenPack,
  refreshHub: () => view.showHub(teamForHub()),
  toast,
  options: () => openOptions(),
  saves: () => openSaves(),
};

// ───────────────────────── opzioni e salvataggi ─────────────────────────

const settings: Settings = loadSettings();
function applySettings() {
  setVolumes(settings.music, settings.sfx);
  view.shakeMul = settings.shake;
  view.calm = settings.calm;
  view.showNumbers = settings.numbers;
  view.setDetail(QUALITY_DETAIL[settings.quality]);
  hud.setJoystick(settings.joystick, settings.joySize);
  hud.setFps(settings.fps);
  hud.vibrate = settings.vibrate;
  if (world) world.autoAim = settings.autoTarget;
  if (outside) outside.autoAim = settings.autoTarget;
}

function openOptions(after?: () => void) {
  if (modal) return;
  modal = true;
  freezeInput();
  optionsDialog(ui, settings, applySettings, () => {
    modal = false;
    after?.();
  });
}

function placeName() {
  if (outside) return 'Casa tua';
  if (!world || !profile.pos) return 'Campo base';
  const r = regionOf(MAP, profile.pos.x, profile.pos.z);
  return r ? REGIONS[r].name : 'Pietranera';
}

function openSaves(after?: () => void) {
  if (modal) return;
  modal = true;
  freezeInput();
  if (world) saveWorld();
  savesDialog(ui, {
    current: () => {
      if (world) saveWorld();
      return profile;
    },
    place: placeName,
    canSave: Object.keys(profile.heroes).length > 0,
    load: (p) => {
      // la partita caricata diventa quella in corso: si riparte dal campo base con quel profilo
      saveProfile(p);
      try {
        sessionStorage.setItem('cripta-caricata', '1');
      } catch {
        /* niente */
      }
      location.reload();
    },
    onClose: () => {
      modal = false;
      after?.();
    },
  });
}

/** L'armadio di casa: si sceglie il vestito di ogni eroe della squadra. */
function openWardrobe() {
  if (!world || modal) return;
  modal = true;
  freezeInput();
  const list = h('div', { class: 'wardrobe-list' });
  const paint = () => {
    list.textContent = '';
    for (const id of profile.team) {
      const def = heroById(id);
      const own = profile.heroes[id];
      list.append(
        h(
          'div',
          { class: 'wardrobe-row' },
          h('img', { class: 'wardrobe-face', src: portrait(def.id, own.skin), alt: '' }),
          h('b', null, def.name),
          h(
            'div',
            { class: 'opt-chips' },
            ...def.skins
              .filter((sk) => own.skins.includes(sk.id))
              .map((sk) =>
                h(
                  'button',
                  {
                    class: `opt-chip${own.skin === sk.id ? ' on' : ''}`,
                    type: 'button',
                    onclick: () => {
                      own.skin = sk.id;
                      saveProfile(profile);
                      world?.refreshTeam(teamSlots());
                      play('tap');
                      paint();
                    },
                  },
                  sk.name,
                ),
              ),
          ),
        ),
      );
    }
  };
  paint();
  const close = () => {
    box.remove();
    modal = false;
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal saves', role: 'dialog', 'aria-label': 'Armadio' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('h2', null, 'Armadio'),
      h('p', { class: 'save-sub' }, 'Scegli il vestito di ogni eroe. Altre skin si trovano nelle buste e dal Sarto.'),
      list,
    ),
  );
  ui.append(box);
}

const BOOKS: { title: string; text: string }[] = [
  { title: 'Cronache di Pietranera', text: 'Le Quattro Ombre dormivano sotto le colline da trecento inverni. Il primo a svegliarsi fu il più piccolo, e il più affamato.' },
  { title: 'Manuale del cacciatore', text: 'Un colpo parato al momento giusto lascia il nemico stordito: è allora che si colpisce, e forte.' },
  { title: 'Ricettario di nonna Berta', text: 'Funghi neri, radici di palude e un pizzico di cenere: la zuppa che rimette in piedi anche un orco.' },
  { title: 'Bestiario dei picchi', text: 'Il Cuore di Lava non teme il fuoco. Teme il ghiaccio, e chi non smette di muoversi.' },
  { title: 'Diario di un mercante', text: 'Nella palude c’è chi vende tecniche che nessun maestro insegna. Il prezzo è alto, ma lo vale.' },
  { title: 'Leggende del cimitero', text: 'Il Cavaliere d’Ossa giurò di proteggere il villaggio. Poi dimenticò quale.' },
  { title: 'Trattato sulle armi', text: 'Ogni regione nasconde un’arma. Chi le trova tutte, dicono, non teme più nessuna Ombra.' },
];

function readBook() {
  if (!world || modal) return;
  const b = BOOKS[Math.floor(Math.random() * BOOKS.length)];
  const casa = (profile.casa ??= { visite: 1, mobili: [] });
  let bonus = '';
  if (casa.libro !== today() && profile.fame < FAME_CAP) {
    // una lettura al giorno insegna qualcosa: un po' di esperienza per la compagnia
    casa.libro = today();
    const xp = Math.round(xpToNext(profile.fame) * 0.2);
    const up = grantXp(profile, xp);
    bonus = `Hai imparato qualcosa: +${xp} esperienza`;
    saveProfile(profile);
    if (up) applyFame(up);
  }
  modal = true;
  freezeInput();
  const close = () => {
    box.remove();
    modal = false;
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small book', role: 'dialog', 'aria-label': b.title },
      h('h2', null, b.title),
      h('p', { class: 'book-text' }, b.text),
      bonus ? h('p', { class: 'book-bonus' }, bonus) : h('p', { class: 'save-sub' }, 'Per oggi hai già studiato: torna domani per imparare ancora.'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: close }, 'Chiudi il libro'),
    ),
  );
  ui.append(box);
}

function teamForHub() {
  return profile.team.map((id) => ({ def: heroById(id), skin: profile.heroes[id].skin, arma: profile.heroes[id].arma }));
}

function show(s: 'hub' | 'buste' | 'collezione' | 'squadra') {
  screen = s;
  menuRoot.hidden = false;
  playMusic('menu');
  if (s === 'hub') {
    view.showHub(teamForHub());
    hubScreen(menuRoot, app);
  } else if (s === 'buste') packsScreen(menuRoot, app);
  else if (s === 'collezione') collectionScreen(menuRoot, app);
  else teamScreen(menuRoot, app);
  menuRoot.dataset.screen = s;
}

/** Avvisi impilati uno sotto l'altro, al massimo tre: mai uno sopra l'altro. */
function toast(text: string, secs = 2.2, color?: string) {
  let box = document.querySelector<HTMLElement>('.toasts');
  if (!box) {
    box = h('div', { class: 'toasts' });
    document.body.append(box);
  }
  while (box.children.length >= 3) box.firstElementChild?.remove();
  const t = h('div', { class: 'toast', role: 'status', style: color ? { borderColor: color, color } : undefined }, text);
  box.append(t);
  setTimeout(() => t.classList.add('out'), (secs - 0.4) * 1000);
  setTimeout(() => t.remove(), secs * 1000);
}

function doOpenPack(id: PackId, paid: boolean) {
  if (paid) {
    if (profile.coins < PACKS[id].price) return toast('Monete insufficienti');
    profile.coins -= PACKS[id].price;
  } else {
    const i = profile.freePacks.indexOf(id);
    if (i < 0) return;
    profile.freePacks.splice(i, 1);
  }
  const cards = openPack(profile, id, new Rng(randomSeed()));
  if (id === 'benvenuto') fixTeam(profile);
  claimDaily(profile);
  saveProfile(profile);
  openingOverlay(ui, id, cards, profile, () => {
    fixTeam(profile);
    saveProfile(profile);
    show(id === 'benvenuto' ? 'hub' : screen === 'gioco' ? 'hub' : (screen as 'buste'));
    if (id === 'benvenuto') toast('La tua squadra è pronta: parti all’avventura!');
  });
}

// ───────────────────────── mondo aperto ─────────────────────────

const minimapBase = minimapImage(MAP);
let region: RegionId | null = null;
let tickT = 0;
let flushT = 0;
let nearNpc: string | null = null;
const chatCount: Record<string, number> = {};
let target: { x: number; z: number } | null = null;

/** Centro dei campi di una regione: dove andare per le missioni di caccia. */
function nearestCamp(enemies: string[], reg: RegionId | undefined, x: number, z: number) {
  let best: { x: number; z: number } | null = null;
  let bd = Infinity;
  for (const c of MAP.camps) {
    if (c.boss || (reg && c.region !== reg) || !c.enemies.some((e) => enemies.includes(e))) continue;
    const d = (c.x - x) ** 2 + (c.y - z) ** 2;
    if (d < bd) (bd = d), (best = { x: c.x + 0.5, z: c.y + 0.5 });
  }
  return best;
}

function npcPos(id: string) {
  const n = MAP.npcs.find((n) => n.id === id);
  return n ? { x: n.x + 0.5, z: n.y + 0.5 } : null;
}

/** Dove punta la freccia della missione seguita. */
function questTarget(q: QuestDef): { x: number; z: number } | null {
  if (!world) return null;
  const st = profile.quests[q.id];
  if (st.s === 'pronta') return npcPos(q.giver);
  const o = q.objective;
  const h = outHero();
  switch (o.kind) {
    case 'uccidi':
      return nearestCamp(o.enemies, o.region, h.x, h.z);
    case 'raccogli': {
      let best: { x: number; z: number } | null = null;
      let bd = Infinity;
      for (const p of world.pickups) {
        if (p.kind !== 'reliquia' || p.item !== o.item) continue;
        const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
        if (d < bd) (bd = d), (best = { x: p.x, z: p.z });
      }
      return best;
    }
    case 'parla':
      return npcPos(o.npc);
    case 'esplora': {
      const left = o.places.filter((pl) => !st.seen?.includes(pl));
      const lm = MAP.landmarks.find((l) => l.id === left[0]);
      return lm ? { x: lm.x + 0.5, z: lm.y + 0.5 } : null;
    }
    case 'boss': {
      const l = LAIRS[o.enemy];
      return l ? { x: l.x + 0.5, z: l.y + 0.5 } : null;
    }
  }
}

function teamSlots() {
  return profile.team.map((id) => {
    const o = profile.heroes[id];
    return makeSlot(id, o.level, o.skin, o.skill, { skill2: o.skill2, grimoire: profile.grimoire, fame: profile.fame, arma: o.arma });
  });
}

function spawnPoint() {
  const p = profile.pos;
  if (p && walkable(MAP, Math.floor(p.x), Math.floor(p.z))) return p;
  return { x: MAP.start.x + 0.5, z: MAP.start.y + 0.5 };
}

/** Gli oggetti delle missioni compaiono sulla mappa solo finché servono. */
function syncQuestItems() {
  if (!world) return;
  for (const item of Object.keys(ITEM_NAMES)) {
    if (itemsNeeded(profile, item) > 0) world.addQuestItems(MAP.items.filter((i) => i.item === item));
    else world.dropQuestItems(item);
  }
}

function refreshMarks() {
  const marks: Record<string, string> = {};
  for (const n of MAP.npcs) marks[n.id] = npcMark(profile, n.id);
  view.setNpcMarks(marks);
}

/** Sul telefono: schermo intero e blocco in orizzontale, dove il browser lo permette. */
function goLandscape() {
  if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return;
  const o = window.screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  document.documentElement
    .requestFullscreen?.()
    .then(() => o.lock?.('landscape'))
    .catch(() => {});
}

function startWorld() {
  fixTeam(profile);
  if (!profile.team.length) return;
  goLandscape();
  run = newRunState();
  run.potions = Math.max(0, Math.min(MAX_POTIONS, Math.round(profile.potions)));
  world = new World(MAP, teamSlots(), randomSeed(), run, { bossesDown: profile.bosses, chestsLooted: profile.chests, needs: newNeeds(profile.hunger, profile.thirst) });
  refreshChests(world);
  world.autoAim = settings.autoTarget;
  // salvataggi rimasti bloccati su una missione già fatta (boss sconfitto prima di accettarla)
  settleDone(profile);
  const sp = spawnPoint();
  world.restoreTeam(sp.x, sp.z);
  syncQuestItems();
  world.addWeaponAltars(MAP.altars.filter((a) => !profile.armi.includes(a.arma)));
  screen = 'gioco';
  menuRoot.hidden = true;
  view.setOverworld(MAP);
  view.snapCamera(sp.x, sp.z);
  hud.attach(world);
  playMusic('cripta');
  paused = false;
  modal = false;
  region = null;
  profile.runs += 1;
  saveProfile(profile);
  refreshMarks();
  if (!Object.keys(profile.quests).length) {
    const touch = matchMedia('(pointer: coarse)').matches;
    hud.showHint(
      touch
        ? 'Trascina a sinistra per muoverti (tasto Corri per correre), tocca il tasto rosso per attaccare (tienilo premuto per la raffica). Lo zaino in alto apre la bisaccia. Parla con Nonna Berta: ha il “!” sopra la testa.'
        : 'WASD per muoverti, Maiusc per correre, J/Spazio o clic per attaccare, K e L abilità, U suprema, B para, F parla, I bisaccia. Tab apre il diario. Parla con Nonna Berta: ha il “!” sopra la testa.',
      10,
    );
  }
}

/** Mette al sicuro monete, pozioni e posizione nel profilo. */
function saveWorld() {
  if (!world || !run) return;
  profile.coins += world.coins;
  world.coins = 0;
  profile.kills += world.kills;
  world.kills = 0;
  profile.potions = run.potions;
  profile.hunger = Math.round(world.needs.hunger * 10) / 10;
  profile.thirst = Math.round(world.needs.thirst * 10) / 10;
  const oh = outHero();
  if (!oh.dead) profile.pos = { x: oh.x, z: oh.z };
  saveProfile(profile);
}

function leaveWorld() {
  if (outside) exitHouse();
  saveWorld();
  endCoop();
  hud.detach();
  world = null;
  run = null;
  modal = false;
  paused = false;
  show('hub');
}

/** Una sola scritta del luogo alla volta: una nuova prende il posto della precedente. */
let introEl: HTMLElement | null = null;
let introTimers: number[] = [];
function regionIntro(title: string, sub: string) {
  introTimers.forEach((t) => clearTimeout(t));
  introEl?.remove();
  const el = h('div', { class: 'floor-intro' }, h('b', null, title), h('span', null, sub));
  introEl = el;
  ui.append(el);
  introTimers = [window.setTimeout(() => el.classList.add('out'), 1700), window.setTimeout(() => el.remove(), 2300)];
}
/** regione in cui si sta entrando: diventa quella vera solo dopo esserci rimasti un attimo */
let pendingRegion: RegionId | null = null;
let pendingT = 0;
/** quando è stata annunciata l'ultima volta ogni regione (secondi di gioco) */
const announced = new Map<RegionId, number>();
let clock = 0;

/** Nuovo livello di fama: statistiche ricalcolate e squadra in forze. */
function applyFame(levels: number) {
  if (!world || levels <= 0) return;
  world.refreshTeam(teamSlots(), true);
  world.events.push({ k: 'boom', x: world.hero.x, z: world.hero.z, r: 2.6, color: '#ffd23f' });
  world.events.push({ k: 'testo', x: world.hero.x, z: world.hero.z, text: `FAMA ${profile.fame}!`, color: '#ffd23f' });
  hud.flash(`Fama ${profile.fame}! +${levels} punt${levels > 1 ? 'i' : 'o'} abilità: apri il Grimorio`, 'ult');
  play('vittoria');
}

function questNews(list: QuestDef[]) {
  for (const q of list) {
    const st = profile.quests[q.id];
    if (st.s === 'pronta') {
      hud.flash(`${q.title}: fatto! Torna da ${NPCS[q.giver].name}`, 'ult');
      play('campana');
    } else toast(`${q.title}: ${progressLabel(q, st)}`);
  }
  if (list.length) {
    refreshMarks();
    saveProfile(profile);
  }
}

function freezeInput() {
  if (!world) return;
  const i = world.input;
  i.mx = i.mz = 0;
  i.attack = i.attackTap = i.skill = i.skill2 = i.ult = i.use = i.potion = false;
  i.swap = null;
}

function openTalk(id: string) {
  if (!world || modal) return;
  questNews(onTalk(profile, id));
  hud.hideHint();
  modal = true;
  freezeInput();
  const t = talk(profile, id, (chatCount[id] = (chatCount[id] ?? -1) + 1));
  play('tap');
  dialogueBox(ui, t, (c) => {
    modal = false;
    if (!world || !run) return;
    if (c.kind === 'accetta') {
      if (!accept(profile, c.quest)) return;
      profile.track = c.quest;
      syncQuestItems();
      if (profile.quests[c.quest]?.s === 'pronta') {
        // l'avevi già fatta (es. il boss era già caduto): te la consegna subito, sorpreso
        refreshMarks();
        saveWorld();
        setTimeout(() => openTalk(id), 350);
        return;
      }
      hud.flash(`Nuova missione: ${QUEST_BY_ID[c.quest].title}`, '');
      play('campana');
    } else if (c.kind === 'consegna') {
      const q = QUEST_BY_ID[c.quest];
      const r = turnIn(profile, c.quest);
      if (!r) return;
      if (q.reward.potions) run.potions = Math.min(MAX_POTIONS, run.potions + q.reward.potions);
      if (profile.track === c.quest) delete profile.track;
      syncQuestItems();
      world.events.push({ k: 'testo', x: world.hero.x, z: world.hero.z, text: `+${q.reward.xp} XP`, color: '#9fe7ff' });
      hud.flash(`Ricompensa: ${q.reward.xp} XP e ${q.reward.coins} monete`, 'ult');
      play('forziere');
      if (q.reward.pack) setTimeout(() => toast('Hai ricevuto una busta: aprila al campo base'), 600);
      applyFame(r.levels);
      // se c'è il capitolo successivo, il personaggio continua a parlare
      if (npcMark(profile, id) === '!') setTimeout(() => openTalk(id), 450);
    } else if (c.kind === 'grimorio') openGrimoire();
    else if (c.kind === 'negozio') openShop(c.shop);
    else if (c.kind === 'cura') {
      world.restoreTeam();
      run.potions = Math.max(run.potions, 3);
      world.events.push({ k: 'boom', x: world.hero.x, z: world.hero.z, r: 2, color: '#7dff9a' });
      toast('Mirta rimette in forze la squadra e ti riempie la bisaccia');
      play('terme');
    }
    refreshMarks();
    saveWorld();
  });
}

/** Bottega o mercante: si compra con le monete del profilo (prima si mettono al sicuro quelle raccolte). */
function openShop(id: ShopId) {
  if (!world || !run) return;
  saveWorld();
  modal = true;
  freezeInput();
  hud.hideHint();
  if (id === 'galleria') {
    catalogDialog(ui, profile, {
      onClose: () => {
        modal = false;
      },
    });
    return;
  }
  const bought: string[] = [];
  shopDialog(ui, SHOPS[id], {
    coins: () => profile.coins,
    offers: () => stock(id, profile, { potions: run!.potions, hero: world?.team[world.active].def.id }),
    buy: (offer) => {
      if (!world || !run) return 'chiuso';
      const r = buy(id, offer, profile, { potions: run.potions, hero: world.team[world.active].def.id });
      if (typeof r === 'string') {
        toast(r);
        return r;
      }
      if (r.potions !== undefined) run.potions = r.potions;
      if (r.heal) {
        world.restoreTeam();
        world.events.push({ k: 'boom', x: world.hero.x, z: world.hero.z, r: 2, color: '#ffd166' });
      }
      if (r.weapon) bought.push(r.weapon);
      if (r.tech || r.level) world.refreshTeam(teamSlots());
      if (r.level) {
        world.events.push({ k: 'boom', x: world.hero.x, z: world.hero.z, r: 2.4, color: '#ffd166' });
        play('altare');
      }
      play(r.tech || r.weapon ? 'forziere' : 'moneta');
      toast(r.msg);
      saveWorld();
      return null;
    },
    // alla Scuola d'armi si vede (e si cambia) l'eroe in campo: le tecniche sono le sue
    team:
      id === 'maestro'
        ? () => world!.team.map((sl, i) => ({ name: sl.def.name, portrait: portrait(sl.def.id, sl.skin), active: i === world!.active, alive: sl.alive }))
        : undefined,
    swap: (i) => !!world && world.doSwap(i, true),
    onClose: () => {
      modal = false;
      refreshMarks();
      // le armi comprate si possono dare subito a un eroe, come quelle trovate
      for (const w of bought) if (ARMA_BY_ID[w]) weaponQueue.push(ARMA_BY_ID[w]);
      showNextWeapon();
    },
  });
}

/**
 * Si entra in casa: il mondo aperto resta da parte (con l'eroe davanti alla porta) e la squadra
 * passa in una piccola mappa a sé, la casa, dove si gira col personaggio. Si esce dalla porta.
 */
function enterHouse() {
  if (!world || !run || outside || modal) return;
  if (coop) {
    toast('In due non si entra in casa: fallo quando giochi da solo');
    return;
  }
  saveWorld();
  profile.casa = { visite: (profile.casa?.visite ?? 0) + 1, mobili: profile.casa?.mobili ?? [] };
  saveProfile(profile);
  outside = world;
  const home = new World(HOUSE, outside.team, randomSeed(), run, { active: outside.active, needs: outside.needs, safe: true });
  home.autoAim = settings.autoTarget;
  home.hero.face = Math.PI;
  world = home;
  inside = HOUSE;
  insideBld = null;
  nearNpc = null;
  view.questGoal = null;
  view.enterHouse(HOUSE);
  view.snapCamera(HOUSE.start.x + 0.5, HOUSE.start.y + 0.5);
  hud.attach(home);
  // in casa la minimappa del mondo non serve
  hud.minimap.style.visibility = 'hidden';
  play('arrivo');
  regionIntro('Casa tua', 'Riposa, cucina, cambiati e salva');
  if ((profile.casa?.visite ?? 0) <= 1) hud.showHint('Letto: squadra in salute. Camino e sidro: bonus. Cucina: pozione. Armadio: vestiti. Baule: armi. Libreria: esperienza. Diario: salvataggi.', 9);
}

/**
 * Si entra in un edificio del mondo (rovina, chiesa, torre): come la casa, ma con mostri e bauli.
 * I mostri tornano dopo un po' (RESPAWN_SECS) da quando l'edificio è stato ripulito.
 */
function enterBuilding(id: number) {
  if (!world || !run || outside || modal) return;
  const b = MAP.buildings[id];
  if (!b) return;
  if (coop) {
    toast('In due si resta all’aperto: gli edifici si esplorano da soli');
    return;
  }
  saveWorld();
  const cleared = profile.edifici[String(id)];
  const withEnemies = !(cleared !== undefined && profile.tempo - cleared < RESPAWN_SECS);
  if (!withEnemies) {
    /* ancora vuoto */
  } else if (cleared !== undefined) delete profile.edifici[String(id)];
  const data = generateInterior(b, withEnemies);
  outside = world;
  const w = new World(data, outside.team, randomSeed(), run, { active: outside.active, needs: outside.needs, region: b.region });
  w.autoAim = settings.autoTarget;
  w.hero.face = Math.PI;
  if (withEnemies && b.kind !== 'rovina') w.promoteElite();
  refreshChests(w);
  world = w;
  inside = data;
  insideBld = b;
  nearNpc = null;
  view.questGoal = null;
  view.enterHouse(data);
  view.snapCamera(data.start.x + 0.5, data.start.y + 0.5);
  hud.attach(w);
  hud.minimap.style.visibility = 'hidden';
  play('arrivo');
  const n = w.enemiesLeft();
  regionIntro(b.name, n ? `${n} mostri · livello ${b.tier}` : 'Per ora è tranquillo');
}

function exitHouse() {
  if (!outside || !world) return;
  const room = world;
  const keep = room.hero.buffs.filter((b) => b.id === 'camino');
  outside.coins += room.coins;
  outside.kills += room.kills;
  world = outside;
  outside = null;
  view.leaveHouse();
  // fuori, davanti alla porta da cui si è entrati
  let x: number;
  let z: number;
  if (insideBld) {
    x = insideBld.door.x + 0.5;
    z = insideBld.door.y + 1.4;
  } else {
    const door = world.props.find((p) => p.kind === 'casa');
    x = door ? door.x + 1 : world.hero.x;
    z = door ? door.z + 0.9 : world.hero.z;
  }
  inside = HOUSE;
  insideBld = null;
  region = null;
  world.rejoin(room.active, x, z, 0);
  world.hero.buffs.push(...keep);
  view.snapCamera(x, z);
  hud.attach(world);
  hud.minimap.style.visibility = '';
  play('arrivo');
  saveWorld();
}

/** Chiude i bauli aperti da poco e riapre quelli il cui tempo è passato (vale per mondo ed edifici). */
function refreshChests(w: World) {
  for (const p of w.props) {
    if (p.kind !== 'scrigno' || !p.key) continue;
    const t = profile.bauli[p.key];
    const shut = t !== undefined && profile.tempo - t < RESPAWN_SECS;
    if (t !== undefined && !shut) {
      delete profile.bauli[p.key];
      lootLeft.delete(p.key);
    }
    // un baule lasciato a metà resta aperto (e si può riaprire per prendere il resto)
    p.used = shut && !lootLeft.has(p.key);
  }
}

function hashKey(k: string) {
  let x = 2166136261;
  for (let i = 0; i < k.length; i++) x = Math.imul(x ^ k.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** Baule aperto: bottino accanto alla bisaccia. Quello che non entra resta dentro. */
function openChest(key: string, tier: number, name: string, rich: boolean) {
  if (!world || !run || modal) return;
  const w = world;
  const r = run;
  let loot = lootLeft.get(key);
  if (!loot) {
    const rng = new Rng(hashKey(key) ^ Math.floor(profile.tempo));
    loot = rollLoot(tier, () => rng.next(), rich);
    if (profile.bauli[key] === undefined) profile.bauli[key] = profile.tempo;
  }
  const l = loot;
  modal = true;
  freezeInput();
  hud.hideHint();
  lootDialog(ui, {
    name,
    loot: l,
    inv: () => profile.inv,
    potions: () => r.potions,
    maxPotions: MAX_POTIONS,
    take: (id, n) => {
      if (id === 'monete') {
        w.coins += n;
        return n;
      }
      if (id === 'pozione') {
        const k = Math.max(0, Math.min(n, MAX_POTIONS - r.potions));
        r.potions += k;
        return k;
      }
      return addItem(profile.inv, id, n);
    },
    onClose: () => {
      modal = false;
      if (l.coins || l.potions || l.items.length) {
        lootLeft.set(key, l);
        toast('Quello che hai lasciato resta nel baule');
      } else lootLeft.delete(key);
      refreshChests(w);
      saveWorld();
    },
  });
}

/** La bisaccia: usa e getta oggetti; il gioco resta fermo mentre è aperta. */
function openInventory() {
  if (!world || !run || modal || paused) return;
  const r = run;
  modal = true;
  freezeInput();
  hud.hideHint();
  inventoryDialog(ui, {
    inv: () => profile.inv,
    potions: () => r.potions,
    maxPotions: MAX_POTIONS,
    needs: () => world!.needs,
    use: (id) => {
      const w = world;
      if (!w) return 'chiuso';
      if (id === 'pozione') {
        if (coop?.role === 'guest') {
          w.input.potion = true;
          return null;
        }
        return w.usePotion() ? null : 'Non serve adesso';
      }
      const why = w.itemBlock(id);
      if (why) return why;
      if (!removeItem(profile.inv, id, 1)) return 'Non ne hai più';
      // in due chi si è unito manda l'oggetto a chi ospita, che lo applica alla sua squadra
      if (coop?.role === 'guest') {
        coop.link.send({ t: 'usa', id });
        saveProfile(profile);
        return null;
      }
      w.useItem(id);
      // gli effetti si vedono subito anche se il gioco è fermo
      handleEvents(w.events);
      return null;
    },
    drop: (id) => {
      removeItem(profile.inv, id, 1);
      saveProfile(profile);
    },
    sort: () => sortInv(profile.inv),
    onClose: () => {
      modal = false;
      saveWorld();
    },
  });
}

function openGrimoire() {
  modal = true;
  freezeInput();
  grimoireDialog(ui, profile, {
    save: () => saveProfile(profile),
    toast,
    heroId: world ? world.team[world.active].def.id : undefined,
    onChange: () => world?.refreshTeam(teamSlots()),
    onClose: () => (modal = false),
  });
}

// ───────────────────────── armi ─────────────────────────

const weaponQueue: ArmaDef[] = [];

/** Un'arma trovata: va nell'Armeria e si può dare subito a un eroe della squadra. */
function grantWeapon(a: ArmaDef | undefined) {
  if (!a || profile.armi.includes(a.id)) return;
  profile.armi.push(a.id);
  saveWorld();
  weaponQueue.push(a);
  showNextWeapon();
}

function showNextWeapon() {
  if (!world || modal || paused) return;
  const a = weaponQueue.shift();
  if (!a) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  weaponFoundDialog(ui, profile, a, (heroId) => {
    modal = false;
    if (heroId) equipWeapon(heroId, a.id);
    else toast(`${a.name} è nell’Armeria`);
    setTimeout(showNextWeapon, 250);
  });
}

function equipWeapon(heroId: string, armaId: string) {
  for (const id of Object.keys(profile.heroes)) if (profile.heroes[id].arma === armaId) delete profile.heroes[id].arma;
  profile.heroes[heroId].arma = armaId;
  saveProfile(profile);
  if (!world) return;
  world.refreshTeam(teamSlots());
  const a = ARMA_BY_ID[armaId];
  if (world.team[world.active].def.id === heroId) {
    world.events.push({ k: 'boom', x: world.hero.x, z: world.hero.z, r: 1.8, color: a.glow ?? '#ffe9a0' });
    world.events.push({ k: 'testo', x: world.hero.x, z: world.hero.z, text: a.name, color: a.glow ?? '#ffe9a0' });
  } else toast(`${heroById(heroId).name} impugna ${a.name}`);
}

/** Primo saccheggio di un forziere del mondo: l'arma della sua regione, in ordine. */
function lootChest(idx: number) {
  if (profile.chests.includes(idx)) return;
  profile.chests.push(idx);
  const c = MAP.chests[idx];
  const reg = regionOf(MAP, c.x + 0.5, c.y + 0.5);
  const rank = MAP.chests.slice(0, idx).filter((o) => regionOf(MAP, o.x + 0.5, o.y + 0.5) === reg).length;
  const a = chestPool(reg)[rank];
  if (a) grantWeapon(a);
  else {
    run!.potions = Math.min(MAX_POTIONS, run!.potions + 1);
    toast('Nel forziere c’è anche una pozione');
    saveWorld();
  }
}

function openArmory() {
  if (!world || modal || paused) return;
  modal = true;
  freezeInput();
  armoryDialog(ui, profile, {
    save: () => saveProfile(profile),
    heroId: world.team[world.active].def.id,
    onChange: () => world?.refreshTeam(teamSlots()),
    onClose: () => {
      modal = false;
      showNextWeapon();
    },
  });
}

function drawMarkers(g: CanvasRenderingContext2D, sx: number, sy: number, k: number, full: boolean) {
  if (!world) return;
  const dot = (x: number, z: number, r: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(Math.round((x - sx) * k - r), Math.round((z - sy) * k - r), r * 2, r * 2);
  };
  if (!full)
    for (const u of world.units) {
      if (u.team !== 'mostri' || u.dead) continue;
      dot(u.x, u.z, u.boss ? 3 : 1.5, u.boss ? '#ff3030' : '#d04040');
    }
  for (const [id, l] of Object.entries(LAIRS)) if (!profile.bosses.includes(id)) dot(l.x + 0.5, l.y + 0.5, full ? 3 : 3, '#ff3030');
  // forzieri che custodiscono ancora un'arma (oro) e altari delle armi leggendarie (viola)
  MAP.chests.forEach((c, i) => {
    if (!profile.chests.includes(i)) dot(c.x + 0.5, c.y + 0.5, 1.5, '#ffd23f');
  });
  for (const a of MAP.altars) if (!profile.armi.includes(a.arma)) dot(a.x + 0.5, a.y + 0.5, 2.5, '#c77dff');
  // edifici esplorabili: azzurro se ci sono mostri, grigio se ripuliti da poco
  for (const b of MAP.buildings) {
    const t = profile.edifici[String(b.id)];
    const calm = t !== undefined && profile.tempo - t < RESPAWN_SECS;
    const r = full ? 3.5 : 2.5;
    dot(b.door.x + 0.5, b.door.y - b.h / 2, r + 1, '#000000');
    dot(b.door.x + 0.5, b.door.y - b.h / 2, r, calm ? '#8a8a96' : '#7fb8ff');
  }
  for (const n of MAP.npcs) {
    const m = npcMark(profile, n.id);
    const trader = MERCHANTS.some((x) => x.shop === n.id);
    dot(n.x + 0.5, n.y + 0.5, m || trader ? 2.5 : 1.5, m === '?' ? '#7dff9a' : m === '!' ? '#ffd23f' : trader ? '#5ce1e6' : '#c8c0b0');
  }
  if (target) {
    const blink = Math.floor(performance.now() / 300) % 2 === 0;
    dot(target.x, target.z, 3.5, blink ? '#ffd23f' : '#ff9a2a');
  }
  // l'eroe: punto bianco con il muso verso dove guarda
  const h = outHero();
  dot(h.x, h.z, 2.5, '#ffffff');
  dot(h.x + Math.sin(h.face) * (3 / k), h.z + Math.cos(h.face) * (3 / k), 1, '#ffffff');
}

function drawMinimap() {
  if (!world) return;
  const cv = hud.minimap;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const k = 3;
  const vw = cv.width / k;
  const vh = cv.height / k;
  const sx = Math.max(0, Math.min(MAP.w - vw, outHero().x - vw / 2));
  const sy = Math.max(0, Math.min(MAP.h - vh, outHero().z - vh / 2));
  g.drawImage(minimapBase, sx, sy, vw, vh, 0, 0, cv.width, cv.height);
  drawMarkers(g, sx, sy, k, false);
}

/**
 * Mappa intera, a tutta finestra. "mondo": regioni, villaggio, luoghi, boss, mercanti, forzieri.
 * "villaggio": le botteghe con il nome, la casa e gli abitanti. Le scritte non si sovrappongono:
 * ognuna prova sotto, sopra, a destra e a sinistra del suo segno e salta se non c'è posto.
 */
/** Il riquadro del villaggio: tutte le botteghe e gli abitanti, con un po' di margine. */
const villageBox = (() => {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const ho of MAP.houses) if (ho.shop) xs.push(ho.x, ho.x + ho.w), ys.push(ho.y, ho.y + ho.h);
  for (const n of MAP.npcs) if (Math.hypot(n.x - VILLAGE.x, n.y - VILLAGE.y) < 34) xs.push(n.x), ys.push(n.y);
  const pad = 4;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad };
})();

function drawWorldMap(cv: HTMLCanvasElement, mode: MapMode, view: MapView) {
  if (!world) return;
  const g = cv.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  const W = cv.width;
  const H = cv.height;
  // scala di partenza: il mondo intero in larghezza, o il villaggio intero con tutte le botteghe
  const vb = villageBox;
  const k0 = mode === 'villaggio' ? Math.min(W / (vb.x1 - vb.x0), H / (vb.y1 - vb.y0)) : Math.min(W / MAP.w, H / MAP.h);
  const k = k0 * view.zoom;
  const hero0 = outHero();
  const v2 = view as MapView & { onHero?: boolean };
  if (v2.onHero) {
    view.cx = hero0.x;
    view.cy = hero0.z;
    v2.onHero = false;
  }
  if (view.cx === null || view.cy === null) {
    view.cx = mode === 'villaggio' ? (vb.x0 + vb.x1) / 2 : W / k0 / 2;
    view.cy = mode === 'villaggio' ? (vb.y0 + vb.y1) / 2 : H / k0 / 2;
  }
  // la mappa non esce mai dal riquadro: il centro resta dove si vede ancora terra
  const hw = W / k / 2;
  const hhv = H / k / 2;
  view.cx = MAP.w > hw * 2 ? Math.max(hw, Math.min(MAP.w - hw, view.cx)) : MAP.w / 2;
  view.cy = MAP.h > hhv * 2 ? Math.max(hhv, Math.min(MAP.h - hhv, view.cy)) : MAP.h / 2;
  view.k = k;
  const sx = view.cx - hw;
  const sy = view.cy - hhv;
  g.fillStyle = '#0a0709';
  g.fillRect(0, 0, W, H);
  g.drawImage(minimapBase, sx, sy, W / k, H / k, 0, 0, W, H);
  // vignettatura ai bordi, come una pergamena vecchia
  const vg = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,6,4,0.55)');
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  const P = (x: number, z: number) => [(x - sx) * k, (z - sy) * k] as const;
  const t = performance.now() / 1000;
  // sullo schermo piccolo la mappa si rimpicciolisce: scritte e segni crescono per restare leggibili
  const fs = Math.min(2, Math.max(1, (W / (cv.clientWidth || W)) * 0.7));
  const taken: [number, number, number, number][] = [];
  // i tasti dello zoom stanno sopra la mappa in basso a destra: lì le scritte non vanno
  const zb = cv.parentElement?.querySelector('.map-zoom')?.getBoundingClientRect();
  const cr = cv.getBoundingClientRect();
  if (zb && cr.width > 0) {
    const sc = W / cr.width;
    taken.push([(zb.left - cr.left - 6) * sc, (zb.top - cr.top - 6) * sc, (zb.width + 12) * sc, (zb.height + 12) * sc]);
  }
  const free = (r: [number, number, number, number]) => r[0] > 2 && r[1] > 2 && r[0] + r[2] < W - 2 && r[1] + r[3] < H - 2 && !taken.some((o) => r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1]);
  const label = (text: string, x: number, y: number, size0: number, color: string, off = 10, center = false) => {
    const size = Math.round(size0 * fs);
    off *= fs;
    g.font = `700 ${size}px "Pixelify Sans", sans-serif`;
    const w = g.measureText(text).width + 6;
    const hh = size + 4;
    const tries: [number, number][] = center ? [[x - w / 2, y - hh / 2], [x - w / 2, y - hh / 2 - hh], [x - w / 2, y + hh / 2], [x - w / 2 - w / 3, y - hh / 2], [x - w / 2 + w / 3, y - hh / 2], [x - w / 2, y - hh / 2 - 2 * hh], [x - w / 2, y + hh * 1.5]] : [[x - w / 2, y + off], [x - w / 2, y - off - hh], [x + off, y - hh / 2], [x - off - w, y - hh / 2]];
    // l'ancora deve vedersi; la scritta poi si sposta dentro il riquadro, mai tagliata dal bordo
    if (x < -4 || y < -4 || x > W + 4 || y > H + 4) return false;
    for (const [tx, ty] of tries) {
      const rx = Math.max(4, Math.min(W - w - 4, tx));
      const ry = Math.max(4, Math.min(H - hh - 4, ty));
      const r: [number, number, number, number] = [rx, ry, w, hh];
      if (!free(r)) continue;
      taken.push(r);
      g.textAlign = 'left';
      g.textBaseline = 'top';
      g.lineJoin = 'round';
      g.lineWidth = Math.max(3, size / 4);
      g.strokeStyle = 'rgba(8,5,4,0.92)';
      g.strokeText(text, rx + 3, ry + 2);
      g.fillStyle = color;
      g.fillText(text, rx + 3, ry + 2);
      return true;
    }
    return false;
  };
  const reserve = (x: number, y: number, r: number) => taken.push([x - r, y - r, r * 2, r * 2]);
  /** spillo: cerchio con il bordo scuro e un segno dentro */
  const pin = (x0: number, y0: number, r0: number, color: string, glyph = '') => {
    const r = r0 * fs;
    // fuori dal riquadro non si disegna; vicino al bordo entra tutto, mai mezzo tagliato
    if (x0 < -r || y0 < -r || x0 > W + r || y0 > H + r) return;
    const x = Math.max(r + 3, Math.min(W - r - 3, x0));
    const y = Math.max(r + 3, Math.min(H - r - 3, y0));
    g.beginPath();
    g.arc(x, y + 1.5, r + 2, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0,0,0,0.6)';
    g.fill();
    g.beginPath();
    g.arc(x, y, r + 1.5, 0, Math.PI * 2);
    g.fillStyle = '#1a1210';
    g.fill();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = color;
    g.fill();
    if (glyph) {
      g.font = `700 ${Math.round(r * 1.5)}px "Pixelify Sans", sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#1a1210';
      g.fillText(glyph, x, y + 1);
    }
    reserve(x, y, r + 2);
  };
  const village = mode === 'villaggio';
  // prima i segni (che riservano il loro posto), poi le scritte, dalla più importante
  const labels: [string, number, number, number, string, number, boolean?][] = [];
  // eroe: freccia bianca che pulsa, nella direzione in cui guarda
  const hh = outHero();
  const [hx, hy] = P(hh.x, hh.z);
  const pulse = 1 + Math.sin(t * 5) * 0.15;
  g.beginPath();
  g.arc(hx, hy, 13 * pulse, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(255,255,255,0.5)';
  g.lineWidth = 2;
  g.stroke();
  g.save();
  g.translate(hx, hy);
  g.rotate(-hh.face + Math.PI);
  g.beginPath();
  g.moveTo(0, -10);
  g.lineTo(7, 8);
  g.lineTo(0, 4);
  g.lineTo(-7, 8);
  g.closePath();
  g.fillStyle = '#ffffff';
  g.strokeStyle = '#1a1210';
  g.lineWidth = 3;
  g.stroke();
  g.fill();
  g.restore();
  reserve(hx, hy, 12);
  labels.push(['Tu', hx, hy, 15, '#ffffff', 14]);
  if (target) {
    const [tx, ty] = P(target.x, target.z);
    const r = 8 + Math.sin(t * 6) * 2;
    g.beginPath();
    g.arc(tx, ty, r + 6, 0, Math.PI * 2);
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 3;
    g.stroke();
    pin(tx, ty, 7, '#ffd23f', '!');
    const q = tracked(profile);
    if (q) labels.push([q.title, tx, ty, 14, '#ffd23f', 14]);
  }
  if (village) {
    for (const ho of MAP.houses) {
      if (!ho.shop) continue;
      const [x, y] = P(ho.x + ho.w / 2, ho.y + ho.h / 2);
      const casa = ho.shop === 'casa';
      const def = casa ? null : SHOPS[ho.shop as ShopId];
      pin(x, y, 10, casa ? '#ffffff' : def!.color, casa ? '⌂' : '$');
      labels.push([casa ? 'Casa tua' : def!.name, x, y, 15, casa ? '#ffffff' : def!.color, 14]);
    }
  } else {
    // regioni: il nome al centro dei loro accampamenti
    const seen = new Set<string>();
    for (const c of MAP.camps) {
      if (seen.has(c.region) || c.boss) continue;
      seen.add(c.region);
      const cs = MAP.camps.filter((x) => x.region === c.region && !x.boss);
      const [x, y] = P(cs.reduce((a, x) => a + x.x, 0) / cs.length, cs.reduce((a, x) => a + x.y, 0) / cs.length);
      labels.push([REGIONS[c.region].name.toUpperCase(), x, y, Math.max(12, Math.min(22, Math.round(k * 9))), '#f2e6c8', 0, true]);
    }
    const [vx, vy] = P(VILLAGE.x + 0.5, VILLAGE.y + 0.5);
    pin(vx, vy - 26, 9, '#ffd166', '♜');
    labels.unshift(['Pietranera', vx, vy - 26, 20, '#ffd166', 13]);
    for (const l of MAP.landmarks) {
      const [x, y] = P(l.x + 0.5, l.y + 0.5);
      pin(x, y, 5, '#c8c0b0');
      labels.push([l.name, x, y, 13, '#e0d6c0', 8]);
    }
    for (const [id, l] of Object.entries(LAIRS)) {
      if (profile.bosses.includes(id)) continue;
      const [x, y] = P(l.x + 0.5, l.y + 0.5);
      pin(x, y, 8, '#ff3030', '☠');
      labels.push([ENEMY_BY_ID[id]?.name ?? 'Boss', x, y, 13, '#ff8a80', 11]);
    }
    for (const m of MERCHANTS) {
      const n = MAP.npcs.find((x) => x.id === m.shop);
      if (!n) continue;
      const [x, y] = P(n.x + 0.5, n.y + 0.5);
      pin(x, y, 7, '#5ce1e6', '$');
      labels.push([SHOPS[m.shop].name, x, y, 13, '#9ff3f5', 10]);
    }
    MAP.chests.forEach((c, i) => {
      if (profile.chests.includes(i)) return;
      const [x, y] = P(c.x + 0.5, c.y + 0.5);
      g.fillStyle = '#1a1210';
      g.fillRect(x - 5, y - 4, 10, 8);
      g.fillStyle = '#ffd23f';
      g.fillRect(x - 4, y - 3, 8, 6);
      g.fillStyle = '#8a5a1a';
      g.fillRect(x - 4, y - 1, 8, 1);
      reserve(x, y, 5);
    });
    for (const a of MAP.altars) {
      if (profile.armi.includes(a.arma)) continue;
      const [x, y] = P(a.x + 0.5, a.y + 0.5);
      pin(x, y, 6, '#c77dff', '✦');
    }
  }
  // abitanti: "!" missione nuova, "?" da consegnare; nel villaggio anche i loro nomi
  for (const n of MAP.npcs) {
    if (MERCHANTS.some((m) => m.shop === n.id)) continue;
    const [x, y] = P(n.x + 0.5, n.y + 0.5);
    if (x < 0 || y < 0 || x > W || y > H) continue;
    const m = npcMark(profile, n.id);
    if (m) {
      pin(x, y, village ? 8 : 6, m === '?' ? '#7dff9a' : '#ffd23f', m);
      if (village) labels.push([NPCS[n.id]?.name ?? '', x, y, 13, m === '?' ? '#9dffb4' : '#ffe27a', 11]);
    } else if (village) {
      g.fillStyle = '#1a1210';
      g.fillRect(x - 3, y - 3, 6, 6);
      g.fillStyle = '#c8c0b0';
      g.fillRect(x - 2, y - 2, 4, 4);
    }
  }
  for (const [text, x, y, size, color, off, center] of labels) label(text, x, y, size, color, off, center);
}

function openMap() {
  if (!world || modal || paused) return;
  modal = true;
  freezeInput();
  mapDialog(ui, {
    draw: drawWorldMap,
    onClose: () => {
      modal = false;
    },
  });
}

function openJournal() {
  if (!world || modal || paused) return;
  modal = true;
  freezeInput();
  journalDialog(ui, profile, {
    map: () => openMap(),
    track: (id) => {
      profile.track = id;
      saveProfile(profile);
    },
    grimoire: () => openGrimoire(),
    armory: () => openArmory(),
    onClose: () => {
      if (!document.querySelector('.modal.grimoire')) modal = false;
    },
  });
}

/** Controlli del mondo aperto: regione, luoghi, NPC vicini, missione seguita. */
function worldTick(dt: number) {
  if (!world || !run) return;
  const h = world.hero;
  profile.tempo += dt;
  // i bauli si riempiono di nuovo col tempo: si controlla ogni tanto
  chestT += dt;
  if (chestT > 3) {
    chestT = 0;
    refreshChests(world);
  }
  if (outside) {
    // dentro casa o in un edificio: niente regioni, NPC o minimappa; si esce anche camminando oltre la porta
    nearNpc = null;
    if (insideBld && profile.edifici[String(insideBld.id)] === undefined && world.enemiesLeft() === 0) {
      profile.edifici[String(insideBld.id)] = profile.tempo;
      hud.flash(`${insideBld.name}: ripulita!`, 'ult');
      play('vittoria');
      saveProfile(profile);
    }
    if (h.z > inside.door.y + 0.2) {
      world.input.mz = 0;
      exitHouse();
    }
    return;
  }
  // parlare ha la precedenza sull'oggetto vicino
  let best: string | null = null;
  let bd = 2.2;
  for (const n of MAP.npcs) {
    const d = Math.hypot(n.x + 0.5 - h.x, n.y + 0.5 - h.z);
    if (d < bd) (bd = d), (best = n.id);
  }
  nearNpc = h.dead ? null : best;
  if (nearNpc && world.input.use) {
    world.input.use = false;
    openTalk(nearNpc);
    return;
  }
  tickT += dt;
  flushT += dt;
  if (flushT > 4) {
    flushT = 0;
    saveWorld();
  }
  if (tickT < 0.2) return;
  tickT = 0;
  clock += 0.2;
  const r = regionOf(MAP, h.x, h.z);
  // sul confine fra due regioni non si annuncia nulla finché non ci si entra davvero
  if (r !== region) {
    if (r === pendingRegion) pendingT += 0.2;
    else (pendingRegion = r), (pendingT = 0);
  } else pendingRegion = null;
  if (r !== region && (region === null || pendingT >= 0.8)) {
    const first = region === null;
    region = r;
    pendingRegion = null;
    const def = REGIONS[r];
    const recent = clock - (announced.get(r) ?? -99) < 20;
    announced.set(r, clock);
    if (!recent) regionIntro(def.name, def.enemies.length ? `Mostri di livello ${def.tier}${def.tier > profile.fame + 2 ? ' · pericoloso!' : ''}` : 'Zona sicura');
    if (!first && !recent) play('arrivo');
    playMusic(def.tier >= 6 ? 'boss' : def.enemies.length ? 'cripta' : 'menu');
  }
  for (const lm of MAP.landmarks) if (Math.hypot(lm.x + 0.5 - h.x, lm.y + 0.5 - h.z) < 3.5) questNews(onVisit(profile, lm.id));
  drawMinimap();
}

function hudInfo() {
  const q = tracked(profile, profile.track);
  let quest: { title: string; label: string; ready: boolean; angle: number | null; dist: number } | null = null;
  target = null;
  view.questGoal = null;
  if (q) {
    target = questTarget(q);
    const st = profile.quests[q.id];
    if (target) view.questGoal = { x: target.x, z: target.z, ready: st.s === 'pronta', icon: st.s === 'pronta' ? '?' : q.main ? '★' : '◆', title: q.title };
    quest = { title: q.main ? `★ ${q.title}` : q.title, label: progressLabel(q, st), ready: st.s === 'pronta', angle: null, dist: 0 };
  } else {
    const giver = nextGiver(profile);
    if (giver) {
      target = npcPos(giver);
      if (target) view.questGoal = { x: target.x, z: target.z, ready: false, icon: '!', title: `Parla con ${NPCS[giver].name}` };
      quest = { title: 'Nuova missione', label: `Parla con ${NPCS[giver].name}`, ready: false, angle: null, dist: 0 };
    }
  }
  if (quest && target && world) {
    const dx = target.x - world.hero.x;
    const dz = target.z - world.hero.z;
    quest.angle = Math.atan2(dx, -dz);
    quest.dist = Math.hypot(dx, dz);
  }
  if (outside) {
    // in casa la missione resta scritta, ma niente freccia né segnalino
    view.questGoal = null;
    if (quest) quest.angle = null;
  }
  const r = REGIONS[region ?? 'villaggio'];
  return {
    coins: profile.coins,
    region: insideBld ? insideBld.name : outside ? 'Casa tua' : r.name,
    tier: insideBld ? insideBld.tier : outside || !r.enemies.length ? 0 : r.tier,
    fame: profile.fame,
    xp: profile.xp,
    xpNext: profile.fame >= FAME_CAP ? 0 : xpToNext(profile.fame),
    points: profile.points,
    npc: nearNpc ? NPCS[nearNpc].name : null,
    quest,
  };
}

function defeated() {
  if (!world) return;
  saveWorld();
  play('sconfitta');
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small result', role: 'dialog' },
      h('h2', null, 'La squadra è caduta'),
      h('p', { class: 'result-tip' }, 'Vi risvegliate a Pietranera, nella casa di Mirta. Monete, esperienza e missioni restano vostre.'),
      h('p', { class: 'result-tip' }, REGIONS[region ?? 'prati'].tier > profile.fame + 2 ? 'Quella zona è ancora troppo forte: sali di fama con le missioni più vicine.' : 'Usa le abilità e bevi una pozione quando la vita è bassa.'),
      h(
        'button',
        {
          class: 'btn primary wide',
          type: 'button',
          onclick: () => {
            box.remove();
            if (!world) return;
            if (outside) exitHouse();
            world.restoreTeam(MAP.start.x + 0.5, MAP.start.y + 0.5);
            view.snapCamera(MAP.start.x + 0.5, MAP.start.y + 0.5);
            paused = false;
            saveWorld();
          },
        },
        'Risvegliati al villaggio',
      ),
    ),
  );
  ui.append(box);
}

function pauseMenu() {
  if (!world || paused || modal) return;
  paused = true;
  freezeInput();
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small pause', role: 'dialog', 'aria-label': 'Pausa' },
      h('h2', null, 'Pausa'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => ((paused = false), box.remove(), showNextWeapon()) }, 'Riprendi'),
      h('button', { class: 'btn wide', type: 'button', onclick: () => ((paused = false), box.remove(), openArmory()) }, `Armeria (${profile.armi.length})`),
      h('button', { class: 'btn wide', type: 'button', onclick: () => ((paused = false), box.remove(), openSaves()) }, 'Salvataggi'),
      h('button', { class: 'btn wide', type: 'button', onclick: () => ((paused = false), box.remove(), openOptions()) }, 'Opzioni'),
      h(
        'button',
        {
          class: 'btn wide',
          type: 'button',
          onclick: () => {
            profile.sound = !profile.sound;
            setSound(profile.sound);
            saveProfile(profile);
            (box.querySelector('.snd') as HTMLElement).textContent = profile.sound ? 'Suono: sì' : 'Suono: no';
          },
        },
        h('span', { class: 'snd' }, profile.sound ? 'Suono: sì' : 'Suono: no'),
      ),
      h('button', { class: 'btn ghost wide', type: 'button', onclick: () => (box.remove(), leaveWorld()) }, 'Torna al campo base (salva)'),
    ),
  );
  ui.append(box);
}

/** Eventi che riguardano solo la squadra di un giocatore (scritte dell'HUD, oggetti, porte). */
const OWN_ONLY = new Set(['abilita', 'caduto', 'scambio', 'casa', 'esci', 'forziere', 'arma', 'raccolto', 'riposo', 'mobile', 'scrigno', 'edificio', 'fame', 'consumo', 'stanco']);

function handleEvents(events: GameEvent[]) {
  if (!world) return;
  if (coop) {
    // in due ognuno vede tutti gli effetti, ma le scritte e gli oggetti della squadra solo se sono suoi
    const mineIsP2 = coop.role === 'guest';
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i] as GameEvent & { p2?: boolean };
      if (OWN_ONLY.has(e.k) && !!e.p2 !== mineIsP2) events.splice(i, 1);
      else if (mineIsP2 && (e.k === 'forziere' || e.k === 'arma' || e.k === 'raccolto' || e.k === 'casa' || e.k === 'esci' || e.k === 'scrigno' || e.k === 'edificio')) events.splice(i, 1);
    }
  }
  view.consume(events);
  for (const e of events) {
    if (e.k === 'suono') {
      play(e.s);
    } else if (e.k === 'colpo') {
      // fermo-immagine solo quando il colpo arriva davvero: più lungo per critici e colpi finali.
      // Un colpo durante un fermo già in corso non lo allunga (sennò la raffica si inchioda).
      if (hitStop <= 0) hitStop = e.power === 3 ? 0.09 : e.power === 2 ? 0.065 : 0.045;
    } else if (e.k === 'incudine') hitStop = Math.max(hitStop, 0.13);
    else if (e.k === 'urto' && e.big) hitStop = Math.max(hitStop, 0.06);
    else if (e.k === 'impatto-scudo') hitStop = Math.max(hitStop, 0.07);
    else if (e.k === 'parata') {
      hitStop = Math.max(hitStop, e.perfect ? 0.12 : 0.04);
      if (settings.vibrate) navigator.vibrate?.(e.perfect ? [30, 30, 60] : 20);
    }
    else if (e.k === 'unico-colpo') hitStop = Math.max(hitStop, 0.08);
    else if (e.k === 'rilascio' && (e.ult || e.pose === 'schianto' || e.pose === 'ruggito')) hitStop = Math.max(hitStop, e.ult ? 0.1 : 0.07);
    else if (e.k === 'abilita') hud.flash(e.name, e.ult ? 'ult' : '');
    else if (e.k === 'caduto') hud.flash(`${world.team[e.slot].def.name} è a terra!`, 'bad');
    else if (e.k === 'uccisione') {
      const up = grantXp(profile, e.xp);
      if (e.boss && !profile.bosses.includes(e.defId)) {
        profile.bosses.push(e.defId);
        hud.flash(`${ENEMY_BY_ID[e.defId].name} sconfitto!`, 'ult');
        play('vittoria');
        const bw = bossWeapon(e.defId);
        if (bw) setTimeout(() => grantWeapon(bw), 1200);
      }
      questNews(onKill(profile, e.defId, e.region));
      applyFame(up);
    } else if (e.k === 'forziere') lootChest(e.idx);
    // camino, cucina, letto, altari: il messaggio resta a schermo abbastanza da leggerlo
    else if (e.k === 'casa') setTimeout(enterHouse, 0);
    else if (e.k === 'edificio') setTimeout(() => enterBuilding(e.id), 0);
    else if (e.k === 'scrigno') setTimeout(() => openChest(e.key, e.tier, e.name, e.rich), 1000);
    else if (e.k === 'fame')
      hud.flash(
        e.level === 'vuota' ? 'Stai morendo di fame! Mangia qualcosa' : e.level === 'secco' ? 'Stai morendo di sete! Bevi qualcosa' : e.level === 'sete' ? 'Hai sete: apri la bisaccia e bevi' : 'Hai fame: apri la bisaccia e mangia',
        'bad',
      );
    else if (e.k === 'mobile')
      setTimeout(() => {
        if (e.what === 'armadio') openWardrobe();
        else if (e.what === 'baule') openArmory();
        else if (e.what === 'libreria') readBook();
        else if (e.what === 'mappe') openMap();
        else if (e.what === 'diario') openSaves();
      }, 0);
    else if (e.k === 'esci') setTimeout(exitHouse, 0);
    else if (e.k === 'arma') grantWeapon(ARMA_BY_ID[e.id]);
    else if (e.k === 'raccolto') {
      questNews(onCollect(profile, e.item));
      if (itemsNeeded(profile, e.item) === 0) world.dropQuestItems(e.item);
    }
  }
  events.length = 0;
}

// ───────────────────────── gioco in due ─────────────────────────

/** La partita in due in corso: chi ospita (il mondo vero) o chi si è unito (il mondo specchio). */
let coop: { role: 'host' | 'guest'; link: Link } | null = null;
let coopUi: { close: () => void; status: (t: string) => void } | null = null;
let snapT = 0;
let sendT = 0;
let coinsSeen = 0;
let hostEvents: GameEvent[] = [];
let lastSnap: string | null = null;
let guestStarted = false;
let wasDown = false;
let pauseSent = false;

function mySpecs(): SlotSpec[] {
  return profile.team.map((id) => {
    const o = profile.heroes[id];
    return { id, level: o.level, skin: o.skin, skill: o.skill, skill2: o.skill2, arma: o.arma, grimoire: [...profile.grimoire], fame: profile.fame };
  });
}

function openCoop() {
  fixTeam(profile);
  if (!profile.team.length) return toast('Prima trova una squadra nelle buste');
  if (coop) endCoop();
  coopUi = coopDialog(ui, {
    host: async (shown, fail) => {
      const h = await hostGame(
        (link) => {
          coop = { role: 'host', link };
          link.onMsg = onHostMsg;
          link.onClose = () => {
            world?.removePlayer2();
            coop = null;
            hud.flash('L’altro giocatore è uscito dalla partita', 'bad');
          };
          coopUi?.status('Collegati! Si parte…');
        },
        fail,
      );
      shown(h.code);
      return h.cancel;
    },
    join: async (code, fail) => {
      try {
        const link = await joinGame(code);
        coop = { role: 'guest', link };
        guestStarted = false;
        lastSnap = null;
        link.onMsg = onGuestMsg;
        link.onClose = () => {
          const was = coop;
          coop = null;
          if (was && world) {
            leaveWorld();
            toast('La partita in due è finita: l’ospite è uscito');
          }
        };
        link.send({ t: 'ciao', team: mySpecs() });
        coopUi?.status('Collegati! Aspetto il mondo dell’amico…');
      } catch (e) {
        fail((e as Error).message);
      }
    },
  });
}

function endCoop() {
  if (!coop) return;
  const c = coop;
  coop = null;
  c.link.close();
  world?.removePlayer2();
}

function onHostMsg(m: Msg) {
  if (m.t === 'ciao') {
    coopUi?.close();
    coopUi = null;
    if (!world) startWorld();
    if (!world) return;
    if (outside) exitHouse();
    world.addPlayer2(m.team.map(slotFromSpec));
    coinsSeen = profile.coins + world.coins;
    hostEvents = [];
    coop?.link.send({ t: 'benvenuto' });
    hud.flash('Giocatore 2 è entrato nella partita!', 'ult');
    play('vittoria');
  } else if (m.t === 'comandi' && world?.p2) {
    const i = world.p2.input;
    const n = m.i;
    i.mx = n.mx;
    i.mz = n.mz;
    i.attack = n.attack;
    // i tasti premuti una volta non si perdono se arrivano due messaggi fra un passo e l'altro
    i.attackTap ||= n.attackTap;
    i.skill ||= n.skill;
    i.skill2 ||= n.skill2;
    i.ult ||= n.ult;
    i.potion ||= n.potion;
    i.sprint = n.sprint;
    i.block = n.block;
    if (n.swap !== null) i.swap = n.swap;
  } else if (m.t === 'usa' && world?.p2) {
    world.useItemP2(m.id);
  }
}

/** L'ospite manda lo stato del mondo all'altro giocatore 20 volte al secondo. */
function hostTick(dt: number) {
  if (!coop || !world?.p2) return;
  hostEvents.push(...world.events);
  const still = paused || modal;
  if (still !== pauseSent) {
    pauseSent = still;
    coop.link.send({ t: 'pausa', on: still });
  }
  snapT += dt;
  if (snapT < 0.05) return;
  snapT = 0;
  const total = profile.coins + world.coins;
  const gained = Math.max(0, total - coinsSeen);
  coinsSeen = total;
  const s = packSnapshot(world, hostEvents, gained);
  hostEvents = [];
  if (s) coop.link.send({ t: 'stato', s });
}

function onGuestMsg(m: Msg) {
  if (m.t === 'benvenuto') {
    coopUi?.close();
    coopUi = null;
    startGuestWorld();
  } else if (m.t === 'stato') lastSnap = m.s;
  else if (m.t === 'pausa') {
    if (m.on) hud.showHint('L’altro giocatore è in un menu: il mondo è in pausa', 30);
    else hud.hideHint();
  }
}

/** Il secondo giocatore entra: stessa mappa e la sua squadra, ma il mondo glielo manda l'ospite. */
function startGuestWorld() {
  if (world) {
    saveWorld();
    hud.detach();
  }
  fixTeam(profile);
  goLandscape();
  run = newRunState();
  world = new World(MAP, teamSlots(), randomSeed(), run, { bossesDown: profile.bosses, chestsLooted: profile.chests });
  world.autoAim = settings.autoTarget;
  world.units = world.units.filter((u) => u.kind === 'eroe');
  screen = 'gioco';
  menuRoot.hidden = true;
  view.setOverworld(MAP);
  hud.attach(world);
  playMusic('cripta');
  paused = false;
  modal = false;
  region = null;
  guestStarted = false;
  wasDown = false;
  refreshMarks();
}

function guestTick(dt: number) {
  if (!world || !coop) return;
  if (lastSnap) {
    const s = applySnapshot(world, lastSnap);
    lastSnap = null;
    for (const e of s.events) world.events.push(e);
    if (s.coins > 0) profile.coins += s.coins;
    if (!guestStarted) {
      guestStarted = true;
      view.snapCamera(world.hero.x, world.hero.z);
      hud.flash('Sei nel mondo del tuo amico!', 'ult');
    }
    const down = s.respawn > 0;
    if (down && !wasDown) hud.flash('La tua squadra è a terra: torni in piedi tra pochi secondi', 'bad');
    wasDown = down;
  }
  smoothMirror(world, dt);
  sendT += dt;
  if (sendT >= 1 / 30 && !paused && !modal) {
    sendT = 0;
    const i = world.input;
    coop.link.send({ t: 'comandi', i: { ...i } });
    // i tasti premuti una volta sono partiti: non si ripetono
    i.attackTap = i.skill = i.skill2 = i.ult = i.potion = false;
    i.swap = null;
  }
}

// ───────────────────────── ciclo ─────────────────────────

let lastT = performance.now();
const debug = { slowmo: 1 };
let acc = 0;
let hitStop = 0;
const STEP = 1 / 60;
function loop(now: number) {
  // `slowmo` serve solo ai test nel browser per guardare un colpo al rallentatore
  const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)) * debug.slowmo;
  lastT = now;
  const live = !!world && !paused && !modal;
  if (world && run && live) {
    hud.update(dt, world, hudInfo());
    worldTick(dt);
  }
  if (world && run && coop?.role === 'guest') {
    // il secondo giocatore non fa girare il mondo: lo riceve dall'ospite e manda i suoi comandi
    guestTick(dt);
    if (hitStop > 0) hitStop -= dt;
    handleEvents(world.events);
  } else if (world && run && !paused && !modal) {
    if (hitStop > 0) hitStop -= dt;
    else acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) {
      world.step(STEP);
      acc -= STEP;
      n++;
    }
    if (n === 6) acc = 0;
    if (coop?.role === 'host') hostTick(dt);
    handleEvents(world.events);
    if (world.state === 'sconfitta') {
      world.state = 'gioco';
      paused = true;
      setTimeout(() => defeated(), 1100);
    }
  } else {
    acc = 0;
    if (world && coop?.role === 'host') hostTick(dt);
  }
  view.frame(live ? dt : 0, world, hitStop > 0 ? 0.06 : 1);
  requestAnimationFrame(loop);
}

// dopo lo schermo intero, la rotazione o la comparsa delle barre del telefono la misura arriva in ritardo:
// si ridimensiona subito e di nuovo poco dopo
const fitScreen = () => {
  view.resize();
  setTimeout(() => view.resize(), 250);
  setTimeout(() => view.resize(), 800);
};
window.addEventListener('resize', fitScreen);
window.addEventListener('orientationchange', fitScreen);
document.addEventListener('fullscreenchange', fitScreen);
window.visualViewport?.addEventListener('resize', fitScreen);
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world) {
    saveWorld();
    if (!modal) pauseMenu();
  }
  suspendAudio(document.hidden);
});

applySettings();
show('hub');
try {
  if (sessionStorage.getItem('cripta-caricata')) {
    sessionStorage.removeItem('cripta-caricata');
    toast('Partita caricata', 3);
  }
} catch {
  /* niente */
}
requestAnimationFrame(loop);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Per i test nel browser
Object.assign(window, { __cripta: { get world() { return world; }, get run() { return run; }, get modal() { return modal; }, view, profile, map: MAP, portrait, enemyPortrait, heroes: HEROES, enemies: ENEMY_BY_ID, talkTo: (id: string) => openTalk(id), grimoire: () => openGrimoire(), get outside() { return outside; }, save: () => saveWorld(), debug, get coop() { return coop; }, openCoop, ui: { house: () => enterHouse(), bag: () => openInventory(), building: (id: number) => enterBuilding(id), chest: (k: string, t: number, n: string, r: boolean) => openChest(k, t, n, r), exit: () => exitHouse(), shop: (id: ShopId) => openShop(id), journal: () => openJournal(), map: () => openMap(), armory: () => openArmory(), pause: () => pauseMenu() } } });
