import R from '@dimforge/rapier3d-compat';
import * as T from 'three';

export { R };
export let mondo: R.World;
export const CASA = 1, MOBILE = 2, PEZZO = 4, IO = 8, NEMICO = 16, BAMBOLA = 32, FORI = 64;
export const strato = (di: number, con: number) => ((di << 16) | con) >>> 0;
export const TUTTO = 0xffff;
export const G = -9.81;

export async function avviaFisica() { await R.init(); }
export function nuovoMondo() {
  mondo?.free();
  mondo = new R.World({ x: 0, y: G, z: 0 });
  mondo.numSolverIterations = 8;
}
/** Passo legato al tempo del gioco: al rallentatore i passi si accorciano e il moto resta liscio. */
export function passo(dt: number) {
  if (dt <= 0) return;
  const n = Math.min(4, Math.ceil(dt / (1 / 60) - 0.05)) || 1;
  mondo.timestep = Math.min(dt / n, 1 / 40);
  for (let i = 0; i < n; i++) mondo.step();
}
export const v3 = (v: { x: number; y: number; z: number }, o = new T.Vector3()) => o.set(v.x, v.y, v.z);
export const q4 = (q: { x: number; y: number; z: number; w: number }, o = new T.Quaternion()) => o.set(q.x, q.y, q.z, q.w);
