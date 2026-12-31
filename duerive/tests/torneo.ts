// npm run bilancia: percentuale di vittorie di ogni carta
import { sfida } from './sfida';
const [, , da, n, a, b] = process.argv; const s: Record<string, [number, number]> = {}; const r0 = { n: 0, t: 0, crolli: 0, pari: 0, max: 0, sotto: 0, sopra: 0, supp: 0 };
for (let i = +da; i < +da + +n; i++) {
  const r = sfida(i, a as 'medio', b as 'medio'), e = r.p.esito;
  r0.n++; r0.t += r.p.t; r0.crolli += r.crolli; r0.max = Math.max(r0.max, r.massimo); if (!e) r0.pari++; else if (e > 0) r0.sotto++; else r0.sopra++; if (r.p.t > 181) r0.supp++;
  const seg = (id: string, v: number) => { s[id] ??= [0, 0]; s[id][0] += (v + 1) / 2; s[id][1]++; };
  for (const c of r.ma) if (!r.mb.includes(c)) seg(c, e); for (const c of r.mb) if (!r.ma.includes(c)) seg(c, -e);
  if (r.ea !== r.eb) { seg(r.ea, e); seg(r.eb, -e); }
}
console.log(JSON.stringify({ r0, s }));
