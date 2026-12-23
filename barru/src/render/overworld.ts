// Grafica delle Terre di Pietranera: terreno dipinto in una texture a pixel, alberi, rocce,
// lapidi, recinti e rupi con mesh istanziate, case del villaggio, lampioni e luoghi notevoli.
import { crollata, rovina } from '../prima/rovine';
import * as THREE from 'three';
import { houseShopInfo } from '../game/shops';
import { G, O, REGIONS, REGION_IDS, type OverworldData } from '../game/overworld';
import { buildMondoScene, type MondoScene } from './mondo';
import { buildWatchtower } from './vedetta';
import { blocco, caso, cristallo, fattoMat, Forme, luceMat, masso, metalloMat, ombraCorta, ramo, rullo, stringi, tornito, type Fascia } from './forme';
import { abbaino, comignolo, emblema, finestra, FERRO, Lato, LEGNO, LEGNO_C, LEGNO_S, porta, tetto, timpano, vesti, type Falda } from './edifici';
import * as N from './natura';
import { Semina } from './semina';
import { materialeLiquido } from './acqua';
import { tappeto } from './interni';
import { glowMat as alonM, glowTex } from './fxtex';
import { costruisciTerreno, SFRANGIA, texRumore, texSuoli } from './terreno';
import { buildStable } from './stalla';
import { buildAvamposti } from './avamposti';
import { VEDETTA_SIDE } from '../game/vedetta';
import { MareVista } from './mare';
import { IsoleVista } from './isole';
import { barkTex, leafTex, needleTex, rockTex } from './worldtex';
import { riparo } from './riparo';

function rngFrom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}


/** Colore base del terreno di una casella. */
function groundColor(d: OverworldData, i: number): string {
  const r = REGIONS[REGION_IDS[d.region[i]] ?? 'prati'];
  switch (d.ground[i]) {
    case G.SENTIERO:
      return '#8a7350';
    case G.ACQUA:
      return '#2b4f6e';
    case G.FANGO:
      return '#4d4632';
    case G.PIETRA:
      return '#6d6a60';
    case G.CENERE:
      return '#4a3d37';
    case G.PALUDE:
      return '#3e4a33';
    case G.PONTE:
      return '#7a5532';
    case G.PIAZZA:
      return '#8b8478';
    case G.SABBIA:
      return '#c9a86a';
    case G.NEVE:
      return '#dfe8f0';
    case G.GHIACCIO:
      return '#9cc8e4';
    case G.MUSCHIO:
      return '#3e3456';
    case G.TAVOLATO:
      return '#7a5a38';
    case G.MARE:
      return '#1d4a63';
    default:
      return (i * 7) % 3 ? r.grass : r.grass2;
  }
}

/** i vetri di una casa dove non c'è più nessuno */
const BUIO = new THREE.MeshStandardMaterial({ color: '#10141a', roughness: 0.35 });

/** Piccola mappa: un pixel per casella, per l'HUD. */
export function minimapImage(d: OverworldData): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = d.w;
  cv.height = d.h;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(d.w, d.h);
  const col = new THREE.Color();
  const tw = d.watchtower;
  for (let i = 0; i < d.w * d.h; i++) {
    const o = d.obj[i];
    let c = groundColor(d, i);
    if (o === O.QUERCIA || o === O.ABETE) c = '#2c4422';
    else if (o === O.SECCO) c = '#4a4034';
    else if (o === O.ROCCIA || o === O.RUPE) c = '#3b3732';
    else if (o === O.CASA) c = '#a0503a';
    else if (o === O.AVAMPOSTO) c = '#d8c890';
    else if (o === O.BANCO) c = '#5a3a22';
    else if (o === O.EDIFICIO) c = '#8a7a8a';
    // la Torre di Guardia: pietra chiara con la terrazza di legno, si riconosce anche in piccolo
    if (tw && i % d.w >= tw.stairX && i % d.w < tw.x0 + VEDETTA_SIDE && Math.floor(i / d.w) >= tw.y0 && Math.floor(i / d.w) < tw.y0 + VEDETTA_SIDE) {
      const tx = i % d.w;
      const ty = Math.floor(i / d.w);
      const deck = tx > tw.x0 && tx < tw.x0 + VEDETTA_SIDE - 1 && ty > tw.y0 && ty < tw.y0 + VEDETTA_SIDE - 1;
      c = tx < tw.x0 ? (ty > tw.y0 ? '#7a7264' : c) : deck ? '#a0703c' : '#c8bca4';
    }
    else if (o === O.LAPIDE || o === O.ROVINA) c = '#77736a';
    else if (o === O.CACTUS) c = '#4a7a3a';
    else if (o === O.PINO_NEVE) c = '#3a5a52';
    else if (o === O.GHIACCIOLO) c = '#bfe8ff';
    else if (o === O.FUNGO_GIGANTE) c = '#7a3a9a';
    const rgb = col.set(c).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
    img.data[i * 4] = rgb.r * 255;
    img.data[i * 4 + 1] = rgb.g * 255;
    img.data[i * 4 + 2] = rgb.b * 255;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

interface Batch {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  items: { m: THREE.Matrix4; c: THREE.Color }[];
}

export interface OverworldScene {
  group: THREE.Group;
  lamps: { x: number; z: number; flame: THREE.Mesh }[];
  /** acqua: il velo dei riflessi, che luccica */
  water: THREE.Texture | null;
  waterMat: THREE.ShaderMaterial | null;
  /** punti da cui sale fumo (cratere, comignoli) */
  smoke: { x: number; y: number; z: number; color: string }[];
  /**
   * case: muri e tetto diventano trasparenti quando coprono l'eroe. Nelle botteghe aperte `top`
   * (tetto e muro verso la camera) si sbiadisce anche quando l'eroe è dentro.
   */
  /** piante, sassi e cose ripetute: `tick` a ogni fotogramma tiene pronte quelle in vista */
  natura: Semina;
  /** parti vive del mondo nuovo (acqua della cascata, rune della torre, lucciole, pale) */
  mondo: MondoScene;
  houses: { meshes: THREE.Mesh[]; top: THREE.Mesh[]; x0: number; x1: number; z0: number; z1: number; fade: number; fadeTop: number; open: boolean }[];
  /** il mare a est e le sue isole */
  mare: MareVista | null;
  isole: IsoleVista | null;
  /** un pezzetto per ogni materiale del mondo (anche da velato): per compilare tutto prima di giocare */
  campioni: () => THREE.Object3D[];
}

let cache: { d: OverworldData; scene: OverworldScene } | null = null;
let cantiere: { d: OverworldData; giro: Generator<void, OverworldScene> } | null = null;

/** quante chiamate servono circa: solo per la barra di avanzamento */
export const passiOverworld = (d: OverworldData) => Math.floor(d.h / 20) + Math.floor(d.h / 64) + d.houses.length + 52 + (d.avamposti?.length ?? 0) + 1;

/**
 * Costruisce il mondo una volta sola, un pezzetto per chiamata: così si può fare mentre si guarda il
 * menu, o sotto la schermata di caricamento, senza bloccare lo schermo. Vero quando è finito.
 */
export function avanzaOverworld(d: OverworldData, flame: (color: string) => THREE.Mesh): boolean {
  if (cache?.d === d) return true;
  if (cantiere?.d !== d) cantiere = { d, giro: buildOnce(d, flame) };
  const r = cantiere.giro.next();
  if (!r.done) return false;
  cache = { d, scene: r.value };
  cantiere = null;
  return true;
}

/** Il mondo pronto (finisce qui, tutto insieme, quello che manca ancora). */
/** La mappa è cambiata: si butta il mondo costruito, alla prossima si rifà. */
export function dimenticaOverworld() {
  cache?.scene.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && !m.geometry.userData.shared) m.geometry.dispose();
  });
  cache = null;
}
export function buildOverworld(d: OverworldData, flame: (color: string) => THREE.Mesh): OverworldScene {
  while (!avanzaOverworld(d, flame));
  return cache!.scene;
}

function* buildOnce(d: OverworldData, flame: (color: string) => THREE.Mesh): Generator<void, OverworldScene> {
  const group = new THREE.Group();
  const rnd = rngFrom(97);
  const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...extra });

  texSuoli();
  yield;
  // terreno: a pezzi di CHUNK caselle (una texture unica sarebbe troppo grande per i telefoni)
  group.add(costruisciTerreno(d.mare?.costa ?? d).mesh);
  yield;
  // bordo del mondo: un prato scuro tutto intorno, così oltre la mappa non c'è il vuoto
  // (a est no: lì c'è il mare)
  const terraW = d.mare?.costa.w ?? d.w;
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(terraW + (d.mare ? 40 : 80), d.h + 80, 28, 24), std('#1d2a18'));
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(d.mare ? (terraW - 40) / 2 : d.w / 2, -0.02, d.h / 2);
  group.add(skirt);

  // superficie dell'acqua e delle pozzanghere: increspature che si muovono, il cielo riflesso e
  // il luccichio del sole o della luna (con la scia lunga sul lago). Una maschera dice dove:
  // R = acqua, G = pozzanghere sul fango e qua e là sui sentieri, B = rumore per i brillii.
  let water: THREE.Texture | null = null;
  let waterMat: THREE.ShaderMaterial | null = null;
  {
    // 2 pixel per quadretto (come il vecchio velo: poca memoria sui telefoni); con il filtro
    // morbido le pozzanghere vengono macchie tonde, non quadretti
    const S = 2;
    const cv = document.createElement('canvas');
    cv.width = d.w * S;
    cv.height = d.h * S;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(cv.width, cv.height);
    const D = img.data;
    const wr = rngFrom(7);
    for (let i = 0; i < D.length; i += 4) {
      D[i + 2] = Math.floor(wr() * 255);
      D[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#ff0000';
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) if (d.ground[y * d.w + x] === G.ACQUA) g.fillRect(x * S, y * S, S, S);
    yield;
    g.fillStyle = '#00ff00';
    // dove serve la superficie: solo i quadretti d'acqua e quelli con una pozzanghera
    const surf = new Uint8Array(d.w * d.h);
    for (let i = 0; i < surf.length; i++) if (d.ground[i] === G.ACQUA) for (const j of [i, i - 1, i + 1, i - d.w, i + d.w, i - d.w - 1, i - d.w + 1, i + d.w - 1, i + d.w + 1]) if (j >= 0 && j < surf.length) surf[j] = 1;
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        const k = d.ground[y * d.w + x];
        const chance = k === G.FANGO ? 0.4 : k === G.SENTIERO ? 0.04 : 0;
        if (!chance || wr() >= chance) continue;
        surf[y * d.w + x] = 1;
        // la macchia può sbordare nel quadretto accanto
        if (x + 1 < d.w) surf[y * d.w + x + 1] = 1;
        if (x > 0) surf[y * d.w + x - 1] = 1;
        if (y + 1 < d.h) surf[(y + 1) * d.w + x] = 1;
        if (y > 0) surf[(y - 1) * d.w + x] = 1;
        // una o due macchie tonde, a volte unite in una pozza allungata
        const n = wr() < 0.4 ? 2 : 1;
        let px = x * S + 0.5 + wr() * (S - 1);
        let py = y * S + 0.5 + wr() * (S - 1);
        for (let i = 0; i < n; i++) {
          g.beginPath();
          g.ellipse(px, py, 0.6 + wr() * 0.5, 0.45 + wr() * 0.35, wr() * Math.PI, 0, Math.PI * 2);
          g.fill();
          px += (wr() - 0.5) * 1.2;
          py += (wr() - 0.5) * 0.8;
        }
      }
    yield;
    water = new THREE.CanvasTexture(cv);
    water.magFilter = water.minFilter = THREE.LinearFilter;
    water.generateMipmaps = false;
    water.colorSpace = THREE.NoColorSpace;
    waterMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          tMask: { value: null },
          uRumore: { value: null },
          uLati: { value: new THREE.Vector2(d.w, d.h) },
          time: { value: 0 },
          lDir: { value: new THREE.Vector3(0, 1, 0) },
          lCol: { value: new THREE.Color(1, 1, 1) },
          glint: { value: 2 },
          glintPow: { value: 200 },
          skyCol: { value: new THREE.Color('#a4c0ff') },
          wet: { value: 0 },
        },
      ]),
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      fog: true,
    });
    waterMat.uniforms.tMask.value = water;
    waterMat.uniforms.uRumore.value = texRumore();
    waterMat.userData.steady = true;
    // un rettangolo per ogni tratto di riga con acqua o pozzanghere, non un velo su tutta la
    // mappa: il resto del prato non paga il disegno dell'acqua
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let y = 0; y < d.h; y++) {
      let x = 0;
      while (x < d.w) {
        if (!surf[y * d.w + x]) {
          x++;
          continue;
        }
        const x0 = x;
        while (x < d.w && surf[y * d.w + x]) x++;
        const b = pos.length / 3;
        for (const [px, pz] of [[x0, y], [x, y], [x, y + 1], [x0, y + 1]]) {
          pos.push(px, 0.015, pz);
          uvs.push(px / d.w, 1 - pz / d.h);
        }
        idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    wg.setIndex(idx);
    wg.computeBoundingSphere();
    const wm = new THREE.Mesh(wg, waterMat);
    wm.receiveShadow = false;
    group.add(wm);
  }

  const batches = new Map<string, Batch>();
  // la parte prima dei due punti dice che cos'è (chioma, cono, ciuffo...), quella dopo la variante
  const batch = (key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material) => {
    let b = batches.get(key);
    if (!b) batches.set(key, (b = { geo: geo(), mat: mat(), items: [] }));
    return b;
  };
  // tutto ciò che è costruito: pezzi dipinti a vertici, fusi per riquadri (vedi forme.ts)
  const fatto = new Forme();
  const luci = new Forme(true);
  /** dove vanno i pezzi costruiti adesso: il mondo, o la parte di un edificio che sbiadisce */
  let F = fatto;
  type Pezzo = { fatto: 'cubo' | 'legno' | 'pietra' | 'cilindro' | 'sfera' | 'luce' | 'canna' };
  const dummy = new THREE.Object3D();
  // edifici uguali: si costruisce il primo nell'origine, gli altri ne riusano la geometria.
  // `registro` ricorda le piante attorno, da ripetere con lo scarto (OX, OZ)
  type Messa = [Batch, number, number, number, number, number, number, number, number, number, string, number];
  let OX = 0;
  let OZ = 0;
  let registro: Messa[] | null = null;
  const put = (b: Batch | Pezzo, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number, color: string, k = 1) => {
    if ('fatto' in b) {
      const o = { rx, ry, rz, k };
      switch (b.fatto) {
        case 'cubo':
          return void F.pezzo(blocco(sx, sy, sz), x, y, z, color, o);
        case 'legno':
          return void F.pezzo(blocco(sx, sy, sz), x, y, z, color, { ...o, f: 'legno' });
        case 'pietra':
          return void F.pezzo(blocco(sx, sy, sz), x, y, z, color, { ...o, f: 'pietra' });
        case 'cilindro':
          return void F.pezzo(rullo(sx / 2, sz / 2, sy, Math.max(sx, sz) > 0.3 ? 10 : 7), x, y, z, color, { ...o, f: Math.max(sx, sz) > 0.3 ? 'legno' : 'liscio' });
        case 'canna':
          return void F.pezzo(rullo(0.0275 * sx, 0.0275 * sz, sy, 5), x, y, z, color, o);
        case 'sfera':
          return void F.pezzo(new THREE.IcosahedronGeometry(0.5, 1).scale(sx, sy, sz), x, y, z, color, o);
        default:
          return void luci.pezzo(sy < 0.02 || Math.min(sx, sz) < 0.08 ? new THREE.OctahedronGeometry(0.5, 0).scale(sx, sy, sz) : new THREE.IcosahedronGeometry(0.5, 1).scale(sx, sy, sz), x, y, z, color, o);
      }
    }
    registro?.push([b, x, y, z, rx, ry, rz, sx, sy, sz, color, k]);
    dummy.position.set(x + OX, y, z + OZ);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    b.items.push({ m: dummy.matrix.clone(), c: new THREE.Color(color).multiplyScalar(k) });
  };
  // materiali della natura: pochi e condivisi, con l'ombra e la luce già dipinte sui vertici
  const nat = (map: THREE.Texture | null, extra: THREE.MeshStandardMaterialParameters = {}) => {
    // coordinate a misura di mondo: la texture si ripete
    if (map) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      // da vicino restano pixel netti; quando un pixel di foglia è più piccolo di uno di schermo si
      // sfuma: altrimenti, con la camera che scorre, le chiome luccicavano
      map.generateMipmaps = true;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      // foglie e grana sono fitte: ingrandite in modo morbido non tremano mentre si cammina
      map.magFilter = THREE.LinearFilter;
      map.needsUpdate = true;
    }
    const m = std('#ffffff', { map, vertexColors: true, shadowSide: THREE.DoubleSide, ...extra });
    return () => m;
  };
  const leafM = leafTex(), needleM = needleTex(), barkM = barkTex(), rockM0 = rockTex();
  const cortecciaM = nat(barkM);
  const liscioM = nat(null);
  const foglieM = nat(leafM, { flatShading: false, roughness: 1 });
  const chiome = [0, 1, 2].map((v) => batch('chioma:' + v, () => N.chioma(v), foglieM));
  const grandi = [0, 1, 2].map((v) => batch('chioma:g' + v, () => N.chioma(v, 1.7), foglieM));
  const coni = [0, 1].map((v) => batch('cono:' + v, () => N.abete(v, false), nat(needleM)));
  const pini = [0, 1].map((v) => batch('pino:' + v, () => N.abete(v, true), nat(needleM)));
  const fustoQ = batch('fusto:q', N.troncoQuercia, cortecciaM);
  const fustoA = batch('fusto:a', N.troncoAbete, cortecciaM);
  const secchi = [0, 1].map((v) => batch('fusto:s' + v, () => N.secco(v), cortecciaM));
  const rocce = [0, 1, 2].map((v) => batch('sasso:' + v, () => N.roccia(v), nat(rockM0)));
  const rupi = [0, 1].map((v) => batch('rupe:' + v, () => N.rupe(v, true), nat(rockM0)));
  const rupiC = [0, 1].map((v) => batch('rupe:c' + v, () => N.rupe(v, false), nat(rockM0)));
  const lapidi = [0, 1, 2, 3].map((v) => batch('tomba:' + v, () => N.lapide(v), nat(rockM0)));
  const rovine = [0, 1, 2].map((v) => batch('rovina:' + v, () => N.rovina(v), nat(rockM0)));
  const tuft = batch('ciuffo', () => N.ciuffo(), liscioM);
  const bushes = [0, 1].map((v) => batch('cespuglio:' + v, () => N.cespuglio(v), foglieM));
  const bush = bushes[0];
  const bacche = batch('bacche', N.bacche, liscioM);
  const corolla = batch('corolla', N.corolla, liscioM);
  const stelo = batch('stelo', N.stelo, liscioM);
  const canne = batch('canne', N.canne, liscioM);
  const resti = [0, 1].map((v) => batch('ossa:' + v, () => N.ossa(v), liscioM));
  const cactus = [0, 1, 2].map((v) => batch('cactus:' + v, () => N.cactus(v), liscioM));
  const ghiacci = [0, 1].map((v) => batch('ghiaccio:' + v, () => N.ghiaccio(v), nat(null, { roughness: 0.25, emissive: '#1c4a66' })));
  const cumulo = batch('cumulo', N.cumulo, liscioM);
  const gamboG = batch('gambo', N.gamboGigante, cortecciaM);
  const cappelloG = batch('cappello', N.cappelloGigante, nat(leafM));
  const accesoM = nat(null, { emissive: '#3a5a4a' });
  const macchieG = batch('macchie', N.macchieGigante, accesoM);
  const sporeG = batch('sporeg', N.sporeGambi, liscioM);
  const sporeP = batch('sporep', N.sporePunte, accesoM);
  const mush = batch('fungo', N.fungoCappello, liscioM);
  const mushG = batch('fungog', N.fungoGambo, liscioM);
  const pali = batch('palo', N.palo, cortecciaM);
  const traverse = batch('traversa', N.traversa, cortecciaM);
  const box: Pezzo = { fatto: 'cubo' };
  const stone: Pezzo = { fatto: 'pietra' };
  const wood: Pezzo = { fatto: 'legno' };
  const stick: Pezzo = { fatto: 'canna' };

  yield;
  const isObj = (x: number, y: number, o: number) => x >= 0 && y >= 0 && x < d.w && y < d.h && d.obj[y * d.w + x] === o;

  for (let y = 0; y < d.h; y++) {
    if (y % 20 === 19) yield;
    for (let x = 0; x < d.w; x++) {
      const i = y * d.w + x;
      const o = d.obj[i];
      // ciuffi d'erba in rilievo sui prati liberi, a gruppetti: fitti in certe zone, radi in altre
      if (!o && d.ground[i] === G.ERBA && rnd() < 0.3) {
        const reg0 = REGIONS[REGION_IDS[d.region[i]] ?? 'prati'];
        const s0 = 0.8 + rnd() * 0.75;
        put(tuft, x + 0.2 + rnd() * 0.6, 0, y + 0.2 + rnd() * 0.6, 0, rnd() * 6.28, 0, s0 * 1.15, s0, s0 * 1.15, reg0.grass, 1.0 + rnd() * 0.25);
      }
      if (!o) continue;
      const reg = REGION_IDS[d.region[i]] ?? 'prati';
      const cx = x + 0.5 + (rnd() - 0.5) * 0.3;
      const cz = y + 0.5 + (rnd() - 0.5) * 0.3;
      const s = 0.85 + rnd() * 0.35;
      const ry = rnd() * Math.PI * 2;
      switch (o) {
        case O.QUERCIA: {
          put(fustoQ, cx, 0.5 * s, cz, 0, ry, 0, s, s, s, reg === 'palude' ? '#5a5238' : '#6b4a2e');
          const leaf = reg === 'palude' ? '#566632' : reg === 'cenere' ? '#74623a' : rnd() < 0.15 ? '#66802f' : '#467232';
          const v = Math.floor(caso(x, y) * 3);
          put(chiome[v], cx, 1.46 * s, cz, 0, ry, 0, s * (0.88 + rnd() * 0.14), s * (0.95 + rnd() * 0.15), s * (0.88 + rnd() * 0.14), leaf, 0.9 + rnd() * 0.3);
          break;
        }
        case O.ABETE:
        case O.PINO_NEVE: {
          const neve = o === O.PINO_NEVE;
          const v = caso(x, y) < 0.6 ? 0 : 1;
          put(fustoA, cx, 0.3 * s, cz, 0, ry, 0, s * 0.8, s * 0.6, s * 0.8, '#5c3f2a');
          put((neve ? pini : coni)[v], cx, 1.15 * s, cz, 0, ry, 0, s, s * (1.08 + caso(y, x) * 0.24), s, neve ? '#ffffff' : '#2f5e38', neve ? 1 : 0.82 + rnd() * 0.4);
          break;
        }
        case O.SECCO: {
          const v = caso(x, y) < 0.5 ? 0 : 1;
          put(secchi[v], cx, 0, cz, (rnd() - 0.5) * 0.12, ry, (rnd() - 0.5) * 0.12, s * 0.92, s * (0.95 + rnd() * 0.2), s * 0.92, reg === 'cenere' ? '#4a3c36' : reg === 'palude' ? '#5c5340' : '#665a4a', 0.85 + rnd() * 0.3);
          break;
        }
        case O.ROCCIA: {
          const c = reg === 'cenere' ? '#4a403a' : reg === 'cimitero' ? '#6a6a70' : reg === 'dune' ? '#a8865a' : reg === 'gelo' ? '#8a96a4' : reg === 'selva' ? '#4e4660' : '#77756c';
          put(rocce[Math.floor(caso(x, y) * 3)], cx, 0, cz, 0, ry, 0, s, s * (0.8 + rnd() * 0.25), s, c, 0.95 + rnd() * 0.3);
          break;
        }
        case O.LAPIDE:
          put(lapidi[Math.min(3, Math.floor(caso(x, y) * 4))], x + 0.5, -0.02, y + 0.42, (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.14, 1, 0.95 + rnd() * 0.2, 1, '#85858e', 0.85 + rnd() * 0.3);
          break;
        case O.ROVINA: {
          const hgt = 0.7 + rnd() * 1.5;
          const v = hgt > 1.5 ? 0 : caso(x, y) < 0.35 ? 0 : caso(x, y) < 0.7 ? 1 : 2;
          put(rovine[v], x + 0.5, hgt / 2, y + 0.5, 0, (rnd() - 0.5) * 0.3, 0, 0.95, hgt, 0.95, '#8d8778', 0.85 + rnd() * 0.3);
          break;
        }
        case O.RECINTO: {
          // un palo per casella; le traverse vanno verso ogni recinto vicino, anche in obliquo
          // (in diagonale solo se nessun lato dritto chiude già l'angolo: niente triangoli)
          const F = (dx: number, dy: number) => isObj(x + dx, y + dy, O.RECINTO);
          const links: [number, number][] = [];
          if (F(1, 0)) links.push([1, 0]);
          if (F(0, 1)) links.push([0, 1]);
          if (F(1, 1) && !F(1, 0) && !F(0, 1)) links.push([1, 1]);
          if (F(-1, 1) && !F(-1, 0) && !F(0, 1)) links.push([-1, 1]);
          const lone = !links.length && !F(-1, 0) && !F(0, -1) && !F(-1, -1) && !F(1, -1);
          if (lone) links.push([0.5, 0]);
          for (const [dx, dy] of links) {
            const len = Math.hypot(dx, dy);
            const ang = -Math.atan2(dy, dx);
            const mx = x + 0.5 + (lone ? 0 : dx / 2);
            const mz = y + 0.5 + (lone ? 0 : dy / 2);
            const l = lone ? 1 : len + 0.04;
            const w0 = (caso(x, y) - 0.5) * 0.05;
            put(traverse, mx, 0.46 + w0, mz, 0, ang, w0, l + 0.1, 1.05, 1, '#94683e', 0.9 + caso(y, x) * 0.25);
            put(traverse, mx, 0.23 - w0, mz, 0, ang, -w0, l + 0.1, 1.05, 1, '#835a34', 0.9 + caso(x, y) * 0.2);
          }
          put(pali, x + 0.5, 0, y + 0.5, (caso(x, y, 2) - 0.5) * 0.12, caso(x, y) * 6, (caso(x, y, 3) - 0.5) * 0.12, 1, 0.95 + caso(y, x) * 0.2, 1, '#7a5636');
          break;
        }
        case O.RUPE: {
          const edge = !isObj(x - 1, y, O.RUPE) || !isObj(x + 1, y, O.RUPE) || !isObj(x, y - 1, O.RUPE) || !isObj(x, y + 1, O.RUPE);
          const c = reg === 'cenere' ? '#5a4a42' : reg === 'cimitero' ? '#555560' : reg === 'palude' ? '#4a4e44' : reg === 'dune' ? '#a07a4e' : reg === 'gelo' ? '#7a8898' : reg === 'selva' ? '#463e58' : '#66625a';
          const hgt = edge ? 1.4 + rnd() * 0.9 : 2 + rnd() * 0.6;
          put((edge ? rupi : rupiC)[caso(x, y) < 0.5 ? 0 : 1], x + 0.5, hgt / 2 - 0.02, y + 0.5, 0, (Math.floor(caso(y, x) * 4) * Math.PI) / 2, 0, 1.02, hgt, 1.02, c, 1 + rnd() * 0.3);
          // un masso franato ai piedi, sul lato aperto verso la camera
          if (edge && rnd() < 0.5 && !isObj(x, y + 1, O.RUPE)) put(rocce[1], x + 0.5, -0.03, y + 0.86, 0, ry, 0, 0.5, 0.42, 0.4, c, 1.05);
          break;
        }
        case O.CESPUGLIO:
          {
            const v = caso(x, y) < 0.5 ? 0 : 1;
            const bs = s * 1.2;
            put(bushes[v], cx, 0.2 * bs, cz, 0, ry, 0, bs, bs * (0.8 + rnd() * 0.3), bs, reg === 'cenere' ? '#6e5a38' : reg === 'palude' ? '#526a34' : '#487434', 0.85 + rnd() * 0.4);
            if (reg !== 'cenere' && caso(y, x) < 0.3) put(bacche, cx, 0.2 * bs, cz, 0, ry, 0, bs, bs, bs, caso(x, y, 4) < 0.5 ? '#e0405a' : '#f0a83a', 1.1);
          }
          break;
        case O.FIORI: {
          const cols = ['#cdb048', '#c06a82', '#b9b5aa', '#8670b8'];
          // un colore domina il mazzo: si legge come una macchia fiorita, non come coriandoli
          const main = Math.floor(caso(x >> 1, y >> 1) * 4);
          for (let k = 0; k < 5; k++) {
            const fx = x + 0.12 + rnd() * 0.76, fz = y + 0.12 + rnd() * 0.76, fs = 0.62 + rnd() * 0.36;
            put(stelo, fx, 0, fz, 0, rnd() * 6, 0, fs, fs, fs, '#5a9a3a');
            put(corolla, fx, 0.2 * fs, fz, 0.35, k * 1.3, 0.1, fs, fs, fs, cols[k === 4 ? (main + 1) % 4 : main]);
          }
          break;
        }
        case O.CANNE:
          put(canne, cx, 0, cz, 0, ry, 0, s, 0.85 + rnd() * 0.4, s, '#8a9c4e', 0.85 + rnd() * 0.4);
          break;
        case O.OSSA:
          put(resti[caso(x, y) < 0.45 ? 0 : 1], cx, 0, cz, 0, ry, 0, 1.1, 1.1, 1.1, '#c9bda4');
          break;
        case O.CACTUS: {
          const h = 1.15 + rnd() * 0.65;
          const g = rnd() < 0.5 ? '#5a9048' : '#4e8250';
          const w = 0.95 + rnd() * 0.25;
          put(cactus[Math.floor(caso(x, y) * 3)], cx, 0, cz, 0, ry, 0, w, h, w, g);
          put(corolla, cx, h - 0.01, cz, 0, ry, 0, 1.3, 1.6, 1.3, rnd() < 0.5 ? '#ff6a8a' : '#ffb03f', 1.1);
          break;
        }
        case O.GHIACCIOLO:
          put(ghiacci[caso(x, y) < 0.5 ? 0 : 1], cx, 0, cz, 0, ry, 0, s, s * (0.85 + rnd() * 0.4), s, '#bfe8ff', 1.05);
          break;
        case O.FUNGO_GIGANTE: {
          // gambo panciuto con l'anello, cappello a campana con le macchie che brillano
          const h = (1.2 + rnd() * 0.8) * s;
          const cap = rnd() < 0.5 ? '#9a4ac0' : '#3f86bc';
          const cw = s * (1.0 + caso(x, y) * 0.3);
          put(gamboG, cx, h / 2, cz, 0, ry, 0, s * 1.25, h, s * 1.25, '#e4d8cc', 0.95);
          put(cappelloG, cx, h, cz, (rnd() - 0.5) * 0.2, ry, (rnd() - 0.5) * 0.2, cw, s * 1.05, cw, cap, 0.95 + rnd() * 0.25);
          const it = cappelloG.items[cappelloG.items.length - 1];
          macchieG.items.push({ m: it.m, c: new THREE.Color('#8dffc0').multiplyScalar(1.3) });
          break;
        }
        case O.CUMULO:
          put(cumulo, cx, -0.01, cz, 0, ry, 0, s * 1.25, s * 0.7, s * 1.1, '#f6faff', 1);
          if (rnd() < 0.5) put(cumulo, cx + 0.3, -0.01, cz - 0.22, 0, ry + 2, 0, s * 0.7, s * 0.5, s * 0.7, '#eef4fc', 1);
          break;
        case O.SPORE: {
          const sv = 0.85 + rnd() * 0.5;
          put(sporeG, cx, 0, cz, 0, ry, 0, sv, sv, sv, '#8a7aa8');
          put(sporeP, cx, 0, cz, 0, ry, 0, sv, sv, sv, rnd() < 0.6 ? '#7dffb0' : '#d09aff', 1.5);
          break;
        }
        case O.FUNGHI:
          for (let k = 0; k < 3; k++) {
            const fx = x + 0.2 + rnd() * 0.6;
            const fz = y + 0.2 + rnd() * 0.6;
            const fs = 0.75 + caso(x, y, k) * 0.45;
            put(mushG, fx, 0, fz, 0, 0, 0, fs, fs, fs, '#f0e6d0');
            put(mush, fx, 0.13 * fs, fz, 0.12, k * 2, 0.06, fs, fs, fs, rnd() < 0.5 ? '#b83a30' : '#a87c44');
          }
          break;
      }
    }
  }
  yield;

  // ── sponde: sassi e giunchi sul bordo dell'acqua (nella casella d'acqua, dove non si cammina),
  // ninfee nelle acque ferme; ponti e pontili: palafitte e ringhiere sul lato dell'acqua
  {
    const gr = (x: number, y: number) => (x < 0 || y < 0 || x >= d.w || y >= d.h ? -1 : d.ground[y * d.w + x]);
    const asse = (x: number, y: number) => gr(x, y) === G.PONTE || gr(x, y) === G.TAVOLATO;
    const sasso = batch('sponda', () => N.sponda(), nat(rockM0));
    const ninfea = batch('ninfea', N.ninfea, liscioM);
    for (let y = 1; y < d.h - 1; y++) {
      if (y % 64 === 0) yield;
      for (let x = 1; x < d.w - 1; x++) {
        const k = gr(x, y);
        if (k === G.ACQUA && !d.obj[y * d.w + x]) {
          const reg = REGION_IDS[d.region[y * d.w + x]] ?? 'prati';
          let riva = false;
          for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
            const q = gr(x + dx, y + dy);
            if (q === G.ACQUA || q < 0 || q === G.PONTE || q === G.TAVOLATO) continue;
            riva = true;
            if (caso(x * 2 + dx, y * 2 + dy, 3) > 0.62) continue;
            const c = reg === 'dune' ? '#b8986a' : reg === 'gelo' ? '#c4d4e2' : reg === 'cenere' ? '#574a44' : reg === 'selva' ? '#5e5272' : reg === 'palude' ? '#64685a' : '#85827a';
            put(sasso, x + 0.5 + dx * 0.42 + (dx ? 0 : (caso(x, y, 5) - 0.5) * 0.4), -0.03, y + 0.5 + dy * 0.42 + (dy ? 0 : (caso(x, y, 6) - 0.5) * 0.4), 0, dx ? Math.PI / 2 + caso(x, y) : caso(x, y), 0, 0.8 + caso(y, x) * 0.5, 0.75 + caso(x, y, 7) * 0.5, 0.9, c, 0.9 + caso(y, x, 2) * 0.3);
          }
          if (riva && reg !== 'gelo' && reg !== 'dune' && caso(x, y, 11) < 0.2) put(canne, x + 0.5, -0.02, y + 0.5, 0, caso(x, y) * 6, 0, 0.8, 0.85, 0.8, '#7c9046', 1);
          else if (!riva && reg !== 'gelo' && reg !== 'cenere' && reg !== 'dune' && caso(x, y, 12) < 0.1) put(ninfea, x + 0.5, 0.03, y + 0.5, 0, caso(x, y) * 6, 0, 1, 1, 1, '#4c8a4a', 0.9 + caso(y, x) * 0.3);
        } else if (asse(x, y)) {
          for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
            if (gr(x + dx, y + dy) !== G.ACQUA) continue;
            // palo e corrimano appena oltre il bordo, sull'acqua: il passaggio resta largo uguale
            const px = x + 0.5 + dx * 0.56, pz = y + 0.5 + dy * 0.56;
            const lungo = dx === 0;
            const e = (x + y) % 2 === 0;
            put(traverse, px, 0.42, pz, 0, lungo ? 0 : Math.PI / 2, 0, 1.03, 1.1, 1.1, '#8a6038', 1.05);
            put(traverse, px, 0.05, pz, 0, lungo ? 0 : Math.PI / 2, 0, 1.03, 1.7, 1.7, '#6a4628', 0.9);
            if (e) put(pali, px, -0.1, pz, 0, caso(x, y) * 6, 0, 1.1, 0.95, 1.1, '#6e4a2c', 1);
          }
        }
      }
    }
  }
  const lamps: OverworldScene['lamps'] = [];
  const houseFades: OverworldScene['houses'] = [];
  // case: muri, tetto a due falde, porta e comignolo
  const smoke: OverworldScene['smoke'] = [];
  /**
   * Lanterna di ferro attorno a una fiamma: base, coperchio, quattro montanti e l'anello in cima.
   * `hang` = quota della trave/del soffitto da cui pende con una catenella; senza, la lanterna
   * poggia sul supporto che le sta sotto (palo, mensola). Restituisce la quota del suo anello.
   */
  const lantern = (x: number, y: number, z: number, color: string, scale = 0.7, hang?: number) => {
    const f = flame(color);
    // piccola: sta dentro il vetro della lanterna
    f.userData.s = scale * 0.62;
    f.scale.setScalar(scale * 0.62);
    f.position.set(x, y - 0.02, z);
    group.add(f);
    lamps.push({ x, z, flame: f });
    const hh = 0.26 * scale;
    const w = 0.1 + scale * 0.1;
    const y0 = y - hh / 2 - 0.03;
    const y1 = y + hh / 2 + 0.02;
    put(box, x, y0, z, 0, 0, 0, w, 0.03, w, '#2a2622');
    put(box, x, y1, z, 0, Math.PI / 4, 0, w * 0.95, 0.035, w * 0.95, '#2a2622');
    put(box, x, y1 + 0.04, z, 0, Math.PI / 4, 0, w * 0.5, 0.05, w * 0.5, '#2a2622');
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(box, x + (ox * w) / 2.2, (y0 + y1) / 2, z + (oz * w) / 2.2, 0, 0, 0, 0.018, y1 - y0, 0.018, '#2a2622');
    const top = y1 + 0.065;
    put(stick, x, top + 0.02, z, Math.PI / 2, 0, 0, 1.2, 0.05, 1.2, '#2a2622');
    if (hang !== undefined && hang > top + 0.02) put(stick, x, (top + hang) / 2, z, 0, 0, 0, 0.5, hang - top, 0.5, '#2a2622');
    return top;
  };
  /** cassa di assi con i listelli agli spigoli e la croce sul davanti */
  const cassa = (f: Forme, x: number, y: number, z: number, s: number, ry: number) => {
    const c = Math.cos(ry), n = Math.sin(ry);
    const at = (dx: number, dy: number, dz: number, w: number, h: number, dd: number, col: string, rz = 0) => f.asse(w * s, h * s, dd * s, x + (dx * c + dz * n) * s, y + (dy + 0.5) * s, z + (-dx * n + dz * c) * s, col, { ry, rz, ord: 'YXZ' });
    at(0, 0, 0, 0.92, 0.92, 0.92, '#9a7044');
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        at(a * 0.45, 0, b * 0.45, 0.13, 1, 0.13, '#6e4a2a');
        at(0, a * 0.44, b * 0.46, 1, 0.13, 0.1, '#7d5632');
        at(a * 0.46, b * 0.44, 0, 0.1, 0.13, 1, '#7d5632');
      }
      at(0, 0, a * 0.465, 1.05, 0.11, 0.06, '#7d5632', 0.78);
    }
  };
  /** botte panciuta: doghe a due toni, cerchi di ferro e coperchio incassato */
  const botte = (f: Forme, x: number, y: number, z: number, r: number, h: number, sdraiata = false, col = '#8a5a34') => {
    const o = sdraiata ? { rx: Math.PI / 2 } : {};
    const yy = sdraiata ? y : y + h / 2;
    f.pezzo(tornito([[0, -h * 0.46], [r * 0.74, -h * 0.46], [r * 0.76, -h * 0.5], [r * 0.84, -h * 0.5], [r, -h * 0.16], [r, h * 0.16], [r * 0.84, h * 0.5], [r * 0.76, h * 0.5], [r * 0.74, h * 0.46], [0, h * 0.46]], 10), x, yy, z, col, { ...o, f: 'legno' });
    for (const [q, k] of [[-0.38, 0.9], [-0.15, 1.015], [0.15, 1.015], [0.38, 0.9]]) {
      const g = tornito([[r * k * 0.98, -0.024], [r * k + 0.012, -0.022], [r * k + 0.012, 0.022], [r * k * 0.98, 0.024]], 10);
      if (sdraiata) f.pezzo(g, x, yy, z + q * h, '#4a4a52', o);
      else f.pezzo(g, x, yy + q * h, z, '#4a4a52');
    }
  };
  /** sacco legato in cima */
  const sacco = (f: Forme, x: number, z: number, col: string, s = 1, y = 0) => {
    f.pezzo(tornito([[0, 0], [0.17 * s, 0.0], [0.2 * s, 0.1 * s], [0.16 * s, 0.26 * s], [0.06 * s, 0.33 * s], [0.1 * s, 0.4 * s], [0, 0.38 * s]], 8, 1, 0.86), x, y, z, col, { f: 'intonaco', p: { giu: 0.6, su: 1.1 } });
    f.pezzo(tornito([[0.062 * s, -0.018], [0.08 * s, 0], [0.062 * s, 0.018]], 7), x, y + 0.33 * s, z, '#8a5a34');
  };
  const cyl: Pezzo = { fatto: 'cilindro' };
  const glowB: Pezzo = { fatto: 'luce' };
  /** boccale di sidro con la schiuma e il manico */
  const boccale = (x: number, y: number, z: number, k = 1) => {
    F.pezzo(tornito([[0, 0], [0.055 * k, 0], [0.062 * k, 0.02 * k], [0.055 * k, 0.15 * k], [0, 0.15 * k]], 8), x, y, z, '#d0a030', { p: { su: 1.35 } });
    F.pezzo(tornito([[0.05 * k, 0], [0.066 * k, 0.015 * k], [0.05 * k, 0.045 * k], [0, 0.05 * k]], 8), x, y + 0.145 * k, z, '#faf4e2');
    F.pezzo(ramo([[0.055 * k, 0.12 * k, 0], [0.105 * k, 0.1 * k, 0], [0.06 * k, 0.03 * k, 0]], [0.011 * k, 0.012 * k, 0.011 * k], 4), x, y, z, '#a87a24');
  };
  /** candela sul piattino d'ottone */
  const candela = (x: number, y: number, z: number, h = 0.18) => {
    F.pezzo(tornito([[0, 0], [0.065, 0], [0.075, 0.02], [0.05, 0.015], [0, 0.01]], 8), x, y, z, '#d0a84a');
    F.pezzo(tornito([[0, 0], [0.034, 0], [0.026, h * 0.5], [0.03, h], [0, h * 0.93]], 7), x, y + 0.01, z, '#f4ecd8');
    luci.pezzo(tornito([[0, 0], [0.022, 0.025], [0, 0.085]], 5), x, y + h, z, '#ffcf6a', { k: 1.3 });
  };
  /** gamba tornita di tavoli e letti */
  const gambaT = (x: number, z: number, h: number, r = 0.05) => F.pezzo(tornito([[0, 0], [r * 0.7, 0], [r * 0.9, h * 0.1], [r * 0.6, h * 0.18], [r * 1.1, h * 0.55], [r * 0.7, h * 0.72], [r * 1.15, h * 0.8], [r * 1.15, h], [0, h]], 6), x, 0, z, '#5a3a22', { f: 'legno' });
  /** merce sopra banchi e scaffali, diversa per ogni bottega */
  const goods = (shop: string, x: number, y: number, z: number, len: number, along: boolean, k: number) => {
    const n = Math.max(2, Math.floor(len / 0.32));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const gx = along ? x + t * len : x;
      const gz = along ? z : z + t * len;
      const r = (i * 7 + k * 3) % 5;
      switch (shop) {
        case 'erboristeria': {
          // ampolle panciute di tre misure, col liquido che brilla e il tappo
          const c = ['#7dff9a', '#ff5d73', '#7fd6ff', '#ffd166', '#c77dff'][r];
          const q = 0.8 + (r % 3) * 0.18;
          if (r === 2) F.pezzo(tornito([[0, 0], [0.07 * q, 0], [0.07 * q, 0.16 * q], [0.03 * q, 0.19 * q], [0.035 * q, 0.24 * q], [0, 0.24 * q]], 7), gx, y, gz, c, { p: { giu: 0.7, su: 1.4 } });
          else F.pezzo(tornito([[0, 0], [0.06 * q, 0], [0.09 * q, 0.06 * q], [0.06 * q, 0.13 * q], [0.026 * q, 0.16 * q], [0.03 * q, 0.22 * q], [0, 0.22 * q]], 8), gx, y, gz, c, { p: { giu: 0.7, su: 1.4 } });
          put(glowB, gx, y + 0.07 * q, gz + 0.07 * q, 0, 0, 0, 0.05, 0.05, 0.04, c, 1.2);
          F.pezzo(rullo(0.026 * q, 0.026 * q, 0.05, 6), gx, y + 0.24 * q, gz, '#c8a878');
          break;
        }
        case 'fabbro':
        case 'maestro':
          if (r % 2) {
            // lingotti accatastati a due e uno
            for (const [dx, dy] of [[-0.06, 0.03], [0.06, 0.03], [0, 0.085]]) F.pezzo(tornito([[0.075, -0.028], [0.055, 0.028], [0, 0.028]], 4, 0.75, 1.9), along ? gx + dx : gx, y + dy, along ? gz : gz + dx, r === 1 ? '#a8aeb8' : '#c89048', { ry: along ? 0 : Math.PI / 2 });
          } else if (r === 0) {
            // elmo
            F.pezzo(tornito([[0.085, 0], [0.1, 0.02], [0.095, 0.1], [0.05, 0.16], [0, 0.17]], 9), gx, y, gz, '#9aa2ae', { p: { su: 1.3 } });
            F.pezzo(blocco(0.02, 0.1, 0.16), gx, y + 0.14, gz, '#a83a3a');
          } else {
            // martello col manico in piedi
            F.pezzo(blocco(0.17, 0.1, 0.1), gx, y + 0.05, gz, '#6a6a74');
            F.pezzo(rullo(0.02, 0.02, 0.24, 6), gx, y + 0.21, gz, '#8a5c36', { f: 'legno' });
          }
          break;
        case 'emporio':
          if (r === 0) cassa(F, gx, y, gz, 0.2, 0.2);
          else if (r === 1) sacco(F, gx, gz, '#d8c49a', 0.55, y);
          else if (r === 2) F.pezzo(tornito([[0, 0], [0.08, 0], [0.1, 0.05], [0.1, 0.15], [0.06, 0.19], [0.08, 0.22], [0, 0.22]], 8), gx, y, gz, '#a8603c');
          else if (r === 3) botte(F, gx, y, gz, 0.09, 0.22);
          else for (let q = 0; q < 3; q++) F.pezzo(rullo(0.045, 0.045, 0.26, 7), gx - 0.05 + (q % 2) * 0.1, y + 0.045 + (q > 1 ? 0.08 : 0), gz, ['#e0d4b0', '#c8a86a', '#d8c08a'][q], { rx: Math.PI / 2 });
          break;
        case 'sarto':
          if (r % 2) for (let q = 0; q < 3; q++) F.pezzo(blocco(0.25, 0.05, 0.19, 0.015), gx, y + 0.028 + q * 0.053, gz, ['#e0779f', '#7fd6ff', '#f2e6c8', '#8a3a6a', '#ffd166'][(r + q) % 5], { ry: r * 0.2 + q * 0.12 });
          else {
            // rotolo di stoffa col capo che pende
            F.pezzo(rullo(0.065, 0.065, 0.26, 9), gx, y + 0.065, gz, ['#c83a5a', '#4a8ac8', '#e8d8b0'][r >> 1], { rx: Math.PI / 2 });
            F.pezzo(rullo(0.02, 0.02, 0.3, 6), gx, y + 0.065, gz, '#7a5030', { rx: Math.PI / 2 });
          }
          break;
        case 'taverna':
          if (r < 3) boccale(gx, y, gz);
          else F.pezzo(tornito([[0, 0], [0.05, 0], [0.055, 0.03], [0.05, 0.14], [0.02, 0.19], [0.022, 0.26], [0, 0.26]], 8), gx, y, gz, r === 3 ? '#3f7a4e' : '#8a3a3a', { p: { su: 1.4 } });
          break;
        case 'galleria':
          // quadretti in cornice dorata: un paesaggio diverso per ognuno
          {
            const q = along ? 0 : Math.PI / 2;
            const sky = ['#7fb0d8', '#e8a05a', '#8a9ad8', '#d8c0a0', '#6a5a9a'][r], land = ['#5a8a3a', '#8a4a2a', '#3a6a5a', '#b88a4a', '#3a2a5a'][r];
            F.pezzo(blocco(0.27, 0.25, 0.04, 0.012), gx, y + 0.135, gz, '#d0a84a', { rx: -0.15, ry: q });
            const dz = along ? 0.026 : 0, dx = along ? 0 : 0.026;
            F.pezzo(blocco(0.2, 0.1, 0.01, 0), gx + dx, y + 0.175, gz + dz, sky, { rx: -0.15, ry: q });
            F.pezzo(blocco(0.2, 0.08, 0.01, 0), gx + dx, y + 0.092, gz + dz, land, { rx: -0.15, ry: q });
          }
          break;
        case 'falegname':
          if (r % 2) F.pezzo(tornito([[0, 0], [0.05, 0], [0.03, 0.05], [0.055, 0.13], [0.03, 0.18], [0.05, 0.24], [0, 0.26]], 8), gx, y, gz, '#b8864e', { f: 'legno' });
          else for (let q = 0; q < 3; q++) F.asse(0.28, 0.045, 0.1, gx, y + 0.024 + q * 0.048, gz, q % 2 ? '#a87a48' : '#c09258', { ry: r * 0.2 + q * 0.18 });
          break;
        default:
          // carte: rotoli legati, libri mastri e fogli
          if (r % 2) {
            F.pezzo(rullo(0.035, 0.035, 0.28, 7), gx, y + 0.035, gz, '#f0e6c8', { rx: Math.PI / 2, ry: 0 });
            F.pezzo(rullo(0.04, 0.04, 0.03, 7), gx, y + 0.035, gz, '#b03a3a', { rx: Math.PI / 2 });
          } else {
            F.pezzo(blocco(0.2, 0.06, 0.27, 0.012), gx, y + 0.032, gz, ['#7a3a3a', '#3a5a7a', '#4a6a3a'][r >> 1], { ry: r * 0.3 });
            F.pezzo(blocco(0.19, 0.012, 0.25, 0), gx, y + 0.07, gz, '#f2ead8', { ry: r * 0.3 + 0.15 });
          }
      }
    }
  };
  /** un mobile dentro la bottega aperta */
  const shopFurn = (shop: string, f: NonNullable<OverworldData['houses'][number]['furn']>[number], door: number, accent: string) => {
    const fx = f.x + f.w / 2;
    const fz = f.y + f.h / 2;
    const along = f.w >= f.h;
    const len = (along ? f.w : f.h) - 0.1;
    const dep = (along ? f.h : f.w) - 0.25;
    const front = door === 0 ? 1 : -1;
    switch (f.kind) {
      case 'banco': {
        // bancone: corpo di assi, piano più largo, pannelli e una striscia del colore della bottega
        put(wood, fx, 0.42, fz, 0, along ? 0 : Math.PI / 2, 0, len, 0.84, dep * 0.8, '#6a4428');
        put(wood, fx, 0.88, fz, 0, along ? 0 : Math.PI / 2, 0, len + 0.12, 0.08, dep + 0.05, '#8a5a32');
        put(box, fx, 0.62, fz + front * (dep * 0.4 + 0.01), 0, 0, 0, len - 0.1, 0.07, 0.02, accent, 0.85);
        put(wood, fx, 0.07, fz, 0, along ? 0 : Math.PI / 2, 0, len + 0.08, 0.14, dep * 0.8 + 0.1, '#4a2e18');
        // pannelli in rilievo tra un montante e l'altro
        if (along) for (let i = 0; i < Math.round(len); i++) put(wood, f.x + 0.05 + ((i + 0.5) * (len - 0.1)) / Math.round(len) + 0.05, 0.36, fz + front * (dep * 0.4 + 0.012), 0, 0, 0, (len - 0.1) / Math.round(len) - 0.22, 0.32, 0.03, '#8a5a32');
        for (let i = 0; i <= Math.round(len); i++) put(wood, f.x + 0.05 + (i / Math.max(1, Math.round(len))) * (len - 0.1) + 0.05, 0.42, fz + front * (dep * 0.4 + 0.015), 0, 0, 0, 0.06, 0.8, 0.03, '#4a2e18');
        goods(shop, fx, 0.92, fz, len * 0.7, along, 1);
        if (shop !== 'municipio') {
          // la bilancia o la cassa dei soldi, a un capo del banco
          {
            const bx = f.x + len - 0.22;
            F.pezzo(tornito([[0, 0], [0.1, 0], [0.09, 0.03], [0.02, 0.05], [0.018, 0.3], [0.03, 0.32], [0, 0.35]], 8), bx, 0.92, fz, '#d0a84a', { p: { su: 1.3 } });
            F.pezzo(blocco(0.36, 0.022, 0.03, 0), bx, 1.23, fz, '#d0a84a', { rz: 0.08 });
            for (const q of [-1, 1]) {
              F.pezzo(rullo(0.006, 0.006, 0.12, 4), bx + q * 0.17, 1.17 + q * 0.014, fz, '#8a6a2a');
              F.pezzo(tornito([[0, 0], [0.05, 0.005], [0.075, 0.03], [0.05, 0.02], [0, 0.015]], 8), bx + q * 0.17, 1.08 + q * 0.014, fz, '#e0b85a');
            }
          }
        }
        break;
      }
      case 'scaffale': {
        // scaffale contro il muro di fondo: fianchi, tre ripiani carichi
        const z = door === 0 ? f.y + 0.3 : f.y + f.h - 0.3;
        put(wood, fx, 0.9, z - front * 0.12, 0, 0, 0, f.w - 0.1, 1.8, 0.06, '#4a2e18');
        for (const sx of [-1, 1]) put(wood, fx + (sx * (f.w - 0.12)) / 2, 0.9, z, 0, 0, 0, 0.07, 1.8, 0.38, '#5a3a20');
        for (let i = 0; i < 3; i++) {
          const yy = 0.35 + i * 0.55;
          put(wood, fx, yy, z, 0, 0, 0, f.w - 0.12, 0.05, 0.38, '#7a5030');
          goods(shop, fx, yy + 0.025, z, f.w - 0.3, true, i + f.x);
        }
        break;
      }
      case 'tavolo': {
        // tavolo delle mappe del municipio: gambe, piano, la mappa stesa e le candele
        put(wood, fx, 0.74, fz, 0, 0, 0, f.w - 0.2, 0.08, f.h - 0.2, '#7a4e2a');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) gambaT(fx + sx * (f.w / 2 - 0.25), fz + sz * (f.h / 2 - 0.25), 0.72, 0.075);
        put(wood, fx, 0.66, fz, 0, 0, 0, f.w - 0.36, 0.1, f.h - 0.36, '#5a3a20');
        for (const sx of [-1, 1]) F.pezzo(rullo(0.045, 0.045, f.h - 0.4, 7), fx + sx * (f.w / 2 - 0.32), 0.82, fz, '#d8c494', { rx: Math.PI / 2 });
        put(box, fx, 0.79, fz, 0, 0.04, 0, f.w - 0.6, 0.01, f.h - 0.5, '#e8d8b0');
        for (let i = 0; i < 6; i++) put(box, fx - 0.8 + i * 0.32, 0.8, fz - 0.2 + ((i * 3) % 4) * 0.12, 0, i, 0, 0.18, 0.012, 0.06, ['#6a8a5a', '#4a6a8a', '#8a5a3a'][i % 3]);
        for (const sx of [-1, 1]) {
          candela(fx + sx * (f.w / 2 - 0.5), 0.79, fz - f.h / 2 + 0.4);
        }
        break;
      }
      case 'camino': {
        // camino di pietra contro il muro di fondo: bocca annerita, ciocchi, fuoco vivo, mensola con boccali
        const z = f.y + 0.28;
        const SASSI = ['#8a8278', '#766f66', '#9a9286', '#6a645c'];
        put(stone, fx, 0.8, z - 0.02, 0, 0, 0, f.w - 0.36, 1.56, 0.56, '#4a443e');
        for (let r = 0; r < 6; r++) {
          const n = 6, ww = f.w - 0.26;
          for (let i = 0; i < n; i++) {
            const u = -ww / 2 + ((i + 0.5 + (r % 2 ? 0.14 : -0.14)) * ww) / n;
            if (r < 4 && Math.abs(u) < f.w * 0.27) continue;
            F.sasso(ww / n - 0.02, 0.255, 0.66, fx + u, 0.13 + r * 0.262, z, SASSI[Math.floor(caso(i, r, f.x) * 4)]);
          }
        }
        // architrave ad arco con la chiave
        for (let i = 0; i < 5; i++) F.sasso(f.w * 0.115, 0.26 + (i === 2 ? 0.07 : 0), 0.7 + (i === 2 ? 0.06 : 0), fx + (i - 2) * f.w * 0.112, 1.0 - Math.abs(i - 2) * 0.03, z, SASSI[(i * 3) % 4], { rz: (2 - i) * 0.09 });
        for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) F.sasso((f.w * (0.5 - r * 0.04)) / 3 - 0.02, 0.27, 0.5, fx + ((i - 1) * f.w * (0.5 - r * 0.04)) / 3 + (r % 2 ? 0.05 : -0.05), 1.83 + r * 0.275, z - 0.06, SASSI[Math.floor(caso(i, r, f.y) * 4)]);
        put(box, fx, 0.48, z + 0.32, 0, 0, 0, f.w * 0.48, 0.78, 0.02, '#140c08');
        put(stone, fx, 0.06, z + 0.5, 0, 0, 0, f.w - 0.1, 0.12, 0.4, '#5a524a');
        put(wood, fx, 1.62, z + 0.12, 0, 0, 0, f.w + 0.1, 0.12, 0.85, '#5a3a20');
        for (const [ox, rz] of [[-0.18, 0.2], [0.16, -0.25], [0, 0]] as const) put(cyl, fx + ox, 0.18 + (ox === 0 ? 0.1 : 0), z + 0.22, 0, 0, Math.PI / 2 + rz, 0.13, 0.62, 0.13, '#4a2e18');
        const brace = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20).scale(1.05, 0.5, 1).rotateX(-0.9), materialeLiquido('brace', '#ff5a1a', 0.5));
        brace.position.set(fx, 0.2, z + 0.42);
        group.add(brace);
        // bagliore del fuoco sul pavimento davanti: un alone morbido
        const alone = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4).rotateX(-Math.PI / 2), alonM(glowTex(), '#ff8a3a', 0.4));
        alone.position.set(fx, 0.03, z + 1.0);
        group.add(alone);
        for (const ox of [-0.3, 0, 0.3]) {
          const fl = flame(ox === 0 ? '#ffb030' : '#ff7a1a');
          fl.userData.s = ox === 0 ? 2.1 : 1.6;
          fl.scale.setScalar(fl.userData.s as number);
          fl.position.set(fx + ox, 0.55 + (ox === 0 ? 0.1 : 0), z + 0.3);
          group.add(fl);
          lamps.push({ x: fl.position.x, z: fl.position.z, flame: fl });
        }
        // sulla mensola: boccali, una candela e un piatto appeso
        for (let i = 0; i < 3; i++) boccale(fx - 0.75 + i * 0.2, 1.68, z + 0.2);
        candela(fx + 0.75, 1.68, z + 0.2, 0.22);
        F.pezzo(tornito([[0, 0], [0.2, 0], [0.24, 0.03], [0.15, 0.05], [0, 0.03]], 12), fx, 2.2, z + 0.2, '#e8dcc0', { rx: Math.PI / 2 });
        F.pezzo(tornito([[0.13, 0.05], [0.16, 0.06], [0.13, 0.07]], 12), fx, 2.2, z + 0.2, '#4a7ab0', { rx: Math.PI / 2 });
        smoke.push({ x: fx, y: 3.6, z: z - 0.1, color: '#9a928a' });
        break;
      }
      case 'tavola': {
        // tavolo apparecchiato: piatti, boccali di sidro con la schiuma, pane e una candela
        put(wood, fx, 0.7, fz, 0, 0, 0, f.w - 0.15, 0.08, f.h - 0.2, '#7a4e2a');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) gambaT(fx + sx * (f.w / 2 - 0.22), fz + sz * (f.h / 2 - 0.2), 0.67, 0.065);
        put(wood, fx, 0.63, fz, 0, 0, 0, f.w - 0.3, 0.08, f.h - 0.32, '#5a3a20');
        for (let i = 0; i < 3; i++) put(wood, fx, 0.735, fz + (i - 1) * ((f.h - 0.2) / 3), 0, 0, 0, f.w - 0.1 - (i % 2) * 0.05, 0.05, (f.h - 0.2) / 3 - 0.02, i % 2 ? '#8a5a32' : '#9a6a3e');
        for (const sx of [-1, 1]) {
          // piatto col bordo, la pietanza e le posate; boccale accanto
          F.pezzo(tornito([[0, 0], [0.12, 0], [0.18, 0.03], [0.17, 0.04], [0.11, 0.02], [0, 0.018]], 11), fx + sx * 0.5, 0.76, fz, '#f2eada');
          if ((f.x + (sx > 0 ? 1 : 0)) % 2) {
            F.pezzo(masso(4, 0.08, 0.055, 0.1, 13), fx + sx * 0.5, 0.82, fz, '#a8562a', { p: { su: 1.3 } });
            F.pezzo(rullo(0.014, 0.014, 0.1, 5), fx + sx * 0.5 + 0.1, 0.83, fz + 0.06, '#f0e6cc', { rz: 1.4, ry: 0.5 });
          } else for (let q = 0; q < 5; q++) F.pezzo(new THREE.IcosahedronGeometry(0.032, 0), fx + sx * 0.5 + Math.cos(q * 1.26) * 0.055, 0.8, fz + Math.sin(q * 1.26) * 0.055, ['#6a9a3a', '#c8842a', '#b84a2a'][q % 3]);
          F.pezzo(blocco(0.02, 0.01, 0.2, 0), fx + sx * 0.5 + 0.23, 0.765, fz, '#c8ccd4');
          boccale(fx + sx * 0.5, 0.76, fz - 0.27, 1.1);
        }
        F.pezzo(masso(3, 0.15, 0.085, 0.1, 15), fx, 0.83, fz + 0.2, '#c08a48', { ry: 0.4, p: { su: 1.25 } });
        for (const q of [-0.05, 0.03]) F.pezzo(blocco(0.015, 0.015, 0.12, 0), fx + q, 0.905, fz + 0.2, '#ecd09a', { ry: 0.8 });
        candela(fx, 0.76, fz - 0.05);
        break;
      }
      case 'sedia':
      case 'sgabello': {
        const face = f.face ?? 0;
        if (f.kind === 'sgabello') {
          F.pezzo(tornito([[0, -0.03], [0.17, -0.03], [0.19, 0], [0.17, 0.035], [0, 0.025]], 10), fx, 0.56, fz, '#9a6a3e', { f: 'legno' });
          for (let i = 0; i < 3; i++) F.pezzo(ramo([[Math.cos(i * 2.1) * 0.2, 0, Math.sin(i * 2.1) * 0.2], [Math.cos(i * 2.1) * 0.1, 0.55, Math.sin(i * 2.1) * 0.1]], [0.026, 0.032], 5), fx, 0, fz, '#5a3a22', { f: 'legno' });
          F.pezzo(tornito([[0.13, -0.012], [0.155, 0], [0.13, 0.012]], 9), fx, 0.2, fz, '#6a4428');
        } else {
          // sedia di legno: seduta sagomata, schienale a stecche con la cimasa, dalla parte opposta a dove si guarda
          const c = Math.cos(face), n = Math.sin(face);
          const at = (dx: number, y: number, dz: number, w: number, h: number, dd: number, col: string, rx = 0) => F.asse(w, h, dd, fx + dx * c + dz * n, y, fz - dx * n + dz * c, col, { ry: face, rx, ord: 'YXZ' });
          at(0, 0.42, 0.01, 0.46, 0.06, 0.44, '#9a6a3e');
          at(0, 0.36, 0, 0.38, 0.06, 0.36, '#5a3a22');
          for (const a of [-1, 1]) {
            at(a * 0.18, 0.18, 0.17, 0.055, 0.36, 0.055, '#5a3a22');
            at(a * 0.19, 0.52, -0.2, 0.055, 1.04, 0.055, '#6a4428', -0.06);
            at(a * 0.09, 0.72, -0.205, 0.045, 0.42, 0.03, '#8a5a32', -0.06);
          }
          at(0, 0.72, -0.205, 0.05, 0.42, 0.035, '#a87848', -0.06);
          at(0, 0.98, -0.225, 0.5, 0.13, 0.06, '#9a6a3e', -0.06);
          at(0, 0.5, -0.195, 0.4, 0.05, 0.04, '#6a4428');
        }
        break;
      }
      case 'letto': {
        // letto delle stanze: testiera, materasso, cuscino e coperta a quadri
        const z0 = f.y;
        const cop = f.x % 2 ? ['#9a4040', '#7a2f2f'] : ['#456a9c', '#345480'];
        put(wood, fx, 0.24, fz, 0, 0, 0, f.w - 0.12, 0.22, f.h - 0.15, '#5a3a20');
        F.pezzo(blocco(f.w - 0.2, 0.2, f.h - 0.3, 0.06), fx, 0.42, fz + 0.05, '#f2ebdc');
        // coperta trapuntata a riquadri di due toni, con il risvolto bianco
        const n = 4, m = 3;
        for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) F.pezzo(blocco((f.w - 0.12) / m - 0.008, 0.11, (f.h * 0.55) / n - 0.008, 0.03), fx + ((k - 1) * (f.w - 0.12)) / m, 0.51, fz + 0.3 - f.h * 0.275 + ((i + 0.5) * f.h * 0.55) / n, cop[(i + k) % 2]);
        F.pezzo(blocco(f.w - 0.1, 0.12, 0.16, 0.035), fx, 0.525, fz + 0.3 - f.h * 0.275 - 0.05, '#fbf7ee');
        F.pezzo(blocco(f.w - 0.32, 0.16, 0.32, 0.06), fx, 0.58, z0 + 0.36, '#ffffff', { rx: -0.2 });
        // testiera ad arco e montanti torniti
        for (let i = 0; i < 4; i++) put(wood, fx + ((i - 1.5) * (f.w - 0.2)) / 4, 0.58 + (Math.abs(i - 1.5) < 1 ? 0.05 : 0), z0 + 0.1, 0, 0, 0, (f.w - 0.2) / 4 - 0.02, 0.8 + (Math.abs(i - 1.5) < 1 ? 0.1 : 0), 0.08, i % 2 ? '#6a4428' : '#7a5230');
        for (const q of [-1, 1]) {
          F.pezzo(tornito([[0, 0], [0.055, 0], [0.05, 0.1], [0.065, 0.3], [0.05, 0.9], [0.075, 1.0], [0, 1.14]], 7), fx + q * (f.w / 2 - 0.06), 0, z0 + 0.1, '#4a2e18', { f: 'legno' });
          F.pezzo(tornito([[0, 0], [0.055, 0], [0.05, 0.1], [0.065, 0.3], [0.045, 0.42], [0.07, 0.52], [0, 0.62]], 7), fx + q * (f.w / 2 - 0.06), 0, f.y + f.h - 0.1, '#4a2e18', { f: 'legno' });
        }
        break;
      }
      case 'botti': {
        // botti di sidro sdraiate sul cavalletto, con la spina d'ottone
        for (let i = 0; i < f.w; i++) {
          const bx = f.x + 0.5 + i;
          put(wood, bx, 0.12, fz, 0, 0, 0, 0.7, 0.24, 0.6, '#4a2e18');
          botte(F, bx, 0.55, fz, 0.34, 0.84, true);
          for (const q of [-0.26, 0.26]) for (const w2 of [-0.24, 0.24]) F.asse(0.16, 0.2, 0.1, bx + w2, 0.27, fz + q, '#5a3a20', { rz: w2 > 0 ? 0.6 : -0.6 });
          put(cyl, bx, 0.45, fz + 0.43, Math.PI / 2, 0, 0, 0.06, 0.12, 0.06, '#c9a24a');
        }
        break;
      }
      case 'bersaglio': {
        // bersaglio delle freccette appeso al muro, con le freccette piantate
        // il muro della locanda è a 0,3 caselle oltre il mobile: la tavola ci sta appesa contro
        const wallX = f.x + f.w + 0.3;
        const x = wallX - 0.1;
        put(wood, wallX - 0.025, 1.3, fz, 0, 0, 0, 0.05, 0.9, 0.9, '#3a2414');
        const rings = ['#1a1a1a', '#e8dcc0', '#c0302a', '#2a7a3a', '#c0302a'];
        rings.forEach((c, i) => put(cyl, wallX - 0.05 - (0.04 + i * 0.006) / 2, 1.3, fz, 0, 0, Math.PI / 2, 0.72 - i * 0.14, 0.04 + i * 0.006, 0.72 - i * 0.14, c));
        for (const [dy, dz] of [[0.05, -0.08], [-0.12, 0.1], [0.18, 0.15]] as const) put(stick, x - 0.08, 1.3 + dy, fz + dz, 0, 0, Math.PI / 2, 1, 0.2, 1, '#ffd166');
        put(box, wallX - 0.01, 0.62, fz, 0, 0, 0, 0.02, 0.25, 0.35, '#2a2a2a');
        put(box, wallX - 0.03, 0.47, fz, 0, 0, 0, 0.05, 0.04, 0.3, '#5a3a20');
        break;
      }
      case 'fornello': {
        // fornello di mattoni a corsi, piano di ghisa coi cerchi, bocca con le braci vive, pentolone
        const w2 = f.w - 0.15, d2 = f.h - 0.2, MAT = ['#8f5a48', '#7c4a3a', '#a06a54', '#86523f'];
        F.pezzo(blocco(w2 - 0.08, 0.84, d2 - 0.08, 0.02), fx, 0.42, fz, '#4a3530', { f: 'pietra' });
        for (let r = 0; r < 5; r++) {
          const n = Math.round(d2 / 0.3), m = Math.max(2, Math.round(w2 / 0.3)), y = 0.09 + r * 0.166;
          for (let i = 0; i < n; i++) {
            const z = fz - d2 / 2 + ((i + 0.5) * d2) / n, bocca = Math.abs(z - fz) < 0.3 && r > 0 && r < 4;
            if (!bocca) F.sasso(0.08, 0.15, d2 / n - 0.016, fx + w2 / 2 - 0.03, y, z + (r % 2 ? 0.03 : -0.03), MAT[Math.floor(caso(i, r, 1) * 4)]);
          }
          for (let i = 0; i < m; i++) F.sasso(w2 / m - 0.016, 0.15, 0.08, fx - w2 / 2 + ((i + 0.5) * w2) / m + (r % 2 ? 0.03 : -0.03), y, fz + d2 / 2 - 0.03, MAT[Math.floor(caso(i, r, 7) * 4)]);
        }
        F.pezzo(blocco(w2 + 0.08, 0.07, d2 + 0.08, 0.02), fx, 0.93, fz, '#3c3a42', { f: 'pietra' });
        put(box, fx + w2 / 2 + 0.005, 0.4, fz, 0, 0, 0, 0.03, 0.5, 0.58, '#120b08');
        const br = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16).scale(1, 0.55, 1).rotateY(Math.PI / 2).rotateZ(0.5), materialeLiquido('brace', '#ff5a1a', 0.25));
        br.position.set(fx + w2 / 2 + 0.05, 0.27, fz);
        group.add(br);
        for (const [z, q] of [[fz - 0.35, 0.27], [fz + 0.4, 0.2]] as const) F.pezzo(tornito([[q - 0.03, 0], [q - 0.01, 0.014], [q, 0]], 16), fx, 0.965, z, '#24222a', { f: 'liscio' });
        F.pezzo(tornito([[0, 0], [0.18, 0], [0.25, 0.05], [0.265, 0.16], [0.25, 0.26], [0.28, 0.285], [0.28, 0.3], [0.225, 0.295], [0.22, 0.24], [0, 0.24]], 16), fx, 0.965, fz - 0.35, '#34323a', { f: 'liscio' });
        const zuppa = new THREE.Mesh(new THREE.CircleGeometry(0.222, 16).rotateX(-Math.PI / 2), materialeLiquido('brodo', '#d8a850', 0.222));
        zuppa.position.set(fx, 1.225, fz - 0.35);
        group.add(zuppa);
        for (const q of [-1, 1]) F.pezzo(ramo([[q * 0.26, 0.2, -0.05], [q * 0.33, 0.22, 0], [q * 0.26, 0.2, 0.05]], [0.014, 0.016, 0.014], 5), fx, 0.965, fz - 0.35, '#2a2830');
        F.pezzo(ramo([[0.05, 0.26, 0.03], [0.2, 0.5, 0.06]], [0.017, 0.02], 5), fx, 0.965, fz - 0.35, '#9a6a40', { f: 'legno' });
        F.pezzo(tornito([[0, 0], [0.13, 0], [0.16, 0.03], [0.165, 0.06], [0.15, 0.06], [0, 0.02]], 14), fx, 0.965, fz + 0.4, '#2e2c34', { f: 'liscio' });
        F.pezzo(ramo([[0.14, 0.04, 0], [0.36, 0.07, 0.03]], [0.016, 0.022], 6), fx, 0.965, fz + 0.4, '#5a3a22', { f: 'legno' });
        for (const [ox, oz] of [[-0.04, -0.03], [0.05, 0.04]]) F.pezzo(tornito([[0, 0], [0.055, 0.004], [0.02, 0.016], [0, 0.018]], 9), fx + ox, 0.99, fz + 0.4 + oz, '#f0e8d8', { f: 'liscio' });
        smoke.push({ x: fx, y: 1.4, z: fz - 0.35, color: '#e8e4dc' });
        break;
      }
      case 'paravento': {
        // paravento a tre ante di legno e tela: separa l'angolo delle stanze
        for (let i = 0; i < f.h; i++) {
          const z = f.y + 0.5 + i;
          put(wood, fx, 0.85, z, 0, (i % 2 ? 0.25 : -0.25), 0, 0.06, 1.7, 0.9, '#5a3a20');
          put(box, fx + 0.035, 0.85, z, 0, (i % 2 ? 0.25 : -0.25), 0, 0.02, 1.4, 0.75, '#d8c8a0');
        }
        break;
      }
      case 'espositore': {
        const x = fx;
        const z = fz;
        switch (shop) {
          case 'fabbro':
          case 'maestro': {
            // rastrelliera con spade, asce e una lancia in piedi
            put(wood, x, 0.1, z, 0, 0, 0, 0.8, 0.12, 0.4, '#4a2e18');
            put(wood, x, 0.85, z - 0.045, 0, 0, 0, 0.8, 0.08, 0.07, '#5a3a20');
            for (const sx of [-1, 1]) put(wood, x + sx * 0.38, 0.5, z - 0.045, 0, 0, 0, 0.06, 0.8, 0.06, '#4a2e18');
            for (let i = 0; i < 3; i++) {
              const ox = -0.26 + i * 0.26;
              F.pezzo(tornito([[0, 0], [0.04, 0], [0.036, 0.78], [0, 0.92]], 4, 1, 0.35), x + ox, 0.2, z, '#d4d8e0');
              put(box, x + ox, 0.2, z, 0, 0, 0, 0.18, 0.04, 0.05, '#c9a24a');
              put(cyl, x + ox, 0.1, z, 0, 0, 0, 0.04, 0.16, 0.04, '#3a2414');
            }
            if (shop === 'maestro') {
              // manichino d'allenamento di paglia
              F.pezzo(tornito([[0, 0.3], [0.09, 0.3], [0.13, 0.4], [0.15, 0.7], [0.08, 0.82], [0, 0.82]], 8), x, 0, z + 0.12, '#d8b868');
              F.pezzo(masso(4, 0.12, 0.13, 0.12, 15), x, 0.94, z + 0.12, '#e0c47c');
              F.pezzo(ramo([[-0.28, 0.72, 0], [0, 0.7, 0], [0.28, 0.74, 0]], [0.05, 0.055, 0.05], 6), x, 0, z + 0.12, '#c8a458');
              for (const q of [0.42, 0.66, 0.84]) F.pezzo(tornito([[0.1, -0.012], [q < 0.5 ? 0.145 : q < 0.7 ? 0.158 : 0.1, 0], [0.1, 0.012]], 8), x, q, z + 0.12, '#8a5a34');
            }
            break;
          }
          case 'erboristeria': {
            // calderone che ribolle sul treppiede e un mazzo d'erbe appeso
            F.pezzo(tornito([[0, 0.12], [0.14, 0.13], [0.26, 0.26], [0.27, 0.42], [0.2, 0.53], [0.25, 0.57], [0.23, 0.6], [0.2, 0.55]], 11), x, 0, z, '#45434e', { p: { su: 1.4 } });
            put(glowB, x, 0.54, z, 0, 0, 0, 0.42, 0.06, 0.42, '#7dff9a', 1.2);
            for (let i = 0; i < 3; i++) put(stick, x + Math.cos(i * 2.1) * 0.3, 0.3, z + Math.sin(i * 2.1) * 0.3, Math.cos(i * 2.1) * 0.3, 0, -Math.sin(i * 2.1) * 0.3, 1.5, 0.6, 1.5, '#3a2414');
            for (let i = 0; i < 4; i++) {
              put(bush, x - 0.2 + i * 0.13, 1.3, z - 0.35, 0, i, 0, 0.18, 0.4, 0.18, i % 2 ? '#6a9a4a' : '#9ab84a');
              put(stick, x - 0.2 + i * 0.13, 1.48, z - 0.35, 0, 0, 0, 0.4, 0.17, 0.4, '#c8b080');
            }
            // la pertica delle erbe, appoggiata su due pali
            put(wood, x, 1.57, z - 0.35, 0, 0, 0, 0.86, 0.05, 0.05, '#3a2414');
            for (const sx of [-1, 1]) put(wood, x + sx * 0.4, 0.8, z - 0.35, 0, 0, 0, 0.05, 1.6, 0.05, '#3a2414');
            break;
          }
          case 'emporio':
          case 'taverna': {
            // botti con il cerchio di ferro e sacchi di farina
            botte(F, x - 0.2, 0, z, 0.21, 0.66);
            botte(F, x + 0.24, 0, z + 0.1, 0.18, 0.54, false, '#7a4e2c');
            sacco(F, x + 0.05, z - 0.26, '#e8dcc0', 0.9);
            break;
          }
          case 'sarto': {
            // manichino con l'abito e il rotolo di stoffa
            put(cyl, x, 0.08, z, 0, 0, 0, 0.3, 0.06, 0.3, '#3a2414');
            put(cyl, x, 0.5, z, 0, 0, 0, 0.04, 0.9, 0.04, '#3a2414');
            F.pezzo(tornito([[0.27, 0.32], [0.2, 0.55], [0.1, 0.72], [0.15, 0.98], [0.1, 1.08], [0, 1.1]], 10, 1, 0.8), x, 0, z, accent);
            F.pezzo(tornito([[0.1, 0.7], [0.125, 0.73], [0.1, 0.76]], 10, 1, 0.8), x, 0, z, '#f0e2b0');
            F.pezzo(tornito([[0, 1.08], [0.05, 1.08], [0.045, 1.18], [0.07, 1.22], [0, 1.27]], 8), x, 0, z, '#d8c8b0');
            for (const q of [-1, 1]) F.pezzo(masso(q + 3, 0.07, 0.06, 0.06, 11), x + q * 0.15, 1.02, z, accent);
            put(cyl, x + 0.3, 0.2, z + 0.15, 0, 0, Math.PI / 2, 0.16, 0.5, 0.16, '#7fd6ff');
            break;
          }
          case 'galleria': {
            // cavalletto con un ritratto
            for (const sx of [-1, 1]) put(stick, x + sx * 0.18, 0.6, z, -0.1, 0, sx * 0.12, 1.4, 1.2, 1.4, '#5a3a20');
            put(wood, x, 0.85, z + 0.05, -0.12, 0, 0, 0.6, 0.72, 0.04, '#c9a24a');
            put(box, x, 0.85, z + 0.08, -0.12, 0, 0, 0.5, 0.6, 0.02, ['#7fd6ff', '#e0779f'][Math.round(x) % 2], 0.9);
            break;
          }
          case 'falegname': {
            // una sedia e un piccolo armadio finiti, in vendita
            put(wood, x, 0.62, z, 0, 0, 0, 0.58, 1.1, 0.43, '#7a4e2c');
            for (const yy of [0.05, 1.2]) put(wood, x, yy, z, 0, 0, 0, 0.68, 0.09, 0.51, '#a87848');
            for (const q of [-1, 1]) {
              put(wood, x + q * 0.145, 0.62, z + 0.22, 0, 0, 0, 0.27, 1.0, 0.04, '#9a6a3e');
              put(wood, x + q * 0.145, 0.8, z + 0.245, 0, 0, 0, 0.17, 0.42, 0.03, '#7a4e2c');
              put(wood, x + q * 0.145, 0.32, z + 0.245, 0, 0, 0, 0.17, 0.26, 0.03, '#7a4e2c');
            }
            put(box, x + 0.06, 0.62, z + 0.235, 0, 0, 0, 0.05, 0.05, 0.02, '#c9a24a');
            break;
          }
          default: {
            // municipio: armatura del capitano su un supporto e lo stendardo del villaggio
            put(cyl, x, 0.06, z, 0, 0, 0, 0.36, 0.08, 0.36, '#4a4650');
            put(cyl, x, 0.3, z, 0, 0, 0, 0.06, 0.42, 0.06, '#3a2414');
            F.pezzo(tornito([[0.2, 0.42], [0.15, 0.55], [0.19, 0.8], [0.16, 0.98], [0.07, 1.04], [0, 1.04]], 10, 1, 0.75), x, 0, z, '#aab2be', { p: { su: 1.35 } });
            F.pezzo(tornito([[0, 1.04], [0.1, 1.05], [0.125, 1.12], [0.115, 1.25], [0.06, 1.33], [0, 1.34]], 10), x, 0, z, '#b8c0cc', { p: { su: 1.35 } });
            F.pezzo(blocco(0.16, 0.03, 0.03, 0), x, 1.19, z + 0.11, '#1a1a20');
            F.pezzo(ramo([[0, 1.32, 0.04], [0, 1.44, -0.02], [0, 1.36, -0.16]], [0.02, 0.05, 0.015], 5), x, 0, z, '#c8303e');
            for (const q of [-1, 1]) {
              F.pezzo(masso(q + 4, 0.09, 0.08, 0.09, 12), x + q * 0.21, 0.95, z, '#c4ccd8');
              F.pezzo(ramo([[q * 0.23, 0.92, 0], [q * 0.27, 0.72, 0.02], [q * 0.22, 0.58, 0.08]], [0.055, 0.05, 0.045], 6), x, 0, z, '#8a929e');
            }
            put(box, x, 0.75, z + 0.14, 0, 0, 0, 0.1, 0.4, 0.02, accent);
          }
        }
        break;
      }
    }
  };
  const crolli = new Forme(), braci = new Forme(true);
  for (const hs of d.houses) {
    yield;
    if (crollata(hs)) {
      rovina(crolli, braci, hs);
      continue;
    }
    // insegna, tenda e lanterna stanno con la parte davanti: sbiadiscono con lei
    let insegnaDi: Forme = fatto;
    let vetriDi: Forme = luci;
    let chiudiCasa: () => void = () => {};
    const cx = hs.x + hs.w / 2;
    const cz = hs.y + hs.h / 2;
    const style = hs.style ?? 'graticcio';
    const wallH = (hs.floors ?? 1) > 1 ? 2.6 : hs.open ? 1.9 : 1.5;
    const along = hs.w >= hs.h;
    const span = (along ? hs.h : hs.w) + 0.4;
    const len = (along ? hs.w : hs.h) + 0.3;
    const rh = span * 0.32;
    const info = hs.shop ? houseShopInfo(hs.shop) : null;
    const piani = hs.floors ?? 1;
    const imposte = ['#3f6f8a', '#7a3a3a', '#4d7a4a', '#8a6a34'][Math.floor(caso(hs.x, hs.y) * 4)];
    // un materiale per parte che sbiadisce: tetto, muri davanti, resto
    const pose = (f: Forme, m: THREE.Material) => {
      const me = f.mesh(m);
      if (me) group.add(me);
      return me;
    };
    const falda: Falda = { cx, cz, y: wallH, span, len, h: rh * 1.5, lungoX: along };
    const tegole = new Forme();
    const davanti = new Forme();
    const vetri = new Forme(true);
    tetto(tegole, davanti, falda);
    for (const e of [-1, 1]) timpano(davanti, falda, e, along ? 0.2 : 0.2, style, hs.wall, vetri);
    /** fissa il tetto: materiale col colore della casa, così d'inverno si imbianca */
    const posaTetto = () => {
      const roof = pose(tegole, fattoMat({ color: hs.roof, roughness: 0.8, shadowSide: THREE.DoubleSide }))!;
      roof.userData.season = 'tetto';
      roof.userData.velo = 0.45;
      return roof;
    };
    if (hs.open) {
      // bottega aperta: quattro muri con il varco della porta; tetto e muro davanti si sbiadiscono
      const T2 = 0.4;
      const resto = new Forme();
      const fasciaM: Fascia = style === 'pietra' ? 'pietra' : 'intonaco';
      const seg = (x0: number, x1: number, z0: number, z1: number, f: Forme) => {
        if (x1 - x0 <= 0.01 || z1 - z0 <= 0.01) return;
        f.pezzo(blocco(x1 - x0, wallH, z1 - z0, 0.02), (x0 + x1) / 2, wallH / 2, (z0 + z1) / 2, hs.wall, { f: fasciaM, p: { giu: 0.8, su: 1.02 } });
      };
      const nz0 = hs.y + 0.5 - T2 / 2;
      const sz0 = hs.y + hs.h - 0.5 - T2 / 2;
      const wx0 = hs.x + 0.5 - T2 / 2;
      const ex0 = hs.x + hs.w - 0.5 - T2 / 2;
      const gap0 = hs.x + Math.floor(hs.w / 2) - 1;
      const gap1 = gap0 + 3;
      const ex1 = ex0 + T2;
      // muro nord (in fondo per la camera) e muro sud (davanti: si sbiadisce quando sei dentro)
      for (const [z0, isSouth] of [[nz0, false], [sz0, true]] as [number, boolean][]) {
        const hasDoor = (hs.door === 0) === isSouth;
        const f = isSouth ? davanti : resto;
        const fuori = new Lato(f, 'x', isSouth ? z0 + T2 : z0, isSouth ? 1 : -1);
        const dentro = new Lato(f, 'x', isSouth ? z0 : z0 + T2, isSouth ? -1 : 1);
        const vetro = new Lato(isSouth ? vetri : luci, 'x', isSouth ? z0 + T2 : z0, isSouth ? 1 : -1);
        const tratti: [number, number][] = hasDoor ? [[wx0, gap0], [gap1, ex1]] : [[wx0, ex1]];
        for (const [a, b] of tratti) {
          seg(a, b, z0, z0 + T2, f);
          vesti(fuori, a, b, wallH, style, hs.wall, piani);
          if (!isSouth) vesti(dentro, a + T2, b - (hasDoor && b === gap0 ? 0 : T2), wallH, style, hs.wall, 1, true);
          // finestre con le imposte nei tratti larghi
          const n = Math.floor((b - a) / 2.2);
          for (let i = 0; i < n; i++) {
            const u = a + ((i + 0.5) * (b - a)) / n;
            const lato = hasDoor && Math.abs(Math.abs(u - (gap0 + 1.5)) - 2.4) < 0.8;
            if (!lato || hs.shop === 'taverna') finestra(fuori, vetro, u + (lato ? (u < cx ? -0.4 : 0.4) : 0), wallH * 0.56, 0.5, 0.52, imposte, true);
          }
        }
        if (hasDoor) {
          // il varco: stipiti robusti, architrave di legno con le mensole a saetta
          const lz = z0 + T2 / 2;
          f.pezzo(blocco(gap1 - gap0, 0.4, T2), (gap0 + gap1) / 2, wallH - 0.2, lz, hs.wall, { f: fasciaM });
          f.asse(gap1 - gap0 + 0.36, 0.2, T2 + 0.16, (gap0 + gap1) / 2, wallH - 0.42, lz, LEGNO_S);
          for (const [px, sd] of [[gap0, 1], [gap1, -1]]) {
            f.asse(0.2, wallH - 0.3, T2 + 0.12, px, (wallH - 0.3) / 2, lz, LEGNO_S);
            f.sasso(0.3, 0.16, T2 + 0.2, px, 0.08, lz, '#8d867c');
            f.asse(0.42, 0.11, 0.14, px + sd * 0.2, wallH - 0.62, lz, LEGNO, { rz: sd * -0.8 });
          }
        }
      }
      for (const [x0, sd] of [[wx0, -1], [ex0, 1]]) {
        seg(x0, x0 + T2, nz0 + T2, sz0, resto);
        vesti(new Lato(resto, 'z', sd < 0 ? x0 : x0 + T2, sd), nz0, sz0 + T2 * 0.4, wallH, style, hs.wall, piani);
        vesti(new Lato(resto, 'z', sd < 0 ? x0 + T2 : x0, -sd), nz0 + T2, sz0, wallH, style, hs.wall, 1, true);
        if (hs.shop !== 'taverna') for (const q of [0.35, 0.65]) finestra(new Lato(resto, 'z', sd < 0 ? x0 : x0 + T2, sd), new Lato(luci, 'z', sd < 0 ? x0 : x0 + T2, sd), hs.y + hs.h * q, wallH * 0.56, 0.46, 0.5, imposte, false);
      }
      // cima dei muri: la trave che regge il tetto (si vede quando il tetto sbiadisce)
      for (const [ax, az, w, d2] of [[cx, nz0 + T2 / 2, ex1 - wx0, T2 + 0.08], [wx0 + T2 / 2, cz, T2 + 0.08, sz0 - nz0], [ex0 + T2 / 2, cz, T2 + 0.08, sz0 - nz0]]) resto.asse(w, 0.1, d2, ax, wallH + 0.0, az, LEGNO);
      // il soffitto di assi con le travi: in prima persona si guarda anche in su
      const assi = Math.max(1, Math.round((ex1 - wx0) / 0.62)), passoA = (ex1 - wx0) / assi;
      for (let i = 0; i < assi; i++) resto.asse(passoA + 0.06, 0.05, sz0 + T2 - nz0, wx0 + (i + 0.5) * passoA, wallH + 0.075 + (i % 2) * 0.012, cz, i % 2 ? LEGNO : LEGNO_S);
      for (let q = nz0 + 1.6; q < sz0 - 0.6; q += 2) resto.asse(ex1 - wx0, 0.17, 0.2, cx, wallH - 0.03, q, LEGNO_S);
      const verso = hs.door === 0 ? davanti : resto;
      insegnaDi = verso;
      vetriDi = hs.door === 0 ? vetri : luci;
      if (hs.shop === 'taverna' || hs.shop === 'municipio') {
        abbaino(tegole, davanti, vetri, cx - hs.w * 0.27, falda, hs.wall);
        abbaino(tegole, davanti, vetri, cx + hs.w * 0.27, falda, hs.wall);
      }
      if (hs.shop === 'taverna') comignolo(davanti, hs.x + 10.9, wallH + rh * 0.9, wallH + rh * 1.5 + 0.7, hs.y + 3.2);
      // dentro: i mobili, una lanterna appesa e un tappeto
      const accent = info?.color ?? '#ffd166';
      for (const f of hs.furn ?? []) shopFurn(hs.shop ?? '', f, hs.door, accent);
      // lanterne appese con la catenella al tetto (niente travi di traverso: coprirebbero la bottega vista dall'alto)
      const hangY = wallH + 0.05;
      lantern(cx, wallH - 0.45, cz, accent, 0.6, hangY);
      if (hs.shop === 'taverna') {
        // la locanda è grande: lanterne appese sopra i tavoli
        for (const [lx, lz] of [[5, 7], [14, 7], [5, 4], [14, 4]]) lantern(hs.x + lx, wallH - 0.55, hs.y + lz, '#ffb766', 0.55, hangY);
      }
      // tappeto tessuto col colore della bottega, bordo a greca e frange
      const tz = hs.door === 0 ? hs.y + hs.h - 2.2 : hs.y + 2.2;
      const tw = Math.min(4, hs.w - 3);
      const tp = new THREE.Mesh(new THREE.PlaneGeometry(tw, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tappeto('#' + new THREE.Color(accent).multiplyScalar(0.42).getHexString(), tw, 1.6), roughness: 1 }));
      tp.position.set(cx, 0.022, tz);
      tp.receiveShadow = true;
      group.add(tp);
      for (let i = 0; i < 16; i++) for (const q of [-1, 1]) F.pezzo(ramo([[0, 0.008, 0], [q * 0.07, 0.014, 0.004], [q * 0.14, 0.006, (i % 3 - 1) * 0.02]], [0.012, 0.011, 0.007], 4), cx + (q * tw) / 2, 0.008, tz - 0.75 + i * 0.1, '#e8d8b0', { ombra: false });
      chiudiCasa = () => {
        const roof = posaTetto();
        const fronte = pose(davanti, fattoMat())!;
        const top = [roof, fronte];
        const v = pose(vetri, luceMat());
        if (v) {
          v.userData.velo = 0.2; // i vetri accesi non restano sospesi quando la casa si vela
          top.push(v);
        }
        houseFades.push({ meshes: [pose(resto, fattoMat())!], top, x0: hs.x - 0.5, x1: hs.x + hs.w + 0.5, z0: hs.y, z1: hs.y + hs.h, fade: 1, fadeTop: 1, open: true });
      };
    } else {
      // casa chiusa: volume pieno vestito su quattro lati, porta, finestre con le imposte, comignolo
      const f = davanti;
      const I = 0.12;
      const X0 = hs.x + I, X1 = hs.x + hs.w - I, Z0 = hs.y + I, Z1 = hs.y + hs.h - I;
      f.pezzo(blocco(X1 - X0, wallH, Z1 - Z0, 0.02), cx, wallH / 2, cz, hs.wall, { f: style === 'pietra' ? 'pietra' : style === 'legno' ? 'legno' : 'intonaco', p: { giu: 0.8, su: 1.02 } });
      const S = new Lato(f, 'x', Z1, 1), Nn = new Lato(f, 'x', Z0, -1), W = new Lato(f, 'z', X0, -1), E = new Lato(f, 'z', X1, 1);
      const vS = new Lato(vetri, 'x', Z1, 1), vW = new Lato(vetri, 'z', X0, -1), vE = new Lato(vetri, 'z', X1, 1);
      vesti(S, X0, X1, wallH, style, hs.wall, piani);
      vesti(Nn, X0, X1, wallH, style, hs.wall, piani);
      vesti(W, Z0, Z1, wallH, style, hs.wall, piani);
      vesti(E, Z0, Z1, wallH, style, hs.wall, piani);
      // porta sul lato giusto; davanti alla camera restano comunque due finestre accese per piano
      const doorL = hs.door === 0 ? S : hs.door === 1 ? E : hs.door === 2 ? Nn : W;
      const cornP = style === 'pietra';
      porta(doorL, hs.door % 2 ? cz : cx, 0.66, 1.08, ['#5a3a20', '#6e3a2a', '#3f5a4a', '#4a4a6a'][Math.floor(caso(hs.y, hs.x) * 4)], cornP);
      const cornice = cornP ? '#a39c90' : LEGNO_S;
      for (let fl = 0; fl < piani; fl++) {
        const wy = piani > 1 ? 0.86 + fl * 1.16 : 0.9;
        for (const side of [-1, 1]) finestra(S, vS, cx + side * hs.w * 0.29, wy, 0.42, 0.44, imposte, fl === piani - 1, cornice);
        if (fl > 0) finestra(S, vS, cx, wy, 0.42, 0.44, imposte, false, cornice);
        for (const [L, v] of [[W, vW], [E, vE]] as const) finestra(L, v, cz + (fl ? 0 : hs.h * 0.18), wy, 0.38, 0.42, imposte, false, cornice);
      }
      if (hs.door === 2) {
        // porta sul retro: davanti c'è la legnaia
        for (let i = 0; i < 9; i++) f.pezzo(rullo(0.085, 0.085, 0.3, 7), cx - 0.3 + (i % 3) * 0.18 + (i > 5 ? 0.09 : 0), 0.09 + Math.floor(i / 3) * 0.155, Z1 + 0.24, i % 2 ? '#9a6a3e' : '#7d5230', { rx: Math.PI / 2, f: 'legno' });
        f.asse(0.8, 0.06, 0.42, cx - 0.1, 0.62, Z1 + 0.22, LEGNO_C, { rx: 0.25 });
        for (const sx of [-1, 1]) f.asse(0.07, 0.6, 0.07, cx - 0.1 + sx * 0.36, 0.3, Z1 + 0.38, LEGNO_S);
      }
      if (along && (piani > 1 || caso(hs.x, 5, hs.y) < 0.45)) abbaino(tegole, f, vetri, cx + (caso(hs.y, 3) < 0.5 ? -1 : 1) * hs.w * 0.16, falda, hs.wall);
      const chx = cx + (along ? hs.w * 0.3 : 0.3);
      const chz = cz + (along ? -0.45 : hs.h * 0.25);
      const chy = wallH + rh * 1.5 + 0.42;
      comignolo(f, chx, wallH + rh * 0.6, chy, chz, style === 'pietra' ? '#77716a' : '#97604a');
      if (!hs.stato) smoke.push({ x: chx, y: chy + 0.3, z: chz, color: '#b8b0a8' });
      insegnaDi = f;
      vetriDi = vetri;
      chiudiCasa = () => {
        const roof = posaTetto();
        const top = [roof, pose(f, fattoMat())!];
        const v = pose(vetri, hs.stato ? BUIO : luceMat());
        if (v) {
          v.userData.velo = 0.2; // i vetri accesi non restano sospesi quando la casa si vela
          top.push(v);
        }
        houseFades.push({ meshes: [], top, x0: hs.x - 0.5, x1: hs.x + hs.w + 0.5, z0: hs.y, z1: hs.y + hs.h, fade: 1, fadeTop: 1, open: false });
      };
      // orticello recintato davanti alla porta: file di cavoli e fiori, paletti
      if (hs.garden) {
        const gz = hs.door === 0 ? hs.y + hs.h + 0.6 : hs.y - 1.6;
        const gx0 = hs.x + 0.2;
        const gx1 = hs.x + Math.max(1.4, Math.floor(hs.w / 2) - 0.6);
        // zolle, file di cavoli e fiori, paletti a punta con le due traverse
        put(box, (gx0 + gx1 + 0.36) / 2, 0.03, gz + 0.52, 0, 0, 0, gx1 - gx0 + 0.6, 0.08, 0.95, '#5a4028');
        for (let gx = gx0; gx <= gx1; gx += 0.36) {
          put(bush, gx + 0.18, 0.13, gz + 0.3, 0, gx, 0, 0.55, 0.5, 0.55, '#6aa044');
          put(stelo, gx + 0.18, 0.06, gz + 0.75, 0, gx, 0, 1.3, 1.1, 1.3, '#5a9a3a');
          put(corolla, gx + 0.18, 0.27, gz + 0.75, 0.35, gx, 0, 1.2, 1.2, 1.2, Math.round(gx * 3) % 2 ? '#c46a86' : '#cdb048');
        }
        for (let gx = gx0; gx <= gx1 + 0.4; gx += 0.3) put(wood, gx, 0.2, gz + 1.05, 0, 0, 0, 0.1, 0.4 + caso(gx, gz) * 0.06, 0.05, '#a87c4c');
        for (const yy of [0.14, 0.3]) put(wood, (gx0 + gx1 + 0.4) / 2, yy, gz + 1.01, 0, 0, 0, gx1 - gx0 + 0.4, 0.05, 0.04, '#7a5636');
      }
    }
    if (hs.shop) {
      // bottega: tenda a strisce sopra la porta, insegna appesa a una trave e una lanterna
      F = insegnaDi;
      const color = info!.color;
      const sgn = hs.door === 2 ? -1 : 1;
      const fz = hs.door === 2 ? hs.y : hs.y + hs.h;
      const dx = cx;
      // la faccia esterna del muro con la porta: le botteghe aperte hanno il muro mezza casella più indietro
      const wz = fz - sgn * (hs.open ? 0.3 : 0.12);
      // tenda: il telo scende in due pieghe, con l'orlo a festoni e due bracci di ferro che la reggono
      const depth = 0.42;
      const strisce = hs.open ? 9 : 7;
      const sw = (hs.open ? 3 : 1.9) / strisce;
      const backY = wallH - (hs.open ? 0.2 : 0.08);
      const T1 = 0.34, T3 = 0.72;
      const y1 = backY - Math.sin(T1) * depth, z1 = wz + sgn * (0.08 + Math.cos(T1) * depth);
      const frontY = y1 - Math.sin(T3) * depth, frontZ = z1 + sgn * Math.cos(T3) * depth;
      for (let i = 0; i < strisce; i++) {
        const ox = (i - (strisce - 1) / 2) * sw;
        const c = i % 2 ? '#f6ecd0' : color;
        put(box, dx + ox, (backY + y1) / 2, (wz + sgn * 0.08 + z1) / 2, sgn * T1, 0, 0, sw, 0.05, depth + 0.03, c, 0.98);
        put(box, dx + ox, (y1 + frontY) / 2, (z1 + frontZ) / 2, sgn * T3, 0, 0, sw, 0.05, depth + 0.02, c, 0.86);
        // festone tondo
        F.pezzo(rullo(sw * 0.49, 0.1, 0.035, 8), dx + ox, frontY - 0.03, frontZ, c, { rx: Math.PI / 2, k: 0.92 });
      }
      put(wood, dx, backY + 0.03, wz + sgn * 0.06, 0, 0, 0, strisce * sw + 0.16, 0.12, 0.12, LEGNO_S);
      for (const sx of [-1, 1]) {
        const ex = dx + sx * ((strisce * sw) / 2 - 0.05);
        const ay = backY - 0.72;
        const ln = Math.hypot(frontZ - wz, frontY - 0.02 - ay);
        put(stick, ex, (ay + frontY - 0.02) / 2, (wz + frontZ) / 2, sgn * Math.atan2(Math.abs(frontZ - wz), frontY - 0.02 - ay), 0, 0, 0.8, ln, 0.8, FERRO);
        put(box, ex, ay, wz + sgn * 0.03, 0, 0, 0, 0.09, 0.13, 0.08, FERRO);
      }
      // insegna: trave col saettone, tavola sagomata col bordo del colore della bottega e l'emblema
      const sx = dx + (hs.open ? 2.35 : 1.35);
      const by = Math.min(1.95, wallH - 0.05);
      put(wood, sx, by, wz + sgn * 0.5, 0, 0, 0, 0.1, 0.1, 1.05, LEGNO_S);
      put(wood, sx, by - 0.24, wz + sgn * 0.22, -sgn * Math.PI / 4, 0, 0, 0.08, 0.08, 0.6, LEGNO_S);
      const signY = by - 0.42, sz = wz + sgn * 0.82;
      F.pezzo(rullo(0.33, 0.3, 0.07, 8), sx, signY, sz, LEGNO_S, { rx: Math.PI / 2, f: 'legno' });
      F.pezzo(rullo(0.28, 0.25, 0.09, 8), sx, signY, sz, '#7e5430', { rx: Math.PI / 2, f: 'legno' });
      emblema(F, hs.shop, sx, signY, sz, sgn, color);
      for (const ox of [-0.2, 0.2]) put(stick, sx + ox, by - 0.13, sz, 0, 0, 0, 0.6, 0.2, 0.6, FERRO);
      // lanterna sul braccio di ferro piantato nel muro
      const lx = dx - (hs.open ? 2.35 : 1.35);
      const lz = wz + sgn * 0.36;
      const armY = 1.82;
      put(box, lx, armY, (wz + lz) / 2 + sgn * 0.02, 0, 0, 0, 0.05, 0.05, 0.4, FERRO);
      put(box, lx, armY - 0.12, wz + sgn * 0.03, 0, 0, 0, 0.1, 0.34, 0.06, FERRO);
      lantern(lx, 1.55, lz, color, 0.7, armY - 0.02);
      F = fatto;
      if (hs.shop === 'casa') {
        // giardinetto davanti a casa tua: cespugli in fiore
        for (let i = 0; i < 6; i++) {
          const gx = hs.x + 0.4 + i * ((hs.w - 0.8) / 5);
          if (Math.abs(gx - cx) < 0.6) continue;
          put(bush, gx, 0.14, fz + 0.55, 0, i, 0, 0.75, 0.7, 0.75, '#5c9040');
          for (let k = 0; k < 4; k++) put(corolla, gx + Math.cos(k * 1.7 + i) * 0.13, 0.27 + (k % 2) * 0.05, fz + 0.57 + Math.sin(k * 1.7 + i) * 0.12, 0.4, k, 0, 1, 1, 1, i % 2 ? '#c46a86' : '#cdb048');
        }
      } else {
        // merce davanti alla bottega: casse con i listelli, una botte panciuta e un sacco
        const zz = fz + sgn * 0.6;
        cassa(F, dx - 3, 0, zz, 0.48, 0.3);
        cassa(F, dx - 3.05, 0.48, zz, 0.34, 0.75);
        botte(F, dx + 3, 0, zz, 0.23, 0.62);
        sacco(F, dx + 3.42, zz + 0.1, '#d8c49a');
      }
    }
    void vetriDi;
    chiudiCasa();
  }
  // le case crollate non si sbiadiscono: ci si cammina dentro
  for (const m of [...crolli.riquadri(fattoMat(), 30), ...braci.riquadri(luceMat(), 30)]) group.add(m);

  // lampioni del villaggio
  for (const l of d.lamps) {
    const x = l.x + 0.5;
    const z = l.y + 0.5;
    // zoccolo di pietra, asta tornita con gli anelli e lanterna a quattro vetri col tettuccio
    fatto.sasso(0.36, 0.14, 0.36, x, 0.07, z, '#8d867c');
    fatto.pezzo(tornito([[0, 0.12], [0.13, 0.12], [0.12, 0.24], [0.06, 0.34], [0.05, 1.0], [0.075, 1.04], [0.075, 1.09], [0.045, 1.13], [0.04, 1.66], [0.09, 1.76], [0.16, 1.8], [0, 1.8]], 8), x, 0, z, '#3a3630', { p: { su: 1.3 } });
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) fatto.pezzo(blocco(0.03, 0.42, 0.03), x + ox * 0.13, 2.02, z + oz * 0.13, '#3a3630', { rx: oz * 0.08, rz: -ox * 0.08 });
    fatto.pezzo(tornito([[0, 0], [0.27, 0], [0.24, 0.05], [0.11, 0.16], [0.05, 0.2], [0.06, 0.25], [0, 0.3]], 4), x, 2.24, z, '#4a443c', { p: { su: 1.35 } });
    luci.pezzo(tornito([[0, 0], [0.08, 0], [0.1, 0.34], [0, 0.34]], 4), x, 1.84, z, '#ffb84a', { k: 0.55 });
    const f = flame('#ffb766');
    f.position.set(x, 2.02, z);
    group.add(f);
    lamps.push({ x, z, flame: f });
  }

  // luoghi notevoli
  for (const lm of d.landmarks) {
    const x = lm.x + 0.5;
    const z = lm.y + 0.5;
    if (lm.id === 'quercia-cava') {
      // la quercia cava: tronco enorme con le radici a contrafforte, il buco, la chioma a più masse
      F.pezzo(ramo([[0, -0.05, 0], [0.04, 0.5, 0], [-0.08, 1.6, -0.05], [0.05, 2.7, -0.1], [0.1, 3.4, -0.1]], [1.0, 0.72, 0.56, 0.5, 0.3], 9), x, 0, z, '#6b4a2e', { f: 'legno', p: { giu: 0.6, su: 1.1, grana: 0.12 } });
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.35;
        if (Math.abs(Math.sin(a) - 1) < 0.12) continue;
        const c = Math.cos(a), n = Math.sin(a);
        F.pezzo(ramo([[c * 0.4, 0.95, n * 0.4], [c * 0.85, 0.32, n * 0.85], [c * 1.3, 0.08, n * 1.3], [c * 1.75, -0.06, n * 1.75]], [0.26, 0.24, 0.15, 0.03], 5), x, 0, z, '#5f4128', { f: 'legno' });
      }
      for (const [a, l, h0, h1] of [[0.4, 1.5, 2.3, 3.3], [2.7, 1.5, 2.1, 3.1], [4.4, 1.2, 2.5, 3.6], [1.6, 1.1, 2.6, 3.2]]) F.pezzo(ramo([[0, h0, 0], [Math.cos(a) * l * 0.55, h0 + 0.35, Math.sin(a) * l * 0.55], [Math.cos(a) * l, h1, Math.sin(a) * l]], [0.3, 0.2, 0.08], 6), x, 0, z, '#6b4a2e', { f: 'legno' });
      for (const [i, ox, oy, oz, sc, c] of [[0, 0, 4.1, -0.2, 2.5, '#4a7e30'], [1, 1.55, 3.4, 0.3, 1.5, '#5a9038'], [2, -1.6, 3.3, 0.25, 1.55, '#548a34'], [1, 0.2, 3.1, 1.05, 1.15, '#639a3e'], [2, -0.4, 5.1, -0.5, 1.4, '#6aa242']] as const) put(grandi[i], x + ox, oy, z + oz, 0, i * 1.7, 0, sc, sc * 0.85, sc, c, 1.05);
      // il buco: bordo rialzato di corteccia e il buio dentro, con un lumino
      F.pezzo(tornito([[0.3, 0], [0.48, 0.02], [0.46, 0.16], [0.3, 0.14]], 9, 1, 1.45), x, 0.75, z + 0.56, '#7d5836', { rx: Math.PI / 2, f: 'legno' });
      F.pezzo(rullo(0.34, 0.5, 0.04, 9), x, 0.75, z + 0.68, '#120b07', { rx: Math.PI / 2, p: { bordo: 1 } });
      for (const sx of [-0.12, 0.12]) put(glowB, x + sx, 0.85, z + 0.72, 0, 0, 0, 0.07, 0.07, 0.04, '#ffe07a', 1.2);
      for (let i = 0; i < 4; i++) put(mush, x + 0.75 + i * 0.16, 0.12 + (i % 2) * 0.05, z + 0.85 - i * 0.1, 0.1, i, 0, 1.5, 1.5, 1.5, '#d03a30');
      for (let i = 0; i < 4; i++) put(mushG, x + 0.75 + i * 0.16, 0, z + 0.85 - i * 0.1, 0, i, 0, 1.4, 1.1, 1.4, '#f0e6d0');
    } else if (lm.id === 'torre') {
      // torre diroccata: fusto tondo a corsi, mezzo crollato in cima, edera e macerie
      const c = '#837d70';
      for (let r = 0; r < 11; r++) {
        const y = 0.22 + r * 0.44;
        const n = 11;
        for (let k = 0; k < n; k++) {
          const a = ((k + (r % 2) * 0.5) / n) * Math.PI * 2;
          const cut = 3.4 + 1.6 * Math.sin(a * 1 + 0.6) + caso(k, r) * 0.5;
          if (y > cut + 0.5) continue;
          if (Math.abs(Math.sin(a) - 1) < 0.06 && r < 3) continue;
          const R = 1.2 - r * 0.018;
          F.sasso(0.7, 0.43, 0.4, x + Math.cos(a) * R, y, z + Math.sin(a) * R, c, { ry: -a + Math.PI / 2, k: 0.74 + caso(r, k, 4) * 0.5 });
        }
      }
      F.pezzo(rullo(1.05, 1.05, 2.4, 11), x, 1.2, z, '#16110e', { p: { bordo: 1 } });
      for (let i = 0; i < 7; i++) put(rocce[i % 3], x + Math.cos(i * 0.9 + 0.2) * 1.65, -0.04, z + Math.sin(i * 0.9 + 0.2) * 1.5 * (i === 1 ? 1.2 : 1), 0, i * 2, 0, 0.42 + (i % 3) * 0.1, 0.4, 0.42, c, 1.1);
      for (let i = 0; i < 9; i++) put(bush, x - 1.0 + (i % 3) * 0.25, 0.4 + i * 0.36, z + 0.85 + (i % 2) * 0.1, 1.1, i, 0, 0.75, 0.4, 0.75, '#4a7a34', 0.9 + (i % 3) * 0.15);
      for (const [a, y] of [[1.2, 2.6], [2.1, 3.3]]) F.pezzo(blocco(0.2, 0.6, 0.08), x + Math.cos(a) * 1.38, y, z + Math.sin(a) * 1.38, '#120c0a', { ry: -a + Math.PI / 2 });
    } else if (lm.id === 'cratere') {
      // cono spaccato: due giri di massi neri, la lava in fondo con le crepe che colano fuori
      F.pezzo(tornito([[3.0, -0.02], [2.55, 0.42], [2.2, 0.78], [2.0, 0.8], [1.72, 0.3], [1.6, 0.05]], 13), x, 0, z, '#4a362e', { f: 'pietra', p: { giu: 0.7, su: 1.2, bordo: 1.1, grana: 0.16 } });
      for (let i = 0; i < 15; i++) {
        const a = (i / 15) * Math.PI * 2;
        const R = 2.15 + (i % 3) * 0.24;
        F.pezzo(masso(i + 120, 0.36 + (i % 4) * 0.07, 0.34 + (i % 3) * 0.12, 0.34, 11), x + Math.cos(a) * R, 0.66 - (i % 3) * 0.2, z + Math.sin(a) * R, i % 2 ? '#3a2a26' : '#58423a', { ry: i, f: 'pietra', p: { giu: 0.6, su: 1.3 } });
      }
      const lava = new THREE.Mesh(new THREE.CircleGeometry(1.8, 28), materialeLiquido('lava', '#ff4a10', 1.8));
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(x, 0.27, z);
      group.add(lava);
      for (let i = 0; i < 5; i++) luci.pezzo(ramo([[Math.cos(i * 1.3) * 2.35, 0.62, Math.sin(i * 1.3) * 2.35], [Math.cos(i * 1.3 + 0.08) * 2.7, 0.3, Math.sin(i * 1.3 + 0.08) * 2.7], [Math.cos(i * 1.3) * 3.1, 0.02, Math.sin(i * 1.3) * 3.1]], [0.07, 0.06, 0.02], 4), x, 0, z, '#ff7a22', {});
      for (let k = 0; k < 4; k++) smoke.push({ x: x + (rnd() - 0.5) * 2, y: 0.3, z: z + (rnd() - 0.5) * 2, color: '#6a5a50' });
    }
  }

  // edifici in cui si entra: case abbandonate, chiese e torri (si sbiadiscono come le case)
  interface Stampo { parti: { g: THREE.BufferGeometry; mat: () => THREE.Material }[]; piante: Messa[] }
  const stampi = new Map<string, Stampo>();
  const stampo = (vero: (typeof d.buildings)[number]): Stampo => {
    const b = { ...vero, x: 0, y: 0 };
    const cx = b.w / 2;
    const cz = b.h / 2;
    const fz = b.h;
    const B = new Forme();
    const V = new Forme(true);
    const Tg = new Forme();
    F = B;
    registro = [];
    OX = vero.x;
    OZ = vero.y;
    if (b.kind === 'rovina') {
      // casa abbandonata: muri a graticcio scrostati, mezzo tetto sfondato con le travi a vista,
      // finestre sbarrate, porta scardinata, macerie ed erbacce
      const wallH = 1.5;
      const muro = '#97876e';
      const X0 = b.x + 0.12, X1 = b.x + b.w - 0.12, Z0 = b.y + 0.12, Z1 = fz - 0.12;
      const t = 0.28;
      const alt = (u: number) => (u < 0.55 ? wallH : wallH - (u - 0.55) * 1.5);
      // muri a tratti: a destra la cima è crollata a gradini
      const N1 = 8;
      for (let i = 0; i < N1; i++) {
        const u = (i + 0.5) / N1, w = (X1 - X0) / N1;
        const h = alt(u) - (u > 0.55 ? caso(i, b.x) * 0.25 : 0);
        for (const [zz, hh] of [[Z1 - t / 2, Math.max(0.55, h)], [Z0 + t / 2, Math.max(0.8, h + 0.25)]]) B.pezzo(blocco(w + 0.01, hh, t, 0.02), X0 + (i + 0.5) * w, hh / 2, zz, muro, { f: 'intonaco', p: { giu: 0.62, su: 1.04 }, k: 0.94 + (i % 2) * 0.05 });
      }
      B.pezzo(blocco(t, wallH, Z1 - Z0, 0.02), X0 + t / 2, wallH / 2, cz, muro, { f: 'intonaco', p: { giu: 0.62, su: 1.04 } });
      B.pezzo(blocco(t, 0.75, Z1 - Z0, 0.02), X1 - t / 2, 0.375, cz, muro, { f: 'intonaco', p: { giu: 0.62, su: 1.04 } });
      B.pezzo(blocco(X1 - X0 - 0.4, 0.04, Z1 - Z0 - 0.4, 0), cx, 0.03, cz, '#33261c', {});
      const S = new Lato(B, 'x', Z1, 1);
      vesti(S, X0, X0 + (X1 - X0) * 0.55, wallH, 'graticcio', muro);
      vesti(new Lato(B, 'z', X0, -1), Z0, Z1, wallH, 'graticcio', muro);
      vesti(S, X0 + (X1 - X0) * 0.55, X1, 0.5, 'pietra', '#8a8072');
      for (const u of [0.66, 0.86]) S.box(X0 + (X1 - X0) * u, 0.7, 0.13, 1.4 - u * 0.7, 0.03, 0.13, '#2c1d14', 'legno', (u - 0.7) * 0.9);
      const span = b.h + 0.4;
      const fald: Falda = { cx: b.x + b.w * 0.3, cz, y: wallH, span, len: b.w * 0.62, h: span * 0.48, lungoX: true };
      const coperto = new Forme();
      tetto(coperto, B, fald, { tavola: '#2c1d14', rotto: (a, q) => a > fald.len * (0.2 - q * 0.1) + (caso(a * 5, q * 9) - 0.5) * 0.7 || caso(a * 7, q * 11, b.x) < 0.07 });
      Tg.parts.push(...coperto.parts);
      // capriate annerite, una spezzata, e il colmo che resta
      for (let i = 0; i < 5; i++) {
        const xx = b.x + b.w * 0.22 + i * 0.72;
        const giu = i === 4 ? 0.5 : 0;
        for (const sd of [-1, 1]) {
          if (i === 3 && sd > 0) continue;
          B.asse(0.13, 0.13, span * 0.66, xx, wallH + span * 0.235 - giu, cz + sd * span * 0.25, i % 2 ? '#2a1c14' : '#3a281c', { rx: sd * 0.765 + (i === 4 ? 0.2 * sd : 0) });
        }
      }
      B.asse(b.w * 0.8, 0.14, 0.14, b.x + b.w * 0.42, wallH + span * 0.47, cz, '#2a1c14', { rz: -0.03 });
      // porta divelta e finestra con le assi inchiodate
      S.box(cx, 0.52, 0.74, 1.04, 0.0, 0.1, '#0c0706', 'liscio');
      for (const q of [-1, 1]) S.box(cx + q * 0.42, 0.55, 0.13, 1.1, 0.05, 0.16, '#2c1d14');
      S.box(cx, 1.12, 1.0, 0.14, 0.06, 0.18, '#2c1d14', 'legno', -0.05);
      B.asse(0.62, 0.05, 1.0, cx + 0.95, 0.1, fz + 0.42, '#5a4030', { rz: 0.12, ry: 0.5 });
      const wx = b.x + b.w * 0.2;
      S.box(wx, 0.92, 0.44, 0.42, 0.03, 0.08, '#0c0706', 'liscio');
      for (const [dy, rot] of [[0.1, 0.3], [-0.1, -0.22]]) S.box(wx, 0.92 + dy, 0.66, 0.1, 0.1, 0.04, '#6e523c', 'legno', rot);
      // macerie e rampicanti
      for (let i = 0; i < 6; i++) B.sasso(0.3 - (i % 3) * 0.05, 0.2, 0.24, X1 - 0.9 + (i % 3) * 0.42, 0.08 + (i > 3 ? 0.14 : 0), fz + 0.12 + (i % 2) * 0.24, '#80766a', { ry: i * 1.3, rx: i * 0.3 });
      for (let i = 0; i < 5; i++) put(bushes[i % 2], X0 - 0.02 + (i % 2) * 0.16, 0.25 + i * 0.27, Z1 + 0.1, 1.1, i, 0, 0.6, 0.35, 0.6, '#5a7a3a', 0.85);
    } else if (b.kind === 'chiesa') {
      // chiesa: navata coi contrafforti, tetto di ardesia, facciata a capanna col portale a sesto acuto
      // e il rosone, campanile con la cella aperta e la guglia
      const naveH = 2.3;
      const st = '#a6a0ac', stD = '#86808e', stC = '#c2bcc8';
      const X0 = b.x + 0.25, X1 = b.x + b.w - 0.25, Z0 = b.y + 2.1, Z1 = fz - 0.12;
      B.pezzo(blocco(X1 - X0, naveH, Z1 - Z0, 0.02), cx, naveH / 2, (Z0 + Z1) / 2, st, { f: 'pietra', p: { giu: 0.7, su: 1.04 } });
      const S = new Lato(B, 'x', Z1, 1), W = new Lato(B, 'z', X0, -1), E = new Lato(B, 'z', X1, 1);
      vesti(S, X0, X1, naveH, 'pietra', st);
      vesti(W, Z0, Z1, naveH, 'pietra', st);
      vesti(E, Z0, Z1, naveH, 'pietra', st);
      const fald: Falda = { cx, cz: (Z0 + Z1) / 2, y: naveH, span: b.w + 0.3, len: Z1 - Z0 + 0.24, h: (b.w + 0.3) * 0.6, lungoX: false };
      tetto(Tg, B, fald, { tavola: stD, passo: 0.38 });
      // la facciata sale a capanna oltre il tetto, con la cornice di pietra chiara
      const sh = new THREE.Shape([new THREE.Vector2(-b.w / 2 + 0.2, 0), new THREE.Vector2(b.w / 2 - 0.2, 0), new THREE.Vector2(0, fald.h * 0.97)]);
      const gf = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
      gf.deleteAttribute('uv');
      B.pezzo(gf, cx, naveH, Z1 - 0.28, st, { f: 'pietra', p: { giu: 0.9, su: 1.1 } });
      const pend = Math.atan2(fald.h, fald.span / 2), lp = Math.hypot(fald.h, fald.span / 2);
      for (const q of [-1, 1]) B.sasso(lp + 0.1, 0.18, 0.46, cx + (q * fald.span) / 4, naveH + fald.h / 2 + 0.05, Z1 - 0.1, stC, { rz: -q * pend });
      B.sasso(0.16, 0.62, 0.14, cx, naveH + fald.h + 0.4, Z1 - 0.1, stC);
      B.sasso(0.46, 0.15, 0.14, cx, naveH + fald.h + 0.48, Z1 - 0.1, stC);
      // contrafforti a due gradoni con la testa spiovente
      for (const [L] of [[W], [E]] as const)
        for (let i = 0; i < 4; i++) {
          const u = Z0 + 0.35 + (i * (Z1 - Z0 - 0.7)) / 3;
          L.box(u, 0.7, 0.36, 1.4, 0.16, 0.34, stD, 'pietra');
          L.box(u, 1.62, 0.3, 0.5, 0.1, 0.22, stD, 'pietra');
          L.box(u, 1.44, 0.4, 0.1, 0.17, 0.38, stC, 'pietra');
        }
      for (const q of [-1, 1]) {
        S.box(cx + q * (b.w / 2 - 0.42), 1.25, 0.5, 2.5, 0.12, 0.34, stD, 'pietra');
        B.pezzo(tornito([[0, 0], [0.36, 0], [0.3, 0.1], [0, 0.75]], 4), cx + q * (b.w / 2 - 0.42), 2.5, Z1 + 0.12, stC, { f: 'pietra' });
      }
      // portale: tre archi uno dentro l'altro a sesto acuto, battenti scuri socchiusi
      const ogiva = (w: number, h: number) => {
        const a = new THREE.Shape();
        a.moveTo(-w, 0);
        a.lineTo(w, 0);
        a.lineTo(w, h);
        a.quadraticCurveTo(w * 0.95, h + w * 0.95, 0, h + w * 1.5);
        a.quadraticCurveTo(-w * 0.95, h + w * 0.95, -w, h);
        return a;
      };
      const arco = (w: number, h: number, dep: number, out: number, c: string, f: Forme = B) => {
        const g = new THREE.ExtrudeGeometry(ogiva(w, h), { depth: dep, bevelEnabled: false, curveSegments: 4 });
        g.deleteAttribute('uv');
        f.pezzo(g, cx, 0, Z1 + out, c, { f: 'pietra' });
      };
      arco(0.82, 1.0, 0.18, 0, stC);
      arco(0.68, 0.98, 0.24, 0, stD);
      arco(0.54, 0.95, 0.27, 0, '#0c080c');
      B.sasso(1.9, 0.1, 0.5, cx, 0.05, Z1 + 0.3, stC);
      // rosone: anello di pietra, vetri a spicchi, stella al centro
      const ry = naveH + 0.62;
      B.pezzo(tornito([[0.5, 0], [0.72, 0], [0.7, 0.12], [0.55, 0.14], [0.5, 0.06]], 12), cx, ry, Z1 + 0.0, stC, { rx: Math.PI / 2, f: 'pietra' });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        V.pezzo(new THREE.CircleGeometry(0.17, 6).scale(1, 1.35, 1).rotateZ(a - Math.PI / 2), cx + Math.cos(a) * 0.32, ry + Math.sin(a) * 0.32, Z1 + 0.06, i % 2 ? '#c77dff' : '#7a9aff', { k: 0.85 });
        B.pezzo(blocco(0.035, 0.52, 0.05), cx + Math.cos(a + 0.39) * 0.27, ry + Math.sin(a + 0.39) * 0.27, Z1 + 0.07, stC, { rz: a + 0.39 - Math.PI / 2 });
      }
      V.pezzo(new THREE.CircleGeometry(0.14, 8), cx, ry, Z1 + 0.09, '#ffd23f', {});
      const cols = ['#7fd6ff', '#ff6b5c', '#7dff9a', '#ffd23f'];
      for (let i = 0; i < 3; i++)
        for (const side of [-1, 1]) {
          const L = side < 0 ? W : E;
          const u = Z0 + 0.35 + ((i + 0.5) * (Z1 - Z0 - 0.7)) / 3;
          const g = (w: number, h: number, dep: number) => {
            const q = new THREE.ExtrudeGeometry(ogiva(w, h), { depth: dep, bevelEnabled: false, curveSegments: 3 });
            q.deleteAttribute('uv');
            return q;
          };
          L.geo(g(0.27, 0.72, 0.08), u, 0.82, 0.01, stC, { f: 'pietra' });
          L.su(V).geo(g(0.18, 0.7, 0.02), u, 0.88, 0.085, cols[(i + (side > 0 ? 1 : 0)) % 4], { k: 0.85 });
          L.box(u, 1.3, 0.035, 0.95, 0.12, 0.03, stD, 'pietra');
        }
      // campanile: base larga, cantonali, cella con quattro archi e la campana, guglia con la croce
      const tz = b.y + 1.1, tw = 1.9;
      B.pezzo(blocco(tw, 3.9, tw, 0.03), cx, 1.95, tz, st, { f: 'pietra', p: { giu: 0.7, su: 1.04 } });
      for (const [L] of [[new Lato(B, 'x', tz + tw / 2, 1)], [new Lato(B, 'x', tz - tw / 2, -1)]] as const) vesti(L, cx - tw / 2, cx + tw / 2, 3.9, 'pietra', st);
      for (const [L] of [[new Lato(B, 'z', cx - tw / 2, -1)], [new Lato(B, 'z', cx + tw / 2, 1)]] as const) vesti(L, tz - tw / 2, tz + tw / 2, 3.9, 'pietra', st);
      B.sasso(tw + 0.3, 0.16, tw + 0.3, cx, 3.95, tz, stC);
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        B.sasso(0.4, 1.0, 0.4, cx + ox * (tw / 2 - 0.2), 4.5, tz + oz * (tw / 2 - 0.2), st);
        B.pezzo(tornito([[0, 0], [0.22, 0], [0.18, 0.08], [0, 0.55]], 4), cx + ox * (tw / 2 + 0.02), 5.16, tz + oz * (tw / 2 + 0.02), stC, { f: 'pietra' });
      }
      B.sasso(tw - 0.4, 0.5, tw - 0.4, cx, 4.2, tz, '#2a2430');
      B.sasso(tw + 0.24, 0.18, tw + 0.24, cx, 5.08, tz, stC);
      B.pezzo(tornito([[0.0, 0.42], [0.1, 0.42], [0.16, 0.36], [0.2, 0.12], [0.3, 0], [0.26, 0], [0, 0.1]], 9), cx, 4.52, tz, '#d8ac4a', { p: { su: 1.4 } });
      B.asse(tw - 0.3, 0.1, 0.1, cx, 4.96, tz, '#4a3020');
      // guglia ottagonale a fasce di scaglie, appena svasata in basso
      for (let i = 0; i < 6; i++) {
        const q = (k: number) => 1.3 * Math.pow(1 - k, 1.12) + 0.02;
        const y0 = (i / 6) * 2.9, y1 = ((i + 1) / 6) * 2.9;
        Tg.pezzo(tornito([[q(i / 6) + 0.05, y0 - 0.03], [q(i / 6) + 0.05, y0 + 0.03], [q((i + 1) / 6), y1]], 8), cx, 5.18, tz, '#ffffff', { f: 'pietra', k: i % 2 ? 1 : 0.82, p: { giu: 0.8, su: 1.05, grana: 0.12 } });
      }
      B.pezzo(tornito([[0, 0], [0.1, 0.04], [0.12, 0.12], [0.05, 0.2], [0, 0.2]], 7), cx, 8.02, tz, '#e2b94e');
      B.pezzo(blocco(0.09, 0.62, 0.09), cx, 8.5, tz, '#e2b94e');
      B.pezzo(blocco(0.4, 0.09, 0.09), cx, 8.58, tz, '#e2b94e');
    } else if (b.kind === 'grotta') {
      // bocca della grotta: collina di massi veri con l'erba in cima, arco di conci, puntelli della
      // vecchia miniera, i binari col carrello e (nella miniera) cristalli che brillano
      const rc = b.region === 'dune' ? '#b8986a' : b.region === 'cenere' ? '#665650' : b.region === 'gelo' ? '#8c98a8' : b.region === 'cimitero' ? '#6c6a76' : b.region === 'selva' ? '#5c5070' : '#75796c';
      const verde = b.region === 'dune' ? '#c8ac72' : b.region === 'cenere' ? '#4c403a' : b.region === 'gelo' ? '#f0f6fc' : b.region === 'selva' ? '#6a4a94' : b.region === 'cimitero' ? '#566048' : b.region === 'palude' ? '#5c6a3a' : '#5e8a3a';
      const P = { giu: 0.6, su: 1.18, grana: 0.12 };
      const m = (i: number, ox: number, oy: number, oz: number, rx: number, ry2: number, rz: number) => B.pezzo(masso(i + b.x, rx, ry2, rz, 17), cx + ox, oy, cz + oz, rc, { f: 'pietra', p: P, k: 0.88 + (i % 3) * 0.12 });
      m(1, 0, 1.35, -0.75, 2.2, 1.45, 1.25);
      m(2, -1.75, 0.75, 0.25, 0.95, 1.2, 1.25);
      m(3, 1.8, 0.8, 0.2, 0.9, 1.3, 1.3);
      m(4, -0.95, 2.05, -0.1, 1.05, 0.75, 1.0);
      m(5, 0.95, 2.15, -0.15, 1.1, 0.8, 1.0);
      m(6, -1.3, 0.55, 1.15, 0.5, 0.75, 0.55);
      m(7, 1.75, 0.45, 1.15, 0.55, 0.6, 0.5);
      // cappello d'erba (o neve, sabbia, muschio) sui massi alti
      for (const [ox, oy, oz, r] of [[0, 2.72, -0.8, 1.35], [-0.95, 2.66, -0.1, 0.7], [0.95, 2.8, -0.15, 0.75], [-1.75, 1.82, 0.2, 0.55], [1.8, 1.98, 0.15, 0.55]]) B.pezzo(masso(Math.round(ox * 7) + 60, r, 0.2, r * 0.75, 13), cx + ox, oy, cz + oz, verde, { p: { giu: 0.7, su: 1.15, grana: 0.1 } });
      if (b.region !== 'dune' && b.region !== 'gelo' && b.region !== 'cenere') for (let i = 0; i < 6; i++) put(tuft, cx - 1.2 + i * 0.5, 2.75 - Math.abs(i - 2.5) * 0.03, cz - 0.5 + (i % 2) * 0.3, 0, i, 0, 1.5, 1.4, 1.5, verde, 1.3);
      // il buio in fondo e l'arco di conci intorno
      const R = 0.92;
      const mg = new THREE.CircleGeometry(R + 0.12, 14, 0, Math.PI).scale(1, 1.35, 1);
      mg.deleteAttribute('uv');
      V.pezzo(mg, cx, 0.02, fz + 0.1, '#070405', {});
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        B.sasso(0.38 + (i % 2) * 0.08, 0.32, 0.5, cx + Math.cos(a) * (R + 0.14), 0.05 + Math.sin(a) * (R * 1.35 + 0.12), fz + 0.12, rc, { rz: a, k: 1.0 + (i % 2) * 0.22 });
      }
      for (const [dx, l] of [[-0.42, 0.34], [-0.05, 0.22], [0.36, 0.4]]) B.pezzo(tornito([[0, -l], [0.09, 0], [0, 0.02]], 5), cx + dx, 1.28 - Math.abs(dx) * 0.3, fz + 0.2, rc, { f: 'pietra' });
      // puntelli con le zeppe e l'architrave inchiodato
      for (const q of [-1, 1]) {
        B.pezzo(ramo([[0, 0, 0], [q * -0.03, 0.7, 0], [q * -0.05, 1.42, 0]], [0.12, 0.105, 0.1], 7), cx + q * (R - 0.02), 0, fz + 0.42, '#7a5432', { f: 'legno' });
        B.asse(0.5, 0.12, 0.12, cx + q * (R - 0.27), 1.2, fz + 0.42, '#5a3c22', { rz: q * -0.8 });
      }
      B.pezzo(ramo([[-1.25, 0, 0], [0, 0.03, 0], [1.25, -0.02, 0]], [0.12, 0.13, 0.12], 7), cx, 1.5, fz + 0.42, '#6b4828', { f: 'legno' });
      // binari e traversine che escono dal buio (piatti: ci si cammina sopra)
      for (let i = 0; i < 4; i++) B.asse(0.95, 0.03, 0.12, cx - 0.02, 0.016, fz + 0.3 + i * 0.32, '#5a3c22', { ry: (i % 2) * 0.05 });
      for (const q of [-0.3, 0.3]) B.pezzo(blocco(0.05, 0.035, 1.3), cx + q, 0.045, fz + 0.75, '#8a8a94');
      // cartello col teschio
      B.pezzo(ramo([[0, 0, 0], [0.05, 0.95, 0]], [0.055, 0.045], 6), cx - 1.95, 0, fz + 0.75, '#5a3c22', { f: 'legno' });
      B.asse(0.7, 0.42, 0.07, cx - 1.9, 0.82, fz + 0.82, '#8f6238', { rz: 0.07 });
      B.pezzo(masso(3, 0.1, 0.1, 0.05, 11), cx - 1.9, 0.86, fz + 0.88, '#f0e6cc');
      B.pezzo(blocco(0.1, 0.06, 0.04), cx - 1.9, 0.75, fz + 0.88, '#f0e6cc');
      for (const q of [-0.035, 0.035]) B.pezzo(blocco(0.035, 0.04, 0.02), cx - 1.9 + q, 0.86, fz + 0.935, '#1a1010');
      for (let i = 0; i < 4; i++) put(rocce[i % 3], cx + 1.7 + (i % 2) * 0.4, -0.03, fz + 0.4 + i * 0.22, 0, i * 2, 0, 0.3, 0.32, 0.3, rc, 1.2);
      if (b.region === 'cenere') for (let i = 0; i < 6; i++) V.pezzo(cristallo(0.11, 0.55 + (i % 3) * 0.2, i), cx - 1.75 + i * 0.7, 0.35 + (i % 3) * 0.55 + (i === 2 || i === 3 ? 1.3 : 0), fz - 0.05 - (i % 2) * 0.1, i % 2 ? '#7fd6ff' : '#c77dff', { rx: 0.5, rz: (2.5 - i) * 0.25, k: 0.9 });
    } else {
      // torre rotonda: corsi di conci a due toni, contrafforti, feritoie accese, corona di beccatelli
      // coi merli e il tetto a cono di scaglie un po' storto, con la bandierina
      const r = Math.min(b.w, b.h) / 2 - 0.12;
      const hgt = 5.2;
      const st = b.region === 'cenere' ? '#7a6a60' : b.region === 'dune' ? '#b89a6c' : b.region === 'gelo' ? '#98a4b2' : b.region === 'selva' ? '#7a6e8c' : '#948878';
      B.pezzo(tornito([[r * 1.14, 0], [r * 1.12, 0.35], [r * 1.02, 0.5], [r * 0.97, hgt]], 14), cx, 0, cz, st, { f: 'pietra', p: { giu: 0.62, su: 1.05, grana: 0.05 } });
      for (let i = 0; i < 12; i++) {
        const y = 0.62 + i * 0.385;
        const R = r * (1.02 - (y / hgt) * 0.05);
        for (let k = 0; k < 14; k++) {
          const q = caso(k, i, b.x);
          if (q < 0.5) continue;
          const a = ((k + (i % 2) * 0.5) / 14) * Math.PI * 2;
          B.sasso(0.52 * R * 0.8, 0.34, 0.12, cx + Math.sin(a) * (R - 0.02), y, cz + Math.cos(a) * (R - 0.02), st, { ry: a, k: 0.72 + q * 0.5 });
        }
      }
      for (let k = 0; k < 10; k++) {
        const a = ((k + 0.5) / 10) * Math.PI * 2;
        B.sasso(0.26, 0.36, 0.3, cx + Math.sin(a) * (r + 0.06), hgt - 0.16, cz + Math.cos(a) * (r + 0.06), st, { ry: a, k: 0.85 });
        B.sasso(0.5, 0.5, 0.26, cx + Math.sin(a) * (r + 0.16), hgt + 0.52, cz + Math.cos(a) * (r + 0.16), st, { ry: a, k: 1.12 });
      }
      B.pezzo(tornito([[r * 0.9, 0], [r + 0.24, 0], [r + 0.32, 0.07], [r + 0.3, 0.28], [r - 0.1, 0.28]], 14), cx, hgt, cz, st, { f: 'pietra', k: 1.1 });
      const tc = b.region === 'cenere' ? '#5a3230' : b.region === 'dune' ? '#a8603a' : b.region === 'gelo' ? '#4a6a8a' : b.region === 'selva' ? '#7a3a7a' : '#5a4672';
      const TH = 2.7, TR = r * 0.98;
      for (let i = 0; i < 7; i++) {
        const q = (k: number) => TR * Math.pow(1 - k, 1.08) + 0.02;
        const y0 = (i / 7) * TH, y1 = ((i + 1) / 7) * TH;
        B.pezzo(tornito([[q(i / 7) + 0.09, y0 - 0.06], [q(i / 7) + 0.08, y0 + 0.03], [q((i + 1) / 7), y1]], 11), cx + i * 0.018, hgt + 0.45, cz, tc, { ry: i * 0.28, f: 'pietra', k: i % 2 ? 1.1 : 0.88, p: { giu: 0.75, su: 1.1, grana: 0.14 } });
      }
      B.pezzo(rullo(0.03, 0.03, 0.9, 5), cx + 0.13, hgt + 0.45 + TH + 0.35, cz, FERRO);
      B.asse(0.5, 0.24, 0.04, cx + 0.4, hgt + 0.45 + TH + 0.6, cz, '#c03a3a', { rz: -0.08 });
      // feritoie accese ad altezze diverse, con la cornice
      for (const [a, y] of [[0.42, 1.75], [-0.6, 2.7], [0.6, 3.6], [-0.12, 4.3], [1.6, 2.4], [-1.7, 3.4]] as const) {
        const R = r * (1.02 - (y / hgt) * 0.05);
        B.sasso(0.32, 0.66, 0.16, cx + Math.sin(a) * R, y, cz + Math.cos(a) * R, st, { ry: a, k: 1.25 });
        V.pezzo(blocco(0.13, 0.42, 0.03), cx + Math.sin(a) * (R + 0.085), y, cz + Math.cos(a) * (R + 0.085), '#ffb35c', { ry: a, k: 0.9 });
      }
      // portale: conci ad arco, buio dentro e il gradino
      const dz = cz + r * 1.08;
      const hg = new THREE.CircleGeometry(0.44, 9, 0, Math.PI);
      hg.deleteAttribute('uv');
      V.pezzo(hg, cx, 1.02, dz + 0.1, '#0a0606', {});
      V.pezzo(blocco(0.88, 1.02, 0.03, 0), cx, 0.51, dz + 0.085, '#0a0606', {});
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI;
        B.sasso(0.26, 0.28, 0.42, cx + Math.cos(a) * 0.56, 1.02 + Math.sin(a) * 0.56, dz, st, { rz: a, k: 1.15 + (i % 2) * 0.18 });
      }
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) B.sasso(0.3 - (i % 2) * 0.05, 0.33, 0.42, cx + q * 0.57, 0.18 + i * 0.34, dz, st, { k: 1.1 + (i % 2) * 0.2 });
      B.sasso(1.3, 0.08, 0.5, cx, 0.04, dz + 0.24, st, { k: 1.2 });
    }
    F = fatto;
    const tegC = b.kind === 'chiesa' ? '#4c4c66' : '#5c463a';
    const piante = registro;
    registro = null;
    OX = OZ = 0;
    const parti: Stampo['parti'] = [];
    for (const [f, mat] of [[B, () => fattoMat()], [Tg, () => fattoMat({ color: tegC, roughness: 0.85, shadowSide: THREE.DoubleSide })], [V, luceMat]] as [Forme, () => THREE.Material][]) {
      const g = f.fondi();
      f.parts = [];
      if (g) parti.push({ g, mat });
    }
    return { parti, piante };
  };
  for (const b of d.buildings) {
    const cx = b.x + b.w / 2;
    const cz = b.y + b.h / 2;
    const fz = b.y + b.h;
    const meshes: THREE.Mesh[] = [];
    // torri e grotte hanno la pietra della regione, chiese e case abbandonate sono uguali ovunque
    const key = `${b.kind},${b.w},${b.h},${b.kind === 'torre' || b.kind === 'grotta' ? b.region : ''}`;
    let st = stampi.get(key);
    if (!st) stampi.set(key, (st = stampo(b)));
    else {
      OX = b.x;
      OZ = b.y;
      for (const p of st.piante) put(...p);
      OX = OZ = 0;
    }
    for (const { g, mat } of st.parti) {
      const m = mat();
      const me = new THREE.Mesh(g, m);
      me.position.set(b.x, 0, b.y);
      me.castShadow = me.receiveShadow = !(m as THREE.MeshBasicMaterial).isMeshBasicMaterial;
      if (me.castShadow) ombraCorta(me);
      group.add(me);
      meshes.push(me);
    }
    if (b.kind === 'torre') smoke.push({ x: cx, y: 7.8, z: cz, color: '#8a8078' });
    // una torcia accanto alla porta: si vede da lontano che lì si può entrare
    const f = flame(b.kind === 'chiesa' ? '#c8d8ff' : '#ffb766');
    f.scale.setScalar(0.8);
    f.position.set(cx + (b.kind === 'grotta' ? 1.35 : 0.95), 1.35, (b.kind === 'torre' ? cz + Math.min(b.w, b.h) / 2 : fz) + 0.15);
    group.add(f);
    lamps.push({ x: f.position.x, z: f.position.z, flame: f });
    // il palo della torcia è piantato in terra, con il fascio di stracci sotto la fiamma
    fatto.pezzo(ramo([[0, 0, 0], [0.015, 0.6, 0], [0, 1.18, 0]], [0.055, 0.042, 0.045], 6), f.position.x, 0, f.position.z, '#5a3c22', { f: 'legno' });
    fatto.pezzo(tornito([[0, 0], [0.05, 0], [0.095, 0.1], [0.1, 0.17], [0.06, 0.17], [0, 0.12]], 7), f.position.x, 1.12, f.position.z, '#4a443c', { p: { su: 1.3 } });
    for (let i = 0; i < 3; i++) fatto.pezzo(masso(i + 200, 0.13, 0.09, 0.12, 9), f.position.x + Math.cos(i * 2.1) * 0.1, 0.04, f.position.z + Math.sin(i * 2.1) * 0.1, '#8d867c', { f: 'pietra' });
    houseFades.push({ meshes: [], top: meshes, x0: b.x - 0.5, x1: b.x + b.w + 0.5, z0: b.y - (b.kind === 'chiesa' ? 2 : b.kind === 'torre' ? 2.5 : b.kind === 'grotta' ? 2 : 0), z1: b.y + b.h, fade: 1, fadeTop: 1, open: false });
  }

  // case e arredi fusi sono divisi in riquadri da 24 caselle: fuori dallo schermo non si disegnano
  const CELL = 24;
  // le cose basse e sottili non fanno ombra: non si noterebbe, e l'ombra costa quanto un secondo disegno
  const SENZA_OMBRA = new Set(['ciuffo', 'corolla', 'stelo', 'canne', 'ossa', 'sporeg', 'sporep', 'fungo', 'fungog', 'bacche', 'cumulo', 'macchie', 'sponda', 'ninfea']);
  const natura = new Semina(group, d.w, d.h);
  for (const [nome, b] of batches) {
    if (!b.items.length) continue;
    const tipo = nome.split(':')[0];
    natura.aggiungi(tipo, b.geo, b.mat, b.items, !SENZA_OMBRA.has(tipo));
    yield;
  }
  group.userData.natura = natura; // le stagioni ricolorano chiome, coni, ciuffi e cespugli
  for (const m of [...fatto.riquadri(fattoMat(), CELL), ...luci.riquadri(luceMat(), CELL)]) group.add(m);
  yield;
  // mondo nuovo: Torre dell'Infinito, mercato, arena, monumenti e luoghi segreti
  const nuovo = buildMondoScene(d, group, { lamps, smoke, houses: houseFades }, flame);
  yield;
  // la Torre di Guardia del villaggio, con la terrazza e le panchine panoramiche in cima
  const torre = buildWatchtower(d, group, { lamps, houses: houseFades }, flame);
  yield;
  // il mare a est, col fondale, le isole e il pontile di Nerina
  const mare = d.mare ? new MareVista(d, group) : null;
  yield;
  const isole = mare ? new IsoleVista(d, group, mare, { lamps, houses: houseFades }, flame) : null;
  yield;
  // la stalla di Ulderico
  const stalla = buildStable(d, group, { lamps, houses: houseFades }, flame);
  yield;
  // gli avamposti alleati, uno per chiamata
  const avamposti = yield* buildAvamposti(d, group, { lamps, smoke, houses: houseFades }, flame);
  yield;
  // il mondo fermo non trema e non si deforma come i personaggi: niente sfarfallio
  group.traverse((ob) => {
    const m = (ob as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    for (const mm of Array.isArray(m) ? m : [m]) mm.userData.steady = true;
  });
  const vivi = [{ nome: 'mondo', s: nuovo }, { nome: 'torre', s: torre }, { nome: 'stalla', s: stalla }, { nome: 'avamposti', s: avamposti }];
  const mondo: MondoScene = {
    animate(t, dt, cx, cz) {
      for (const q of vivi) riparo(q.nome, () => q.s.animate(t, dt, cx, cz));
    },
  };
  const campioni = () => {
    const out: THREE.Object3D[] = [];
    const visti = new Set<THREE.Material>();
    for (const b of batches.values()) {
      if (!b.items.length || visti.has(b.mat)) continue;
      visti.add(b.mat);
      const m = new THREE.InstancedMesh(b.geo, b.mat, 1);
      m.setMatrixAt(0, new THREE.Matrix4());
      m.setColorAt(0, new THREE.Color('#888888'));
      m.castShadow = m.receiveShadow = true;
      out.push(m);
    }
    // case, tegole, metalli e vetri: pieni e velati (il velo cambia shader)
    const f = new Forme().asse(0.8, 0.5, 0.5, 0, 0, 0, '#888888').fondi()!;
    const l = new Forme(true).pezzo(blocco(0.5, 0.5, 0.5), 0, 0, 0, '#888888').fondi()!;
    for (const velato of [false, true])
      for (const [g, mt] of [[f, fattoMat()], [f, fattoMat({ shadowSide: THREE.DoubleSide })], [f, metalloMat()], [l, luceMat()]] as const) {
        mt.userData.steady = true;
        if (velato) (mt.transparent = true), (mt.opacity = 0.3), (mt.depthWrite = false);
        const m = new THREE.Mesh(g, mt);
        m.castShadow = m.receiveShadow = true;
        out.push(m);
      }
    return [...out, ...(mare?.campioni() ?? []), ...(isole?.campioni() ?? [])];
  };
  stringi(group);
  return { group, lamps, water, waterMat, smoke, houses: houseFades, natura, mondo, mare, isole, campioni };
}

/**
 * Colori della mappa tenuti in memoria normale (non in un canvas): su iPhone un canvas fuori
 * schermo può essere buttato o rovinato dalla memoria grafica (mappa nera, minimappa a macchie).
 * Da qui la mappa si copia pixel per pixel con putImageData, che non dipende da nessuna texture.
 */
export function mapPixels(d: OverworldData): Uint32Array {
  const cv = minimapImage(d);
  const data = cv.getContext('2d')!.getImageData(0, 0, d.w, d.h).data;
  return new Uint32Array(data.buffer.slice(0));
}

export interface MapBlit {
  key: string;
  img: ImageData | null;
}

/** Disegna nel canvas la parte di mappa che parte da (sx, sy) a scala k (pixel per casella). */
export function blitMap(g: CanvasRenderingContext2D, px: Uint32Array, mw: number, mh: number, W: number, H: number, sx: number, sy: number, k: number, cache: MapBlit, bg = 0xff09070a): void {
  const key = `${W},${H},${sx.toFixed(3)},${sy.toFixed(3)},${k.toFixed(4)}`;
  if (cache.key !== key || !cache.img || cache.img.width !== W || cache.img.height !== H) {
    const img = cache.img && cache.img.width === W && cache.img.height === H ? cache.img : g.createImageData(W, H);
    const out = new Uint32Array(img.data.buffer);
    const cols = new Int32Array(W);
    for (let x = 0; x < W; x++) {
      const tx = Math.floor(sx + x / k);
      cols[x] = tx >= 0 && tx < mw ? tx : -1;
    }
    for (let y = 0; y < H; y++) {
      const ty = Math.floor(sy + y / k);
      const row = y * W;
      if (ty < 0 || ty >= mh) {
        out.fill(bg, row, row + W);
        continue;
      }
      const base = ty * mw;
      for (let x = 0; x < W; x++) {
        const c = cols[x];
        out[row + x] = c < 0 ? bg : px[base + c];
      }
    }
    cache.img = img;
    cache.key = key;
  }
  g.putImageData(cache.img!, 0, 0);
}

const WATER_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const WATER_FRAG = /* glsl */ `
uniform sampler2D tMask;
uniform sampler2D uRumore;
uniform vec2 uLati;
uniform float time;
uniform vec3 lDir;
uniform vec3 lCol;
uniform float glint;
uniform float glintPow;
uniform vec3 skyCol;
uniform float wet;
varying vec2 vUv;
varying vec3 vW;
#include <fog_pars_fragment>

void main() {
  // la riva segue gli stessi frastagli del terreno, pixel per pixel
  vec2 ps = (floor(vW.xz * 32.0) + 0.5) / 32.0;
  vec2 mos = ${SFRANGIA};
  vec3 m = texture2D(tMask, vec2(ps.x + mos.x, uLati.y - ps.y - mos.y) / uLati).rgb;
  float water = smoothstep(0.44, 0.6, m.r);
  // le pozzanghere crescono quando piove e si restringono asciugandosi
  float pud = smoothstep(0.55 - 0.3 * wet, 0.72 - 0.3 * wet, m.g) * (1.0 - water);
  float a = water + pud;
  // increspature: somma di onde che scorrono (derivate già calcolate: 4 coseni, leggero)
  vec2 p = vW.xz;
  float c1 = cos(p.x * 1.7 + time * 1.3);
  float c2 = cos(p.y * 2.3 - time * 1.1);
  float c3 = cos((p.x + p.y) * 3.1 + time * 2.0);
  float c4 = cos((p.x - p.y) * 5.3 - time * 2.6);
  float dx = 0.85 * c1 + 0.78 * c3 + 0.8 * c4;
  float dz = 1.6 * c2 + 0.78 * c3 - 0.8 * c4;
  // onde basse e allungate verso la camera: il riflesso si stira in una scia verticale
  float k = mix(0.025, 0.06, water);
  vec3 N = normalize(vec3(-dx * k * 0.3, 1.0, -dz * k));
  vec3 V = normalize(cameraPosition - vW);
  vec3 R = reflect(-V, N);
  // il riflesso del sole o della luna: la luce "specchiata" sta davanti alla camera, così la scia
  // si vede sull'acqua a metà schermo; spostata a destra o sinistra col sole
  vec3 L = normalize(vec3(lDir.x * 0.55, 0.62 + 0.25 * lDir.y, -0.62));
  float rl = max(dot(R, L), 0.0);
  float spec = pow(rl, glintPow) * glint;
  // brillii che si accendono e spengono, solo dove arriva il riflesso largo
  vec2 cell = floor(p * 8.0);
  float h = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(time * 2.5 + m.b * 7.0)) * 43758.5453);
  float sparkle = step(0.94, h) * pow(rl, glintPow * 0.25) * glint * 0.45 * water;
  float s = spec * (water + pud * 0.45) + sparkle;
  // corpo: il cielo riflesso; nelle pozzanghere un fondo scuro di fango bagnato sotto
  float fres = 0.25 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 2.0);
  vec3 body = mix(vec3(0.02, 0.025, 0.03), skyCol * mix(0.18, 0.5, water), fres);
  float bodyA = water * 0.22 + pud * 0.55;
  vec3 col = body * bodyA + lCol * s;
  float ff = 0.0;
  #ifdef USE_FOG
    ff = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor = vec4(col * (1.0 - ff), bodyA * (1.0 - ff));
}`;
