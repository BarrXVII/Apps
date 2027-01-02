/** Ritratti delle pedine per i menu: le stesse figure 3D, fotografate una volta sola. */
import * as T from 'three';
import { PEDINE, type Ambito, type PedinaId } from './dati';
import { costruzione, pedina } from './modelli';
const R: Partial<Record<PedinaId, string>> = {}, K: Record<string, string> = {};
export function fotografa() {
  const t = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: t, alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(160, 160, false); const c = new T.PerspectiveCamera(22, 1, 0.1, 20), s = new T.Scene(), l = new T.DirectionalLight('#fff4e0', 2.6); c.position.set(0.6, 1.15, 3); c.lookAt(0, 0.5, 0); l.position.set(-2, 4, 4); s.add(l, new T.HemisphereLight('#fff', '#b89a7a', 1.7));
  for (const p of PEDINE) { const o = pedina(p.id, '#fff3d6'); o.rotation.y = 0.35; s.add(o); r.render(s, c); R[p.id] = t.toDataURL(); s.remove(o); o.geometry.dispose(); }
  c.position.set(1.2, 1.9, 3.1); c.lookAt(0, 0.42, 0); for (const a of ['monte', 'mare', 'citta', 'valle'] as Ambito[]) for (let l = 1; l < 5; l++) { const o = costruzione(l, a); o.rotation.y = 0.3; s.add(o); r.render(s, c); K[a + l] = t.toDataURL(); s.remove(o); o.geometry.dispose(); } r.dispose(); r.forceContextLoss();
}
export const ritratto = (p: PedinaId) => R[p] ?? '';
export const casetta = (a: Ambito, l: number) => K[a + l] ?? '';
