// Vibrazioni: corte e diverse fra loro, così la mano capisce che cosa è successo senza guardare.
export type Tocco = 'presa' | 'campo' | 'giu' | 'ordine' | 'bersaglio' | 'no' | 'leggero' | 'medio' | 'pesante' | 'botta' | 'ferita' | 'ponte' | 'carica' | 'suprema' | 'difesa' | 'persa' | 'vinto' | 'sconfitto';
/** forma in millisecondi (vibra, pausa, vibra…) e importanza: una piccola non taglia mai una grande */
const FORME: Record<Tocco, [number[], number]> = {
  presa: [[8], 1], campo: [[5], 1], giu: [[12], 2], ordine: [[9], 1], bersaglio: [[9, 35, 14], 2], no: [[16, 45, 16], 2],
  leggero: [[10], 2], medio: [[18], 2], pesante: [[34], 3], botta: [[9], 0], ferita: [[16, 40, 10], 2], ponte: [[14, 30, 14, 30, 26], 3],
  carica: [[10, 55, 10, 55, 18], 2], suprema: [[70, 40, 28], 5], difesa: [[45, 45, 25], 4], persa: [[60], 4], vinto: [[30, 60, 30, 60, 90], 6], sconfitto: [[110], 6],
};
let accesa = true, fine = 0, peso = 0, prossima = 0, leva: HTMLLabelElement | undefined;
/** sugli iPhone la vibrazione del sito non esiste: un interruttore nascosto dà un colpetto, ma solo mentre il dito tocca */
function colpettoIphone() {
  if (!leva) { leva = document.createElement('label'); leva.ariaHidden = 'true'; leva.style.cssText = 'position:fixed;left:-99px;top:0;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.tabIndex = -1; i.setAttribute('switch', ''); leva.append(i); document.body.append(leva); }
  leva.click();
}
export function accendiVibra(si: boolean) { accesa = si; if (!si) navigator.vibrate?.(0); }
export function vibra(q: Tocco) {
  if (!accesa) return; const ora = performance.now(), [forma, p] = FORME[q];
  if (ora < fine && p <= peso) return; if (p === 0) { if (ora < prossima) return; prossima = ora + 260; }
  fine = ora + forma.reduce((a, b) => a + b, 0) + 25; peso = p;
  try { if (typeof (navigator as { vibrate?: unknown }).vibrate === 'function') navigator.vibrate(forma); else if (navigator.userActivation?.isActive !== false && p < 3 && p > 0) colpettoIphone(); } catch { /* bloccata: si gioca lo stesso */ }
}
