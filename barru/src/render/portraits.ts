// Ritratti degli eroi per le carte: un piccolo renderer fuori schermo, con cache per eroe e skin.
import * as THREE from 'three';
import { heroById, skinOf } from '../game/heroes';
import { animateRig, buildEnemy, buildHero, buildWeapon, type Rig } from './models';
import { ARMA_BY_ID } from '../game/weapons';
import { NPCS } from '../game/quests';
import { ENEMY_BY_ID } from '../game/enemies';
import { retroSnap, retroizeScene } from './retro';

let renderer: THREE.WebGLRenderer | null = null;
/** ritratti pronti: chiave → indirizzo dell'immagine */
const pronti = new Map<string, string>();
/** Nitidi anche a densità 3 nella scheda grande dell'eroe. I volti del bestiario sono piccoli tondi. */
const W = 384;
const H = 450;
const VOLTO = 0.5;
const vecchi: THREE.Material[][] = [];

function setup(w: number, h: number) {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.45;
  }
  if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
  return renderer;
}

// ── in coda: le finestre si aprono subito, i ritratti nuovi arrivano uno per fotogramma ──
// Finché un ritratto non c'è, al suo posto c'è un'immagine trasparente che porta scritto chi aspetta:
// quando è pronto si cambiano tutte le immagini della pagina che lo aspettavano.
const VUOTO = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#';
const coda: { key: string; fai: () => HTMLCanvasElement }[] = [];
const inCoda = new Set<string>();
let giro = 0;

function chiedi(key: string, fai: () => HTMLCanvasElement): string {
  const hit = pronti.get(key);
  if (hit) return hit;
  const segno = VUOTO + encodeURIComponent(key);
  if (!inCoda.has(key)) {
    inCoda.add(key);
    coda.push({ key, fai });
    if (coda.length === 1) requestAnimationFrame(avanti);
  } else {
    // chiesto di nuovo (la scheda appena aperta): passa davanti agli altri
    const i = coda.findIndex((q) => q.key === key);
    if (i > 1) coda.splice(1, 0, ...coda.splice(i, 1));
  }
  return segno;
}

const aspetta = (key: string) => [...document.querySelectorAll<HTMLImageElement>('img[src^="data:image/gif"]')].filter((i) => i.getAttribute('src') === VUOTO + encodeURIComponent(key));

function avanti() {
  // bestiario chiuso prima della fine: i volti che nessuno guarda più non si disegnano
  while (coda.length && coda[0].key.startsWith('volto:') && !aspetta(coda[0].key).length) inCoda.delete(coda.shift()!.key);
  if (!coda.length) return;
  const { key, fai } = coda[0];
  const fatto = (url: string) => {
    pronti.set(key, url);
    inCoda.delete(key);
    for (const i of aspetta(key)) i.src = url;
  };
  try {
    // toBlob aspetta un momento libero, che in gioco può arrivare dopo secondi: si comprime subito
    const [, dati] = fai().toDataURL('image/png').split(',');
    fatto(URL.createObjectURL(new Blob([Uint8Array.from(atob(dati), (c) => c.charCodeAt(0))], { type: 'image/png' })));
  } catch {
    inCoda.delete(key);
  }
  coda.shift();
  if (!coda.length) return;
  // il primo del fotogramma aspetta la scheda grafica, i due dopo la trovano libera: con una finestra piena conviene
  if (coda.length > 3 && ++giro % 3) avanti();
  else requestAnimationFrame(avanti);
}

// chi entra in pagina dopo, con il segnaposto ancora scritto addosso, prende il ritratto appena si mostra
if (typeof document !== 'undefined')
  document.addEventListener('load', (e) => {
    const i = e.target as HTMLImageElement;
    const s = i.tagName === 'IMG' ? i.getAttribute('src') : null;
    if (!s?.startsWith(VUOTO)) return;
    const url = pronti.get(decodeURIComponent(s.slice(VUOTO.length)));
    if (url) i.src = url;
  }, true);

export function portrait(heroId: string, skinId = 'base'): string {
  return chiedi(`${heroId}:${skinId}`, () => {
    const def = heroById(heroId);
    const skin = skinOf(def, skinId);
    return snap(buildHero(def, skin), skin.glow ?? '#9fb4ff');
  });
}

/** Il volto di un mostro per il medaglione del bestiario: chi sta in piedi si vede a mezzo busto. */
export function enemyFace(id: string): string {
  return chiedi(`volto:${id}`, () => {
    const def = ENEMY_BY_ID[id];
    const rig = buildEnemy(def);
    return snap(rig, def.accent, true, rig.kind === 'umano' && !!rig.head, VOLTO);
  });
}

/** Un abitante della valle, a mezzo busto. */
export function personaRitratto(id: string): string {
  return chiedi(`persona:${id}`, () => {
    const { look } = NPCS[id], base = heroById(look.base);
    const rig = buildHero({ ...base, hat: look.hat, weapon: look.weapon, chest: look.chest ?? base.chest, face: look.face ?? base.face, look: look.hair, cape: false, outfit: [] }, { id: 'npc', name: id, rarity: 'comune', main: look.main, second: look.second, trim: look.trim, skin: look.skin, hat: look.hat, extras: look.extras, specs: look.specs, badge: look.badge });
    return snap(rig, look.trim, true, !!rig.head, VOLTO);
  });
}

/** Una delle armi uniche, ritratta dal suo modello vero (per la bottega dell'armaiolo). */
export function armaRitratto(id: string): string {
  return chiedi(`arma:${id}`, () => {
    const a = ARMA_BY_ID[id];
    const r = setup(256, 256);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#e8ecff', '#5a4a3a', 2.3));
    const k = new THREE.DirectionalLight('#fff2dd', 3);
    k.position.set(-2, 3, 4);
    scene.add(k);
    const { obj } = buildWeapon(a);
    const g = new THREE.Group();
    g.add(obj);
    let b = new THREE.Box3().setFromObject(obj);
    const s = b.getSize(new THREE.Vector3());
    // gli archi stanno nel piano y-z: di fianco; tutte in diagonale, con la testa in alto
    if (s.z > s.x * 1.3) obj.rotation.y = Math.PI / 2;
    g.rotation.set(0, 0, Math.PI * 0.8);
    b = new THREE.Box3().setFromObject(g);
    const c = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3());
    const m = Math.max(d.x, d.y) * 0.53;
    const cam = new THREE.OrthographicCamera(c.x - m, c.x + m, c.y + m, c.y - m, -4, 6);
    scene.add(g);
    r.setClearColor(0x000000, 0);
    r.render(scene, cam);
    g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh) q.geometry.dispose(); });
    return r.domElement;
  });
}

/** Ritratto intero di un mostro o boss (per i controlli). */
export function enemyPortrait(id: string): string {
  return chiedi(`mostro:${id}`, () => snap(buildEnemy(ENEMY_BY_ID[id]), ENEMY_BY_ID[id].accent, true));
}

function snap(rig: Rig, rimColor: string, fit = false, busto = false, scala = 1): HTMLCanvasElement {
  const r = setup(Math.round(W * scala), Math.round(H * scala));
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#e8ecff', '#4a3a30', 2.3));
  const key1 = new THREE.DirectionalLight('#fff2dd', 3.0);
  key1.position.set(2, 3, 4);
  scene.add(key1);
  const rim = new THREE.DirectionalLight(rimColor, 1.6);
  rim.position.set(-3, 2, -3);
  scene.add(rim);
  animateRig(rig, 0.4, false, 9, 9);
  rig.root.rotation.y = -0.45;
  scene.add(rig.root);
  let h = rig.height + rig.hover;
  let cy = h * 0.5;
  let cx = 0;
  if (busto) {
    rig.root.updateMatrixWorld(true);
    const p = rig.head!.getWorldPosition(new THREE.Vector3());
    h = rig.height * 0.36;
    cx = p.x;
    cy = p.y - rig.height * 0.01;
  } else if (fit) {
    // i mostri larghi (ragni, pipistrelli) vengono inquadrati per intero
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = box.getSize(new THREE.Vector3());
    h = Math.max(size.y, size.x * 0.95, size.z * 0.6);
    cy = (box.min.y + box.max.y) / 2;
  }
  const fill = new THREE.DirectionalLight('#c8d4ff', 1.2);
  fill.position.set(-2, 1, 3);
  scene.add(fill);
  // inquadratura stretta: la figura riempie quasi tutto il ritratto
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50);
  const d = 0.75 + h * 2.05;
  cam.position.set(cx + 0.12, cy + h * 0.16, d + (busto ? rig.height * 0.12 : 0));
  cam.lookAt(cx, cy, 0);
  retroizeScene(scene);
  // la griglia dei vertici è quella dello schermo di gioco: qui serve fine, o i volti si storcono
  const gx = retroSnap.value.x, gy = retroSnap.value.y;
  retroSnap.value.set(W * 4, H * 4);
  r.render(scene, cam);
  retroSnap.value.set(gx, gy);
  rig.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  // i materiali si liberano qualche giro dopo: così gli shader restano caldi fra un ritratto e l'altro
  vecchi.push(rig.mats);
  if (vecchi.length > 6) for (const m of vecchi.shift()!) m.dispose();
  return r.domElement;
}
