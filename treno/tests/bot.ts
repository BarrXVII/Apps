import { Battaglia, Partita, alza, avanza, caso, costoLivello, costoRipara, doni, nuovaPartita, prendi, scegliLinee, vitaMax } from '../src/sim';
import { VAGONI, IdLoco, LINEE } from '../src/data';
/** Un giocatore finto. bravura 0 = guarda e basta, 1 = attento. */
export function gioca(seme: number, bravura: number, loco: IdLoco = 'berta', traccia?: (s: string) => void) {
  const r = caso(seme), p: Partita = nuovaPartita(loco, seme); let tempo = 0;
  for (;;) {
    const b = new Battaglia(p, r); let pensa = 0;
    while (b.stato === 'corsa' && b.t < 400) {
      pensa -= 1 / 30;
      if (bravura > 0 && pensa < 0) {
        pensa = 0.5 + (1 - bravura) * 1.5;
        const w = b.dove();
        if (w && w.ult >= 1 && (b.n.length > 3 || b.boss)) b.suprema();
        const fuoco = b.v.findIndex((o) => o.fuoco > 0), pronto = b.v.findIndex((o) => o.ult >= 1);
        if (w && w.fuoco > 0) { /* resta */ }
        else if (fuoco >= 0) b.vai(fuoco);
        else if (pronto >= 0 && b.n.length > 3) b.vai(pronto);
        else if (w && !VAGONI[w.kind].arma) b.vai(b.v.findIndex((o) => VAGONI[o.kind].arma));
      }
      const B = b.boss;
      if (B?.modo === 'carica' && B.mirati!.length && B.mt! > B.durata! - 0.5 && b.frenoCd <= 0 && r() < bravura * 0.12) b.frena();
      const a = B && !b.nascosto(B) ? B : b.n[0];
      b.aggiorna(1 / 30, { mira: bravura > 0.5 && a ? { x: a.x + (r() - 0.5) * 3, z: a.z + (r() - 0.5) * 3 } : null }); b.ev.length = 0;
    }
    tempo += b.t;
    traccia?.(`${p.regione + 1}.${p.tratta + 1} ${b.finale ? 'BOSS' : p.linea} t=${b.t.toFixed(0)} ${b.stato} vag=${b.v.map((w) => w.kind.slice(0, 3) + Math.round(w.hp / w.max * 100)).join(' ')} rott=${p.rottami | 0} pass=${p.pass}`);
    if (b.stato !== 'arrivo') return { vinto: false, passo: p.regione * 4 + p.tratta, tempo, p };
    b.chiudi();
    const extra = !b.finale && LINEE[p.linea].dono ? 2 : 1;
    if (!avanza(p)) return { vinto: true, passo: 12, tempo, p };
    for (let i = 0; i < extra; i++) { const d = doni(p, r); prendi(p, d[Math.floor(r() * d.length)]); }
    for (const v of [...p.vagoni].sort((x, y) => x.hp - y.hp)) { const c = costoRipara(p, v); if (v.hp < vitaMax(p, v.kind, v.lv) * 0.7 && c <= p.rottami) { p.rottami -= c; v.hp = vitaMax(p, v.kind, v.lv); } }
    p.vagoni.forEach((v, i) => { if (v.lv < 3 && v.kind !== 'loco' && costoLivello(v) <= p.rottami) { p.rottami -= costoLivello(v); alza(p, i); } });
    const l = scegliLinee(p, r); p.linea = l[Math.floor(r() * (3))];
  }
}
