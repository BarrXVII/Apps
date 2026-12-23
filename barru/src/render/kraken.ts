/**
 * Il Risveglio del Kraken (la suprema di Thalassa): otto tentacoli vivi, la testa che affiora e l'acqua
 * che ribolle, schizza e si ritira. Tutto sta in due sole geometrie (carne e acqua), costruite una volta
 * e piegate sul posto a ogni fotogramma: due disegni, nessuna allocazione, nessuno shader nuovo.
 */
import * as THREE from 'three';
import type { FxHost } from './skillfx';
import { backOut, clamp01, easeInOutSine, easeInQuad, easeOutCubic } from './motion';
import { glowSprite, glowTex } from './fxtex';

const TENT = 8;
/** le pozze: una per tentacolo, più quella grande della testa */
const POZZE = TENT + 1;
const ANELLI = 24;
const LATI = 9;
/** ventose per fila (le file sono due) */
const VENTOSE = 13;
const SASSI = 6;
const RAGGI = 7;
const PETALI = 18;
/** getti d'acqua di ogni schizzo e anelli di ogni getto */
const GETTI = 15;
const NODI = 8;
const VGETTO = NODI * 4 + 1;
const GOCCE = 30;
const CHIAZZE = 3;
const BORDO = 14;
const VCHIAZZA = 1 + BORDO * 2;
const G = 13;
const TAU = Math.PI * 2;

/** quando il tentacolo, contando dalla sua uscita, comincia a rientrare e quando è sparito */
const RITIRA = 1.45;
const SPARITO = 1.95;

const smooth = (t: number) => {
  const k = clamp01(t);
  return k * k * (3 - 2 * k);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** raggio lungo il tentacolo: largo alla base, sottile in punta */
const raggio = (s: number) => 0.33 * (1 - s) ** 0.85 + 0.022 + 0.12 * Math.exp(-s * 16);
/** numero a caso ma sempre uguale: le macchie della pelle non cambiano da una volta all'altra */
const caso = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** bordo di una pozza: tondeggiante e storto, mai a punte */
const lobo = (a: number, n: number) => 1 + 0.13 * Math.sin(a * 2 + n * 4.1) + 0.08 * Math.sin(a * 3 + n * 7.7) + 0.045 * Math.sin(a * 5 + n * 2.3);
const tinta = (c: string) => new THREE.Color(c);

/** posizione di ogni anello lungo il tentacolo: più fitti verso la punta, che si arriccia stretta */
const QUOTA = Float32Array.from({ length: ANELLI }, (_, j) => 1 - (1 - j / (ANELLI - 1)) ** 1.35);

/** I vertici di un tentacolo nel riferimento del loro anello: f = verso il ventre, l = di lato, a = lungo l'asse. */
interface Stampo {
  anello: Uint8Array;
  /** f, l, a e la normale (nf, nl, na) */
  dati: Float32Array;
  idx: number[];
  n: number;
}

function stampo(): Stampo {
  const anello: number[] = [];
  const dati: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j < ANELLI; j++) {
    const r = raggio(QUOTA[j]);
    // grinze: gli anelli si alternano un filo più larghi e più stretti, meno in punta
    const piega = 1 + (j % 2 ? 0.045 : -0.035) * (1 - QUOTA[j]);
    for (let k = 0; k < LATI; k++) {
      const a = (k / LATI) * TAU;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // ventre piatto, dorso tondo e bitorzoluto
      const bozzo = c < 0.2 ? 1 + (caso(j * 31 + k * 7) - 0.4) * 0.16 : 1;
      anello.push(j);
      dati.push(c * r * (c > 0 ? 0.6 : 0.96) * piega * bozzo, s * r * 1.14 * piega * bozzo, 0, c * 2, s * 2, 0.1);
      if (j) {
        const q = (j - 1) * LATI + k;
        const w = (j - 1) * LATI + ((k + 1) % LATI);
        idx.push(q, w, q + LATI, w, w + LATI, q + LATI);
      }
    }
  }
  const punta = anello.length;
  anello.push(ANELLI - 1);
  dati.push(0, 0, 0.05, 0, 0, 2);
  for (let k = 0; k < LATI; k++) idx.push(punta - LATI + k, punta - LATI + ((k + 1) % LATI), punta);
  // ventose: due file sfalsate sul ventre, coppette col bordo carnoso e il fondo scuro
  for (let i = 0; i < VENTOSE * 2; i++) {
    const lato = i % 2 ? 1 : -1;
    const s = 0.1 + 0.84 * ((i / 2 + 0.25) / VENTOSE);
    let j = 0;
    while (j < ANELLI - 2 && QUOTA[j + 1] < s) j++;
    const r = raggio(QUOTA[j]);
    const q = Math.max(0.024, r * (0.36 + 0.05 * caso(i)));
    // centro sulla pelle e verso in cui guarda la coppetta
    const cf = r * 0.5;
    const cl = lato * r * 0.52;
    const vf = 0.93;
    const vl = lato * 0.37;
    const da = (s - QUOTA[j]) * 3.6;
    const b = anello.length;
    for (const [rr, h, nn] of [[1.05, -0.1, 0.6], [0.86, 0.5, 1.2]])
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        const u = Math.cos(a) * rr * q;
        const w = Math.sin(a) * rr * q;
        anello.push(j);
        dati.push(cf + vf * h * q - vl * u, cl + vl * h * q + vf * u, da + w, vf * nn - vl * Math.cos(a) * 1.4, vl * nn + vf * Math.cos(a) * 1.4, Math.sin(a) * 1.4);
      }
    anello.push(j);
    dati.push(cf + vf * 0.1 * q, cl + vl * 0.1 * q, da, vf * 2, vl * 2, 0);
    for (let k = 0; k < 6; k++) {
      const k1 = (k + 1) % 6;
      idx.push(b + k, b + k1, b + 6 + k, b + k1, b + 6 + k1, b + 6 + k, b + 6 + k, b + 6 + k1, b + 12);
    }
  }
  return { anello: Uint8Array.from(anello), dati: Float32Array.from(dati), idx, n: anello.length };
}

/** La testa: mantello gonfio inclinato all'indietro, arcate sopra gli occhi, occhi d'ambra con la pupilla a fessura. */
function testa(cols: number[], idx: number[], base: number) {
  const pos: number[] = [];
  const RIGHE = 9;
  const GIRO = 16;
  const scuro = tinta('#0e3348');
  const chiaro = tinta('#2b8798');
  const viola = tinta('#3d2f68');
  const c = new THREE.Color();
  const metti = (x: number, y: number, z: number, k: THREE.Color, l = 1) => {
    pos.push(x, y, z);
    cols.push(k.r * l, k.g * l, k.b * l);
  };
  for (let j = 0; j < RIGHE; j++) {
    const v = j / (RIGHE - 1);
    // sacco tondo: stretto al collo, gonfio in alto, chiuso a cupola
    const y = -0.4 + 1.72 * v;
    const w = 0.98 * Math.sqrt(Math.max(0.03, 1 - (v * 0.97) ** 2.7)) * (0.86 + 0.16 * Math.sin(v * Math.PI));
    for (let k = 0; k < GIRO; k++) {
      const a = (k / GIRO) * TAU;
      const fronte = Math.max(0, Math.cos(a));
      // arcate: due rigonfiamenti davanti, all'altezza degli occhi
      const arco = Math.exp(-(((v - 0.6) / 0.1) ** 2)) * Math.exp(-(((Math.abs(Math.sin(a)) - 0.55) / 0.25) ** 2)) * fronte;
      const g = 1 + (caso(j * 17 + k * 5) - 0.5) * 0.09 + arco * 0.28;
      c.copy(scuro).lerp(chiaro, 0.18 + 0.5 * v * v + arco * 0.4);
      const m = caso(j * 5.3 + k * 13.7);
      if (m > 0.7) c.lerp(viola, 0.65);
      else if (m < 0.22) c.lerp(chiaro, 0.55);
      metti(Math.sin(a) * w * g, y + arco * 0.05, Math.cos(a) * w * 0.86 * g - v * v * 0.5, c, 0.7 + v * 0.5);
      if (j) {
        const q = base + (j - 1) * GIRO + k;
        const e = base + (j - 1) * GIRO + ((k + 1) % GIRO);
        idx.push(q, e, q + GIRO, e, e + GIRO, q + GIRO);
      }
    }
  }
  const cima = pos.length / 3;
  metti(0, 1.39, -0.52, chiaro, 1);
  for (let k = 0; k < GIRO; k++) idx.push(base + cima - GIRO + k, base + cima - GIRO + ((k + 1) % GIRO), base + cima);
  const ambra = tinta('#ffb52e');
  const brace = tinta('#ff6a1a');
  const nero = tinta('#05080c');
  for (const lato of [-1, 1]) {
    const b = base + pos.length / 3;
    const inclina = lato * -0.28;
    // orlo, iride, pupilla: ovali appoggiati uno sull'altro, inclinati come uno sguardo cattivo
    const dischi: [number, number, number, THREE.Color, number][] = [[0.25, 0.17, 0, nero, 1], [0.215, 0.14, 0.05, brace, 2.2], [0.12, 0.12, 0.085, ambra, 3.2], [0.035, 0.115, 0.1, nero, 1]];
    for (const [rx, ry, dz, k, l] of dischi)
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        const ex = Math.cos(a) * rx;
        const ey = Math.sin(a) * ry * (Math.sin(a) > 0 ? 0.72 : 1);
        metti(lato * 0.42 + ex * Math.cos(inclina) - ey * Math.sin(inclina), 0.5 + ex * Math.sin(inclina) + ey * Math.cos(inclina), 0.76 + dz - ex * lato * 0.42, k, l);
      }
    for (let d = 1; d < 4; d++)
      for (let i = 0; i < 10; i++) {
        const i1 = (i + 1) % 10;
        const p = b + (d - 1) * 10;
        idx.push(p + i, p + i1, p + 10 + i, p + i1, p + 10 + i1, p + 10 + i);
      }
    for (let i = 1; i < 9; i++) idx.push(b + 30, b + 30 + i, b + 31 + i);
  }
  return pos;
}

interface Tentacolo {
  x: number;
  z: number;
  /** verso in cui si piega e sferza */
  dir: number;
  len: number;
  parte: number;
  /** istante della sferzata, contato dall'uscita */
  sferza: number;
  /** non tutti colpiscono la terra: qualcuno si contorce e basta */
  colpisce: boolean;
  fase: number;
  passo: number;
  gira: number;
  uscito: boolean;
  caduto: boolean;
  goccia: number;
}

const FORMA = { ref: null as Stampo | null };
let carneMat: THREE.MeshStandardMaterial | null = null;
let acquaMat: THREE.MeshStandardMaterial | null = null;
const SCHIUMA = tinta('#ffffff');
const SPRUZZO = tinta('#9fe7ff');
const NEBBIA = tinta('#a4b8bf');

export class Kraken {
  readonly group = new THREE.Group();
  /** in uso da una mossa: quando finisce torna libero e serve la prossima */
  libero = true;
  private carne: THREE.BufferGeometry;
  private acqua: THREE.BufferGeometry;
  private cp: Float32Array;
  private cn: Float32Array;
  private ap: Float32Array;
  private an: Float32Array;
  private testa0: Float32Array;
  private iTesta: number;
  private iSassi: number;
  private iCrepe: number;
  private iCorona: number;
  private iGocce: number;
  private iChiazze: number;
  private sasso: Float32Array;
  /** gocce: posizione e velocità; y sotto terra = ferma */
  private go = new Float32Array(POZZE * GOCCE * 6);
  private gt = new Float32Array(POZZE * GOCCE);
  /** anelli del tentacolo che si sta piegando: centro, asse, ventre, lato, larghezza */
  private an0 = new Float32Array(ANELLI * 13);
  /** colpo a terra di ogni tentacolo: punto e istante */
  private colpo = new Float32Array(TENT * 3);
  private tt: Tentacolo[] = Array.from({ length: TENT }, () => ({ x: 0, z: 0, dir: 0, len: 1, parte: 0, sferza: 0, colpisce: true, fase: 0, passo: 1, gira: 0, uscito: false, caduto: false, goccia: 0 }));
  private px = new Float32Array(POZZE);
  private pz = new Float32Array(POZZE);
  private pr = new Float32Array(POZZE);
  private occhi: THREE.Sprite[] = [];
  /** tempo dalla liberazione (negativo: l'acqua sta ancora ribollendo) */
  private t = -1;
  private vita = 0;
  private ribolle = 0;
  private fermo = 0;
  private svuota = 0;
  private luce = tinta('#3ad8ff');

  constructor(private host: FxHost) {
    const st = (FORMA.ref ??= stampo());
    const cols: number[] = [];
    const idx: number[] = [];
    const dorso = tinta('#0d3850');
    const macchia = tinta('#2a95a6');
    const viola = tinta('#41306e');
    const ventre = tinta('#d9a9ae');
    const orlo = tinta('#ffe9dc');
    const coppa = tinta('#d98f98');
    const fondo = tinta('#5e2a3c');
    const c = new THREE.Color();
    for (let i = 0; i < TENT; i++) {
      const b = i * st.n;
      for (const q of st.idx) idx.push(b + q);
      const corpo = ANELLI * LATI;
      for (let v = 0; v <= corpo; v++) {
        const j = v < corpo ? Math.floor(v / LATI) : ANELLI - 1;
        const k = v % LATI;
        const f = v < corpo ? Math.cos((k / LATI) * TAU) : -1;
        // macchie larghe (due vertici) e puntini, dorso scuro, ventre di carne chiara, punta che schiarisce
        const m = caso(Math.floor(j / 2) * 13 + Math.floor(k / 2) * 5 + i * 71);
        c.copy(dorso).lerp(macchia, m > 0.6 ? 0.85 : m * 0.4);
        if (m < 0.2) c.lerp(viola, 0.75);
        if (caso(j * 3 + k * 19 + i) > 0.86) c.lerp(orlo, 0.35);
        c.lerp(ventre, smooth((f - 0.15) / 0.6));
        c.lerp(macchia, QUOTA[j] * 0.3);
        // base in ombra, grinze scure un anello sì e uno no
        const l = (0.55 + 0.55 * smooth(QUOTA[j] * 3)) * (j % 2 ? 1.06 : 0.84);
        cols.push(c.r * l, c.g * l, c.b * l);
      }
      for (let v = 0; v < VENTOSE * 2; v++)
        for (let k = 0; k < 13; k++) {
          c.copy(k < 6 ? coppa : k < 12 ? orlo : fondo);
          cols.push(c.r, c.g, c.b);
        }
    }
    this.iTesta = TENT * st.n;
    this.testa0 = Float32Array.from(testa(cols, idx, this.iTesta));
    // sassi e zolle spaccati attorno a ogni buco: tutti dallo stesso sasso storto
    this.iSassi = this.iTesta + this.testa0.length / 3;
    const ico = new THREE.IcosahedronGeometry(1, 0);
    const chiave = new Map<string, number>();
    const forma: number[] = [];
    const facce: number[] = [];
    const ip = ico.attributes.position;
    for (let v = 0; v < ip.count; v++) {
      const k = `${ip.getX(v).toFixed(2)},${ip.getY(v).toFixed(2)},${ip.getZ(v).toFixed(2)}`;
      if (!chiave.has(k)) {
        const n = chiave.size;
        chiave.set(k, n);
        const l = 0.7 + caso(n + 3) * 0.6;
        forma.push(ip.getX(v) * l * 1.2, ip.getY(v) * l * 0.8, ip.getZ(v) * l);
      }
      facce.push(chiave.get(k)!);
    }
    ico.dispose();
    this.sasso = Float32Array.from(forma);
    const terre = ['#4a4038', '#5e5246', '#3a3a3e', '#6a6258'].map(tinta);
    for (let i = 0; i < POZZE * SASSI; i++) {
      const b = this.iSassi + i * 12;
      for (const q of facce) idx.push(b + q);
      for (let v = 0; v < 12; v++) {
        const l = 0.75 + caso(i * 12 + v) * 0.4;
        const k = terre[i % 4];
        cols.push(k.r * l, k.g * l, k.b * l);
      }
    }
    // crepe del colpo: schegge scure e storte che partono dal punto d'urto
    this.iCrepe = this.iSassi + POZZE * SASSI * 12;
    for (let i = 0; i < TENT * RAGGI; i++) {
      const b = this.iCrepe + i * 5;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
      for (let v = 0; v < 5; v++) cols.push(0.03, 0.024, 0.018);
    }
    const nc = this.iCrepe + TENT * RAGGI * 5;
    this.cp = new Float32Array(nc * 3);
    this.cn = new Float32Array(nc * 3).fill(0.5);
    // pelle liscia anche sulla testa (gli occhi, in fondo, guardano avanti)
    for (let v = 0, n = this.testa0.length / 3; v < n; v++) {
      const [x, y, z] = v < n - 80 ? [this.testa0[v * 3], this.testa0[v * 3 + 1] - 0.35, this.testa0[v * 3 + 2] * 1.1 + 0.2] : [0, 0.6, 1];
      const l = 2 / Math.hypot(x, y, z);
      this.cn.set([x * l, y * l, z * l], (this.iTesta + v) * 3);
    }
    this.carne = this.geo(this.cp, this.cn, cols, idx);

    // ── l'acqua ──
    const acol: number[] = [];
    const aidx: number[] = [];
    const fonda = tinta('#02202f');
    const mezza = tinta('#07445f');
    const fango = tinta('#2a2a1a');
    const viva = tinta('#1a94bd');
    const metti = (a: THREE.Color, b: THREE.Color, k: number) => {
      c.copy(a).lerp(b, k);
      acol.push(c.r, c.g, c.b);
    };
    const pozza = 1 + PETALI * 4;
    for (let i = 0; i < POZZE; i++) {
      const b = i * pozza;
      metti(mezza, viva, 0.45);
      for (let q = 0; q < 4; q++)
        for (let k = 0; k < PETALI; k++) {
          const n = caso(i * 97 + q * 23 + k);
          // specchio scuro e profondo, l'azzurro della mossa verso il bordo, un filo di schiuma sull'orlo
          if (q === 0) metti(fonda, viva, 0.28 + n * 0.1);
          else if (q === 1) metti(mezza, viva, 0.35 + n * 0.25);
          else if (q === 2) metti(viva, SCHIUMA, n > 0.5 ? 0.8 : n * 0.5);
          else metti(fonda, mezza, 0.3);
          const k1 = (k + 1) % PETALI;
          if (!q) aidx.push(b, b + 1 + k1, b + 1 + k);
          else {
            const p = b + 1 + (q - 1) * PETALI;
            aidx.push(p + k, p + k1, p + PETALI + k, p + k1, p + PETALI + k1, p + PETALI + k);
          }
        }
    }
    this.iCorona = POZZE * pozza;
    for (let i = 0; i < POZZE * GETTI; i++) {
      const b = this.iCorona + i * VGETTO;
      for (let q = 0; q < NODI; q++)
        for (let k = 0; k < 4; k++) {
          // azzurro alla radice, spuma dove il getto si rompe
          metti(viva, SCHIUMA, clamp01(q / NODI + caso(i * 7 + q * 3 + k) * 0.35 - 0.1));
          if (q) {
            const g = b + (q - 1) * 4;
            const k1 = (k + 1) % 4;
            aidx.push(g + k, g + 4 + k, g + k1, g + k1, g + 4 + k, g + 4 + k1);
          }
        }
      metti(SCHIUMA, SCHIUMA, 1);
      for (let k = 0; k < 4; k++) aidx.push(b + VGETTO - 5 + k, b + VGETTO - 1, b + VGETTO - 5 + ((k + 1) % 4));
    }
    this.iGocce = this.iCorona + POZZE * GETTI * VGETTO;
    for (let i = 0; i < POZZE * GOCCE; i++) {
      const b = this.iGocce + i * 6;
      const n = caso(i * 3.7);
      for (let v = 0; v < 6; v++) metti(viva, SCHIUMA, v === 5 ? 0.75 : 0.1 + n * 0.4);
      for (let k = 0; k < 4; k++) aidx.push(b, b + 1 + k, b + 1 + ((k + 1) % 4), b + 5, b + 1 + ((k + 1) % 4), b + 1 + k);
    }
    this.iChiazze = this.iGocce + POZZE * GOCCE * 6;
    for (let i = 0; i < TENT * CHIAZZE; i++) {
      // terra zuppa: scura, con un'ombra d'azzurro, e lucida
      const b = this.iChiazze + i * VCHIAZZA;
      metti(fango, mezza, 0.45);
      for (let q = 0; q < 2; q++)
        for (let k = 0; k < BORDO; k++) {
          if (q) metti(fango, fonda, 0.2);
          else metti(fango, mezza, caso(i * 11 + k) * 0.5);
          const k1 = (k + 1) % BORDO;
          if (!q) aidx.push(b, b + 1 + k1, b + 1 + k);
          else aidx.push(b + 1 + k, b + 1 + k1, b + 1 + BORDO + k, b + 1 + k1, b + 1 + BORDO + k1, b + 1 + BORDO + k);
        }
    }
    const na = this.iChiazze + TENT * CHIAZZE * VCHIAZZA;
    this.ap = new Float32Array(na * 3);
    this.an = new Float32Array(na * 3).fill(0.5);
    // l'acqua ferma è liscia: normali lunghe due (vedi `morbida` in retro.ts), appena storte per i riflessi
    for (let v = 0; v < na; v++) {
      if (v < this.iCorona || v >= this.iChiazze) this.an.set([(caso(v) - 0.5) * 0.6, 1.9, (caso(v + 0.5) - 0.5) * 0.6], v * 3);
      else if (v >= this.iGocce) this.an.set([0, 1.9, 0.6], v * 3);
    }
    this.acqua = this.geo(this.ap, this.an, acol, aidx);

    // la pelle è bagnata: poca ruvidità, così sole, luna e torce ci scivolano sopra in riflessi
    if (!carneMat || !acquaMat) {
      carneMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.32, emissive: '#3ad8ff', emissiveIntensity: 0.05 });
      acquaMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.16, emissive: '#3ad8ff', emissiveIntensity: 0.035 });
      carneMat.userData.shared = acquaMat.userData.shared = true;
    }
    for (const [g, m] of [[this.carne, carneMat], [this.acqua, acquaMat]] as const) this.group.add(new THREE.Mesh(g, m));
    for (const lato of [-1, 1]) {
      const s = glowSprite(glowTex(), '#ff9a2a', 0.01, 0);
      s.material.userData.shared = true;
      s.userData.lato = lato;
      this.occhi.push(s);
      this.group.add(s);
    }
  }

  private geo(p: Float32Array, n: Float32Array, cols: number[], idx: number[]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 11);
    g.userData.shared = true;
    return g;
  }

  /** L'acqua comincia a gonfiarsi attorno all'eroina. Le pozze sono già dove usciranno i tentacoli. */
  chiama(x: number, z: number, r: number, color: string) {
    this.libero = false;
    this.group.position.set(x, 0, z);
    this.luce.set(color);
    carneMat!.emissive.copy(this.luce);
    acquaMat!.emissive.copy(this.luce);
    this.t = -1;
    this.vita = this.ribolle = this.fermo = this.svuota = 0;
    this.go.fill(-9);
    this.gt.fill(0);
    this.cp.fill(-3);
    this.ap.fill(-3);
    const giro = Math.floor(Math.random() * TENT);
    for (let i = 0; i < TENT; i++) {
      const t = this.tt[i];
      // in cerchio, lasciando dietro l'eroina il posto per la testa
      const a = -Math.PI / 2 + 0.62 + ((i + 0.5 + (Math.random() - 0.5) * 0.35) / TENT) * (TAU - 1.24);
      const d = r * (0.56 + ((i * 5) % 8) * 0.03 + Math.random() * 0.08);
      t.x = Math.cos(a) * d;
      t.z = Math.sin(a) * d;
      // sferzano di lato, lungo il cerchio e un po' in fuori: mai addosso a lei
      const lato = i % 2 ? 1 : -1;
      const v = a + lato * (0.75 + Math.random() * 0.5);
      t.dir = Math.atan2(Math.cos(v), Math.sin(v));
      t.len = 3.2 + Math.random() * 0.75;
      // escono a coppie sparse, mai in fila come un domino
      t.parte = 0.02 + ((i * 3 + giro) % TENT) * 0.045 + Math.random() * 0.03;
      t.sferza = 0.56 + Math.random() * 0.16;
      t.colpisce = (i + giro) % 4 !== 0;
      t.fase = Math.random() * TAU;
      t.passo = 6.5 + Math.random() * 2.5;
      // la torsione porta le ventose verso la camera
      t.gira = (Math.cos(t.dir) > 0 ? 0.5 : 1.5) * (Math.sin(t.dir) > 0 ? -1 : 1);
      t.uscito = t.caduto = false;
      t.goccia = 0;
      this.px[i] = t.x;
      this.pz[i] = t.z;
      this.pr[i] = 0.62 + Math.random() * 0.16;
      this.colpo[i * 3 + 2] = -1;
    }
    this.px[TENT] = 0;
    this.pz[TENT] = -r * 0.62;
    this.pr[TENT] = 1.35;
  }

  /** Mentre l'eroina carica: k va da 0 a 1 e l'acqua ribolle sempre più forte. */
  gonfia(k: number) {
    this.ribolle = k;
    this.fermo = 0;
  }

  /** Il colpo parte: da qui i tentacoli erompono. */
  libera() {
    this.t = 0;
    this.ribolle = 1;
    this.host.shake(0.5, 0.08);
  }

  /** sta ancora aspettando il rilascio, ed è qui vicino */
  attende(x: number, z: number) {
    return !this.libero && this.t < 0 && !this.svuota && Math.hypot(this.group.position.x - x, this.group.position.z - z) < 2;
  }

  /** Fine: la scheda grafica libera le due forme, la memoria del telefono le tiene per la prossima volta. */
  riposa() {
    this.libero = true;
    this.carne.dispose();
    this.acqua.dispose();
  }

  /** Un fotogramma. Risponde vero quando la mossa è finita. */
  update(dt: number): boolean {
    this.vita += dt;
    if (this.t >= 0) this.t += dt;
    else {
      // carica interrotta: l'acqua si riassorbe e basta
      this.fermo += dt;
      if (this.fermo > 0.3) this.svuota += dt / 0.4;
      if (this.svuota >= 1) return true;
    }
    for (let i = 0; i < TENT; i++) this.tentacolo(i, dt);
    this.affiora(dt);
    this.sassi();
    this.pozze();
    this.corone();
    this.chiazze();
    this.gocce(dt);
    for (const g of [this.carne, this.acqua]) {
      g.attributes.position.needsUpdate = true;
      g.attributes.normal.needsUpdate = true;
    }
    return this.t > 0.38 + SPARITO + 0.3;
  }

  /** piega il tentacolo i e scrive i suoi vertici */
  private tentacolo(i: number, dt: number) {
    const q = this.tt[i];
    const st = FORMA.ref!;
    const u = this.t - q.parte;
    const o = i * st.n * 3;
    if (this.t < 0 || u < 0 || u > SPARITO) {
      if (q.uscito && u > SPARITO) {
        this.cp.fill(-3, o, o + st.n * 3);
        q.uscito = false;
        this.schizza(i, q.x, q.z, 8, 1.2, 3.2);
      }
      return;
    }
    if (!q.uscito) {
      q.uscito = true;
      this.schizza(i, q.x, q.z, GOCCE, 2.4, 6.5);
      this.nebbia(q.x, q.z, 5, 1.6);
    }
    // quanto è fuori: esce sparato, supera un po' e si assesta; rientra prima piano poi risucchiato
    const fuori = u < RITIRA ? 0.06 + 0.94 * backOut(clamp01(u / 0.34), 1.1) : 1 - easeInQuad((u - RITIRA) / (SPARITO - RITIRA)) * 1.12;
    const arriccia = smooth((u - 0.16) / 0.34);
    const carica = smooth((u - 0.26) / (q.sferza - 0.3)) * (q.colpisce ? 1 : 0.55);
    const urto = q.sferza + 0.2;
    const du = u - urto;
    const rinculo = du > 0 ? Math.exp(-du * 9) * Math.sin(du * 34) * 0.16 : 0;
    const A = this.an0;
    const L = q.len;
    let x = q.x;
    let y = -0.06 - Math.max(0, (1 - fuori) * L);
    let z = q.z;
    let sPrec = 0;
    for (let j = 0; j < ANELLI; j++) {
      const s = QUOTA[j];
      const arco = (s - 1 + fuori) * L;
      const punta = Math.max(0, s - 0.5) * 2;
      const onda = Math.sin(u * q.passo - s * 5.5 + q.fase);
      // a riposo: s'inarca, ondeggia dalla base alla punta e la punta si arrotola
      let th = 0.08 + 0.6 * s + onda * (0.1 + 0.34 * s) + arriccia * punta * punta * (3.3 + 0.7 * Math.sin(u * 4 + q.fase * 2));
      // anticipazione: si inarca all'indietro come una frusta
      th = lerp(th, -0.18 - 1.05 * s + punta * punta * 2.3 + onda * 0.08, carica);
      // la sferzata corre dalla base alla punta: la punta arriva per ultima
      let giu = 0;
      if (q.colpisce) {
        giu = easeInQuad((u - q.sferza - s * 0.08) / 0.13) * (1 - easeInOutSine((u - urto - 0.24 - s * 0.14) / 0.3));
        const steso = 0.35 + 1.28 * smooth(s / 0.32) + rinculo * (1 - s) - punta * 0.28 * Math.max(0, Math.sin(u * 11 - s * 6)) * smooth(du * 6);
        th = lerp(th, steso, giu);
      }
      th *= smooth(arco / 0.6);
      const psi = q.dir + (Math.sin(u * q.passo * 0.7 - s * 4 + q.fase * 1.7) * 0.42 * s + giu * 0.22 * Math.sin(s * 7 + q.fase)) * smooth(arco);
      const fx = Math.sin(psi);
      const fz = Math.cos(psi);
      const ct = Math.cos(th);
      const sn = Math.sin(th);
      const ds = (s - sPrec) * L;
      sPrec = s;
      if (j) {
        x += fx * sn * ds;
        y += ct * ds;
        z += fz * sn * ds;
      }
      const g = q.len / 3.5;
      // la carne si gonfia dove passa il colpo, e respira
      const gonfio = du > 0 ? 0.24 * Math.exp(-(((s - du * 2.6) / 0.12) ** 2)) : 0;
      const w = g * (1 + 0.04 * Math.sin(u * 13 - s * 16) + gonfio) * (0.75 + 0.25 * smooth(u / 0.3));
      // steso a terra non ci affonda dentro
      const min = raggio(s) * w * 0.5;
      if (arco > 0.35 && y < min) y = min;
      // torsione: mostra le ventose, si annulla quando il ventre sbatte a terra
      const ta = q.gira * s * (1 - giu * 0.75) * arriccia;
      const c = Math.cos(ta);
      const v = Math.sin(ta);
      const p = j * 13;
      const nx = fx * ct;
      const ny = -sn;
      const nz = fz * ct;
      A[p] = x;
      A[p + 1] = y;
      A[p + 2] = z;
      A[p + 3] = fx * sn;
      A[p + 4] = ct;
      A[p + 5] = fz * sn;
      A[p + 6] = nx * c + fz * v;
      A[p + 7] = ny * c;
      A[p + 8] = nz * c - fx * v;
      A[p + 9] = fz * c - nx * v;
      A[p + 10] = -ny * v;
      A[p + 11] = -fx * c - nz * v;
      A[p + 12] = w;
    }
    const D = st.dati;
    const P = this.cp;
    const N = this.cn;
    for (let k = 0, d = 0, e = o; k < st.n; k++, d += 6, e += 3) {
      const p = st.anello[k] * 13;
      const w = A[p + 12];
      const f = D[d] * w;
      const l = D[d + 1] * w;
      const a = D[d + 2] * w;
      P[e] = A[p] + A[p + 6] * f + A[p + 9] * l + A[p + 3] * a;
      P[e + 1] = A[p + 1] + A[p + 7] * f + A[p + 10] * l + A[p + 4] * a;
      P[e + 2] = A[p + 2] + A[p + 8] * f + A[p + 11] * l + A[p + 5] * a;
      const nf = D[d + 3];
      const nl = D[d + 4];
      const na = D[d + 5];
      N[e] = A[p + 6] * nf + A[p + 9] * nl + A[p + 3] * na;
      N[e + 1] = A[p + 7] * nf + A[p + 10] * nl + A[p + 4] * na;
      N[e + 2] = A[p + 8] * nf + A[p + 11] * nl + A[p + 5] * na;
    }
    // schianto: scossa, corona d'acqua, zolle e crepe lungo dove è caduto
    if (q.colpisce && !q.caduto && du >= 0) {
      q.caduto = true;
      const p = Math.floor(ANELLI * 0.5) * 13;
      this.colpo[i * 3] = A[p];
      this.colpo[i * 3 + 1] = A[p + 2];
      this.colpo[i * 3 + 2] = this.t;
      this.schizza(i, A[p], A[p + 2], GOCCE, 3.4, 4.2);
      this.nebbia(A[p], A[p + 2], 6, 2.6);
      this.host.shake(0.2, 0.03);
      this.crepe(i, A[p], A[p + 2]);
    }
    // l'acqua cola: gocce che si staccano dalla pelle e cadono
    q.goccia += dt * (u < RITIRA ? 34 : 14);
    while (q.goccia > 1) {
      q.goccia--;
      const j = 5 + Math.floor(Math.random() * (ANELLI - 6));
      const p = j * 13;
      if (A[p + 1] > 0.4) this.gocciola(i, A[p] + (Math.random() - 0.5) * 0.2, A[p + 1] - raggio(QUOTA[j]) * 0.8, A[p + 2] + (Math.random() - 0.5) * 0.2);
    }
  }

  /** la testa che emerge a metà, guarda, e torna giù */
  private affiora(dt: number) {
    const u = this.t - 0.1;
    const b = this.iTesta * 3;
    const T0 = this.testa0;
    const su = this.t < 0 ? 0 : backOut(clamp01(u / 0.5), 1.2) * (1 - easeInQuad((u - 1.35) / 0.6));
    if (su <= 0.001) {
      if (this.t > 1) this.cp.fill(-3, b, b + T0.length);
      for (const s of this.occhi) s.material.opacity = 0;
      return;
    }
    if (u < dt && u >= 0) this.schizza(TENT, 0, this.pz[TENT], GOCCE, 3, 5);
    const y0 = -1.35 + su * 1.3 + Math.sin(this.vita * 5) * 0.03;
    const respiro = 1 + Math.sin(this.vita * 6) * 0.025;
    const z0 = this.pz[TENT];
    // il muso guarda in su, verso chi gioca
    const ci = Math.cos(0.5);
    const si = Math.sin(0.5);
    // le palpebre: gli occhi si spalancano quando la testa è fuori, e una volta battono
    const apre = smooth((u - 0.25) / 0.16) * (1 - 0.95 * Math.exp(-(((u - 0.98) / 0.05) ** 2)));
    const occhi = T0.length - 240;
    for (let k = 0; k < T0.length; k += 3) {
      const occhio = k >= occhi;
      const h = occhio ? 0.5 + (T0[k + 1] - 0.5) * apre : T0[k + 1];
      const w = occhio ? 1 : respiro;
      this.cp[b + k] = T0[k] * w;
      this.cp[b + k + 1] = y0 + h * ci + T0[k + 2] * si * 0.8;
      this.cp[b + k + 2] = z0 + T0[k + 2] * w * ci - h * si * 0.8;
    }
    for (const s of this.occhi) {
      s.position.set(s.userData.lato * 0.44, y0 + 0.85, z0 + 0.75);
      s.scale.setScalar(0.95);
      s.material.opacity = apre * su * 0.5;
    }
  }

  /** sassi e zolle: saltano su quando il tentacolo sfonda, restano attorno al buco, poi sprofondano */
  private sassi() {
    const S = this.sasso;
    const via = this.sparisce();
    for (let i = 0; i < POZZE; i++) {
      const u = this.t < 0 ? -1 : this.t - (i < TENT ? this.tt[i].parte : 0.1);
      for (let k = 0; k < SASSI; k++) {
        const n = i * SASSI + k;
        const o = (this.iSassi + n * 12) * 3;
        if (u < 0) continue;
        const a = ((k + caso(n) * 0.7) / SASSI) * TAU;
        const volo = 0.3 + caso(n + 9) * 0.25;
        const f = clamp01(u / volo);
        const d = this.pr[i] * (0.5 + 0.62 * easeOutCubic(f) + caso(n + 5) * 0.22);
        const g = (0.07 + caso(n + 2) * 0.09) * (1 - via) * (i < TENT ? 1 : 1.5);
        const x = this.px[i] + Math.cos(a) * d;
        const z = this.pz[i] + Math.sin(a) * d;
        const y = 0.02 + Math.sin(f * Math.PI) * (0.5 + caso(n + 7) * 0.7) - via * 0.15;
        const r = f * (3 + caso(n) * 5) + n;
        const c = Math.cos(r);
        const s = Math.sin(r);
        for (let v = 0; v < 36; v += 3) {
          this.cp[o + v] = x + (S[v] * c - S[v + 1] * s) * g;
          this.cp[o + v + 1] = y + (S[v] * s + S[v + 1] * c) * g;
          this.cp[o + v + 2] = z + S[v + 2] * g;
        }
      }
    }
  }

  private crepe(i: number, x: number, z: number) {
    for (let k = 0; k < RAGGI; k++) {
      const o = (this.iCrepe + (i * RAGGI + k) * 5) * 3;
      const a = ((k + Math.random() * 0.7) / RAGGI) * TAU;
      const l = 0.3 + Math.random() * 0.35;
      const a1 = a + (Math.random() - 0.5) * 0.9;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const mx = x + c * l * 0.55;
      const mz = z + s * l * 0.55;
      const w = 0.026;
      this.punto(o, x + c * 0.1 + s * w, 0.034, z + s * 0.1 - c * w);
      this.punto(o + 3, x + c * 0.1 - s * w, 0.034, z + s * 0.1 + c * w);
      this.punto(o + 6, mx + s * w * 0.6, 0.034, mz - c * w * 0.6);
      this.punto(o + 9, mx - s * w * 0.6, 0.034, mz + c * w * 0.6);
      this.punto(o + 12, mx + Math.cos(a1) * l * 0.45, 0.034, mz + Math.sin(a1) * l * 0.45);
    }
  }

  private punto(o: number, x: number, y: number, z: number) {
    this.cp[o] = x;
    this.cp[o + 1] = y;
    this.cp[o + 2] = z;
  }

  /** 0 finché la mossa è viva, poi sale a 1 mentre l'acqua si riassorbe */
  private sparisce() {
    return this.t < 0 ? this.svuota : smooth((this.t - SPARITO - 0.02) / 0.6);
  }

  /** l'acqua che si gonfia, ribolle, resta a specchio attorno al tentacolo e alla fine si riassorbe */
  private pozze() {
    const P = this.ap;
    const via = this.sparisce();
    for (let i = 0; i < POZZE; i++) {
      const o = i * (1 + PETALI * 4) * 3;
      const u = this.t < 0 ? -1 : this.t - (i < TENT ? this.tt[i].parte : 0.1);
      const cresce = this.t < 0 ? easeInOutSine((this.ribolle - 0.18 - (i % 4) * 0.05) / 0.6) * 0.85 : 1 + (u > 0 ? 0.22 * Math.exp(-u * 5) : 0);
      const R = this.pr[i] * cresce * (1 - via) + 0.001;
      const bolle = u < 0 ? this.ribolle : Math.max(0.3, 1 - u);
      const gobba = (u < 0 ? 0.42 * this.ribolle * this.ribolle * (1 + 0.25 * Math.sin(this.vita * 21 + i)) : 0.42 * Math.max(0, 1 - u * 6)) * this.pr[i] * 1.3;
      const x = this.px[i];
      const z = this.pz[i];
      const giu = cresce < 0.02 ? -1 : -via * 0.08;
      P[o] = x;
      P[o + 1] = 0.06 + gobba + giu;
      P[o + 2] = z;
      for (let q = 0; q < 4; q++) {
        const rr = q === 0 ? 0.36 : q === 1 ? 0.76 : q === 2 ? 0.97 : 1.05;
        for (let k = 0; k < PETALI; k++) {
          const e = o + (1 + q * PETALI + k) * 3;
          const a = (k / PETALI) * TAU;
          const n = caso(i * 53 + k * 3 + (q > 1 ? 0 : q));
          const orlo = R * rr * lobo(a, i);
          const mosso = Math.sin(this.vita * (11 + n * 7) + k * 2.1 + q * 1.9 + i);
          P[e] = x + Math.cos(a) * orlo;
          P[e + 2] = z + Math.sin(a) * orlo;
          P[e + 1] = q === 3 ? -0.03 : giu + (q === 0 ? 0.05 + gobba * 0.72 : q === 1 ? 0.045 + gobba * 0.22 : 0.06 + n * 0.05) + (q > 1 ? mosso * 0.035 : Math.max(0, mosso) ** 3 * (q ? 0.16 : 0.24)) * bolle * cresce;
        }
      }
    }
  }

  /**
   * Corone di schizzi: una quando il tentacolo sfonda, un'altra più larga dove si schianta. Ogni getto è
   * una colata: la testa è partita prima, la coda dopo, e tutte seguono la stessa parabola.
   */
  private corone() {
    const P = this.ap;
    const N = this.an;
    for (let i = 0; i < POZZE; i++) {
      const o0 = (this.iCorona + i * GETTI * VGETTO) * 3;
      let x = this.px[i];
      let z = this.pz[i];
      let u = this.t < 0 ? -1 : this.t - (i < TENT ? this.tt[i].parte : 0.1);
      let su = 5.2;
      let fuori = 1.5;
      let r0 = this.pr[i] * 0.55;
      if (i < TENT && this.tt[i].caduto) {
        x = this.colpo[i * 3];
        z = this.colpo[i * 3 + 1];
        u = this.t - this.colpo[i * 3 + 2];
        su = 3.9;
        fuori = 2.6;
        r0 = 0.3;
      }
      if (u < 0 || u > 0.95) {
        if (P[o0 + 1] > -2) P.fill(-3, o0, o0 + GETTI * VGETTO * 3);
        continue;
      }
      for (let c = 0; c < GETTI; c++) {
        const n = caso(i * 19 + c * 7);
        const a = ((c + (n - 0.5) * 0.7) / GETTI) * TAU;
        const vy = su * (0.38 + caso(i * 5 + c * 13) ** 1.6 * 0.72);
        const vr = fuori * (0.45 + caso(i * 3 + c * 11) * 1.05);
        const co = Math.cos(a);
        const si = Math.sin(a);
        const o = o0 + c * VGETTO * 3;
        for (let q = 0; q <= NODI; q++) {
          // q alto = testa del getto, partita per prima
          const w = Math.max(0, u - (NODI - 1 - Math.min(q, NODI - 1)) * 0.021);
          const d = r0 + vr * w;
          const y = vy * w - G * 0.5 * w * w;
          const px = x + co * d;
          const pz = z + si * d;
          if (q === NODI) {
            const e = o + NODI * 12;
            // la punta è tonda: sporge appena dall'ultimo anello, nel verso del volo
            const vv = vy - G * w;
            const l = 0.045 / (Math.hypot(vr, vv) || 1);
            P[e] = px + co * vr * l;
            P[e + 1] = Math.max(-0.05, y + vv * l);
            P[e + 2] = pz + si * vr * l;
            N[e] = co;
            N[e + 1] = 1.7;
            N[e + 2] = si;
            continue;
          }
          // un filo d'acqua: sottile, con la goccia in cima; volando si strozza in perle e si spezza
          const f = q / (NODI - 1);
          const g = w <= 0 || y < -0.05 ? 0.001 : (0.03 * (1 - f) ** 2 + 0.014 + 0.042 * f ** 4) * (0.8 + n * 0.8) * Math.max(0.12, 1 + Math.cos((f * 3 + n) * TAU) * Math.min(0.9, u * 2.4) * (1 - f ** 6)) * Math.max(0.4, 1 - u * 0.6);
          for (let k = 0; k < 4; k++) {
            const e = o + (q * 4 + k) * 3;
            const l = k === 0 ? g : k === 2 ? -g : 0;
            const h = k === 1 ? g : k === 3 ? -g : 0;
            P[e] = px - si * l + co * h * 0.8;
            P[e + 1] = y - h * 0.6;
            P[e + 2] = pz + co * l + si * h * 0.8;
            N[e] = (-si * l + co * h * 0.8) / g * 2;
            N[e + 1] = 0.6 - (h / g) * 0.8;
            N[e + 2] = (co * l + si * h * 0.8) / g * 2;
          }
        }
      }
    }
  }

  /** pozzanghere lasciate dal colpo: si allargano di botto e si asciugano rimpicciolendo */
  private chiazze() {
    const P = this.ap;
    for (let i = 0; i < TENT; i++) {
      if (!this.tt[i].caduto) continue;
      const u = this.t - this.colpo[i * 3 + 2];
      const asciuga = 1 - smooth((u - 0.45) / 0.95);
      for (let k = 0; k < CHIAZZE; k++) {
        const n = i * CHIAZZE + k;
        const o = (this.iChiazze + n * VCHIAZZA) * 3;
        const R = (0.24 + caso(n) * 0.17) * easeOutCubic(u / 0.16) * asciuga;
        const d = (k - 1) * 0.72;
        const x = this.colpo[i * 3] + Math.sin(this.tt[i].dir) * d + (caso(n + 1) - 0.5) * 0.5;
        const z = this.colpo[i * 3 + 1] + Math.cos(this.tt[i].dir) * d + (caso(n + 2) - 0.5) * 0.5;
        const y = R > 0.02 ? 0.05 : -0.2;
        P[o] = x;
        P[o + 1] = y;
        P[o + 2] = z;
        for (let q = 0; q < 2; q++)
          for (let c = 0; c < BORDO; c++) {
            const e = o + (1 + q * BORDO + c) * 3;
            const a = (c / BORDO) * TAU;
            const r = R * (q ? 1.15 : 0.95) * lobo(a, n);
            P[e] = x + Math.cos(a) * r;
            P[e + 1] = q ? -0.02 : y;
            P[e + 2] = z + Math.sin(a) * r;
          }
      }
    }
  }

  /** gocce vere: volano, cadono e si allungano nel verso in cui vanno */
  private gocce(dt: number) {
    const O = this.go;
    const P = this.ap;
    // bolle che scoppiano mentre l'acqua ribolle
    if (this.t < 0 && !this.svuota && this.ribolle > 0.25)
      for (let i = 0; i < POZZE; i++)
        if (Math.random() < dt * 22 * this.ribolle) {
          const a = Math.random() * TAU;
          const d = Math.random() * this.pr[i] * 0.6;
          this.lancia(i, this.px[i] + Math.cos(a) * d, 0.12, this.pz[i] + Math.sin(a) * d, Math.cos(a) * 0.6, 1.2 + Math.random() * 2.2 * this.ribolle, Math.sin(a) * 0.6, 0.7);
        }
    for (let k = 0; k < POZZE * GOCCE; k++) {
      const b = k * 6;
      const e = (this.iGocce + k * 6) * 3;
      if (O[b + 1] < -1) {
        if (P[e + 1] > -2) P.fill(-3, e, e + 18);
        continue;
      }
      O[b + 4] -= G * dt;
      O[b] += O[b + 3] * dt;
      O[b + 1] += O[b + 4] * dt;
      O[b + 2] += O[b + 5] * dt;
      const vx = O[b + 3];
      const vy = O[b + 4];
      const vz = O[b + 5];
      if (O[b + 1] < 0.03 && vy < 0) O[b + 1] = -9;
      const v = Math.hypot(vx, vy, vz) || 1;
      const g = (0.022 + caso(k) * 0.028) * this.gt[k];
      const l = g * (1.1 + Math.min(2.4, v * 0.42));
      const x = O[b];
      const y = O[b + 1];
      const z = O[b + 2];
      // coda affusolata dietro, testa tonda davanti
      P[e] = x - (vx / v) * l;
      P[e + 1] = y - (vy / v) * l;
      P[e + 2] = z - (vz / v) * l;
      for (let c = 0; c < 4; c++) {
        P[e + 3 + c * 3] = x + (c === 0 ? g : c === 2 ? -g : 0);
        P[e + 4 + c * 3] = y;
        P[e + 5 + c * 3] = z + (c === 1 ? -g : c === 3 ? g : 0);
      }
      P[e + 15] = x + (vx / v) * g;
      P[e + 16] = y + (vy / v) * g;
      P[e + 17] = z + (vz / v) * g;
    }
  }

  private lancia(i: number, x: number, y: number, z: number, vx: number, vy: number, vz: number, taglia: number, forza = false) {
    // la prima goccia ferma di questa pozza; se volano tutte, si lascia perdere
    let k = i * GOCCE;
    const fine = k + GOCCE;
    if (forza) k += Math.floor(Math.random() * GOCCE);
    else while (k < fine && this.go[k * 6 + 1] > -1) k++;
    if (k >= fine) return;
    const b = k * 6;
    this.go[b] = x;
    this.go[b + 1] = y;
    this.go[b + 2] = z;
    this.go[b + 3] = vx;
    this.go[b + 4] = vy;
    this.go[b + 5] = vz;
    this.gt[k] = taglia;
  }

  private gocciola(i: number, x: number, y: number, z: number) {
    this.lancia(i, x, y, z, (Math.random() - 0.5) * 0.5, -0.4, (Math.random() - 0.5) * 0.5, 0.75);
  }

  /** ventaglio di gocce grosse, più qualche scintilla di spruzzo del gioco */
  private schizza(i: number, x: number, z: number, n: number, largo: number, alto: number) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU;
      const s = largo * (0.3 + Math.random() * 0.7);
      this.lancia(i, x + Math.cos(a) * 0.25, 0.1, z + Math.sin(a) * 0.25, Math.cos(a) * s, alto * (0.45 + Math.random() * 0.55), Math.sin(a) * s, 0.8 + Math.random() * 0.7);
    }
    const gx = this.group.position.x + x;
    const gz = this.group.position.z + z;
    for (let k = 0; k < n * 0.5; k++) {
      const a = Math.random() * TAU;
      const s = largo * (0.4 + Math.random());
      this.host.emit({ x: gx, y: 0.2, z: gz, vx: Math.cos(a) * s, vy: alto * (0.4 + Math.random() * 0.5), vz: Math.sin(a) * s, life: 0, max: 0.45 + Math.random() * 0.3, size: 0.03 + Math.random() * 0.03, color: k % 3 ? SPRUZZO : SCHIUMA, g: 11 });
    }
  }

  /** sbuffi bassi d'acqua nebulizzata */
  private nebbia(x: number, z: number, n: number, sp: number) {
    const gx = this.group.position.x + x;
    const gz = this.group.position.z + z;
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU;
      this.host.emit({ x: gx + Math.cos(a) * 0.3, y: 0.15, z: gz + Math.sin(a) * 0.3, vx: Math.cos(a) * sp, vy: 0.6 + Math.random() * 0.8, vz: Math.sin(a) * sp, life: 0, max: 0.4 + Math.random() * 0.25, size: 0.08 + Math.random() * 0.06, color: NEBBIA, g: 0.8 });
    }
  }
}
