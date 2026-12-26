/** Le armi da fuoco e il sangue che ne esce: solo regole e numeri, niente grafica. */
export type IdFerro = 'pistola' | 'revolver' | 'mitraglietta' | 'canne' | 'pompa' | 'assalto' | 'carabina';
export interface Ferro {
  nome: string; testo: string; danno: number; /** nel caricatore */ colpi: number; /** secondi tra un colpo e l'altro */ cadenza: number; ricarica: number; /** pallini per colpo */ palle: number; /** apertura del tiro, radianti */ sparso: number; auto: boolean;
  /** quanto rincula chi spara e quanto spinge chi prende */ rinculo: number; spinta: number; /** raggio del buco, metri */ foro: number; /** corpi attraversati */ passa: number; /** può portarsi via un pezzo */ sfascia: boolean; prezzo: number; scatola: number; prezzoScatola: number;
}
export const FERRI: Record<IdFerro, Ferro> = {
  pistola: { nome: 'Pistola', testo: 'Precisa, dodici colpi', danno: 40, colpi: 12, cadenza: 0.17, ricarica: 1.25, palle: 1, sparso: 0.008, auto: false, rinculo: 0.55, spinta: 1.4, foro: 0.0045, passa: 1, sfascia: false, prezzo: 90, scatola: 24, prezzoScatola: 12 },
  revolver: { nome: 'Revolver', testo: 'Sei colpi che aprono in due', danno: 105, colpi: 6, cadenza: 0.42, ricarica: 1.8, palle: 1, sparso: 0.004, auto: false, rinculo: 1.15, spinta: 3, foro: 0.0065, passa: 2, sfascia: true, prezzo: 190, scatola: 12, prezzoScatola: 16 },
  mitraglietta: { nome: 'Mitraglietta', testo: 'Tieni premuto e non finisce più', danno: 25, colpi: 28, cadenza: 0.078, ricarica: 1.55, palle: 1, sparso: 0.034, auto: true, rinculo: 0.3, spinta: 0.9, foro: 0.0038, passa: 1, sfascia: false, prezzo: 320, scatola: 56, prezzoScatola: 20 },
  canne: { nome: 'Canne mozze', testo: 'Due colpi, da vicino stacca gli arti', danno: 27, colpi: 2, cadenza: 0.34, ricarica: 1.6, palle: 9, sparso: 0.075, auto: false, rinculo: 1.7, spinta: 1.5, foro: 0.0036, passa: 1, sfascia: true, prezzo: 260, scatola: 10, prezzoScatola: 18 },
  pompa: { nome: 'Fucile a pompa', testo: 'Sei cartucce, li fa volare', danno: 20, colpi: 6, cadenza: 0.74, ricarica: 2.1, palle: 9, sparso: 0.045, auto: false, rinculo: 1.5, spinta: 1.6, foro: 0.0036, passa: 1, sfascia: true, prezzo: 420, scatola: 12, prezzoScatola: 20 },
  assalto: { nome: 'Fucile d\u2019assalto', testo: 'Trenta colpi che passano i muri di carne', danno: 36, colpi: 30, cadenza: 0.112, ricarica: 1.9, palle: 1, sparso: 0.02, auto: true, rinculo: 0.5, spinta: 1.5, foro: 0.0048, passa: 2, sfascia: false, prezzo: 560, scatola: 60, prezzoScatola: 28 },
  carabina: { nome: 'Carabina', testo: 'Un colpo, un buco enorme. Mira da lontano', danno: 190, colpi: 5, cadenza: 0.95, ricarica: 2, palle: 1, sparso: 0.0025, auto: false, rinculo: 1.6, spinta: 5, foro: 0.008, passa: 4, sfascia: true, prezzo: 480, scatola: 10, prezzoScatola: 24 },
};
export const ID_FERRI = Object.keys(FERRI) as IdFerro[];
/** `dentro`: colpi in canna delle armi possedute. `riserva`: colpi in tasca. */
export interface Fondina { dentro: Partial<Record<IdFerro, number>>; riserva: Record<IdFerro, number> }
export const fondina = (): Fondina => ({ dentro: { pistola: 12 }, riserva: { pistola: 24, revolver: 0, mitraglietta: 0, canne: 0, pompa: 0, assalto: 0, carabina: 0 } });
/** Un salvataggio vecchio non conosce le armi nuove: si aggiungono a zero. */
export const aggiorna = (f?: Partial<Fondina>): Fondina => { const b = fondina(); return { dentro: f?.dentro ?? b.dentro, riserva: { ...b.riserva, ...f?.riserva } }; };
export const possiede = (f: Fondina, id: IdFerro) => f.dentro[id] != null;
export const possedute = (f: Fondina) => ID_FERRI.filter((i) => possiede(f, i));
/** Un colpo in meno. Falso se è scarica. */
export function consuma(f: Fondina, id: IdFerro) { const n = f.dentro[id] ?? 0; if (n <= 0) return false; f.dentro[id] = n - 1; return true; }
export const puoRicaricare = (f: Fondina, id: IdFerro) => possiede(f, id) && f.dentro[id]! < FERRI[id].colpi && f.riserva[id] > 0;
export function ricarica(f: Fondina, id: IdFerro) { if (!puoRicaricare(f, id)) return 0; const n = Math.min(FERRI[id].colpi - f.dentro[id]!, f.riserva[id]); f.dentro[id]! += n; f.riserva[id] -= n; return n; }
/** Arma nuova già carica; se c'era, sono colpi in più. */
export function trova(f: Fondina, id: IdFerro) { if (possiede(f, id)) f.riserva[id] += FERRI[id].colpi; else f.dentro[id] = FERRI[id].colpi; }
/** Pallini lontani fanno meno male, in testa molto di più. */
export function dannoSparo(id: IdFerro, dist: number, testa: boolean) { const F = FERRI[id], calo = F.palle > 1 ? 1 / (1 + Math.max(0, dist - 2.5) * 0.28) : 1 / (1 + Math.max(0, dist - 12) * 0.03); return F.danno * calo * (testa ? 2.3 : 1); }

// ---------- circolazione ----------
/** Pressione di un adulto sano (120 mmHg) in pascal, densità del sangue, litri per chilo. */
const PA = 16000, RO = 1060, LITRI_KG = 0.07;
export const litri = (massa: number) => massa * LITRI_KG;
/** Un battito visto dall'arteria: sale di colpo, scende piano, con la seconda gobba piccola. `f` 0-1 */
export const polso = (f: number) => { const x = f - Math.floor(f); return x < 0.13 ? Math.sin((x / 0.13) * Math.PI / 2) : Math.exp(-(x - 0.13) * 3.4) + 0.14 * Math.exp(-(((x - 0.42) / 0.07) ** 2)); };
/** Più sangue manca e più il cuore corre, finché non ce la fa. `pieno`: frazione rimasta. */
export const battiti = (pieno: number) => (pieno > 0.5 ? 85 + (1 - pieno) * 190 : Math.max(30, 180 - (0.5 - pieno) * 420));
/** Pressione relativa (1 = normale di punta). Sotto metà del sangue crolla. */
export function pressione(pieno: number, fase: number) { const base = Math.max(0, Math.min(1, (pieno - 0.22) / 0.55)); return base * (0.5 + 0.5 * polso(fase)); }
/** Torricelli: a che velocità esce da un buco, con un po' di attrito. */
export const velocitaGetto = (p: number) => 0.78 * Math.sqrt((2 * Math.max(0, p) * PA) / RO);
/** Litri al secondo da un buco di raggio `r` metri. */
export const portataGetto = (p: number, r: number) => Math.PI * r * r * velocitaGetto(p) * 0.62 * 1000;
/** Raggio di una pozza spessa due millimetri che contiene `l` litri. */
export const raggioPozza = (l: number) => Math.sqrt(l / 1000 / (Math.PI * 0.002));
/** Una goccia che cade di sbieco lascia una macchia allungata: lunghezza su larghezza. */
export const allunga = (vy: number, v: number) => Math.min(3.2, 1 / Math.max(0.3, Math.abs(vy) / Math.max(0.01, v)));
