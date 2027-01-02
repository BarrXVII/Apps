/** L'avversario guidato dal computer: una mossa alla volta, sempre legale. */
import { BOTTEGHE, CASELLE, DI_ZONA, MARE, MESI_BREVE, MONTE, ZONE } from './dati';
import { affitto, affittoSe, chiTocca, costo, miei, offertaNo, raccoglibile, vieta, vivi, zonaDi, type Mossa, type Offerta, type Stato } from './regole';

/** Quanto vale un luogo per `g`: prezzo, più quanto serve a lui o a chi lo insegue. */
export function valore(s: Stato, g: number, l: number): number {
  const c = CASELLE[l], p = c.prezzo!; if (c.tipo === 'bottega') return p * (1 + 0.25 * BOTTEGHE.filter((b) => b !== l && s.luoghi[b]?.g === g).length);
  const altri = DI_ZONA[c.zona!].filter((k) => k !== l), m = altri.filter((k) => s.luoghi[k]?.g === g).length, quota = m / altri.length;
  let v = p * (1 + 0.25 * quota); if (m === altri.length) v = p * 2 + 120;
  else for (const o of vivi(s)) if (o !== g && altri.every((k) => s.luoghi[k]?.g === o)) v = Math.max(v, p * 1.45);
  return v * (s.luoghi[l]?.ip ? 0.6 : 1);
}
const cassa = (s: Stato, g: number) => { let peggio = 60; for (const k of Object.keys(s.luoghi)) { const l = Number(k); if (s.luoghi[l].g !== g) peggio = Math.max(peggio, affitto(s, l)); } return Math.min(60 + peggio * 0.45, 360); };
/** guadagno di `g` se l'offerta passa */
export function guadagno(s: Stato, g: number, o: Offerta): number {
  const t = structuredClone(s); for (const l of o.dai) t.luoghi[l].g = o.a; for (const l of o.vuoi) t.luoghi[l].g = o.da;
  const tutto = (q: Stato, x: number) => miei(q, x).reduce((a, l) => a + valore(q, x, l), 0), segno = g === o.da ? -1 : 1, altro = g === o.da ? o.a : o.da;
  const mio = tutto(t, g) - tutto(s, g) + segno * (o.soldi + o.pecore * 22), suo = tutto(t, altro) - tutto(s, altro) - segno * (o.soldi + o.pecore * 22);
  return mio - Math.max(0, suo) * (vivi(s).length === 2 ? 0.5 : 0.3);
}
function proposta(s: Stato, g: number): Offerta | null {
  const G = s.gio[g]; if (s.proposte || s.mese - G.chiesto < 3) return null; let meglio: Offerta | null = null, top = 25;
  for (const z of ZONE.keys()) {
    const manca = DI_ZONA[z].filter((l) => s.luoghi[l]?.g !== g); if (manca.length !== 1 || !s.luoghi[manca[0]]) continue; const l = manca[0], a = s.luoghi[l].g;
    const pezzi = miei(s, g).filter((k) => CASELLE[k].zona !== z && (CASELLE[k].zona === undefined || zonaDi(s, CASELLE[k].zona!) !== g)).map((k) => [k]);
    for (const dai of [[] as number[], ...pezzi]) for (const q of [0, 40, 90, 150, 220, 300, 400, 520]) {
      if (G.soldi - q < 60 || (!dai.length && !q)) continue; const o: Offerta = { da: g, a, dai, vuoi: [l], soldi: q, pecore: 0 }; if (offertaNo(s, o)) continue;
      const mio = guadagno(s, g, o), suo = guadagno(s, a, o); if (suo > 12 && mio > top) { top = mio; meglio = o; }
    }
  }
  return meglio;
}
export function scegli(s: Stato): Mossa {
  const g = chiTocca(s), G = s.gio[g], riserva = cassa(s, g);
  const fai = (): Mossa | null => {
    let m: Mossa | null = null, top = 0; const sogl = G.gratis ? -1e9 : riserva;
    for (const l of miei(s, g)) if (!vieta(s, g, 'costruisci', l) && (G.gratis || G.soldi - costo(l) >= sogl * 0.8)) { const p = s.luoghi[l], r = (affittoSe(s, l, p.liv + 1, true) - affittoSe(s, l, p.liv, true)) / costo(l); if (r > top) { top = r; m = { m: 'costruisci', l }; } }
    if (m) return m;
    for (const l of miei(s, g)) if (s.luoghi[l].ip && !vieta(s, g, 'riscatta', l) && G.soldi > riserva + CASELLE[l].prezzo!) return { m: 'riscatta', l };
    return null;
  };
  switch (s.fase) {
    case 'tira': { const o = proposta(s, g); return o ? { m: 'proponi', o } : { m: 'tira' }; }
    case 'bivio': {
      const rischio = (da: number, n: number) => { let t = 0; for (let i = 0; i < n; i++) { const l = da + i, p = s.luoghi[l]; t += (p && p.g !== g ? affitto(s, l) : CASELLE[l].prezzo && !p && G.soldi > riserva + CASELLE[l].prezzo! ? -50 : 0) * (s.passi - 1 === i ? 4 : 0.5); } return t; };
      return { m: 'bivio', via: rischio(MARE, 5) + 15 <= rischio(MONTE, 3) ? MARE : MONTE };
    }
    case 'compra': { const l = G.pos, p = CASELLE[l].prezzo!; if (G.soldi >= p && (valore(s, g, l) > p * 1.3 || G.soldi - p >= riserva * 0.55)) return { m: 'compra' }; return { m: 'rinuncia' }; }
    case 'asta': { const a = s.asta!, tetto = Math.min(valore(s, g, a.l) * 0.95, G.soldi - riserva * 0.35), salto = a.somma < tetto * 0.5 ? 20 : 10, q = a.somma + salto; if (q <= tetto && q <= G.soldi) return { m: 'offri', somma: q }; return { m: 'passa' }; }
    case 'scambio': return guadagno(s, g, s.scambio!) > 10 ? { m: 'accetta' } : { m: 'rifiuta' };
    case 'sagra': { const l = miei(s, g).filter((k) => CASELLE[k].zona !== undefined).sort((a, b) => affittoSe(s, b, s.luoghi[b].liv, false) - affittoSe(s, a, s.luoghi[a].liv, false))[0]; return { m: 'sagra', l }; }
    case 'debito': {
      const d = s.debiti[0]; if (G.soldi >= d.somma) return { m: 'paga' }; if (raccoglibile(s, g) < d.somma) return { m: 'fallisci' }; const m = miei(s, g), ip = m.filter((l) => !vieta(s, g, 'ipoteca', l)).sort((a, b) => valore(s, g, a) - valore(s, g, b)); if (ip.length) return { m: 'ipoteca', l: ip[0] };
      return { m: 'vendi', l: m.filter((l) => s.luoghi[l].liv).sort((a, b) => costo(a) - costo(b) || s.luoghi[a].liv - s.luoghi[b].liv)[0] };
    }
    default: return (s.lung === 'breve' && s.mese > MESI_BREVE - 3 ? null : fai()) ?? { m: 'fine' };
  }
}
