/** Il temporale: quanto piove, da dove tira il vento, dove sono le pozzanghere. Nessuna grafica: lo usa anche la guida. */
export const METEO = { forte: 0.5, raffica: 1, vx: 1.6, vz: 0.8 };
let t = 0;
/** Il vento gira piano e soffia a raffiche. */
export function soffia(dt: number) { t += dt; const r = 0.5 + 0.5 * Math.sin(t * 0.61 + 2 * Math.sin(t * 0.23)); METEO.raffica = 0.7 + 0.6 * r * r; const v = (1.2 + METEO.forte * 4.2) * METEO.raffica, a = 0.5 + 0.5 * Math.sin(t * 0.07); METEO.vx = Math.cos(a) * v; METEO.vz = Math.sin(a) * v; }
// le stesse funzioni di materia.ts, così la pozza che si vede è quella che si sente nello sterzo
const fr = (x: number) => x - Math.floor(x), liscio = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const caso = (x: number, y: number) => { let a = fr(x * 0.1031), b = fr(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); };
/** Il rumore si ripete ogni 256: così sta in una piccola immagine, che la scheda video legge invece di ricalcolarlo. Qui e nel disegno è lo stesso: le pozze che si vedono sono quelle che si sentono. */
export const seme = (i: number, j: number) => caso(i & 255, j & 255);
const grana = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = seme(i, j), b = seme(i + 1, j), c = seme(i, j + 1), d = seme(i + 1, j + 1); return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g; };
/** Quanta acqua c'è per terra in un punto della strada (d: distanza dal centro), da 0 a 1. */
export function pozza(x: number, z: number, d: number) { const l = Math.abs(d), zona = grana(x * 0.085, z * 0.085) * 0.6 + grana(x * 0.31 + 7, z * 0.31 + 7) * 0.28 + grana(x * 1.1, z * 1.1) * 0.12, q = (METEO.forte - 0.5) * 0.09; return liscio(0.5 - q, 0.66 - q, zona + Math.exp(-((Math.abs(l - 3.4) - 0.85) ** 2) * 5) * 0.07 + liscio(6.2, 7.6, l) * liscio(10, 8.8, l) * 0.16); }
