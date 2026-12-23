// Riconosce il segno disegnato col dito confrontandolo con dei modelli, senza girarlo: una V
// rovesciata è un altro segno. Conti puri, niente schermo: si prova con `npm test`.
export type Segno = 'linea' | 'cerchio' | 'vu' | 'tetto' | 'saetta';
export type P = [number, number];
const N = 40;
/** oltre questa distanza media dal modello il segno non vale */
export const SOGLIA = 0.21;

function ricampiona(p: P[]): P[] {
  let tot = 0;
  for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const passo = tot / (N - 1), out: P[] = [p[0]];
  let resto = 0;
  for (let i = 1; i < p.length; i++) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay);
    if (!l) continue;
    let d = passo - resto;
    while (d <= l + 1e-9 && out.length < N) {
      out.push([ax + ((bx - ax) * d) / l, ay + ((by - ay) * d) / l]);
      d += passo;
    }
    resto = l - (d - passo);
  }
  while (out.length < N) out.push(p[p.length - 1]);
  return out;
}

function normalizza(q: P[]): P[] {
  const p = ricampiona(q), xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
  const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
  const cx = xs.reduce((a, b) => a + b) / N, cy = ys.reduce((a, b) => a + b) / N;
  return p.map(([x, y]) => [(x - cx) / w, (y - cy) / h]);
}

const MODELLI: { s: Segno; p: P[] }[] = [];
function modello(s: Segno, ...forme: P[][]) {
  for (const p of forme) MODELLI.push({ s, p: normalizza(p) }, { s, p: normalizza([...p].reverse()) });
}
for (let k = 0; k < 12; k++) {
  const a0 = (k / 12) * Math.PI * 2;
  modello('cerchio', Array.from({ length: 33 }, (_, i): P => [Math.cos(a0 + (i / 32) * Math.PI * 2), Math.sin(a0 + (i / 32) * Math.PI * 2)]));
}
modello('saetta', [[0, 0], [1, 0], [0, 1], [1, 1]], [[1, 0], [0, 0.55], [1, 0.45], [0, 1]], [[0.7, 0], [0, 0.6], [1, 0.45], [0.3, 1]]);
modello('vu', [[0, 0], [0.5, 1], [1, 0]]);
modello('tetto', [[0, 1], [0.5, 0], [1, 1]]);

/** Quanto è lungo il tratto rispetto alla distanza fra inizio e fine: 1 = dritto. */
export function dritto(p: P[]) {
  let tot = 0;
  for (let i = 1; i < p.length; i++) tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const [a, b] = [p[0], p[p.length - 1]];
  return tot / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6);
}

export function riconosci(p: P[]): Segno | null {
  if (p.length < 2) return null;
  const xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  if (Math.max(w, h) < 24) return null;
  if (dritto(p) < 1.12) return 'linea';
  if (Math.max(w, h) < 40 || p.length < 5 || Math.min(w, h) < Math.max(w, h) * 0.2) return null;
  const q = normalizza(p);
  let meglio: Segno | null = null, dm = SOGLIA;
  for (const m of MODELLI) {
    let d = 0;
    for (let i = 0; i < N; i++) d += Math.hypot(q[i][0] - m.p[i][0], q[i][1] - m.p[i][1]);
    if ((d /= N) < dm) (dm = d), (meglio = m.s);
  }
  return meglio;
}

/** La forma pulita di ogni segno in un quadrato 0..1: icone dei tasti e lampo quando riesce. */
export const FORMA: Record<Segno, P[]> = {
  linea: [[0.1, 0.85], [0.9, 0.15]],
  cerchio: Array.from({ length: 29 }, (_, i): P => [0.5 + Math.sin((i / 28) * Math.PI * 2) * 0.42, 0.5 - Math.cos((i / 28) * Math.PI * 2) * 0.42]),
  vu: [[0.1, 0.12], [0.5, 0.88], [0.9, 0.12]],
  tetto: [[0.1, 0.88], [0.5, 0.12], [0.9, 0.88]],
  saetta: [[0.14, 0.12], [0.86, 0.12], [0.14, 0.88], [0.86, 0.88]],
};
