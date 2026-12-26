/** L'ingombro vero dei mobili, a pezzi: sotto un tavolo i proiettili passano. Misure dal centro del modello, base a terra. */
import type { Materia } from './pianta';
type P = [number, number, number, number, number, number, Materia?];
export const INGOMBRI: Record<string, P[]> = {
  divano: [[-1.09, 0.1, -0.45, 1.09, 0.42, 0.45, 'stoffa'], [-1.09, 0.42, -0.45, 1.09, 0.78, -0.2, 'stoffa'], [-1.09, 0.42, -0.2, -0.88, 0.7, 0.45, 'stoffa'], [0.88, 0.42, -0.2, 1.09, 0.7, 0.45, 'stoffa']],
  letto: [[-0.85, 0.12, -1.1, 0.85, 0.52, 1.02, 'stoffa'], [-0.88, 0.1, -1.19, 0.88, 1.05, -1.1, 'legno']],
  scrivania: [[-0.12, 0.62, -0.9, 0.6, 0.7, 0.9, 'legno'], [-0.6, 0.35, -0.25, -0.2, 0.42, 0.2, 'legno']],
  doccia: [[-0.97, 0, -0.56, -0.2, 0.92, 0.08, 'metallo'], [0.88, 0.05, -0.56, 0.97, 2.1, 0.45, 'vetro'], [-0.2, 0, -0.56, 0.97, 0.12, 0.45, 'ceramica']],
  frigo: [[-0.42, 0, -0.44, 0.42, 2.01, 0.38, 'metallo']], lavatrice: [[-0.37, 0, -0.38, 0.37, 0.82, 0.33, 'metallo']], cucina: [[-0.8, 0, -0.3, 0.8, 0.93, 0.25, 'legno']],
  armadio: [[-0.92, 0, -0.27, 0.92, 2.22, 0.28, 'legno']], tavolo: [[-0.62, 0.66, -0.98, 0.62, 0.735, 0.98, 'legno'], [-0.2, 0, -0.55, 0.2, 0.66, 0.55, 'legno'], [-0.85, 0.2, -0.75, -0.5, 0.45, -0.25, 'stoffa'], [-0.85, 0.2, 0.2, -0.5, 0.45, 0.72, 'stoffa'], [0.5, 0.2, -0.75, 0.85, 0.45, -0.25, 'stoffa'], [0.5, 0.2, 0.2, 0.85, 0.45, 0.72, 'stoffa']],
  lampada: [[-0.03, 0, -0.03, 0.03, 1.35, 0.03, 'metallo'], [-0.13, 0, -0.13, 0.13, 0.1, 0.13, 'metallo']], pianta: [[-0.14, 0, -0.14, 0.14, 0.24, 0.14, 'terra']], scatole: [[-0.65, 0, -0.4, 0.65, 0.5, 0.4, 'carta']],
  termo: [[-0.5, 0.12, -0.05, 0.5, 0.7, 0.06, 'metallo']], libreria: [[-0.52, 0, -0.18, 0.52, 1.97, 0.18, 'legno']], water: [[-0.18, 0, -0.3, 0.18, 0.4, 0.3, 'ceramica'], [-0.23, 0.4, -0.3, 0.23, 0.74, -0.1, 'ceramica']], lavabo: [[-0.17, 0.68, -0.23, 0.17, 0.86, 0.23, 'ceramica'], [-0.07, 0, -0.07, 0.07, 0.68, 0.07, 'ceramica']],
  sedia: [[-0.25, 0.4, -0.25, 0.25, 0.5, 0.25, 'stoffa'], [-0.04, 0, -0.04, 0.04, 0.4, 0.04, 'metallo']], comodino: [[-0.24, 0, -0.22, 0.24, 0.53, 0.22, 'legno']], tavolino: [[-0.4, 0.68, -0.4, 0.4, 0.74, 0.4, 'legno']], mobiletv: [[-0.82, 0, -0.22, 0.82, 0.49, 0.22, 'legno']],
  quadroel: [[-0.2, 0.3, -0.1, 0.2, 0.85, 0.1, 'metallo']], tubi: [], caffe: [[-0.15, 0, -0.2, 0.15, 0.45, 0.2, 'metallo']], bollitore: [[-0.1, 0, -0.1, 0.1, 0.24, 0.1, 'metallo']],
};
/** Porta un ingombro nel mondo, con rotazioni anche storte (si prende la scatola che lo contiene). */
export function posa(p: P, x: number, y: number, z: number, g: number) { const c = Math.cos(g), s = Math.sin(g), X = [p[0], p[3]], Z = [p[2], p[5]]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const a of X) for (const b of Z) { const q = a * c + b * s, w = -a * s + b * c; x0 = Math.min(x0, q); x1 = Math.max(x1, q); z0 = Math.min(z0, w); z1 = Math.max(z1, w); } return { x0: x + x0, x1: x + x1, y0: y + p[1], y1: y + p[4], z0: z + z0, z1: z + z1 }; }
