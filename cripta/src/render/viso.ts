// Il viso che si muove: occhi a mandorla con palpebre vere, iride che segue lo sguardo, sopracciglia
// e bocca. È una mesh sola con i vertici che si spostano (niente shader nuovi, un disegno in più):
// quando il viso è fermo non costa nulla, i vertici si riscrivono solo se qualcosa cambia.
import * as THREE from 'three';
import { shade, type Kit } from './models';
import { mix } from './umani';
import { morbida } from './retro';

/** Forma degli occhi e delle sopracciglia, in raggi della testa. Ognuno ha la sua. */
export interface Taglio {
  /** metà distanza tra gli occhi e altezza del centro */
  x: number;
  y: number;
  /** metà larghezza, arco sopra e arco sotto (la somma è circa 1/1,7 della larghezza intera) */
  w: number;
  su: number;
  giu: number;
  /** angolo esterno: negativo = appena più basso (naturale) */
  tilt: number;
  /** dove sta il colmo della palpebra: 0 al centro, positivo verso l'esterno */
  colmo: number;
  /** palpebra a riposo: 0 = tutta aperta, 0,4 = pesante */
  peso: number;
  /** quanto l'angolo esterno della palpebra cade (età, malinconia) */
  cala: number;
  /** distanza della piega dal bordo della palpebra */
  piega: number;
  /** raggio dell'iride */
  iride: number;
  /** sopracciglio: altezza, spessore, arco, inclinazione verso il naso (>0 = severo), lunghezza */
  by: number;
  bt: number;
  arco: number;
  severo: number;
  bl: number;
  /** ciglia: 0 corte, 1 folte */
  ciglia: number;
  /** borse sotto gli occhi */
  borse: number;
  /** un sopracciglio più alto dell'altro (sfrontati, furbi) */
  alzato?: number;
  /** pupilla e riflesso, in raggi dell'iride */
  pupilla?: number;
  riflesso?: number;
  /** 0 = occhio tondo, 1 = angoli affusolati (l'altezza resta la stessa) */
  mandorla?: number;
  /** la riga delle ciglia si allunga e sale all'angolo esterno */
  ala?: number;
  /** iride più in alto (>0): la palpebra ne copre la cima e sotto non resta bianco */
  irisSu?: number;
  /** quanto è gonfia la palpebra sotto (1 = normale) */
  cuscino?: number;
  /** labbro sotto rispetto a quello sopra (1 = carnoso) */
  labbro?: number;
  /** quanto la palpebra scende verso il naso quando il sopracciglio si corruga */
  ira?: number;
}

export interface VisoOpt {
  R: number;
  /** superficie del viso: z per x, y (unità del modello) */
  surf(x: number, y: number): number;
  taglio: Taglio;
  skin: string;
  /** colore della pelle dipinta in un punto (orbite, guance): i bordi delle palpebre ci si fondono */
  pelle(x: number, y: number): string;
  iris: string;
  brow: string;
  line: string;
  lip: string;
  /** altezza e metà larghezza della bocca, spessore delle labbra; assente = bocca coperta */
  bocca?: { y: number; w: number; t: number; sorriso: number; aperta: number };
  /** occhi che ardono: il colore della luce (l'iride ha un materiale acceso a parte) */
  arde?: string;
  /** materiale già pronto per l'iride (Barrù: si accende con le fasi) */
  irisMat?: THREE.MeshStandardMaterial;
  /** falso: guance che non si gonfiano sorridendo (sopra ci sono segni dipinti) */
  gote?: boolean;
  /** espressioni di chi ne ha di sue (il resto da ESPRESSIONI) */
  espr?: Partial<Record<Umore, readonly number[]>>;
  /** pelle morbida invece che a facce piatte */
  liscio?: boolean;
  /** occhio coperto da una benda: -1 sinistro */
  senza?: number;
}

/** palpebra, strizzata, sopracciglia dentro/fuori/tutte, sorriso, apertura, larghezza, denti, sguardo */
const N = 11;
const LID = 0, STR = 1, BI = 2, BO = 3, BY = 4, SOR = 5, APE = 6, LAR = 7, DEN = 8, GX = 9, GY = 10;
export type Umore = 'neutra' | 'sorriso' | 'dolce' | 'concentrata' | 'sforzo' | 'dolore' | 'stanca' | 'sorpresa' | 'triste' | 'severa' | 'sonno';
export const E = (lid: number, str: number, bi: number, bo: number, by: number, sor: number, ape: number, lar: number, den: number) => [lid, str, bi, bo, by, sor, ape, lar, den];
/** ogni espressione muove insieme palpebre, sopracciglia e bocca */
export const ESPRESSIONI: Record<Umore, readonly number[]> = {
  neutra: E(0, 0, 0, 0, 0, 0, 0, 0, 0),
  sorriso: E(0.06, 0.42, 0.01, 0.0, 0.02, 1, 0.045, 0.02, 0.6),
  // a bocca chiusa: si sorride con gli occhi
  dolce: E(0.08, 0.32, 0.01, 0.0, 0.012, 0.75, 0, 0.01, 0),
  concentrata: E(0.3, 0.55, -0.135, 0.03, -0.045, -0.45, 0, -0.035, 0),
  sforzo: E(0.4, 0.75, -0.14, 0.03, -0.045, -0.6, 0.095, 0.055, 1),
  dolore: E(1, 1, -0.12, -0.05, -0.075, -0.8, 0.145, 0.075, 1),
  stanca: E(0.6, 0.05, 0.095, -0.08, -0.01, -0.75, 0.06, -0.03, 0),
  sorpresa: E(-0.22, -0.12, 0.05, 0.05, 0.085, 0.05, 0.13, -0.075, 0),
  triste: E(0.26, 0.08, 0.1, -0.045, 0.0, -0.8, 0, -0.03, 0),
  severa: E(0.2, 0.2, -0.065, 0.02, -0.02, -0.35, 0, -0.01, 0),
  sonno: E(1, 0.1, 0.02, -0.01, 0.01, 0.12, 0.015, 0, 0),
};

type Striscia = { at: number; nu: number; nv: number };
/** Un disegno a strisce e dischi: la forma cambia, triangoli e colori restano. */
class Foglio {
  pos: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private c = new THREE.Color();
  /** riga dal basso verso l'alto, colonne verso +x: la faccia guarda avanti */
  striscia(nu: number, nv: number, colore: (i: number, j: number) => [string, number]): Striscia {
    const at = this.pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const [c, l] = colore(i, j);
      this.c.set(c);
      this.pos.push(0, 0, 0);
      this.col.push(this.c.r * l, this.c.g * l, this.c.b * l);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = at + j * (nu + 1) + i, b = a + 1, d = a + nu + 1, e = d + 1;
      this.idx.push(a, b, e, a, e, d);
    }
    return { at, nu, nv };
  }
  /** corona tra due raggi (o disco se il primo è 0) */
  corona(n: number, colore: (i: number, fuori: boolean) => [string, number]): Striscia {
    const at = this.pos.length / 3;
    for (const f of [false, true]) for (let i = 0; i < n; i++) {
      const [c, l] = colore(i, f);
      this.c.set(c);
      this.pos.push(0, 0, 0);
      this.col.push(this.c.r * l, this.c.g * l, this.c.b * l);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.idx.push(at + i, at + n + i, at + n + j, at + i, at + n + j, at + j);
    }
    return { at, nu: n, nv: 1 };
  }
  geo() {
    const g = new THREE.BufferGeometry();
    const p = new THREE.Float32BufferAttribute(this.pos, 3);
    p.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', p);
    const n = new Float32Array(this.pos.length);
    for (let i = 2; i < n.length; i += 3) n[i] = 1;
    g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    // ritagli sulla pelle: il contorno scuro non li ridisegna
    g.userData.piatto = true;
    return g;
  }
}

/** bersaglio dello sguardo e umore si impostano da fuori; il resto va da solo */
export interface Viso {
  gruppo: THREE.Group;
  /** umore di fondo (carattere, situazione): su questo passano le espressioni brevi */
  umore: Umore;
  /** espressione momentanea e per quanto dura ancora */
  lampo: Umore | null;
  lampoT: number;
  /** direzione da guardare nel piano, relativa al viso (radianti) e su/giù; null = si guarda attorno */
  guarda: { a: number; su: number } | null;
  /** quanto si apre la bocca parlando (0..1), sopra l'espressione */
  parla: number;
  /** palpebra a riposo più pesante (poca vita) */
  stanco: number;
  /** fermo: niente aggiornamenti (lontano o fuori vista) */
  fermo: boolean;
  /** un passo: molle verso l'espressione, battito, sguardo; riscrive i vertici solo se serve */
  passo(dt: number): void;
  /** posa subito, senza passaggio (ritratti) */
  subito(battito?: number): void;
}

/** il colore di uno sguardo che arde, saturo: chiaro com'è sembrerebbe un occhio vuoto */
const vivo = (c: string) => {
  const h = { h: 0, s: 0, l: 0 };
  new THREE.Color(c).getHSL(h, THREE.SRGBColorSpace);
  return '#' + new THREE.Color().setHSL(h.h, Math.max(0.72, h.s * 0.9), Math.min(0.56, Math.max(0.46, h.l)), THREE.SRGBColorSpace).getHexString();
};

const smooth = (x: number) => x * x * (3 - 2 * x);

export function creaViso(k: Kit, o: VisoOpt): Viso {
  const { R, taglio: T, skin } = o;
  const NU = 10;
  /** guance: centro e metà misure, in raggi */
  const GX0 = 0.5, GY0 = -0.27, GW = 0.27, GH = 0.2;
  const f = new Foglio();
  // l'iride accesa ha un materiale suo: sta in un foglio a parte
  const fi = o.arde || o.irisMat ? new Foglio() : f;
  const occhi = [-1, 1].filter((s) => s !== o.senza);
  const palp = mix(skin, '#c86a5a', 0.1);
  const piega = shade(skin, 0.62);
  // il bordo sotto è più scuro della pelle: da lontano è lui che chiude l'occhio
  const rosa = mix(mix(skin, '#b8584e', 0.4), o.line, o.liscio ? 0.42 : 0);
  // anche gli occhi che ardono restano occhi: bianco, iride satura, pupilla e riflesso; di loro c'è solo la luce
  const ir = o.arde ? vivo(o.arde) : o.iris;
  const bianco = o.arde ? mix('#f3ece2', ir, 0.1) : '#f3ece2';
  /** luce lungo la mandorla: angoli in ombra */
  const ang = (i: number, n: number) => 1 - Math.pow(Math.abs((i / n) * 2 - 1), 3) * 0.3;
  const vicino = (s: number, i: number, n: number, y: number) => o.pelle(s * T.x + (-1 + (2 * i) / n) * T.w, y);
  const E0 = occhi.map((s) => ({
    s,
    bianco: f.striscia(NU, 3, (i, j) => [j === 3 ? mix(bianco, '#6a4a48', 0.3) : bianco, [0.96, 1.05, 1, 0.74][j] * ang(i, NU)]),
    fuori: fi.corona(16, (i, u) => { const y = Math.sin((i / 16) * Math.PI * 2); return [ir, u ? 0.13 : (y > 0 ? 0.4 : 0.7)]; }),
    dentro: fi.corona(16, (i, u) => { const y = Math.sin((i / 16) * Math.PI * 2); return [mix(ir, o.arde ? '#ffffff' : '#ffe0b0', 0.1), u ? (y > 0.2 ? 0.66 : y < -0.4 ? 1.5 : 1.02) : 0.8]; }),
    pupilla: f.corona(12, () => ['#0b0708', 1]),
    riflesso: f.corona(7, () => ['#ffffff', 1]),
    riflesso2: f.corona(5, () => [mix(ir, '#ffffff', 0.5), 1]),
    // palpebra sotto: bordo umido e rosato, un piccolo cuscino, poi la pelle del viso
    sotto: f.striscia(NU, 3, (i, j) => [j === 3 ? rosa : j === 2 ? mix(vicino(s, i, NU, T.y - T.giu - 0.02), '#ffffff', 0.06) : j === 1 ? shade(vicino(s, i, NU, T.y - T.giu - 0.06), 1 - T.borse * 0.16) : vicino(s, i, NU, T.y - T.giu - 0.12), 1]),
    // bordo delle ciglia (ha spessore: fa ombra sull'occhio), palpebra, piega e pelle sopra
    ciglia: f.striscia(NU, 2, () => [o.line, 1]),
    sopra: f.striscia(NU, 4, (i, j) => [j < 2 ? mix(vicino(s, i, NU, T.y + T.su + 0.03), palp, 0.6) : j === 2 ? shade(vicino(s, i, NU, T.y + T.su + 0.07), 0.62) : vicino(s, i, NU, T.y + T.su + 0.1 + (j - 3) * 0.06), [0.98, 1.1, 1, 1.02, 1][j]]),
    punte: Array.from({ length: T.ciglia > 0.3 ? 6 : 0 }, () => f.striscia(1, 1, () => [o.line, 1])),
    ciglio: f.striscia(7, 2, (_i, j) => [o.brow, [0.85, 1.12, 0.95][j]]),
    // pieghe che compaiono solo strizzando: due all'angolo dell'occhio, una tra le sopracciglia
    grinze: [0, 1, 2].map(() => f.striscia(2, 1, () => [piega, 0.8])),
  }));
  const b = o.bocca;
  const lipD = shade(o.lip, 0.78);
  const NB = 12;
  const M = b
    ? {
        dentro: f.striscia(NB, 1, (_i, j) => ['#33100f', j ? 0.8 : 1]),
        lingua: f.striscia(8, 1, (_i, j) => ['#b04a55', j ? 0.75 : 1]),
        denti: f.striscia(NB, 1, (_i, j) => ['#f1e9dc', j ? 0.86 : 1]),
        dentiG: f.striscia(NB, 1, (_i, j) => ['#e4dac9', j ? 0.95 : 0.7]),
        sopra: f.striscia(NB, 2, (i, j) => [j === 2 ? mix(o.lip, o.pelle((-1 + (2 * i) / NB) * b.w, b.y + 0.06), o.liscio ? 0.2 : 0.45) : j ? o.lip : lipD, 1]),
        sotto: f.striscia(NB, 3, (i, j) => [j === 0 ? o.pelle((-1 + (2 * i) / NB) * b.w, b.y - 0.13) : j === 1 ? shade(o.lip, 0.88) : j === 2 ? mix(o.lip, '#ffffff', 0.13) : lipD, 1]),
        // sorridendo la guancia si gonfia e si alza, e dal naso scende una piega morbida
        gote: (o.gote === false ? [] : [-1, 1]).map((q) => f.striscia(6, 5, (i, j) => { const x = q * GX0 + (i / 6 - 0.5) * 2 * GW, y = GY0 + (j / 5 - 0.5) * 2 * GH, c = Math.max(0, 1 - ((i / 3 - 1) ** 2 + (j / 2.5 - 1) ** 2) * 0.5); return [mix(o.pelle(x, y), '#e0584a', 0.1 * c), 1 + 0.05 * c]; })),
        pieghe: [-1, 1].map((q) => f.striscia(1, 5, (_i, j) => [mix(o.pelle(q * 0.3, -0.36), '#5a2a20', [0.03, 0.24, 0.34, 0.34, 0.2, 0.03][j]), 1])),
        fossette: [-1, 1].map((q) => f.striscia(1, 3, (_i, j) => [mix(o.pelle(q * (b.w + 0.06), b.y), '#5a2a20', [0.05, 0.42, 0.42, 0.05][j]), 1])),
      }
    : null;

  const geo = f.geo();
  const gi = fi === f ? null : fi.geo();
  const gruppo = new THREE.Group();
  gruppo.userData.unito = true;
  const m1 = k.geo(geo, o.liscio ? { liscio: true } : undefined);
  m1.castShadow = false;
  gruppo.add(m1);
  if (gi) {
    const m2 = o.irisMat ? new THREE.Mesh(gi, o.irisMat) : k.geo(gi, { emissive: ir, ei: 0.2, liscio: o.liscio });
    m2.castShadow = false;
    gruppo.add(m2);
  }
  // superficie del viso campionata una volta: riscrivere i vertici costa pochissimo
  const G = 52;
  const X0 = -0.95, X1 = 0.95, Y0 = -0.95, Y1 = 0.75;
  const tab = new Float32Array((G + 1) * (G + 1));
  for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) tab[j * (G + 1) + i] = o.surf((X0 + ((X1 - X0) * i) / G) * R, (Y0 + ((Y1 - Y0) * j) / G) * R);
  const zeta = (x: number, y: number) => {
    const u = Math.max(0, Math.min(G - 0.001, ((x - X0) / (X1 - X0)) * G)), v = Math.max(0, Math.min(G - 0.001, ((y - Y0) / (Y1 - Y0)) * G));
    const i = u | 0, j = v | 0, a = u - i, c = v - j, n = j * (G + 1) + i;
    return (tab[n] * (1 - a) + tab[n + 1] * a) * (1 - c) + (tab[n + G + 1] * (1 - a) + tab[n + G + 2] * a) * c;
  };
  const P = geo.attributes.position.array as Float32Array;
  const Pi = gi ? (gi.attributes.position.array as Float32Array) : P;
  const put = (a: Float32Array, n: number, x: number, y: number, l: number) => {
    a[n * 3] = x * R;
    a[n * 3 + 1] = y * R;
    a[n * 3 + 2] = zeta(x, y) + l * R;
  };

  const cur = new Float32Array(N);
  const vist = new Float32Array(N + 2).fill(9);
  let batte = 0;

  const scrivi = () => {
    const chiusa = 1 - (1 - Math.max(-0.5, Math.min(1, T.peso + cur[LID] * (1 - T.peso)))) * (1 - batte);
    const str = Math.max(-0.4, Math.min(1, cur[STR] + batte * 0.2));
    for (const e of E0) {
      const s = e.s;
      const cx = s * T.x, cy = T.y;
      // archi tondi, non a mandorla: scendono in fretta solo vicino agli angoli
      const arco = (u: number, n: number, p: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), n)), p);
      const inc = (u: number) => T.tilt * u, cusc = T.cuscino ?? 1;
      const mand = T.mandorla ?? 0, rabbia = (T.ira ?? 0) * Math.max(0, Math.min(1, -cur[BI] * 8)) * 0.07;
      // colonna i → u (dentro -1, fuori 1); le colonne vanno sempre verso +x, più fitte agli angoli
      const U = (i: number, n: number) => { const t = -1 + (2 * i) / n; const q = Math.sin(t * 1.35) / Math.sin(1.35); return s > 0 ? q : -q; };
      const X = (u: number) => cx + s * u * T.w;
      const Lo = (u: number) => cy + inc(u) - T.giu * arco(u - 0.12 * (1 - u * u), 2.1, 0.72 + mand * 0.2) * (1 - str * 0.55);
      const Aperta = (u: number) => cy + inc(u) + T.su * arco(u - T.colmo * (1 - u * u), 2.2, 0.62 + mand * 0.3) * (1 - T.cala * Math.max(0, u + 0.15) ** 1.4);
      const Hi = (u: number) => { const a = Aperta(u), c = Lo(u) + 0.001; return Math.max(c, a + (c - a) * Math.max(-0.22, chiusa) - rabbia * (0.55 - u * 0.75)); };
      const bomba = (u: number) => 0.034 * (1 - u * u);
      for (let j = 0; j <= 3; j++) for (let i = 0; i <= NU; i++) { const u = U(i, NU); const l = Lo(u), h = Hi(u); const q = [0, 0.4, 0.75, 1][j]; put(P, e.bianco.at + j * (NU + 1) + i, X(u), l + (h - l) * q, 0.006 + bomba(u)); }
      // iride, pupilla e riflessi: dischi tagliati dalle due palpebre
      const ix = cx + cur[GX] * 0.07 - s * 0.012, iy = cy + (T.su - T.giu) * 0.4 + (T.irisSu ?? 0) + cur[GY] * 0.035;
      const disco = (a: Float32Array, st: Striscia, r0: number, r1: number, px: number, py: number, l: number) => {
        for (let q = 0; q < 2; q++) for (let i = 0; i < st.nu; i++) {
          const t = (i / st.nu) * Math.PI * 2, r = q ? r1 : r0;
          let x = px + Math.cos(t) * r;
          let u = ((x - cx) * s) / T.w;
          if (u > 0.97) (u = 0.97), (x = X(u));
          else if (u < -0.97) (u = -0.97), (x = X(u));
          const y = Math.max(Lo(u) + 0.002, Math.min(Math.max(Lo(u) + 0.002, Hi(u) - 0.003), py + Math.sin(t) * r));
          put(a, st.at + q * st.nu + i, x, y, l + bomba(u));
        }
      };
      const r = T.iride;
      disco(Pi, e.fuori, r * 0.78, r, ix, iy, 0.014);
      disco(Pi, e.dentro, r * 0.36, r * 0.8, ix, iy, 0.0145);
      disco(P, e.pupilla, 0, r * (T.pupilla ?? 0.44), ix, iy, 0.022);
      disco(P, e.riflesso, 0, r * (T.riflesso ?? 0.25), ix + r * 0.32, iy + r * (T.riflesso ? 0.24 : 0.34), 0.03);
      disco(P, e.riflesso2, 0, r * (T.riflesso ? 0.1 : 0.14), ix - r * 0.3, iy - r * 0.42, 0.029);
      // palpebra sotto: bordo sottile, cuscinetto (più gonfio strizzando e nelle borse), poi guancia
      for (let j = 0; j <= 3; j++) for (let i = 0; i <= NU; i++) {
        const u = U(i, NU) * [1.14, 1.09, 1.04, 1][j];
        const g = Math.max(0, 1 - u * u), y = Lo(Math.max(-1, Math.min(1, u)));
        put(P, e.sotto.at + j * (NU + 1) + i, X(u), y - [0.1 + T.borse * 0.05, 0.055 + T.borse * 0.03, 0.018, 0][j] * (0.3 + 0.7 * g), [0.003, (0.02 + T.borse * 0.03 + Math.max(0, str) * 0.012) * cusc, 0.04 * (0.5 + 0.5 * cusc) + Math.max(0, str) * 0.012 * cusc, 0.042][j] * (0.35 + 0.65 * g) + (j === 3 ? bomba(u) * 0.4 : 0));
      }
      // bordo delle ciglia: segue l'occhio e si assottiglia ai due angoli, senza allungarlo
      const te = 0.031 + T.ciglia * 0.013;
      const bordo = (u: number) => te * (0.35 + 0.65 * arco(u, 2.4, 0.5));
      const sp = 0.028;
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= NU; i++) { const u = U(i, NU), al = (T.ala ?? 0) * Math.max(0, (u - 0.45) / 0.55) ** 2; put(P, e.ciglia.at + j * (NU + 1) + i, X(u) + s * al * [0.012, 0.028, 0.05][j], Hi(u) - (j ? 0 : al * 0.012) + (j === 2 ? bordo(u) : 0) + al * [0, 0.008, 0.026][j], [0.016 + bomba(u), sp + bomba(u) * 0.55, sp + 0.004 + bomba(u) * 0.55][j]); }
      // palpebra sopra: dal bordo alla piega (ben staccata), poi l'orbita fino al sopracciglio
      for (let j = 0; j <= 4; j++) for (let i = 0; i <= NU; i++) {
        const u = U(i, NU), g = arco(u, 2.6, 0.5);
        const a = Hi(u) + bordo(u) * 0.8, z = Math.max(a + 0.008, Aperta(u) + T.piega * (0.45 + 0.55 * g));
        const y = j === 0 ? a : j === 1 ? a + (z - a) * 0.5 : j === 2 ? z : z + (j === 3 ? 0.022 : 0.07);
        put(P, e.sopra.at + j * (NU + 1) + i, X(u * [1, 1.02, 1.05, 1.08, 1.12][j]), y, [sp + 0.002 + bomba(u) * 0.5, sp + 0.012 + bomba(u) * (0.5 + 0.4 * chiusa), 0.022, 0.034, 0.003][j] * (j > 1 ? 0.4 + 0.6 * g : 1));
      }
      // ciglia folte: corte, a ventaglio sulla metà esterna, scendono con la palpebra
      e.punte.forEach((q, i) => {
        const u = -0.15 + i * 0.2, L = (0.03 + T.ciglia * 0.03) * (T.ala ? 0.25 + i * 0.16 : 1) * (0.7 + 0.3 * Math.min(1, i / 3));
        const x = X(u), y = Hi(u) + bordo(u) * 0.5, z0 = sp + bomba(u) * 0.55;
        const dx = s * (0.12 + i * (T.ala ? 0.2 : 0.13)), dy = 0.95 - i * 0.08 - Math.max(0, chiusa) * 1.6;
        for (const [d, w] of [[0, -0.009], [1, 0.009]] as const) { put(P, q.at + d, x + w, y, z0 + 0.002); put(P, q.at + d + 2, x + dx * L + w * 0.2, y + dy * L, z0 + 0.018); }
      });
      const strizza = Math.max(0, Math.min(1, (cur[STR] - 0.62) * 2.6)), cruccio = Math.max(0, Math.min(1, (-cur[BI] - 0.04) * 12));
      for (let q = 0; q < 2; q++) for (let i = 0; i <= 2; i++) for (let j = 0; j < 2; j++) {
        const v = s > 0 ? i / 2 : 1 - i / 2;
        const x = cx + s * (T.w * 1.12 + v * 0.13 * strizza), y = cy + T.tilt + (q ? -0.045 : 0.03) + (q ? -0.05 : 0.055) * v * strizza;
        put(P, e.grinze[q].at + j * 3 + i, x, y + (j - 0.5) * 0.024 * strizza * (1 - v * 0.8), 0.008);
      }
      for (let i = 0; i <= 2; i++) for (let j = 0; j < 2; j++) {
        // la ruga del cipiglio è verticale: due punti per riga, tre altezze (qui i e j si scambiano)
        const v = j;
        put(P, e.grinze[2].at + j * 3 + i, s * 0.075 + (i / 2 - 0.5) * (0.03 + (T.ira ?? 0) * 0.012) * cruccio * (T.ira ? 0.5 : v ? 0.4 : 1), T.by - 0.09 - (T.ira ?? 0) * 0.075 + v * (0.1 + (T.ira ?? 0) * 0.07) * cruccio, 0.012);
      }
      // sopracciglio: in rilievo, più folto verso il naso
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= 7; i++) {
        const v = s > 0 ? i / 7 : 1 - i / 7;
        const y = T.by + (s > 0 ? T.alzato ?? 0 : 0) * (0.55 + 0.45 * v) + cur[BY] + (cur[BI] - T.severo) * (1 - v) * (1 - v * 0.3) + (cur[BO] + T.severo * 0.3) * v + T.arco * Math.sin(Math.min(1, v * 1.12) * Math.PI * 0.86) - v * v * 0.045;
        // quando scende sulla palpebra ci passa sopra, non dentro
        const uu = Math.max(-1, Math.min(1, -1.12 + (v * T.bl) / T.w));
        const sopra = Math.max(0, Math.min(1, (Aperta(uu) + T.piega + 0.03 - y) / 0.07)) * 0.075 * (1 - uu * uu * 0.7);
        const t = T.bt * (v < 0.15 ? (T.ala ? 0.4 + v * 4 : 0.75 + v * 1.7) : 1 - (v - 0.15) * 0.82);
        put(P, e.ciglio.at + j * 8 + i, s * (T.x - T.w * 1.12 + v * T.bl), y + (j - 1) * t * 0.5, [0.02, 0.058, 0.026][j] + sopra);
      }
    }
    if (M && b) {
      const sor = b.sorriso + cur[SOR] * (cur[SOR] < 0 ? 0.1 : 0.016);
      const w = b.w * (1 + 0.24 * Math.max(-0.4, cur[SOR])) + cur[LAR];
      const ap = Math.max(0.01, b.aperta * (cur[SOR] < 0 ? Math.max(0.12, 1 + cur[SOR] * 1.6) : 1 + cur[SOR] * 0.25) * (cur[APE] > 0.1 ? 0.6 : 1) + cur[APE]);
      // angoli tondi: la bocca aperta è un ovale schiacciato, non una falce
      const tondo = (u: number, n: number) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), n)), 0.5);
      // la linea sale verso gli angoli e lì si spiana, dove c'è la fossetta
      const linea = (u: number) => { const a = Math.min(1, Math.abs(u)); return b.y + sor * (1.75 * a * a - 0.95 * a * a * a * a - 0.36); };
      const su = (u: number) => linea(u) + ap * 0.2 * tondo(u, 3);
      const giu = (u: number) => linea(u) - ap * 0.86 * tondo(u, 2.6) - 0.002;
      const st = (S: Striscia, q: number, fy: (u: number, j: number) => number, l: readonly number[]) => { for (let j = 0; j <= S.nv; j++) for (let i = 0; i <= S.nu; i++) { const t = -1 + (2 * i) / S.nu; const u = (Math.sin(t * 1.3) / Math.sin(1.3)) * q; put(P, S.at + j * (S.nu + 1) + i, u * w, fy(u, j), l[j]); } };
      st(M.dentro, 1, (u, j) => (j ? su(u) : giu(u)), [0.0135, 0.0135]);
      const gola = ap > 0.05 ? 1 : 0;
      st(M.lingua, 0.66, (u, j) => (j ? giu(u) + (su(u) - giu(u)) * 0.42 * gola * (1 - u * u) : giu(u)), [0.0175, 0.0175]);
      // una fila sola di denti che segue il labbro di sopra
      const mostra = b.aperta > 0.03 ? Math.max(0.75, cur[DEN]) : cur[DEN];
      st(M.denti, 0.9, (u, j) => { const a = su(u), c = giu(u); return j ? a + 0.004 : a - Math.min((a - c) * 0.62, 0.062) * mostra; }, [0.023, 0.023]);
      const sottoD = Math.max(0, cur[DEN] - 0.6) * 2.5;
      st(M.dentiG, 0.8, (u, j) => { const a = su(u), c = giu(u); return j ? c + Math.min((a - c) * 0.3, 0.04) * sottoD : c; }, [0.019, 0.019]);
      // labbra piene che si chiudono tonde agli angoli: sopra l'arco leggero, sotto più carnoso
      const pieno = (u: number) => 0.22 + 0.78 * tondo(u, 2.4);
      const cupido = (u: number) => 1 + 0.2 * Math.exp(-((Math.abs(u) - 0.24) ** 2) * 60) - 0.14 * Math.exp(-u * u * 90);
      st(M.sopra, 1.07, (u, j) => { const v = Math.max(-1, Math.min(1, u)); return su(v) + (j ? b.t * [0, 0.42, 0.88][j] * pieno(v) * cupido(v) : 0); }, [0.024, 0.044, 0.006]);
      st(M.sotto, 1.05, (u, j) => { const v = Math.max(-1, Math.min(1, u)); return giu(v) - b.t * (T.labbro ?? 1) * [1.75, 1.2, 0.6, 0][j] * pieno(v); }, [0.003, 0.03, 0.054, 0.028]);
      // fossette: una piccola ombra curva accanto all'angolo, cresce sorridendo
      const fo = Math.max(0, Math.min(1, (sor - 0.03) * 16));
      const alza = Math.max(0, cur[SOR]);
      M.gote.forEach((S, k) => {
        const q = k ? 1 : -1;
        for (let j = 0; j <= 5; j++) for (let i = 0; i <= 6; i++) {
          const u = i / 3 - 1, w1 = j / 2.5 - 1, c = Math.max(0, 1 - u * u) * Math.max(0, 1 - w1 * w1);
          put(P, S.at + j * 7 + i, q * GX0 + u * GW, GY0 + w1 * GH + 0.03 * alza * c, -0.02 + Math.min(1, alza * 4) * 0.023 + alza * 0.05 * c);
        }
      });
      M.pieghe.forEach((S, k) => {
        const q = k ? 1 : -1;
        for (let j = 0; j <= 5; j++) for (let i = 0; i < 2; i++) { const t = j / 5; put(P, S.at + j * 2 + i, q * (0.2 + (w + 0.075 - 0.2) * (1 - (1 - t) ** 1.7)) + (i - 0.5) * 0.026 * Math.sin((0.12 + t * 0.76) * Math.PI) * alza, -0.27 + (linea(1) + 0.03 + 0.27) * t, alza > 0.03 ? 0.012 : -0.02); }
      });
      M.fossette.forEach((S, k) => {
        const q = k ? 1 : -1, y = linea(1);
        for (let j = 0; j <= 3; j++) for (let i = 0; i < 2; i++) { const v = j / 3 - 0.5; put(P, S.at + j * 2 + i, q * (w + 0.05 + fo * 0.018 - v * v * 0.09) + (i - 0.5) * 0.024 * fo, y + 0.012 + v * 0.115 * fo, 0.0045); }
      });
    }
    if (o.liscio) normali(geo);
    geo.attributes.position.needsUpdate = true;
    if (gi) gi.attributes.position.needsUpdate = true;
  };

  // battito irregolare, mai in coro: ognuno parte da un punto suo
  let prossimo = 0.6 + Math.random() * 4.5;
  let bt = -1;
  let doppio = false;
  let pari = Math.random() < 0.5;
  /** quando nessuno è vicino gli occhi vagano: un punto nuovo ogni tanto */
  let vago = { a: 0, su: 0, t: 1 + Math.random() * 2 };
  const v: Viso = {
    gruppo,
    umore: 'neutra',
    lampo: null,
    lampoT: 0,
    guarda: null,
    parla: 0,
    stanco: 0,
    fermo: false,
    passo(dt) {
      if (v.fermo || dt <= 0) return;
      if (v.lampo && (v.lampoT -= dt) <= 0) v.lampo = null;
      const m = v.lampo ?? v.umore;
      const e = o.espr?.[m] ?? ESPRESSIONI[m];
      // il dolore scatta, il resto scivola
      const rapido = m === 'dolore' || m === 'sorpresa' ? 26 : m === 'sforzo' || m === 'concentrata' ? 15 : 8;
      const q = 1 - Math.exp(-rapido * dt);
      for (let i = 0; i < 9; i++) {
        let t = e[i];
        if (i === LID) t = Math.min(1, t + v.stanco * 0.3 * (1 - t));
        if (i === BI) t += v.stanco * 0.04;
        if (i === APE) t = Math.max(t, v.parla * 0.12);
        cur[i] += (t - cur[i]) * q;
      }
      // lo sguardo salta (saccade), non scivola; da soli si guarda un po' in giro
      if ((vago.t -= dt) <= 0) vago = { a: Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 1.1, su: (Math.random() - 0.6) * 0.7, t: 1.2 + Math.random() * 2.8 };
      const g = v.guarda ?? vago;
      const gx = Math.max(-1, Math.min(1, Math.sin(g.a) * 1.15)) * (Math.cos(g.a) < -0.2 ? 0 : 1);
      const gy = Math.max(-1, Math.min(1, g.su));
      const s = 1 - Math.exp(-18 * dt);
      cur[GX] += (gx - cur[GX]) * s;
      cur[GY] += (gy - cur[GY]) * s;
      // battito: giù in 0,045 s, chiuso un istante, su in 0,08
      if (bt >= 0) {
        bt += dt;
        batte = bt < 0.045 ? smooth(bt / 0.045) : bt < 0.08 ? 1 : bt < 0.16 ? 1 - smooth((bt - 0.08) / 0.08) : 0;
        if (bt >= 0.16) {
          bt = -1;
          prossimo = doppio ? 0.09 : 1.8 + Math.random() * 4.6;
          doppio = !doppio && Math.random() < 0.16;
        }
      } else if ((prossimo -= dt) <= 0) bt = 0;
      // i vertici si riscrivono un fotogramma sì e uno no: a trenta volte al secondo un viso è già fluido
      if ((pari = !pari)) seServe();
    },
    subito(battito = 0) {
      const e = o.espr?.[v.lampo ?? v.umore] ?? ESPRESSIONI[v.lampo ?? v.umore];
      for (let i = 0; i < 9; i++) cur[i] = e[i];
      batte = battito;
      seServe();
    },
  };
  function seServe() {
      let d = Math.abs(batte - vist[N]);
      for (let i = 0; i < N; i++) d = Math.max(d, Math.abs(cur[i] - vist[i]) * (i >= GX ? 0.35 : 1));
      if (d < 0.004) return;
      vist.set(cur);
      vist[N] = batte;
      scrivi();
  }
  v.subito();
  geo.computeBoundingSphere();
  gi?.computeBoundingSphere();
  return v;
}

/** Chi incontra l'eroe: carattere degli abitanti (il resto sorride appena). */
export const CARATTERE: Partial<Record<string, Umore>> = {
  cecilia: 'dolce', berta: 'sorriso', mirta: 'sorriso', antonella: 'sorriso', fabio: 'sorriso', tito: 'sorriso', rocco: 'sorriso', cuoca: 'sorriso', festaiolo: 'sorriso', ambulante: 'sorriso', esploratrice: 'sorriso', serraglista: 'sorriso',
  fabbro: 'severa', corrado: 'severa', capitano: 'severa', guardiano: 'severa', arena: 'severa', ramingo: 'severa', collezionista: 'severa', cinerino: 'severa',
  becchino: 'triste', ortensia: 'triste', pescivendolo: 'stanca', falegname: 'stanca',
};

/** Direzione dello sguardo verso un punto del mondo, dal viso di un modello. */
export function sguardo(v: Viso, x: number, z: number, tx: number, tz: number, yaw: number, su = -0.15) {
  const a = Math.atan2(tx - x, tz - z) - yaw;
  const g = (v.guarda ??= { a: 0, su: 0 });
  g.a = Math.atan2(Math.sin(a), Math.cos(a));
  g.su = su;
}

/**
 * Palpebre chiuse di mostri e compagni: un gruppo sulla testa, nascosto finché non sbatte gli occhi
 * o dorme (da nascosto non costa disegni).
 */
export function palpebre(head: THREE.Object3D): THREE.Group {
  let g = head.userData.palp as THREE.Group | undefined;
  if (!g) {
    g = head.userData.palp = new THREE.Group();
    g.userData.unito = true;
    g.visible = false;
    head.add(g);
  }
  return g;
}
/** Le normali morbide del viso, sugli array nudi: si rifanno a ogni battito, e quelle di three.js costano il triplo. */
function normali(geo: THREE.BufferGeometry) {
  const P = geo.attributes.position.array, ix = geo.index?.array, n = geo.attributes.normal as THREE.BufferAttribute | undefined;
  if (!ix || !n) {
    geo.computeVertexNormals();
    morbida(geo);
    return;
  }
  const N = n.array;
  N.fill(0);
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
    const x = P[b], y = P[b + 1], z = P[b + 2];
    const ux = P[c] - x, uy = P[c + 1] - y, uz = P[c + 2] - z, vx = P[a] - x, vy = P[a + 1] - y, vz = P[a + 2] - z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    N[a] += nx; N[a + 1] += ny; N[a + 2] += nz;
    N[b] += nx; N[b + 1] += ny; N[b + 2] += nz;
    N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
  }
  for (let i = 0; i < N.length; i += 3) {
    // lunghe due: così lo shader sa che questa pelle è morbida (`morbida` in retro.ts)
    const l = 2 / (Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1);
    N[i] *= l; N[i + 1] *= l; N[i + 2] *= l;
  }
  n.needsUpdate = true;
}

export function batti(head: THREE.Object3D | undefined, dt: number, dorme = false) {
  const g = head?.userData.palp as THREE.Group | undefined;
  if (!g) return;
  const d = g.userData as { t?: number; due?: boolean };
  d.t = (d.t ?? 1 + Math.random() * 5) - dt;
  if (d.t < -0.11) {
    d.t = d.due ? 0.1 : 2 + Math.random() * 5;
    d.due = !d.due && Math.random() < 0.18;
  }
  g.visible = dorme || d.t < 0;
}
