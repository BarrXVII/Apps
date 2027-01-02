/** La forma del tabellone: numeri puri, così i test controllano che niente si sovrapponga. x = destra, z = verso chi gioca. */
import { CASELLE, MONTE, RIUNIONE } from './dati';
/** raggio del piatto; metà larghezza e altezza dell'anello; raggio degli angoli */
export const PIATTO = 0.95, AX = 6.55, AZ = 11.2, ANG = 3.1;
const PERIM = 4 * (AX + AZ) - 8 * ANG + 2 * Math.PI * ANG;
/** punto sull'anello arrotondato (o su uno parallelo, `f` più in fuori) a distanza s, dall'angolo in alto a sinistra in senso orario */
export function anello(s: number, f = 0) {
  s = ((s % PERIM) + PERIM) % PERIM; const q = Math.PI / 2 * ANG, lx = 2 * (AX - ANG), lz = 2 * (AZ - ANG), lati: [number, number, number, number, number][] = [[lx, -AX + ANG, -AZ, 1, 0], [lz, AX, -AZ + ANG, 0, 1], [lx, AX - ANG, AZ, -1, 0], [lz, -AX, AZ - ANG, 0, -1]], ang: [number, number][] = [[AX - ANG, -AZ + ANG], [AX - ANG, AZ - ANG], [-AX + ANG, AZ - ANG], [-AX + ANG, -AZ + ANG]];
  for (let i = 0; i < 4; i++) { const [l, x, z, dx, dz] = lati[i]; if (s < l) return { x: x + dx * s + dz * f, z: z + dz * s - dx * f, nx: dz, nz: -dx }; s -= l; if (s < q) { const a = -Math.PI / 2 + i * Math.PI / 2 + s / ANG, nx = Math.cos(a), nz = Math.sin(a); return { x: ang[i][0] + nx * (ANG + f), z: ang[i][1] + nz * (ANG + f), nx, nz }; } s -= q; }
  return { x: 0, z: 0, nx: 0, nz: 0 };
}
export interface Posto { x: number; z: number; nx: number; nz: number }
const FUORI = CASELLE.map((_, i) => i).filter((i) => i < MONTE || i >= RIUNIONE), PASSO = PERIM / FUORI.length;
export const POSTO: Posto[] = CASELLE.map(() => ({ x: 0, z: 0, nx: 0, nz: 0 }));
FUORI.forEach((c, k) => { POSTO[c] = anello((k - 0.5) * PASSO); });
/** la scorciatoia della Majella taglia dentro l'anello, sopra la costa */
([[3.5, 7.7], [0, 7.35], [-3.5, 7.7]] as [number, number][]).forEach(([x, z], i) => { POSTO[MONTE + i] = { x, z, nx: 0, nz: -1 }; });
export const LATO = { x: AX + PIATTO + 1.15, z: AZ + PIATTO + 1.15 };
/** la costruzione e la bandiera stanno fuori dal piatto: verso la cornice, o verso il centro per la Majella */
export const edificio = (i: number) => { const p = POSTO[i]; return { x: p.x + p.nx * 1.6, z: p.z + p.nz * 1.6 }; };
/** posti delle pedine sulla parte alta del piatto: nome e prezzo restano scoperti. Più pedine, più piccole */
export const POSTI: Record<number, { s: number; p: [number, number][] }> = { 1: { s: 1.3, p: [[0, -0.3]] }, 2: { s: 1.08, p: [[-0.42, -0.26], [0.42, -0.26]] }, 3: { s: 0.8, p: [[-0.53, -0.1], [0, -0.56], [0.53, -0.1]] }, 4: { s: 0.68, p: [[-0.64, -0.06], [-0.26, -0.58], [0.26, -0.58], [0.64, -0.06]] } };
export const INGOMBRO = { pedina: 0.36, edificio: 0.42 };
/** il centro libero: scritta, illustrazione, mazzi */
export const SCRITTA = { x0: -4.9, x1: 4.9, z0: -6.3, z1: -1.3 }, MAZZO = { x: -3.3, z: 3.3 }, CONCA = { x: 3.3, z: 3.3 };
