import type { InstancedMesh } from 'three';

/**
 * Manda alla scheda grafica solo le istanze che si vedono (`count`), non tutto il deposito. Le particelle
 * hanno posto per mille ma di solito sono poche decine: erano 150 KB riscritti a ogni fotogramma.
 */
export function spedisciIstanze(m: InstancedMesh) {
  const n = m.count;
  if (!n) return;
  for (const a of [m.instanceMatrix, m.instanceColor]) {
    if (!a) continue;
    a.clearUpdateRanges();
    a.addUpdateRange(0, n * a.itemSize);
    a.needsUpdate = true;
  }
}
