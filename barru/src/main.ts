import { RIFIUTO, chiuso as portaChiusa, fama, muta } from "./prima/fama";
import { Secondo } from "./prima/secondo";
import { sistemaTollo } from "./prima/tollo";
import { benvenuto, primaSquadra } from "./prima/avvio";
import { Vita } from "./prima/vita";
import { Pesca } from "./prima/pesca";
import { Arti, arti } from "./prima/arti";
import { riparo } from "./render/riparo";
/** le magie di chi si è unito, lanciate qui da chi ospita */
const artiAmico = new Arti();
import { bottega, taccuino, type Pagina } from "./prima/taccuino";
import { Cruscotto } from "./prima/cruscotto";
import { armaInMostra, trovata } from "./prima/trovata";
import { artiDi, dimentica, vigore } from "./prima/albero";
import { armaDiMissione } from "./prima/armi";
import { pesca as gingillo } from "./prima/gingilli";
import { PERSONA } from "./prima/gente";
import "./prima/barru.css";
import { occhi } from "./prima/occhi";
import { segni } from "./prima/segni";
import { scena } from "./prima/scena";
import { BORGHI } from "./game/valle";
import { BOSS_INTROS } from "./game/story";
import { carta, NOTE_BORGHI, nomeBorgo, type Voce as VoceCarta } from "./prima/mappa";
import { FINALE, arrivo, MORTE_BOSS, RISVEGLIO, SUPREMA } from "./prima/copione";
import { daVedere, durata, segnaVista } from "./prima/regia";
import { Missioni } from "./prima/missioni";
import { MERCANTI, cosaVende, type MercanteShopId } from "./game/mercanti";
import { piuRaro, quanteEsche, usaEsca } from "./game/esche";
import { AVAMPOSTI, avampostoAt, distanza, nomePietra, piuVicino, type AvampostoDef } from "./game/avamposti";
import { armaKey } from "./game/forge";
import { Cavalli } from './cavalli';
import { carryMount } from './game/cavalcature';
import { Forgia } from "./forgia";
import { Isole } from "./isole";
import { RIVA_X } from "./game/mare";
import { Scambio } from "./scambio";
import { aggiorna, annota, dataDi, giorno, nuove, type Contesto } from "./game/diario";
import { diarioDialog } from "./ui/diario";
import { MATS, addMat, isMat, materialDrops } from "./game/materials";
import { ENEMY_BY_ID } from "./game/enemies";
import { mapDialog, type Segno, type Zona } from "./ui/mappa";
import { lettoDialog, sonno } from "./ui/letto";
import { installPixelIcons, pxIconImage } from "./ui/pxicons";
import "@fontsource/pixelify-sans/400.css";
import "@fontsource/pixelify-sans/600.css";
import "@fontsource/pixelify-sans/700.css";
import "@fontsource/jacquard-12/400.css";
import "./styles.css";
import "./prima/prima.css";
import {
  INSIEME,
  MAX_POTIONS,
  World,
  makeSlot,
  setCoinBank,
  newRunState,
  type GameEvent,
  type RunState,
  type Unit,
} from "./game/combat";
import { Fluido, PASSO, pulisci } from "./game/ritmo";
import { HEROES, HERO_BY_ID, heroById } from "./game/heroes";
import {
  LAIRS,
  REGIONS,
  VILLAGE,
  VILLAGE_R,
  overworld,
  regionOf,
  type Building,
  type OverworldData,
  type RegionId,
  REGION_IDS,
} from "./game/overworld";
import {
  FAME_CAP,
  ITEM_NAMES,
  NPCS,
  QUEST_BY_ID,
  settleDone,
  accept,
  grantXp,
  itemsNeeded,
  npcMark,
  errandWait,
  ROOM_PRICE,
  nextGiver,
  onCollect,
  onKill,
  onTalk,
  onVisit,
  progressLabel,
  talk,
  tracked,
  turnIn,
  xpToNext,
  type QuestDef,
  parolePasso,
  passoOra,
  pensieri,
} from "./game/quests";
import { blitMap, mapPixels, type MapBlit } from "./render/overworld";
import {
  dialogueBox,
  shopDialog,
} from "./ui/rpg";
import {
  MERCHANTS,
  SHOPS,
  buy,
  houseShopInfo,
  stock,
  type ShopId,
} from "./game/shops";
import { weaponFoundDialog } from "./ui/armory";
import {
  ARMA_BY_ID,
  bossWeapon,
  weaponScore,
  chestPool,
  type ArmaDef,
} from "./game/weapons";
import { enemyPortrait, portrait } from "./render/portraits";
import { isNewSkin, newSkinCount, seenSkins } from "./game/skins";
import { openPack, PACKS, type PackId } from "./game/packs";
import { Rng, randomSeed } from "./game/rng";
import { walkable, type DungeonData } from "./game/dungeon";
import {
  cleanTowerRecord,
  floorReward,
  floorXp,
  guardianChestTier,
  guardianDown,
  isGuardianFloor,
  logClimb,
  reachFloor,
  startFloors,
  towerFloor,
  towerGuardian,
  towerTheme,
} from "./game/tower";
import { generateHouse, type HouseData } from "./game/house";
import {
  addItem,
  removeItem,
  rollLoot,
  newNeeds,
  stashDeposit,
  stashPut,
  stashTake,
  type Loot,
} from "./game/items";
import { RESPAWN_SECS, generateInterior } from "./game/interiors";
import { lootDialog, stashDialog } from "./ui/inventory";
import {
  claimDaily,
  equipPiece,
  fixTeam,
  loadProfile,
  saveProfile,
  type Profile,
} from "./game/save";
import { GameView } from "./render/view";
import { Hud } from "./ui/hud";
import {
  collectionScreen,
  hubScreen,
  packsScreen,
  teamScreen,
  type MenuApp,
} from "./ui/menus";
import { openingOverlay } from "./ui/opening";
import { pausaDialog, type VocePausa } from "./ui/pausa";
import { caricamento, finisceApertura } from "./ui/carica";
import { h } from "./ui/dom";
import {
  GEAR_BY_ID,
  SLOTS,
  bossGear,
  gearPerks,
  rollGear,
  type GearDef,
  type GearSlot,
} from "./game/gear";
import { salaDi, salaInPosti } from "./game/sala";
import { Paese } from "./paese";
import { consegna, daRitirare, ensureBacheca, riscuoti } from "./game/bacheca";
import { boardDialog } from "./ui/bacheca";
import { salaDialog } from "./ui/sala";
import { FURN_BY_ID, houseBonus, furnishedHouse } from "./game/furniture";
import {
  play,
  playMusic,
  setNightMusic,
  currentTrack,
  setSound,
  setVolumes,
  setMusicMix,
  musicState,
  stacco,
  playStagione,
  suspendAudio,
  unlockAudio,
  setAmbience,
  villageBells,
  fireworkSound,
  playBanco,
  playGiant,
  type Track,
} from "./audio";
import { ITEMS, ITEM_BY_ID, cook, rollFish } from "./game/items";
import { fishValue, fishWindow, rollWeight, reconcileBag, sizeK, type Catch } from "./game/fish";
import {
  dailyProgress,
  ensureDaily,
  type DailyEvent,
} from "./game/daily";
import { TROPHIES, trophiesReady } from "./game/bestiary";
import {
  WEATHER_ICON,
  clockText,
  daylight,
  type WeatherKind,
} from "./render/sky";
import {
  carpenterDialog,
  catchReveal,
  cookDialog,
  fishMarketDialog,
  fishingGame,
  gearFoundDialog,
  offerDialog,
  type Offer2,
} from "./ui/extras";
import { gearIcon, itemIcon } from "./ui/icons";
import { G } from "./game/overworld";
import {
  QUALITY_DETAIL,
  loadSettings,
  optionsDialog,
  type Settings,
} from "./ui/settings";
import { savesDialog } from "./ui/saves";
import { today } from "./game/save";
import {
  applySnap,
  hostGame,
  joinGame,
  SnapPacker,
  slotFromSpec,
  type Snapshot,
  smoothMirror,
  type Link,
  type Msg,
  type SlotSpec,
  eventiMiei,
} from "./net/coop";
import { coopDialog } from "./ui/coop";
import { amiciDialog, avvisoAmici } from "./ui/amici";
import { Amici, caricaRubrica, type Evento } from "./net/amici";
import {
  tempoAlle,
  FESTA_BY_ID,
  SEASONS,
  calendarAt,
  clockPhase,
  dayIndex,
  festaAt,
  festaKey,
  festaTomorrow,
  seasonAt,
  SEASON_NEWS,
  FESTA_ORA,
  DAY_SECS,
  festaNow,
  seasonNote,
  seasonView,
  type SeasonId,
  isTemperate,
  seasonFish,
  seasonWeather,
  snowCover,
  type FestaDef,
} from "./game/calendar";
import { FESTAIOLO, VillageSchedule } from "./game/schedule";
import { fraseDelMomento } from "./game/stagioni";
import { UmoreMusica, type Umore } from "./game/musica";
import { calendarioDialog } from "./ui/calendario";
import {
  HUNT_N,
  LANTERN_GOAL,
  LanternGame,
  buyFesta,
  countBits,
  LuminiGame,
  LUMINI_N,
  luminiSpots,
  festaOffers,
  festaWon,
  giveReward,
  huntKey,
  pumpkinContest,
  pumpkinSpots,
} from "./game/feste";
import { ambienceMix, closeness } from "./game/ambience";
import { danceGame, pumpkinContest as pumpkinContestDialog } from "./ui/feste";
import type { Choice } from "./game/quests";
import { StoryDirector } from "./storydirector";
import { CRYPT_ID, FINAL_BOSS } from "./game/story";
import { cryptBuilding, spotPos, storyBuilding } from "./game/storymap";
import {
  GIORNI_GIRO,
  SALA_SIGILLO,
  SOTTO,
  chiuso,
  giroDi,
  pianoDi,
  prendiSigillo,
  scordaGiri,
  segnaFondo,
  sottoId,
} from "./game/sotterranei";
import { sottoDialog } from "./ui/sotterranei";
import { catalogDialog } from "./ui/catalog";
// --- locanda e mercatino ---
import { innGames } from "./ui/minigames";
import { marketDialog } from "./ui/market";
import { GAME_BY_ID } from "./game/minigames";
import { awaySales, newMarket } from "./game/market";
import { xpBonus } from "./game/items";
// --- rivincite dei boss ---
import { bossAway, bossesAway, bossRankNext, fmtTime, RANK_MAX, rankLabel, rankRoman, recordBossWin } from "./game/rematch";
import { BARRU, barruAt, barruTrail } from "./game/barru";
import { newCaravan } from "./game/caravan";
// --- talenti e compagni ---
import {
  activePetSpec,
  giveBossCub,
  evolveOwnedPet,
  petReadyToEvolve,
  cleanPetName,
  feedPet,
  patPet,
  petOf,
  petPat,
  spawnPet,
  PET_BY_ID,
  type PetSpec,
} from "./game/pets";
import { petDialog } from "./ui/pets";
import { Mondo } from "./mondo";
// (per ultimo: dà a tutte le finestre la stessa struttura)
import './ui/ordine.css';

const canvas = document.getElementById("scene") as HTMLCanvasElement;
const fx = document.getElementById("fx") as HTMLElement;
const ui = document.getElementById("ui") as HTMLElement;
installPixelIcons(document.body);

const profile: Profile = loadProfile();
// incudini, pozzi e altri oggetti a pagamento usano anche le monete del borsello (non solo quelle raccolte)
setCoinBank({
  coins: () => profile.coins,
  take: (n) => {
    profile.coins = Math.max(0, profile.coins - n);
    saveProfile(profile);
  },
});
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
/** l'edificio in cui si sono visti mostri vivi (per annunciare quando è ripulito) */
let mostriVisti = -1;
/** di chi è la casa in cui si è (in due si può entrare in quella dell'amico) */
let houseOwner: "mia" | "amico" = "mia";
let exitAsked = 0;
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
let screen: "hub" | "buste" | "collezione" | "squadra" | "gioco" = "hub";
const menuRoot = h("div", { class: "menus" });
ui.append(menuRoot);
const hud = new Hud(ui, {
  mount: () => cavalli().toggle(),
  pause: () => pauseMenu(),
  journal: () => openJournal(),
  calendar: () => openCalendar(),
  map: () => openMap(),
  bag: () => openInventory(),
});
hud.detach();
const cruscotto = new Cruscotto(ui.querySelector<HTMLElement>(".hud")!, {
  taccuino: () => apriTaccuino("missioni"),
  mappa: () => openMap(),
  pausa: () => pauseMenu(),
});

// ───────────────────────── storia, legami e scelte ─────────────────────────
const story = new StoryDirector({
  profile,
  map: MAP,
  view,
  ui,
  world: () => world,
  inside: () => !!outside,
  inCrypt: () => insideBld?.id === CRYPT_ID,
  isBusy: () => modal || paused,
  setModal: (on) => {
    modal = on;
    if (on) freezeInput();
  },
  toast,
  flash: (text, cls = "") => hud.flash(text, cls),
  save: () => saveWorld(),
  refreshMarks: () => refreshMarks(),
  questNews: (list) => questNews(list),
  grantGear: (id) => grantGear(GEAR_BY_ID[id]),
  addPotions: (n) => {
    if (run) run.potions = Math.min(MAX_POTIONS, run.potions + n);
  },
  enterCrypt: () => enterBuilding(CRYPT_ID),
  coop: () =>
    coop
      ? {
          role: coop.role,
          // visioni e scelte arrivano all'amico solo se è lì accanto: se gioca altrove non lo si interrompe
          send: (d) => {
            if (coop?.role === "guest" || d.k === "chiudi-scelta" || vicini()) coop?.link.send({ t: "storia", d });
          },
        }
      : null,
});

const app: MenuApp = {
  profile,
  save: () => saveProfile(profile),
  show,
  explore: () => {
    if (lobby?.ruolo === "guest") return toast(`Il mondo lo avvia ${peerName}`);
    if (lobby) coop?.link.send({ t: "parte" });
    void entra(startWorld);
  },
  coop: openCoop,
  amici: () => openAmici(),
  richieste: () => amici.r.richieste.length,
  lobby: () => (lobby ? { ospite: lobby.ruolo === "guest", nome: peerName } : null),
  esciLobby: () => {
    endCoop();
    toast("Hai lasciato la lobby");
  },
  openPack: doOpenPack,
  refreshHub: () => view.showHub(teamForHub(), eroeAmico()),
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
  if (tower) return `Torre dell’Infinito, piano ${tower.floor}`;
  if (outside) return houseOwner === "mia" ? "Casa tua" : "Casa del tuo amico";
  if (!world || !profile.pos) return "Campo base";
  const r = regionOf(MAP, profile.pos.x, profile.pos.z);
  return r ? REGIONS[r].name : "Pietranera";
}

function openSaves(after?: () => void, desk = false) {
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
        sessionStorage.setItem("barru-caricata", "1");
      } catch {
        /* niente */
      }
      location.reload();
    },
    onClose: () => {
      modal = false;
      after?.();
    },
    travel: desk ? () => setTimeout(() => openTravelBook(), 0) : undefined,
  });
}

/** L'armadio di casa: si sceglie il vestito di ogni eroe della squadra. */
function openWardrobe() {
  if (!world || modal) return;
  modal = true;
  freezeInput();
  const list = h("div", { class: "wardrobe-list" });
  const paint = () => {
    list.textContent = "";
    // tutti gli eroi con più di un vestito: prima la squadra, poi chi ha skin nuove, poi gli altri
    const ids = Object.keys(profile.heroes)
      .filter((id) => profile.heroes[id].skins.length > 1)
      .sort(
        (a, b) =>
          Number(profile.team.includes(b)) - Number(profile.team.includes(a)) ||
          newSkinCount(profile, b) - newSkinCount(profile, a) ||
          heroById(a).name.localeCompare(heroById(b).name),
      );
    if (!ids.length)
      list.append(
        h(
          "p",
          { class: "save-sub" },
          "Per ora hai solo i vestiti di base. Le skin si trovano nelle buste e dal Sarto del villaggio.",
        ),
      );
    for (const id of ids) {
      const def = heroById(id);
      const own = profile.heroes[id];
      const fresh = newSkinCount(profile, id) > 0;
      list.append(
        h(
          "div",
          { class: `wardrobe-row${fresh ? " fresh" : ""}` },
          h("img", {
            class: "wardrobe-face",
            src: portrait(def.id, own.skin),
            alt: "",
          }),
          h(
            "div",
            { class: "wardrobe-who" },
            h("b", null, def.name),
            h(
              "small",
              null,
              profile.team.includes(id) ? "In squadra" : "Fuori squadra",
            ),
          ),
          h(
            "div",
            { class: "wardrobe-skins" },
            ...def.skins
              .filter((sk) => own.skins.includes(sk.id))
              .map((sk) =>
                h(
                  "button",
                  {
                    class: `wardrobe-skin${own.skin === sk.id ? " on" : ""}`,
                    type: "button",
                    title: sk.name,
                    onclick: () => {
                      own.skin = sk.id;
                      seenSkins(profile, id);
                      saveProfile(profile);
                      teamChanged();
                      play("equip");
                      paint();
                    },
                  },
                  h("img", { src: portrait(def.id, sk.id), alt: "" }),
                  h("small", null, sk.name),
                  isNewSkin(profile, id, sk.id) ? h("em", null, "Nuova!") : null,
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
    // aperto l'armadio, le skin degli eroi mostrati sono state viste
    for (const id of Object.keys(profile.heroes)) seenSkins(profile, id);
    saveProfile(profile);
  };
  const box = h(
    "div",
    { class: "modal-back" },
    h(
      "div",
      { class: "modal saves wardrobe", role: "dialog", "aria-label": "Armadio" },
      h(
        "button",
        {
          class: "icon-btn close",
          type: "button",
          "aria-label": "Chiudi",
          onclick: close,
        },
        "×",
      ),
      h("h2", null, "Armadio"),
      h(
        "p",
        { class: "save-sub" },
        "Il vestito di ogni eroe, anche di chi non è in squadra. Le skin nuove hanno il segno Nuova!",
      ),
      list,
    ),
  );
  ui.append(box);
}

const BOOKS: { title: string; text: string }[] = [
  {
    title: "Cronache di Pietranera",
    text: "Le Quattro Ombre dormivano sotto le colline da trecento inverni. Il primo a svegliarsi fu il più piccolo, e il più affamato.",
  },
  {
    title: "Manuale del cacciatore",
    text: "Un colpo parato al momento giusto lascia il nemico stordito: è allora che si colpisce, e forte.",
  },
  {
    title: "Ricettario di nonna Berta",
    text: "Funghi neri, radici di palude e un pizzico di cenere: la zuppa che rimette in piedi anche un orco.",
  },
  {
    title: "Bestiario dei picchi",
    text: "Il Cuore di Lava non teme il fuoco. Teme il ghiaccio, e chi non smette di muoversi.",
  },
  {
    title: "Diario di un mercante",
    text: "Nella palude c’è chi vende tecniche che nessun maestro insegna. Il prezzo è alto, ma lo vale.",
  },
  {
    title: "Leggende del cimitero",
    text: "Il Cavaliere d’Ossa giurò di proteggere il villaggio. Poi dimenticò quale.",
  },
  {
    title: "Trattato sulle armi",
    text: "Ogni regione nasconde un’arma. Chi le trova tutte, dicono, non teme più nessuna Ombra.",
  },
];

function readBook() {
  if (!world || modal) return;
  const b = BOOKS[Math.floor(Math.random() * BOOKS.length)];
  const casa = (profile.casa ??= { visite: 1, mobili: [] });
  let bonus = "";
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
    "div",
    { class: "modal-back" },
    h(
      "div",
      { class: "modal small book", role: "dialog", "aria-label": b.title },
      h("h2", null, b.title),
      h("p", { class: "book-text" }, b.text),
      bonus
        ? h("p", { class: "book-bonus" }, bonus)
        : h(
            "p",
            { class: "save-sub" },
            "Per oggi hai già studiato: torna domani per imparare ancora.",
          ),
      h(
        "button",
        { class: "btn primary wide", type: "button", onclick: close },
        "Chiudi il libro",
      ),
    ),
  );
  ui.append(box);
}

function teamForHub() {
  return profile.team.map((id) => ({
    def: heroById(id),
    skin: profile.heroes[id].skin,
    arma: armaKey(profile, profile.heroes[id].arma),
    gear:
      profile.mostraArmatura === false
        ? []
        : SLOTS.map((s) => GEAR_BY_ID[profile.heroes[id][s] ?? ""]).filter(
            Boolean,
          ),
  }));
}

/** da quando si vede il menu (all'apertura della pagina: dal primo fotogramma) */
let menuDa = Infinity;
function show(s: "hub" | "buste" | "collezione" | "squadra") {
  screen = s;
  if (menuDa !== Infinity) menuDa = performance.now();
  menuRoot.hidden = false;
  playMusic("menu");
  if (s === "hub") {
    view.showHub(teamForHub(), eroeAmico());
    hubScreen(menuRoot, app);
  } else if (s === "buste") packsScreen(menuRoot, app);
  else if (s === "collezione") collectionScreen(menuRoot, app);
  else teamScreen(menuRoot, app);
  menuRoot.dataset.screen = s;
}

/** Avvisi impilati uno sotto l'altro, al massimo tre: mai uno sopra l'altro. */
/** Messaggi in basso: in fila, al massimo 2 alla volta, ognuno resta il tempo di leggerlo. */
const toastQueue: { text: string; secs: number; color?: string }[] = [];
/** ultimo tocco o tasto: un avviso subito dopo è la risposta a quello che si è appena fatto */
let ultimoTocco = 0;
for (const k of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(k, () => (ultimoTocco = performance.now()), { capture: true, passive: true });
/** avvisi del mondo (feste, stagioni, orto…) arrivati mentre c'era una finestra: si leggono quando si chiude */
const dopoLaFinestra: { text: string; secs: number; color?: string }[] = [];
const finestraAperta = () => !!document.querySelector(".modal-back, .mg-back, .dlg-back, .fish-overlay, .boss-intro, .vis-back, .end-back");
setInterval(() => {
  if (!dopoLaFinestra.length || finestraAperta()) return;
  const n = dopoLaFinestra.shift()!;
  toast(n.text, n.secs, n.color);
}, 500);
function toast(text: string, secs = 3, color?: string) {
  const sopra = finestraAperta();
  if (sopra && performance.now() - ultimoTocco > 900) {
    if (!dopoLaFinestra.some((q) => q.text === text)) dopoLaFinestra.push({ text, secs, color });
    if (dopoLaFinestra.length > 5) dopoLaFinestra.shift();
    return;
  }
  let box = document.querySelector<HTMLElement>(".toasts");
  if (!box) {
    box = h("div", { class: "toasts" });
    document.body.append(box);
  }
  // lo stesso messaggio già a schermo o in fila non si ripete
  if (
    [...box.children].some((c) => c.textContent === text && !c.classList.contains("out")) ||
    toastQueue.some((q) => q.text === text)
  )
    return;
  secs = Math.max(secs, 2.4, 1.2 + text.length / 18);
  if (box.querySelectorAll(".toast:not(.out)").length >= 2) {
    toastQueue.push({ text, secs, color });
    if (toastQueue.length > 4) toastQueue.shift();
    return;
  }
  const t = h(
    "div",
    {
      class: sopra ? "toast sopra" : "toast",
      role: "status",
      style: color ? { borderColor: color, color } : undefined,
    },
    text,
  );
  box.append(t);
  setTimeout(() => {
    t.classList.add("out");
    const n = toastQueue.shift();
    if (n) toast(n.text, n.secs, n.color);
  }, (secs - 0.4) * 1000);
  setTimeout(() => t.remove(), secs * 1000);
}

function doOpenPack(id: PackId, paid: boolean) {
  if (paid) {
    if (profile.coins < PACKS[id].price) return toast("Monete insufficienti");
    profile.coins -= PACKS[id].price;
  } else {
    const i = profile.freePacks.indexOf(id);
    if (i < 0) return;
    profile.freePacks.splice(i, 1);
  }
  const cards = openPack(profile, id, new Rng(randomSeed()));
  if (id === "benvenuto") fixTeam(profile);
  claimDaily(profile);
  saveProfile(profile);
  openingOverlay(ui, id, cards, profile, () => {
    fixTeam(profile);
    saveProfile(profile);
    show(
      id === "benvenuto"
        ? "hub"
        : screen === "gioco"
          ? "hub"
          : (screen as "buste"),
    );
    if (id === "benvenuto")
      toast("La tua squadra è pronta: parti all’avventura!");
  });
}

// ───────────────────────── mondo aperto ─────────────────────────

// colori della mappa in memoria normale: niente canvas fuori schermo che su iPhone si rovina
const mapFull = mapPixels(MAP);
const mapPx = mapFull.slice();
const miniBlit: MapBlit = { key: "", img: null };
let region: RegionId | null = null;
let tickT = 0;
let flushT = 0;
let nearNpc: string | null = null;
const chatCount: Record<string, number> = {};
let target: { x: number; z: number } | null = null;

/** Centro dei campi di una regione: dove andare per le missioni di caccia. */
/** sotto il nome di un borgo, chi è adesso */
const SOTTOTITOLI: Partial<Record<RegionId, string>> = {
  villaggio: "La città del Re, dove si chiudono le porte",
  tollo: "Il paese di Barrù",
  mulini: "La farina di tutta la valle",
  valchiara: "Quattrocento piatti, nessuna voce",
  cadelponte: "L’unico passaggio per il nord",
  santacroce: "Qui i morti non stanno fermi",
  borgobrace: "Bruciato da fuori verso dentro",
  fontescura: "Ventidue banchi vuoti",
  malanome: "Il borgo che nessuno nomina",
};
/** le scene aspettano che la luce del viaggio si spenga */
let arrivoDopo = 0;
/** La prima volta in un borgo, con calma (nessun mostro addosso): la scena d'arrivo. */
function arrivoTick() {
  if (!world || outside || !region || modal || paused || scena.attiva || performance.now() < arrivoDopo || document.querySelector(".prima-guida")) return;
  const id = region, b = id === "villaggio" ? { x: VILLAGE.x, y: VILLAGE.y } : BORGHI.find((q) => q.id === id);
  if (!b || id === "tollo" || !SOTTOTITOLI[id]) return;
  const s = arrivo(id, REGIONS[id].name, SOTTOTITOLI[id]!), h0 = world.hero;
  if (!daVedere(profile.scene, s)) return;
  if (h0.dead || h0.cast || vita().carichi.mano || world.units.some((u) => u.team === "mostri" && !u.dead && u.awake && Math.hypot(u.x - h0.x, u.z - h0.z) < 16)) return;
  document.querySelector(".floor-intro")?.remove();
  scena.parti(s, { meta: { x: b.x + 0.5, z: b.y + 0.5 }, fine: () => { segnaVista(profile, s.id); saveWorld(); } });
}
function nearestCamp(
  enemies: string[],
  reg: RegionId | undefined,
  x: number,
  z: number,
) {
  let best: { x: number; z: number } | null = null;
  let bd = Infinity;
  for (const c of MAP.camps) {
    if (
      c.boss ||
      (reg && c.region !== reg) ||
      !c.enemies.some((e) => enemies.includes(e))
    )
      continue;
    const d = (c.x - x) ** 2 + (c.y - z) ** 2;
    if (d < bd) ((bd = d), (best = { x: c.x + 0.5, z: c.y + 0.5 }));
  }
  return best;
}

/**
 * Il campo più vicino dove ce n'è ancora qualcuno in piedi: svuotato il primo, la freccia passa al
 * prossimo invece di restare su un prato vuoto. (Si ricontrolla una volta al secondo.)
 */
const campoVivo = { q: "", t: 0, at: null as { x: number; z: number } | null };
function livingCamp(q: string, enemies: string[], reg: RegionId | undefined, x: number, z: number) {
  const ora = performance.now();
  if (campoVivo.q === q && ora - campoVivo.t < 1000) return campoVivo.at;
  campoVivo.q = q;
  campoVivo.t = ora;
  campoVivo.at = null;
  let bd = Infinity;
  for (const u of (outside ?? world)?.units ?? []) {
    if (u.dead || u.kind === "eroe" || !enemies.includes(u.defId)) continue;
    const d = (u.x - x) ** 2 + (u.z - z) ** 2;
    if (d >= bd || (reg && regionOf(MAP, u.x, u.z) !== reg)) continue;
    bd = d;
    campoVivo.at = { x: u.x, z: u.z };
  }
  const v = campoVivo.at;
  // lontano si indica il centro del suo campo (fermo), da vicino proprio lui
  if (v && bd > 144) {
    const c = nearestCamp(enemies, reg, v.x, v.z);
    if (c && Math.hypot(c.x - v.x, c.z - v.z) < 14) campoVivo.at = c;
  }
  return campoVivo.at;
}

function npcPos(id: string) {
  const via = vitaObj?.posto(id);
  if (via) return { x: via.x, z: via.z };
  const n = MAP.npcs.find((n) => n.id === id);
  return n ? { x: n.x + 0.5, z: n.y + 0.5 } : null;
}

/** Dove punta la freccia della missione seguita. */
function questTarget(q: QuestDef): { x: number; z: number } | null {
  if (!world) return null;
  const st = profile.quests[q.id];
  if (st.s === "pronta") return npcPos(q.giver);
  const o = q.objective;
  const h = outHero();
  switch (o.kind) {
    case "uccidi":
      return livingCamp(q.id, o.enemies, o.region, h.x, h.z) ?? nearestCamp(o.enemies, o.region, h.x, h.z);
    case "raccogli": {
      let best: { x: number; z: number } | null = null;
      let bd = Infinity;
      for (const p of world.pickups) {
        if (p.kind !== "reliquia" || p.item !== o.item) continue;
        const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
        if (d < bd) ((bd = d), (best = { x: p.x, z: p.z }));
      }
      return best;
    }
    case "passi": {
      const s = passoOra(profile, q);
      if (!s) return null;
      if (s.k === "uccidi") return livingCamp(q.id, s.nemici, s.regione, h.x, h.z) ?? nearestCamp(s.nemici, s.regione, h.x, h.z);
      if (s.k !== "raccogli") {
        const v = vita().meta(s);
        return v === undefined ? missioni().meta(s) : v;
      }
      let best: { x: number; z: number } | null = null, bd = Infinity;
      for (const p of world.pickups) {
        const d = (p.x - h.x) ** 2 + (p.z - h.z) ** 2;
        if (p.kind === "reliquia" && p.item === s.item && d < bd) ((bd = d), (best = { x: p.x, z: p.z }));
      }
      return best;
    }
    case "parla":
      return npcPos(o.npc);
    case "esplora": {
      const left = o.places.filter((pl) => !st.seen?.includes(pl));
      const lm = MAP.landmarks.find((l) => l.id === left[0]);
      return lm ? { x: lm.x + 0.5, z: lm.y + 0.5 } : (left[0] ? spotPos(MAP, left[0]) : null);
    }
    case "boss": {
      const l = LAIRS[o.enemy];
      if (l) return { x: l.x + 0.5, z: l.y + 0.5 };
      // boss delle grotte: si va alla bocca della grotta
      const cave = MAP.buildings.find((b) => b.boss === o.enemy) ?? (o.enemy === FINAL_BOSS ? cryptBuilding(MAP) : undefined);
      return cave ? { x: cave.door.x + 0.5, z: cave.door.y + 0.5 } : null;
    }
  }
}

/** La squadra è cambiata (armi, armature, tecniche): in due lo sa anche chi ospita. */
function teamChanged() {
  if (!world) return;
  if (coop?.role === "guest")
    coop.link.send({ t: "squadra", team: mySpecs(), pet: activePetSpec(profile) });
  world.refreshTeam(teamSlots());
}

function teamSlots() {
  return profile.team.map((id) => {
    const o = profile.heroes[id];
    // chi si unisce è Isotta anche ai propri occhi: spada, scudo e divisa sue
    const isotta = id === "barru" && coop?.role === "guest";
    return makeSlot(isotta ? "isotta" : id, vigore(profile.fame), isotta ? "base" : o.skin, o.skill, {
      skill2: o.skill2,
      grimoire: profile.grimoire,
      fame: profile.fame,
      arma: armaKey(profile, o.arma),
      gear: [
        ...SLOTS.map((k) => GEAR_BY_ID[o[k] ?? ""]),
        houseBonus(profile.casa?.posti),
      ],
      hideGear: profile.mostraArmatura === false,
      talents: o.talents,
    });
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
    if (itemsNeeded(profile, item) > 0)
      world.addQuestItems(MAP.items.filter((i) => i.item === item));
    else world.dropQuestItems(item);
  }
}

function refreshMarks() {
  const marks: Record<string, string> = {};
  for (const n of MAP.npcs) marks[n.id] = npcMark(profile, n.id) || story.mark(n.id);
  view.setNpcMarks(marks);
}
// le commissioni di Cecilia tornano dopo una pausa: quando scade, compare il "!" senza dover rientrare
let errandWasWaiting = false;
setInterval(() => {
  const waiting = errandWait(profile) > 0;
  if (errandWasWaiting && !waiting) refreshMarks();
  errandWasWaiting = waiting;
}, 3000);

/** Sul telefono: schermo intero e blocco in orizzontale, dove il browser lo permette. */
function goLandscape() {
  if (!matchMedia("(pointer: coarse)").matches || document.fullscreenElement)
    return;
  const o = window.screen.orientation as ScreenOrientation & {
    lock?: (o: string) => Promise<void>;
  };
  document.documentElement
    .requestFullscreen?.()
    .then(() => o.lock?.("landscape"))
    .catch(() => {});
}

/**
 * Si parte per il mondo: quello che non è già stato preparato mentre si guardava il menu si finisce qui,
 * sotto una schermata di caricamento, a pezzetti (lo schermo non si blocca mai).
 */
let entrando = false;
async function entra(parti: () => void, voce?: string) {
  if (entrando || world) return;
  if (sistemaTollo(MAP, profile)) view.rifai();
  fixTeam(profile);
  if (!profile.team.length) return;
  // (lo schermo intero va chiesto subito: il browser lo concede solo durante il tocco)
  goLandscape();
  entrando = true;
  const giro = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
  const c = caricamento();
  c.passo(voce ? 0 : view.prepK, voce ?? view.prepVoce);
  await giro();
  await giro();
  try {
    while (!view.prepara(MAP, 40)) {
      c.passo(view.prepK, voce ?? view.prepVoce);
      await giro();
    }
    c.passo(1, "Si parte");
    parti();
  } finally {
    entrando = false;
    // messaggi arrivati durante il caricamento
    while (inAttesa.length) inAttesa.shift()!();
    partiInsieme();
    // i primi fotogrammi mandano il mondo alla scheda grafica: si guardano quando sono passati
    for (let i = 0; i < 4; i++) await giro();
    c.via();
  }
}

/** In due: i messaggi che arrivano mentre il mondo si prepara aspettano, in ordine, che sia pronto. */
const inAttesa: (() => void)[] = [];
function conMondoPronto(serve: boolean, f: () => void) {
  if (entrando || inAttesa.length) {
    inAttesa.push(f);
    return;
  }
  if (!serve || world || view.pronta(MAP)) return f();
  inAttesa.push(f);
  void entra(() => {
    while (inAttesa.length) inAttesa.shift()!();
  });
}

function startWorld() {
  fixTeam(profile);
  if (!profile.team.length) return;
  goLandscape();
  run = newRunState();
  run.potions = Math.max(0, Math.min(MAX_POTIONS, Math.round(profile.potions)));
  world = rematchWorld(new World(MAP, teamSlots(), randomSeed(), run, {
    bossesDown: lairsDown(),
    chestsLooted: profile.chests,
    needs: newNeeds(profile.hunger, profile.thirst),
    ...rankOpts,
  }));
  refreshChests(world);
  world.autoAim = settings.autoTarget;
  // salvataggi rimasti bloccati su una missione già fatta (boss sconfitto prima di accettarla)
  settleDone(profile);
  const sp = spawnPoint();
  world.restoreTeam(sp.x, sp.z);
  arti.sapute = artiDi(profile);
  syncPet();
  syncQuestItems();
  world.addWeaponAltars(
    MAP.altars.filter((a) => !profile.armi.includes(a.arma)),
  );
  screen = "gioco";
  menuRoot.hidden = true;
  view.setOverworld(MAP);
  story.refreshVillage();
  view.snapCamera(sp.x, sp.z);
  hud.attach(world);
  resetCalendar();
  playMusic(regionOf(MAP, sp.x, sp.z));
  paused = false;
  modal = false;
  region = null;
  profile.runs += 1;
  profile.daily = ensureDaily(profile.daily, today(), profile.fame);
  saveProfile(profile);
  refreshMarks();
  for (const t of trophiesReady(profile)) trophySeen.add(t.id);
  wevent = null;
  eventCd = 120 + Math.random() * 90;
  weatherReg = null;
  isNight = daylight(dayPhase()) < 0.3;
  world.nightBoost = isNight ? NIGHT_BOOST : 1;
  setNightMusic(isNight);
  view.dayPhase = dayPhase();
  const w0 = world;
  if (daVedere(profile.scene, RISVEGLIO)) {
    // tre giorni dopo la Notte: ci si sveglia nell'erba, fuori dalla porta del villaggio
    const p = w0.spotNear(RISVEGLIO_A.x, RISVEGLIO_A.z), meta = { x: TOLLO.x + 0.5, z: TOLLO.y + 0.5 };
    w0.restoreTeam(p.x, p.z);
    view.snapCamera(p.x, p.z);
    occhi.yaw = Math.atan2(meta.x - p.x, meta.z - p.z);
    occhi.pitch = 0;
    scena.parti(RISVEGLIO, { meta, fine: () => { segnaVista(profile, RISVEGLIO.id); saveWorld(); if (world === w0) benvenuto(ui, w0); } });
  } else benvenuto(ui, w0);
}
/** fuori dalla porta, sulla strada dei Mulini */
const TOLLO = MAP.landmarks.find((l) => l.id === "tollo")!;
const RISVEGLIO_A = { x: TOLLO.x + 25, z: TOLLO.y - 7 };
let vitaObj: Vita | null = null;
const vita = () =>
  (vitaObj ??= new Vita({
    profile, map: MAP, view, ui,
    world: () => world,
    luogo: (id) => (MAP.npcs.some((n) => n.id === id) ? npcPos(id) : missioni().luogo(id)),
    news: questNews,
    flash: (t, c) => hud.flash(t, c ?? ""),
    toast,
    arma: (id) => grantWeapon(ARMA_BY_ID[id]),
    salva: () => saveWorld(),
    compagno: () => petChanged(),
    due,
  }));
let dueObj: Secondo | null = null;
/** il secondo atto: Gigante, ricordi, case da rifare, notti di nebbia, memoria dei borghi */
const due = () =>
  (dueObj ??= new Secondo({
    profile, map: MAP, view, ui, vita,
    world: () => world,
    luogo: (id) => (MAP.npcs.some((n) => n.id === id) ? npcPos(id) : missioni().luogo(id)),
    news: questNews,
    flash: (t, c) => hud.flash(t, c ?? ""),
    toast,
    salva: () => saveWorld(),
    tempo: (v) => {
      profile.tempo = v;
      resetCalendar();
      isNight = daylight(dayPhase()) < 0.3;
      if (world) world.nightBoost = isNight ? NIGHT_BOOST : 1;
      weatherReg = null;
      skyTick();
    },
    giorno: () => calendarAt(worldTempo()).day,
    notte: () => isNight,
    rifai: rifaiMondo,
    chiedi: (titolo, testo, scelte, fatto) => {
      modal = true;
      freezeInput();
      hud.hideHint();
      const npc = { ...NPCS.ines, name: titolo, title: "Con la tua faccia" };
      dialogueBox(ui, { npc, text: testo, choices: scelte.map((s) => ({ kind: "storia", id: s.id, label: `${s.label} (${s.nota})` })) } as Parameters<typeof dialogueBox>[1], (c) => {
        modal = false;
        fatto((c as { id: string }).id);
      });
    },
    ares: () => petChanged(),
    arti: () => (arti.sapute = artiDi(profile)),
    ospite: () => coop?.role === "guest",
  }));
segni.ordine = () => dueObj?.ordina() ?? null;
segni.combinato = (c) => {
  const l = (profile.combo ??= []);
  if (!l.includes(c.id)) {
    l.push(c.id);
    toast(`Combinazione scoperta: ${c.name}`, 4, c.color);
    play("altare");
  }
  profile.stat.combo = (profile.stat.combo ?? 0) + 1;
  vita().evento("combo", c.id);
};
/** Le case di Tollo sono cambiate: si smonta il mondo e si rimonta sotto la schermata di caricamento. */
function rifaiMondo(voce: string, dopo: () => void) {
  if (outside) exitHouse();
  saveWorld();
  sistemaTollo(MAP, profile);
  dueObj?.via();
  setAmbience(null);
  hud.detach();
  world = null;
  run = null;
  modal = paused = false;
  view.rifai();
  void entra(() => {
    startWorld();
    dopo();
  }, voce);
}
let pescaObj: Pesca | null = null;
const lenza = () =>
  (pescaObj ??= new Pesca({
    view, map: MAP, ui,
    tira: () => {
      const reg = region ?? regionOf(MAP, world!.hero.x, world!.hero.z), esca = usaEsca(profile), uno = () => rollFish(reg, Math.random);
      const id = esca.raro ? piuRaro(uno(), uno()) : uno();
      return { id, kg: rollWeight(id, Math.random), attesa: esca.attesa, esca: esca.esca?.name };
    },
    preso: (id, kg) => {
      const prima = reconcileBag(profile.cesta ?? [], profile.inv);
      if (!addItem(profile.inv, id, 1)) return null;
      const primo = !(profile.pesca[id] > 0), recs = (profile.recordPesci ??= {}), record = kg > (recs[id] ?? 0);
      profile.pesca[id] = (profile.pesca[id] ?? 0) + 1;
      if (record) recs[id] = kg;
      profile.cesta = [...prima, { id, kg }];
      vita().evento("pesca");
      checkTrophies();
      saveProfile(profile);
      return { record, primo };
    },
    dillo: (t) => toast(t),
  }));
segni.riuscito = () => {
  profile.stat.segni = (profile.stat.segni ?? 0) + 1;
  vita().evento("segno");
};
segni.vietato = () => (dueObj?.gigante ? "Le mani sono troppo grandi" : vitaObj?.pieneMani ? "Hai le mani piene" : pescaObj?.attiva ? "Hai in mano la canna" : null);

/** Il Taccuino di Barrù, aperto a una pagina. */
function apriTaccuino(p: Pagina) {
  if (!world || !run || modal || paused || scena.attiva) return;
  saveWorld();
  modal = true;
  freezeInput();
  hud.hideHint();
  taccuino(ui, profile, p, {
    salva: () => saveProfile(profile),
    segui: (id) => ((profile.track = id), saveProfile(profile)),
    mappa: () => setTimeout(() => openMap(), 30),
    impugna: (id) => equipWeapon("barru", id),
    cambiata: () => {
      arti.sapute = artiDi(profile);
      teamChanged();
    },
    usa: (id) => {
      const w = world!, no = w.itemBlock(id);
      if (no) return no;
      if (!removeItem(profile.inv, id, 1)) return "Non ne hai più";
      w.useItem(id);
      handleEvents(w.events);
      return null;
    },
    premio: ritiraTrofeo,
    chiudi: () => {
      modal = false;
      saveWorld();
      setTimeout(showNextWeapon, 200);
    },
  });
}
/** Il banco di un mercante. */
function apriBanco(id: string) {
  if (!world || !run || modal) return;
  if (portaChiusa(profile, PERSONA[id].paese)) {
    toast(RIFIUTO[Math.floor(Math.random() * RIFIUTO.length)], 4, "#ff9a8a");
    return;
  }
  saveWorld();
  modal = true;
  freezeInput();
  hud.hideHint();
  bottega(ui, profile, PERSONA[id], {
    giorno: calendarAt(worldTempo()).day,
    pozioni: () => run!.potions,
    comprato: (v) => {
      if (v.tipo === "pozione") run!.potions = Math.min(MAX_POTIONS, run!.potions + 1);
      if (v.id === "letto") curaMia();
      vita().evento("compra", v.id);
      saveWorld();
    },
    venduto: (v) => {
      profile.stat.venduti = (profile.stat.venduti ?? 0) + 1;
      vita().evento("vendi", v.id);
      saveProfile(profile);
    },
    impugna: (a) => equipWeapon("barru", a),
    chiudi: () => {
      modal = false;
      checkTrophies();
      saveWorld();
    },
  });
}
let missioniObj: Missioni | null = null;
const missioni = () => (missioniObj ??= new Missioni({ profile, map: MAP, view, news: questNews, flash: (s, c) => hud.flash(s, c ?? "") }));
scena.monta({ view, ui, world: () => world, setModal: (on) => (modal = on), freezeInput });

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
  // (in barca resta l'ultimo posto a terra)
  if (!oh.dead && !oh.nave) profile.pos = { x: oh.x, z: oh.z };
  saveProfile(profile);
}

function leaveWorld(tieniCoop = false) {
  if (tower) exitTower();
  if (outside) {
    if (coop?.role === "guest") guestLeaveHouse();
    else exitHouse();
  }
  saveWorld();
  if (!tieniCoop) endCoop();
  setAmbience(null);
  hud.detach();
  dueObj?.via();
  world = null;
  run = null;
  modal = false;
  paused = false;
  show("hub");
}

/** Una sola scritta del luogo alla volta: una nuova prende il posto della precedente. */
let introEl: HTMLElement | null = null;
let introTimers: number[] = [];
function regionIntro(title: string, sub: string) {
  introTimers.forEach((t) => clearTimeout(t));
  introEl?.remove();
  const el = h(
    "div",
    { class: "floor-intro" },
    h("b", null, title),
    h("span", null, sub),
  );
  introEl = el;
  ui.append(el);
  introTimers = [
    window.setTimeout(() => el.classList.add("out"), 1700),
    window.setTimeout(() => el.remove(), 2300),
  ];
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
  world.events.push({
    k: "boom",
    x: world.hero.x,
    z: world.hero.z,
    r: 2.6,
    color: "#ffd23f",
  });
  world.events.push({
    k: "testo",
    x: world.hero.x,
    z: world.hero.z,
    text: `LIVELLO ${profile.fame}!`,
    color: "#ffd23f",
  });
  hud.flash(
    `Livello ${profile.fame}! ${levels > 1 ? `${levels} punti` : "Un punto"} per l’Albero, nel Taccuino`,
    "ult",
  );
  play("vittoria");
}

function questNews(list: QuestDef[]) {
  for (const q of list) {
    const st = profile.quests[q.id];
    if (st.s === "pronta") {
      hud.flash(`${q.title}: fatto! Torna da ${NPCS[q.giver].name}`, "ult");
      play("campana");
    } else toast(`${q.title}: ${progressLabel(q, st)}`);
  }
  while (pensieri.length) toast(`«${pensieri.shift()}»`, 5, "#cfd8e3");
  if (list.length) {
    syncQuestItems();
    refreshMarks();
    saveProfile(profile);
  }
}

function freezeInput() {
  if (!world) return;
  const i = world.input;
  i.mx = i.mz = 0;
  i.attack =
    i.attackTap =
    i.skill =
    i.skill2 =
    i.ult =
    i.use =
    i.potion =
      false;
  i.swap = null;
}

function openTalk(id: string) {
  if (!world || modal) return;
  if (id === FESTAIOLO) return openFestaiolo();
  if (id === "nerina") return isole().parla();
  if (PERSONA[id] && !(profile.conosciuti ??= []).includes(id)) {
    profile.conosciuti.push(id);
    toast(`${PERSONA[id].name} è nel Taccuino`, 2.6, "#ffe9b0");
  }
  const dette = parolePasso(profile, id);
  const nuove = onTalk(profile, id);
  hud.hideHint();
  modal = true;
  freezeInput();
  const chi = MAP.npcs.find((n) => n.id === id);
  const chiSta = vitaObj?.posto(id);
  occhi.volto = chi ? { x: chiSta?.x ?? chi.x + 0.5, z: chiSta?.z ?? chi.y + 0.5, y: 1.3 } : null;
  play("tap");
  if (dette) {
    // il passo di una missione: prima quello che ha da dire, poi si va avanti
    dialogueBox(ui, dette, () => {
      modal = false;
      questNews(nuove);
    });
    return;
  }
  questNews(nuove);
  const t0 = talk(profile, id, (chatCount[id] = (chatCount[id] ?? -1) + 1));
  scheduleTalk(id, t0);
  // storia: bivi morali al posto della chiacchierata, cuori e regali dell'amicizia nel dialogo
  const t = t0;
  dialogueBox(ui, t, (c) => {
    modal = false;
    if (!world || !run) return;
    if (c.kind === "storia") story.choice(id, c.id);
    else if (c.kind === "accetta") {
      if (!accept(profile, c.quest)) return;
      profile.track = c.quest;
      syncQuestItems();
      if (profile.quests[c.quest]?.s === "pronta") {
        // l'avevi già fatta (es. il boss era già caduto): te la consegna subito, sorpreso
        refreshMarks();
        saveWorld();
        setTimeout(() => openTalk(id), 350);
        return;
      }
      hud.flash(`Nuova missione: ${QUEST_BY_ID[c.quest].title}`, "");
      play("campana");
    } else if (c.kind === "consegna") {
      const q = QUEST_BY_ID[c.quest];
      const r = turnIn(profile, c.quest);
      if (!r) return;
      if (PERSONA[id]) muta(profile, PERSONA[id].paese, 12);
      if (q.reward.potions)
        run.potions = Math.min(MAX_POTIONS, run.potions + q.reward.potions);
      if (profile.track === c.quest) delete profile.track;
      syncQuestItems();
      world.events.push({
        k: "testo",
        x: world.hero.x,
        z: world.hero.z,
        text: `+${q.reward.xp} XP`,
        color: "#9fe7ff",
      });
      hud.flash(
        `Ricompensa: ${q.reward.xp} XP e ${q.reward.coins} monete`,
        "ult",
      );
      play("forziere");
      if (q.reward.pack)
        setTimeout(
          () => toast("Hai ricevuto una busta: aprila al campo base"),
          600,
        );
      applyFame(r.levels);
      const pr = armaDiMissione(q.id);
      const premio = () => pr && grantWeapon(ARMA_BY_ID[pr.id]);
      // l'ultima missione: prima la scena che chiude la storia, poi il premio
      if (c.quest === "nome" && daVedere(profile.scene, FINALE)) {
        const chi = MAP.npcs.find((n) => n.id === id), h0 = world.hero;
        setTimeout(() => scena.parti(FINALE, { meta: chi ? { x: chi.x + 0.5, z: chi.y + 0.5 } : { x: h0.x, z: h0.z - 3 }, fine: () => { segnaVista(profile, FINALE.id); saveWorld(); setTimeout(premio, 900); } }), 2200);
      } else if (pr) setTimeout(premio, 1500);
      story.afterTurnIn(q);
      // se c'è il capitolo successivo, il personaggio continua a parlare
      if (npcMark(profile, id) === "!") setTimeout(() => openTalk(id), 450);
    } else if (c.kind === "banco") setTimeout(() => apriBanco(id), 0);
    else if (c.kind === "oblio") {
      const no = dimentica(profile);
      if (no) toast(no);
      else {
        arti.sapute = artiDi(profile);
        teamChanged();
        play("altare");
        hud.flash("L’Albero è di nuovo spoglio: i punti sono tornati", "ult");
      }
    } else if (c.kind === "grimorio") openGrimoire();
    else if (c.kind === "negozio") openShop(c.shop);
    else if (c.kind === "compagni") openPetMenu();
    else if (c.kind === "forgia") forgia().open();
    else if (c.kind === "stalla") cavalli().open();
    else if (c.kind === "falegname") openCarpenter();
    else if (c.kind === "stanza") {
      // una notte alla locanda: Antonella prepara la stanza, la squadra si sveglia come nuova
      if (world.rest(ROOM_PRICE)) {
        if (coop?.role === "guest") curaMia();
        saveWorld();
        hud.flash("Una notte alla locanda: squadra in piena salute e piena di forze", "ult");
      } else hud.flash(`Una stanza costa ${ROOM_PRICE} monete`, "");
    }
    else if (c.kind === "minigiochi") openInnGames();
    else if (c.kind === "mercatino") openMarket();
    else if (c.kind === "pesci") openFishMarket("vendi");
    else if (c.kind === "catalogo-pesci") openFishMarket("catalogo");
    else if (c.kind === "cura") {
      curaMia();
      run.potions = Math.max(run.potions, 3);
      world.events.push({
        k: "boom",
        x: world.hero.x,
        z: world.hero.z,
        r: 2,
        color: "#7dff9a",
      });
      toast("Mirta rimette in forze la squadra e ti riempie la bisaccia");
      play("terme");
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
  if (id === "galleria") {
    catalogDialog(ui, profile, {
      wear: (hid, sk) => {
        profile.heroes[hid].skin = sk;
        saveProfile(profile);
        teamChanged();
      },
      onClose: () => {
        modal = false;
        saveProfile(profile);
      },
    });
    return;
  }
  const bought: string[] = [];
  shopDialog(ui, SHOPS[id], {
    coins: () => profile.coins,
    offers: () =>
      stock(id, profile, {
        potions: run!.potions,
        tempo: worldTempo(),
        hero: world?.team[world.active].def.id,
        duel: mondo().dueling,
      }),
    buy: (offer) => {
      if (!world || !run) return "chiuso";
      const spent = profile.coins;
      const r = buy(id, offer, profile, {
        potions: run.potions,
        tempo: worldTempo(),
        hero: world.team[world.active].def.id,
        duel: mondo().dueling,
      });
      if (typeof r === "string") {
        toast(r);
        return r;
      }
      if (r.potions !== undefined) run.potions = r.potions;
      if (r.heal) {
        curaMia();
        world.events.push({
          k: "boom",
          x: world.hero.x,
          z: world.hero.z,
          r: 2,
          color: "#ffd166",
        });
      }
      if (r.weapon) bought.push(r.weapon);
      if (r.gear) gearQueue.push(GEAR_BY_ID[r.gear]);
      if (r.tech || r.level) teamChanged();
      if (r.pet) syncPet();
      if (r.level) {
        world.events.push({
          k: "boom",
          x: world.hero.x,
          z: world.hero.z,
          r: 2.4,
          color: "#ffd166",
        });
        play("altare");
      }
      play(r.tech || r.weapon ? "forziere" : "moneta");
      toast(r.msg);
      const friend = story.onBuy(id, spent - profile.coins);
      if (friend) toast(friend, 3, "#ff8aa0");
      mondo().bought(r);
      saveWorld();
      return null;
    },
    // alla Scuola d'armi si vede (e si cambia) l'eroe in campo: le tecniche sono le sue
    team:
      id === "maestro"
        ? () =>
            world!.team.map((sl, i) => ({
              name: sl.def.name,
              portrait: portrait(sl.def.id, sl.skin),
              active: i === world!.active,
              alive: sl.alive,
            }))
        : undefined,
    swap: (i) => !!world && world.doSwap(i, true),
    onClose: () => {
      modal = false;
      refreshMarks();
      // le armi comprate si possono dare subito a un eroe, come quelle trovate
      for (const w of bought)
        if (ARMA_BY_ID[w]) weaponQueue.push(ARMA_BY_ID[w]);
      showNextWeapon();
      if (!modal) showNextGear();
    },
  });
}

/**
 * Si entra in casa: il mondo aperto resta da parte (con l'eroe davanti alla porta) e la squadra
 * passa in una piccola mappa a sé, la casa, dove si gira col personaggio. Si esce dalla porta.
 */
function enterHouse() {
  if (!world || !run || outside) return;
  if (coop?.role === "guest") {
    // chi si è unito chiede di entrare in casa sua: chi ospita ce lo porta (da solo, o da lui se è già in casa)
    if (performance.now() - exitAsked > 1000) {
      exitAsked = performance.now();
      coop.link.send({ t: "casa", posti: salaInPosti(profile) });
    }
    return;
  }
  if (modal) return;
  saveWorld();
  profile.casa = {
    ...profile.casa,
    visite: (profile.casa?.visite ?? 0) + 1,
    mobili: profile.casa?.mobili ?? [],
  };
  saveProfile(profile);
  soupDone = false;
  const HOME = furnishedHouse(salaInPosti(profile));
  outside = world;
  const home = new World(HOME, outside.team, randomSeed(), run, {
    active: outside.active,
    needs: outside.needs,
    safe: true,
  });
  home.autoAim = settings.autoTarget;
  home.chiediOra = true;
  home.hero.face = Math.PI;
  // in due ognuno entra per conto suo: l'amico resta fuori a esplorare (e può raggiungerci)
  const p2 = outside.p2;
  if (coop?.role === "host" && p2) splitFrom(outside, "in casa");
  world = home;
  houseOwner = "mia";
  showHouse(
    HOME,
    p2 ? "L’amico resta fuori: può raggiungerti" : "Riposa, cucina, cambiati e salva",
  );
  if ((profile.casa?.visite ?? 0) <= 1)
    hud.showHint(
      "Letto: squadra in salute. Camino e sidro: bonus. Cucina: zuppa e piatti col pescato. Armadio: vestiti. Baule: armi. Forziere all’ingresso: deposita tutto, senza limiti. Diario: salvataggi.",
      9,
    );
}

/** Mostra l'interno della casa (per chi ospita e per chi si è unito). */
function showHouse(HOME: HouseData, sub: string) {
  if (!world) return;
  inside = HOME;
  insideBld = null;
  nearNpc = null;
  view.questGoal = null;
  view.enterHouse(HOME);
  view.snapCamera(world.hero.x, world.hero.z);
  pickMusic();
  hud.attach(world);
  // in casa la minimappa del mondo non serve
  hud.minimap.style.visibility = "hidden";
  play("arrivo");
  regionIntro(houseOwner === "mia" ? "Casa tua" : "Casa del tuo amico", sub);
}

/** Il forziere senza fondo di casa: ognuno ha il suo (anche in due). */
function openStash() {
  if (!world || modal) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  stashDialog(ui, {
    stash: () => profile.stash,
    inv: () => profile.inv,
    deposit: (id) => {
      const n = stashDeposit(profile.stash, profile.inv, id);
      if (n) saveProfile(profile);
      return n;
    },
    take: (id) => {
      const n = stashTake(profile.stash, profile.inv, id);
      if (n) saveProfile(profile);
      return n;
    },
    onClose: () => {
      modal = false;
      saveProfile(profile);
    },
  });
}

/** Chi si è unito: chi ospita ci ha portati in una casa. Il mondo specchio diventa la casa. */
function guestEnterHouse(
  posti: Record<string, string>,
  owner: "host" | "guest",
) {
  if (!world || !run || coop?.role !== "guest") return;
  if (outside) guestLeaveHouse();
  const HOME = furnishedHouse(posti);
  outside = world;
  const home = new World(HOME, outside.team, randomSeed(), run, {
    active: outside.active,
    needs: outside.needs,
    safe: true,
  });
  home.autoAim = settings.autoTarget;
  home.units = home.units.filter((u) => u.kind === "eroe");
  world = home;
  snapQ = [];
  guestLoc = owner === "guest" ? "hg" : "hh";
  guestStarted = false;
  soupDone = false;
  houseOwner = owner === "guest" ? "mia" : "amico";
  showHouse(
    HOME,
    houseOwner === "mia"
      ? "Il tuo amico è entrato con te"
      : "Sei ospite: forziere e cucina restano i tuoi",
  );
}

/** Un edificio della mappa, o la Cripta della storia (che nella mappa non c'è). */
const ARES = "boss-ares";
const bldById = (id: number) => MAP.buildings[id] ?? storyBuilding(MAP, id);
/**
 * Il boss della grotta resta giù per un giorno di gioco dopo la vittoria, poi torna più forte
 * (rematch.ts). Ares no: torna ogni volta che rientri, un grado più forte.
 */
const bossStaysDown = (b: Building) => !!b.boss && b.boss !== ARES && bossAway(profile, b.boss);
/** boss delle tane battuti da poco (chi non ha ancora lasciato il suo cucciolo torna subito) */
/** Barrù è uno solo ed è l'eroe: niente boss errante, niente rivincite */
const SOLO_STORIA: boolean = true;
const lairsDown = () => [...profile.bosses, BARRU];
/** rivincite: il grado dei boss e quando possono tornare nelle tane del mondo aperto */
const rankOpts = { bossRank: (id: string) => bossRankNext(profile, id) };
function rematchWorld(w: World) {
  // qui chi cade resta a terra: la storia non torna indietro
  w.bossBack = () => false;
  // Barrù, il gigante errante: dove si trova dipende dal tempo del mondo; torna un giorno dopo la vittoria
  w.roamClock = () => worldTempo();
  // il Gigante delle Nebbie non gira per la valle: è chi tiene il martello
  w.barruBack = () => false;
  // la carovana in viaggio (caravan.ts): la muove chi ospita, l'amico la riceve nello stato
  if (w.open) w.car = w.carSim = newCaravan(MAP, worldTempo());
  return w;
}

/** Chi si è unito: chi ospita ci ha portati in un edificio. Stessa pianta, i mostri arrivano con lo stato. */
function guestEnterBuilding(id: number, enemies: boolean) {
  if (!world || !run || coop?.role !== "guest") return;
  const b = bldById(id);
  if (!b) return;
  if (outside) guestLeaveHouse();
  const data = generateInterior(
    b,
    enemies,
    bossStaysDown(b),
  );
  outside = world;
  const w = new World(data, outside.team, randomSeed(), run, {
    active: outside.active,
    needs: outside.needs,
    region: b.region,
  });
  w.autoAim = settings.autoTarget;
  w.units = w.units.filter((u) => u.kind === "eroe");
  refreshChests(w);
  world = w;
  inside = data;
  insideBld = b;
  nearNpc = null;
  snapQ = [];
  guestLoc = `b${id}`;
  guestStarted = false;
  view.questGoal = null;
  view.enterHouse(data);
  view.snapCamera(w.hero.x, w.hero.z);
  hud.attach(w);
  hud.minimap.style.visibility = "hidden";
  play("arrivo");
  pickMusic();
  sottoArrivo(b);
  regionIntro(b.name, "Insieme al tuo amico: i bauli che apri sono tuoi");
}

function guestLeaveHouse() {
  if (!outside || !world) return;
  world = outside;
  outside = null;
  if (guestTower) {
    logClimb(towerRec(), guestTower.floor, world.team.map((s) => s.def.id), today());
    for (const k of Object.keys(profile.bauli)) if (k.startsWith("torre:")) delete profile.bauli[k];
    saveProfile(profile);
    regionIntro("Torre dell’Infinito", `Sei arrivato al piano ${guestTower.floor}`);
    guestTower = null;
    view.leaveTower();
  } else view.leaveHouse();
  inside = HOUSE;
  insideBld = null;
  region = null;
  snapQ = [];
  guestLoc = "o";
  guestStarted = false;
  hud.attach(world);
  hud.minimap.style.visibility = "";
  play("arrivo");
  pickMusic();
}

/**
 * Si entra in un edificio del mondo (rovina, chiesa, torre): come la casa, ma con mostri e bauli.
 * I mostri tornano dopo un po' (RESPAWN_SECS) da quando l'edificio è stato ripulito.
 */
/** L'interno di un edificio, coi mostri se non è stato ripulito da poco. */
function makeBuilding(b: Building, from: World, pieno = false): { w: World; data: HouseData; enemies: boolean } {
  const cleared = profile.edifici[String(b.id)];
  const withEnemies = pieno || !(
    cleared !== undefined && profile.tempo - cleared < RESPAWN_SECS
  );
  if (withEnemies && cleared !== undefined) delete profile.edifici[String(b.id)];
  const data = generateInterior(
    b,
    withEnemies,
    bossStaysDown(b),
  );
  const w = new World(data, from.team, randomSeed(), run!, {
    active: from.active,
    needs: from.needs,
    region: b.region,
    ...rankOpts,
  });
  w.autoAim = settings.autoTarget;
  w.hero.face = Math.PI;
  if (withEnemies && b.kind !== "rovina" && b.kind !== "grotta")
    w.promoteElite();
  // sotterranei: il campione che tiene la discesa ha un nome e un tratto suoi, sempre quelli
  const g = pianoDi(b.id)?.p.guardia;
  const posto = g && data.spawns.find((s) => s.room === SALA_SIGILLO);
  if (posto) {
    const u = w.units.find((x) => x.defId === g.enemy && Math.hypot(x.x - posto.x - 0.5, x.z - posto.y - 0.5) < 0.6);
    if (u) w.makeElite(u, g.forza, g.trait, g.name);
  }
  refreshChests(w);
  return { w, data, enemies: withEnemies };
}

function enterBuilding(id: number, pieno = false) {
  if (!world || !run || outside) return;
  if (coop?.role === "guest") return;
  if (modal || paused) return;
  const b = bldById(id);
  if (!b) return;
  saveWorld();
  // l'amico è già lì dentro da solo: lo si raggiunge
  if (p2Room?.bld?.id === id) return hostJoinRoom();
  const { w, data } = makeBuilding(b, world, pieno);
  outside = world;
  // in due ognuno entra per conto suo: l'amico resta fuori a esplorare (e può raggiungerci)
  if (coop?.role === "host" && outside.p2)
    splitFrom(outside, `in ${b.name.toLowerCase()}`);
  world = w;
  showBuilding(b, data, data.start.x + 0.5, data.start.y + 0.5);
}


// ───────────────────────── Torre dell'Infinito ─────────────────────────

/** La salita in corso: piano, seme dei piani e monete raccolte dentro. */
let tower: { floor: number; start: number; seed: number; data: DungeonData; next: number } | null = null;

const towerRec = () => (profile.torre = cleanTowerRecord(profile.torre));

/** Il portone della torre: record, classifica e da che piano partire. */
/** davanti al portone della Torre dell'Infinito (fuori dal villaggio, a nord-est) */
function towerDoorNear(): boolean {
  const door = MAP.tower?.door;
  if (!door || !world || outside || tower || world.d !== MAP || world.hero.dead) return false;
  return Math.hypot(world.hero.x - (door.x + 0.5), world.hero.z - (door.y + 0.5)) < 1.8;
}

function openTowerGate() {
  if (!world || modal || outside) return;
  const rec = towerRec();
  modal = true;
  freezeInput();
  const close = () => {
    box.remove();
    modal = false;
  };
  const starts = startFloors(rec);
  const box = h(
    "div",
    { class: "modal-back" },
    h(
      "div",
      { class: "modal tower-gate", role: "dialog", "aria-label": "Torre dell’Infinito" },
      h("h2", null, "Torre dell’Infinito"),
      h(
        "p",
        { class: "tower-lore" },
        "Una torre di pietra e oro che nessuno ha mai visto finire. Ogni piano è diverso; ogni cinque, un custode. Sconfitto un custode, puoi ripartire dal piano dopo.",
      ),
      h(
        "div",
        { class: "tower-cols" },
        h(
          "div",
          { class: "tower-col" },
          h("h3", null, "Il tuo record"),
          h("p", { class: "tower-best" }, rec.best ? `Piano ${rec.best}` : "Nessuna salita"),
          h("p", { class: "tower-sub" }, `Salite: ${rec.runs} · Prossimo custode: ${towerGuardian(Math.max(5, Math.ceil((rec.checkpoint + 1) / 5) * 5)).name}`),
          h("h3", null, "Classifica"),
          rec.log.length
            ? h(
                "ol",
                { class: "tower-log" },
                ...rec.log.map((e) =>
                  h("li", null, h("b", null, `Piano ${e.floor}`), h("span", null, ` ${e.date} · ${e.team.map((id) => heroById(id)?.name ?? id).join(", ")}`)),
                ),
              )
            : h("p", { class: "tower-sub" }, "Ancora vuota: sali e lascia il tuo nome."),
        ),
        h(
          "div",
          { class: "tower-col tower-starts" },
          h("h3", null, "Parti dal piano"),
          coop?.role === "guest"
            ? h("button", { class: "btn wide", type: "button", onclick: () => (close(), coop?.link.send({ t: "sali", floor: 0 })) }, `Raggiungi ${peerName || "l’amico"}`)
            : null,
          ...starts
            .slice()
            .reverse()
            .slice(0, 6)
            .map((f, i) =>
              h(
                "button",
                {
                  class: `btn wide${i === 0 ? " primary" : ""}`,
                  type: "button",
                  onclick: () => {
                    close();
                    // chi si è unito sale per conto suo: il piano glielo prepara chi muove il mondo
                    if (coop?.role === "guest") coop.link.send({ t: "sali", floor: f });
                    else enterTower(f);
                  },
                },
                `Piano ${f} · ${towerTheme(f).name}`,
              ),
            ),
          h("button", { class: "btn ghost wide", type: "button", onclick: close }, "Non ora"),
        ),
      ),
    ),
  );
  ui.append(box);
}

function makeTowerWorld(floor: number, from: World): { w: World; data: DungeonData } {
  const data = towerFloor(floor, tower!.seed);
  const w = new World(data, from.team, randomSeed() ^ floor, run!, {
    active: from.active,
    needs: from.needs,
  });
  w.autoAim = settings.autoTarget;
  w.hero.face = Math.PI;
  return { w, data };
}

function enterTower(floor: number) {
  if (!world || !run || outside || tower) return;
  if (coop?.role === "guest") return;
  saveWorld();
  const rec = towerRec();
  rec.runs++;
  tower = { floor, start: floor, seed: randomSeed(), data: MAP as unknown as DungeonData, next: 0 };
  const { w, data } = makeTowerWorld(floor, world);
  tower.data = data;
  outside = world;
  // in due ognuno sale per conto suo: l'amico resta dov'è (e dal portone può raggiungerci)
  if (coop?.role === "host" && outside.p2) splitFrom(outside, "nella Torre dell’Infinito");
  world = w;
  insideBld = null;
  nearNpc = null;
  view.questGoal = null;
  view.enterTower(data);
  view.snapCamera(data.start.x + 0.5, data.start.y + 0.5);
  view.startArrival();
  hud.attach(world);
  hud.minimap.style.visibility = "hidden";
  play("portale");
  pickMusic();
  towerIntro();
  saveProfile(profile);
}

function towerIntro() {
  if (!tower || !world) return;
  const f = tower.floor;
  regionIntro(
    `Torre · Piano ${f}`,
    isGuardianFloor(f) ? `Il custode ti aspetta: ${towerGuardian(f).name}` : `${towerTheme(f).name} · ${world.enemiesLeft()} mostri`,
  );
}

/** Le scale si aprono: salita animata, poi il piano dopo con premio e record. */
function towerTick(dt: number) {
  if (!tower || !world) return;
  if (tower.next > 0) {
    tower.next -= dt;
    if (tower.next <= 0) nextTowerFloor();
    return;
  }
  if (world.state === "scale") {
    tower.next = 1.6;
    view.startDescent();
  }
}

function nextTowerFloor() {
  if (!tower || !world || !run) return;
  const done = tower.floor;
  const rec = towerRec();
  const coins = floorReward(done);
  world.coins += coins;
  const up = grantXp(profile, floorXp(done));
  if (up) applyFame(up);
  if (isGuardianFloor(done)) guardianDown(rec, done);
  tower.floor++;
  const record = reachFloor(rec, tower.floor);
  const old = world;
  const { w, data } = makeTowerWorld(tower.floor, old);
  w.coins = old.coins;
  w.kills = old.kills;
  const keep = old.hero.buffs.filter((b) => b.id === "camino");
  w.hero.buffs.push(...keep);
  tower.data = data;
  world = w;
  if (coop?.role === "host" && old.p2) towerBringP2(old, w, true);
  view.enterTower(data);
  view.snapCamera(data.start.x + 0.5, data.start.y + 0.5);
  view.startArrival();
  hud.attach(world);
  hud.minimap.style.visibility = "hidden";
  towerIntro();
  toast(`Piano ${done} superato: +${coins} monete${record ? " · nuovo record!" : ""}`, 3, record ? "#ffd166" : undefined);
  saveWorld();
}

/** Esce dalla torre (a piedi o perché la squadra è caduta): fuori, davanti al portone. */
function exitTower(fallen = false) {
  if (!tower || !outside || !world) return;
  const rec = towerRec();
  const reached = tower.floor - (fallen ? 0 : 0);
  logClimb(rec, reached, world.team.map((s) => s.def.id), today());
  const room = world;
  outside.coins += room.coins;
  outside.kills += room.kills;
  room.coins = room.kills = 0;
  // l'amico era con noi: resta nella torre e continua da solo finché vuole
  if (coop?.role === "host" && room.p2) {
    room.state = "gioco";
    hideHost(room);
    p2Room = { w: room, bld: null, data: tower.data as unknown as HouseData, owner: "guest", tower: { floor: tower.floor, seed: tower.seed, next: 0 } };
    netReset();
    coop.link.send({ t: "avviso", text: `${myName()} è uscito dalla Torre: tu puoi continuare a salire` });
  }
  world = outside;
  outside = null;
  view.leaveTower();
  const gate = MAP.tower?.door;
  const x = gate ? gate.x + 0.5 : world.hero.x;
  const z = gate ? gate.y + 0.9 : world.hero.z;
  world.rejoin(room.active, x, z, 0);
  world.sheltered.delete(world.team);
  // i forzieri della torre non restano nel salvataggio
  for (const k of Object.keys(profile.bauli)) if (k.startsWith("torre:")) delete profile.bauli[k];
  tower = null;
  view.snapCamera(x, z);
  hud.attach(world);
  hud.minimap.style.visibility = "";
  play("arrivo");
  pickMusic();
  regionIntro("Torre dell’Infinito", `Sei arrivato al piano ${reached}`);
  saveWorld();
}

/** In due: l'amico passa dal mondo di prima a quello del piano, e gli si dice dove costruirlo. */
function towerBringP2(from: World, to: World, su = false) {
  if (!from.p2 || !tower) return;
  const p2 = from.p2;
  from.removePlayer2(true);
  from.sheltered.delete(p2.team);
  to.addPlayer2(p2.team, p2.active, true);
  to.p2Respawn = from.p2Respawn;
  netReset();
  coop?.link.send({ t: "torre", floor: tower.floor, seed: tower.seed, su });
}

/** Chi si è unito entra nella Torre: da un piano suo, oppure (0) dove sta salendo chi ospita. */
function p2ClimbTower(floor: number) {
  if (coop?.role !== "host" || !world || p2Room) return;
  if (floor === 0) {
    const out = splitWorld();
    if (tower && out?.p2) towerBringP2(out, world);
    else coop.link.send({ t: "avviso", text: `${myName()} non è nella Torre` });
    return;
  }
  const ow = openWorld();
  if (ow.p2 && !ow.p2.hero.dead) p2TowerFloor(ow, Math.max(1, Math.min(9999, floor)), randomSeed() >>> 0, false);
}

/** Un piano della Torre solo per l'amico: chi ospita resta dov'è. */
function p2TowerFloor(from: World, floor: number, seed: number, su: boolean) {
  if (!world || !run || !from.p2) return;
  const p2 = from.p2;
  const paused2 = from.sheltered.has(p2.team);
  const data = towerFloor(floor, seed);
  const room = new World(data, world.team, randomSeed() ^ floor, run, { active: world.active, needs: world.needs });
  hideHost(room);
  from.removePlayer2(true);
  room.addPlayer2(p2.team, p2.active, true);
  if (paused2) room.sheltered.add(p2.team);
  p2Room = { w: room, bld: null, data: data as unknown as HouseData, owner: "guest", tower: { floor, seed, next: 0 } };
  netReset();
  coop?.link.send({ t: "torre", floor, seed, su });
}

/** La salita dell'amico da solo: scale, piano dopo, caduta. */
function p2TowerTick(dt: number) {
  const t = p2Room?.tower;
  const w = p2Room?.w;
  if (!t || !w?.p2) return;
  if (t.next > 0) {
    t.next -= dt;
    if (t.next <= 0) p2TowerFloor(w, t.floor + 1, t.seed, true);
  } else if (w.state === "scale") t.next = 1.6;
  else if (w.p2.hero.dead && w.p2Respawn > 0 && w.p2Respawn < 6) {
    // caduto: la salita finisce e si rialza davanti al portone
    for (const s of w.p2.team) {
      s.alive = true;
      s.hp = Math.round(s.stats.hp * 0.6);
    }
    w.p2Respawn = 0;
    p2LeaveRoom();
  }
}

/** Chi si è unito: il piano della torre in cui l'ha portato chi ospita (null se è fuori). */
let guestTower: { floor: number; seed: number } | null = null;

function guestEnterTower(floor: number, seed: number, su = false) {
  if (!world || !run || coop?.role !== "guest") return;
  const rec = towerRec();
  if (!guestTower) rec.runs++;
  else if (su && floor === guestTower.floor + 1) {
    // piano superato: premio e record sono i suoi
    const done = guestTower.floor;
    const coins = floorReward(done);
    profile.coins += coins;
    const up = grantXp(profile, floorXp(done));
    if (up) applyFame(up);
    if (isGuardianFloor(done)) guardianDown(rec, done);
    const record = reachFloor(rec, floor);
    toast(`Piano ${done} superato: +${coins} monete${record ? " · nuovo record!" : ""}`, 3, record ? "#ffd166" : undefined);
  }
  saveProfile(profile);
  if (outside && !guestTower) guestLeaveHouse();
  const out = outside ?? world;
  const data = towerFloor(floor, seed);
  const w = new World(data, out.team, randomSeed(), run, { active: world.active, needs: world.needs });
  w.autoAim = settings.autoTarget;
  w.units = w.units.filter((u) => u.kind === "eroe");
  outside = out;
  world = w;
  guestTower = { floor, seed };
  nearNpc = null;
  snapQ = [];
  guestLoc = `t${floor}:${seed}`;
  guestStarted = false;
  view.questGoal = null;
  view.enterTower(data);
  view.snapCamera(w.hero.x, w.hero.z);
  view.startArrival();
  hud.attach(w);
  hud.minimap.style.visibility = "hidden";
  play("portale");
  pickMusic();
  regionIntro(`Torre · Piano ${floor}`, isGuardianFloor(floor) ? `Il custode: ${towerGuardian(floor).name}` : towerTheme(floor).name);
}

/** Forziere di un piano della torre: bottino del livello del piano. */
function towerChest(idx: number) {
  if (!tower) return;
  setTimeout(() => openChest(`torre:${tower!.seed}:${tower!.floor}:${idx}`, guardianChestTier(tower!.floor), "Forziere della Torre", isGuardianFloor(tower!.floor)), 300);
}

/** Sotterranei: il piano più basso raggiunto resta nel profilo (di chi gioca su questo telefono). */
function sottoArrivo(b: Building) {
  const s = pianoDi(b.id);
  if (!s) return null;
  segnaFondo(profile, s.p.n);
  return s.p;
}

/** Il pozzo dei Fondatori: l'elenco dei piani. */
function openSotto() {
  if (!world || modal || outside) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  const giro = giroDi(worldTempo());
  scordaGiri(profile, giro);
  sottoDialog(ui, profile, {
    giorni: GIORNI_GIRO - (dayIndex(worldTempo()) % GIORNI_GIRO),
    scendi: (n) => vaiSotto(sottoId(giro, n)),
    onClose: () => {
      modal = false;
    },
  });
}

view.prossimoSotto = (da) => {
  const id = da === null ? sottoId(giroDi(worldTempo()), SOTTO.reduce((a, s) => (chiuso(profile, s.n) ? a : s.n), 0)) : da + 1;
  const s = pianoDi(id);
  return s && !chiuso(profile, s.p.n) ? id : null;
};

/** Scende a un piano, dal pozzo o dalla scala del piano sopra. L'amico lo chiede a chi ospita. */
function vaiSotto(id: number) {
  const s = pianoDi(id);
  if (!s || !world || modal) return;
  const no = chiuso(profile, s.p.n);
  if (no) {
    toast(no, 3, "#ffd9a0");
    play("ingranaggio");
    return;
  }
  if (coop?.role === "guest") {
    coop.link.send({ t: "sotto", bld: id, pieno: s.p.n < 4 && !profile.sotto?.sigilli.includes(s.p.n) });
    return;
  }
  // il piano di sopra si lascia come da una porta: se c'è l'amico, resta lì finché vuole
  if (outside) exitHouse();
  enterBuilding(id, s.p.n < 4 && !profile.sotto?.sigilli.includes(s.p.n));
}

/** Chi ospita si ritrova dentro un edificio (entrando o raggiungendo l'amico). */
function showBuilding(b: Building, data: HouseData, cx: number, cz: number) {
  if (!world) return;
  inside = data;
  insideBld = b;
  nearNpc = null;
  view.questGoal = null;
  view.enterHouse(data);
  view.snapCamera(cx, cz);
  hud.attach(world);
  hud.minimap.style.visibility = "hidden";
  play("arrivo");
  pickMusic();
  const n = world.enemiesLeft();
  const giu = sottoArrivo(b);
  regionIntro(
    b.name,
    giu ? `Piano ${giu.n} · ${giu.n === 4 ? "sotto non c’è altro" : `il sigillo è ${giu.guardia!.di}`}` : n ? `${n} mostri · livello ${b.tier}` : "Per ora è tranquillo",
  );
}

/**
 * In due, l'amico può stare da solo dentro un edificio o in casa sua mentre chi ospita è altrove:
 * quel mondo gira da chi ospita (per l'amico) con l'eroe di chi ospita nascosto e al riparo.
 */
let p2Room: {
  w: World;
  bld: Building | null;
  data: HouseData;
  owner: "host" | "guest";
  /** l'amico sta salendo da solo la Torre dell'Infinito */
  tower?: { floor: number; seed: number; next: number };
} | null = null;

/** Il mondo aperto, ovunque sia chi ospita. */
const openWorld = () => (outside ?? world)!;

/** Fa l'eroe di chi ospita invisibile e fermo in un mondo dove resta solo l'amico. */
function hideHost(w: World) {
  w.hostVia = true;
  w.sheltered.add(w.team);
  const i = w.input;
  i.mx = i.mz = 0;
  i.attack =
    i.attackTap =
    i.skill =
    i.skill2 =
    i.ult =
    i.use =
    i.potion =
    i.sprint =
    i.block =
      false;
  i.swap = null;
}

/** L'amico entra da solo in un edificio o in casa sua (chi ospita resta dov'è). */
function p2EnterAlone(where: { bld: number; pieno?: boolean } | { posti: Record<string, string> }) {
  if (!world || !run || coop?.role !== "host" || p2Room) return;
  const ow = openWorld();
  if (!ow.p2) return;
  const b = "bld" in where ? bldById(where.bld) ?? null : null;
  if ("bld" in where && !b) return;
  // chi ospita è già lì dentro: l'amico lo raggiunge
  if (outside && !world.p2 && !tower && (b ? insideBld?.id === b.id : !insideBld))
    return p2JoinInside();
  let room: World;
  let data: HouseData;
  let enemies = false;
  if (b) {
    const made = makeBuilding(b, ow, "pieno" in where && where.pieno);
    room = made.w;
    data = made.data;
    enemies = made.enemies;
  } else {
    data = furnishedHouse((where as { posti: Record<string, string> }).posti);
    room = new World(data, ow.team, randomSeed(), run, {
      active: ow.active,
      needs: ow.needs,
      safe: true,
    });
    room.autoAim = settings.autoTarget;
  }
  const p2 = ow.p2;
  const resp = ow.p2Respawn;
  const paused2 = ow.sheltered.has(p2.team);
  hideHost(room);
  ow.removePlayer2(true);
  room.addPlayer2(p2.team, p2.active, true);
  room.p2Respawn = resp;
  if (paused2) room.sheltered.add(p2.team);
  // chi ospita è rimasto nel mondo aperto: torna visibile e attaccabile (a meno che sia in un menu)
  if (ow === world) world.sheltered.delete(world.team);
  p2Room = { w: room, bld: b, data, owner: "guest" };
  netReset();
  if (b)
    coop.link.send({ t: "dentro", posti: {}, owner: "host", bld: b.id, enemies });
  else
    coop.link.send({
      t: "dentro",
      posti: (where as { posti: Record<string, string> }).posti,
      owner: "guest",
    });
  hud.flash(
    `${peerName || "Il tuo amico"} è entrato ${b ? `in ${b.name.toLowerCase()}` : "in casa sua"}`,
    "ult",
  );
}

/** L'amico esce dall'edificio (o dalla casa) in cui era da solo: torna nel mondo aperto, davanti alla porta. */
function p2LeaveRoom() {
  if (!world || !p2Room || !p2Room.w.p2) return;
  const room = p2Room.w;
  const p2 = room.p2!;
  const resp = room.p2Respawn;
  const paused2 = room.sheltered.has(p2.team);
  const ow = openWorld();
  let x: number;
  let z: number;
  const gate = p2Room.tower ? MAP.tower?.door : null;
  if (gate) {
    x = gate.x + 0.5;
    z = gate.y + 1.4;
  } else if (p2Room.bld) {
    x = p2Room.bld.door.x + 0.5;
    z = p2Room.bld.door.y + 1.4;
  } else {
    const door = ow.props.find((p) => p.kind === "casa");
    x = door ? door.x + 1 : ow.hero.x;
    z = door ? door.z + 0.9 : ow.hero.z;
  }
  world.coins += room.coins;
  world.kills += room.kills;
  room.coins = room.kills = 0;
  room.removePlayer2(true);
  p2Room = null;
  ow.addPlayer2(p2.team, p2.active, true);
  const spot = ow.spotNear(x, z, 0.4);
  ow.p2!.hero.x = spot.x;
  ow.p2!.hero.z = spot.z;
  ow.p2Respawn = resp;
  if (paused2) ow.sheltered.add(p2.team);
  // chi ospita è dentro un altro edificio: il suo eroe nel mondo aperto resta nascosto sulla soglia
  if (ow !== world) hideHost(ow);
  netReset();
  coop?.link.send({ t: "fuori" });
}

/** Chi ospita entra nell'edificio dove l'amico è già da solo. */
function hostJoinRoom() {
  if (!world || !p2Room) return;
  const r = p2Room;
  const room = r.w;
  p2Room = null;
  outside = world;
  world = room;
  room.sheltered.delete(room.team);
  // l'eroe di chi ospita ricompare all'ingresso (i mostri svegli restano svegli)
  const awake = room.units
    .filter((m) => m.awake)
    .map((m) => [m, m.returning] as const);
  const sx = r.data.start.x + 0.5;
  const sz = r.data.start.y + 0.5;
  const spot = room.spotNear(sx, sz, 0.4);
  room.rejoin(outside.active, spot.x, spot.z, Math.PI);
  for (const [m, ret] of awake) {
    m.awake = true;
    m.returning = ret;
  }
  netReset();
  if (r.bld) showBuilding(r.bld, r.data, spot.x, spot.z);
  coop?.link.send({ t: "avviso", text: `${myName()} ti ha raggiunto` });
}

/** Dove sta l'amico, per lo stato del mondo (chi si è unito controlla di essere nel posto giusto). */
function p2Loc(): string {
  if (tower && world?.p2) return `t${tower.floor}:${tower.seed}`;
  if (p2Room?.tower) return `t${p2Room.tower.floor}:${p2Room.tower.seed}`;
  if (p2Room) return p2Room.bld ? `b${p2Room.bld.id}` : p2Room.owner === "guest" ? "hg" : "hh";
  if (world?.p2 && outside) return insideBld ? `b${insideBld.id}` : "hh";
  return "o";
}

/** Rimanda all'amico il posto dove si trova (dopo un ricollegamento o se si è perso). */
function sendLoc() {
  if (!coop || coop.role !== "host") return;
  netReset();
  const t = p2Room?.tower ?? (tower && world?.p2 ? tower : null);
  if (t) coop.link.send({ t: "torre", floor: t.floor, seed: t.seed });
  else if (p2Room) {
    if (p2Room.bld)
      coop.link.send({ t: "dentro", posti: {}, owner: "host", bld: p2Room.bld.id, enemies: p2Room.w.enemiesLeft() > 0 });
    else coop.link.send({ t: "dentro", posti: {}, owner: "guest" });
  } else if (world?.p2 && outside) {
    if (insideBld)
      coop.link.send({ t: "dentro", posti: {}, owner: "host", bld: insideBld.id, enemies: world.enemiesLeft() > 0 });
    else coop.link.send({ t: "dentro", posti: salaInPosti(profile), owner: "host" });
  } else coop.link.send({ t: "fuori" });
}

/** Il co-op finisce o ricomincia: l'eventuale stanza dell'amico si chiude (monete comprese). */
function dropP2Room() {
  if (!p2Room) return;
  if (world) {
    world.coins += p2Room.w.coins;
    world.kills += p2Room.w.kills;
  }
  p2Room = null;
}

/**
 * Chi ospita entra da solo in casa o in un edificio: l'amico resta fuori a esplorare. Il mondo aperto
 * continua a girare per lui; l'eroe di chi ospita resta sulla soglia, nascosto e al riparo.
 */
function splitFrom(out: World, where: string) {
  out.hostVia = true;
  out.sheltered.add(out.team);
  const i = out.input;
  i.mx = i.mz = 0;
  i.attack =
    i.attackTap =
    i.skill =
    i.skill2 =
    i.ult =
    i.use =
    i.potion =
    i.sprint =
    i.block =
      false;
  i.swap = null;
  coop?.link.send({
    t: "avviso",
    text: `${myName()} è entrato ${where}: puoi continuare a esplorare`,
  });
}

/** Il mondo in cui sta l'amico, se non è lo stesso di chi ospita (separati). */
function splitWorld(): World | null {
  if (coop?.role !== "host" || !world || world.p2) return null;
  if (p2Room) return p2Room.w;
  return outside?.p2 ? outside : null;
}

/** Il mondo che contiene la squadra dell'amico (insieme o separati). */
function p2World(): World | null {
  if (world?.p2) return world;
  return splitWorld();
}

/** L'amico raggiunge chi ospita dentro (casa o lo stesso edificio). */
function p2JoinInside() {
  const out = splitWorld();
  if (!out || !world || !out.p2) return;
  const p2 = out.p2;
  out.removePlayer2(true);
  out.sheltered.delete(p2.team);
  world.addPlayer2(p2.team, p2.active, true);
  world.p2Respawn = out.p2Respawn;
  netReset();
  world.events.push({
    k: "boom",
    x: world.p2!.hero.x,
    z: world.p2!.hero.z,
    r: 1.4,
    color: "#9fe7ff",
  });
  if (insideBld)
    coop?.link.send({
      t: "dentro",
      posti: {},
      owner: "host",
      bld: insideBld.id,
      enemies: world.enemiesLeft() > 0,
    });
  else
    coop?.link.send({
      t: "dentro",
      posti: salaInPosti(profile),
      owner: "host",
    });
  hud.flash(`${peerName || "Il tuo amico"} è entrato`, "ult");
}

/** L'amico esce da solo: torna nel mondo aperto, chi ospita resta dentro. */
function p2LeaveInside() {
  if (!outside || !world?.p2) return;
  const p2 = world.p2;
  const resp = world.p2Respawn;
  const paused2 = world.sheltered.has(p2.team);
  world.removePlayer2(true);
  outside.addPlayer2(p2.team, p2.active, true);
  outside.p2Respawn = resp;
  if (paused2) outside.sheltered.add(p2.team);
  hideHost(outside);
  netReset();
  coop?.link.send({ t: "fuori" });
  hud.flash(`${peerName || "Il tuo amico"} è uscito a esplorare`, "ult");
}

/** Separati: gli eventi del mondo aperto dell'amico. Le porte lo portano dentro da chi ospita. */
function splitEvents(out: World) {
  for (const e of out.events as (GameEvent & { p2?: boolean })[]) {
    if (!e.p2 || e.k !== "edificio") continue;
    // stesso edificio di chi ospita: lo raggiunge; un altro: ci entra da solo
    const id = e.id;
    setTimeout(() => p2EnterAlone({ bld: id }), 0);
  }
  out.events.length = 0;
}

function exitHouse() {
  if (!outside || !world) return;
  if (coop?.role === "guest") {
    // lo chiede a chi ospita (una volta al secondo, anche se resta sulla soglia)
    if (performance.now() - exitAsked > 1000) {
      exitAsked = performance.now();
      coop.link.send({ t: "esci" });
    }
    return;
  }
  const room = world;
  const roomBld = insideBld;
  const roomData = inside;
  const keep = room.hero.buffs.filter((b) => b.id === "camino");
  outside.coins += room.coins;
  outside.kills += room.kills;
  room.coins = room.kills = 0;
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
    const door = world.props.find((p) => p.kind === "casa");
    x = door ? door.x + 1 : world.hero.x;
    z = door ? door.z + 0.9 : world.hero.z;
  }
  inside = HOUSE;
  insideBld = null;
  region = null;
  world.rejoin(room.active, x, z, 0);
  world.hero.buffs.push(...keep);
  // eravamo separati: l'amico è già fuori, si torna solo visibili e attaccabili
  world.sheltered.delete(world.team);
  if (!room.p2 && world.p2)
    coop?.link.send({ t: "avviso", text: `${myName()} è uscito` });
  // l'amico era dentro con noi: ognuno esce per conto suo, lui resta dentro finché non esce
  if (room.p2 && coop?.role === "host") {
    hideHost(room);
    p2Room = {
      w: room,
      bld: roomBld,
      data: roomData,
      owner: houseOwner === "mia" ? "host" : "guest",
    };
    netReset();
    coop.link.send({
      t: "avviso",
      text: `${myName()} è uscito: esci dalla porta quando vuoi`,
    });
  }
  houseOwner = "mia";
  view.snapCamera(x, z);
  hud.attach(world);
  hud.minimap.style.visibility = "";
  play("arrivo");
  pickMusic();
  saveWorld();
}

/** Chiude i bauli aperti da poco e riapre quelli il cui tempo è passato (vale per mondo ed edifici). */
function refreshChests(w: World) {
  for (const p of w.props) {
    if (p.kind !== "scrigno" || !p.key) continue;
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
  for (let i = 0; i < k.length; i++)
    x = Math.imul(x ^ k.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** Baule aperto: bottino accanto alla bisaccia. Quello che non entra resta dentro. */
function openChest(key: string, tier: number, name: string, rich: boolean) {
  if (!world || !run || modal) return;
  const w = world;
  const r = run;
  let loot = lootLeft.get(key);
  let gear: GearDef | null = null;
  // già svuotato (da chi gioca su questo telefono): torna pieno dopo un po'
  if (
    !loot &&
    profile.bauli[key] !== undefined &&
    profile.tempo - profile.bauli[key] < RESPAWN_SECS
  ) {
    toast("Hai già svuotato questo baule: torna più tardi");
    refreshChests(w);
    return;
  }
  if (!loot) {
    const rng = new Rng(hashKey(key) ^ Math.floor(profile.tempo));
    loot = rollLoot(tier, () => rng.next(), rich);
    // materiali della forgia: vanno nella sacca a parte, la finestra del baule li mostra
    // (i bauli delle isole danno i materiali del mare)
    for (const m of key.startsWith("isola:") ? materialDrops("isola", tier, () => rng.next()) : forgia().chestMats(tier, () => rng.next(), !!pianoDi(insideBld?.id))) loot.items.push(m);
    if (profile.bauli[key] === undefined) {
      profile.bauli[key] = profile.tempo;
      if (!outside || insideBld) daily({ kind: "baule" });
    }
    gear = rollGear(tier, profile.gear, () => rng.next(), rich);
    mondo().chestOpened(rich);
  }
  const l = loot;
  const nellaSacca = new Map<string, number>();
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
      const guest = coop?.role === "guest";
      if (id === "monete") {
        // in due le monete del proprio baule vanno nel proprio borsello
        if (guest) {
          profile.coins += n;
          saveProfile(profile);
        } else w.coins += n;
        return n;
      }
      if (id === "pozione") {
        const k = Math.max(0, Math.min(n, MAX_POTIONS - r.potions));
        r.potions += k;
        return k;
      }
      const k = isMat(id) ? addMat(profile, id, n) : addItem(profile.inv, id, n);
      if (k && guest) saveProfile(profile);
      if (k && isMat(id)) nellaSacca.set(id, (nellaSacca.get(id) ?? 0) + k);
      return k;
    },
    onClose: () => {
      modal = false;
      // i materiali non finiscono nelle caselle della bisaccia: si dice dove sono andati
      if (nellaSacca.size)
        toast(`Nella sacca dei materiali: ${[...nellaSacca].map(([id, n]) => `${MATS.find((m) => m.id === id)?.name ?? id} ×${n}`).join(", ")}`, 4);
      if (l.coins || l.potions || l.items.length) {
        lootLeft.set(key, l);
        toast("Quello che hai lasciato resta nel baule");
      } else lootLeft.delete(key);
      refreshChests(w);
      saveWorld();
      if (gear) setTimeout(() => grantGear(gear), 300);
    },
  });
}

/** La bisaccia: usa e getta oggetti; il gioco resta fermo mentre è aperta. */
function openInventory(_?: string) {
  apriTaccuino("zaino");
}

function openGrimoire(_?: string) {
  apriTaccuino("albero");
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
  if (!world) return;
  if (modal || paused || scena.attiva || performance.now() < arrivoDopo) {
    if (weaponQueue.length) setTimeout(showNextWeapon, 600);
    return;
  }
  const a = weaponQueue.shift();
  if (!a) {
    showNextGear();
    return;
  }
  modal = true;
  freezeInput();
  hud.hideHint();
  modal = false;
  // se è migliore la impugna subito, e la mostra come si mostra un pesce: niente finestre
  const ora = ARMA_BY_ID[profile.heroes.barru.arma ?? ""], meglio = !ora || weaponScore(a) > weaponScore(ora);
  if (meglio) equipWeapon("barru", a.id);
  const o = armaInMostra(a);
  scena.parti(trovata(a, meglio), { asse: occhi.yaw, oggetto: o, fine: () => setTimeout(showNextWeapon, 250) });
}

function equipWeapon(heroId: string, armaId: string) {
  for (const id of Object.keys(profile.heroes))
    if (profile.heroes[id].arma === armaId) delete profile.heroes[id].arma;
  profile.heroes[heroId].arma = armaId;
  saveProfile(profile);
  if (!world) return;
  teamChanged();
  const a = ARMA_BY_ID[armaId];
  if (world.team[world.active].def.id === heroId) {
    world.events.push({
      k: "boom",
      x: world.hero.x,
      z: world.hero.z,
      r: 1.8,
      color: a.glow ?? "#ffe9a0",
    });
    world.events.push({
      k: "testo",
      x: world.hero.x,
      z: world.hero.z,
      text: a.name,
      color: a.glow ?? "#ffe9a0",
    });
  } else toast(`${heroById(heroId).name} impugna ${a.name}`);
}

/** Primo saccheggio di un forziere del mondo: l'arma della sua regione, in ordine. */
function lootChest(idx: number) {
  if (profile.chests.includes(idx)) return;
  profile.chests.push(idx);
  const c = MAP.chests[idx];
  const reg = regionOf(MAP, c.x + 0.5, c.y + 0.5);
  const rank = MAP.chests
    .slice(0, idx)
    .filter((o) => regionOf(MAP, o.x + 0.5, o.y + 0.5) === reg).length;
  const a = chestPool(reg)[rank];
  if (a) grantWeapon(a);
  else {
    run!.potions = Math.min(MAX_POTIONS, run!.potions + 1);
    toast("Nel forziere c’è anche una pozione");
    saveWorld();
  }
}

function openArmory(_?: string) {
  apriTaccuino("armi");
}

/** Il segno degli avamposti alleati: una tendina verde col bordo scuro e la porta aperta. */
function tendina(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const tri = (q: number, c: string, dy = 0) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, y - q + dy);
    g.lineTo(x + q, y + q * 0.8);
    g.lineTo(x - q, y + q * 0.8);
    g.closePath();
    g.fill();
  };
  tri(r + 2, "#12200f");
  tri(r, "#8be07a");
  tri(r * 0.45, "#1c3a1a", r * 0.35);
}

function drawMarkers(
  g: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  k: number,
  full: boolean,
) {
  if (!world) return;
  const dot = (x: number, z: number, r: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(
      Math.round((x - sx) * k - r),
      Math.round((z - sy) * k - r),
      r * 2,
      r * 2,
    );
  };
  if (!full)
    for (const u of world.units) {
      if (u.team !== "mostri" || u.dead || isole().nascosto(u.x, u.z)) continue;
      dot(u.x, u.z, u.boss ? 3 : 1.5, u.boss ? "#ff3030" : "#d04040");
    }
  for (const [id, l] of Object.entries(LAIRS))
    if (!profile.bosses.includes(id))
      dot(l.x + 0.5, l.y + 0.5, full ? 3 : 3, "#ff3030");
  // Barrù in cammino: un punto color nebbia dove si trova ora
  if (!SOLO_STORIA && !bossAway(profile, BARRU)) {
    const b = barruAt(MAP, worldTempo());
    dot(b.x, b.z, 4, "#0a0c10");
    dot(b.x, b.z, 3, "#cfd8e3");
  }
  for (const c of paese().covi()) dot(c.x, c.y, 3, "#ffb03a");
  // la carovana in viaggio: un quadratino color legno
  const car = (outside ?? world).car;
  if (car) {
    dot(car.x, car.z, 3.5, "#1a1210");
    dot(car.x, car.z, 2.5, car.st === "assalto" ? "#ff6a3a" : "#e0a050");
  }
  // forzieri che custodiscono ancora un'arma (oro) e altari delle armi leggendarie (viola)
  MAP.chests.forEach((c, i) => {
    if (!profile.chests.includes(i)) dot(c.x + 0.5, c.y + 0.5, 1.5, "#ffd23f");
  });
  for (const a of MAP.altars)
    if (!profile.armi.includes(a.arma))
      dot(a.x + 0.5, a.y + 0.5, 2.5, "#c77dff");
  // edifici esplorabili: azzurro se ci sono mostri, grigio se ripuliti da poco
  for (const b of MAP.buildings) {
    const t = profile.edifici[String(b.id)];
    const calm = t !== undefined && profile.tempo - t < RESPAWN_SECS;
    const r = full ? 3.5 : 2.5;
    dot(b.door.x + 0.5, b.door.y - b.h / 2, r + 1, "#000000");
    dot(b.door.x + 0.5, b.door.y - b.h / 2, r, calm ? "#8a8a96" : "#7fb8ff");
  }
  for (const n of MAP.npcs) {
    const m = npcMark(profile, n.id);
    const trader = MERCHANTS.some((x) => x.shop === n.id);
    dot(
      n.x + 0.5,
      n.y + 0.5,
      m || trader ? 2.5 : 1.5,
      m === "?"
        ? "#7dff9a"
        : m === "!"
          ? "#ffd23f"
          : trader
            ? "#5ce1e6"
            : "#c8c0b0",
    );
  }
  for (const a of AVAMPOSTI) {
    // avamposti alleati: una tenda verde, più grande degli altri segni
    const x = (a.x + 0.5 - sx) * k, y = (a.y + 0.5 - sy) * k;
    tendina(g, x, y, full ? 5 : 7);
  }
  for (const st of stones())
    dot(
      st.x,
      st.z,
      2,
      profile.pietre.includes(st.name!) ? "#5ef0ff" : "#6a7078",
    );
  if (wevent)
    dot(
      wevent.x,
      wevent.z,
      3,
      Math.floor(performance.now() / 600) % 2 ? "#ff5a8a" : "#ffffff",
    );
  if (target) {
    const blink = Math.floor(performance.now() / 300) % 2 === 0;
    dot(target.x, target.z, 3.5, blink ? "#ffd23f" : "#ff9a2a");
  }
  // l'altro giocatore: punto azzurro, più grande, sotto il mio
  const ph = outside ? null : partnerHero();
  if (ph) {
    dot(ph.x, ph.z, 3.5, "#1a1210");
    dot(ph.x, ph.z, 2.5, "#5ab0ff");
  }
  // l'eroe: punto bianco con il muso verso dove guarda
  const h = outHero();
  dot(h.x, h.z, 2.5, "#ffffff");
  dot(
    h.x + Math.sin(h.face) * (3 / k),
    h.z + Math.cos(h.face) * (3 / k),
    1,
    "#ffffff",
  );
}

function drawMinimap() {
  if (!world) return;
  const cv = hud.minimap;
  const g = cv.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const k = 3;
  const vw = cv.width / k;
  const vh = cv.height / k;
  const sx = Math.max(0, Math.min(MAP.w - vw, outHero().x - vw / 2));
  const sy = Math.max(0, Math.min(MAP.h - vh, outHero().z - vh / 2));
  blitMap(g, mapPx, MAP.w, MAP.h, cv.width, cv.height, sx, sy, k, miniBlit);
  drawMarkers(g, sx, sy, k, false);
  // giorno di festa: la bandierina indica la piazza, anche dal bordo se è lontana
  const f = festaAt(worldTempo());
  if (!f || outside) return;
  const fx = (VILLAGE.x + 0.5 - sx) * k;
  const fy = (VILLAGE.y + 0.5 - sy) * k;
  const im = pxIconImage("⚑");
  if (!im) return;
  const s = 20 + Math.sin(performance.now() / 220) * 2;
  g.drawImage(im, Math.max(2, Math.min(cv.width - s - 2, fx - s / 2)), Math.max(2, Math.min(cv.height - s - 2, fy - s / 2)), s, s);
}

/** "Bottega del fabbro" → "Fabbro", "Avamposto dell’Oasi" → "Oasi": il nome breve per la mappa. */
function shortShop(name: string): string {
  const m = name.match(/^(?:Bottega|Banco|Negozio|Avamposto)\s+(?:dell[’']|del(?:la|lo|le)?|de[ig]l?i?|di)\s*(.+)$/i);
  const n = m ? m[1] : name;
  return n.charAt(0).toUpperCase() + n.slice(1);
}

/** Centro di ogni regione (media delle sue caselle, spostata sulla casella della regione più vicina). */
let zoneCarta: Zona[] | null = null;
function zoneMappa(): Zona[] {
  if (zoneCarta) return zoneCarta;
  const acc = new Map<number, { x: number; y: number; n: number }>();
  for (let y = 0; y < MAP.h; y += 2)
    for (let x = 0; x < MAP.w; x += 2) {
      const r = MAP.region[y * MAP.w + x];
      const a = acc.get(r) ?? { x: 0, y: 0, n: 0 };
      a.x += x;
      a.y += y;
      a.n++;
      acc.set(r, a);
    }
  const out: Zona[] = [];
  for (const [r, a] of acc) {
    const id = REGION_IDS[r];
    if (!id || id === "villaggio") continue;
    out.push({
      id,
      nome: REGIONS[id].name,
      x: a.x / a.n,
      y: a.y / a.n,
      dentro: (x, y) => x >= 0 && y >= 0 && x < MAP.w && y < MAP.h && MAP.region[Math.floor(y) * MAP.w + Math.floor(x)] === r,
    });
  }
  return (zoneCarta = out);
}

const villageBox = (() => {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const ho of MAP.houses)
    if (ho.shop) (xs.push(ho.x, ho.x + ho.w), ys.push(ho.y, ho.y + ho.h));
  for (const n of MAP.npcs)
    if (Math.hypot(n.x - VILLAGE.x, n.y - VILLAGE.y) < 44)
      (xs.push(n.x), ys.push(n.y));
  // anche la Torre di Guardia, che sta un po' più in là delle botteghe
  const tw = MAP.watchtower;
  if (tw) xs.push(tw.stairX, tw.x0 + 7), ys.push(tw.y0, tw.y0 + 8);
  const pad = 4;
  const x = Math.min(...xs) - pad, y = Math.min(...ys) - pad;
  return { x, y, w: Math.max(...xs) + pad - x, h: Math.max(...ys) + pad - y };
})();

/**
 * I colori della carta grande: gli stessi della minimappa ma più puliti, così i nomi si leggono.
 * L'erba e gli alberi si avvicinano al colore della loro terra, strade e acqua restano nette, e un
 * filo scuro tratteggiato segna i confini fra le regioni.
 */
let cartaPx: Uint32Array | null = null;
function terraCarta(): Uint32Array {
  if (cartaPx) return cartaPx;
  const out = mapPx.slice();
  const base = REGION_IDS.map((id) => {
    const n = parseInt(REGIONS[id].grass.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  });
  for (let y = 0; y < MAP.h; y++)
    for (let x = 0; x < Math.min(RIVA_X, MAP.w); x++) {
      const i = y * MAP.w + x;
      const gr = MAP.ground[i];
      const r = MAP.region[i];
      if (gr === G.ACQUA) continue;
      const via = gr === G.SENTIERO || gr === G.PONTE || gr === G.PIAZZA;
      const c = mapPx[i];
      let q = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
      if (via) q = q.map((v) => Math.min(255, v * 1.18 + 14));
      else q = q.map((v, j) => v * 0.42 + (base[r]?.[j] ?? v) * 0.58);
      const conf = !via && (x + y) % 5 < 3 && ((x + 1 < Math.min(RIVA_X, MAP.w) && MAP.region[i + 1] !== r) || (y + 1 < MAP.h && MAP.region[i + MAP.w] !== r));
      if (conf) q = q.map((v) => v * 0.45);
      out[i] = (0xff000000 | (Math.round(q[2]) << 16) | (Math.round(q[1]) << 8) | Math.round(q[0])) >>> 0;
    }
  return (cartaPx = out);
}

/** Icona, nome breve e mestiere di ogni bottega del villaggio. */
const BOTTEGHE: Record<string, [icona: string, nome?: string, info?: string]> = {
  casa: ["casa", "Casa tua", "Letto, cucina e forziere"],
  municipio: ["torre", "Municipio", "Incarichi e missioni"],
  taverna: ["boccale", "Taverna", "Cibo, letti e compagnia"],
  emporio: ["borsa", "Emporio"],
  sarto: ["carte", "Sartoria"],
  galleria: ["carte", "Galleria"],
  maestro: ["pugno", "Scuola d’armi", "Tecniche del tuo eroe"],
  erboristeria: ["fiore", "Erboristeria", "Pozioni ed erbe"],
  fabbro: ["spada", undefined, "Armi e potenziamenti"],
  falegname: ["ingranaggio", undefined, "Mobili per la casa"],
  serraglio: ["carne", "Serraglio", "Compagni animali"],
  cartografo: ["pergamena"],
};

function segniVillaggio(): Segno[] {
  const out: Segno[] = [];
  const bot = (id: string, x: number, z: number, nome: string, icona: string, colore: string, info = "", rango = 5, forma: Segno["forma"] = "tondo") =>
    out.push({ id, cat: "botteghe", x, z, nome, tipo: info || "Bottega", colore, icona, forma, rango, r: 10 });
  for (const ho of MAP.houses) {
    if (!ho.shop) continue;
    const def = houseShopInfo(ho.shop);
    const b = BOTTEGHE[ho.shop];
    bot(ho.shop, ho.x + ho.w / 2, ho.y + ho.h / 2, b?.[1] ?? shortShop(def.name), b?.[0] ?? "borsa", def.color, b?.[2], ho.shop === "casa" ? 2 : ho.shop === "municipio" ? 3 : 5, ho.shop === "casa" || ho.shop === "municipio" ? "quadro" : "tondo");
    out[out.length - 1].intero = ho.shop === "casa" ? "Casa tua" : def.name;
  }
  const st = MAP.stalla;
  bot("stalla", st.x0 + 5.5, st.y0 + 3, st.name, "cavallo", "#e6b64c", "Cavalcature");
  const tw = MAP.watchtower;
  if (tw) bot("torre", tw.x0 + 3.5, tw.y0 + 3.5, tw.name, "torre", "#d8c8a8", "Panchine panoramiche in cima", 6, "quadro");
  if (MAP.pozzo) {
    const giu = !chiuso(profile, 1);
    bot("pozzo", MAP.pozzo.x + 0.5, MAP.pozzo.y + 0.5, "Pozzo dei Fondatori", "pozzo", "#5aa8c8", giu ? "Scende nei sotterranei" : "Ancora chiuso", 6, "quadro");
    out[out.length - 1].spento = !giu;
  }
  bot("orto", MAP.orto.x0 + MAP.orto.w / 2, MAP.orto.y0 + MAP.orto.h / 2, "Orto", "fiore", "#7ac04a", "Orto del villaggio", 6);
  for (const b of (outside ?? world!).props) {
    if (Math.hypot(b.x - VILLAGE.x, b.z - VILLAGE.y) > VILLAGE_R) continue;
    if (b.kind === "bacheca") bot("bacheca", b.x, b.z, "Bacheca", "pergamena", "#e8c890", "Commissioni e taglie", 6, "rombo");
    if (b.kind === "pietra") bot("pietra", b.x, b.z, "Pietra del viaggio", "gemma", "#3fc7d8", "Viaggio rapido", 6, "rombo");
  }
  const fd = festaAt(worldTempo()) ?? festaTomorrow(worldTempo());
  if (fd) out.push({ id: "festa", cat: "eventi", x: VILLAGE.x + 0.5, z: VILLAGE.y + 0.5, nome: `${festaAt(worldTempo()) ? "Oggi" : "Domani"}: ${fd.name}`, tipo: "Festa in piazza", colore: fd.color, icona: "festa", forma: "rombo", rango: 1, r: 10, pulsa: !!festaAt(worldTempo()) });
  for (const n of MAP.npcs) {
    if (Math.hypot(n.x - VILLAGE.x, n.y - VILLAGE.y) > VILLAGE_R) continue;
    const m = npcMark(profile, n.id);
    const nome = NPCS[n.id]?.name ?? "";
    out.push(
      m
        ? { id: `n-${n.id}`, cat: "missioni", x: n.x + 0.5, z: n.y + 0.5, nome, tipo: m === "?" ? "Ti aspetta per la ricompensa" : "Ha una missione per te", colore: m === "?" ? "#5ad87a" : "#ffc93c", icona: m === "?" ? "domanda" : "esclama", forma: "rombo", rango: 4, r: 8 }
        : { id: `n-${n.id}`, cat: "luoghi", x: n.x + 0.5, z: n.y + 0.5, nome, tipo: "Abitante", colore: "#c8c0b0", icona: "", forma: "punto", rango: 20, r: 3, segnoDa: 1.7, nomeDa: 2.2 },
    );
  }
  return out;
}

function segniMondo(): Segno[] {
  const out: Segno[] = [];
  const add = (s: Segno) => out.push(s);
  const pietre = stones();
  const attiva = (id: string) => profile.pietre.includes(id);
  // Pietranera: tutto il villaggio in un segno solo (il dettaglio è nell'altra scheda)
  const fo = festaAt(worldTempo());
  const inPaese = MAP.npcs.filter((n) => Math.hypot(n.x - VILLAGE.x, n.y - VILLAGE.y) <= VILLAGE_R);
  const nMiss = inPaese.filter((n) => npcMark(profile, n.id)).length;
  const casaP = pietre.find((p) => !AVAMPOSTI.some((a) => a.id === p.name) && Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.y) < VILLAGE_R);
  add({ id: "villaggio", cat: "avamposti", x: VILLAGE.x + 0.5, z: VILLAGE.y + 0.5, nome: "Pietranera", tipo: "Il villaggio", info: fo ? `oggi ${fo.name}` : nMiss ? `${nMiss} mission${nMiss === 1 ? "e" : "i"} da vedere` : undefined, colore: "#f0b840", icona: "casa", forma: "scudo", rango: 1, r: 12, viaggia: casaP?.name && attiva(casaP.name) ? casaP.name : undefined });
  if (target) {
    const q = tracked(profile);
    add({ id: "obiettivo", cat: "missioni", x: target.x, z: target.z, nome: q?.title ?? "Obiettivo", tipo: "Missione seguita", colore: "#ffc93c", icona: "esclama", forma: "rombo", rango: 0, r: 10, pulsa: true });
  }
  if (wevent) add({ id: "evento", cat: "eventi", x: wevent.x, z: wevent.z, nome: EVENT_NAME[wevent.kind], tipo: "Succede adesso", colore: "#ff5a8a", icona: "esclama", forma: "rombo", rango: 2, r: 9, pulsa: true });
  for (const a of AVAMPOSTI) {
    const p = pietre.find((q) => q.name === a.id);
    const on = attiva(a.id);
    add({ id: `av-${a.id}`, cat: "avamposti", x: p?.x ?? a.x, z: p?.z ?? a.y, nome: a.id === "porto" ? "Porto" : shortShop(a.name), intero: a.name, tipo: "Avamposto alleato", info: on ? "zona sicura" : "pietra da attivare", colore: "#3fc7d8", icona: "tenda", forma: "scudo", rango: 3, spento: !on, viaggia: on ? a.id : undefined });
  }
  for (const p of pietre)
    if (p !== casaP && !AVAMPOSTI.some((a) => a.id === p.name))
      add({ id: `p-${p.name}`, cat: "avamposti", x: p.x, z: p.z, nome: "Pietra", intero: nomePietra(p.name!), tipo: "Pietra del viaggio", colore: "#3fc7d8", icona: "gemma", forma: "rombo", rango: 4, spento: !attiva(p.name!), viaggia: attiva(p.name!) ? p.name : undefined });
  const boss = (id: string, x: number, z: number, extra: Partial<Segno> = {}) => {
    const rk = bossRankNext(profile, id);
    const nome = ENEMY_BY_ID[id]?.name ?? "Boss";
    add({ id, cat: "boss", x, z, nome: nome.split(",")[0], intero: nome, tipo: "Boss", info: rk ? `rivincita ${rankRoman(rk)}` : undefined, colore: "#e23a34", icona: "teschio", forma: "tondo", rango: 4, nomeDa: 1.5, ...extra });
  };
  for (const [id, l] of Object.entries(LAIRS)) if (!profile.bosses.includes(id)) boss(id, l.x + 0.5, l.y + 0.5);
  if (!SOLO_STORIA && !bossAway(profile, BARRU)) {
    const trail = barruTrail(MAP, worldTempo(), 7, 7);
    const l = trail[trail.length - 1];
    boss(BARRU, l.x, l.z, { nome: "Barrù", tipo: "Boss errante", info: "le orme portano a lui", colore: "#7a88a8", rango: 3.5 });
  }
  for (const c of paese().covi()) add({ id: `t-${c.t.name}`, cat: "boss", x: c.x, z: c.y, nome: c.t.name.split(" ")[0], intero: c.t.name, tipo: "Ricercato", info: "taglia di oggi", colore: "#ff9a2a", icona: "bersaglio", forma: "tondo", rango: 5, nomeDa: 1.8 });
  for (const b of MAP.buildings) {
    const x = b.x + b.w / 2, z = b.y + b.h / 2;
    const vivo = !!b.boss && !bossStaysDown(b);
    if (b.kind === "grotta") add({ id: `e${b.id}`, cat: "grotte", x, z, nome: b.name, tipo: "Grotta", info: vivo ? `boss: ${(ENEMY_BY_ID[b.boss!]?.name ?? "").split(",")[0]}` : b.boss ? "boss sconfitto" : undefined, colore: vivo ? "#d8632e" : "#a07850", icona: "grotta", forma: "quadro", rango: vivo ? 5 : 7, segnoDa: 1.3, nomeDa: 1.8 });
    else {
      const t = profile.edifici[String(b.id)];
      const calma = t !== undefined && profile.tempo - t < RESPAWN_SECS;
      add({ id: `e${b.id}`, cat: "grotte", x, z, nome: b.name, tipo: b.kind === "chiesa" ? "Chiesa" : b.kind === "torre" ? "Torre" : "Casa abbandonata", info: calma ? "ripulita da poco" : "mostri e bauli", colore: "#7a92b8", icona: b.kind === "torre" ? "torre" : "casa", forma: "quadro", rango: 9, r: 7.5, segnoDa: 1.5, nomeDa: 2.6 });
    }
  }
  for (const m of MERCHANTS) {
    const n = MAP.npcs.find((q) => q.id === m.shop);
    if (n) add({ id: `m-${m.shop}`, cat: "mercanti", x: n.x + 0.5, z: n.y + 0.5, nome: NPCS[m.shop]?.name ?? SHOPS[m.shop].name, intero: SHOPS[m.shop].name, tipo: "Mercante errante", info: "tecnica unica", colore: "#e8c890", icona: "borsa", forma: "tondo", rango: 6, segnoDa: 1.3, nomeDa: 1.8 });
  }
  // i mercanti degli avamposti: compaiono avvicinando la mappa, il segno dell'avamposto passa sempre avanti
  for (const shop of Object.keys(MERCANTI) as MercanteShopId[]) {
    const d = MERCANTI[shop];
    const n = MAP.npcs.find((q) => q.id === d.keeper);
    if (n) add({ id: `m-${shop}`, cat: "mercanti", x: n.x + 0.5, z: n.y + 0.5, nome: NPCS[d.keeper]?.name ?? "", intero: `${NPCS[d.keeper]?.name}: ${d.name}`, ...cosaVende(shop), colore: "#e8c890", icona: shop.startsWith("av-armi-") ? "spada" : "borsa", forma: "tondo", rango: 7, r: 7.5, segnoDa: 1.6, nomeDa: 2.4 });
  }
  const car = (outside ?? world)?.car;
  if (car) add({ id: "carovana", cat: "mercanti", x: car.x, z: car.z, nome: "Carovana", tipo: car.st === "assalto" ? "Sotto attacco!" : "Mercanti in viaggio", info: car.st === "sosta" ? "in sosta" : `verso ${REGIONS[car.to]?.name ?? "…"}`, colore: car.st === "assalto" ? "#ff6a3a" : "#e0a050", icona: "cavallo", forma: "tondo", rango: 6, nomeDa: 1.5, pulsa: car.st === "assalto" });
  for (const n of MAP.npcs) {
    if (Math.hypot(n.x - VILLAGE.x, n.y - VILLAGE.y) <= VILLAGE_R) continue;
    const m = npcMark(profile, n.id);
    if (m) add({ id: `n-${n.id}`, cat: "missioni", x: n.x + 0.5, z: n.y + 0.5, nome: NPCS[n.id]?.name ?? "", tipo: m === "?" ? "Ti aspetta per la ricompensa" : "Ha una missione per te", colore: m === "?" ? "#5ad87a" : "#ffc93c", icona: m === "?" ? "domanda" : "esclama", forma: "rombo", rango: 5, r: 7.5, segnoDa: 1.4, nomeDa: 2 });
  }
  MAP.chests.forEach((c, i) => {
    if (!profile.chests.includes(i)) add({ id: `f${i}`, cat: "tesori", x: c.x + 0.5, z: c.y + 0.5, nome: "", intero: "Forziere", tipo: "Custodisce un’arma", colore: "#e8b030", icona: "forziere", forma: "rombo", rango: 12, r: 7, segnoDa: 1.8 });
  });
  for (const a of MAP.altars)
    if (!profile.armi.includes(a.arma)) add({ id: `a-${a.arma}`, cat: "tesori", x: a.x + 0.5, z: a.y + 0.5, nome: "", intero: "Altare leggendario", tipo: "Arma leggendaria", colore: "#b87aff", icona: "stella", forma: "rombo", rango: 8, r: 8, segnoDa: 1.4 });
  for (const l of MAP.landmarks) add({ id: `l-${l.id}`, cat: "luoghi", x: l.x + 0.5, z: l.y + 0.5, nome: l.name, tipo: "Luogo", info: REGIONS[l.region].name, colore: "#a8b87a", icona: "occhio", forma: "tondo", rango: 10, r: 7.5, segnoDa: 1.5, nomeDa: 2.2 });
  // Torre dell'Infinito, panorami e segreti scoperti, zone delle mappe del tesoro, isole e barca
  for (const m of [...mondo().mapMarks(), ...isole().mapMarks()]) {
    if (m.glyph === "⚓") continue; // il porto è già un avamposto
    const id = `w-${m.glyph}${m.label ?? ""}${Math.round(m.x)},${Math.round(m.z)}`;
    const c = { id, x: m.x, z: m.z, nome: m.label ?? "" };
    if (m.ring) add({ ...c, cat: "tesori", intero: "Mappa del tesoro", tipo: "Scava qui attorno", colore: "#ff6a5a", icona: "bersaglio", forma: "rombo", rango: 6, r: 7, anello: m.ring });
    else if (m.glyph === "▲") add({ ...c, cat: "grotte", tipo: "Torre senza fine", colore: "#e8c25a", icona: "torre", forma: "quadro", rango: 5, nomeDa: 1.5 });
    else if (m.glyph === "⛵") add({ ...c, cat: "luoghi", tipo: "La tua barca", colore: "#4aa0b8", icona: "barca", forma: "tondo", rango: 6, nomeDa: 1.5 });
    else if (m.glyph === "◉") add({ ...c, cat: "luoghi", tipo: "Panorama", colore: "#ffe7a8", icona: "occhio", forma: "tondo", rango: 11, r: 7, segnoDa: 2, nomeDa: 2.8 });
    else if (m.glyph === "◇") add({ ...c, cat: "luoghi", tipo: "Segreto scoperto", colore: "#9fe7ff", icona: "stella", forma: "tondo", rango: 9, r: 7, segnoDa: 1.8, nomeDa: 2.4 });
    else add({ ...c, cat: "luoghi", tipo: "Isola", colore: "#d8c078", icona: "onda", forma: "tondo", rango: 5, r: 8 });
  }
  return out;
}

/** La carta della valle: borghi, missioni, boss e luoghi già visti. Dagli Archi accesi si viaggia. */
function apriMappa(from?: string) {
  if (!world) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  const voci: VoceCarta[] = [], archi = stones();
  const borgo = (id: string, x: number, z: number, capitale = false) => {
    const a = archi.find((p) => p.name === id);
    voci.push({ id, x, z, nome: nomeBorgo(id), tipo: capitale ? "capitale" : "borgo", testo: NOTE_BORGHI[id] ?? "", arco: a ? profile.pietre.includes(id) : undefined });
  };
  borgo("villaggio", VILLAGE.x + 0.5, VILLAGE.y + 0.5, true);
  for (const b of BORGHI) borgo(b.id, b.x + 0.5, b.y + 0.5);
  const posti = profile.posti ?? [], capo = new Set(voci.map((v) => v.id));
  for (const l of MAP.landmarks) if (!capo.has(l.id) && posti.includes(l.id)) voci.push({ id: `l-${l.id}`, x: l.x + 0.5, z: l.y + 0.5, nome: l.name, tipo: "luogo", testo: "Ci sei già stato." });
  for (const [id, l] of Object.entries(LAIRS)) {
    const vinto = profile.bosses.includes(id), nome = BOSS_INTROS[id]?.title ?? ENEMY_BY_ID[id].name;
    voci.push({ id, x: l.x + 0.5, z: l.y + 0.5, nome, tipo: vinto ? "vinto" : "boss", testo: vinto ? "Non si rialzerà più." : `${BOSS_INTROS[id]?.epithet ?? "Un boss"}. Vacci preparato.` });
  }
  const q = tracked(profile, profile.track), meta = q ? questTarget(q) : null;
  // qualcuno ti cerca: uno per borgo, sennò i segni si coprono
  for (const n of MAP.npcs) {
    const m = npcMark(profile, n.id);
    if (!m || voci.some((v) => v.tipo === "altra" && Math.hypot(v.x - n.x, v.z - n.y) < 14)) continue;
    if (meta && Math.hypot(meta.x - n.x, meta.z - n.y) < 12) continue;
    voci.push({ id: `n-${n.id}`, x: n.x + 0.5, z: n.y + 0.5 + 6, nome: NPCS[n.id]?.name ?? "", tipo: "altra", testo: m === "?" ? "Hai fatto quello che serviva: ti aspetta." : "Vuole parlarti." });
  }
  if (q && meta) voci.push({ id: "meta", x: meta.x, z: meta.z, nome: q.title, tipo: "missione", testo: progressLabel(q, profile.quests[q.id]) });
  const io = outHero();
  carta(ui, MAP, {
    io: { x: io.x, z: io.z, face: outside ? io.face : occhi.yaw },
    voci,
    viaggia: outside ? undefined : (v, chiudi) => {
      const p = archi.find((r) => r.name === v.id);
      if (!p || !world) return;
      if (v.id === from || Math.hypot(p.x - world.hero.x, p.z - world.hero.z) < 4) return toast("Sei già qui");
      chiudi();
      travelTo(p.x, p.z, nomeBorgo(v.id));
    },
    chiudi: () => {
      modal = false;
    },
  });
}

/** Il letto di casa: si sceglie la sveglia e il tempo del mondo salta fin lì (in due vale per tutti e due). */
function openBed(propId?: number) {
  if (!world || modal || paused) return;
  const w = world;
  const bed = w.props.find((p) => p.id === propId);
  const adesso = dayPhase() * 24;
  modal = true;
  freezeInput();
  hud.hideHint();
  lettoDialog(ui, adesso, {
    onClose: () => {
      modal = false;
    },
    dormi: (ora) =>
      sonno(
        ui,
        dayPhase() * 24,
        ora,
        () => {
          profile.tempo = tempoAlle(profile.tempo, ora);
          if (world === w) w.rest(0, bed?.x, bed?.z);
        },
        () => {
          modal = false;
          saveWorld();
          if (hostCoop()) coop!.link.send({ t: "avviso", text: `${myName()} ha dormito: ora sono le ${String(ora).padStart(2, "0")}:00` });
          toast(`Sono le ${String(ora).padStart(2, "0")}:00. Hai dormito: sei in piena salute`, 3.5, "#9fe7ff");
        },
      ),
  });
}

/** Il calendario: stagioni, feste, quando e dove (dalla targhetta accanto alla minimappa). */
function openCalendar() {
  if (!world || modal || paused) return;
  modal = true;
  freezeInput();
  calendarioDialog(ui, profile, worldTempo, () => {
    modal = false;
  });
}

function openMap() {
  if (!world || modal || paused) return;
  apriMappa();
}

function openJournal(_?: string) {
  apriTaccuino("missioni");
}

/** Dove si trova la squadra, detto a parole (per le pagine del diario). */
function whereName(): string {
  const tw = tower ?? guestTower;
  if (tw) return `Torre dell’Infinito, piano ${tw.floor}`;
  if (outside) return insideBld ? insideBld.name : houseOwner === "mia" ? "Casa mia" : "Casa di un amico";
  if (!world) return "";
  if (avamposto) return avamposto.name;
  return REGIONS[region ?? regionOf(MAP, world.hero.x, world.hero.z)]?.name ?? "";
}

/** Il momento presente, per il diario: data del mondo in cui si gioca, posto e amico. */
const diaryNow = (): Contesto => ({ t: worldTempo(), luogo: whereName(), amico: coop ? peerName || undefined : undefined });

let diaryT = 0;
/** Il diario si scrive da solo: ogni paio di secondi si guarda se è successo qualcosa di nuovo. */
function diaryTick(dt: number) {
  if (!world) return;
  diaryT += dt;
  if (diaryT < 2) return;
  diaryT = 0;
  // chi si è unito non sa ancora che giorno è nel mondo dell'amico: si aspetta il primo stato
  if (coop?.role === "guest" && hostTempo == null) return;
  const c = diaryNow();
  let n = aggiorna(profile, c).length;
  // in piazza, il giorno di una festa
  if (!outside && festaMusic()) {
    const f = festaAt(c.t);
    if (f && annota(profile, "festa", [f.id, String(calendarAt(c.t).year)], c)) n++;
  }
  if (n) diaryWritten();
  else hud.diaryNews(nuove(profile) > 0);
}
function diaryWritten() {
  saveProfile(profile);
  hud.diaryNews(true, true);
  if (!modal && !paused) playBanco("penna");
}

/** Il diario del viaggio: il libro che si scrive da solo. */
function openTravelBook() {
  if (modal || paused) return;
  modal = true;
  freezeInput();
  // quello che è appena successo c'è già
  if (world) aggiorna(profile, diaryNow());
  diarioDialog(ui, profile, {
    oggi: dataDi(worldTempo()),
    onClose: () => {
      modal = false;
      hud.diaryNews(false);
      saveProfile(profile);
    },
  });
}

/** Controlli del mondo aperto: regione, luoghi, NPC vicini, missione seguita. */
// ───────────────────────── musica, giorno e notte, meteo ─────────────────────────

/** Un giorno dura 20 minuti di gioco; si parte di mattina. */
const NIGHT_BOOST = 1.2;
/** chi si unisce a una partita usa l'ora di chi ospita (arriva con lo stato) */
let hostTempo: number | null = null;
/** quando è arrivata l'ora di chi ospita: in mezzo fra due stati si va avanti da soli */
let hostTempoAt = 0;
/** Il tempo del mondo: il nostro, o quello di chi ospita se siamo ospiti (stagione, feste, orari uguali). */
function worldTempo(): number {
  if (coop?.role === "guest" && hostTempo != null)
    return hostTempo + Math.min(0.3, (performance.now() - hostTempoAt) / 1000);
  return profile.tempo;
}
/** Ora dell'orologio: la notte d'inverno dura di più (vedi game/calendar.ts). */
const dayPhase = () => clockPhase(worldTempo());
let isNight = false;
let weather: WeatherKind = "sereno";
let weatherReg: RegionId | null = null;
let hostWeather: WeatherKind | null = null;
const weatherOf = new Map<RegionId, { kind: WeatherKind; until: number }>();
let trophyT = 0;
const trophySeen = new Set<string>();
view.sky.onThunder = () => {
  if (screen === "gioco" && !outside) play("tuono");
};

/** La musica giusta: casa, edificio, boss sveglio vicino, oppure quella della regione. */
const umore = new UmoreMusica();
let umoreAt = 0;
let umoreOra: Umore | null = null;
/** la battaglia in corso, per lo stacco di vittoria */
let lite = { kills: 0, vuoto: 0, ultimo: -99 };
function pickMusic() {
  if (!world || screen !== "gioco") return;
  const ora = performance.now();
  const dt = Math.min(0.5, (ora - umoreAt) / 1000);
  umoreAt = ora;
  const h = world.hero;
  // chi c'è attorno: svegli (ti stanno addosso) o ancora ignari
  let nemici = 0;
  let ombre = 0;
  let boss = false;
  let bossVita = 1;
  const era = umoreOra?.brano === "boss";
  for (const u of world.units) {
    if (u.team !== "mostri" || u.dead) continue;
    const d = Math.hypot(u.x - h.x, u.z - h.z);
    if (d > 28) continue;
    const sveglio = u.awake !== false;
    if (sveglio && d < (era ? 27 : 20) && (u.boss || (u.elite && !outside && wevent?.kind === "antico"))) {
      boss = true;
      bossVita = Math.min(bossVita, u.hp / u.maxHp);
    }
    if (sveglio && d < 13) nemici += u.elite ? 2.5 : 1;
    else if (d < 12) ombre++;
  }
  const casa = !!outside && !insideBld && !tower && !guestTower;
  umoreOra = umore.passo(dt, {
    luogo: casa ? "casa" : outside ? "grotta" : "mondo",
    region: region ?? regionOf(MAP, h.x, h.z),
    boss,
    bossVita,
    nemici,
    ombre,
    vita: h.dead ? 1 : h.hp / h.maxHp,
    notte: outside ? 0 : 1 - daylight(dayPhase()),
    stagione: seasonView(worldTempo()).season,
    festa: !!festaMusic(),
  });
  if (currentTrack() !== umoreOra.brano) playMusic(umoreOra.brano);
  setMusicMix(umoreOra.mix, umoreOra.stagione, umoreOra.ovatta);
  // la battaglia è finita davvero: uno stacco, solo se è stata una battaglia (almeno tre mostri)
  if (nemici || boss) lite.vuoto = 0;
  else if (lite.kills && (lite.vuoto += dt) > 0.9) {
    if (lite.kills >= 3 && clock - lite.ultimo > 35 && !h.dead) {
      lite.ultimo = clock;
      stacco("vittoria");
    }
    lite.kills = 0;
  }
}

function rollWeather(r: RegionId): WeatherKind {
  // la prima giornata della bozza è serena: il villaggio si vede bene
  if (profile.tempo < 700) return "sereno";
  const x = Math.random();
  switch (r) {
    case "villaggio":
    case "prati":
    case "tollo":
    case "mulini":
    case "valchiara":
      return x < 0.55 ? "sereno" : x < 0.85 ? "pioggia" : "temporale";
    case "cadelponte":
    case "bosco":
      return x < 0.45
        ? "sereno"
        : x < 0.7
          ? "nebbia"
          : x < 0.9
            ? "pioggia"
            : "temporale";
    case "malanome":
      return x < 0.6 ? "nebbia" : "sereno";
    case "fontescura":
    case "palude":
      return x < 0.3 ? "sereno" : x < 0.7 ? "nebbia" : "pioggia";
    case "santacroce":
    case "cimitero":
      return x < 0.4 ? "sereno" : x < 0.85 ? "nebbia" : "temporale";
    case "borgobrace":
    case "cenere":
      return x < 0.45 ? "sereno" : "cenere";
    case "dune":
      return x < 0.55 ? "sereno" : "sabbia";
    case "gelo":
      return x < 0.3 ? "sereno" : x < 0.75 ? "neve" : "tormenta";
    case "mare":
      return x < 0.5 ? "sereno" : x < 0.68 ? "nebbia" : x < 0.9 ? "pioggia" : "temporale";
    case "selva":
      return x < 0.4 ? "sereno" : x < 0.8 ? "spore" : "nebbia";
  }
}

/** Il tempo che la stagione pretende: neve la prima mattina d'inverno, sereno nelle altre e alle feste. */
function seasonSky(r: RegionId): WeatherKind | null {
  if (!isTemperate(r)) return null;
  const t = worldTempo();
  const v = seasonView(t);
  if (v.k < 1) return v.season === "inverno" ? "neve" : "sereno";
  if (r === "villaggio" || r === "prati") {
    const f = festaAt(t);
    if (f) return f.id === "ceppo" ? "neve" : "sereno";
  }
  return null;
}

/** Notte e meteo: ogni 0,2 s all'aperto. */
function skyTick() {
  if (!world || outside) return;
  const night = daylight(dayPhase()) < 0.3;
  if (night !== isNight) {
    isNight = night;
    world.nightBoost = night ? NIGHT_BOOST : 1;
    setNightMusic(night);
    if (coop?.role !== "guest")
      hud.flash(
        night
          ? "Cala la notte: mostri più forti, ma più monete ed esperienza"
          : "Sorge il sole",
        night ? "bad" : "",
      );
  }
  if (coop?.role === "guest") {
    if (hostWeather && hostWeather !== weather) {
      weather = hostWeather;
      view.sky.set(weather);
    }
    return;
  }
  const r = region ?? regionOf(MAP, world.hero.x, world.hero.z);
  // ogni regione tiene il suo tempo per qualche minuto: tornando indietro sul confine non
  // si ritira a sorte (pioggia e nebbia si accendevano e spegnevano a ogni passo)
  let cur = weatherOf.get(r);
  // la mattina del cambio e il giorno della festa il cielo fa la sua parte; poi si torna al caso
  const vuole = dueObj?.nebbia ? "nebbia" : seasonSky(r);
  if (vuole && cur?.kind !== vuole) weatherOf.set(r, (cur = { kind: vuole, until: clock + 45 }));
  if (!cur || clock > cur.until) {
    cur = {
      kind: vuole ?? seasonWeather(seasonAt(worldTempo()), r, rollWeather(r), Math.random) as WeatherKind,
      until: clock + 120 + Math.random() * 120,
    };
    weatherOf.set(r, cur);
  }
  if (r !== weatherReg || cur.kind !== weather) {
    weatherReg = r;
    weather = cur.kind;
    view.sky.set(weather);
  }
}

// ───────────────────────── calendario, orari del villaggio, feste, suoni d'ambiente ─────────────────────────
// Tutto si ricava dal tempo del mondo (worldTempo): in due si vedono la stessa stagione, la stessa
// festa e gli abitanti negli stessi posti senza mandarsi niente.

// la festaiola sta in mappa come gli altri abitanti, ma lontano finché non c'è una festa
if (!MAP.npcs.some((n) => n.id === FESTAIOLO))
  MAP.npcs.push({ id: FESTAIOLO, x: -99, y: -99, face: 0 });
/** orari del villaggio: posti di sempre presi PRIMA di spostare chiunque */
const village = new VillageSchedule(
  MAP,
  MAP.npcs.map((n) => ({ ...n })),
  VILLAGE,
);
const npcById = new Map(MAP.npcs.map((n) => [n.id, n]));
const asleepNow = new Set<string>();
/** bottega → chi ci sta al banco (per scrivere "chiuso" sull'insegna) */
const SHOP_KEEPER: Record<string, string> = {
  ...Object.fromEntries(Object.values(SHOPS).map((s) => [s.id, s.keeper])),
  falegname: "falegname",
};
let calDay = -1;
let calPhase = -1;
let shopT = 0;
let ambT = 0;
let lanternGame: LanternGame | null = null;
let lanternWarn = 0;
let luminiGame: LuminiGame | null = null;
const innHouse = MAP.houses.find((hs) => hs.shop === "taverna" && hs.open);
const innFire = (() => {
  const f = innHouse?.furn?.find((x) => x.kind === "camino");
  return f ? { x: f.x + f.w / 2, z: f.y + 1 } : null;
})();
const smithy = MAP.houses.find((hs) => hs.shop === "fabbro");
/** il falò della festa (stesso posto delle decorazioni in render/festa.ts) */
const bonfire = {
  x: VILLAGE.x + 0.5 + Math.cos((Math.PI * 3) / 4) * 9.3,
  z: VILLAGE.y + 0.5 + Math.sin((Math.PI * 3) / 4) * 9.3,
};
view.seasonFx.arredi.onScossa = (k) => {
  if (!outside) playStagione(k);
};
view.festaFx.onFirework = (dist) => {
  if (!outside) fireworkSound(dist);
};

/** La musica della festa in piazza (dalle 9 di mattina, solo nel villaggio). */
function festaMusic(): Track | null {
  if (!world) return null;
  const f = festaAt(worldTempo());
  if (!f || !festaNow(worldTempo())) return null;
  const h = world.hero;
  const r = region ?? regionOf(MAP, h.x, h.z);
  return r === "villaggio" && Math.hypot(h.x - VILLAGE.x, h.z - VILLAGE.y) < (currentTrack() === "festa" ? 46 : 40)
    ? "festa"
    : null;
}

/** Ogni fotogramma nel mondo: stagione, abitanti, annunci, campane, sfide, suoni d'ambiente. */
function villageTick(dt: number) {
  if (!world) return;
  const t = worldTempo();
  const festa = festaAt(t);
  view.seasonFx.set(seasonView(t), snowCover(t));
  // gli addobbi si montano dal pomeriggio della vigilia: chi passa in piazza capisce che si prepara qualcosa
  const vigilia = !festa && dayPhase() * 24 >= 15 ? festaTomorrow(t) : null;
  const inCorso = !!festaNow(t);
  view.festaFx.set(festa?.id ?? vigilia?.id ?? null, inCorso);
  view.festaFx.fireworks = !inCorso ? 0 : festa?.id === "lanterne" ? 1.6 : 4.5;
  // attorno alle cose piene della piazza ci si gira (in due decide chi ospita)
  if (coop?.role !== "guest" && !outside)
    for (const e of [world.hero, world.p2?.hero]) {
      if (!e || e.dead) continue;
      for (const o of view.festaFx.solidi) {
        const dx = e.x - o.x;
        const dz = e.z - o.z;
        const r = o.r + 0.32;
        const d = Math.hypot(dx, dz);
        if (d >= r) continue;
        e.x = o.x + (d > 0.01 ? dx / d : 0) * r;
        e.z = o.z + (d > 0.01 ? dz / d : 1) * r;
      }
    }
  // abitanti: dove sono adesso (anche la posizione "vera" per parlare, mappa e missioni)
  asleepNow.clear();
  for (const pl of village.places(t)) {
    const n = npcById.get(pl.id);
    if (n) {
      n.x = pl.x - 0.5;
      n.y = pl.z - 0.5;
      n.face = pl.face;
    }
    const via = vitaObj?.posto(pl.id);
    if (via) {
      if (n) ((n.x = via.x - 0.5), (n.y = via.z - 0.5), (n.face = via.face));
      view.placeNpc(pl.id, via.x, via.z, via.face, via.moving, false, false);
      continue;
    }
    if (pl.asleep) asleepNow.add(pl.id);
    view.placeNpc(pl.id, pl.x, pl.z, pl.face, pl.moving, pl.asleep, pl.sit);
  }
  // stagione, festa e vigilia: ogni annuncio alla sua ora (chi si è unito aspetta l'ora di chi ospita)
  // campane dell'alba (alle 6), se si è dalle parti del villaggio
  const ph = dayPhase();
  const h = world.hero;
  const nearVillage = Math.hypot(h.x - VILLAGE.x, h.z - VILLAGE.y) < 60;
  if (calPhase >= 0 && calPhase < 0.25 && ph >= 0.25 && nearVillage && !outside)
    villageBells(festa ? 6 : 4);
  calPhase = ph;
  // insegne delle botteghe: chiuse quando il negoziante non c'è
  if ((shopT += dt) > 0.5) {
    shopT = 0;
    const closed = new Set<string>();
    for (const [shop, keeper] of Object.entries(SHOP_KEEPER))
      if (village.plans[keeper] && !village.atWork(keeper, t)) closed.add(shop);
    view.setClosedShops(closed);
  }
  festaChallengeTick(dt, festa, t);
  if ((ambT += dt) > 0.25) {
    ambT = 0;
    ambienceTick(t, festa);
  }
}

/** la stagione che si vede (cambia all'alba) e l'ultima ora guardata: per annunciare al momento giusto */
let visSeason: SeasonId | null = null;
let calHour = -1;
/** Si ricomincia da capo quando si entra in un mondo (nostro o dell'amico): niente annunci a sproposito. */
function resetCalendar() {
  calDay = -1;
  calHour = -1;
  calPhase = -1;
  visSeason = null;
  umore.azzera();
}

/** Gli annunci del calendario, ognuno alla sua ora: la stagione all'alba, la festa alle 9, la vigilia la sera. */

/** Dialogo con la festaiola: il banco della festa e la sfida. */
function openFestaiolo() {
  if (!world || modal) return;
  const t = worldTempo();
  const f = festaAt(t);
  if (!f) return;
  hud.hideHint();
  modal = true;
  freezeInput();
  const won = festaWon(profile, f, t);
  const tried = f.activity === "zucca-gigante" && profile.feste?.[festaKey(f, t)] === -1;
  const hunt = f.activity === "caccia-zucche" ? countBits(profile.feste?.[huntKey(f, t)] ?? 0) : 0;
  const merce: Choice = { kind: "chiudi", label: "Vedi il banco della festa" };
  const sfida: Choice = {
    kind: "chiudi",
    label:
      f.activity === "caccia-zucche"
        ? `${f.challenge} (${hunt}/${HUNT_N})`
        : lanternGame && !lanternGame.over
          ? `${f.challenge} (in corso)`
          : luminiGame && !luminiGame.over
            ? `${f.challenge} (in corso)`
            : `Sfida: ${f.challenge}`,
  };
  const bye: Choice = { kind: "chiudi", label: "Arrivederci" };
  const text = won
    ? `Hai già vinto “${f.challenge}” quest’anno, bravo! Ma il banco è sempre aperto. Ci vediamo alla prossima festa!`
    : tried
      ? `Alla gara della zucca si gioca una volta sola, mi spiace! Però il banco è aperto: assaggia qualcosa.`
      : `Benvenuto alla ${f.name}! ${f.rules}`;
  dialogueBox(
    ui,
    { npc: NPCS[FESTAIOLO], text, choices: won || tried ? [merce, bye] : [merce, sfida, bye] },
    (c) => {
      modal = false;
      if (c === merce) openFestaShop(f);
      else if (c === sfida) startChallenge(f);
    },
  );
}

function openFestaShop(f: FestaDef) {
  if (!world) return;
  saveWorld();
  modal = true;
  freezeInput();
  shopDialog(
    ui,
    { id: "taverna", name: `Banco della ${f.name}`, keeper: FESTAIOLO, intro: "Cose buone che trovi solo oggi!", color: f.color },
    {
      coins: () => profile.coins,
      offers: () => festaOffers(profile, f),
      buy: (offer) => {
        const r = buyFesta(profile, f, offer);
        toast(r);
        play(r.includes("bisaccia") && !r.includes("piena") ? "moneta" : "tap");
        saveProfile(profile);
        return r.includes("nella bisaccia") ? null : r;
      },
      onClose: () => {
        modal = false;
      },
    },
  );
}

/** Premio della sfida vinta: monete, oggetti della festa, scintille e fanfara. */
function festaWin(f: FestaDef) {
  if (!world) return;
  const msg = giveReward(profile, f, worldTempo());
  if (!msg) return;
  const h = world.hero;
  view.festaFx.burst(h.x, 1.4, h.z, f.color, 60, 3.4);
  view.festaFx.burst(h.x, 1.4, h.z, "#ffffff", 30, 2.2);
  hud.flash(msg, "ult");
  play("vittoria");
  saveWorld();
}

function startChallenge(f: FestaDef) {
  if (!world) return;
  const t = worldTempo();
  const year = calendarAt(t).year;
  if (f.activity === "danza") {
    modal = true;
    freezeInput();
    danceGame(ui, year * 13 + calDay, (score) => {
      modal = false;
      if (score >= 12) festaWin(f);
      else hud.flash(`Danza: ${score} passi giusti su 20. Riprova, ne servono 12!`, "");
    });
  } else if (f.activity === "zucca-gigante") {
    modal = true;
    freezeInput();
    pumpkinContestDialog(ui, pumpkinContest(year), (won) => {
      modal = false;
      if (won) festaWin(f);
      else {
        profile.feste = { ...(profile.feste ?? {}), [festaKey(f, t)]: -1 };
        profile.coins += 30;
        hud.flash("Premio di consolazione: 30 monete", "");
        saveWorld();
      }
    });
  } else if (f.activity === "lanterne") {
    if (!lanternGame || lanternGame.over) {
      lanternGame = new LanternGame(MAP, VILLAGE, calDay * 977 + Math.floor(t));
      lanternWarn = 0;
    }
    hud.flash(`Acchiappa le lanterne: prendine ${LANTERN_GOAL} in 2 minuti!`, "ult");
  } else if (f.activity === "lumini") {
    if (!luminiGame || luminiGame.over) luminiGame = new LuminiGame(MAP, VILLAGE, year);
    play("fuoco");
    hud.flash(`Accendi i ${LUMINI_N} lumini prima che la torcia si spenga!`, "ult");
  } else if (f.activity === "caccia-zucche") {
    hud.flash(`Caccia alle zucche: cercale per il villaggio (${countBits(profile.feste?.[huntKey(f, t)] ?? 0)}/${HUNT_N})`, "ult");
  }
}

let luminiSpotsOf: { x: number; z: number; acceso: boolean }[] | null = null;
/** Lanterne volanti e zucche nascoste: si prendono passandoci vicino. */
function festaChallengeTick(dt: number, festa: FestaDef | null, t: number) {
  if (!world) return;
  const h = world.hero;
  if (lanternGame && (!festa || festa.id !== "lanterne")) lanternGame = null;
  if (festa?.activity === "lanterne" && lanternGame && !lanternGame.over && !outside) {
    for (const l of lanternGame.update(dt, h.x, h.z)) {
      view.festaFx.burst(l.x, 1.6, l.z, "#ffb84a", 36, 2.6);
      play("moneta");
      toast(`Lanterna presa! ${lanternGame.caught}/${LANTERN_GOAL}`, 1.6, "#ffb84a");
    }
    if (lanternGame.left < 30 && lanternWarn === 0) {
      lanternWarn = 1;
      hud.flash("Lanterne: mancano 30 secondi!", "bad");
    }
    if (lanternGame.over) {
      if (lanternGame.won) festaWin(festa);
      else hud.flash(`Le lanterne sono volate via (${lanternGame.caught}/${LANTERN_GOAL}). Riprova da Gelsomina!`, "");
    }
    view.festaFx.setTargets(
      lanternGame.lanterns.filter((l) => !l.caught).map((l) => ({ x: l.x, z: l.z, kind: "lanterna" as const })),
      performance.now() / 1000,
    );
    return;
  }
  if (luminiGame && festa?.id !== "ceppo") luminiGame = null;
  if (festa?.activity === "lumini") {
    const vinta = festaWon(profile, festa, t);
    if (luminiGame && !luminiGame.over && !outside) {
      const prima = Math.ceil(luminiGame.torcia);
      for (const l of luminiGame.update(dt, h.x, h.z)) {
        view.festaFx.burst(l.x, 0.7, l.z, "#ffb84a", 46, 2.8);
        play("moneta");
        toast(`Lumino acceso! ${luminiGame.accesi}/${LUMINI_N}`, 1.6, "#ffb84a");
      }
      // la torcia in mano: scintille calde che si diradano quando sta per finire
      if (Math.random() < dt * (4 + luminiGame.torcia * 0.8)) view.festaFx.burst(h.x + (Math.random() - 0.5) * 0.3, 1.5, h.z, Math.random() < 0.5 ? "#ffb03a" : "#ff6a1a", 1, 0.7);
      const ora = Math.ceil(luminiGame.torcia);
      if (ora !== prima && ora === 8) hud.flash("La torcia si spegne: 8 secondi!", "bad");
      if (luminiGame.over) {
        if (luminiGame.won) festaWin(festa);
        else hud.flash(`La torcia si è spenta (${luminiGame.accesi}/${LUMINI_N}). Riprova da Gelsomina!`, "");
      }
    }
    // spenti prima della corsa, accesi per tutta la notte dopo averla vinta
    const list = luminiGame?.spots ?? (luminiSpotsOf ??= luminiSpots(MAP, VILLAGE, calendarAt(t).year).map((s) => ({ x: s.x + 0.5, z: s.y + 0.5, acceso: false })));
    view.festaFx.setTargets(
      list.map((s) => ({ x: s.x, z: s.z, kind: vinta || s.acceso ? ("lumino-acceso" as const) : ("lumino" as const) })),
      performance.now() / 1000,
    );
    return;
  }
  luminiSpotsOf = null;
  if (festa?.activity === "caccia-zucche" && !festaWon(profile, festa, t)) {
    const key = huntKey(festa, t);
    let mask = profile.feste?.[key] ?? 0;
    const spots = pumpkinSpots(MAP, VILLAGE, calendarAt(t).year);
    if (!outside)
      spots.forEach((s, i) => {
        if (mask & (1 << i)) return;
        if (Math.hypot(s.x + 0.5 - h.x, s.y + 0.5 - h.z) < 1.3) {
          mask |= 1 << i;
          profile.feste = { ...(profile.feste ?? {}), [key]: mask };
          view.festaFx.burst(s.x + 0.5, 0.6, s.y + 0.5, "#ff7a1a", 40, 2.4);
          play("forziere");
          const n = countBits(mask);
          if (n >= HUNT_N) festaWin(festa);
          else toast(`Zucca trovata! ${n}/${HUNT_N}`, 2, "#ff9a3a");
        }
      });
    view.festaFx.setTargets(
      spots.filter((_, i) => !(mask & (1 << i))).map((s) => ({ x: s.x + 0.5, z: s.y + 0.5, kind: "zucca" as const })),
      performance.now() / 1000,
    );
    return;
  }
  view.festaFx.setTargets([], performance.now() / 1000);
}

/** Orari nel dialogo: chi dorme risponde dalla porta, le botteghe di notte sono chiuse. */
function scheduleTalk(id: string, t: { text: string; choices: Choice[]; quest?: unknown }) {
  const tempo = worldTempo();
  if (!village.plans[id]) return;
  const asleep = asleepNow.has(id);
  const shopKinds = new Set(["negozio", "falegname", "pesci"]);
  const essentials = id === "fabio" || id === "antonella";
  const closed = !essentials && !village.atWork(id, tempo) && t.choices.some((c) => shopKinds.has(c.kind));
  if (closed) t.choices = t.choices.filter((c) => !shopKinds.has(c.kind));
  const pre = asleep ? "(Bussi alla porta. Una voce assonnata risponde da dentro.) " : "";
  const shut = closed ? (asleep ? "«Chi è a quest’ora? La bottega è chiusa: torna domattina!» " : "«La bottega è chiusa: torna domattina!» ") : asleep ? "«Mmh… chi è? Va bene, dimmi pure, ma fai presto.» " : "";
  // la stagione e le feste passano di bocca in bocca
  if (!pre && !shut && !t.quest) {
    const frase = fraseDelMomento(id, tempo, chatCount[id] ?? 0);
    if (frase) t.text = frase;
  }
  if (pre || shut) t.text = `${pre}${shut}${t.quest ? t.text : closed ? "" : t.text}`.trim();
}

/** Mix dei suoni d'ambiente: dove sei, che ore sono, che tempo fa. */
function ambienceTick(t: number, festa: FestaDef | null) {
  if (!world) return;
  const h = outHero();
  const x = h.x;
  const z = h.z;
  // acqua vicina (si guarda ogni due caselle)
  let wd = 99;
  for (let dy = -7; dy <= 7; dy += 2)
    for (let dx = -7; dx <= 7; dx += 2) {
      const tx = Math.floor(x) + dx;
      const ty = Math.floor(z) + dy;
      if (tx < 0 || ty < 0 || tx >= MAP.w || ty >= MAP.h) continue;
      if (MAP.ground[ty * MAP.w + tx] === G.ACQUA || MAP.ground[ty * MAP.w + tx] === G.MARE) wd = Math.min(wd, Math.hypot(dx, dy));
    }
  let fire = 0;
  for (const l of MAP.lamps) {
    const d = Math.hypot(l.x + 0.5 - x, l.y + 0.5 - z);
    if (d < 4) fire = Math.max(fire, closeness(d, 0.8, 4) * 0.35);
  }
  if (innFire) fire = Math.max(fire, closeness(Math.hypot(innFire.x - x, innFire.z - z), 1.5, 7) * 0.8);
  if (festa && festa.id !== "lanterne") fire = Math.max(fire, closeness(Math.hypot(bonfire.x - x, bonfire.z - z), 1.2, 8));
  const inHouse = !!outside && !insideBld;
  const smithD = smithy ? Math.hypot(smithy.x + smithy.w / 2 - x, smithy.y + smithy.h / 2 - z) : 99;
  setAmbience(
    ambienceMix({
      region: outside ? null : (region ?? regionOf(MAP, x, z)),
      daylight: daylight(dayPhase()),
      phase: dayPhase(),
      weather,
      season: seasonAt(t),
      water: outside ? 0 : closeness(wd, 1.5, 7.5),
      fire: inHouse ? 0.6 : outside ? 0 : fire,
      village: outside ? 0 : closeness(Math.hypot(x - VILLAGE.x, z - VILLAGE.y), festa ? 10 : 6, festa ? 34 : 28),
      smithy: closeness(smithD, 3, 15),
      smithAtWork: village.atWork("fabbro", t),
      festa: !!festa && dayPhase() * 24 >= 9,
      indoors: !!outside,
    }),
  );
}
void FESTA_BY_ID;

// ───────────────────────── imprese e incarichi ─────────────────────────

function daily(e: DailyEvent) {
  profile.daily = ensureDaily(profile.daily, today(), profile.fame);
  dailyProgress(profile.daily, e);
}

function checkTrophies() {
  for (const t of trophiesReady(profile)) {
    if (trophySeen.has(t.id)) continue;
    trophySeen.add(t.id);
    hud.flash(`Trofeo: ${t.name}! Ritiralo nel Taccuino`, "ult");
    play("trofeo");
  }
}

function openBestiary(_?: string) {
  apriTaccuino("creature");
}
function ritiraTrofeo(id: string): string {
  const t = TROPHIES().find((x) => x.id === id);
      if (!t || profile.trofei.includes(id)) return "";
      const [n, goal] = t.check(profile);
      if (n < goal) return "Non ancora";
      profile.trofei.push(id);
      profile.coins += t.coins;
      const parts = [`+${t.coins} monete`];
      if (t.item && addItem(profile.inv, t.item, 1))
        parts.push(ITEM_BY_ID[t.item]?.name ?? t.item);
      if (t.gear && !profile.gear.includes(t.gear)) {
        profile.gear.push(t.gear);
        gearQueue.push(GEAR_BY_ID[t.gear]);
        parts.push(GEAR_BY_ID[t.gear].name);
      }
      saveProfile(profile);
      return `${t.name}: ${parts.join(", ")}`;
}

/** La bacheca (in piazza o in municipio): incarichi del giorno, commissioni e taglie. */
function openBoard() {
  if (!world || modal) return;
  saveWorld();
  profile.daily = ensureDaily(profile.daily, today(), profile.fame);
  const oggi = ensureBacheca(profile, today());
  oggi.letta = true;
  modal = true;
  freezeInput();
  let up = 0;
  const paga = (_before: number, xp: number) => {
    up += grantXp(profile, xp);
    saveProfile(profile);
  };
  // si apre dove c'è qualcosa da ritirare
  const st = profile.daily.tasks.some((t) => t.n >= t.goal && !t.claimed);
  const tab = st || !daRitirare(profile) ? "incarichi" : oggi.tag.some((t) => t.presa && !t.riscossa) ? "taglie" : "commissioni";
  boardDialog(
    ui,
    profile,
    {
      state: () =>
        (profile.daily = ensureDaily(profile.daily, today(), profile.fame)),
      claim: (t) => {
        if (t.claimed || t.n < t.goal) return "";
        t.claimed = true;
        const before = profile.coins;
        profile.coins += t.coins;
        const extra =
          t.item && addItem(profile.inv, t.item, 1)
            ? `, ${ITEM_BY_ID[t.item]?.name}`
            : "";
        profile.stat.incarichi = (profile.stat.incarichi ?? 0) + 1;
        paga(before, t.xp);
        return `+${t.coins} monete, +${t.xp} XP${extra}`;
      },
      bacheca: () => ensureBacheca(profile, today()),
      tempo: worldTempo,
      consegna: (c) => {
        const before = profile.coins;
        const err = consegna(profile, c);
        if (err) return { err };
        paga(before, c.xp);
        return { ok: `${NPCS[c.npc].name} ringrazia: +${c.coins} monete, +${c.xp} XP` };
      },
      riscuoti: (t) => {
        const before = profile.coins;
        const err = riscuoti(profile, t);
        if (err) return { err };
        paga(before, t.xp);
        return { ok: `Taglia riscossa: +${t.coins} monete, +${t.xp} XP` };
      },
      boss: (id) => {
        const rk = bossRankNext(profile, id);
        return bossAway(profile, id) ? "Ora la tana è vuota: torna entro un giorno di gioco, più forte." : rk ? `Ti aspetta nella sua tana, ${rankLabel(rk)}.` : "Ti aspetta nella sua tana.";
      },
      onClose: () => {
        modal = false;
        applyFame(up);
        checkTrophies();
        saveProfile(profile);
      },
    },
    tab,
  );
}

/** Sala dei trofei: la targa del cimelio davanti a cui si è (in casa propria o dell'amico). */
function openTarga(key: string) {
  if (!world || modal || !outside) return;
  modal = true;
  freezeInput();
  const mia = houseOwner === "mia";
  salaDialog(ui, mia ? salaDi(profile) : inside.sala, key, mia, () => {
    modal = false;
  });
}

// ───────────────────────── armature e accessori ─────────────────────────

const gearQueue: GearDef[] = [];

/** Un pezzo trovato: entra nella bisaccia (o nel forziere di casa, se è piena) e si può indossare subito. */
function grantGear(g: GearDef | null | undefined) {
  if (!g || profile.gear.includes(g.id)) return;
  profile.gear.push(g.id);
  if (!addItem(profile.inv, g.id, 1)) {
    stashPut(profile.stash, g.id, 1);
    toast(`${g.name}: la bisaccia è piena, è finito nel forziere di casa`);
  }
  saveProfile(profile);
  gearQueue.push(g);
  showNextGear();
}

function showNextGear() {
  if (!world || modal || paused) return;
  const g = gearQueue.shift();
  if (!g) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  gearFoundDialog(ui, profile, g, (heroId) => {
    modal = false;
    const err = heroId ? equipGear(heroId, g.slot, g.id) : null;
    if (!heroId)
      toast(`${g.name} è nella bisaccia: lo indossi da Equipaggiamento`);
    else if (err) toast(err);
    setTimeout(showNextGear, 250);
  });
}

/**
 * Indossa o toglie un pezzo. Indossarlo lo prende dalla bisaccia (o dal forziere) e rimette nella
 * bisaccia quello di prima; toglierlo vuole una casella libera. Restituisce il motivo se non si può.
 */
function equipGear(
  heroId: string,
  slot: GearSlot,
  id: string | null,
): string | null {
  const err = equipPiece(profile, heroId, slot, id);
  if (err) return err;
  saveProfile(profile);
  if (!world) return null;
  teamChanged();
  const g = id ? GEAR_BY_ID[id] : null;
  if (g && world.team[world.active].def.id === heroId) {
    world.events.push({
      k: "boom",
      x: world.hero.x,
      z: world.hero.z,
      r: 1.6,
      color: g.trim,
    });
    world.events.push({
      k: "testo",
      x: world.hero.x,
      z: world.hero.z,
      text: g.name,
      color: g.trim,
    });
  }
  return null;
}

/** L'equipaggiamento sta nella bisaccia, nella sua scheda. */
function openGear() {
  openInventory("equip");
}

// ───────────────────────── viaggio rapido ─────────────────────────

/** Le pietre del viaggio del mondo: una in piazza e una per avamposto (il suo id in `name`). */
const stones = () =>
  (outside ?? world)?.props.filter((p) => p.kind === "pietra" && p.name) ?? [];

/** L'avamposto alleato in cui si trova la squadra (null fuori). */
let avamposto: AvampostoDef | null = null;
const avampostoVisto = new Map<string, number>();
/** Entrando in un avamposto: nome e «Zona sicura», nello stesso cartello delle regioni. */
function avampostoTick(x: number, z: number) {
  const a = avampostoAt(MAP, x, z);
  if (a === avamposto) return;
  // sul confine non si va avanti e indietro: per uscire bisogna fare due passi fuori
  if (!a && avamposto && distanza(avamposto, x, z) < 1.2) return;
  avamposto = a;
  if (!a) return;
  if (clock - (avampostoVisto.get(a.id) ?? -99) > 20) {
    regionIntro(a.name, "Zona sicura");
    play("arrivo");
  }
  avampostoVisto.set(a.id, clock);
}

function stonesTick() {
  if (!world || outside) return;
  const h = world.hero;
  for (const p of world.props) {
    if (p.kind !== "pietra" || !p.name || profile.pietre.includes(p.name))
      continue;
    if (Math.hypot(p.x - h.x, p.z - h.z) > 3) continue;
    profile.pietre.push(p.name);
    world.events.push({ k: "teletrasporto", x: p.x, z: p.z });
    world.events.push({ k: "boom", x: p.x, z: p.z, r: 3.2, color: "#5ef0ff" });
    world.events.push({ k: "scuoti", amount: 0.35 });
    play("pietra");
    hud.flash("L’Arco si accende", "ult stretto");
    vita().evento("pietra", p.name);
    saveProfile(profile);
  }
}

function openTravel(from?: string) {
  if (!world || modal || paused || outside) return;
  apriMappa(from);
}

/** Il viaggio: colonna di luce e rune, lampo bianco, e si riappare accanto all'altra pietra. */
function travelTo(x: number, z: number, name: string) {
  if (!world) return;
  const w = world;
  const hero = w.hero;
  arrivoDopo = performance.now() + 2900;
  vita().carichi.posa();
  setTimeout(() => vita().evento("viaggio", name), 2600);
  modal = true;
  freezeInput();
  w.events.push({
    k: "preparazione",
    id: hero.id,
    skill: "viaggio",
    pose: "invoca",
    t: 0.9,
    color: "#5ef0ff",
    ult: true,
  });
  w.events.push({ k: "teletrasporto", x: hero.x, z: hero.z });
  play("viaggio");
  const veil = h(
    "div",
    { class: "travel-veil" },
    h("div", { class: "travel-runes" }, "᚛ ᚠ ᚱ ᛟ ᛞ ᚨ ᛉ ᚜"),
    h("b", null, name),
  );
  ui.append(veil);
  handleEvents(w.events);
  setTimeout(() => {
    if (world !== w) {
      veil.remove();
      modal = false;
      return;
    }
    w.events.push({
      k: "rilascio",
      id: hero.id,
      skill: "viaggio",
      pose: "invoca",
      x: hero.x,
      z: hero.z,
      face: hero.face,
      color: "#5ef0ff",
      ult: true,
    });
    handleEvents(w.events);
  }, 800);
  setTimeout(() => {
    if (world !== w) return;
    if (coop?.role === "guest") {
      // il mondo lo muove chi ospita: gli chiediamo di portare qui la nostra squadra
      coop.link.send({ t: "viaggio", x, z: z + 1.6 });
      view.snapCamera(x, z + 1.6);
      region = null;
      veil.classList.add("out");
      return;
    }
    const spot = w.spotNear(x, z + 1.6, 0.45);
    w.rejoin(w.active, spot.x, spot.z, Math.PI);
    // chi viaggia in sella arriva in sella
    carryMount(hero, w.hero);
    view.snapCamera(spot.x, spot.z);
    region = null;
    w.events.push({ k: "teletrasporto", x: spot.x, z: spot.z });
    w.events.push({
      k: "boom",
      x: spot.x,
      z: spot.z,
      r: 2.6,
      color: "#5ef0ff",
    });
    w.events.push({ k: "atterraggio", x: spot.x, z: spot.z, r: 2 });
    w.events.push({ k: "scuoti", amount: 0.4 });
    handleEvents(w.events);
    veil.classList.add("out");
    saveWorld();
  }, 1250);
  setTimeout(() => {
    veil.remove();
    modal = false;
  }, 2000);
}

// ───────────────────────── eventi casuali ─────────────────────────

interface WorldEvent {
  kind: "carovana" | "misterioso" | "antico";
  x: number;
  z: number;
  region: RegionId;
  propId?: number;
  units: number[];
  until: number;
  cleared: boolean;
  thanked?: boolean;
  stock?: Offer2[];
  bought?: boolean;
}
let wevent: WorldEvent | null = null;
let eventCd = 150;
const EVENT_NAME = {
  carovana: "Carovana assalita",
  misterioso: "Viandante misterioso",
  antico: "Mostro antico",
} as const;


function spawnEvent(x: number, z: number, r: RegionId) {
  if (!world) return;
  const w = world;
  const def = REGIONS[r];
  const roll = Math.random();
  const pool = [...new Set(def.enemies)];
  const kind: WorldEvent["kind"] = !pool.length
    ? "misterioso"
    : roll < 0.45
      ? "carovana"
      : roll < 0.75
        ? "misterioso"
        : "antico";
  const ev: WorldEvent = {
    kind,
    x,
    z,
    region: r,
    units: [],
    until: clock + (kind === "misterioso" ? 150 : 240),
    cleared: false,
  };
  if (kind === "carovana") {
    ev.propId = w.addProp("carovana", x, z, { name: "Carovana assalita" }).id;
    const n = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      ev.units.push(
        w.spawnAt(
          pool[i % pool.length],
          x + Math.cos(a) * 2.2,
          z + Math.sin(a) * 2.2,
          def.tier,
        ).id,
      );
    }
    hud.flash("Una carovana è sotto attacco! È segnata sulla mappa", "bad");
  } else if (kind === "misterioso") {
    ev.propId = w.addProp("misterioso", x, z, {
      name: "Viandante misterioso",
    }).id;
    ev.cleared = true;
    ev.stock = mysteryStock(def.tier);
    hud.flash(
      "Un viandante misterioso vende rarità qui vicino, per poco",
      "ult",
    );
  } else {
    const id = pool[Math.floor(Math.random() * pool.length)];
    const u = w.spawnAt(id, x, z, def.tier + 1, 4);
    ev.units.push(u.id);
    w.events.push({ k: "boom", x: u.x, z: u.z, r: 3, color: "#ff5a8a" });
    hud.flash(
      `Un ${ENEMY_BY_ID[id].name} antico si è risvegliato! È segnato sulla mappa`,
      "bad",
    );
  }
  play("evento");
  wevent = ev;
}

function finishEvent() {
  profile.stat.eventi = (profile.stat.eventi ?? 0) + 1;
  daily({ kind: "evento" });
  saveProfile(profile);
}

function caravanThanks() {
  const ev = wevent;
  if (!world || !ev || ev.kind !== "carovana") return;
  if (!ev.cleared) {
    toast("«Aiuto! Prima scaccia quei mostri!»");
    return;
  }
  if (ev.thanked) {
    toast("«Grazie ancora, viandante. Che la strada ti sia lieve.»");
    return;
  }
  ev.thanked = true;
  const tier = REGIONS[ev.region].tier;
  const coins = 50 + tier * 20;
  world.coins += coins;
  const food = ["pane", "mela", "formaggio", "borraccia", "sidro"].filter(
    (id) => ITEM_BY_ID[id],
  );
  const gift = food[Math.floor(Math.random() * food.length)];
  const gave = !!gift && addItem(profile.inv, gift, 2);
  world.events.push({
    k: "testo",
    x: world.hero.x,
    z: world.hero.z,
    text: `+${coins} monete`,
    color: "#ffd166",
  });
  toast(
    `«Ci hai salvato!» Ricevi ${coins} monete${gave ? ` e 2 ${ITEM_BY_ID[gift].name.toLowerCase()}` : ""}`,
    3,
  );
  play("forziere");
  finishEvent();
  if (Math.random() < 0.35)
    setTimeout(
      () => grantGear(rollGear(tier, profile.gear, Math.random, true)),
      900,
    );
}

/** Le rarità del viandante: pozioni e piatti rari, e a volte un pezzo d'armatura. */
function mysteryStock(tier: number): Offer2[] {
  const pick = <T>(a: T[]) =>
    a.splice(Math.floor(Math.random() * a.length), 1)[0];
  const rare = ITEMS.filter((i) => i.rarity >= 2 && !i.raw && !i.gear);
  const out: Offer2[] = [];
  for (let i = 0; i < 3 && rare.length; i++) {
    const it = pick(rare);
    out.push({
      id: `i:${it.id}`,
      name: it.name,
      desc: it.desc,
      price: Math.round(it.price * 1.6),
      icon: itemIcon(it.id),
    });
  }
  const g =
    rollGear(tier + 1, profile.gear, Math.random, true) ??
    rollGear(tier + 3, profile.gear, Math.random, true);
  if (g)
    out.push({
      id: `g:${g.id}`,
      name: g.name,
      desc: gearPerks(g).join(" · "),
      price: 300 + g.tier * 90,
      icon: gearIcon(g.slot, g.color, g.trim, g.id),
    });
  return out;
}

function openMystery() {
  const ev = wevent;
  if (!world || !ev || ev.kind !== "misterioso" || !ev.stock) return;
  saveWorld();
  modal = true;
  freezeInput();
  offerDialog(
    ui,
    "Viandante misterioso",
    "Cose che non troverai in nessuna bottega. Ma non resto a lungo…",
    {
      offers: () => ev.stock!,
      coins: () => profile.coins,
      buy: (id) => {
        const o = ev.stock!.find((x) => x.id === id);
        if (!o || o.sold) return "Venduto";
        if (profile.coins < o.price) return "Non hai abbastanza monete";
        if (id.startsWith("i:") && !addItem(profile.inv, id.slice(2), 1))
          return "La bisaccia è piena";
        profile.coins -= o.price;
        o.sold = true;
        play("forziere");
        if (id.startsWith("g:"))
          setTimeout(() => grantGear(GEAR_BY_ID[id.slice(2)]), 300);
        if (!ev.bought) {
          ev.bought = true;
          finishEvent();
        }
        saveProfile(profile);
        return null;
      },
      onClose: () => (modal = false),
    },
  );
}

// ───────────────────────── pesca e cucina ─────────────────────────

let fishHere = false;
// --- talenti e compagni ---
let nearPet: string | null = null;

/** Il compagno attivo segue la squadra nel mondo aperto (chi si unisce lo riceve da chi ospita). */
function syncPet() {
  if (!world || outside || coop?.role === "guest") return;
  spawnPet(world, world.team, activePetSpec(profile));
  // al livello massimo evolve davanti a te (anche chi c'era già arrivato prima dell'aggiornamento)
  if (evolveOwnedPet(profile)) {
    saveProfile(profile);
    spawnPet(world, world.team, activePetSpec(profile));
  }
}

/** Il mio compagno, se è qui accanto all'eroe. */
function petNear(): Unit | null {
  if (!world || outside) return null;
  const h = world.hero;
  let pet: Unit | null = null;
  if (coop?.role === "guest") {
    // dall'altra parte non si sa di chi è: si riconosce da specie e nome
    const spec = activePetSpec(profile);
    pet =
      (spec &&
        world.units.find(
          (u) =>
            u.kind === "compagno" &&
            u.pet?.sp === spec.sp &&
            u.pet?.name === spec.name,
        )) ||
      null;
  } else pet = petOf(world, world.team);
  if (!pet || pet.pet?.rest || pet.pet?.evoT) return null;
  // solo da fermi e lontano dalla battaglia: il tasto "usa" non resta occupato mentre si cammina
  if (h.moving || h.mount) return null;
  if (
    world.units.some(
      (u) =>
        u.team === "mostri" &&
        u.awake &&
        !u.dead &&
        Math.abs(u.x - h.x) + Math.abs(u.z - h.z) < 10,
    )
  )
    return null;
  // si accarezza solo se lo si guarda
  const verso = Math.atan2(pet.x - h.x, pet.z - h.z) - occhi.yaw;
  if (Math.cos(verso) < 0.75) return null;
  return Math.hypot(pet.x - h.x, pet.z - h.z) < 2 ? pet : null;
}

/** Il guest manda il suo compagno a chi ospita insieme alla squadra. */
function petChanged() {
  saveProfile(profile);
  if (coop?.role === "guest") {
    // chi si è unito: chi ospita fa evolvere il compagno sotto gli occhi di tutti e due
    if (!outside && petReadyToEvolve(profile)) {
      coop.link.send({ t: "squadra", team: mySpecs(), pet: activePetSpec(profile) });
      evolveOwnedPet(profile);
      saveProfile(profile);
    }
    coop.link.send({ t: "squadra", team: mySpecs(), pet: activePetSpec(profile) });
  } else syncPet();
}

function openPetMenu() {
  if (!world || modal) return;
  modal = true;
  freezeInput();
  hud.hideHint();
  petDialog(ui, {
    profile,
    pat: () => {
      const pet = coop?.role === "guest" ? null : petOf(world!, world!.team);
      if (pet) petPat(world!, pet);
      else if (world) {
        world.events.push({
          k: "testo",
          x: world.hero.x,
          z: world.hero.z,
          text: "♥",
          color: "#ff7aa8",
        });
      }
      const up = patPet(profile);
      play("fischio");
      if (up) {
        const o = profile.pets?.[profile.activePet ?? -1];
        if (o) toast(`${o.name} ti vuole bene: sale di livello!`);
        petChanged();
      } else saveProfile(profile);
    },
    feed: () => {
      const r = feedPet(profile);
      petChanged();
      return r;
    },
    rename: (name) => {
      const o = profile.pets?.[profile.activePet ?? -1];
      if (!o) return;
      o.name = cleanPetName(name, PET_BY_ID[o.sp].defaultName);
      petChanged();
    },
    wear: (acc) => {
      const o = profile.pets?.[profile.activePet ?? -1];
      if (!o) return;
      if (acc) o.acc = acc;
      else delete o.acc;
      petChanged();
    },
    choose: (i) => {
      if (i === null) delete profile.activePet;
      else profile.activePet = i;
      petChanged();
    },
    toast: (t) => toast(t),
    onClose: () => {
      modal = false;
    },
  });
}
let soupDone = false;

function nearWater(x: number, z: number) {
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const tx = Math.floor(x + dx * 1.1);
      const ty = Math.floor(z + dy * 1.1);
      if (tx < 0 || ty < 0 || tx >= MAP.w || ty >= MAP.h) continue;
      if (MAP.ground[ty * MAP.w + tx] === G.ACQUA) return true;
    }
  return false;
}

function startFishing(scelto?: string) {
  if (!world || modal) return;
  const reg = region ?? regionOf(MAP, world.hero.x, world.hero.z);
  // l'esca migliore del sacchetto si usa da sola: meno attesa, zona più larga e, se è una lucciola, pesci più rari
  const esca = usaEsca(profile);
  const tira = () => seasonFish(seasonAt(worldTempo()), reg, rollFish(reg, Math.random), Math.random);
  const fish = scelto ?? (esca.raro ? piuRaro(tira(), tira()) : tira());
  if (esca.esca) saveProfile(profile);
  // il peso si decide prima: un pesce grosso tira di più e la zona verde è più stretta
  const kg = rollWeight(fish, Math.random);
  modal = true;
  freezeInput();
  hud.hideHint();
  fishingGame(ui, {
    fish,
    window: Math.min(0.42, fishWindow(fish, kg) * esca.zona),
    attesa: esca.attesa,
    esca: esca.esca ? `all’amo: ${esca.esca.name} (ne restano ${quanteEsche(profile, esca.esca.id)})` : undefined,
    big: sizeK(fish, kg),
    largo: !!world.hero.nave,
    done: (ok) => {
      if (!ok || !world) {
        modal = false;
        return;
      }
      const before = reconcileBag(profile.cesta ?? [], profile.inv);
      if (!addItem(profile.inv, fish, 1)) {
        modal = false;
        toast("La bisaccia è piena: il pesce torna in acqua");
        return;
      }
      const first = !(profile.pesca[fish] > 0);
      profile.pesca[fish] = (profile.pesca[fish] ?? 0) + 1;
      const recs = (profile.recordPesci ??= {});
      const record = kg > (recs[fish] ?? 0);
      if (record) recs[fish] = kg;
      const c: Catch = { id: fish, kg };
      profile.cesta = [...before, c];
      world.events.push({
        k: "boom",
        x: world.hero.x,
        z: world.hero.z,
        r: 1.2,
        color: "#9fe7ff",
      });
      daily({ kind: "pesca" });
      checkTrophies();
      saveProfile(profile);
      catchReveal(ui, { c, record, first }, () => {
        modal = false;
      });
    },
  });
}

function openFishMarket(tab: "vendi" | "catalogo") {
  if (!world || modal) return;
  modal = true;
  freezeInput();
  const bag = () => (profile.cesta = reconcileBag(profile.cesta ?? [], profile.inv));
  fishMarketDialog(
    ui,
    {
      bag,
      sell: (list) => {
        let got = 0;
        const cesta = [...bag()];
        for (const c of list) {
          const i = cesta.findIndex((x) => x.id === c.id && x.kg === c.kg);
          if (i < 0 || !removeItem(profile.inv, c.id, 1)) continue;
          cesta.splice(i, 1);
          got += fishValue(c.id, c.kg);
        }
        profile.cesta = cesta;
        if (got > 0) {
          profile.coins += got;
          play("moneta");
          setTimeout(() => play("moneta"), 90);
        }
        saveProfile(profile);
        return got;
      },
      records: () => profile.recordPesci ?? {},
      caught: () => profile.pesca,
      onClose: () => {
        modal = false;
      },
    },
    tab,
  );
}

function openCook() {
  if (!world || !run || modal) return;
  const r = run;
  modal = true;
  freezeInput();
  cookDialog(ui, {
    inv: () => profile.inv,
    cook: (rec) => {
      const res = cook(profile.inv, rec);
      if (res === "mancano") return "Mancano ingredienti";
      if (res === "piena") return "La bisaccia è piena";
      profile.stat.cucinati = (profile.stat.cucinati ?? 0) + 1;
      daily({ kind: "cucina" });
      play("forziere");
      saveProfile(profile);
      return null;
    },
    soup: () => {
      if (soupDone) return "Già fatta in questa visita";
      if (r.potions >= MAX_POTIONS) return "Hai già tutte le pozioni";
      r.potions += 1;
      soupDone = true;
      play("terme");
      return null;
    },
    soupLeft: () => !soupDone,
    onClose: () => {
      modal = false;
      checkTrophies();
      saveWorld();
    },
  });
}

// ───────────────────────── locanda e mercatino ─────────────────────────

/** I giochi della locanda (bersaglio delle freccette o Fabio): si scommettono le monete del profilo. */
function openInnGames() {
  if (!world || modal) return;
  saveWorld();
  modal = true;
  freezeInput();
  hud.hideHint();
  const st = profile.stat;
  innGames(ui, {
    coins: () => profile.coins,
    heroes: () => profile.heroes,
    stake: (n) => {
      if (profile.coins < n) return false;
      profile.coins -= n;
      saveProfile(profile);
      return true;
    },
    settle: (r) => {
      profile.coins += r.won;
      st.partiteLocanda = (st.partiteLocanda ?? 0) + 1;
      if (r.outcome === "vinto") {
        st.vittorieLocanda = (st.vittorieLocanda ?? 0) + 1;
        const k = GAME_BY_ID[r.game].stat;
        st[k] = (st[k] ?? 0) + 1;
        st.vincitaLocanda = (st.vincitaLocanda ?? 0) + Math.max(0, r.won - r.bet);
      }
      if (r.prize) profile.freePacks.push(r.prize);
      if (r.record !== undefined && r.outcome !== "perso") {
        const rec = (profile.locanda ??= { record: {} }).record;
        const old = rec[r.game];
        // freccette: meno freccette è meglio; bevute: più boccali è meglio
        if (old === undefined || (r.game === "freccette" ? r.record < old : r.record > old)) rec[r.game] = r.record;
      }
      saveProfile(profile);
    },
    record: (g) => profile.locanda?.record[g],
    wins: (g) => st[GAME_BY_ID[g].stat] ?? 0,
    onClose: () => {
      modal = false;
      checkTrophies();
      saveWorld();
    },
  });
}

/** Il banco del mercatino (dal talk di Rocco): vendi gli oggetti della bisaccia ai passanti. */
function openMarket() {
  if (!world || modal) return;
  saveWorld();
  modal = true;
  freezeInput();
  hud.hideHint();
  const m = (profile.mercato ??= newMarket());
  const away = awaySales(m, profile.tempo, new Rng(randomSeed()));
  profile.coins += away.coins;
  profile.stat.venduteMercato = (profile.stat.venduteMercato ?? 0) + away.sold.length;
  marketDialog(ui, {
    market: () => m,
    inv: () => profile.inv,
    coins: () => profile.coins,
    sold: (_id, price) => {
      profile.coins += price;
      profile.stat.venduteMercato = (profile.stat.venduteMercato ?? 0) + 1;
    },
    save: () => saveProfile(profile),
    away: { coins: away.coins, n: away.sold.length },
    onClose: () => {
      m.visto = profile.tempo;
      modal = false;
      checkTrophies();
      saveWorld();
    },
  });
}

// ───────────────────────── falegname ─────────────────────────

function openCarpenter() {
  if (!world || modal) return;
  saveWorld();
  modal = true;
  freezeInput();
  const casa = () => (profile.casa ??= { visite: 0, mobili: [], posti: {} });
  carpenterDialog(ui, profile, {
    coins: () => profile.coins,
    buy: (f) => {
      const c = casa();
      if (c.mobili.includes(f.id)) return "È già tuo";
      if (f.boss && !profile.bosses.includes(f.boss))
        return "Prima sconfiggi il suo boss";
      if (profile.coins < f.price) return "Non hai abbastanza monete";
      profile.coins -= f.price;
      c.mobili.push(f.id);
      // va subito nel primo posto libero (si sposta da "Sistema in casa")
      const posti = (c.posti ??= {});
      const free = [
        "camera",
        "camino-sx",
        "camino-dx",
        "cucina-est",
        "sala-est-1",
        "sala-est-2",
        "sala-ovest",
        "ingresso-sx-1",
        "ingresso-sx-2",
        "ingresso-dx-1",
        "ingresso-dx-2",
        "centro",
      ].find((s) => !posti[s]);
      if (free) posti[free] = f.id;
      play("forziere");
      saveProfile(profile);
      return null;
    },
    place: (spot, furn) => {
      const posti = (casa().posti ??= {});
      for (const k of Object.keys(posti))
        if (posti[k] === furn) delete posti[k];
      if (furn && FURN_BY_ID[furn]) posti[spot] = furn;
      else delete posti[spot];
      saveProfile(profile);
    },
    onClose: () => {
      modal = false;
      teamChanged();
      checkTrophies();
    },
  });
}

function worldTick(dt: number) {
  if (!world || !run) return;
  // in sella: porte, bauli, pesca e il resto si usano a piedi (prima si scende)
  cavalli().usa(!!nearNpc);
  // storia: luoghi da toccare, visioni, la Cripta, battute della squadra
  if (story.tick(dt)) return;
  const h = world.hero;
  profile.tempo += dt;
  view.dayPhase = dayPhase();
  world.needs.hunger = world.needs.thirst = 100;
  villageTick(dt);
  fishHere = false;
  // i bauli si riempiono di nuovo col tempo: si controlla ogni tanto
  chestT += dt;
  if (chestT > 3) {
    chestT = 0;
    refreshChests(world);
  }
  if (outside && (tower || guestTower)) {
    // nella torre: niente regioni né NPC; si esce dalla pausa o cadendo
    nearNpc = null;
    return;
  }
  if (outside) {
    // dentro casa o in un edificio: niente regioni, NPC o minimappa; si esce anche camminando oltre la porta
    nearNpc = null;
    // solo se qui dentro dei mostri si sono visti: a chi si è unito arrivano un attimo dopo la stanza
    if (insideBld && world.enemiesLeft() > 0) mostriVisti = insideBld.id;
    if (
      insideBld &&
      mostriVisti === insideBld.id &&
      profile.edifici[String(insideBld.id)] === undefined &&
      world.enemiesLeft() === 0
    ) {
      mostriVisti = -1;
      profile.edifici[String(insideBld.id)] = profile.tempo;
      hud.flash(pianoDi(insideBld.id) ? "Il piano è libero!" : `${insideBld.name}: ripulita!`, "ult");
      play("vittoria");
      saveProfile(profile);
    }
    if (h.z > inside.door.y + 0.2) {
      world.input.mz = 0;
      exitHouse();
    }
    return;
  }
  arti.remoto = coop?.role === "guest" ? (tecnica, name, forza) => coop?.link.send({ t: "arte", tecnica, name, forza }) : null;
  arti.passo(world, dt);
  if (coop?.role === "host") p2World()?.daP2(() => artiAmico.passo(p2World()!, dt));
  // la lenza in acqua: il tasto serve solo a lei
  if (lenza().attiva) {
    if (world.input.use) (world.input.use = false), lenza().usa();
    lenza().passo(world, dt);
    nearNpc = null;
    nearPet = null;
    return;
  }
  due().tick(world, dt);
  if (!world || scena.attiva) return;
  vita().tick(world, dt);
  if (!world || scena.attiva) return;
  // da Gigante non si parla e non si tocca niente
  if (due().gigante) {
    nearNpc = nearPet = null;
    fishHere = false;
  } else {
  // parlare ha la precedenza sull'oggetto vicino
  let best: string | null = null;
  let bd = 2.2;
  for (const n of MAP.npcs) {
    // a Gelsomina si parla da davanti al bancone, che sta in mezzo
    const d = Math.hypot(n.x + 0.5 - h.x, n.y + 0.5 - h.z) - (n.id === FESTAIOLO ? 0.9 : 0);
    if (d < bd) ((bd = d), (best = n.id));
  }
  // un oggetto (incudine, pozzo, porta…) più vicino del mercante ha la precedenza
  const np = world.nearProp();
  if (np && Math.hypot(np.x - h.x, np.z - h.z) < bd) best = null;
  // la cosa da toccare per una missione, o un peso più vicino di chi parla, vengono prima
  if (best && missioni().daUsare().some((id) => { const m = missioni().luogo(id); return m && Math.hypot(m.x - h.x, m.z - h.z) < 1.7; })) best = null;
  if (best && vita().vicinoA < bd) best = null;
  nearNpc = h.dead || vita().pieneMani ? null : best;
  if (!nearNpc && world.input.use && !world.nearProp() && vita().usa(world)) {
    world.input.use = false;
    return;
  }
  if (nearNpc && world.input.use) {
    world.input.use = false;
    openTalk(nearNpc);
    return;
  }
  // il proprio compagno vicino: si accarezza (e si apre la sua finestra)
  const myPet = !nearNpc && !h.dead && !world.nearProp() && !vita().atto && !story.nearSpot() ? petNear() : null;
  nearPet = myPet?.pet?.name ?? null;
  // il portone della Torre dell'Infinito
  if (!nearNpc && world.input.use && !world.nearProp() && towerDoorNear()) {
    world.input.use = false;
    openTowerGate();
    return;
  }
  // mondo: scavare sulla croce di una mappa del tesoro (prima della pesca)
  if (!nearNpc && !world.nearProp() && world.input.use && mondo().use()) {
    world.input.use = false;
    return;
  }
  // forgia: picconare una vena di minerale o di cristallo
  if (!nearNpc && !world.nearProp() && world.input.use && forgia().use()) {
    world.input.use = false;
    return;
  }
  // mare: barca, isole, campane
  if (!nearNpc && !world.nearProp() && world.input.use && isole().use()) {
      world.input.use = false;
      return;
    }
  // orto del villaggio: seminare, annaffiare, raccogliere
  if (!nearNpc && !world.nearProp() && world.input.use && paese().use()) {
    world.input.use = false;
    return;
  }
  if (myPet && world.input.use) {
    world.input.use = false;
    petPat(world, myPet);
    patPet(profile);
    profile.stat.carezze = (profile.stat.carezze ?? 0) + 1;
    vita().evento("accarezza");
    play("fischio");
    saveProfile(profile);
    return;
  }
  fishHere =
    !nearNpc &&
    !nearPet &&
    !h.dead &&
    !world.nearProp() &&
    !vita().atto &&
    !mondo().act() &&
    !forgia().act() &&
    !isole().act() &&
    !paese().act() &&
    nearWater(h.x, h.z);
  if (fishHere && world.input.use) {
    world.input.use = false;
    lenza().parti(world);
    return;
  }
  }
  if (!outside) missioni().tick(world, dt);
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
    else ((pendingRegion = r), (pendingT = 0));
  } else pendingRegion = null;
  if (r !== region && (region === null || pendingT >= 0.8)) {
    const first = region === null;
    region = r;
    pendingRegion = null;
    const def = REGIONS[r];
    const recent = clock - (announced.get(r) ?? -99) < 20;
    announced.set(r, clock);
    // dentro un avamposto parla il suo cartello, non quello della regione
    if (!recent && !avampostoAt(MAP, h.x, h.z))
      regionIntro(
        def.name,
        r === "mare"
          ? "Isole e secche, dove la carta è bianca"
          : SOTTOTITOLI[r] ?? (def.enemies.length
          ? `Mostri di livello ${def.tier}${def.tier > profile.fame + 2 ? " · pericoloso!" : ""}`
          : "Zona sicura"),
      );
    if (!first && !recent) play("arrivo");
  }
  arrivoTick();
  avampostoTick(h.x, h.z);
  pickMusic();
  skyTick();
  stonesTick();
  if ((trophyT += 0.2) > 1) {
    trophyT = 0;
    checkTrophies();
    // un pezzo trovato mentre era aperta una finestra (viandante, falegname, cucina…) si mostra appena si chiude
    if (gearQueue.length) showNextGear();
  }
  for (const lm of MAP.landmarks)
    if (Math.hypot(lm.x + 0.5 - h.x, lm.y + 0.5 - h.z) < 3.5)
{
      if (!(profile.posti ??= []).includes(lm.id)) profile.posti.push(lm.id);
      questNews(onVisit(profile, lm.id));
    }
  drawMinimap();
}

/** La targhetta della stagione (null in casa, nelle grotte e nella torre). */

function hudInfo() {
  const q = tracked(profile, profile.track);
  let quest: {
    title: string;
    label: string;
    ready: boolean;
    angle: number | null;
    dist: number;
  } | null = null;
  target = null;
  view.questGoal = null;
  if (q) {
    target = questTarget(q);
    const st = profile.quests[q.id];
    if (target)
      view.questGoal = {
        x: target.x,
        z: target.z,
        ready: st.s === "pronta",
        icon: st.s === "pronta" ? "?" : q.main ? "★" : "◆",
        title: q.title,
      };
    quest = {
      title: q.main ? `★ ${q.title}` : q.title,
      label: progressLabel(q, st),
      ready: st.s === "pronta",
      angle: null,
      dist: 0,
    };
  } else {
    const giver = nextGiver(profile);
    if (giver) {
      target = npcPos(giver);
      if (target)
        view.questGoal = {
          x: target.x,
          z: target.z,
          ready: false,
          icon: "!",
          title: `Parla con ${NPCS[giver].name}`,
        };
      quest = {
        title: "Nuova missione",
        label: `Parla con ${NPCS[giver].name}`,
        ready: false,
        angle: null,
        dist: 0,
      };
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
  const r = REGIONS[region ?? "villaggio"];
  // con un boss già lì la colonna di luce lo coprirebbe
  const g = view.questGoal;
  if (g && world!.units.some((u) => u.defId?.startsWith("boss-") && !u.dead && Math.hypot(u.x - g.x, u.z - g.z) < 9)) view.questGoal = null;
  // nei ricordi la riga della missione la scrive chi racconta
  const riga = dueObj?.riga;
  if (riga) {
    const m = dueObj!.arrivo;
    target = m ?? null;
    view.questGoal = m ? { x: m.x, z: m.z, ready: false, icon: "★", title: riga.title } : null;
    quest = { ...riga, ready: false, angle: null, dist: m ? Math.hypot(m.x - world!.hero.x, m.z - world!.hero.z) : 0 };
  }
  return {
    coins: profile.coins,
    region: tower || guestTower
      ? `Torre · Piano ${(tower ?? guestTower)!.floor}`
      : insideBld
      ? insideBld.name
      : outside
        ? houseOwner === "mia"
          ? "Casa tua"
          : "Casa del tuo amico"
        : (avamposto?.name ?? isole().luogo()?.name ?? r.name),
    tier: tower || guestTower
      ? (tower ?? guestTower)!.floor
      : insideBld
      ? insideBld.tier
      : outside || avamposto || !r.enemies.length
        ? 0
        : (isole().luogo()?.tier ?? (region === "mare" ? 0 : r.tier)),
    fame: profile.fame,
    xp: profile.xp,
    xpNext: profile.fame >= FAME_CAP ? 0 : xpToNext(profile.fame),
    points: profile.points,
    npc: nearNpc ? NPCS[nearNpc].name : (story.nearSpot()?.name ?? null),
    npcVerb: nearNpc && asleepNow.has(nearNpc) ? "Bussa" : undefined,
    useLabel: nearNpc ? undefined : story.nearSpot()?.action,
    pet: nearPet,
    quest,
    sky: outside
      ? ""
      : `${isNight ? "☾" : "☀"} ${clockText(dayPhase())}${WEATHER_ICON[weather] ? ` ${WEATHER_ICON[weather]}` : ""}`,
    season: null,
    fish: fishHere,
    mount: outside ? null : cavalli().hud(),
    forza: !outside && (lenza().attiva || vita().pieneMani),
    act: outside || nearNpc ? null : lenza().attiva ? (lenza().azione ? { label: lenza().azione!, name: "Canna", kind: "pesca" } : null) : vita().atto ? vita().atto : towerDoorNear() ? { label: "Entra", name: "Torre dell’Infinito", kind: "torre" } : (mondo().act() ?? forgia().act() ?? paese().act() ?? isole().act()),
  };
}

function defeated() {
  if (!world) return;
  saveWorld();
  play("sconfitta");
  const box = h(
    "div",
    { class: "modal-back" },
    h(
      "div",
      { class: "modal small result", role: "dialog" },
      h("h2", null, "Barrù è caduto"),
      tower ? h("p", { class: "result-tip" }, `Torre dell’Infinito: sei arrivato al piano ${tower.floor}.`) : null,
      h(
        "p",
        { class: "result-tip" },
        "Qualcuno ti ha riportato a Tollo. Monete, esperienza e missioni restano tue.",
      ),
      h(
        "p",
        { class: "result-tip" },
        REGIONS[region ?? "prati"].tier > profile.fame + 2
          ? "Quella zona è ancora troppo dura: sali di livello con le missioni più vicine."
          : "Usa le abilità e bevi una pozione quando la vita è bassa.",
      ),
      h(
        "button",
        {
          class: "btn primary wide",
          type: "button",
          onclick: () => {
            box.remove();
            if (!world) return;
            if (tower) exitTower(true);
            else if (outside) exitHouse();
            world.restoreTeam(MAP.start.x + 0.5, MAP.start.y + 0.5);
            view.snapCamera(MAP.start.x + 0.5, MAP.start.y + 0.5);
            paused = false;
            saveWorld();
          },
        },
        "Rialzati",
      ),
    ),
  );
  ui.append(box);
}

function pauseMenu() {
  if (!world || paused || modal) return;
  paused = true;
  freezeInput();
  const via = (f: () => void) => () => {
    paused = false;
    f();
  };
  const suono = () => (profile.sound ? "acceso" : "spento");
  const gruppi: { titolo: string; voci: VocePausa[] }[] = [
    {
      titolo: "Barrù",
      voci: [{ icona: "✎", nome: "Taccuino", sotto: "missioni, albero, cataloghi", fai: via(() => apriTaccuino("missioni")) }],
    },
    {
      titolo: "Partita",
      voci: [
        coop
          ? { icona: "⚭", nome: "Lascia", sotto: "si torna da soli", fai: via(() => leaveWorld()) }
          : { icona: "⚭", nome: "In due", sotto: "invita qualcuno", fai: via(() => openCoop()) },
        { icona: "💾", nome: "Salvataggi", sotto: "tre slot", fai: via(() => openSaves()) },
        { icona: "⚙", nome: "Opzioni", sotto: "come si gioca", fai: via(() => openOptions()) },
        {
          icona: "♫",
          nome: "Suono",
          sotto: suono(),
          resta: true,
          fai: () => {
            profile.sound = !profile.sound;
            setSound(profile.sound);
            saveProfile(profile);
            return suono();
          },
        },
      ],
    },
  ];
  const piano = tower ?? guestTower;
  if (piano) gruppi.push({ titolo: "Torre", voci: [{ icona: "♜", nome: "Esci", sotto: `dal piano ${piano.floor}`, fai: via(() => (tower ? exitTower() : exitHouse())) }] });
  pausaDialog(ui, {
    data: `Livello ${profile.fame}`,
    nota: coop ? "In due il mondo va avanti: la tua squadra resta ferma e al riparo finché non riprendi." : undefined,
    gruppi,
    riprendi: via(() => showNextWeapon()),
    campo: () => leaveWorld(),
  });
}

/** Eventi che riguardano solo la squadra di un giocatore (scritte dell'HUD, oggetti, porte). */
const OWN_ONLY = new Set([
  "abilita",
  "caduto",
  "scambio",
  "casa",
  "esci",
  "forziere",
  "arma",
  "raccolto",
  "riposo",
  "mobile",
  "scrigno",
  "edificio",
  "fame",
  "consumo",
  "stanco",
]);

/**
 * Un boss battuto (non i custodi della torre): conta la vittoria e il tempo, e se era una rivincita
 * (grado I o più) lascia lo Scrigno della Rivincita, più ricco a ogni grado. In due ognuno ha il suo.
 */
function bossWin(e: Extract<GameEvent, { k: "uccisione" }>) {
  const rank = e.rank ?? 0;
  const r = recordBossWin(profile, e.defId, e.secs, rank);
  const name = ENEMY_BY_ID[e.defId]?.name ?? "Boss";
  stacco("boss-vinto");
  if (rank > 0) {
    setTimeout(() => {
      hud.flash(`Rivincita vinta: ${name}, ${rankLabel(rank)}!`, "ult");
      play("vittoria");
    }, 900);
    // la chiave cambia a ogni vittoria: lo scrigno non risulta mai "già svuotato"
    // se c'è già una finestra aperta (arma del boss, cucciolo…) lo scrigno aspetta il suo turno
    let tries = 0;
    const chest = () => {
      if ((modal || paused || !world) && tries++ < 60) return void setTimeout(chest, 700);
      openChest(`rivincita:${e.defId}:${r.v}`, (e.tier ?? 5) + 1, `Scrigno della Rivincita · ${rankLabel(rank)}`, true);
    };
    setTimeout(chest, 3400);
  }
  const next = Math.min(RANK_MAX, r.v);
  if (r.newBest && r.best) toast(`Nuovo record contro ${name}: ${fmtTime(r.best)}`, 4, "#ffd166");
  else if (next > rank && !SOLO_STORIA)
    // Barrù: l'avviso arriva mentre crolla, prima del suo berretto (che si apre a caduta finita)
    setTimeout(() => toast(e.defId === ARES ? `${name} tornerà più forte: ${rankLabel(next)}` : `Fra un giorno ${name} tornerà più forte: ${rankLabel(next)}`, 4.5, "#ff8a80"), e.defId === BARRU ? 900 : 4200);
}

/** Barrù si fa sentire: passi da lontano, il richiamo, l'entrata e la caduta (suoni e scritte, anche per l'amico). */
function giantNews(e: Extract<GameEvent, { k: "gigante" }>) {
  if (!world) return;
  const d = Math.hypot(e.x - world.hero.x, e.z - world.hero.z);
  if (e.what === "passo") playGiant("passo", 1 - d / 48);
  else if (e.what === "richiamo") {
    playGiant("richiamo");
    hud.flash("Un richiamo nella nebbia: Barrù è vicino!", "bad");
    if (settings.vibrate) navigator.vibrate?.([60, 80, 60]);
  } else if (e.what === "entrata") {
    playGiant("entrata");
    if (d < 40 && annota(profile, "barru-visto", [], diaryNow())) diaryWritten();
    hitStop = Math.max(hitStop, 0.12);
    if (settings.vibrate) navigator.vibrate?.([80, 40, 120]);
  } else if (e.what === "fase") {
    playGiant("fase");
    hitStop = Math.max(hitStop, 0.1);
  } else if (e.what === "pestone") playGiant("pestone");
  else if (e.what === "caduta") {
    playGiant("caduta");
    if (settings.vibrate) navigator.vibrate?.([60, 60, 60, 60, 200]);
  }
}

/** La carovana in viaggio: partenza, scorta, imboscata, paga e merci (paga e merci sono di chi l'ha scortata). */
function caravanNews(e: Extract<GameEvent, { k: "carovana" }>) {
  if (!world) return;
  const to = REGIONS[e.to]?.name ?? "la prossima pietra";
  const mine = !!e.p2 === (coop?.role === "guest");
  if (e.what === "partenza") {
    hud.flash(`La carovana riparte verso ${to}: scortala!`, "");
    playGiant("carro");
  } else if (e.what === "scorta") {
    if (!mine) return;
    hud.flash(`Scorti la carovana fino a ${to}`, "");
    playGiant("carro");
  } else if (e.what === "assalto") {
    hud.flash("Imboscata alla carovana! Difendi il carro", "bad");
    play("evento");
    if (settings.vibrate) navigator.vibrate?.([40, 40, 80]);
  } else if (e.what === "salvi") {
    toast("«Grazie! Avanti, prima che ne arrivino altri!»", 3);
  } else if (e.what === "paga" && mine) {
    const coins = e.coins ?? 0;
    profile.coins += coins;
    profile.stat.carovane = (profile.stat.carovane ?? 0) + 1;
    saveProfile(profile);
    playGiant("paga");
    hud.flash(`Carovana arrivata a ${to}: +${coins} monete`, "ult");
    world.events.push({ k: "testo", x: world.hero.x, z: world.hero.z, text: `+${coins} monete`, color: "#ffd166" });
    const tier = REGIONS[e.to]?.tier ?? 1;
    const stock = mysteryStock(tier + 1);
    // il mercante apre il carro solo per chi l'ha scortato (aspetta se c'è già una finestra aperta)
    let tries = 0;
    const open = () => {
      if ((modal || paused || !world) && tries++ < 40) return void setTimeout(open, 700);
      if (!world) return;
      caravanShop(to, stock, (e.hp ?? 1) < 0.5);
    };
    setTimeout(open, 1400);
  }
}

/** Le merci rare del carro, per chi l'ha portato sano e salvo alla sosta. */
function caravanShop(to: string, stock: Offer2[], broken: boolean) {
  modal = true;
  freezeInput();
  offerDialog(
    ui,
    "Il carro del mercante",
    broken
      ? `Mezzo carro è rotto, ma quello che è rimasto a ${to} è roba buona. Per te, che mi hai salvato.`
      : `Siamo arrivati a ${to} sani e salvi! Guarda, guarda: queste non le trovi in nessuna bottega.`,
    {
      offers: () => stock,
      coins: () => profile.coins,
      buy: (id) => {
        const o = stock.find((x) => x.id === id);
        if (!o || o.sold) return "Venduto";
        if (profile.coins < o.price) return "Non hai abbastanza monete";
        if (id.startsWith("i:") && !addItem(profile.inv, id.slice(2), 1))
          return "La bisaccia è piena";
        profile.coins -= o.price;
        o.sold = true;
        play("forziere");
        if (id.startsWith("g:"))
          setTimeout(() => grantGear(GEAR_BY_ID[id.slice(2)]), 300);
        saveProfile(profile);
        return null;
      },
      onClose: () => (modal = false),
    },
  );
}

function handleEvents(events: GameEvent[]) {
  if (!world) return;
  if (vitaObj && !outside) for (const e of events) vitaObj.sente(e, world);
  if (coop) {
    // l'amico è davanti a una porta: chi ospita porta dentro tutti e due
    if (coop.role === "host")
      for (const e of events as (GameEvent & { p2?: boolean })[])
        if (e.p2 && e.k === "edificio") {
          const id = e.id;
          setTimeout(() => p2EnterAlone({ bld: id }), 0);
        }
    // lontani nello stesso mondo: qui solo quello che succede dalle nostre parti
    if (coop.role === "host" && world.p2) {
      const miei = eventiMiei(events, world.hero, world.p2.hero, false);
      if (miei !== events) events.splice(0, events.length, ...miei);
    }
    // in due ognuno vede tutti gli effetti, ma le scritte e gli oggetti della squadra solo se sono suoi
    const mineIsP2 = coop.role === "guest";
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i] as GameEvent & { p2?: boolean };
      if (OWN_ONLY.has(e.k) && !!e.p2 !== mineIsP2) events.splice(i, 1);
      // forzieri, bauli e armi arrivati col segno del secondo giocatore sono i suoi; gli edifici li apre chi ospita
      else if (mineIsP2 && (e.k === "raccolto" || e.k === "edificio"))
        events.splice(i, 1);
    }
  }
  view.consume(events);
  // i colpi dell'amico si vedono, ma non fermano né fanno vibrare il nostro schermo
  let fermo = hitStop;
  let altrui = false;
  const vibra = (p: number | number[]) => {
    if (settings.vibrate && !altrui) navigator.vibrate?.(p);
  };
  for (const e of events) {
    if (altrui) hitStop = fermo;
    fermo = hitStop;
    altrui = !!coop && !!(e as { p2?: boolean }).p2 !== (coop.role === "guest");
    if (e.k === "suono") {
      play(e.s);
    } else if (e.k === "colpo") {
      // fermo-immagine solo quando il colpo arriva davvero: più lungo per critici e colpi finali.
      // Un colpo durante un fermo già in corso non lo allunga (sennò la raffica si inchioda).
      if (hitStop <= 0)
        hitStop = e.power === 3 ? 0.09 : e.power === 2 ? 0.065 : 0.045;
    } else if (e.k === "incudine") hitStop = Math.max(hitStop, 0.13);
    else if (e.k === "urto" && e.big) hitStop = Math.max(hitStop, 0.06);
    else if (e.k === "impatto-scudo") hitStop = Math.max(hitStop, 0.07);
    else if (e.k === "rallenta") {
      if (!coop) slowMo = Math.max(slowMo, e.t);
    } else if (e.k === "esecuzione") {
      hitStop = Math.max(hitStop, 0.1);
      vibra([40, 30, 80]);
    } else if (e.k === "parata") {
      hitStop = Math.max(hitStop, e.perfect ? 0.12 : 0.04);
      vibra(e.perfect ? [30, 30, 60] : 20);
    } else if (e.k === "preparazione" && e.ult && !coop) {
      // la prima suprema è una scena; dopo, solo un colpo di vista che non toglie i comandi
      if (daVedere(profile.scene, SUPREMA)) scena.parti(SUPREMA, { fine: () => segnaVista(profile, SUPREMA.id) });
      else occhi.spinta = 1;
    } else if (e.k === "unico-colpo") hitStop = Math.max(hitStop, 0.08);
    else if (
      e.k === "rilascio" &&
      (e.ult || e.pose === "schianto" || e.pose === "ruggito")
    )
      hitStop = Math.max(hitStop, e.ult ? 0.1 : 0.07);
    else if (e.k === "abilita") hud.flash(e.name, e.ult ? "ult" : "");
    else if (e.k === "evoluzione" && e.phase === "lampo") {
      // il lampo dell'evoluzione: un fermo-immagine breve e il nome nuovo
      hitStop = Math.max(hitStop, 0.15);
      const u = world.units.find((x) => x.id === e.id);
      const d = u?.pet ? PET_BY_ID[u.pet.sp] : null;
      if (d) hud.flash(`${e.name} è diventato ${d.evoName}!`, "ult");
      vibra([30, 40, 90]);
    }
    else if (e.k === "gigante") giantNews(e);
    else if (e.k === "carovana") caravanNews(e);
    else if (e.k === "barca") isole().onEvent(e);
    else if (e.k === "caduto")
      hud.flash(`${world.team[e.slot].def.name} è a terra!`, "bad");
    else if (e.k === "uccisione") {
      lite.kills++;
      if (coop?.role === "guest") profile.kills++;
      // i piatti "di gloria" danno più esperienza dai mostri
      const up = grantXp(profile, e.xp * (1 + xpBonus(world.needs.boosts)));
      profile.bestiario[e.defId] = (profile.bestiario[e.defId] ?? 0) + 1;
      if (Math.random() < (e.boss || e.elite ? 1 : 0.2)) vita().trova(gingillo(Math.random, e.boss ? 1 : 0));
      forgia().onKill(e);
      paese().onKill(e);
      if (e.region && fama(profile, e.region) < 40) muta(profile, e.region, 0.5);
      const atNight = isNight && !outside;
      if (atNight) profile.stat.notte = (profile.stat.notte ?? 0) + 1;
      daily({
        kind: "uccisione",
        enemy: e.defId,
        region: e.region,
        night: atNight,
      });
      if (e.boss && guestTower && !tower) {
        const t = guestTower;
        hud.flash(`Custode sconfitto: ${ENEMY_BY_ID[e.defId].name}!`, "ult");
        play("vittoria");
        guardianDown(towerRec(), t.floor);
        toast(`Da ora puoi ripartire dal piano ${t.floor + 1}`, 4, "#ffd166");
        setTimeout(() => openChest(`torre:${t.seed}:${t.floor}:custode`, guardianChestTier(t.floor), "Scrigno del Custode", true), 1600);
      } else if (e.boss && tower) {
        hud.flash(`Custode sconfitto: ${ENEMY_BY_ID[e.defId].name}!`, "ult");
        play("vittoria");
        guardianDown(towerRec(), tower.floor);
        toast(`Da ora puoi ripartire dal piano ${tower.floor + 1}`, 4, "#ffd166");
        setTimeout(() => openChest(`torre:${tower?.seed}:${tower?.floor}:custode`, guardianChestTier(tower?.floor ?? 5), "Scrigno del Custode", true), 1600);
      } else if (e.boss && !profile.bosses.includes(e.defId)) {
        const prima = SOTTO.filter((s) => !chiuso(profile, s.n)).length;
        profile.bosses.push(e.defId);
        const nuovo = SOTTO.filter((s) => !chiuso(profile, s.n));
        if (nuovo.length > prima) {
          const s = nuovo[nuovo.length - 1];
          setTimeout(() => toast(s.n === 1 ? "Al villaggio, nel pozzo dei Fondatori, si è aperta una scala" : `Sotto il villaggio si è aperto un altro piano: ${s.name}`, 6, s.color), 7000);
        }
        setTimeout(() => (hud.flash(`${ENEMY_BY_ID[e.defId].name}: vittoria!`, "ult"), play("vittoria")), durata(MORTE_BOSS) * 1000 + 300);
        const caduto = world.caduto?.defId === e.defId ? world.caduto : null;
        if (caduto && !world.units.includes(caduto)) world.units.push(caduto);
        if (caduto && !world.hero.dead && !coop) scena.parti(MORTE_BOSS, { rivale: caduto, fine: saveWorld });
        // Barrù crolla piano (5 secondi): il suo premio si apre quando è a terra
        const late = durata(MORTE_BOSS) * 1000 + 400;
        const bw = bossWeapon(e.defId);
        if (bw) setTimeout(() => grantWeapon(bw), 1200 + late);
        const bg = bossGear(e.defId);
        if (bg) setTimeout(() => grantGear(bg), 1500 + late);
        story.onBossKilled(e.defId);
      }
      // rivincite: ogni vittoria conta, il boss torna un grado più forte; il tempo migliore resta nel bestiario
      if (e.boss && !tower && !guestTower) bossWin(e);
      const giu = e.elite ? pianoDi(insideBld?.id)?.p : null;
      if (giu && e.ename === giu.guardia?.name && prendiSigillo(profile, giu.n)) {
        hud.flash(`Sigillo ${giu.guardia?.di}!`, "ult");
        play("vittoria");
        const no = chiuso(profile, giu.n + 1);
        toast(no ? `La scala è libera, ma ${SOTTO[giu.n].name} non si apre ancora. ${no}` : `La scala per ${SOTTO[giu.n].name} è aperta`, 5, giu.color);
        saveProfile(profile);
      }
      if (e.elite) profile.stat.elite = (profile.stat.elite ?? 0) + 1;
      // ogni boss lascia il suo cucciolo, una volta sola (anche a chi lo aveva già battuto prima)
      if (e.boss && !tower && !guestTower) {
        const cub = null as ReturnType<typeof giveBossCub>;
        if (cub)
          setTimeout(() => {
            petChanged();
            hud.flash(`Un cucciolo ti segue: ${cub.name}!`, "ult");
            toast(`${PET_BY_ID[cub.sp].name} combatte con te. Lo trovi nel menu dei compagni`, 5, PET_BY_ID[cub.sp].fxColor);
            play("vittoria");
          }, 2600);
      }
      if (!((tower || guestTower) && e.boss)) questNews(onKill(profile, e.defId, e.region));
      applyFame(up);
    } else if (e.k === "forziere") {
      if (tower) towerChest(e.idx);
      else if (!guestTower) lootChest(e.idx);
    }
    // camino, cucina, letto, altari: il messaggio resta a schermo abbastanza da leggerlo
    else if (e.k === "casa") setTimeout(enterHouse, 0);
    else if (e.k === "edificio") setTimeout(() => enterBuilding(e.id), 0);
    else if (e.k === "scrigno")
      setTimeout(() => openChest(e.key, e.tier, e.name, e.rich), 1000);
    else if (e.k === "fame")
      hud.flash(
        e.level === "vuota"
          ? "Stai morendo di fame! Mangia qualcosa"
          : e.level === "secco"
            ? "Stai morendo di sete! Bevi qualcosa"
            : e.level === "sete"
              ? "Hai sete: apri la bisaccia e bevi"
              : "Hai fame: apri la bisaccia e mangia",
        "bad",
      );
    else if (e.k === "mobile")
      setTimeout(() => {
        if (e.what === "armadio") openWardrobe();
        else if (e.what === "baule") openArmory();
        else if (e.what === "libreria") readBook();
        else if (e.what === "mappe") openMap();
        else if (e.what === "diario") openSaves(undefined, true);
        else if (e.what === "forziere") openStash();
        else if (e.what === "cucina") openCook();
        else if (e.what === "pietra") openTravel(e.name);
        else if (e.what === "bacheca") openBoard();
        else if (e.what === "misterioso") openMystery();
        else if (e.what === "carovana") caravanThanks();
        else if (e.what === "albo") openBestiary();
        else if (e.what === "fondatori") openSotto();
        else if (e.what === "discesa" && insideBld) vaiSotto(insideBld.id + 1);
        else if (e.what === "letto") openBed(e.propId);
        else if (e.what === "targa") openTarga(e.name ?? "");
        else if (e.what === "stanza") saveWorld();
        else if (e.what === "freccette") openInnGames();
      }, 0);
    else if (e.k === "esci") setTimeout(exitHouse, 0);
    else if (e.k === "arma") grantWeapon(ARMA_BY_ID[e.id]);
    else if (e.k === "raccolto") {
      questNews(onCollect(profile, e.item));
      if (itemsNeeded(profile, e.item) === 0) world.dropQuestItems(e.item);
    }
  }
  events.length = 0;
}

// ───────────────────────── gioco in due ─────────────────────────

/** La partita in due in corso: chi ospita (il mondo vero) o chi si è unito (il mondo specchio). */
let coop: { role: "host" | "guest"; link: Link } | null = null;
let coopUi: { close: () => void; status: (t: string) => void } | null = null;
let snapT = 0;
let sendT = 0;
let hostEvents: GameEvent[] = [];
/** chi ospita: manda solo i cambiamenti (e ogni tanto tutto); si azzera quando l'amico cambia mondo */
const packer = new SnapPacker();
let lastNet: World | null = null;
/** chi si è unito: gli stati arrivati e non ancora applicati, in ordine (sono cambiamenti: non se ne salta nessuno) */
let snapQ: string[] = [];
/** chi si è unito: dove crede di essere ("o" fuori, "b<id>" edificio, "hg"/"hh" casa) */
let guestLoc = "o";
let lastRx = 0;
let rifaiT = 0;
let guestFlashed = false;
let guestStarted = false;
let wasDown = false;
let pauseSent = false;

/** chi ospita: il prossimo stato parte da capo (cambio di mondo dell'amico, ricollegamento) */
function netReset() {
  packer.reset();
  hostEvents = [];
}

/** chi si è unito: chiede a chi ospita di rimandare tutto (al massimo una volta ogni secondo e mezzo) */
function askResync() {
  if (!coop || coop.role !== "guest") return;
  const now = performance.now();
  if (now - rifaiT < 1500) return;
  rifaiT = now;
  coop.link.send({ t: "rifai" });
}

function mySpecs(): SlotSpec[] {
  return profile.team.map((id) => {
    const o = profile.heroes[id];
    // chi si unisce è Isotta: stessa forza, un'altra persona accanto a Barrù
    const isotta = id === "barru" && coop?.role === "guest";
    return {
      id: isotta ? "isotta" : id,
      level: o.level,
      skin: isotta ? "base" : o.skin,
      skill: o.skill,
      skill2: o.skill2,
      arma: armaKey(profile, o.arma),
      gear: SLOTS.map((k) => o[k]).filter((g): g is string => !!g),
      hideGear: profile.mostraArmatura === false,
      grimoire: [...profile.grimoire],
      fame: profile.fame,
      talents: o.talents,
    };
  });
}

/** Apre il mondo a un amico: `shown` riceve il codice della partita, il risultato annulla l'attesa. */
async function ospita(shown: (code: string) => void, fail: (msg: string) => void): Promise<() => void> {
      const h = await hostGame((link) => {
        coop = { role: "host", link };
        coopAmico = null;
        link.onMsg = (m) => {
          if (m.t === "ciao" && !world && !entrando && !inAttesa.length && (lobby || invito)) return amicoInLobby(m);
          conMondoPronto(m.t === "ciao", () => onHostMsg(m));
        };
        link.onWobble = (lost) => {
          if (lobby) return;
          // l'amico non risponde: la sua squadra resta ferma e al riparo finché torna
          const pw = p2World();
          if (pw?.p2) {
            if (lost) {
              pw.sheltered.add(pw.p2.team);
              // l'ultimo comando arrivato non resta premuto: la barca se ne andrebbe da sola
              const i = pw.p2.input;
              i.mx = i.mz = 0;
              i.attack = i.sprint = i.block = false;
            } else pw.sheltered.delete(pw.p2.team);
          }
          if (lost) {
            scambio().lost();
            paese().lost();
            hud.flash(`${peerName || "L’amico"} ha la rete instabile: lo aspetto…`, "bad");
          } else {
            scambio().connected();
            paese().connected();
            hud.flash(`${peerName || "L’amico"} è di nuovo collegato`, "ult");
            // qualcosa può essersi perso per strada: si rimanda il posto e tutto lo stato
            sendLoc();
          }
        };
        link.onClose = () => {
          world?.removePlayer2();
          outside?.removePlayer2(true);
          if (outside) outside.sheltered.clear();
          dropP2Room();
          coop = null;
          scambio().lost();
          paese().lost();
          if (lobby) return fineLobby(`${peerName} ha lasciato la lobby`);
          hud.flash("L’altro giocatore è uscito dalla partita", "bad");
        };
        coopUi?.status("Collegati! Si parte…");
      }, fail);
      shown(h.code);
      return h.cancel;
    }

/** Prima di andare nel mondo di un altro si esce da torre, casa e grotte del proprio (e si salva). */
function esciDaTutto() {
  if (coop) endCoop();
  if (tower) exitTower();
  if (outside) exitHouse();
  saveWorld();
}

async function unisciti(code: string, fail: (msg: string) => void) {
      try {
        const link = await joinGame(code);
        esciDaTutto();
        coop = { role: "guest", link };
        coopAmico = null;
        guestStarted = false;
        guestFlashed = false;
        snapQ = [];
        link.onMsg = (m) => conMondoPronto(m.t === "benvenuto", () => onGuestMsg(m));
        link.onWobble = (lost) => {
          if (lobby) return;
          if (lost) {
            scambio().lost();
            paese().lost();
            hud.flash("Rete instabile: mi ricollego…", "bad");
          } else {
            scambio().connected();
            paese().connected();
            hud.flash("Di nuovo collegati!", "ult");
            pauseSent = !pauseSent; // al prossimo giro si rimanda se si è in un menu
          }
        };
        link.onClose = () => {
          const was = coop;
          coop = null;
          scambio().lost();
          paese().lost();
          if (lobby) return fineLobby(`${peerName} ha chiuso la lobby`);
          if (was && world) {
            leaveWorld();
            toast("La partita in due è finita: l’ospite è uscito");
          }
        };
        mandaCiao(link);
        coopUi?.status("Collegati! Aspetto il mondo dell’amico…");
      } catch (e) {
        fail((e as Error).message);
      }
    }

// ───────────────────────── lobby ─────────────────────────

/** Collegati ma ancora nel menu: si vede l'eroe dell'altro e, quando chi ospita parte, si entra in due. */
type Ciao = Extract<Msg, { t: "ciao" }>;
let lobby: { ruolo: "host" | "guest"; suo: SlotSpec | null; ciao: Ciao | null; mio: string } | null = null;

const firmaMia = () => JSON.stringify([mySpecs(), myName(), activePetSpec(profile)]);

function mandaCiao(link: Link) {
  link.send({
    t: "ciao",
    team: mySpecs(),
    name: myName(),
    pet: activePetSpec(profile),
    zaino: { potions: profile.potions, hunger: profile.hunger, thirst: profile.thirst },
  });
}

/** l'eroe in uso dell'altro giocatore, vestito e armato come sul suo telefono */
function eroeAmico() {
  const s = lobby?.suo;
  const def = s && typeof s.id === "string" ? HERO_BY_ID[s.id] : undefined;
  if (!s || !def) return null;
  return {
    nome: peerName,
    def,
    skin: typeof s.skin === "string" ? s.skin : "base",
    arma: typeof s.arma === "string" ? s.arma : undefined,
    gear: s.hideGear || !Array.isArray(s.gear) ? [] : s.gear.map((g) => GEAR_BY_ID[g]).filter(Boolean),
  };
}

function mostraLobby() {
  amiciUi?.refresh();
  if (screen === "hub" && !world && !entrando) show("hub");
}

/** Chi ospita: l'amico è arrivato (o ha cambiato eroe) mentre si è nel menu. */
function amicoInLobby(m: Ciao) {
  if (invito) {
    clearTimeout(invito.timer);
    coopAmico = invito.codice;
    invito = null;
  }
  const nuova = !lobby;
  peerName = cleanName(m.name) || "Amico";
  lobby = { ruolo: "host", suo: m.team?.[0] ?? null, ciao: m, mio: firmaMia() };
  coop?.link.send({ t: "lobby", name: myName(), team: mySpecs().slice(0, 1) });
  if (nuova) {
    amiciUi?.close();
    play("arrivo");
  }
  mostraLobby();
}

/** Il mondo di chi ospita è partito: l'amico della lobby entra. */
function partiInsieme() {
  if (lobby?.ruolo !== "host" || !world) return;
  const m = lobby.ciao;
  lobby = null;
  if (m && coop) onHostMsg(m);
}

function fineLobby(testo?: string) {
  lobby = null;
  coopAmico = null;
  if (testo) toast(testo);
  mostraLobby();
}

// eroe, skin, armi o armature cambiate nel menu: l'altro le vede subito
setInterval(() => {
  if (!lobby || !coop || world) return;
  const f = firmaMia();
  if (f === lobby.mio) return;
  lobby.mio = f;
  if (lobby.ruolo === "guest") mandaCiao(coop.link);
  else coop.link.send({ t: "lobby", name: myName(), team: mySpecs().slice(0, 1) });
}, 1000);

// ───────────────────────── amici ─────────────────────────

/** l'amico (codice di 4 cifre) con cui si sta giocando, se è arrivato da un invito */
let coopAmico: string | null = null;
let amiciUi: ReturnType<typeof amiciDialog> | null = null;
/** invito mandato: la partita è aperta e aspetta solo lui */
let invito: { codice: string; annulla: () => void; timer: number } | null = null;
/** a chi ho chiesto di entrare, e quando: se dice di sì si entra senza un'altra domanda */
let chiesto: { codice: string; t: number } | null = null;
const amici = new Amici(caricaRubrica(), {
  presenza: () => {
    const id = (world ? profile.team[world.active] : undefined) ?? profile.team[0] ?? "";
    return {
      nome: myName(),
      eroe: id,
      skin: profile.heroes[id]?.skin ?? "base",
      fama: profile.fame,
      dove: coop ? "indue" : world ? "mondo" : "menu",
      luogo: !world || coop ? "" : tower ? "Torre dell’Infinito" : outside ? (insideBld?.name ?? "in casa") : region ? REGIONS[region].name : "",
    };
  },
  cambia: () => amiciUi?.refresh(),
  evento: (e) => onAmici(e),
});
// chi ha già usato gli Amici torna visibile appena apre il gioco

const nomeAmico = (c: string) => amici.r.lista.find((a) => a.codice === c)?.nome || "L’amico";

function chiudiInvito(avvisa: boolean) {
  if (!invito) return;
  const i = invito;
  invito = null;
  clearTimeout(i.timer);
  i.annulla();
  if (avvisa) amici.di(i.codice, "annulla");
  amiciUi?.refresh();
}

function invitaAmico(codice: string, subito = false) {
  if (coop) return toast("State già giocando in due");
  fixTeam(profile);
  if (!profile.team.length) return toast("Prima trova una squadra nelle buste");
  chiudiInvito(true);
  const mio = (invito = { codice, annulla: () => {}, timer: 0 });
  const male = (msg: string) => {
    if (invito !== mio) return;
    chiudiInvito(false);
    toast(msg);
  };
  mio.timer = window.setTimeout(() => {
    if (invito !== mio) return;
    chiudiInvito(true);
    toast(`${nomeAmico(codice)} non ha risposto`);
  }, 60000);
  void ospita((partita) => {
    if (invito !== mio) return;
    if (!amici.invita(codice, partita, subito)) return male(`${nomeAmico(codice)} non è più online`);
    if (world) toast(subito ? `${nomeAmico(codice)} sta arrivando…` : `Invito mandato a ${nomeAmico(codice)}`);
  }, male)
    .then((annulla) => {
      // annullato mentre la partita si preparava: si chiude subito
      if (invito === mio) mio.annulla = annulla;
      else if (!coop) annulla();
    })
    .catch(() => male("Non riesco ad aprire la partita. Riprova."));
}

function chiediEntrata(codice: string) {
  if (coop) return toast("State già giocando in due");
  if (!amici.di(codice, "chiedi")) return toast(`${nomeAmico(codice)} non è più online`);
  chiesto = { codice, t: Date.now() };
  toast(`Ho chiesto a ${nomeAmico(codice)} di entrare`);
}

function accettaInvito(codice: string, partita: string) {
  fixTeam(profile);
  if (!profile.team.length) return toast("Prima trova una squadra nelle buste");
  chiudiInvito(true);
  amiciUi?.close();
  toast(`Mi collego con ${nomeAmico(codice)}…`);
  void unisciti(partita, (msg) => toast(msg)).then(() => {
    if (coop?.role === "guest") coopAmico = codice;
  });
}

/** domande arrivate mentre c'è una finestra aperta: si mostrano appena si chiude */
let domande: (() => void)[] = [];
setInterval(() => {
  if (domande.length && !document.querySelector(".am-avviso") && (amiciUi || (!finestraAperta() && !modal && !entrando))) domande.shift()!();
}, 400);

function onAmici(e: Evento) {
  const { codice, nome } = e;
  if (e.k === "online") toast(`${nome} è online`);
  else if (e.k === "accettata") toast(`${nome} ha accettato la tua amicizia!`);
  else if (e.k === "rifiutata") toast("La tua richiesta di amicizia non è stata accettata");
  else if (e.k === "richiesta") {
    toast(`${nome} vuole diventare tuo amico: guarda in Amici`);
    if (screen === "hub" && !world) hubScreen(menuRoot, app);
  } else if (e.k === "declinato" || e.k === "impegnato") {
    const perInvito = invito?.codice === codice;
    if (perInvito) chiudiInvito(false);
    if (chiesto?.codice === codice) chiesto = null;
    toast(e.k === "impegnato" ? `${nome} sta già giocando in due` : `${nome} dice: non ora`);
  } else if (e.k === "annullato") {
    domande = [];
    if (avvisoDi === codice) avviso?.via();
  } else if (e.k === "chiede") {
    if (coop || invito) return void amici.di(codice, "occupato");
    const t = Date.now();
    domande.push(() => {
      if (Date.now() - t > 40000) return;
      avvisoDi = codice;
      avviso = avvisoAmici(`${nome} vuole entrare`, { t: "Fai entrare", f: () => invitaAmico(codice, true) }, { t: "Non ora", f: () => void amici.di(codice, "no") });
    });
  } else if (e.k === "invito") {
    if (coop) return void amici.di(codice, "occupato");
    if (chiesto?.codice === codice && Date.now() - chiesto.t < 90000 && e.subito) {
      chiesto = null;
      return accettaInvito(codice, e.partita);
    }
    const t = Date.now();
    domande.push(() => {
      if (Date.now() - t > 55000) return;
      avvisoDi = codice;
      avviso = avvisoAmici(`${nome} ti invita a giocare`, { t: "Entra", f: () => accettaInvito(codice, e.partita) }, { t: "Non ora", f: () => void amici.di(codice, "no") });
    });
  }
}
let avviso: { via(): void } | null = null;
let avvisoDi = "";

function openAmici() {
  if (amiciUi || (world && modal)) return;
  amici.accendi();
  amici.cerca();
  if (world) {
    modal = true;
    freezeInput();
  }
  amiciUi = amiciDialog(ui, amici, {
    nome: profile.nome ?? "",
    setNome: (n) => {
      if (profile.nome === n) return;
      profile.nome = n;
      saveProfile(profile);
    },
    insieme: () => (coop ? coopAmico : null),
    invitato: () => invito?.codice ?? null,
    inLobby: () => !!lobby,
    pieno: () => !!coop,
    invita: (c) => invitaAmico(c),
    chiedi: chiediEntrata,
    annulla: () => chiudiInvito(true),
    toast,
    onClose: () => {
      amiciUi = null;
      if (world) modal = false;
      else if (screen === "hub") hubScreen(menuRoot, app);
    },
  });
}

function openCoop() {
  fixTeam(profile);
  if (!profile.team.length) return toast("Prima trova una squadra nelle buste");
  if (coop) endCoop();
  coopUi = coopDialog(ui, {
    name: profile.nome ?? "",
    setName: (n) => {
      profile.nome = n;
      saveProfile(profile);
    },
    waiting: scambio().sospesi(),
    host: ospita,
    join: unisciti,
  });
}

/** nomi del gioco in due: il mio (scelto all'inizio) e quello dell'altro giocatore */
let peerName = "";
const cleanName = (n: unknown) =>
  typeof n === "string" ? n.replace(/[<>]/g, "").trim().slice(0, 12) : "";
const myName = () => profile.nome || "Giocatore";
/** l'eroe in campo dell'altro giocatore (per i segni su mappa e schermo) */
function partnerHero(): Unit | null {
  if (!coop || !world) return null;
  if (coop.role === "host")
    return world.p2?.hero && !world.p2.hero.dead ? world.p2.hero : null;
  return (
    world.units.find(
      (u) => u.kind === "eroe" && !u.dead && u.pteam && u.pteam !== world!.team,
    ) ?? null
  );
}

function endCoop() {
  if (!coop) return;
  const c = coop;
  coop = null;
  scambio().lost();
  paese().lost();
  c.link.close();
  if (lobby) fineLobby();
  world?.removePlayer2();
  if (outside) {
    outside.removePlayer2(true);
    outside.sheltered.clear();
  }
  dropP2Room();
}

/** Il compagno mandato dall'altro giocatore, controllato (specie nota, nome pulito). */
function petSpecOf(raw: unknown): PetSpec | null {
  const s = raw as Partial<PetSpec> | null | undefined;
  if (!s || typeof s !== "object" || typeof s.sp !== "string" || !PET_BY_ID[s.sp]) return null;
  return {
    sp: s.sp,
    name: cleanPetName(s.name, PET_BY_ID[s.sp].defaultName),
    acc: typeof s.acc === "string" ? s.acc : undefined,
    lvl: typeof s.lvl === "number" && isFinite(s.lvl) ? s.lvl : 1,
    evo: s.evo === true,
  };
}

function onHostMsg(m: Msg) {
  if (m.t === "scambio") return scambio().on(m.d);
  if (m.t === "paese") return paese().on(m.d);
  if (m.t === "storia") return story.onNet(m.d);
  if (m.t === "ciao") {
    coopUi?.close();
    coopUi = null;
    if (!world) startWorld();
    if (!world) return;
    if (invito) {
      clearTimeout(invito.timer);
      coopAmico = invito.codice;
      invito = null;
    }
    amiciUi?.close();
    dropP2Room();
    world.removePlayer2(true);
    // chi ospita è in casa, in una grotta o nella torre: resta dov'è, l'amico arriva nel mondo aperto
    const aperto = outside ?? world;
    aperto.removePlayer2(true);
    aperto.addPlayer2(m.team.map(slotFromSpec));
    if (outside) hideHost(outside);
    // il compagno di chi si unisce: lo fa vivere chi ospita
    if (aperto.p2) {
      spawnPet(aperto, aperto.p2.team, petSpecOf(m.pet));
      // pozioni, fame e sete sono quelle del suo salvataggio
      const n01 = (v: unknown, max: number, def: number) => (typeof v === "number" && isFinite(v) ? Math.max(0, Math.min(max, v)) : def);
      aperto.p2.run.potions = Math.round(n01(m.zaino?.potions, MAX_POTIONS, 2));
      const nd = aperto.needsOf(aperto.p2.team);
      nd.hunger = n01(m.zaino?.hunger, 100, 100);
      nd.thirst = n01(m.zaino?.thirst, 100, 100);
    }
    netReset();
    lastNet = null;
    peerName = cleanName(m.name) || "Giocatore 2";
    coop?.link.send({ t: "benvenuto", name: myName() });
    scambio().lost();
    paese().lost();
    scambio().connected();
    paese().connected();
    annota(profile, "insieme", [peerName], diaryNow());
    hud.flash(`${peerName} è entrato nella partita!`, "ult");
    play("vittoria");
  } else if (m.t === "squadra" && p2World()) {
    p2World()!.refreshTeam2(m.team.map(slotFromSpec));
    const pw = p2World()!;
    if (m.pet !== undefined && pw.p2 && pw.open) spawnPet(pw, pw.p2.team, petSpecOf(m.pet));
  } else if (m.t === "comandi" && p2World()) {
    const i = p2World()!.p2!.input;
    const n = m.i;
    p2World()!.p2!.autoAim = m.mira !== false;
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
    i.use ||= n.use;
    i.dodge ||= !!n.dodge;
    if (typeof n.barca === "string") i.barca = n.barca.slice(0, 60);
    i.sella = n.sella ?? i.sella;
    if (n.swap !== null) i.swap = n.swap;
  } else if (m.t === "arte" && p2World()) {
    const w = p2World()!;
    w.daP2(() => artiAmico.perAmico(w, String(m.tecnica), String(m.name), Number(m.forza)));
  } else if (m.t === "duello") {
    const w = p2World();
    const why = w && w === world ? w.startDuel() : "Per il duello dovete essere nello stesso posto";
    if (why) coop?.link.send({ t: "avviso", text: why });
    else hud.flash(`${peerName} ti sfida a duello!`, "ult");
  } else if (m.t === "viaggio" && p2World()) {
    p2World()!.teleportP2(Number(m.x) || 0, Number(m.z) || 0);
  } else if (m.t === "usa" && p2World()) {
    p2World()!.useItemP2(m.id);
  } else if (m.t === "pozioni" && p2World()) {
    // l'amico ha trovato, comprato o usato pozioni sul suo telefono: ognuno ha le sue
    const z = p2World()!.p2!.run;
    z.potions = Math.max(0, Math.min(MAX_POTIONS, z.potions + (m.n | 0)));
  } else if (m.t === "cura" && p2World()) {
    p2World()!.curaP2();
  } else if (m.t === "sali") {
    p2ClimbTower(m.floor | 0);
  } else if (m.t === "pausa" && p2World()) {
    // l'amico è in un menu: il mondo va avanti, la sua squadra resta ferma e al riparo
    const pw = p2World()!;
    const p2 = pw.p2!;
    if (m.on) {
      pw.sheltered.add(p2.team);
      const i = p2.input;
      i.mx = i.mz = 0;
      i.attack =
        i.attackTap =
        i.skill =
        i.skill2 =
        i.ult =
        i.use =
        i.potion =
        i.sprint =
        i.block =
          false;
      i.swap = null;
    } else pw.sheltered.delete(p2.team);
  } else if (m.t === "casa") {
    // l'amico alla porta di casa: raggiunge chi ospita se è in casa, sennò entra da solo nella sua
    if (!p2Room && openWorld()?.p2) {
      const posti = m.posti && typeof m.posti === "object" ? m.posti : {};
      p2EnterAlone({ posti });
    }
  } else if (m.t === "sotto") {
    // l'amico scende nei sotterranei dal pozzo, o di un piano da dov'è: chi ospita resta dov'è
    const s = pianoDi(m.bld);
    if (!s) return;
    const da = p2Room ? p2Room.bld : world?.p2 && outside ? insideBld : null;
    const qui = pianoDi(da?.id);
    if (qui ? m.bld !== da!.id + 1 : da || p2Room) return;
    if (p2Room) p2LeaveRoom();
    else if (world?.p2 && outside) p2LeaveInside();
    p2EnterAlone({ bld: m.bld, pieno: !!m.pieno });
  } else if (m.t === "esci") {
    // l'amico esce da solo: chi ospita resta dov'è
    if (p2Room) p2LeaveRoom();
    else if (world?.p2 && outside) p2LeaveInside();
    // è già fuori (messaggio arrivato tardi): gli si ricorda dov'è
    else sendLoc();
  } else if (m.t === "rifai") {
    sendLoc();
  }
}

/** L'ospite manda lo stato del mondo all'altro giocatore 20 volte al secondo. */
function hostTick(dt: number) {
  const net = p2World();
  if (!coop || !net || !world) return;
  const split = net !== world;
  // l'amico è passato in un altro mondo: si riparte con uno stato intero
  if (net !== lastNet) {
    lastNet = net;
    netReset();
  }
  // lontani nello stesso mondo: all'amico solo quello che succede dalle sue parti
  const suoi = split ? net.events : eventiMiei(net.events, net.p2!.hero, net.hero, true);
  for (const e of suoi) hostEvents.push(e);
  if (split) splitEvents(net);
  p2TowerTick(dt);
  // è appena passato a un altro mondo: lo stato nuovo parte dal prossimo giro
  if (!net.p2) return;
  // l'amico da solo ha ripulito un edificio
  const rb = p2Room?.bld;
  if (rb && profile.edifici[String(rb.id)] === undefined && p2Room!.w.enemiesLeft() === 0) {
    profile.edifici[String(rb.id)] = profile.tempo;
    saveProfile(profile);
  }
  snapT += dt;
  if (snapT < 0.05) return;
  snapT = 0;
  // le monete dell'amico sono solo le sue: quello che guadagna o spende chi ospita non lo tocca
  const gained = Math.floor(net.p2.coins);
  // separati: l'eroe di chi ospita (rimasto sulla soglia) non si vede
  // rete lenta: questo stato si salta (gli effetti restano in coda per il prossimo)
  if (coop.link.busy) {
    if (hostEvents.length > 300) hostEvents.splice(0, hostEvents.length - 300);
    return;
  }
  const s = packer.pack(
    net,
    hostEvents,
    gained,
    { tempo: Math.round(profile.tempo * 10) / 10, weather },
    split,
    p2Loc(),
  );
  hostEvents = [];
  // non è partito: il prossimo sarà intero (le monete si riprovano)
  if (s && !coop.link.send({ t: "stato", s })) packer.reset();
  else net.p2.coins -= gained;
}

function onGuestMsg(m: Msg) {
  if (m.t === "lobby") {
    // chi ospita è nel menu: ci si ritrova lì, con i personaggi uno accanto all'altro
    peerName = cleanName(m.name) || "Amico";
    const nuova = !lobby;
    lobby = { ruolo: "guest", suo: m.team?.[0] ?? null, ciao: null, mio: lobby?.mio ?? firmaMia() };
    coopUi?.close();
    coopUi = null;
    if (world) leaveWorld(true);
    else mostraLobby();
    if (nuova) play("arrivo");
  } else if (m.t === "parte") {
    // si carica nello stesso momento: quando il mondo dell'amico è pronto si entra subito
    if (!world && !view.pronta(MAP)) void entra(() => {});
  } else if (m.t === "benvenuto") {
    lobby = null;
    peerName = cleanName(m.name) || "Giocatore 1";
    coopUi?.close();
    coopUi = null;
    startGuestWorld();
    scambio().lost();
    paese().lost();
    scambio().connected();
    paese().connected();
    togetherNote = true;
  } else if (m.t === "stato") {
    lastRx = performance.now();
    if (!world) return;
    snapQ.push(m.s);
    // telefono rimasto indietro (scheda in pausa): si butta tutto e si chiede uno stato intero
    if (snapQ.length > 90) {
      snapQ = [];
      askResync();
    }
  } else if (m.t === "dentro") {
    if (!world) return;
    const loc =
      m.bld !== undefined ? `b${m.bld}` : m.owner === "guest" ? "hg" : "hh";
    // già lì (rimandato dopo un ricollegamento): basta lo stato nuovo
    if (loc === guestLoc && outside) {
      snapQ = [];
      return;
    }
    if (m.bld !== undefined) guestEnterBuilding(m.bld, !!m.enemies);
    else
      guestEnterHouse(
        m.owner === "guest" ? salaInPosti(profile) : (m.posti ?? {}),
        m.owner,
      );
  } else if (m.t === "torre") {
    if (!world) return;
    const loc = `t${m.floor | 0}:${m.seed >>> 0}`;
    if (loc === guestLoc && outside) {
      snapQ = [];
      return;
    }
    guestEnterTower(m.floor | 0, m.seed >>> 0, m.su === true);
  } else if (m.t === "fuori") {
    if (outside) guestLeaveHouse();
    snapQ = [];
  } else if (m.t === "avviso") toast(m.text);
  else if (m.t === "storia") story.onNet(m.d);
  else if (m.t === "scambio") scambio().on(m.d);
  else if (m.t === "paese") paese().on(m.d);
}

/** Il secondo giocatore entra: stessa mappa e la sua squadra, ma il mondo glielo manda l'ospite. */
function startGuestWorld() {
  // se era in casa da solo, esce prima (il mondo specchio parte dalla mappa aperta)
  if (outside) guestLeaveHouse();
  pauseSent = false;
  houseOwner = "mia";
  if (world) {
    saveWorld();
    hud.detach();
  }
  fixTeam(profile);
  goLandscape();
  run = newRunState();
  run.potions = potViste = Math.max(0, Math.min(MAX_POTIONS, Math.round(profile.potions)));
  world = new World(MAP, teamSlots(), randomSeed(), run, {
    bossesDown: lairsDown(),
    chestsLooted: profile.chests,
    needs: newNeeds(profile.hunger, profile.thirst),
  });
  world.autoAim = settings.autoTarget;
  world.units = world.units.filter((u) => u.kind === "eroe");
  screen = "gioco";
  menuRoot.hidden = true;
  view.setOverworld(MAP);
  story.refreshVillage();
  hud.attach(world);
  resetCalendar();
  playMusic(regionOf(MAP, world.hero.x, world.hero.z));
  paused = false;
  modal = false;
  region = null;
  guestStarted = false;
  snapQ = [];
  guestLoc = "o";
  lastRx = performance.now();
  wasDown = false;
  wevent = null;
  hostTempo = null;
  hostWeather = null;
  weatherReg = null;
  refreshMarks();
}

/** Il secondo giocatore usa un oggetto a pagamento (incudine, pozzo): paga dal SUO borsello. */
function guestPays(): boolean {
  if (!world) return false;
  const p = world.nearProp();
  if (!p || p.used || !p.cost || p.cost <= 0) return true;
  if (profile.coins < p.cost) {
    world.events.push({
      k: "oggetto",
      id: p.id,
      kind: p.kind,
      text: `Servono ${p.cost} monete`,
      color: "#ffd166",
      x: p.x,
      z: p.z,
    });
    play("tap");
    return false;
  }
  profile.coins -= p.cost;
  saveProfile(profile);
  return true;
}

/** Chi si è unito: lo stato dice che l'amico ci vuole altrove (un messaggio perso o arrivato tardi). */
function guestFixLoc(loc: string): boolean {
  if (loc === "o") {
    if (outside) guestLeaveHouse();
    return true;
  }
  if (loc === "hg") {
    guestEnterHouse(salaInPosti(profile), "guest");
    return true;
  }
  const t = /^t(\d+):(\d+)$/.exec(loc);
  if (t) {
    guestEnterTower(Number(t[1]), Number(t[2]));
    return true;
  }
  const m = /^b(\d+)$/.exec(loc);
  if (m && bldById(Number(m[1]))) {
    guestEnterBuilding(Number(m[1]), true);
    return true;
  }
  // casa dell'amico: serve la sua disposizione dei mobili, la si chiede
  return false;
}

/** Chi si è unito applica uno stato ricevuto; false se andava buttato. */
function guestApply(raw: string): boolean {
  if (!world) return false;
  let s: Snapshot;
  try {
    s = JSON.parse(raw) as Snapshot;
  } catch {
    askResync();
    return false;
  }
  if (s.loc && s.loc !== guestLoc) {
    if (!guestFixLoc(s.loc) || s.loc !== guestLoc) {
      askResync();
      return false;
    }
    // mondo nuovo: servono le unità intere
    if (!s.key) askResync();
  }
  mandaPozioni();
  const r = applySnap(world, s);
  potViste = run!.potions;
  if (r.missing) askResync();
  if (s.sky) {
    hostTempo = s.sky.tempo;
    hostTempoAt = performance.now();
    hostWeather = s.sky.weather as WeatherKind;
  }
  for (const e of s.events) world.events.push(e);
  if (s.coins > 0) profile.coins += s.coins;
  // i forzieri delle armi: aperti o chiusi secondo il NOSTRO salvataggio (ognuno ha il suo premio)
  for (const p of world.pickups)
    if (p.kind === "forziere" && p.idx !== undefined)
      p.open = profile.chests.includes(p.idx);
  if (togetherNote && hostTempo != null) {
    // adesso si sa che giorno è nel mondo dell'amico
    togetherNote = false;
    annota(profile, "insieme", [peerName], diaryNow());
  }
  if (!guestStarted) {
    guestStarted = true;
    view.snapCamera(world.hero.x, world.hero.z);
    if (!guestFlashed) hud.flash("Sei nel mondo del tuo amico!", "ult");
    guestFlashed = true;
  }
  const down = s.respawn > 0;
  if (down && !wasDown)
    hud.flash(
      "La tua squadra è a terra: ti rialzi tra pochi secondi",
      "bad",
    );
  wasDown = down;
  return true;
}

/** pozioni come le ha chi ospita all'ultimo stato: se qui ne sono comparse o sparite, glielo si dice */
let potViste = 0;
function mandaPozioni() {
  if (!run || run.potions === potViste) return;
  coop?.link.send({ t: "pozioni", n: run.potions - potViste });
  potViste = run.potions;
}

/** Curati da qualcuno (Mirta, la locanda): se siamo ospiti lo si fa sapere a chi muove il mondo. */
function curaMia() {
  if (coop?.role === "guest") coop.link.send({ t: "cura" });
  else world?.restoreTeam();
}

/** I due giocatori sono nello stesso posto e a portata di vista. */
function vicini(): boolean {
  const a = world?.hero;
  const b = partnerHero();
  return !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) <= INSIEME;
}

function guestTick(dt: number) {
  if (!world || !coop) return;
  const prima = { w: world, x: world.hero.x, z: world.hero.z };
  if (snapQ.length) {
    // tutti gli stati arrivati, in ordine: sono cambiamenti, saltarne uno lascerebbe buchi
    const q = snapQ;
    snapQ = [];
    for (const raw of q) {
      try {
        guestApply(raw);
      } catch (e) {
        // uno stato storto non blocca il gioco: si chiede di ricominciare da uno intero
        console.warn("stato del mondo non applicato", e);
        askResync();
      }
    }
  } else if (
    performance.now() - lastRx > 3000 &&
    coop.link.open &&
    !paused &&
    !modal
  ) {
    // niente stato da un po' (ma il collegamento c'è): ci si fa rimandare posto e mondo
    askResync();
  }
  smoothMirror(world, dt);
  // un salto lungo (pietra del viaggio, risveglio): la camera ci va subito, senza attraversare la mappa
  if (prima.w === world && Math.hypot(world.hero.x - prima.x, world.hero.z - prima.z) > 9) {
    view.snapCamera(world.hero.x, world.hero.z);
    region = null;
  }
  // i bauli di chi si è unito: aperti o chiusi secondo il suo salvataggio, non quello di chi ospita
  chestT += dt;
  if (chestT > 1) {
    chestT = 0;
    refreshChests(world);
  }
  // in un menu: chi ospita tiene ferma e al riparo la nostra squadra, il mondo va avanti
  const busy = paused || modal;
  if (busy !== pauseSent) {
    pauseSent = busy;
    coop.link.send({ t: "pausa", on: busy });
  }
  sendT += dt;
  if (sendT >= 1 / 30 && !paused && !modal) {
    sendT = 0;
    const i = world.input;
    if (i.use && !guestPays()) i.use = false;
    coop.link.send({ t: "comandi", i: { ...i }, mira: settings.autoTarget });
    // i tasti premuti una volta sono partiti: non si ripetono
    i.attackTap = i.skill = i.skill2 = i.ult = i.potion = i.use = i.dodge = false;
    delete i.barca;
    i.swap = null;
    i.sella = undefined;
  }
}

// ───────────────────────── mondo: panchine, segreti, tesori, duelli ─────────────────────────

let mondoObj: Mondo | null = null;
function mondo(): Mondo {
  return (mondoObj ??= new Mondo({
    map: MAP,
    profile,
    view,
    ui,
    world: () => world,
    busy: () => modal || paused || !!outside,
    setModal: (on) => (modal = on),
    guest: () => coop?.role === "guest",
    night: () => isNight,
    weather: () => weather,
    toast,
    flash: (t, c) => hud.flash(t, c),
    play: (s) => play(s as Parameters<typeof play>[0]),
    save: () => saveWorld(),
    grantWeapon: (id) => grantWeapon(ARMA_BY_ID[id]),
    grantGear: (id) => grantGear(GEAR_BY_ID[id]),
    addItem: (id, n) => addItem(profile.inv, id, n),
    addCoins: (n) => {
      if (coop?.role === "guest" || !world) profile.coins += n;
      else world.coins += n;
    },
    freezeInput,
  }));
}

// ───────────────────────── forgia: vene, materiali e la finestra di Gualtiero ─────────────────────────

let forgiaObj: Forgia | null = null;
function forgia(): Forgia {
  return (forgiaObj ??= new Forgia({
    map: MAP,
    profile,
    view,
    ui,
    world: () => world,
    busy: () => modal || paused || !!outside,
    setModal: (on) => (modal = on),
    guest: () => coop?.role === "guest",
    save: () => saveWorld(),
    toast,
    freezeInput: () => {
      freezeInput();
      hud.hideHint();
    },
    holder: (id) => {
      const h = Object.keys(profile.heroes).find((k) => profile.heroes[k].arma === id);
      return h ? heroById(h).name : null;
    },
    teamChanged: () => teamChanged(),
    noDrops: () => mondo().dueling,
  }));
}

// ───────────────────────── paese: orto condiviso e taglie ─────────────────────────

let paeseObj: Paese | null = null;
function paese(): Paese {
  return (paeseObj ??= new Paese({
    map: MAP,
    profile,
    view,
    ui,
    world: () => world,
    open: () => (world ? openWorld() : null),
    now: () => worldTempo(),
    today: () => today(),
    busy: () => modal || paused || !!outside,
    setModal: (on) => (modal = on),
    freezeInput: () => {
      freezeInput();
      hud.hideHint();
    },
    guest: () => coop?.role === "guest",
    linked: () => !!coop?.link.open && (coop.role === "guest" ? hostTempo != null : !!p2World()),
    send: (d) => !!coop?.link.open && coop.link.send({ t: "paese", d }),
    rain: () => (weather === "pioggia" || weather === "temporale") && region === "villaggio" && !outside,
    save: () => saveWorld(),
    store: () => saveProfile(profile),
    own: () => {},
    toast,
    flash: (t, c) => hud.flash(t, c),
    ensureDaily: () => (profile.daily = ensureDaily(profile.daily, today(), profile.fame)),
    play: (x) => play(x),
  }));
}

// ───────────────────────── scambi fra i due giocatori ─────────────────────────

/** chi si è unito: la pagina «in viaggio con…» aspetta la data del mondo dell'amico */
let togetherNote = false;
let isoleObj: Isole | null = null;
/** Mare, barca e isole (src/isole.ts). */
function isole(): Isole {
  if (isoleObj) return isoleObj;
  // nella valle non c'è il mare: barca e isole stanno ferme
  if (!MAP.mare) {
    const fermo = { dove: (u: { x: number; z: number }) => ({ x: u.x, z: u.z }), mapMarks: () => [], nascosto: () => false, luogo: () => null, act: () => null, use: () => false, tick: () => {}, onEvent: () => {}, parla: () => {} };
    return (isoleObj = fermo as unknown as Isole);
  }
  isoleObj = new Isole({
    map: MAP,
    profile,
    view,
    ui,
    world: () => world,
    busy: () => modal || paused || !!outside,
    setModal: (on) => (modal = on),
    guest: () => coop?.role === "guest",
    peer: () => (coop ? peerName || "L’amico" : null),
    giorno: () => Math.floor(worldTempo() / DAY_SECS),
    save: () => saveWorld(),
    toast,
    flash: (t, c) => hud.flash(t, c),
    intro: regionIntro,
    freezeInput: () => {
      freezeInput();
      hud.hideHint();
    },
    addCoins: (n) => {
      if (coop?.role === "guest" || !world) profile.coins += n;
      else world.coins += n;
    },
    addItem: (id, n) => addItem(profile.inv, id, n),
    grantWeapon: (id) => grantWeapon(ARMA_BY_ID[id]),
    grantGear: (id) => grantGear(GEAR_BY_ID[id]),
    fish: (id) => startFishing(id),
    eventi: () => world && handleEvents(world.events),
    teleport: (x, z) => {
      if (!world) return;
      if (coop?.role === "guest") coop.link.send({ t: "viaggio", x, z });
      else {
        const at = world.spotNear(x, z, 0.45);
        world.rejoin(world.active, at.x, at.z, Math.PI);
      }
      view.snapCamera(x, z);
      region = null;
    },
    carta: () => {
      isoleObj!.colora(mapPx, mapFull);
      miniBlit.key = "";
      cartaPx = null;
    },
  });
  isoleObj.colora(mapPx, mapFull);
  return isoleObj;
}

let scambioObj: Scambio | null = null;
function scambio(): Scambio {
  return (scambioObj ??= new Scambio({
    profile,
    ui,
    send: (d) => !!coop?.link.open && coop.link.send({ t: "scambio", d }),
    linked: () => !!coop && !!world,
    host: () => coop?.role === "host",
    peer: () => peerName || "L’amico",
    cant: () =>
      !world || !run
        ? "Prima entrate nel mondo"
        : modal || paused
          ? "Hai già una finestra aperta"
          : world.hero.dead
            ? "Prima rimettiti in piedi"
            : mondo().dueling
              ? "Non durante un duello"
              : null,
    setModal: (on) => (modal = on),
    freezeInput: () => {
      freezeInput();
      hud.hideHint();
    },
    flush: () => saveWorld(),
    coins: () => {},
    toast,
    done: (peer, dato, ricevuto) => {
      const c = diaryNow();
      if (annota(profile, "scambio", [peer, giorno(c.t)], c, [dato, ricevuto])) diaryWritten();
    },
  }));
}

// ───────────────────────── cavalcature e stalla ─────────────────────────

let cavalliObj: Cavalli | null = null;
function cavalli(): Cavalli {
  return (cavalliObj ??= new Cavalli({
    map: MAP,
    profile,
    view,
    ui,
    world: () => world,
    busy: () => modal || paused || !!outside,
    setModal: (on) => (modal = on),
    save: () => saveWorld(),
    toast,
    hint: (t, s) => hud.showHint(t, s),
    freezeInput: () => {
      freezeInput();
      hud.hideHint();
    },
  }));
}

// ───────────────────────── ciclo ─────────────────────────

let lastT = performance.now();
const debug = { slowmo: 1 };
let acc = 0;
let hitStop = 0;
/** rallentatore dopo parate e schivate perfette ed esecuzioni (solo da soli: in due il tempo è di tutti) */
let slowMo = 0;
const STEP = PASSO;
const fluido = new Fluido();
// in due il mondo dell'amico non si ferma mai (anche se è separato da quello di chi ospita)
const hostCoop = () => coop?.role === "host" && !!p2World();
let loopErr = 0;
let disegnato = false;
function loop(now: number) {
  // il prossimo giro si prenota subito: un errore in un giro non deve bloccare il gioco per sempre
  requestAnimationFrame(loop);
  disegnato = false;
  try {
    frame(now);
  } catch (e) {
    if (now - loopErr > 2000) {
      loopErr = now;
      console.error("errore nel ciclo del gioco", e);
    }
    // l'errore era nelle regole, prima del disegno: l'immagine va avanti lo stesso
    if (!disegnato && !(entrando && !world)) riparo("riserva", () => view.frame(0, world, 1));
    // chi si è unito si fa rimandare lo stato intero (spesso l'errore viene da uno stato a metà)
    if (coop?.role === "guest") {
      snapQ = [];
      askResync();
    }
  } finally {
    fluido.rimetti();
  }
}
function frame(now: number) {
  // `slowmo` serve solo ai test nel browser per guardare un colpo al rallentatore
  const dt = pulisci(Math.min(0.1, Math.max(0, (now - lastT) / 1000))) * debug.slowmo;
  lastT = now;
  const live = !!world && !paused && !modal;
  if (world && run && live) {
    const info = hudInfo();
    hud.update(dt, world, info);
    if (!outside || info.quest) cruscotto.aggiorna(dt, world, profile, info.quest, outside ? null : target);
    segni.aggiorna(dt);
    worldTick(dt);
  } else if (world && run && hostCoop()) profile.tempo += dt; // chi ospita è in un menu: per l'amico il tempo passa lo stesso
  if (world && run && coop?.role === "guest") {
    // il secondo giocatore non fa girare il mondo: lo riceve dall'ospite e manda i suoi comandi
    guestTick(dt);
    if (hitStop > 0) hitStop -= dt;
    handleEvents(world.events);
  } else if (world && run && ((!paused && !modal) || hostCoop())) {
    // in due il mondo non si ferma mai: chi è in un menu resta fermo e al riparo
    if (paused || modal) {
      freezeInput();
      world.input.sprint = world.input.block = false;
      world.sheltered.add(world.team);
    } else world.sheltered.delete(world.team);
    // in due il mondo non si ferma mai ai colpi: il fermo-immagine è solo nelle animazioni di chi colpisce
    if (hostCoop()) {
      if (hitStop > 0) hitStop -= dt;
      acc += dt;
    } else if (hitStop > 0) hitStop -= dt;
    else if (slowMo > 0) {
      slowMo -= dt;
      // entra e esce morbido: più lento a metà
      acc += dt * 0.35;
    } else acc += dt * occhi.tempo;
    occhi.guarda(world, dt);
    let n = 0;
    const split = splitWorld();
    while (acc >= STEP - 1e-6 && n < 6) {
      // prima dell'ultimo passo si segna dove sta tutto: il disegno scorre fra i due punti
      if (acc < STEP * 2 - 1e-6) {
        const { x, z } = world.hero;
        fluido.segna(world.units.filter((u) => Math.abs(u.x - x) + Math.abs(u.z - z) < 45), world.projectiles);
      }
      world.step(STEP);
      split?.step(STEP);
      acc -= STEP;
      n++;
    }
    if (n === 6) acc = 0;
    if (coop?.role === "host") hostTick(dt);
    handleEvents(world.events);
    towerTick(dt);
    if (world.state === "sconfitta") {
      world.state = "gioco";
      paused = true;
      setTimeout(() => defeated(), 1100);
    }
  } else {
    acc = 0;
    if (world && coop?.role === "host") hostTick(dt);
  }
  if (world && run) mondo().tick(live || coop ? dt : 0);
  if (world && run) forgia().tick(live || coop ? dt : 0);
  // (le scene del mare vanno avanti anche a finestra aperta)
  if (world && run && !paused) isole().tick(dt);
  if (world && run) paese().tick(live || coop ? dt : 0);
  if (coop) scambio().tick();
  if (world && run) diaryTick(dt);
  if (world && run) cavalli().tick(live || coop ? dt : 0);
  // dal menu si prepara già il mondo, poco per fotogramma (mai durante l'apertura di una busta)
  if (!world && !entrando && screen === "hub" && !modal && now > menuDa + 500 && !document.querySelector(".opening")) view.prepara(MAP, Math.max(5, Math.min(32, dt * 350)));
  // sotto la schermata di caricamento il menu non si vede: niente disegno, tutto il tempo al mondo
  if (entrando && !world) return;
  view.sparsi.visible = !outside;
  fluido.mostra(world && coop?.role !== "guest" ? Math.max(0, Math.min(1, acc / STEP)) : 1);
  if (world && run) {
    if (occhi.volto && !modal) occhi.volto = null;
    if (!scena.attiva) occhi.segui(world.hero, dt, view.calm);
    scena.passo(dt);
  }
  disegnato = true;
  view.frame(live || coop || story.cine ? dt * scena.tempo : scena.attiva ? dt * scena.tempo : 0, world, hitStop > 0 ? 0.06 : 1);
  // Pippo, la calopsite della locanda, fischietta: si sente solo da vicino
  if (view.takePippoWhistle()) play("fischio");
  if (world) {
    const hz = world.hero;
    const live2 = !modal && !paused;
    const mate = coop ? partnerHero() : null;
    // in due: il nome di ciascuno sopra il proprio eroe, e l'altro giocatore segnato sul bordo se è lontano
    const myTag =
      coop && !hz.dead
        ? view.screenAt(isole().dove(hz).x, 2.25 * (hz.scale || 1) + view.cavalli.alto(hz.id) * 0.8, isole().dove(hz).z)
        : null;
    let mateTag: { x: number; y: number } | null = null;
    let matePin: { x: number; y: number; ang: number; img: string } | null =
      null;
    if (mate) {
      const md = isole().dove(mate);
      mateTag = view.screenAt(md.x, 2.25 * (mate.scale || 1) + view.cavalli.alto(mate.id) * 0.8, md.z);
      if (!mateTag) {
        const e = view.edgeAt(hz.x, hz.z, mate.x, mate.z);
        const sl = mate.pteam?.[mate.slot];
        matePin = { ...e, img: sl ? portrait(sl.def.id, sl.skin) : "" };
      }
    }
    hud.placeCoop(
      live2 ? myTag : null,
      myName(),
      live2 ? mateTag : null,
      peerName || "Compagno",
      live2 ? matePin : null,
    );
    const alertAt = view.screenAt(hz.x, 2.35 * (hz.scale || 1) + view.cavalli.alto(hz.id) * 0.8, hz.z);
    if (alertAt && myTag) alertAt.y -= 14;
    hud.placeNeedAlert(
      alertAt,
      world.needs.hunger,
      world.needs.thirst,
      live2 && hz.hp > 0,
    );
  } else {
    hud.placeNeedAlert(null, 100, 100, false);
    hud.placeCoop(null, "", null, "", null);
  }
}

// dopo lo schermo intero, la rotazione o la comparsa delle barre del telefono la misura arriva in ritardo:
// si ridimensiona subito e di nuovo poco dopo
const fitScreen = () => {
  view.resize();
  setTimeout(() => view.resize(), 250);
  setTimeout(() => view.resize(), 800);
};
window.addEventListener("resize", fitScreen);
window.addEventListener("orientationchange", fitScreen);
document.addEventListener("fullscreenchange", fitScreen);
window.visualViewport?.addEventListener("resize", fitScreen);
window.addEventListener("pointerdown", unlockAudio, { capture: true });
window.addEventListener("keydown", unlockAudio, { capture: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && world) {
    saveWorld();
    if (!modal) pauseMenu();
  }
  suspendAudio(document.hidden);
  // di nuovo in primo piano: si riguarda chi c'è fra gli amici
});

// la bozza parte già con una squadra: si entra subito nel villaggio
primaSquadra(profile);
applySettings();
show("hub");
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    finisceApertura();
    menuDa = performance.now();
  }),
);
try {
  if (sessionStorage.getItem("barru-caricata")) {
    sessionStorage.removeItem("barru-caricata");
    toast("Partita caricata", 3);
  }
  if (sessionStorage.getItem("barru-riaperta")) {
    sessionStorage.removeItem("barru-riaperta");
    toast("La grafica si era fermata: ho salvato e riaperto il gioco", 5);
  }
} catch {
  /* niente */
}
requestAnimationFrame(loop);


// ───────── la grafica persa ─────────
// Se il telefono finisce la memoria grafica l'immagine si ferma per sempre, coi tasti che vanno ancora.
// Si salva e si riapre la pagina da soli; se succede di nuovo subito, lo si chiede con un pulsante.
function graficaPersa() {
  if (!view.persa || document.hidden) return;
  riparo("salvataggio", () => saveWorld());
  let ultima = 0;
  try {
    ultima = Number(sessionStorage.getItem("barru-grafica")) || 0;
    sessionStorage.setItem("barru-grafica", String(Date.now()));
    sessionStorage.setItem("barru-riaperta", "1");
  } catch {
    /* niente */
  }
  if (Date.now() - ultima > 90000) return location.reload();
  if (document.querySelector(".grafica-persa")) return;
  document.body.append(h("div", { class: "grafica-persa" },
    h("p", null, "Il telefono ha finito la memoria grafica. La partita è salvata."),
    h("button", { class: "btn", type: "button", onclick: () => location.reload() }, "Riprendi")));
}
view.onPersa = graficaPersa;
document.addEventListener("visibilitychange", graficaPersa);

// Per i test nel browser
Object.assign(window, {
  __cripta: {
    get due() { return due(); },
    get vita() { return vita(); },
    get pesca() { return lenza(); },
    arti,
    occhi,
    segni,
    amici,
    get world() {
      return world;
    },
    get run() {
      return run;
    },
    get modal() {
      return modal;
    },
    view,
    profile,
    map: MAP,
    portrait,
    enemyPortrait,
    heroes: HEROES,
    enemies: ENEMY_BY_ID,
    talkTo: (id: string) => openTalk(id),
    grimoire: () => openGrimoire(),
    get p2Room() {
      return p2Room;
    },
    get outside() {
      return outside;
    },
    save: () => saveWorld(),
    debug,
    get coop() {
      return coop;
    },
    openCoop,
    openAmici,
    get caricando() {
      return entrando;
    },
    ui: {
      house: () => enterHouse(),
      bag: () => openInventory(),
      building: (id: number) => enterBuilding(id),
      chest: (k: string, t: number, n: string, r: boolean) =>
        openChest(k, t, n, r),
      exit: () => exitHouse(),
      shop: (id: ShopId) => openShop(id),
      pet: () => openPetMenu(),
      journal: () => openJournal(),
      map: () => openMap(),
      armory: () => openArmory(),
      pause: () => pauseMenu(),
      gear: () => openGear(),
      inn: () => openInnGames(),
      market: () => openMarket(),
      bestiary: () => openBestiary(),
      board: () => openBoard(),
      cook: () => openCook(),
      carpenter: () => openCarpenter(),
      travel: () => openTravel(),
      fish: () => startFishing(),
      event: (x: number, z: number) => spawnEvent(x, z, regionOf(MAP, x, z)),
      grantGear: (id: string) => grantGear(GEAR_BY_ID[id]),
      towerGate: () => openTowerGate(),
      tower: (f = 1) => enterTower(f),
      towerExit: () => exitTower(),
      forge: () => forgia().open(),
      travelBook: () => openTravelBook(),
      calendar: () => openCalendar(),
      festa: () => openFestaiolo(),
      trade: () => scambio().open(),
      stable: () => cavalli().open(),
      ride: () => cavalli().toggle(),
    },
    forgia: () => forgia(),
    scambio: () => scambio(),
    paese: () => paese(),
    get tower() {
      return tower;
    },
    get wevent() {
      return wevent;
    },
    village,
    calendar: () => calendarAt(worldTempo()),
    /** per i controlli: sposta l'orologio del mondo */
    setTempo: (t: number) => (profile.tempo = t),
    get umore() {
      return umoreOra;
    },
    musica: () => musicState(),
    get lumini() {
      return luminiGame;
    },
    get lanterns() {
      return lanternGame;
    },
    story: { ...story.debug(), use: (id: string) => story.useSpot(id), refresh: () => (story.refreshVillage(), refreshMarks()) },
    scena,
    meta: (id: string) => questTarget(QUEST_BY_ID[id]),
    missione: (id: string) => QUEST_BY_ID[id],
    missioni: () => missioni(),
    mondo: () => mondo(),
    isole: () => isole(),
  },
});

if ("serviceWorker" in navigator && import.meta.env.PROD && location.protocol === "https:" && import.meta.env.MODE !== "pagina") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
