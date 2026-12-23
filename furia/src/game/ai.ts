import { rng, type Rng } from '../core/util';
import { ABILITY, type AbilityId } from './fighters';
import { BMAX, TEMPI } from './boss';
import { MOVES } from './moves';
import { IN, type Fight } from './fight';

/** Avversario: preme gli stessi tasti di un giocatore, con riflessi umani e qualche errore. */
export class Ai {
  private r: Rng;
  private plan = 0; private planT = 0; private wait = 0;
  private seen = ''; private react = 0; private answer = 0; private answerT = 0;
  private out = 0;
  /** lvl 0..1 */
  constructor(private i: 0 | 1, public lvl: number, seed = 1) { this.r = rng(seed * 7919 + i * 101 + 3); }

  think(F: Fight): number {
    const s = F.s, f = s.f[this.i], o = F.nem(this.i), L = this.lvl, r = this.r;
    if (s.phase !== 'lotta' || F.scena || f.hp <= 0) return (this.out = 0);
    const dx = o.x - f.x, d = Math.abs(dx), fw = dx > 0 ? IN.R : IN.L, bw = dx > 0 ? IN.L : IN.R;
    const press = (b: number) => (this.out & b ? 0 : b);
    const done = (n: number) => (this.out = n);

    // colpo finale: si avvicina con calma e lo chiama
    if (s.fin) return done(s.fin.own === this.i && s.fin.t > -150 && r() < 0.03 + L * 0.05 ? press(IN.S) : 0);
    // afferrato: prova a liberarsi
    if (f.st === 'tenuto' && o.st === 'prende') return done(r() < 0.012 + L * 0.05 ? press(IN.P) : 0);
    if (s.bo) { const g = this.gigante(F); if (g >= 0) return done(g); }
    // compagno: cambio quando la vita è bassa, aiuto per aprire la guardia o allungare
    if (f.aC === 0 && r() < 0.03) {
      const altro = f.hps.findIndex((h, m) => m !== f.m && h > 0);
      if (F.rose[this.i].length > 1 ? altro >= 0 && (f.hp < F.maxHp(this.i) * 0.45 || f.ct === 1) && r() < 0.25 + L * 0.3 : F.aiuti[this.i] && d < 420 && r() < 0.2 + L * 0.3) return done(press(IN.A));
    }
    if (f.wk === 'cassa' && d > 90 && r() < 0.12) return done(press(IN.P));
    // trappole: si toglie di mezzo
    for (const e of s.e) {
      if (e.k === 'a_trave' && e.t > 84 - 10 && e.x - f.x < 520 && e.x > f.x - 60 && r() < 0.3 + L) return done(IN.D | IN.G);
      if ((((e.k === 'a_fulmine' || e.k === 'a_geyser' || e.k === 'a_fauci') && e.t > 26 && e.t < 80) || ((e.k === 'marionetta' || e.k === 'sabbione' || e.k === 'miraggio') && e.own !== this.i)) && Math.abs(e.x - f.x) < e.r + 26 && r() < 0.15 + L * 0.8) return done(e.x > f.x ? IN.L : IN.R);
    }
    // riflessi: un attacco nuovo dell'altro viene notato dopo un po'
    const threat = (o.st === 'atk' || o.st === 'airatk' || o.st === 'cast') ? `${o.st}${o.mv}${o.ab}${o.chain}` : '';
    if (threat !== this.seen) { this.seen = threat; this.react = threat ? Math.round(17 - L * 11 + r() * 6) : 0; this.answer = 0; }
    const proj = s.e.some((e) => e.own === 1 - this.i && !s.bo && F.isProj(e) && (f.x - e.x) * e.vx > 0 && Math.abs(e.x - f.x) < 190);
    if ((threat && d < 210 && this.react > 0 && --this.react === 0) || (proj && !this.answerT && r() < 0.06 + L * 0.12)) {
      const c = r();
      if (c < 0.22 + L * 0.56) { this.answer = o.mv && 'low' in MOVES[o.mv] ? IN.G | IN.D : IN.G; this.answerT = 16 + r() * 14; }
      else if (c < 0.34 + L * 0.56) { this.answer = bw | IN.F; this.answerT = 2; }
      else if (proj && c < 0.95) { this.answer = IN.U; this.answerT = 3; }
    }
    if (this.answerT > 0) { this.answerT--; return done(this.answer); }

    // combo: se il colpo è entrato, continua
    if (f.st === 'atk' && f.ct === 1) {
      if (this.wait > 0) { this.wait--; return done(0); }
      this.wait = 2;
      if (r() < 0.24 + L * 0.7) {
        if (f.chain >= 3 || f.mv === 'uppercut') {
          const a = this.pickAbility(F, d);
          if (a && r() < 0.25 + L * 0.4) return done(a);
          return done(0);
        }
        return done(press(r() < 0.6 ? IN.P : IN.K));
      }
      this.wait = 14; return done(0);
    }
    if (!['idle', 'walk', 'crouch', 'guard', 'air', 'dash'].includes(f.st)) return done(0);

    // chi para troppo viene afferrato
    if ((o.st === 'guard' || o.st === 'gstun') && d < 104 && f.st !== 'air' && f.st !== 'dash' && r() < 0.012 + L * 0.05) return done(press(IN.G | IN.P));
    // bersaglio in aria o stordito: si approfitta
    const helpless = o.st === 'stord' || o.st === 'gelo' || (o.st === 'tenuto' && o.stun < 900);
    if (f.en >= 100 && !o.inv && r() < 0.012 + L * 0.05 + (helpless ? 0.2 : 0) && o.st !== 'terra' && o.st !== 'rialzo') return done(press(IN.X));
    if (o.st === 'volo' && d < 120 && o.y > -170 && r() < 0.05 + L * 0.2) return done(press(IN.K));
    if (helpless) return done(d > 116 ? fw : press(r() < 0.5 ? IN.P : IN.K));

    if (f.st === 'air') {
      if (d < 130 && f.vy > -2 && r() < 0.05 + L * 0.12) return done(press(r() < 0.5 ? IN.P : IN.K));
      return done(d > 80 ? fw : 0);
    }
    if (f.st === 'dash') return done(d < 150 && r() < 0.4 ? press(r() < 0.5 ? IN.P : IN.K) | fw : fw);

    if (--this.planT > 0) return done(this.plan);
    // nuova decisione
    const slow = 1.7 - L;
    const set = (p: number, t: number) => { this.plan = p; this.planT = Math.round(t * slow); return done(p); };
    // casse e lampioni: li prende solo se ha spazio
    if (!f.wk && d > 230 && r() < 0.5) { const w = s.e.find((e) => e.k === 'ogg' && Math.abs(e.x - f.x) < 200 && e.y === 0); if (w && f.y > -8) return Math.abs(w.x - f.x) < 46 ? set(press(IN.P), 2) : set(w.x > f.x ? IN.R : IN.L, 6); }
    // arma a terra
    if (!f.wk && r() < 0.5) {
      const w = s.e.find((e) => e.k === 'arma' && Math.abs(e.x - f.x) < 260 && e.y > -200);
      if (w && Math.abs(w.x - f.x) > 20) return set(w.x > f.x ? IN.R : IN.L, 8);
    }
    if (o.y < -100 && f.y >= -10 && d < 260 && r() < 0.4) return set(IN.U | fw, 3);
    if (f.y < -100 && o.y > -20 && r() < 0.5) return set(IN.D, 3);
    const a = this.pickAbility(F, d);
    if (a && r() < 0.1 + L * 0.24) return set(a, 2);
    if (o.st === 'terra' || o.st === 'rialzo') return set(d < 150 ? (r() < 0.5 ? bw : 0) : fw, 10);
    if (d > 280) { const c = r(); return c < 0.3 ? set(fw | IN.F, 2) : c < 0.4 ? set(fw | IN.U, 3) : set(fw, 14); }
    if (d > 126) {
      const c = r();
      if (c < 0.1 + L * 0.06) return set(fw | IN.F, 2);
      if (c < 0.2) return set(fw | IN.U, 3);
      if (c < 0.3) return set(bw, 8);
      if (c < 0.38) return set(0, 8);
      return set(fw, 7);
    }
    const c = r();
    if (c < 0.36 + L * 0.2) return set(press(r() < 0.55 ? IN.P : IN.K), 2);
    if (c < 0.52 + L * 0.2) return set(IN.D | press(r() < 0.4 ? IN.P : IN.K), 2);
    if (c < 0.58 + L * 0.2 && d < 100) return set(IN.G | IN.P, 1);
    if (c < 0.66 + L * 0.2) return set(IN.G, 14);
    if (c < 0.8) return set(bw, 9);
    return set(0, 9);
  }

  /** contro il gigante: schiva quello che arriva, poi picchia dove è scoperto */
  private gigante(F: Fight): number {
    const s = F.s, q = s.bo!, f = s.f[this.i], r = this.r, L = this.lvl, air = f.st === 'air' || f.st === 'airatk';
    if (!['idle', 'walk', 'crouch', 'guard', 'air', 'dash'].includes(f.st)) return -1;
    if (q.st === 'pugno' || q.st === 'doppio') { if (q.t > 34 && q.t < TEMPI.pugno.giu + 4 && Math.abs(q.tx - f.x) < 150 && r() < 0.25 + L * 0.7) return q.tx > f.x && f.x > -560 ? IN.L : f.x > BMAX - 60 ? IN.L : IN.R; }
    if (q.st === 'spazza' && q.t > TEMPI.spazza.via && f.x - q.hx > 0 && f.x - q.hx < 190 && r() < 0.2 + L * 0.7) return air ? IN.L : IN.U;
    if (q.st === 'raggio' && q.t > TEMPI.raggio.via && q.t < TEMPI.raggio.stop && Math.abs(q.tx - f.x) < 170 && r() < 0.2 + L * 0.7) return q.tx < f.x ? (air ? IN.L : IN.U) : 0;
    for (const e of s.e) { if (e.k === 'masso' && Math.abs(e.x - f.x) < 80 && e.y > -520 && r() < 0.1 + L * 0.5) return e.x > f.x ? IN.L : IN.R; if (e.k === 'scossa' && (f.x - e.x) * e.vx > 0 && Math.abs(e.x - f.x) < 130 && !air && r() < 0.1 + L * 0.5) return IN.U; }
    return -1;
  }

  private pickAbility(F: Fight, d: number): number {
    const f = F.s.f[this.i], o = F.nem(this.i), def = F.def(this.i);
    const good: Record<AbilityId, boolean> = {
      pugnodrago: d > 80 && d < 300, fenice: d < 120 && o.y < -20, passo: d > 120, kunai: d > 170, spaccaterra: d > 90 && d < 460 && o.y > -20,
      pietra: d > 220 && !f.arm, lance: d > 180, fiore: d > 100 && d < 260, scarica: d > 120 && d < 520, fulmineo: d < 340, tornado: d > 110 && d < 420,
      mantra: d < 140, liana: d > 150 && d < 460, spore: d > 110 && d < 330, mezzaluna: d > 130, iai: d < 130 && o.st === 'atk', onda: d > 90 && d < 460,
      bolla: d > 130, presa: d < 125 && o.y > -20, carica: d > 90 && d < 380, artiglio: d > 100 && d < 460, meteore: d > 200,
      lupo: d > 130 && d < 560, falco: d > 90, fili: d > 110 && d < 450, marionetta: d > 90, pugnosabbia: d > 110 && o.y > -40, miraggio: d < 130, accordo: d > 110,
      assolo: d < 150, rallenta: d > 130 && !o.chill, riavvolgi: f.hs[0] - f.hp > 90, raffica: d < 130, pestata: d > 110 && d < 360, sfera: d > 150, scia: d > 90 && d < 290, muro: d < 170, getta: false,
    };
    // tiene da parte l'energia se la suprema è vicina
    if (f.en > 72 && f.en < 100 && this.r() < 0.6) return 0;
    const two = this.r() < 0.45;
    for (const down of [two, !two]) {
      const ab = down ? def.s2 : def.s1;
      if (f.en >= ABILITY[ab].cost && good[ab]) return IN.S | (down ? IN.D : 0);
    }
    return 0;
  }
}
