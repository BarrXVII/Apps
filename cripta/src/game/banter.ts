// Dialoghi fra eroi: battute che si scambiano mentre esplorano. Dipendono da chi c'è in
// squadra (coppie precise, battute personali, poi battute generiche per ruolo e rarità) e
// da cosa succede (si entra in una regione, cala la notte, è appena caduto un boss, si sta fermi).
import type { RegionId } from './overworld';
import type { Rarity, Role } from './heroes';

export type BanterTrigger = 'regione' | 'notte' | 'boss' | 'fermo' | 'villaggio';

export interface BanterHero {
  id: string;
  name: string;
  role: Role;
  rarity: Rarity;
}

/** Una battuta: chi parla (indice nella squadra) e cosa dice. */
export interface BanterLine {
  who: number;
  text: string;
}

export interface BanterCtx {
  trigger: BanterTrigger;
  region?: RegionId;
  /** boss appena sconfitto */
  boss?: string;
}

/** Coppie precise: [a, b, battuta di a, risposta di b]. Valgono in qualunque ordine in squadra. */
export const PAIRS: [string, string, string, string][] = [
  ['bruno', 'tobia', 'Thorne, il tuo scudo ha un’ammaccatura. Te la sistemo a martellate?', 'L’ultima volta che l’hai “sistemato” pesava il doppio.'],
  ['bruno', 'ignazio', 'Se ti avvicini alla mia forgia, piccolo drago, giuro che ti uso come mantice.', 'Se ti avvicini al mio fuoco, fabbro, giuro che ti cuocio.'],
  ['lia', 'elios', 'Scommetto che colpisco quel corvo prima di te.', 'Il corvo è già caduto. Guardavi dalla parte sbagliata.'],
  ['lia', 'grigio', 'Vex, smettila di sparire. Rischio di tirarti una freccia.', 'Rischi? È per questo che sparisco.'],
  ['nina', 'ada', 'Sorella, le tue preghiere curano meglio delle mie erbe?', 'Le preghiere curano l’anima. Le tue erbe, purtroppo, anche il fegato.'],
  ['selene', 'astra', 'Senti anche tu il vento cambiare quando passi?', 'Non è il vento. È il cielo che si scansa.'],
  ['corvo', 'ferro', 'Lapide. Che nome adatto. Ti ho già visto su qualche tomba?', 'Su parecchie. Ci stavo sopra, a tenerle chiuse.'],
  ['corvo', 'ada', 'I morti mi obbediscono, sorella. I vivi un po’ meno.', 'Allora sei fortunato a viaggiare coi vivi: ti tengono umile.'],
  ['vesper', 'corvo', 'Morvane, i tuoi corvi mi fissano.', 'Riconoscono una nobile. E una predatrice.'],
  ['vesper', 'nina', 'Belladonna, quella pozione che profuma di rose… cosa c’è dentro?', 'Rose. E un po’ di cicuta. Non berla, contessa.'],
  ['orso', 'ignazio', 'Fai un passo indietro, drago: mi sciogli la barba.', 'Fai un passo avanti, orso: mi spegni la coda.'],
  ['thalassa', 'ignazio', 'Il fuoco è un ospite maleducato.', 'L’acqua è una padrona di casa noiosa.'],
  ['thalassa', 'orso', 'Il ghiaccio è solo acqua che ha smesso di sognare.', 'Allora io sono un sogno molto, molto freddo.'],
  ['mira', 'grigio', 'I miei lupi non ti sopportano, Vex. Dicono che puzzi di fumo.', 'I tuoi lupi dicono un sacco di cose, per essere lupi.'],
  ['pip', 'ferro', 'Lapide, posso aprirti e vedere come funzioni?', 'Puoi provarci. L’ultimo ci ha provato nel quattrocento.'],
  ['pip', 'astra', 'Nyxara, le stelle sono fatte di ingranaggi?', 'No, piccolo. Di nostalgia.'],
  ['tobia', 'ferro', 'Due muri nella stessa squadra. Chi attacca?', 'Nessuno. Aspettiamo che i mostri si stanchino di sbatterci contro.'],
  ['elios', 'astra', 'Io porto il giorno, tu la notte. Chi porta il pranzo?', 'Ottima domanda. Morvane, i tuoi corvi sanno cucinare?'],
  ['selene', 'elios', 'Non puoi abbassare un po’ la luce? Mi bruci le idee.', 'Le idee migliori nascono all’alba.'],
  ['grigio', 'vesper', 'Contessa, quel rubino al collo… quanto vale?', 'Più della tua vita, ladro. Letteralmente.'],
];

/** Battute personali per eroe, per trigger. */
export const PERSONAL: Record<string, Partial<Record<BanterTrigger, string[]>>> = {
  bruno: { fermo: ['Se restiamo fermi ancora un po’, mi metto a forgiare un sasso.'], boss: ['Bel colpo! Il ferro canta quando cade un gigante.'] },
  lia: { regione: ['Guardate dove mettete i piedi: io conto le orme.'], notte: ['Di notte vedo meglio. È di giorno che sbaglio.'] },
  tobia: { boss: ['Ancora in piedi. Tutti? Bene. Bene.'], fermo: ['Il mio scudo pesa meno, quando camminiamo.'] },
  nina: { regione: ['Senti l’odore? Erbe nuove. Ne raccolgo un po’ dopo.'], fermo: ['Una pausa? Ne approfitto per contare le ferite. Le vostre.'] },
  grigio: { notte: ['Finalmente. Il buio è il mio mantello migliore.'], fermo: ['Qualcuno ha visto il mio pugnale? Ah, eccolo. Era nella tua tasca.'] },
  selene: { regione: ['Il vento qui ha un altro sapore.'], boss: ['La tempesta è passata. Per ora.'] },
  ferro: { fermo: ['…'], boss: ['Una lapide in più. Una in meno da guardare.'] },
  mira: { notte: ['I miei lupi ululano alla luna. Io no. Quasi mai.'] },
  pip: { fermo: ['Ho appena inventato una cosa! No, aspetta, l’ho rotta.'] },
  ada: { notte: ['Una candela, una preghiera, e il buio fa meno paura.'], boss: ['Che riposi in pace. Anche lui.'] },
  vesper: { notte: ['La notte è giovane. Io no, ma lo sembro.'] },
  orso: { regione: ['Fa caldo, qui. Odio il caldo.'] },
  corvo: { regione: ['Ho regnato su queste terre. Erano più ordinate.'], boss: ['Inginocchiati, mostro. Ah, sei già a terra.'] },
  astra: { notte: ['Guardate in su: quella stella l’ho cucita io.'] },
  ignazio: { fermo: ['Ho fame. Avete un cavaliere? Scherzo. Forse.'] },
  thalassa: { regione: ['Sento acqua sotto la terra. Sempre, ovunque.'] },
  elios: { notte: ['Non preoccupatevi. Il sole torna sempre. Lo porto io.'] },
};

/** Battute generiche per ruolo. */
export const BY_ROLE: Record<Role, string[]> = {
  Guerriero: ['Avanti! Il prossimo mostro è mio.', 'Le braccia mi prudono. Dov’è la prossima tana?'],
  Difensore: ['State dietro di me. Sempre.', 'Ho preso tanti colpi oggi che ormai li conto per hobby.'],
  Tiratore: ['Da qui li vedo tutti. Loro non vedono me.', 'Mi restano parecchie frecce. Peccato non usarle.'],
  Mago: ['Sento la magia nell’aria. È… ansiosa.', 'Un incantesimo al giorno toglie il mostro di torno.'],
  Supporto: ['Nessuno si faccia male, per favore. Non oggi.', 'Ho bende per tutti. Spero di non usarle.'],
  Assassino: ['Silenzio. Si sente meglio chi respira troppo forte.', 'Mi piacciono i posti con tante ombre.'],
  Evocatore: ['I miei amici di là si annoiano. Diamogli qualcosa da fare.', 'Non siamo mai soli, anche quando sembra.'],
};

/** Battute generiche per rarità (chi ha visto più cose parla in un altro modo). */
export const BY_RARITY: Record<Rarity, string[]> = {
  comune: ['Io sono solo un viandante con una spada. Ma oggi mi sento un eroe.', 'Se mia madre mi vedesse adesso…'],
  rara: ['Ho visto posti peggiori. Non molti, però.', 'Ogni passo ci porta più vicini a qualcosa. Spero sia la cena.'],
  epica: ['Le leggende si scrivono un passo alla volta.', 'Il mondo è più grande di quanto pensino al villaggio.'],
  leggendaria: ['Ho visto nascere montagne. Questa collina non mi impressiona.', 'Il tempo passa per tutti. Per me, più lentamente.'],
};

/** Battute per regione (dette da chiunque, quando si entra). */
export const BY_REGION: Partial<Record<RegionId, string[]>> = {
  villaggio: ['Casa. O qualcosa che ci somiglia.', 'Sentite? Fabio sta friggendo qualcosa.', 'La fontana… avete sentito anche voi quel rumore?'],
  prati: ['Che aria pulita. Quasi mi dimentico dei topi.', 'Questi prati erano pieni di pecore, una volta.'],
  bosco: ['Il bosco sussurra. Non mi piace quello che dice.', 'Tenete gli occhi aperti: i rami qui si muovono da soli.'],
  palude: ['Ho fango fin dentro le orecchie.', 'Qualcosa mi ha toccato la caviglia. Non voglio sapere cosa.'],
  cimitero: ['Camminate piano: qui sotto dormono re.', 'Le lapidi ci guardano. Lo sento.'],
  cenere: ['Respirare qui è come mangiare carbone.', 'Il terreno è caldo come un forno.'],
  dune: ['Sabbia. Ovunque. Per sempre.', 'Il sole qui picchia più forte di un orco.'],
  gelo: ['Non sento più le dita. Le avevo, vero?', 'Che silenzio. Anche il vento ha freddo.'],
  selva: ['Questi funghi mi guardano.', 'Non respirate troppo forte: le spore entrano dappertutto.'],
};

export const AFTER_BOSS: string[] = ['È caduto! Un’altra catena spezzata… o era una vittoria?', 'Avete sentito? Qualcosa, lontano, ha riso.', 'Ce l’abbiamo fatta. Respirate. Poi andiamo avanti.'];
export const NIGHT: string[] = ['È calata la notte. I mostri diventano più forti, e io più nervoso.', 'Stelle. Tante. E niente luna. Brutto segno.'];

const pick = <T>(arr: readonly T[], r: () => number): T => arr[Math.floor(r() * arr.length) % arr.length];

/**
 * Sceglie uno scambio di battute per la squadra. Prima prova una coppia precisa (in qualunque
 * trigger, con una probabilità), poi una battuta personale per il trigger, poi le battute di
 * regione/boss/notte, infine quelle per ruolo o rarità. `recent` evita di ripetere le ultime battute.
 */
export function pickBanter(team: BanterHero[], ctx: BanterCtx, r: () => number = Math.random, recent: readonly string[] = []): BanterLine[] {
  if (!team.length) return [];
  const fresh = (t: string) => !recent.includes(t);
  const ids = team.map((h) => h.id);
  // coppie: più probabili quando si sta fermi o si entra in una regione
  if (team.length >= 2 && (ctx.trigger === 'fermo' || ctx.trigger === 'regione' || ctx.trigger === 'villaggio' || r() < 0.4)) {
    const pairs = PAIRS.filter(([a, b, l]) => ids.includes(a) && ids.includes(b) && fresh(l));
    if (pairs.length && r() < 0.75) {
      const [a, b, l1, l2] = pick(pairs, r);
      return [
        { who: ids.indexOf(a), text: l1 },
        { who: ids.indexOf(b), text: l2 },
      ];
    }
  }
  const who = Math.floor(r() * team.length) % team.length;
  const me = team[who];
  const personal = (PERSONAL[me.id]?.[ctx.trigger] ?? []).filter(fresh);
  if (personal.length && r() < 0.6) return [{ who, text: pick(personal, r) }];
  let pool: string[] = [];
  if (ctx.trigger === 'boss') pool = AFTER_BOSS;
  else if (ctx.trigger === 'notte') pool = NIGHT;
  else if ((ctx.trigger === 'regione' || ctx.trigger === 'villaggio') && ctx.region) pool = BY_REGION[ctx.region] ?? [];
  pool = pool.filter(fresh);
  if (!pool.length || r() < 0.3) pool = [...BY_ROLE[me.role], ...BY_RARITY[me.rarity]].filter(fresh);
  if (!pool.length) pool = BY_ROLE[me.role];
  const out: BanterLine[] = [{ who, text: pick(pool, r) }];
  // a volte un compagno risponde con una battuta del suo ruolo
  if (team.length >= 2 && r() < 0.35) {
    const other = (who + 1 + Math.floor(r() * (team.length - 1))) % team.length;
    const reply = BY_ROLE[team[other].role].filter((t) => fresh(t) && t !== out[0].text);
    if (reply.length) out.push({ who: other, text: pick(reply, r) });
  }
  return out;
}

/** Ogni quanto si può parlare (secondi): mai troppo spesso, mai durante una battaglia. */
export const BANTER_GAP = 75;
export const BANTER_IDLE = 18;
