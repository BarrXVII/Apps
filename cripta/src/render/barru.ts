// Barrù, il Gigante delle Nebbie: il modello, le sue pose e gli effetti attorno a lui.
//
// Un ragazzone gigante in stile low poly anni '90: cappello trucker nero con il retro a rete color
// crema e la toppa ovale (scritta di fantasia "Barrù" in corsivo), ricci scuri che escono sotto il
// cappello, baffetti e pizzetto, piumino nero a sbuffi lungo fino ai fianchi con il grosso
// cappuccio di pelliccia nera e argento, zip e bottoncini argento, toppa sulla manica sinistra,
// maglia nera e pantaloni scuri. Il suo gesto è la mano alzata a dita raccolte ("ma che vuoi?"):
// lo fa per provocare e prima dei colpi forti. Nebbia ai piedi, occhi che si accendono dalla
// seconda fase. Qui non si toccano i modelli degli altri: models.ts lo chiama dal registro.
import * as THREE from 'three';
import { Kit, at, group, ENEMY_BUILDERS, type Rig } from './models';
import { puffTex } from './fxtex';
import type { Unit, GameEvent } from '../game/combat';
import type { EnemyDef } from '../game/enemies';
import { BARRU, EYES, MIST, STEP_HEAR_R, barruPhase } from '../game/barru';

/** quanto è grande rispetto al modello base (un eroe è alto circa 1,3) */
export const BARRU_SCALE = 2.75;

const SKIN = '#d9a684';
const SKIN_D = '#c08e6c';
const STUBBLE = '#a98266';
const HAIR = ['#3a2618', '#4a3020', '#2c1c10'];
const JACKET = ['#18181c', '#222228', '#121216'];
const FUR = ['#1c1c20', '#3e4046', '#9ea4ac', '#cfd3d9', '#2a2a30'];
const SILVER = '#c9ced6';
const CREAM = '#ece0c4';
const JEANS = '#262931';

/** pezzi da animare a parte (avambracci, occhi), per ogni modello di Barrù */
interface Parts {
  foreL: THREE.Object3D;
  foreR: THREE.Object3D;
  eyes: THREE.MeshStandardMaterial;
  /** stato morbido delle pose */
  gw: number;
  talk: number;
  eyeK: number;
}
const PARTS = new WeakMap<Rig, Parts>();
export const isBarruRig = (r: Rig) => PARTS.has(r);

/** la toppa ovale del cappello: fondo nero, bordo crema, scritta a mano in corsivo (di fantasia) */
let patchTex: THREE.CanvasTexture | null = null;
function patchTexture(): THREE.Texture {
  if (patchTex) return patchTex;
  // nei test (niente pagina) basta una texture vuota
  if (typeof document === 'undefined') return new THREE.Texture();
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#121214';
  g.fillRect(0, 0, 128, 128);
  // la geometria è un disco schiacciato: il cerchio del disco diventa l'ovale
  g.strokeStyle = CREAM;
  g.lineWidth = 9;
  g.beginPath();
  g.arc(64, 64, 56, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  g.beginPath();
  g.arc(64, 64, 47, 0, Math.PI * 2);
  g.stroke();
  // "Barrù" in corsivo, inclinato, con un ricciolo sotto (nessun marchio vero)
  g.save();
  g.translate(64, 70);
  g.scale(0.72, 1);
  g.rotate(-0.12);
  g.fillStyle = CREAM;
  g.font = 'italic bold 40px "Brush Script MT", "Segoe Script", "Comic Sans MS", cursive';
  g.textAlign = 'center';
  g.fillText('Barrù', 0, 0);
  g.restore();
  g.strokeStyle = CREAM;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(34, 84);
  g.bezierCurveTo(54, 96, 76, 78, 96, 86);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  // il coperchio del cilindro ha le coordinate girate di un quarto: la scritta torna orizzontale
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  return (patchTex = t);
}

function buildBarru(def: EnemyDef): Rig {
  void def;
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const sway: THREE.Object3D[] = [];
  const spin: THREE.Object3D[] = [];

  // ── gambe: jeans scuri, scarpe scure con la suola chiara ──
  const leg = () =>
    group(
      at(k.box(0.16, 0.27, 0.17, JEANS), 0, -0.14, 0),
      at(k.box(0.14, 0.22, 0.15, '#1f2228'), 0, -0.36, 0.005),
      // risvolto un po' più chiaro sopra la scarpa
      at(k.box(0.15, 0.03, 0.16, '#30343c'), 0, -0.45, 0.005),
      at(k.box(0.165, 0.08, 0.27, '#1b1b20'), 0, -0.47, 0.05),
      at(k.box(0.17, 0.026, 0.28, '#e6e1d6'), 0, -0.505, 0.05),
      at(k.box(0.1, 0.02, 0.06, '#e6e1d6'), 0, -0.44, 0.17),
    );
  const legL = leg();
  const legR = leg();
  at(legL, -0.13, 0.52, 0);
  at(legR, 0.13, 0.52, 0);
  body.add(legL, legR);

  // ── il piumino: un'anima scura e sopra gli sbuffi orizzontali, lungo fino ai fianchi ──
  body.add(at(k.box(0.52, 0.5, 0.34, JACKET[2]), 0, 0.76, 0));
  const puffs = [
    [0.5, 0.29, 0.2],
    [0.6, 0.31, 0.21],
    [0.7, 0.32, 0.215],
    [0.8, 0.335, 0.22],
    [0.9, 0.34, 0.22],
  ];
  puffs.forEach(([y, rx, rz], i) => {
    const p = k.sph(1, JACKET[i % 2], {}, 12);
    p.scale.set(rx, 0.068, rz);
    body.add(at(p, 0, y, 0));
  });
  // spalle tonde imbottite
  for (const x of [-1, 1]) {
    const sh = k.sph(0.13, JACKET[1], {}, 10);
    sh.scale.set(1.1, 0.8, 1.05);
    body.add(at(sh, x * 0.27, 0.97, 0));
  }
  // zip argento dal fondo al collo, col tiretto, e i due bottoncini automatici
  body.add(at(k.box(0.014, 0.5, 0.012, SILVER, { metal: 0.7, rough: 0.3 }), 0, 0.74, 0.226));
  body.add(at(k.box(0.026, 0.04, 0.012, SILVER, { metal: 0.7, rough: 0.3 }), 0.004, 0.93, 0.232));
  for (const y of [0.98, 0.86]) body.add(at(k.cyl(0.016, 0.016, 0.012, SILVER, { metal: 0.7, rough: 0.3 }, 8), 0.055, y, 0.226, Math.PI / 2, 0, 0));
  // tasche a filo
  for (const x of [-1, 1]) body.add(at(k.box(0.09, 0.012, 0.01, '#0c0c0f'), x * 0.15, 0.62, 0.225, 0, 0, x * 0.4));
  // la maglia nera che si vede al collo
  body.add(at(k.cyl(0.085, 0.1, 0.07, '#0e0e11', {}, 10), 0, 1.045, 0.01));

  // ── il cappuccio di pelliccia attorno al collo e sulle spalle (nero e argento, a ciuffi) ──
  // un anello di batuffoli scuri fa da base, sopra due giri di ciuffi lunghi con le punte argento:
  // da lontano è una gorgiera grande e chiara attorno al collo, la cosa che si riconosce per prima
  const fur = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const clump = k.sph(0.085, FUR[[0, 4, 1][i % 3]], {}, 7);
    clump.scale.set(1.1, 0.75, 1);
    fur.add(at(clump, Math.sin(a) * 0.22, 1.05, Math.cos(a) * 0.2 - 0.02));
  }
  const n = 34;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.09;
    const r = 0.23 + (i % 2) * 0.03;
    // quasi metà argento e grigio chiaro, il resto nero e grigio scuro
    const col = FUR[[2, 0, 3, 4, 1, 2, 0][i % 7]];
    const tuft = k.cone(0.055 + (i % 3) * 0.01, 0.2 + ((i * 5) % 4) * 0.03, col, {}, 4);
    // ciuffi che escono in fuori e un po' in su
    at(tuft, Math.sin(a) * r, 1.07 + (i % 2) * 0.03, Math.cos(a) * r * 0.92 - 0.02, Math.cos(a) * 1.15, 0, -Math.sin(a) * 1.15);
    fur.add(tuft);
  }
  // un giro più basso, sulle spalle
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const tuft = k.cone(0.07, 0.17, FUR[[1, 3, 0, 2, 4][i % 5]], {}, 4);
    at(tuft, Math.sin(a) * 0.29, 0.99, Math.cos(a) * 0.25 - 0.03, Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5);
    fur.add(tuft);
  }
  body.add(fur);
  // il cappuccio abbassato dietro la testa, col suo bordo di pelliccia che sale alle spalle della nuca
  const hood = k.sph(0.2, JACKET[2], {}, 10);
  hood.scale.set(1.2, 0.8, 0.85);
  body.add(at(hood, 0, 1.08, -0.2));
  for (let i = 0; i < 13; i++) {
    const a = -1.5 + (i / 12) * 3;
    body.add(at(k.cone(0.055, 0.16 + (i % 2) * 0.04, FUR[[3, 0, 2, 4, 1][i % 5]], {}, 4), Math.sin(a) * 0.23, 1.17 + Math.cos(a) * 0.06, -0.14 - Math.abs(Math.sin(a)) * 0.06 - Math.cos(a) * 0.05, -0.5, 0, -Math.sin(a) * 0.9));
  }

  // ── le braccia: maniche imbottite, avambraccio separato (per il gesto), mani a dita raccolte ──
  const arm = (side: number) => {
    const g = new THREE.Group();
    for (const [y, s] of [
      [-0.06, 0.12],
      [-0.2, 0.115],
    ]) {
      const p = k.sph(s, JACKET[(y < -0.1 ? 1 : 0) as number], {}, 9);
      p.scale.set(1, 1.15, 1);
      g.add(at(p, 0, y, 0));
    }
    const fore = new THREE.Group();
    for (const [y, s] of [
      [-0.06, 0.105],
      [-0.17, 0.1],
    ]) {
      const p = k.sph(s, JACKET[y < -0.1 ? 0 : 1], {}, 9);
      p.scale.set(1, 1.1, 1);
      fore.add(at(p, 0, y, 0));
    }
    // polsino elastico nero
    fore.add(at(k.cyl(0.065, 0.07, 0.05, '#0c0c0f', {}, 8), 0, -0.255, 0));
    // la mano: palmo e quattro dita che si toccano in punta, col pollice sotto
    fore.add(at(k.box(0.085, 0.08, 0.06, SKIN), 0, -0.31, 0.005));
    for (let f = 0; f < 4; f++) {
      const ox = (f - 1.5) * 0.019;
      fore.add(at(k.cone(0.017, 0.11, f % 2 ? SKIN : SKIN_D, {}, 5), ox * 0.55, -0.39, 0.012, 0, 0, -ox * 3.2));
    }
    fore.add(at(k.cone(0.017, 0.09, SKIN_D, {}, 5), side * 0.03, -0.37, 0.035, 0.45, 0, side * 0.5));
    at(fore, 0, -0.3, 0.0);
    g.add(fore);
    at(g, side * 0.37, 0.97, 0.0);
    return { g, fore };
  };
  const L = arm(-1);
  const R = arm(1);
  body.add(L.g, R.g);
  // la toppa rettangolare sulla manica sinistra: scura con la scritta chiara (due righe)
  L.g.add(at(k.box(0.012, 0.07, 0.1, '#30333b'), -0.125, -0.12, 0.0));
  for (const y of [-0.105, -0.128]) L.g.add(at(k.box(0.012, 0.009, 0.07, '#dfe3e8'), -0.13, y, 0.0));

  // ── la testa ──
  const head = new THREE.Group();
  const skull = k.sph(0.16, SKIN, {}, 12);
  skull.scale.set(0.95, 1.06, 1);
  head.add(skull);
  // mascella larga e mento (la barba leggera sulle guance la scurisce un poco)
  head.add(at(k.box(0.22, 0.1, 0.17, SKIN), 0, -0.085, 0.04));
  for (const x of [-1, 1]) {
    head.add(at(k.box(0.05, 0.08, 0.1, STUBBLE), x * 0.1, -0.085, 0.07));
    // orecchie
    head.add(at(k.box(0.03, 0.06, 0.045, SKIN_D), x * 0.158, 0.0, 0.0));
    // occhi: bianco, iride scura (si accende nelle fasi avanzate), sopracciglia dritte e scure
    head.add(at(k.box(0.05, 0.028, 0.02, '#f2eee6'), x * 0.058, 0.018, 0.148));
    head.add(at(k.box(0.066, 0.016, 0.022, '#24160c'), x * 0.058, 0.058, 0.152));
  }
  const eyes = new THREE.MeshStandardMaterial({ color: '#3a2214', roughness: 0.6, flatShading: true, emissive: new THREE.Color(EYES), emissiveIntensity: 0 });
  eyes.userData.baseEmissive = eyes.emissive.clone();
  eyes.userData.baseEI = 0;
  for (const x of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.026, 0.012), eyes);
    head.add(at(e, x * 0.056, 0.018, 0.159));
  }
  // naso
  head.add(at(k.box(0.04, 0.06, 0.04, SKIN_D), 0, -0.012, 0.172));
  // baffetti sottili
  head.add(at(k.box(0.085, 0.013, 0.016, '#24160c'), 0, -0.052, 0.163));
  // la bocca aperta (sta dicendo qualcosa): la mascella si muove quando parla
  const jaw = new THREE.Group();
  jaw.add(at(k.box(0.075, 0.03, 0.02, '#3a1212'), 0, 0.0, 0.148));
  jaw.add(at(k.box(0.07, 0.01, 0.022, '#f4f0e6'), 0, 0.012, 0.15));
  jaw.add(at(k.box(0.13, 0.04, 0.12, SKIN), 0, -0.03, 0.09));
  // pizzetto corto sul mento
  jaw.add(at(k.box(0.05, 0.045, 0.03, '#24160c'), 0, -0.04, 0.148));
  at(jaw, 0, -0.088, 0.012, 0.12, 0, 0);
  head.add(jaw);
  // ricci scuri che escono sotto il cappello: sulla fronte, sulle tempie e sulla nuca
  let hi = 0;
  const curl = (x: number, y: number, z: number, r = 0.038) => head.add(at(k.sph(r, HAIR[hi++ % 3], {}, 6), x, y, z));
  for (let i = 0; i < 5; i++) curl(-0.09 + i * 0.045, 0.1 - Math.abs(i - 2) * 0.008, 0.128 - Math.abs(i - 2) * 0.012, 0.034);
  for (const x of [-1, 1]) for (let j = 0; j < 3; j++) curl(x * (0.15 - j * 0.004), 0.1 - j * 0.045, 0.07 - j * 0.03);
  for (let i = 0; i < 6; i++) curl(-0.12 + i * 0.048, 0.04 - (i % 2) * 0.03, -0.13 + Math.abs(i - 2.5) * 0.012, 0.042);
  for (let i = 0; i < 4; i++) curl(-0.07 + i * 0.047, -0.03, -0.14, 0.036);

  // ── il cappello trucker: davanti nero, dietro a rete crema, toppa ovale, visiera curva ──
  const cap = new THREE.Group();
  const front = k.mesh(new THREE.SphereGeometry(0.178, 12, 7, 0, Math.PI, 0, Math.PI * 0.5), '#141416');
  front.scale.set(1, 1.12, 1);
  cap.add(front);
  const back = k.mesh(new THREE.SphereGeometry(0.176, 12, 7, Math.PI, Math.PI, 0, Math.PI * 0.5), CREAM);
  back.scale.set(1, 1.1, 1);
  cap.add(back);
  // la rete: un reticolo appena più scuro sopra il crema
  const net = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 6, Math.PI, Math.PI, 0, Math.PI * 0.5), new THREE.MeshBasicMaterial({ color: '#a8987a', wireframe: true }));
  net.scale.set(1, 1.1, 1);
  net.userData.contorno = true;
  cap.add(net);
  // il bottone in cima e la cinghietta regolabile dietro
  cap.add(at(k.cyl(0.02, 0.02, 0.014, '#141416', {}, 8), 0, 0.196, 0));
  cap.add(at(k.box(0.08, 0.022, 0.01, '#141416'), 0, 0.03, -0.172));
  // la toppa ovale sul davanti
  const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.012, 16), new THREE.MeshStandardMaterial({ map: patchTexture(), roughness: 0.9, flatShading: true }));
  patch.scale.set(1.45, 1, 1);
  at(patch, 0, 0.1, 0.158, Math.PI / 2 - 0.55, 0, 0);
  cap.add(patch);
  // la visiera: tre pezzi per la curva, cuciture bianche e il bordo un po' sfilacciato
  const visor = new THREE.Group();
  visor.add(at(k.box(0.15, 0.014, 0.15, '#111113'), 0, 0, 0.07));
  for (const x of [-1, 1]) visor.add(at(k.box(0.08, 0.014, 0.13, '#161618'), x * 0.1, -0.012, 0.06, 0, -x * 0.12, x * 0.3));
  for (let s = 0; s < 3; s++) visor.add(at(k.box(0.15 - s * 0.03, 0.004, 0.004, '#f2eee4'), 0, 0.008, 0.035 + s * 0.035));
  for (const x of [-1, 1]) visor.add(at(k.box(0.004, 0.004, 0.11, '#f2eee4'), x * 0.06, 0.008, 0.07));
  for (let i = 0; i < 6; i++) visor.add(at(k.box(0.012, 0.01, 0.012, i % 2 ? '#6a6a6e' : '#8c8c90'), -0.06 + i * 0.024, -0.002, 0.146));
  at(visor, 0, 0.04, 0.155, 0.16, 0, 0);
  cap.add(visor);
  at(cap, 0, 0.055, 0.0, -0.08, 0, 0);
  head.add(cap);
  at(head, 0, 1.2, 0.03);
  body.add(head);

  // ── la nebbia ai piedi: sbuffi piatti e trasparenti che gli girano attorno ──
  const mist = new THREE.Group();
  const mistMat = new THREE.MeshBasicMaterial({ color: MIST, transparent: true, opacity: 0.2, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 4), mistMat);
    p.scale.set(1.7, 0.32, 1.4);
    at(p, Math.cos(a) * (0.3 + (i % 3) * 0.06), 0.03 + (i % 2) * 0.03, Math.sin(a) * (0.28 + (i % 2) * 0.05));
    mist.add(p);
  }
  spin.push(mist);
  body.add(mist);

  body.scale.setScalar(BARRU_SCALE);
  const rig: Rig = {
    root,
    body,
    legL,
    legR,
    armL: L.g,
    armR: R.g,
    head,
    jaw,
    sway,
    spin,
    pulse: [],
    mats: k.mats,
    height: 1.42 * BARRU_SCALE,
    hover: 0,
    kind: 'umano',
    style: 'schianto',
    mass: 3.4,
    tip: new THREE.Vector3(0, -0.42, 0.02),
  };
  PARTS.set(rig, { foreL: L.fore, foreR: R.fore, eyes, gw: 0, talk: 0, eyeK: 0 });
  return rig;
}

// il registro dei modelli speciali: buildEnemy (models.ts) lo usa per la forma 'boss-barru'
ENEMY_BUILDERS['boss-barru'] = buildBarru;

/** Dopo la posa comune: il gesto "ma che vuoi?", la bocca che parla, gli occhi della fase. */
export function animateBarru(rig: Rig, u: Unit, t: number, dt: number) {
  const p = PARTS.get(rig);
  if (!p) return;
  const k = Math.min(1, dt * 9);
  const gest = u.state === 'gesto' ? 1 : 0;
  p.gw += (gest - p.gw) * k;
  // avambracci appena piegati a riposo (le braccia non pendono rigide)
  p.foreL.rotation.set(-0.22, 0, 0);
  p.foreR.rotation.set(-0.22, 0, 0);
  const w = p.gw;
  if (w > 0.01 && rig.armR) {
    // braccio in avanti, avambraccio dritto in su, la mano raccolta che va su e giù
    const pump = Math.sin(t * 12) * 0.24;
    rig.armR.rotation.x = rig.armR.rotation.x * (1 - w) + (-0.95 + pump * 0.3) * w;
    rig.armR.rotation.z = rig.armR.rotation.z * (1 - w) + 0.18 * w;
    p.foreR.rotation.x = -0.22 * (1 - w) + (-1.75 + pump) * w;
    // l'altro braccio si allarga un po', il busto si tira indietro, la testa si piega di lato
    if (rig.armL) rig.armL.rotation.z = rig.armL.rotation.z * (1 - w) - 0.25 * w;
    p.foreL.rotation.x = -0.22 - 0.5 * w;
    rig.body.rotation.x -= 0.09 * w;
    if (rig.head) {
      rig.head.rotation.z = 0.14 * w * Math.sin(t * 3);
      rig.head.rotation.x = -0.1 * w + Math.sin(t * 12) * 0.03 * w;
    }
  }
  // parla quando provoca o combatte: la mascella si muove a scatti
  const talking = u.awake ? 1 : 0;
  p.talk += (talking - p.talk) * k;
  if (rig.jaw) rig.jaw.rotation.x = 0.12 + p.talk * Math.max(0, Math.sin(t * 9.5)) * 0.25 + w * 0.12;
  // occhi: spenti nella prima fase, poi si accendono (più forte nella terza)
  const ph = barruPhase(u.hp, u.maxHp);
  const target = !u.awake || ph === 1 ? 0 : ph === 2 ? 1.3 : 2.6;
  p.eyeK += (target - p.eyeK) * Math.min(1, dt * 3);
  p.eyes.emissiveIntensity = p.eyeK * (0.85 + Math.sin(t * 7) * 0.15);
}

// ───────────────────────── effetti nella scena ─────────────────────────

export interface BarruFxHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, color: THREE.Color, g?: number): void;
  ring(x: number, z: number, r: number, color: string): void;
  shake(a: number): void;
  lowFx(): boolean;
  /** butta via un modello finito (geometrie e materiali) */
  dispose(rig: Rig): void;
}

const MAX_PRINTS = 48;
const PRINT_LIFE = 26;
const MIST_N = 16;

/**
 * Le orme (istanze di un'unica mesh), la nebbia che gli sale attorno (sprite del pool), il masso
 * lanciato, le scosse dei passi e la caduta lenta alla sconfitta.
 */
/** altezza della mano alzata col masso */
const HAND_Y = 1.6 * BARRU_SCALE;

export class BarruFx {
  /** inquadratura del gigante (0..1): la camera si allarga e guarda un po' verso di lui quando è vicino */
  camK = 0;
  camX = 0;
  camZ = 0;
  private prints: THREE.InstancedMesh;
  private printAge = new Float32Array(MAX_PRINTS).fill(PRINT_LIFE);
  private printPos: { x: number; z: number; face: number }[] = Array.from({ length: MAX_PRINTS }, () => ({ x: 0, z: 0, face: 0 }));
  private nextPrint = 0;
  private mist: { s: THREE.Sprite; t: number; max: number; vx: number; vz: number; vy: number; s0: number }[] = [];
  private rock: THREE.Mesh;
  private rockFly: { x0: number; z0: number; x1: number; z1: number; t: number; max: number } | null = null;
  private dying: { rig: Rig; t: number; boom: boolean } | null = null;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private sc = new THREE.Vector3();
  private col = { mist: new THREE.Color(MIST), dust: new THREE.Color('#a8987e'), eyes: new THREE.Color(EYES), dark: new THREE.Color('#6a6a72'), stone: new THREE.Color('#8a8070') };
  /** dov'è Barrù (per la nebbia attorno): aggiornato a ogni fotogramma */
  private at: { x: number; z: number; ph: number; awake: boolean } | null = null;

  constructor(
    private scene: THREE.Scene,
    private hooks: BarruFxHooks,
  ) {
    // un'orma: suola larga e tacco, scura e un po' trasparente, piatta sul terreno
    const sole = new THREE.BoxGeometry(0.46, 0.01, 0.62);
    sole.translate(0, 0, 0.12);
    const heel = new THREE.BoxGeometry(0.4, 0.01, 0.3);
    heel.translate(0, 0, -0.36);
    const geo = mergeTwo(sole, heel);
    this.prints = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: '#2a241c', transparent: true, opacity: 0.42, depthWrite: false }), MAX_PRINTS);
    this.prints.frustumCulled = false;
    this.prints.renderOrder = 1;
    for (let i = 0; i < MAX_PRINTS; i++) this.prints.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
    this.scene.add(this.prints);
    for (let i = 0; i < MIST_N; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: MIST, transparent: true, opacity: 0, depthWrite: false }));
      s.visible = false;
      this.scene.add(s);
      this.mist.push({ s, t: 1, max: 1, vx: 0, vz: 0, vy: 0, s0: 1 });
    }
    this.rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: '#7a7064', roughness: 0.95, flatShading: true }));
    this.rock.visible = false;
    this.scene.add(this.rock);
  }

  /** gli oggetti da compilare prima di giocare (warmUp della vista) */
  warmObjects(): THREE.Object3D[] {
    const s = this.mist[0].s.clone();
    s.visible = true;
    const p = new THREE.Mesh(this.prints.geometry, this.prints.material);
    const r = this.rock.clone();
    r.visible = true;
    return [s, p, r];
  }

  /** via tutto (cambio di mondo) */
  clear() {
    this.printAge.fill(PRINT_LIFE);
    for (let i = 0; i < MAX_PRINTS; i++) this.prints.setMatrixAt(i, this.m4.makeScale(0, 0, 0));
    this.prints.instanceMatrix.needsUpdate = true;
    for (const m of this.mist) (m.s.visible = false), (m.t = m.max);
    this.rock.visible = false;
    this.rockFly = null;
    if (this.dying) this.hooks.dispose(this.dying.rig);
    this.dying = null;
    this.at = null;
  }

  /** Un evento del gigante. `hx`,`hz`: dov'è il mio eroe (per quanto forte arrivano i passi). */
  event(e: Extract<GameEvent, { k: 'gigante' }>, hx: number, hz: number) {
    const d = Math.hypot(e.x - hx, e.z - hz);
    const near = Math.max(0, 1 - d / STEP_HEAR_R);
    const R = Math.random;
    switch (e.what) {
      case 'passo': {
        // la terra trema: forte vicino, appena un fremito lontano
        this.hooks.shake(0.03 + near * near * 0.2);
        const face = this.at && Math.hypot(this.at.x - e.x, this.at.z - e.z) < 3 ? this.face : 0;
        const side = e.foot ? 1 : -1;
        const fx = e.x + Math.cos(face) * side * 0.42;
        const fz = e.z - Math.sin(face) * side * 0.42;
        this.addPrint(fx, fz, face);
        if (d < 30) for (let i = 0; i < (this.hooks.lowFx() ? 4 : 9); i++) this.hooks.spark(fx + (R() - 0.5) * 0.8, 0.08, fz + (R() - 0.5) * 0.8, (R() - 0.5) * 2.2, 0.6 + R() * 0.9, (R() - 0.5) * 2.2, 0.5 + R() * 0.3, 0.1 + R() * 0.06, this.col.dust, 2);
        break;
      }
      case 'richiamo':
        this.puffBurst(e.x, e.z, 6, 2.5);
        break;
      case 'entrata':
        // l'entrata: la nebbia esplode attorno, polvere, un anello e la terra che sobbalza
        this.hooks.shake(0.6);
        this.hooks.ring(e.x, e.z, 5.5, MIST);
        this.puffBurst(e.x, e.z, MIST_N, 5);
        for (let i = 0; i < (this.hooks.lowFx() ? 18 : 40); i++) {
          const a = R() * Math.PI * 2;
          const s = 3 + R() * 4;
          this.hooks.spark(e.x + Math.cos(a) * 1.2, 0.2, e.z + Math.sin(a) * 1.2, Math.cos(a) * s, 1 + R() * 2.5, Math.sin(a) * s, 0.7 + R() * 0.5, 0.14 + R() * 0.1, R() < 0.6 ? this.col.mist : this.col.dust, 2.5);
        }
        break;
      case 'fase':
        // fase nuova: gli occhi si accendono con un lampo azzurro e la nebbia si alza
        this.hooks.shake(0.5);
        this.hooks.ring(e.x, e.z, 4 + (e.ph ?? 1), EYES);
        this.puffBurst(e.x, e.z, 10, 4);
        for (let i = 0; i < 26; i++) {
          const a = R() * Math.PI * 2;
          this.hooks.spark(e.x, 3.6 + R() * 0.6, e.z, Math.cos(a) * 3, R() * 2, Math.sin(a) * 3, 0.6 + R() * 0.4, 0.09, R() < 0.7 ? this.col.eyes : this.col.mist, 1);
        }
        break;
      case 'gesto':
      case 'pestone':
        // la mano raccolta su e giù: sbuffi di nebbia attorno, e per il pestone la polvere
        this.puffBurst(e.x, e.z, 4, 1.5);
        if (e.what === 'pestone') this.hooks.ring(e.x, e.z, 3, '#ff8a6a');
        break;
      case 'masso':
        // strappa un masso e lo lancia ad arco sul bersaglio (che si accende a terra)
        if (e.tx !== undefined && e.tz !== undefined) {
          this.rockFly = { x0: e.x, z0: e.z, x1: e.tx, z1: e.tz, t: -0.55, max: 0.95 };
          for (let i = 0; i < 14; i++) this.hooks.spark(e.x + (R() - 0.5) * 1.5, 0.1, e.z + (R() - 0.5) * 1.5, (R() - 0.5) * 2, 2 + R() * 2, (R() - 0.5) * 2, 0.6, 0.12, this.col.stone, 6);
        }
        break;
      case 'caduta':
        // la caduta vera la fa `die`; qui la nebbia che si apre
        this.puffBurst(e.x, e.z, MIST_N, 3);
        break;
    }
  }

  /** dove guardava Barrù l'ultima volta (le orme vanno nel verso del passo) */
  private face = 0;

  private addPrint(x: number, z: number, face: number) {
    const i = this.nextPrint;
    this.nextPrint = (i + 1) % MAX_PRINTS;
    this.printAge[i] = 0;
    this.printPos[i] = { x, z, face };
  }

  private puffBurst(x: number, z: number, n: number, speed: number) {
    let left = n;
    for (const m of this.mist) {
      if (left <= 0) break;
      if (m.t < m.max * 0.6) continue;
      left--;
      const a = Math.random() * Math.PI * 2;
      this.spawnPuff(m, x + Math.cos(a) * 1.2, z + Math.sin(a) * 1.2, Math.cos(a) * speed, Math.sin(a) * speed, 1.4 + Math.random());
    }
  }

  private spawnPuff(m: BarruFx['mist'][number], x: number, z: number, vx: number, vz: number, max: number) {
    m.t = 0;
    m.max = max;
    m.vx = vx;
    m.vz = vz;
    m.vy = 0.25 + Math.random() * 0.35;
    m.s0 = 1.4 + Math.random() * 1.4;
    m.s.position.set(x, 0.5 + Math.random() * 0.4, z);
    m.s.visible = true;
  }

  /** A ogni fotogramma: orme che svaniscono, nebbia attorno a Barrù, il masso in volo, la caduta. */
  frame(dt: number, units: readonly Unit[], camX: number, camZ: number) {
    // dov'è Barrù (vivo e vicino alla camera)
    this.at = null;
    for (const u of units)
      if (u.defId === BARRU && !u.dead && Math.abs(u.x - camX) < 40 && Math.abs(u.z - camZ) < 40) {
        this.at = { x: u.x, z: u.z, ph: barruPhase(u.hp, u.maxHp), awake: u.awake };
        this.face = u.face;
        break;
      }
    // inquadratura: quando è vicino la camera si allarga per farlo stare tutto (sale piano, scende piano)
    const near = this.at && Math.hypot(this.at.x - camX, this.at.z - camZ) < (this.at.awake ? 26 : 18);
    if (this.at) {
      this.camX = this.at.x;
      this.camZ = this.at.z;
    }
    const want = near ? 1 : 0;
    this.camK += (want - this.camK) * Math.min(1, dt * (want > this.camK ? 1.1 : 0.7));
    if (this.camK < 0.001) this.camK = 0;
    // orme
    let dirty = false;
    for (let i = 0; i < MAX_PRINTS; i++) {
      if (this.printAge[i] >= PRINT_LIFE) continue;
      this.printAge[i] += dt;
      const a = this.printAge[i];
      const p = this.printPos[i];
      // compaiono subito (schiacciate), restano, poi si restringono e spariscono
      const s = a >= PRINT_LIFE ? 0 : a > PRINT_LIFE - 4 ? (PRINT_LIFE - a) / 4 : 1;
      this.q.setFromAxisAngle(this.v.set(0, 1, 0), p.face);
      this.m4.compose(this.v.set(p.x, 0.025, p.z), this.q, this.sc.set(s, 1, s));
      this.prints.setMatrixAt(i, this.m4);
      dirty = true;
    }
    if (dirty) this.prints.instanceMatrix.needsUpdate = true;
    // nebbia: sbuffi che salgono attorno ai suoi piedi, più fitti nelle fasi avanzate
    if (this.at) {
      const rate = (this.at.awake ? 3 + this.at.ph * 2 : 2.2) * (this.hooks.lowFx() ? 0.5 : 1);
      if (Math.random() < rate * dt) {
        const m = this.mist.find((x) => x.t >= x.max);
        if (m) {
          const a = Math.random() * Math.PI * 2;
          const r = 1 + Math.random() * 1.6;
          this.spawnPuff(m, this.at.x + Math.cos(a) * r, this.at.z + Math.sin(a) * r, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 2.4 + Math.random() * 1.2);
        }
      }
    }
    for (const m of this.mist) {
      if (m.t >= m.max) continue;
      m.t += dt;
      const k = m.t / m.max;
      if (k >= 1) {
        m.s.visible = false;
        continue;
      }
      m.s.position.x += m.vx * dt;
      m.s.position.z += m.vz * dt;
      m.s.position.y += m.vy * dt;
      m.vx *= 1 - dt * 1.5;
      m.vz *= 1 - dt * 1.5;
      m.s.scale.setScalar(m.s0 * (0.6 + k * 0.9));
      (m.s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.42;
    }
    // il masso: parte dalla mano alzata, vola ad arco e si schianta
    const rf = this.rockFly;
    if (rf) {
      rf.t += dt;
      if (rf.t < 0) {
        // lo tiene alto sopra la testa mentre prende la mira
        this.rock.visible = true;
        this.rock.position.set(rf.x0, HAND_Y + Math.sin(rf.t * 20) * 0.05, rf.z0);
      } else {
        const k = Math.min(1, rf.t / rf.max);
        this.rock.position.set(rf.x0 + (rf.x1 - rf.x0) * k, HAND_Y * (1 - k) + Math.sin(k * Math.PI) * 4 + 0.4 * k, rf.z0 + (rf.z1 - rf.z0) * k);
        this.rock.rotation.x += dt * 7;
        this.rock.rotation.z += dt * 5;
        if (k >= 1) {
          this.rock.visible = false;
          this.rockFly = null;
          this.hooks.shake(0.35);
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * Math.PI * 2;
            this.hooks.spark(rf.x1, 0.3, rf.z1, Math.cos(a) * 4, 2 + Math.random() * 3, Math.sin(a) * 4, 0.7, 0.14, i % 2 ? this.col.stone : this.col.dust, 8);
          }
        }
      }
    }
    if (this.dying) this.fall(dt);
  }

  /**
   * La sconfitta: barcolla, cade in ginocchio, poi crolla in avanti a faccia in giù con una scossa
   * enorme e affonda piano nella sua nebbia. Prende il modello al posto della caduta comune.
   */
  die(rig: Rig) {
    if (this.dying) this.hooks.dispose(this.dying.rig);
    // niente lampo rosso rimasto dalla carica: crolla coi suoi colori
    for (const m of rig.mats) {
      const be = m.userData.baseEmissive as THREE.Color | undefined;
      if (be) m.emissive.copy(be);
      if (typeof m.userData.baseEI === 'number') m.emissiveIntensity = m.userData.baseEI;
    }
    this.dying = { rig, t: 0, boom: false };
  }

  private fall(dt: number) {
    const d = this.dying!;
    d.t += dt;
    const r = d.rig;
    const t = d.t;
    const p = PARTS.get(r);
    if (p) p.eyes.emissiveIntensity = Math.max(0, p.eyes.emissiveIntensity - dt * 2);
    // 0-0,9 s: barcolla; 0,9-1,6 s: in ginocchio; 1,6-2,4 s: crolla avanti; poi affonda
    if (t < 0.9) {
      r.body.rotation.z = Math.sin(t * 9) * 0.08 * (1 - t / 0.9);
      r.body.rotation.x = -0.1 * Math.sin((t / 0.9) * Math.PI);
      if (r.armL) r.armL.rotation.z = -0.4 * Math.sin((t / 0.9) * Math.PI);
      if (r.armR) r.armR.rotation.z = 0.4 * Math.sin((t / 0.9) * Math.PI);
    } else if (t < 1.6) {
      const k = easeInOut((t - 0.9) / 0.7);
      r.body.position.y = -0.5 * k * BARRU_SCALE * 0.5;
      if (r.legL) r.legL.rotation.x = -1.4 * k;
      if (r.legR) r.legR.rotation.x = -1.3 * k;
      r.body.rotation.x = 0.15 * k;
      if (r.head) r.head.rotation.x = 0.35 * k;
    } else {
      const k = Math.min(1, (t - 1.6) / 0.8);
      const e = k * k;
      r.root.rotation.x = e * 1.42;
      if (r.armL) r.armL.rotation.x = -2.2 * e;
      if (r.armR) r.armR.rotation.x = -2.0 * e;
      if (k >= 1 && !d.boom) {
        d.boom = true;
        // lo schianto: scossa enorme, polvere e nebbia che si spandono a terra
        this.hooks.shake(0.9);
        const fx = r.root.position.x + Math.sin(r.root.rotation.y) * 3;
        const fz = r.root.position.z + Math.cos(r.root.rotation.y) * 3;
        this.hooks.ring(fx, fz, 6, MIST);
        this.puffBurst(fx, fz, MIST_N, 4);
        for (let i = 0; i < (this.hooks.lowFx() ? 25 : 60); i++) {
          const a = Math.random() * Math.PI * 2;
          const s = 2 + Math.random() * 5;
          this.hooks.spark(fx + Math.cos(a) * 2, 0.15, fz + Math.sin(a) * 2, Math.cos(a) * s, 0.8 + Math.random() * 2, Math.sin(a) * s, 0.9 + Math.random() * 0.6, 0.15 + Math.random() * 0.12, Math.random() < 0.5 ? this.col.dust : this.col.mist, 2);
        }
      }
      if (t > 3.2) r.root.position.y -= dt * 0.9;
      if (t > 4.2) r.root.scale.setScalar(Math.max(0.001, r.root.scale.x * (1 - dt * 3)));
    }
    if (t > 5.2) {
      this.hooks.dispose(r);
      this.dying = null;
    }
  }
}

const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

function mergeTwo(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const pa = a.toNonIndexed().attributes.position.array as Float32Array;
  const pb = b.toNonIndexed().attributes.position.array as Float32Array;
  const out = new Float32Array(pa.length + pb.length);
  out.set(pa);
  out.set(pb, pa.length);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(out, 3));
  return g;
}
