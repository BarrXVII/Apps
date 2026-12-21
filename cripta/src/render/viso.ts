// Il viso che si muove: occhi a mandorla con palpebre vere, iride che segue lo sguardo, sopracciglia
// e bocca. È una mesh sola con i vertici che si spostano (niente shader nuovi, un disegno in più):
// quando il viso è fermo non costa nulla, i vertici si riscrivono solo se qualcosa cambia.
import * as THREE from 'three';
import { shade, type Kit } from './models';
import { mix } from './umani';

/** Taglio degli occhi, in raggi della testa. Ognuno ha il suo: è ciò che distingue i volti. */
export interface Taglio {
  /** metà distanza tra gli occhi e altezza del centro */
  x: number;
  y: number;
  /** metà larghezza, arco sopra e arco sotto */
  w: number;
  su: number;
  giu: number;
  /** angolo esterno più alto (>0) o più basso (<0) */
  tilt: number;
  /** palpebra a riposo: 0 = tutta aperta, 0,4 = pesante */
  peso: number;
  /** raggio dell'iride */
  iride: number;
  /** sopracciglio: altezza, spessore, arco, inclinazione verso il naso (>0 = severo) */
  by: number;
  bt: number;
  arco: number;
  severo: number;
  /** ciglia: 0 nessuna, 1 lunghe */
  ciglia: number;
  /** borse sotto gli occhi */
  borse: number;
  /** un sopracciglio più alto dell'altro (sfrontati, furbi) */
  alzato?: number;
}

export interface VisoOpt {
  R: number;
  /** superficie del viso: z per x, y (unità del modello) */
  surf(x: number, y: number): number;
  taglio: Taglio;
  skin: string;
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
  /** occhio coperto da una benda: -1 sinistro */
  senza?: number;
}

/** palpebra, strizzata, sopracciglia dentro/fuori/tutte, sorriso, apertura, larghezza, denti, sguardo */
const N = 11;
const LID = 0, STR = 1, BI = 2, BO = 3, BY = 4, SOR = 5, APE = 6, LAR = 7, DEN = 8, GX = 9, GY = 10;
export type Umore = 'neutra' | 'sorriso' | 'concentrata' | 'sforzo' | 'dolore' | 'stanca' | 'sorpresa' | 'triste' | 'severa' | 'sonno';
const E = (lid: number, str: number, bi: number, bo: number, by: number, sor: number, ape: number, lar: number, den: number) => [lid, str, bi, bo, by, sor, ape, lar, den];
/** ogni espressione muove insieme palpebre, sopracciglia e bocca */
export const ESPRESSIONI: Record<Umore, readonly number[]> = {
  neutra: E(0, 0, 0, 0, 0, 0, 0, 0, 0),
  sorriso: E(0.1, 0.42, 0.01, 0.01, 0.025, 1, 0.05, 0.05, 0.5),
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

const smooth = (x: number) => x * x * (3 - 2 * x);

export function creaViso(k: Kit, o: VisoOpt): Viso {
  const { R, taglio: T, skin } = o;
  const NU = 8;
  const f = new Foglio();
  // l'iride accesa ha un materiale suo: sta in un foglio a parte
  const fi = o.arde || o.irisMat ? new Foglio() : f;
  const occhi = [-1, 1].filter((s) => s !== o.senza);
  const palp = mix(skin, '#c86a5a', 0.1);
  const piega = shade(skin, 0.62);
  const rosa = mix(skin, '#b8584e', 0.4);
  const bianco = o.arde ? '#120c12' : '#f3ece2';
  const ir = o.arde ?? o.iris;
  /** luce lungo la mandorla: angoli in ombra */
  const ang = (i: number, n: number) => 1 - Math.pow(Math.abs((i / n) * 2 - 1), 3) * 0.3;
  const E0 = occhi.map((s) => ({
    s,
    bianco: f.striscia(NU, 3, (i, j) => [j === 3 ? mix(bianco, '#6a4a48', 0.35) : bianco, [0.9, 1, 0.9, 0.62][j] * ang(i, NU)]),
    fuori: fi.corona(14, (i, u) => { const y = Math.sin((i / 14) * Math.PI * 2); return [ir, o.arde ? (u ? 0.25 : 0.5) : u ? 0.2 : (y > 0 ? 0.5 : 0.85)]; }),
    dentro: fi.corona(14, (i, u) => { const y = Math.sin((i / 14) * Math.PI * 2); return [o.arde ? mix(ir, '#ffffff', 0.12) : mix(ir, '#ffe0b0', 0.12), o.arde ? (u ? 0.62 : 0.9) : u ? (y > 0.2 ? 0.66 : y < -0.4 ? 1.45 : 1.02) : 0.8]; }),
    pupilla: f.corona(10, () => ['#0b0708', 1]),
    riflesso: o.arde ? null : f.corona(6, () => ['#ffffff', 1]),
    riflesso2: o.arde ? null : f.corona(5, () => [mix(ir, '#ffffff', 0.55), 1]),
    // palpebra sotto: bordo umido e rosato, poi la pelle che torna al viso
    sotto: f.striscia(NU, 2, (_i, j) => [j === 2 ? rosa : skin, [1.02, T.borse > 0 ? 1.0 : 1.12, 1.05][j]]),
    // bordo delle ciglia (ha spessore: fa ombra sull'occhio) e palpebra sopra con la piega
    ciglia: f.striscia(NU, 2, () => [o.line, 1]),
    sopra: f.striscia(NU, 3, (i, j) => [j < 2 ? palp : j === 2 ? piega : skin, [1.04, 1.1, 1, 0.97][j] * (0.94 + 0.06 * ang(i, NU))]),
    punte: T.ciglia > 0.5 && !o.arde ? f.striscia(5, 1, () => [o.line, 1]) : null,
    ciglio: f.striscia(6, 2, (_i, j) => [o.brow, [0.85, 1.1, 0.95][j]]),
    // pieghe che compaiono solo strizzando: due all'angolo dell'occhio, una tra le sopracciglia
    grinze: [0, 1, 2].map(() => f.striscia(2, 1, () => [piega, 0.8])),
  }));
  const b = o.bocca;
  const lipD = shade(o.lip, 0.8);
  const M = b
    ? {
        dentro: f.striscia(8, 1, () => ['#33100f', 1]),
        lingua: f.striscia(6, 1, (_i, j) => ['#b8505a', j ? 0.8 : 1]),
        denti: f.striscia(8, 1, (_i, j) => ['#f0e8da', j ? 0.8 : 1]),
        dentiG: f.striscia(8, 1, (_i, j) => ['#e6dccb', j ? 0.95 : 0.7]),
        sopra: f.striscia(8, 2, (_i, j) => [j === 2 ? mix(o.lip, skin, 0.55) : j ? o.lip : lipD, 1]),
        sotto: f.striscia(8, 2, (_i, j) => [j === 0 ? skin : j === 1 ? mix(o.lip, '#ffffff', 0.1) : lipD, 1]),
      }
    : null;

  const geo = f.geo();
  const gi = fi === f ? null : fi.geo();
  const gruppo = new THREE.Group();
  gruppo.userData.unito = true;
  const m1 = k.geo(geo);
  m1.castShadow = false;
  gruppo.add(m1);
  if (gi) {
    const m2 = o.irisMat ? new THREE.Mesh(gi, o.irisMat) : k.geo(gi, { emissive: o.arde!, ei: 0.5 });
    m2.castShadow = false;
    gruppo.add(m2);
  }
  // superficie del viso campionata una volta: riscrivere i vertici costa pochissimo
  const G = 36;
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
    const str = Math.max(-0.4, Math.min(1, cur[STR] + batte * 0.25));
    for (const e of E0) {
      const s = e.s;
      const cx = s * T.x, cy = T.y;
      const mand = (u: number, p: number) => Math.pow(Math.max(0, 1 - u * u), p);
      const inc = (u: number) => T.tilt * u;
      // colonna i → u (dentro -1, fuori 1); le colonne vanno sempre verso +x
      const U = (i: number, n: number) => (s > 0 ? -1 + (2 * i) / n : 1 - (2 * i) / n);
      const X = (u: number) => cx + s * u * T.w;
      const Lo = (u: number) => cy + inc(u) - T.giu * mand(u + 0.08 * (1 - u * u), 0.75) * (1 - str * 0.62);
      const Aperta = (u: number) => cy + inc(u) + T.su * mand(u - 0.1 * (1 - u * u), 0.62);
      const Hi = (u: number) => { const a = Aperta(u), c = Lo(u) + 0.001; return a + (c - a) * Math.max(-0.3, chiusa); };
      const bomba = (u: number) => 0.03 * (1 - u * u);
      for (let j = 0; j <= 3; j++) for (let i = 0; i <= NU; i++) { const u = U(i, NU); const l = Lo(u), h = Hi(u); const q = [0, 0.4, 0.75, 1][j]; put(P, e.bianco.at + j * (NU + 1) + i, X(u), l + (h - l) * q, 0.012 + bomba(u)); }
      // iride, pupilla e riflessi: dischi tagliati dalle due palpebre
      const ix = cx + cur[GX] * 0.075 - s * 0.012, iy = cy + inc(0) + (T.su - T.giu) * 0.32 + cur[GY] * 0.035;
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
      disco(Pi, e.fuori, r * 0.76, r, ix, iy, 0.02);
      disco(Pi, e.dentro, r * 0.36, r * 0.8, ix, iy, 0.0205);
      disco(P, e.pupilla, 0, r * (o.arde ? 0.4 : 0.44), ix, iy, 0.028);
      if (e.riflesso) disco(P, e.riflesso, 0, r * 0.23, ix + 0.036, iy + 0.038, 0.036);
      if (e.riflesso2) disco(P, e.riflesso2, 0, r * 0.13, ix - 0.034, iy - 0.045, 0.035);
      // palpebra sotto
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= NU; i++) { const u = U(i, NU) * [1.12, 1.06, 1][j]; const g = Math.max(0, 1 - u * u); const y = Lo(Math.max(-1, Math.min(1, u))); put(P, e.sotto.at + j * (NU + 1) + i, X(u), y - [0.07 + T.borse * 0.05, 0.028 + T.borse * 0.025, 0][j] * (0.35 + 0.65 * g), [0.004, 0.022 + T.borse * 0.012, 0.034][j]); }
      // bordo delle ciglia: tre righe, l'ultima in basso rientra verso l'occhio
      const te = 0.031 + T.ciglia * 0.015;
      const bordo = (u: number) => te * (0.55 + 0.45 * mand(u, 0.5) + T.ciglia * 0.35 * Math.max(0, u));
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= NU; i++) { const u = U(i, NU); const ue = u > 0.99 ? u + T.ciglia * 0.14 : u; const y = Hi(u) + (u > 0.99 ? T.ciglia * 0.03 * (1 - chiusa * 1.6) : 0); put(P, e.ciglia.at + j * (NU + 1) + i, X(ue), y + (j === 2 ? bordo(u) : 0), [0.022 + bomba(u), 0.05, 0.053][j]); }
      // palpebra sopra: dal bordo alla piega, poi si perde sotto il sopracciglio
      for (let j = 0; j <= 3; j++) for (let i = 0; i <= NU; i++) {
        const u = U(i, NU);
        const a = Hi(u) + bordo(u) * 0.8, z = Math.max(a + 0.01, Aperta(u) + 0.05 + 0.02 * mand(u, 0.6));
        const y = j === 0 ? a : j === 1 ? a + (z - a) * 0.55 : j === 2 ? z : z + 0.045;
        put(P, e.sopra.at + j * (NU + 1) + i, X(u * (j === 3 ? 1.1 : j === 2 ? 1.05 : 1.01)), y, [0.05, 0.057 + 0.012 * chiusa, 0.028, 0.006][j]);
      }
      if (e.punte) {
        // tre ciglia lunghe sull'angolo esterno: scendono con la palpebra
        for (let q = 0; q < 3; q++) {
          const u = 0.62 + q * 0.19, L = 0.075 + q * 0.012;
          const x = X(u), y = Hi(Math.min(0.995, u)) + bordo(u) * 0.6;
          const dx = s * (0.45 + q * 0.28), dy = 0.8 - q * 0.22 - Math.max(0, chiusa) * 1.5;
          const n = e.punte.at + (s > 0 ? q * 2 : 4 - q * 2);
          for (const [d, w] of [[0, -0.012], [1, 0.012]] as const) { put(P, n + d, x + w, y, 0.053); put(P, n + d + 6, x + dx * L + w * 0.15, y + dy * L, 0.066); }
        }
      }
      const strizza = Math.max(0, Math.min(1, (cur[STR] - 0.62) * 2.6)), cruccio = Math.max(0, Math.min(1, (-cur[BI] - 0.04) * 12));
      for (let q = 0; q < 2; q++) for (let i = 0; i <= 2; i++) for (let j = 0; j < 2; j++) {
        const v = s > 0 ? i / 2 : 1 - i / 2;
        const x = cx + s * (T.w * 1.12 + v * 0.13 * strizza), y = cy + T.tilt + (q ? -0.045 : 0.03) + (q ? -0.05 : 0.055) * v * strizza;
        put(P, e.grinze[q].at + j * 3 + i, x, y + (j - 0.5) * 0.024 * strizza * (1 - v * 0.8), 0.008);
      }
      for (let i = 0; i <= 2; i++) for (let j = 0; j < 2; j++) {
        // la ruga del cipiglio è verticale: due punti per riga, tre altezze (qui i e j si scambiano)
        const v = j;
        put(P, e.grinze[2].at + j * 3 + i, s * 0.075 + (i / 2 - 0.5) * 0.03 * cruccio * (v ? 0.4 : 1), T.by - 0.09 + v * 0.1 * cruccio, 0.012);
      }
      // sopracciglio: in rilievo, più folto verso il naso
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= 6; i++) {
        const v = s > 0 ? i / 6 : 1 - i / 6;
        const y = T.by + (s > 0 ? T.alzato ?? 0 : 0) * (0.55 + 0.45 * v) + cur[BY] + (cur[BI] - T.severo) * (1 - v) * (1 - v * 0.3) + (cur[BO] + T.severo * 0.3) * v + T.arco * Math.sin(Math.min(1, v * 1.12) * Math.PI * 0.86) - v * v * 0.045;
        const t = T.bt * (v < 0.15 ? 0.75 + v * 1.7 : 1 - (v - 0.15) * 0.82);
        put(P, e.ciglio.at + j * 7 + i, s * (T.x - 0.25 + v * 0.52), y + (j - 1) * t * 0.5, [0.028, 0.066, 0.032][j]);
      }
    }
    if (M && b) {
      const w = b.w * (1 + 0.12 * cur[SOR]) + cur[LAR];
      const sor = b.sorriso + cur[SOR] * (cur[SOR] < 0 ? 0.12 : 0.075);
      const ap = Math.max(0.011, b.aperta * (cur[SOR] < 0 ? Math.max(0.12, 1 + cur[SOR] * 1.6) : 1 + cur[SOR] * 0.3) * (cur[APE] > 0.1 ? 0.6 : 1) + cur[APE]);
      const arc = (u: number) => Math.pow(Math.max(0, 1 - u * u), 0.7);
      const linea = (u: number) => b.y + sor * (u * u - 0.35);
      const su = (u: number) => linea(u) + ap * 0.22 * arc(u), giu = (u: number) => linea(u) - ap * 0.95 * arc(u) - 0.002;
      const st = (S: Striscia, q: number, fy: (u: number, j: number) => number, l: readonly number[]) => { for (let j = 0; j <= S.nv; j++) for (let i = 0; i <= S.nu; i++) { const u = (-1 + (2 * i) / S.nu) * q; put(P, S.at + j * (S.nu + 1) + i, u * w, fy(u, j), l[j]); } };
      st(M.dentro, 1, (u, j) => (j ? su(u) : giu(u)), [0.012, 0.012]);
      const gola = ap > 0.05 ? 1 : 0;
      st(M.lingua, 0.62, (u, j) => (j ? giu(u) + (su(u) - giu(u)) * 0.4 * gola * (1 - u * u) : giu(u)), [0.018, 0.018]);
      const mostra = b.aperta > 0.03 ? Math.max(0.6, cur[DEN]) : cur[DEN];
      st(M.denti, 0.86, (u, j) => { const a = su(u), c = giu(u); return j ? a : a - Math.min((a - c) * 0.5, 0.055) * mostra; }, [0.024, 0.024]);
      const sottoD = Math.max(0, cur[DEN] - 0.6) * 2.5;
      st(M.dentiG, 0.78, (u, j) => { const a = su(u), c = giu(u); return j ? c + Math.min((a - c) * 0.3, 0.035) * sottoD : c; }, [0.024, 0.024]);
      // labbra: il labbro sopra ha l'arco di cupido, quello sotto è più pieno
      const pieno = (u: number) => Math.pow(Math.max(0, 1 - u * u), 0.55);
      st(M.sopra, 1.03, (u, j) => su(u) + (j ? b.t * [0, 0.45, 0.95][j] * pieno(u) * (1 - 0.32 * Math.exp(-u * u * 40)) + 0.004 : 0), [0.026, 0.05, 0.006]);
      st(M.sotto, 0.94, (u, j) => giu(u) - (j < 2 ? b.t * [1.45, 0.72][j] * pieno(u) + 0.004 : 0), [0.004, 0.044, 0.028]);
    }
    geo.attributes.position.needsUpdate = true;
    if (gi) gi.attributes.position.needsUpdate = true;
  };

  // battito irregolare, mai in coro: ognuno parte da un punto suo
  let prossimo = 0.6 + Math.random() * 4.5;
  let bt = -1;
  let doppio = false;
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
      const e = ESPRESSIONI[m];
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
      seServe();
    },
    subito(battito = 0) {
      const e = ESPRESSIONI[v.lampo ?? v.umore];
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
  cecilia: 'sorriso', berta: 'sorriso', mirta: 'sorriso', antonella: 'sorriso', fabio: 'sorriso', tito: 'sorriso', rocco: 'sorriso', cuoca: 'sorriso', festaiolo: 'sorriso', ambulante: 'sorriso', esploratrice: 'sorriso', serraglista: 'sorriso',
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
