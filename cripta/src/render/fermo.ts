import type { Object3D } from 'three';

/** Un pezzo del mondo che dondola o cammina: resta fuori dal fermo di `ferma`. */
export function vivo<T extends Object3D>(o: T): T {
  o.userData.vivo = true;
  return o;
}

/**
 * Il mondo è fermo: le sue matrici si calcolano qui, una volta sola. Spegnere `matrixWorldAutoUpdate` sul gruppo
 * non basta: vale solo per il gruppo, e three.js scendeva lo stesso a rifare ognuno degli ottocento pezzi a ogni
 * fotogramma. Restano da aggiornare i pezzi segnati con `vivo` e quelli aggiunti dopo; fiamme, pale del mulino
 * e stendardo della torre si aggiornano a mano, solo da vicino.
 */
export function ferma(group: Object3D) {
  group.updateMatrixWorld(true);
  const n = group.children.length;
  const vivi = group.children.filter((c) => c.userData.vivo);
  group.updateMatrixWorld = (force) => {
    for (const c of vivi) c.updateMatrixWorld(force);
    for (let i = n; i < group.children.length; i++) group.children[i].updateMatrixWorld(force);
  };
}
