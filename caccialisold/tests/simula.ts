import { applica, chiTocca, nuova, patrimonio, type Lunghezza, type Stato } from '../src/regole';
import { scegli } from '../src/ia';
import { PEDINE } from '../src/dati';
export const gruppo = (n: number, cpu = true) => Array.from({ length: n }, (_, i) => ({ nome: 'G' + i, ped: PEDINE[i].id, cpu }));
export function gioca(n: number, lung: Lunghezza, seme: number, ogni: (s: Stato) => void = () => {}) {
  let s = nuova(gruppo(n), lung, seme), mosse = 0; const conta: Record<string, number> = {};
  while (s.fase !== 'finita') { const m = scegli(s); conta[m.m] = (conta[m.m] ?? 0) + 1; const r = applica(s, chiTocca(s), m); for (const e of r.ev) conta['e:' + e.e] = (conta['e:' + e.e] ?? 0) + 1; s = r.s; ogni(s); if (++mosse > 20000) throw new Error('non finisce ' + seme + ' ' + s.fase); }
  return { s, mosse, conta, ricchi: s.gio.map((_, i) => patrimonio(s, i)) };
}
