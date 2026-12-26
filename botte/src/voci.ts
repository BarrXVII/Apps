/** Le voci dei paesani: parla il telefono, con la sua voce italiana. Se non ce l'ha, restano i versi. */
import { muto } from './audio';
export const voci = { accese: true };
let lista: SpeechSynthesisVoice[] = [], libera = 0;
const S = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
const cerca = () => { try { lista = (S?.getVoices() ?? []).filter((v) => /^it/i.test(v.lang)); } catch { lista = []; } };
if (S) { cerca(); try { S.addEventListener('voiceschanged', cerca); } catch { /* vecchi telefoni */ } }
const uno = (l: string[]) => l[(Math.random() * l.length) | 0];
/** Ognuno ha sempre lo stesso tono: si ricava dal nome. */
export const tonoDi = (nome: string) => { let h = 7; for (const c of nome) h = (h * 31 + c.charCodeAt(0)) % 997; return 0.55 + (h % 90) / 100; };
/** `forza` da 0 a 1: chi urla copre chi borbotta. */
export function di(testo: string, tono = 1, forza = 0.5, svelto = 1.1) {
  if (!S || !voci.accese || muto || !lista.length) return; const ora = performance.now(); if (ora < libera && forza < 0.8) return;
  try { if (ora < libera) S.cancel(); const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; u.voice = lista[Math.floor(tono * 7) % lista.length]; u.pitch = Math.min(2, Math.max(0.1, tono)); u.rate = svelto; u.volume = Math.min(1, 0.45 + forza * 0.55); S.speak(u); libera = ora + 500 + testo.length * 65; } catch { /* niente voce */ }
}
export function taci() { try { S?.cancel(); } catch { /* idem */ } libera = 0; }
export const INSULTI = ['Vieni qua, cretino!', 'Ti spacco la faccia!', 'Sei morto!', 'Bastardo!', 'Adesso le prendi!', 'Pezzo di fango!', 'Non scappare, vigliacco!', 'Ti faccio ingoiare i denti!', 'Chi ti credi di essere?', 'Buffone!'];
const MALE = ['Ahia!', 'Aah!', 'Il naso!', 'Maledetto!', 'Bastardo!', 'Ah, la schiena!'], FINE = ['Aaaah!', 'Mamma mia...', 'No, no, no!', 'Basta!'], GAMBA = ['La gamba!', 'Il mio ginocchio!'], VIA = ['Aiuto!', 'Aiuto, è impazzito!', 'Chiamate il Maresciallo!'], AMICI = ['Ci penso io!', 'Lascia stare il mio amico!', 'Dagliele!', 'Questo è mio!'];
const FERMO = ['Fermo lì!', 'In nome della legge!', 'Mani in alto!', 'Sei in arresto!'];
export const grida = { insulto: (t: number) => di(uno(INSULTI), t, 0.7, 1.2), male: (t: number) => di(uno(MALE), t * 1.15, 0.6, 1.3), gamba: (t: number) => di(uno(GAMBA), t * 1.2, 0.7, 1.2), fine: (t: number) => di(uno(FINE), t * 0.9, 0.9, 0.95), aiuto: (t: number) => di(uno(VIA), t * 1.3, 0.6, 1.3), amico: (t: number) => di(uno(AMICI), t, 0.7, 1.15), legge: (t: number) => di(uno(FERMO), t, 0.8, 1.1) };
