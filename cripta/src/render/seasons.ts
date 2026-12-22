import * as THREE from 'three';
import { REGION_IDS, type OverworldData, type RegionId } from '../game/overworld';
import type { Semina } from './semina';
import type { LightRig } from './sky';
import { Fogliame } from './fogliame';
import { ArrediStagione } from './arredistagione';
import { assaggio, condivisiMat } from './forme';
import { STABLE_H, STABLE_W } from '../game/stalla';
import { SEASON_IDS, isTemperate, type SeasonId, type SeasonView } from '../game/calendar';

/**
 * Le stagioni sul mondo, a poco prezzo:
 * - il terreno: un ritocco nello shader del suo materiale (tinta dell'erba, fiori o foglie cadute a
 *   mazzi, neve che si posa a chiazze), con una maschera delle regioni "temperate";
 * - tutto ciò che è costruito o cresce (alberi, tetti, staccionate, sassi, panchine): d'inverno la
 *   neve si posa solo sulle facce che guardano in su, così le forme e i colori restano;
 * - le chiome cambiano una pianta alla volta, a fette, mentre la mattina passa;
 * - luce, cielo e foschia prendono il tono della stagione;
 * - foglie, petali, farfalle, orme nella neve (fogliame.ts) e gli arredi del villaggio
 *   (arredistagione.ts): fiori, girasoli, mucchi di foglie, pupazzi di neve.
 */

interface Look {
  /** moltiplicatore dell'erba (spazio lineare) */
  tint: [number, number, number];
  /** fiori o foglie cadute sull'erba: quantità e due colori */
  dots: number;
  dotA: string;
  dotB: string;
  foglia: boolean;
  /** luce: colore e forza del sole, colore del cielo, tono finale, foschia */
  sole: [number, number, number];
  cielo: [number, number, number];
  tono: [number, number, number];
  foschia: string;
  foschiaK: number;
}

const LOOKS: Record<SeasonId, Look> = {
  primavera: { tint: [0.95, 1.2, 0.74], dots: 1, dotA: '#ff9ad0', dotB: '#fff27a', foglia: false, sole: [1.02, 1.0, 0.95], cielo: [1.02, 1.04, 1.02], tono: [1.0, 1.02, 0.98], foschia: '#c8dcc8', foschiaK: 0.15 },
  estate: { tint: [1.42, 1.12, 0.46], dots: 0.32, dotA: '#ffe04a', dotB: '#e8483a', foglia: false, sole: [1.2, 1.06, 0.8], cielo: [1.0, 1.0, 0.94], tono: [1.06, 1.01, 0.9], foschia: '#e8d8a0', foschiaK: 0.22 },
  autunno: { tint: [1.75, 0.92, 0.36], dots: 1.5, dotA: '#d8501a', dotB: '#f0b020', foglia: true, sole: [1.14, 0.92, 0.7], cielo: [1.04, 0.96, 0.92], tono: [1.07, 0.97, 0.87], foschia: '#d09a68', foschiaK: 0.28 },
  inverno: { tint: [0.92, 0.95, 0.98], dots: 0, dotA: '#ffffff', dotB: '#ffffff', foglia: false, sole: [0.8, 0.88, 1.02], cielo: [0.84, 0.92, 1.06], tono: [0.95, 0.99, 1.06], foschia: '#c8d8ea', foschiaK: 0.42 },
};

const AUTUMN = ['#d8541e', '#e8901e', '#c0301e', '#e8b82a', '#a8401a'].map((c) => new THREE.Color(c));
const BLOSSOM = [new THREE.Color('#f0a8c4'), new THREE.Color('#f8dce6')];
const SECCO = new THREE.Color('#5a4a3a');
const GELO = new THREE.Color('#a8bccc');

interface Foliage {
  /** colori di tutte le istanze del tipo, da ritoccare */
  colori: Float32Array;
  base: Float32Array;
  kind: string;
  /** l'istanza sta in una regione temperata */
  mask: Uint8Array;
}

/** istanze ricolorate al massimo in un fotogramma: il cambio non si sente */
const FETTA = 5000;

let rumore: THREE.DataTexture | null = null;
/** Rumore morbido che si ripete: R macchie larghe, G fini, B granelli. */
function texRumore(): THREE.DataTexture {
  if (rumore) return rumore;
  const N = 128;
  let s = 41;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const strato = (passi: number) => {
    const g = Array.from({ length: passi * passi }, rnd);
    return (x: number, y: number) => {
      const fx = (x / N) * passi, fy = (y / N) * passi;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const u = fx - x0, v = fy - y0;
      const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
      const q = (i: number, j: number) => g[(j % passi) * passi + (i % passi)];
      return (q(x0, y0) * (1 - a) + q(x0 + 1, y0) * a) * (1 - b) + (q(x0, y0 + 1) * (1 - a) + q(x0 + 1, y0 + 1) * a) * b;
    };
  };
  const l1 = strato(8), l2 = strato(16), f1 = strato(32), f2 = strato(64);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const o = (y * N + x) * 4;
      d[o] = (l1(x, y) * 0.65 + l2(x, y) * 0.35) * 255;
      d[o + 1] = (f1(x, y) * 0.6 + f2(x, y) * 0.4) * 255;
      d[o + 2] = rnd() * 255;
      d[o + 3] = 255;
    }
  rumore = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  rumore.wrapS = rumore.wrapT = THREE.RepeatWrapping;
  rumore.magFilter = rumore.minFilter = THREE.LinearFilter;
  rumore.needsUpdate = true;
  return rumore;
}

const POSTO = `
  {
    vec4 stq = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      stq = instanceMatrix * stq;
    #endif
    stq = modelMatrix * stq;
    vSeasonXZ = stq.xz;
    vSeasonY = stq.y;
  }`;

const UNI = `varying vec2 vSeasonXZ;
varying float vSeasonY;
uniform float uSeasonSnow;
uniform sampler2D uSeasonMask;
uniform sampler2D uSeasonNoise;
uniform vec2 uSeasonSize;
`;

const TERRENO = `
  {
    vec3 c = diffuseColor.rgb;
    float region = texture2D(uSeasonMask, vSeasonXZ / uSeasonSize).g;
    float water = smoothstep(0.01, 0.05, c.b - max(c.r, c.g));
    // suErba, passo e rumLargo li prepara terreno.ts
    float green = max(suErba, smoothstep(0.0, 0.035, c.g - max(c.r, c.b) * 0.95)) * (1.0 - water) * region;
    vec4 largo = texture2D(uSeasonNoise, vSeasonXZ / 23.0);
    c = mix(c, c * uSeasonTint * (0.86 + 0.28 * largo.r), green);
    // fiorellini e foglie cadute, disegnati a pixel (32 per casella): a mazzi, mai a tappeto
    float lontano = passo * 32.0;
    if (uSeasonDots * green > 0.01 && lontano < 2.4) {
      vec2 cella = floor(vSeasonXZ * 2.0);
      // senza seno: sui telefoni la precisione del seno fa righe
      vec4 h = fract(cella.xyxy * vec4(0.1031, 0.1030, 0.0973, 0.1099));
      h += dot(h, h.wzxy + 33.33);
      h = fract((h.xxyz + h.yzzw) * h.zywx);
      float mazzo = texture2D(uSeasonNoise, cella / 41.0).r;
      if (h.x < uSeasonDots * (0.05 + 0.62 * smoothstep(0.42, 0.7, mazzo))) {
        vec2 p = floor(vSeasonXZ * 32.0 - (cella * 16.0 + 4.0 + floor(h.yz * 8.0)));
        vec3 col = mix(uSeasonDotA, uSeasonDotB, step(0.62, h.w));
        float vivo = 1.0 - smoothstep(1.2, 2.4, lontano);
        float forma, cuore = 0.0;
        if (uSeasonFoglia > 0.5) {
          // foglia: una losanga storta con la nervatura
          vec2 q = h.w > 0.5 ? p : p.yx;
          forma = step(abs(q.x + q.y), 2.0) * step(abs(q.x - q.y), 4.0);
          col *= q.x == q.y ? 0.72 : 0.8 + 0.25 * step(q.x, q.y);
        } else {
          // quattro petali attorno a un cuore giallo; i piccoli sono una croce di tre pixel
          vec2 a = abs(p);
          forma = h.w > 0.4 ? step(max(a.x, a.y), 2.0) * step(a.x + a.y, 3.0) : step(a.x + a.y, 1.0);
          col *= 1.0 - 0.34 * step(abs(a.x - a.y), 0.5) * step(0.5, a.x) - 0.12 * step(0.5, p.y);
          cuore = step(abs(p.x) + abs(p.y), 0.5);
          col *= 0.84 + 0.16 * step(p.y, 0.0);
        }
        // l'ombra di sotto stacca il fiore dall'erba
        float ombra = step(abs(p.x - 1.0) + abs(p.y - 2.0), 2.0);
        c *= 1.0 - 0.38 * ombra * vivo;
        c = mix(c, mix(col * 0.8, vec3(0.75, 0.42, 0.04), cuore), clamp(forma, 0.0, 1.0) * vivo);
      }
    }
    // neve: si posa a chiazze che si allargano. I prati si coprono del tutto; su strade e piazza
    // resta calpestata, a tratti, così si vede sempre dove si cammina
    if (uSeasonSnow > 0.001) {
      vec2 ps = floor(vSeasonXZ * 32.0) / 32.0;
      vec4 na = texture2D(uSeasonNoise, ps / 11.0);
      vec4 nb = texture2D(uSeasonNoise, ps / 4.0);
      float n = na.r * 0.6 + nb.g * 0.4;
      float f = uSeasonSnow * region * (1.0 - water);
      float soglia = 1.0 - f * mix(0.5, 1.15, green);
      float s = smoothstep(soglia - 0.025, soglia + 0.025, n) * step(0.001, f);
      // il bordo della chiazza fa un filo d'ombra: la neve ha uno spessore
      float orlo = smoothstep(soglia - 0.09, soglia - 0.02, n) * (1.0 - s) * step(0.001, f);
      c *= 1.0 - 0.35 * orlo;
      vec3 neve = mix(vec3(0.37, 0.46, 0.62), vec3(0.57, 0.63, 0.73), smoothstep(0.3, 0.62, nb.r * 0.5 + na.g * 0.5));
      neve *= 0.93 + 0.1 * texture2D(uSeasonNoise, ps / 4.0 + 0.37).b;
      neve += step(0.993, texture2D(uSeasonNoise, floor(vSeasonXZ * 32.0) / 128.0).b) * 0.3;
      c = mix(mix(c, neve, 0.16 * f), neve, s);
    }
    diffuseColor.rgb = c;
  }`;

/** La neve sulle facce che guardano in su (dopo la normale, prima della luce). */
/** L'erba delle isole prende la tinta della stagione, come quella di terra. */
const TINTA_ISOLA = `
  {
    float verde = smoothstep(0.0, 0.035, diffuseColor.g - max(diffuseColor.r, diffuseColor.b) * 0.95);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uSeasonTint, verde);
  }`;
const POSATA = `
  if (uSeasonSnow > 0.001) {
    float region = dot(texture2D(uSeasonMask, vSeasonXZ / uSeasonSize).rg, uSeasonCanale);
    float su = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    vec4 nn = texture2D(uSeasonNoise, vSeasonXZ / 3.0);
    float s = smoothstep(0.0, 0.1, su - 0.32 - (1.0 - uSeasonSnow) * 0.9 - (nn.g - 0.5) * 0.5) * region;
    // sotto il pelo dell'acqua e dove arriva la risacca la neve si scioglie
    s *= smoothstep(-0.17, -0.03, vSeasonY + (nn.r - 0.5) * 0.12);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.54, 0.61, 0.72) * (0.9 + 0.14 * nn.r), s * 0.94);
  }`;

export class SeasonFx {
  group = new THREE.Group();
  /** foglie, petali, farfalle e orme */
  fogliame = new Fogliame();
  /** cose di stagione sparse per il villaggio */
  arredi = new ArrediStagione(this.fogliame);
  private root: THREE.Object3D | null = null;
  private uni = {
    uSeasonTint: { value: new THREE.Vector3(1, 1, 1) },
    uSeasonDots: { value: 0 },
    uSeasonDotA: { value: new THREE.Color('#ffffff') },
    uSeasonDotB: { value: new THREE.Color('#ffffff') },
    uSeasonFoglia: { value: 0 },
    uSeasonSnow: { value: 0 },
    uSeasonNoise: { value: texRumore() as THREE.Texture },
    uSeasonMask: { value: null as THREE.Texture | null },
    uSeasonSize: { value: new THREE.Vector2(1, 1) },
  };
  private foliage: Foliage[] = [];
  private natura: Semina | null = null;
  private view: SeasonView | null = null;
  private snow = 0;
  /** passaggio di colore delle piante in corso: da, a, quanto; e dove si è arrivati */
  private painted = '';
  private job: { a: SeasonId; b: SeasonId; k: number; snow: number; f: number; i: number } | null = null;
  /** quanto si è in terra temperata (0-1), sfumato: luce e particelle della stagione */
  private qui = 1;
  private snap = true;
  private col = { v: new THREE.Vector3(), c: new THREE.Color(), d: new THREE.Color() };

  constructor() {
    this.group.add(this.fogliame.group, this.arredi.group);
  }

  /** Quanta neve si vede adesso (per i passi e i suoni). */
  get neve() {
    return this.uni.uSeasonSnow.value * this.qui;
  }

  /** Stagione, passaggio e neve (0-1) da mostrare. */
  set(v: SeasonView, snow: number) {
    this.view = v;
    this.snow = snow;
  }

  /** Il mondo disegnato: si cercano terreno, piante e tutto ciò su cui può nevicare (una volta per mondo). */
  private attach(root: THREE.Object3D, d: OverworldData) {
    this.root = root;
    this.foliage = [];
    this.painted = '';
    this.job = null;
    this.snap = true;
    this.prepara(d);
    const mask = this.mask!;
    root.traverse((o) => this.innevabile(o));
    this.natura = (root.userData.natura as Semina | undefined) ?? null;
    for (const t of this.natura?.tipi ?? []) {
      this.innevabile(t.mesh);
      if (!['chioma', 'cono', 'ciuffo', 'cespuglio', 'corolla', 'stelo'].includes(t.kind)) continue;
      const maskI = new Uint8Array(t.n);
      let any = false;
      for (let i = 0; i < t.n; i++) {
        const tx = Math.floor(t.M[i * 16 + 12]);
        const tz = Math.floor(t.M[i * 16 + 14]);
        maskI[i] = tx >= 0 && tz >= 0 && tx < d.w && tz < d.h && mask[(tz * d.w + tx) * 2] > 0 ? 1 : 0;
        any ||= !!maskI[i];
      }
      if (any) this.foliage.push({ colori: t.C, base: t.C.slice(), kind: t.kind, mask: maskI });
    }
    this.arredi.posa(d);
  }

  private mask: Uint8Array | null = null;
  private maskOf: OverworldData | null = null;
  /** Maschera del mondo: R dove la stagione si vede, G lo stesso ma senza l'interno delle botteghe. */
  prepara(d: OverworldData) {
    if (this.maskOf === d) return;
    this.maskOf = d;
    const mask = (this.mask = new Uint8Array(d.w * d.h * 2));
    for (let i = 0; i < d.w * d.h; i++) mask[i * 2] = mask[i * 2 + 1] = isTemperate((REGION_IDS[d.region[i]] ?? 'prati') as RegionId) ? 255 : 0;
    for (const h of d.houses) if (h.open) for (let y = h.y; y < h.y + h.h; y++) for (let x = h.x; x < h.x + h.w; x++) mask[(y * d.w + x) * 2 + 1] = 0;
    // sotto la tettoia della stalla non nevica
    const st = d.stalla;
    if (st) for (let y = st.y0; y < st.y0 + STABLE_H; y++) for (let x = st.x0; x < st.x0 + STABLE_W; x++) mask[(y * d.w + x) * 2 + 1] = 0;
    // bacheche, panche, orto e il resto fatto coi materiali in comune: la neve si posa anche lì
    const C = condivisiMat();
    for (const m of [C.solido, C.metallo]) this.innevaMateriale(m as THREE.MeshStandardMaterial);
    const tex = new THREE.DataTexture(mask, d.w, d.h, THREE.RGFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.unpackAlignment = 1;
    tex.needsUpdate = true;
    this.uni.uSeasonMask.value?.dispose();
    this.uni.uSeasonMask.value = tex;
    this.uni.uSeasonSize.value.set(d.w, d.h);
  }

  /** Aggancia la stagione al materiale di un oggetto del mondo (una volta sola per materiale). */
  innevabile(o: THREE.Object3D) {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const terreno = o.userData.season === 'terreno';
    for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[]) {
      if (!(m.isMeshStandardMaterial || (m as unknown as THREE.MeshLambertMaterial).isMeshLambertMaterial)) continue;
      // vetri accesi e metalli lucidi restano puliti
      if (!terreno && m.metalness > 0.6) continue;
      this.innevaMateriale(m, terreno ? 'terreno' : o.userData.season === 'isola' ? 'isola' : o.userData.season === 'tetto' ? 'r' : 'g');
    }
  }

  private innevaMateriale(m: THREE.MeshStandardMaterial, dove: 'terreno' | 'isola' | 'r' | 'g' = 'g') {
    if (m.userData.seasonPatched) return;
    m.userData.seasonPatched = true;
    this.aggancia(m, dove);
  }

  private aggancia(m: THREE.MeshStandardMaterial, dove: 'terreno' | 'isola' | 'r' | 'g') {
    const prev = m.onBeforeCompile;
    const uni = this.uni;
    m.onBeforeCompile = (sh, r) => {
      prev.call(m, sh, r);
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = 'varying vec2 vSeasonXZ;\nvarying float vSeasonY;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + POSTO);
      if (dove !== 'terreno') {
        sh.uniforms.uSeasonCanale = { value: dove === 'r' ? CANALE_R : CANALE_G };
        sh.fragmentShader = UNI + 'uniform vec2 uSeasonCanale;\nuniform vec3 uSeasonTint;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (dove === 'isola' ? TINTA_ISOLA : '') + POSATA);
        return;
      }
      const testa = `${UNI}uniform vec3 uSeasonTint;
uniform float uSeasonDots;
uniform float uSeasonFoglia;
uniform vec3 uSeasonDotA;
uniform vec3 uSeasonDotB;
`;
      // il terreno composto dalla scheda grafica (terreno.ts) segna da sé dove va la stagione
      const segno = '/*STAGIONI*/';
      sh.fragmentShader = testa + sh.fragmentShader.replace(segno, TERRENO);
    };
    const key = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => key() + (dove === 'terreno' || dove === 'isola' ? `|stagioni-${dove}` : '|stagioni');
    m.needsUpdate = true;
  }

  // ───────────────────────── le piante ─────────────────────────

  /** Il colore di una pianta in una stagione (scritto in `c`, che entra col colore di base). */
  private colora(c: THREE.Color, s: SeasonId, kind: string, r: number) {
    const leafy = kind === 'chioma' || kind === 'cespuglio';
    if (s === 'primavera') {
      if (leafy) c.multiply(TMP.setRGB(1.0, 1.24, 0.74));
      if (kind === 'chioma' && r < 0.3) c.lerp(BLOSSOM[r < 0.17 ? 0 : 1], 0.78);
      if (kind === 'ciuffo') c.multiply(TMP.setRGB(0.95, 1.2, 0.74));
    } else if (s === 'estate') {
      if (leafy) c.multiply(TMP.setRGB(1.2, 1.12, 0.6));
      if (kind === 'ciuffo') c.multiply(TMP.setRGB(1.42, 1.12, 0.5));
    } else if (s === 'autunno') {
      if (leafy) c.lerp(AUTUMN[Math.floor(r * 97) % AUTUMN.length], 0.84);
      if (kind === 'ciuffo') c.multiply(TMP.setRGB(1.7, 0.95, 0.4));
    } else {
      // d'inverno le chiome sono secche e brune: la neve ce la mette lo shader, sopra
      if (leafy) c.lerp(SECCO, 0.72);
      if (kind === 'ciuffo') c.lerp(GELO, 0.6);
      if (kind === 'corolla') c.lerp(GELO, 0.8);
      if (kind === 'cono') c.multiply(TMP.setRGB(0.85, 0.98, 1.0));
    }
  }

  /** Porta avanti la ricolorazione: a fette, una pianta alla volta. */
  private ridipingi(tutto: boolean) {
    const v = this.view!;
    // le prime foglie girano già la sera prima
    const next = SEASON_IDS[(SEASON_IDS.indexOf(v.season) + 1) % 4];
    const a = v.eve > 0 && v.k >= 1 ? v.season : v.from;
    const b = v.eve > 0 && v.k >= 1 ? next : v.season;
    const k = Math.round((v.eve > 0 && v.k >= 1 ? v.eve * 0.12 : v.k) * 30) / 30;
    const key = `${a}>${b}:${k}`;
    if (key !== this.painted) {
      this.painted = key;
      this.job = { a, b, k, snow: this.snow, f: 0, i: 0 };
    }
    const j = this.job;
    if (!j) return;
    let left = tutto ? Infinity : FETTA;
    const { c, d } = this.col;
    while (j.f < this.foliage.length && left > 0) {
      const f = this.foliage[j.f];
      const end = Math.min(f.mask.length, j.i + left);
      left -= end - j.i;
      for (let i = j.i; i < end; i++) {
        if (!f.mask[i]) continue;
        const o = i * 3;
        const r = ((i * 2654435761) >>> 0) / 4294967296;
        // ogni pianta ha il suo momento: il bosco cambia un albero alla volta
        const mio = Math.max(0, Math.min(1, j.k * 1.7 - ((r * 7) % 1) * 0.7));
        c.setRGB(f.base[o], f.base[o + 1], f.base[o + 2]);
        if (mio >= 1 || j.a === j.b) this.colora(c, j.b, f.kind, r);
        else {
          d.copy(c);
          this.colora(c, j.a, f.kind, r);
          if (mio > 0) {
            this.colora(d, j.b, f.kind, r);
            c.lerp(d, mio);
          }
        }
        f.colori[o] = c.r;
        f.colori[o + 1] = c.g;
        f.colori[o + 2] = c.b;
      }
      j.i = end;
      if (end >= f.mask.length) (j.f++, (j.i = 0));
    }
    if (j.f >= this.foliage.length) {
      this.job = null;
      this.natura?.ricolora();
    }
  }

  // ───────────────────────── luce ─────────────────────────

  /** Il tono della stagione su sole, cielo, colore finale e foschia (la luce si ricalcola a ogni fotogramma). */
  luce(R: LightRig, fog: THREE.Color) {
    const v = this.view;
    if (!v || !this.qui) return;
    const A = LOOKS[v.from];
    const B = LOOKS[v.season];
    const giorno = 1 - R.moon * 0.6;
    const m = (t: THREE.Color, x: [number, number, number], y: [number, number, number]) => {
      const q = this.qui * giorno;
      t.r *= 1 + (x[0] + (y[0] - x[0]) * v.k - 1) * q;
      t.g *= 1 + (x[1] + (y[1] - x[1]) * v.k - 1) * q;
      t.b *= 1 + (x[2] + (y[2] - x[2]) * v.k - 1) * q;
    };
    m(R.key, A.sole, B.sole);
    m(R.sky, A.cielo, B.cielo);
    m(R.grade, A.tono, B.tono);
    // la neve è chiara per conto suo: meno alone, sennò vela anche chi ci cammina sopra
    const bianco = this.neve * giorno;
    R.bloomThr += bianco * 0.75;
    R.bloom *= 1 - bianco * 0.45;
    R.rays *= 1 - bianco * 0.75;
    R.keyI *= 1 - bianco * 0.12;
    fog.lerp(this.col.c.set(A.foschia).lerp(this.col.d.set(B.foschia), v.k), (A.foschiaK + (B.foschiaK - A.foschiaK) * v.k) * this.qui * (1 - R.moon * 0.85));
  }

  // ───────────────────────── ogni fotogramma ─────────────────────────

  /** Aggancia il mondo nuovo, porta avanti il passaggio, muove le particelle. `passi`: chi cammina qui attorno. */
  frame(scene: THREE.Scene, root: THREE.Object3D | null, d: OverworldData | null, dt: number, hx: number, hz: number, t: number, night: number, passi: readonly Passo[], leggero: boolean) {
    if (this.group.parent !== scene) scene.add(this.group);
    this.group.visible = !!root;
    const u = this.uni;
    if (!root || !d || !this.view) {
      // in casa e nelle grotte non nevica
      u.uSeasonSnow.value = 0;
      this.snap = true;
      return;
    }
    if (root !== this.root) this.attach(root, d);
    const v = this.view;
    const A = LOOKS[v.from];
    const B = LOOKS[v.season];
    const e = this.snap ? 1 : Math.min(1, dt * 1.2);
    u.uSeasonTint.value.lerp(this.col.v.set(...A.tint).lerp(TMPV.set(...B.tint), v.k), e);
    // i fiori di prima spariscono, poi spuntano quelli nuovi
    const L = v.k < 0.5 ? A : B;
    const dots = v.from === v.season ? B.dots : v.k < 0.5 ? A.dots * (1 - v.k * 2) : B.dots * (v.k * 2 - 1);
    u.uSeasonDots.value += (dots - u.uSeasonDots.value) * e;
    u.uSeasonDotA.value.set(L.dotA);
    u.uSeasonDotB.value.set(L.dotB);
    u.uSeasonFoglia.value = L.foglia ? 1 : 0;
    u.uSeasonSnow.value += (this.snow - u.uSeasonSnow.value) * e;
    const tx = Math.floor(hx);
    const tz = Math.floor(hz);
    const inMare = REGION_IDS[d.region[tz * d.w + tx]] === 'mare';
    const temperate = tx >= 0 && tz >= 0 && tx < d.w && tz < d.h && this.mask![(tz * d.w + tx) * 2] > 0;
    this.qui = this.snap ? +temperate : Math.max(0, Math.min(1, this.qui + (temperate ? dt : -dt) * 0.5));
    this.ridipingi(this.snap);
    this.snap = false;
    this.fogliame.frame(temperate && !inMare ? v : null, dt, hx, hz, t, night, this.neve, passi, leggero);
    this.arredi.frame(v, this.snow, dt, hx, hz, t);
  }

  /**
   * Un esemplare per ogni variante di shader del mondo già agganciato alle stagioni: con i pezzi di
   * prova di overworld.ts copre anche ciò che sta lontano da dove si comincia.
   */
  provini(root: THREE.Object3D): THREE.Object3D[] {
    const out = new Map<string, THREE.Object3D>();
    root.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      const mat = m.material as THREE.MeshStandardMaterial;
      this.innevabile(o);
      if (!m.isMesh || !mat?.userData?.seasonPatched) return;
      const k = [mat.type, !!mat.map, mat.vertexColors, mat.flatShading, mat.side, mat.transparent, mat.alphaTest, !!mat.emissiveMap, mat.customProgramCacheKey(), !!m.isInstancedMesh, !!m.instanceColor, m.receiveShadow, !!m.geometry.attributes.uv, !!m.geometry.attributes.color].join('|');
      if (out.has(k)) return;
      const uno = assaggio(m.geometry);
      const c = m.isInstancedMesh ? new THREE.InstancedMesh(uno, mat, 1) : new THREE.Mesh(uno, mat);
      if (m.isInstancedMesh) {
        (c as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
        if (m.instanceColor) (c as THREE.InstancedMesh).setColorAt(0, new THREE.Color('#888888'));
      }
      c.castShadow = m.castShadow;
      c.receiveShadow = m.receiveShadow;
      c.frustumCulled = false;
      out.set(k, c);
    });
    return [...out.values()];
  }

  /** Un pezzo per ogni materiale nuovo: li compila il giro di preparazione della vista. */
  warmObjects(): THREE.Object3D[] {
    return [...this.fogliame.warmObjects(), ...this.arredi.warmObjects()];
  }
}

export interface Passo {
  id: number | string;
  x: number;
  z: number;
  /** grandezza del piede (1 = una persona) */
  s: number;
}

/** tetti: tutta la regione; il resto: fuori dalle botteghe aperte */
const CANALE_R = new THREE.Vector2(1, 0);
const CANALE_G = new THREE.Vector2(0, 1);
const TMP = new THREE.Color();
const TMPV = new THREE.Vector3();
