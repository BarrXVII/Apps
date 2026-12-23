// Un'arma nuova: Barrù la alza con due mani e la guarda, e accanto c'è scritto che cos'è.
import * as THREE from 'three';
import { RARITY_LABEL } from '../game/heroes';
import { weaponPerks, type ArmaDef } from '../game/weapons';
import { buildWeapon } from '../render/models';
import type { Scena } from './regia';

const COL: Record<string, string> = { comune: '#e8dcc0', rara: '#7fc4ff', epica: '#d29bff', leggendaria: '#ffcf5a' };
/** L'arma di traverso, centrata, della misura giusta per stare fra le mani. */
export function armaInMostra(a: ArmaDef): THREE.Object3D {
  const { obj } = buildWeapon(a), dentro = new THREE.Group(), g = new THREE.Group();
  dentro.add(obj);
  const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  obj.position.sub(c);
  dentro.rotation.z = Math.PI / 2 - 0.12;
  dentro.scale.setScalar(Math.min(1.15, 1.25 / Math.max(s.x, s.y, s.z)));
  g.add(dentro);
  return g;
}
export function trovata(a: ArmaDef, inMano: boolean): Scena {
  return {
    id: 'trovata', bande: true, fine: 'dovera',
    inq: [
      { id: 'mostra', vista: 'terza', dur: 5.6, posa: 'mostra-pesce', curva: 'esce', fov: [54, 44], cam: [{ di: 'eroe', p: [1.5, 0.9, 2.5] }, { di: 'eroe', p: [0.75, 1.3, 2.5] }], mira: [{ di: 'eroe', p: [-0.6, 1.0, 0] }, { di: 'eroe', p: [-0.8, 1.12, 0] }], colpi: [[0.1, 'arrivo'], [0.7, 'festa']],
        scheda: { sopra: `Arma ${RARITY_LABEL[a.rarity].toLowerCase()}`, nome: a.name, misura: weaponPerks(a).slice(0, 2).join(' · '), testo: a.lore, sotto: inMano ? 'Adesso è la tua arma' : 'La trovi nel Taccuino, fra le Armi', colore: COL[a.rarity] } },
      { id: 'rientra', vista: 'prima', dur: 0.8, modo: 'continuo', posa: 'arma', sguardo: { yaw: [0, 0], pitch: [0, 0] } },
    ],
  };
}
