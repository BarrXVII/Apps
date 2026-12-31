// Partite intere fra due computer: servono ai test e al bilanciamento.
import { ELENCO, type IdCarta, type IdEroe } from '../src/carte';
import { ENERGIA_MAX, PASSO, Partita, caso } from '../src/sim';
import { Avversario, TESTE } from '../src/ia';

const mescola = (r: () => number): IdCarta[] => { const m = [...ELENCO]; for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } return m.slice(0, 8); };
export const sfida = (seme: number, a: keyof typeof TESTE, b: keyof typeof TESTE) => {
  const r = caso(seme * 7919), ma = mescola(r), mb = mescola(r), ea: IdEroe = r() < 0.5 ? 'bruna' : 'vesper', eb: IdEroe = r() < 0.5 ? 'bruna' : 'vesper';
  const p = new Partita({ mazzo: ma, eroe: ea }, { mazzo: mb, eroe: eb }, seme), A = new Avversario(p, 0, TESTE[a]), B = new Avversario(p, 1, TESTE[b]);
  let crolli = 0, massimo = 0;
  while (p.fase !== 'finita') {
    A.passo(PASSO); B.passo(PASSO); p.passo();
    massimo = Math.max(massimo, p.corpi.length);
    for (const c of p.corpi) if (!Number.isFinite(c.x + c.z + c.hp)) throw new Error('numero rotto: ' + c.figura);
    for (const e of p.eventi) if (e.t === 'crollo') crolli++;
    p.eventi = [];
    for (const m of p.mani) if (m.energia < -0.001 || m.energia > ENERGIA_MAX || new Set([...m.mano, ...m.coda]).size !== 8) throw new Error('mano rotta');
  }
  return { p, ma, mb, ea, eb, crolli, massimo };
};

