// Segno della missione seguita: nel mondo un fascio d'oro con un cristallo che gira e un anello
// che pulsa a terra, frecce luminose davanti ai piedi dell'eroe che indicano la strada,
// e sullo schermo un'etichetta con la distanza che, se l'obiettivo è fuori vista,
// si ferma sul bordo e punta verso di lui.
import * as THREE from 'three';
import { animateBeam, buildBeam } from './beams';

export interface QuestGoal {
  x: number;
  z: number;
  /** pronta da consegnare (verde) o da fare (oro) */
  ready: boolean;
  /** "!" nuova, "★" storia, "◆" altra */
  icon: string;
  title: string;
}

const steadyMat = (color: string, opacity: number) => {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  m.userData.steady = true;
  return m;
};

export class QuestMarker {
  private root = new THREE.Group();
  private beams: Record<'gold' | 'green', THREE.Group>;
  private gem: THREE.Mesh;
  private gemMat: THREE.MeshBasicMaterial;
  private ring: THREE.Mesh;
  private ringMat: THREE.MeshBasicMaterial;
  private chevrons: THREE.Mesh[] = [];
  private chevMat: THREE.MeshBasicMaterial;
  /** `posto`: il centro sullo schermo, così l'HUD non deve misurarlo */
  private pin: HTMLDivElement & { posto?: { x: number; y: number } };
  private pinIcon: HTMLSpanElement;
  private pinDist: HTMLSpanElement;
  private pinArrow: HTMLSpanElement;
  private tmp = new THREE.Vector3();
  private shown = 0;

  constructor(scene: THREE.Scene, overlay: HTMLElement) {
    this.beams = { gold: buildBeam({ color: '#ffd23f', h: 4.5, r: 0.34, tier: 1 }), green: buildBeam({ color: '#7dff9a', h: 4.5, r: 0.34, tier: 1 }) };
    this.root.add(this.beams.gold, this.beams.green);
    this.gemMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false });
    this.gemMat.userData.steady = true;
    this.gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.gemMat);
    const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), steadyMat('#fff3b0', 0.35));
    this.gem.add(glow);
    this.ringMat = steadyMat('#ffd23f', 0.8);
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 32), this.ringMat);
    this.ring.rotation.x = -Math.PI / 2;
    this.root.add(this.gem, this.ring);
    // frecce a terra: due chevron che si accendono uno dopo l'altro verso l'obiettivo
    const shape = new THREE.Shape();
    shape.moveTo(-0.32, -0.16);
    shape.lineTo(0, 0.16);
    shape.lineTo(0.32, -0.16);
    shape.lineTo(0.32, -0.02);
    shape.lineTo(0, 0.3);
    shape.lineTo(-0.32, -0.02);
    shape.closePath();
    const cg = new THREE.ShapeGeometry(shape);
    this.chevMat = steadyMat('#ffd23f', 0.8);
    for (let i = 0; i < 2; i++) {
      const c = new THREE.Mesh(cg, this.chevMat.clone());
      c.rotation.order = 'YXZ';
      c.renderOrder = 2;
      this.chevrons.push(c);
      scene.add(c);
    }
    this.root.visible = false;
    scene.add(this.root);

    this.pinIcon = document.createElement('span');
    this.pinIcon.className = 'qp-icon';
    this.pinDist = document.createElement('span');
    this.pinDist.className = 'qp-dist';
    this.pinArrow = document.createElement('span');
    this.pinArrow.className = 'qp-arrow';
    this.pinArrow.textContent = '▲';
    this.pin = document.createElement('div');
    this.pin.className = 'quest-pin';
    this.pin.hidden = true;
    this.pin.append(this.pinArrow, this.pinIcon, this.pinDist);
    overlay.appendChild(this.pin);
  }

  dispose() {
    this.root.removeFromParent();
    for (const c of this.chevrons) c.removeFromParent();
    this.pin.remove();
  }

  /**
   * Ogni fotogramma. `goal` null nasconde tutto. W, H: misure dello schermo in pixel CSS.
   */
  update(goal: QuestGoal | null, hx: number, hz: number, camera: THREE.Camera, time: number, W: number, H: number) {
    const on = !!goal;
    this.shown += ((on ? 1 : 0) - this.shown) * 0.15;
    if (!goal || this.shown < 0.02) {
      this.root.visible = false;
      for (const c of this.chevrons) c.visible = false;
      if (!this.pin.hidden) this.pin.hidden = true;
      return;
    }
    const col = goal.ready ? '#7dff9a' : '#ffd23f';
    const dx = goal.x - hx;
    const dz = goal.z - hz;
    const dist = Math.hypot(dx, dz);
    // nel mondo: fascio, cristallo che gira e saltella, anello che pulsa
    this.root.visible = dist < 34;
    this.root.position.set(goal.x, 0, goal.z);
    this.beams.gold.visible = !goal.ready;
    this.beams.green.visible = goal.ready;
    animateBeam(goal.ready ? this.beams.green : this.beams.gold, time, camera);
    this.gemMat.color.set(col);
    this.gem.position.y = 2.4 + Math.sin(time * 2.6) * 0.18;
    this.gem.rotation.y = time * 2;
    const k = (time * 0.8) % 1;
    this.ring.scale.setScalar(0.6 + k * 1.6);
    this.ringMat.color.set(col);
    this.ringMat.opacity = 0.85 * (1 - k);
    this.ring.position.y = 0.05;
    // frecce davanti ai piedi, solo se l'obiettivo è ancora lontano
    const face = Math.atan2(dx, dz);
    this.chevrons.forEach((c, i) => {
      const vis = dist > 4.5;
      c.visible = vis;
      if (!vis) return;
      const d = 1.4 + i * 0.8;
      c.position.set(hx + (dx / dist) * d, 0.06, hz + (dz / dist) * d);
      // la punta della freccia (asse +y della forma) va verso l'obiettivo
      c.rotation.set(-Math.PI / 2, face + Math.PI, 0);
      // si accendono a onda, dalla più vicina alla più lontana
      const wave = (Math.sin(time * 6 - i * 1.3) + 1) / 2;
      const m = c.material as THREE.MeshBasicMaterial;
      m.color.set(col);
      m.opacity = (0.25 + wave * 0.6) * this.shown;
      c.scale.setScalar(0.8 + wave * 0.25);
    });
    // sullo schermo: icona e distanza sopra l'obiettivo, o sul bordo con la freccia
    // un obiettivo lontano oltre il piano di fondo della camera veniva proiettato capovolto (la
    // freccia indicava il lato opposto): si proietta un punto nella sua direzione, a distanza visibile
    const far = Math.min(dist, 22) / (dist || 1);
    this.tmp.set(hx + dx * far, 3.2, hz + dz * far).project(camera);
    let sx = (this.tmp.x * 0.5 + 0.5) * W;
    let sy = (-this.tmp.y * 0.5 + 0.5) * H;
    const behind = this.tmp.z > 1;
    if (behind) {
      sx = W - sx;
      sy = H - sy;
    }
    // riquadro sicuro: lontano dai pannelli dell'HUD ai lati e in basso
    const x0 = W * 0.2;
    const x1 = W * 0.8;
    const y0 = H * 0.2;
    const y1 = H * 0.68;
    const inside = !behind && sx > x0 && sx < x1 && sy > y0 && sy < y1;
    let ang = 0;
    if (!inside) {
      const cx = W / 2;
      const cy = (y0 + y1) / 2;
      ang = Math.atan2(sy - cy, sx - cx);
      // si ferma sul bordo del riquadro, lungo la direzione dell'obiettivo
      const tx = (Math.cos(ang) > 0 ? x1 - cx : x0 - cx) / (Math.cos(ang) || 1e-6);
      const ty = (Math.sin(ang) > 0 ? y1 - cy : y0 - cy) / (Math.sin(ang) || 1e-6);
      const t = Math.min(Math.abs(tx), Math.abs(ty));
      sx = cx + Math.cos(ang) * t;
      sy = cy + Math.sin(ang) * t;
    }
    if (this.pin.hidden) this.pin.hidden = false;
    (this.pin.posto ??= { x: 0, y: 0 }).x = sx;
    this.pin.posto.y = sy;
    this.pin.classList.toggle('edge', !inside);
    this.pin.classList.toggle('ready', goal.ready);
    this.pin.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
    this.pin.style.opacity = this.shown.toFixed(2);
    this.pinArrow.style.transform = `rotate(${(ang + Math.PI / 2).toFixed(3)}rad)`;
    if (this.pinIcon.textContent !== goal.icon) this.pinIcon.textContent = goal.icon;
    const m = `${Math.round(dist)} m`;
    if (this.pinDist.textContent !== m) this.pinDist.textContent = m;
    if (this.pin.title !== goal.title) this.pin.title = goal.title;
  }
}
