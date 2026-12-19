import { ENEMY_BY_ID } from './game/enemies';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/jacquard-12/400.css';
import './styles.css';
import { World, makeSlot, newRunState, restBetweenFloors, type HeroSlot, type GameEvent, type RunState } from './game/combat';
import { generateFloor, themeForFloor } from './game/dungeon';
import { bossForFloor, isBossFloor } from './game/enemies';
import { HEROES, heroById } from './game/heroes';
import { enemyPortrait, portrait } from './render/portraits';
import { openPack, PACKS, type PackId } from './game/packs';
import { Rng, randomSeed } from './game/rng';
import { claimDaily, fixTeam, loadProfile, saveProfile, type Profile } from './game/save';
import { GameView } from './render/view';
import { Hud } from './ui/hud';
import { collectionScreen, hubScreen, packsScreen, teamScreen, type MenuApp } from './ui/menus';
import { openingOverlay } from './ui/opening';
import { h } from './ui/dom';
import { play, playMusic, setSound, suspendAudio, unlockAudio } from './audio';

interface Run extends RunState {
  team: HeroSlot[];
  floor: number;
  startFloor: number;
  kills: number;
  seed: number;
  rewards: PackId[];
}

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
let run: Run | null = null;
let paused = false;
let screen: 'hub' | 'buste' | 'collezione' | 'squadra' | 'gioco' = 'hub';
const menuRoot = h('div', { class: 'menus' });
ui.append(menuRoot);
const hud = new Hud(ui, { pause: () => pauseMenu() });
hud.detach();

const app: MenuApp = {
  profile,
  save: () => saveProfile(profile),
  show,
  startRun,
  openPack: doOpenPack,
  refreshHub: () => view.showHub(teamForHub()),
  toast,
};

function teamForHub() {
  return profile.team.map((id) => ({ def: heroById(id), skin: profile.heroes[id].skin }));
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

function toast(text: string) {
  const t = h('div', { class: 'toast', role: 'status' }, text);
  ui.append(t);
  setTimeout(() => t.classList.add('out'), 1800);
  setTimeout(() => t.remove(), 2200);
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
    if (id === 'benvenuto') toast('La tua squadra è pronta: scendi nella Cripta!');
  });
}

// ───────────────────────── discesa ─────────────────────────

function startRun(fromFloor: number) {
  fixTeam(profile);
  if (!profile.team.length) return;
  run = {
    ...newRunState(),
    team: profile.team.map((id) => makeSlot(id, profile.heroes[id].level, profile.heroes[id].skin, profile.heroes[id].skill)),
    floor: fromFloor,
    startFloor: fromFloor,
    kills: 0,
    seed: randomSeed(),
    rewards: [],
  };
  profile.runs += 1;
  saveProfile(profile);
  enterFloor();
}

function enterFloor() {
  if (!run) return;
  screen = 'gioco';
  menuRoot.hidden = true;
  const d = generateFloor(run.floor, run.seed + run.floor * 7919);
  world = new World(d, run.team, run.seed ^ run.floor, run);
  view.setDungeon(d);
  hud.attach(world);
  playMusic(isBossFloor(run.floor) ? 'boss' : 'cripta');
  paused = false;
  const theme = themeForFloor(run.floor);
  const title = isBossFloor(run.floor) ? `Piano ${run.floor} · ${bossForFloor(run.floor).name}` : `Piano ${run.floor}`;
  floorIntro(title, isBossFloor(run.floor) ? 'Il guardiano del piano ti aspetta' : theme.name);
  if (run.floor === 1 && profile.runs <= 2) {
    const touch = matchMedia('(pointer: coarse)').matches;
    hud.showHint(
      touch
        ? 'Trascina a sinistra per muoverti. L’attacco è automatico. Usa abilità e suprema a destra, tocca un ritratto per cambiare eroe. Trova le scale!'
        : 'WASD o frecce per muoverti, l’attacco è automatico. J/Spazio abilità, K/E suprema, 1-2-3 cambia eroe. Trova le scale!',
      9,
    );
  }
}

function floorIntro(title: string, sub: string) {
  const el = h('div', { class: 'floor-intro' }, h('b', null, title), h('span', null, sub));
  ui.append(el);
  setTimeout(() => el.classList.add('out'), 1500);
  setTimeout(() => el.remove(), 2100);
}

function nextFloor() {
  if (!run || !world) return;
  run.coins += world.coins;
  run.kills += world.kills;
  if (world.bossDefeated) {
    const reward: PackId = run.floor >= 20 ? 'oro' : 'argento';
    run.rewards.push(reward);
    profile.freePacks.push(reward);
    profile.checkpoint = Math.max(profile.checkpoint, run.floor);
    // Dopo il boss la squadra torna in forze.
    for (const s of run.team) {
      s.alive = true;
      s.hp = s.stats.hp;
    }
  } else restBetweenFloors(run.team);
  profile.bestFloor = Math.max(profile.bestFloor, run.floor);
  saveProfile(profile);
  run.floor += 1;
  enterFloor();
}

function endRun(reason: 'sconfitta' | 'uscita') {
  if (!run) return;
  if (world) {
    run.coins += world.coins;
    run.kills += world.kills;
  }
  const reached = reason === 'sconfitta' ? run.floor : run.floor - 1;
  profile.bestFloor = Math.max(profile.bestFloor, reached);
  profile.coins += run.coins;
  profile.kills += run.kills;
  saveProfile(profile);
  hud.detach();
  const r = run;
  world = null;
  run = null;
  play(reason === 'sconfitta' ? 'sconfitta' : 'tap');
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal result', role: 'dialog' },
      h('h2', null, reason === 'sconfitta' ? 'La squadra è caduta' : 'Risalita in superficie'),
      h('p', { class: 'big-num' }, `Piano ${r.floor}`),
      h(
        'ul',
        { class: 'result-list' },
        h('li', null, h('span', null, 'Monete raccolte'), h('b', null, `+${r.coins}`)),
        h('li', null, h('span', null, 'Mostri sconfitti'), h('b', null, String(r.kills))),
        h('li', null, h('span', null, 'Record'), h('b', null, `piano ${profile.bestFloor}`)),
        r.rewards.length ? h('li', null, h('span', null, 'Buste vinte'), h('b', null, r.rewards.map((p) => PACKS[p].name.replace('Busta ', '')).join(', '))) : null,
      ),
      r.rewards.length || profile.coins >= PACKS.bronzo.price ? h('p', { class: 'result-tip' }, 'Apri nuove buste per trovare eroi più forti.') : null,
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => (box.remove(), show('hub')) }, 'Torna al campo base'),
      h('button', { class: 'btn wide', type: 'button', onclick: () => (box.remove(), show('buste')) }, 'Vai alle buste'),
    ),
  );
  ui.append(box);
}

function pauseMenu() {
  if (!world || paused) return;
  paused = true;
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal small', role: 'dialog', 'aria-label': 'Pausa' },
      h('h2', null, 'Pausa'),
      h('button', { class: 'btn primary wide', type: 'button', onclick: () => ((paused = false), box.remove()) }, 'Riprendi'),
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
      h('button', { class: 'btn ghost wide', type: 'button', onclick: () => (box.remove(), (paused = false), endRun('uscita')) }, 'Torna in superficie (tieni le monete)'),
    ),
  );
  ui.append(box);
}

function handleEvents(events: GameEvent[]) {
  if (!world) return;
  view.consume(events);
  for (const e of events) {
    if (e.k === 'suono') {
      play(e.s);
      // fermo-immagine di un istante sui colpi pesanti: dà peso all'impatto
      if (e.s === 'finale' || e.s === 'colpo-critico') hitStop = Math.max(hitStop, e.s === 'finale' ? 0.06 : 0.035);
    }
    else if (e.k === 'abilita') hud.flash(e.name, e.ult ? 'ult' : '');
    else if (e.k === 'caduto') hud.flash(`${world.team[e.slot].def.name} è a terra!`, 'bad');
    else if (e.k === 'morte' && e.boss) {
      hud.flash('Boss sconfitto! Le scale sono aperte', 'ult');
      play('vittoria');
    }
  }
  events.length = 0;
}

// ───────────────────────── passaggio di piano ─────────────────────────

/**
 * Discesa: l'eroe sale nella colonna di luce, il cerchio di rune accelera,
 * lo schermo si chiude a iride sull'eroe; nel nuovo piano l'iride si riapre
 * mentre l'eroe si materializza.
 */
let transit: { t: number } | null = null;
const veil = h('div', { class: 'veil', 'aria-hidden': 'true' });
veil.hidden = true;
ui.append(veil);

function iris(from: number, to: number, ms: number) {
  veil.hidden = false;
  const a = veil.animate(
    [
      { width: `${from}vmax`, height: `${from}vmax` },
      { width: `${to}vmax`, height: `${to}vmax` },
    ],
    { duration: ms, easing: to < from ? 'cubic-bezier(.6,0,.9,.4)' : 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' },
  );
  if (to > from) a.onfinish = () => (veil.hidden = true);
}

function startDescent() {
  transit = { t: 0 };
  view.startDescent();
  hud.setHidden(true);
  setTimeout(() => iris(180, 0, 520), (GameView.DESCENT - 0.5) * 1000);
}

function updateTransit(dt: number) {
  if (!transit) return;
  transit.t += dt;
  if (transit.t >= GameView.DESCENT + 0.1) {
    transit = null;
    nextFloor();
    if (!world) return;
    view.startArrival();
    hud.setHidden(false);
    play('arrivo');
    iris(0, 180, 900);
  }
}

// ───────────────────────── ciclo ─────────────────────────

let lastT = performance.now();
let acc = 0;
let hitStop = 0;
const STEP = 1 / 60;
function loop(now: number) {
  const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  if (transit) updateTransit(dt);
  if (world && run && !paused && !transit) {
    hud.update(dt, world, run.floor, themeForFloor(run.floor).name, run.coins);
    if (hitStop > 0) hitStop -= dt;
    else acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) {
      world.step(STEP);
      acc -= STEP;
      n++;
    }
    if (n === 6) acc = 0;
    handleEvents(world.events);
    if (world.state === 'scale' && !transit) startDescent();
    else if (world.state === 'sconfitta') {
      const w = world;
      world.state = 'gioco';
      paused = true;
      setTimeout(() => {
        if (world === w) {
          paused = false;
          endRun('sconfitta');
        }
      }, 900);
    }
  }
  view.frame(paused ? 0 : dt, world);
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => view.resize());
window.addEventListener('pointerdown', unlockAudio, { capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world && !transit) pauseMenu();
  suspendAudio(document.hidden);
});

show('hub');
requestAnimationFrame(loop);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Per i test nel browser
Object.assign(window, { __cripta: { get world() { return world; }, get run() { return run; }, profile, portrait, enemyPortrait, heroes: HEROES, enemies: ENEMY_BY_ID } });
