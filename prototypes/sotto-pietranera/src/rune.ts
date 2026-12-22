// Riconosce la runa disegnata col dito confrontandola con dei modelli (come il "$1 recognizer", ma
// senza girarla: una V storta resta una V, una Z non diventa una N).
export type Runa = 'fuoco' | 'fulmine' | 'gelo';
export type P = [number, number];
const N = 40;
/** oltre questa distanza media dal modello la runa non è riconosciuta */
export const SOGLIA = 0.2;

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
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const cx = xs.reduce((a, b) => a + b) / N, cy = ys.reduce((a, b) => a + b) / N;
  return p.map(([x, y]) => [(x - cx) / (w || 1), (y - cy) / (h || 1)]);
}

const MODELLI: { r: Runa; p: P[] }[] = [];
function modello(r: Runa, p: P[]) {
  MODELLI.push({ r, p: normalizza(p) }, { r, p: normalizza([...p].reverse()) });
}
for (let k = 0; k < 12; k++) {
  const a0 = (k / 12) * Math.PI * 2;
  modello('fuoco', Array.from({ length: 33 }, (_, i): P => [Math.cos(a0 + (i / 32) * Math.PI * 2), Math.sin(a0 + (i / 32) * Math.PI * 2)]));
}
modello('fulmine', [[0, 0], [1, 0], [0, 1], [1, 1]]);
modello('fulmine', [[1, 0], [0, 0.55], [1, 0.45], [0, 1]]);
modello('fulmine', [[0.7, 0], [0, 0.6], [1, 0.45], [0.3, 1]]);
modello('fulmine', [[0, 1], [0, 0], [1, 1], [1, 0]]);
modello('gelo', [[0, 0], [0.5, 1], [1, 0]]);
modello('gelo', [[0, 1], [0.5, 0], [1, 1]]);

export function riconosci(p: P[]): Runa | null {
  if (p.length < 5) return null;
  const xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  // un tocco o una riga dritta non sono rune
  if (Math.max(w, h) < 40 || Math.min(w, h) < Math.max(w, h) * 0.2) return null;
  const q = normalizza(p);
  let meglio: Runa | null = null, dm = SOGLIA;
  for (const m of MODELLI) {
    let d = 0;
    for (let i = 0; i < N; i++) d += Math.hypot(q[i][0] - m.p[i][0], q[i][1] - m.p[i][1]);
    if ((d /= N) < dm) (dm = d), (meglio = m.r);
  }
  return meglio;
}
