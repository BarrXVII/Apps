/**
 * Aspetto dei proiettili dell'attacco base, uno per eroe (vedi game/basicatk.ts):
 * frecce spettrali, giavellotti, quadrelli roventi, frecce di luce, semi di rovo,
 * lame di vento, ingranaggi, schegge di ghiaccio, anime, raggi di stelle, bolle, note.
 * Mai forme piene: luce sfumata, scie, particelle. Skill usate: game-feel, natural-motion.
 */
import * as THREE from 'three';
import type { Projectile } from '../game/combat';
import type { FxParticle } from './skillfx';
import { arcGeometry, arcTex, flareTex, gearTex, glowMat, glowSprite, glowTex, noteTex, puffTex, quadGeo, spireGeo, streakTex } from './fxtex';

const WHITE = new THREE.Color('#ffffff');
const pale = (c: string, k = 0.5) => new THREE.Color(c).lerp(WHITE, k);

/** scia luminosa a croce (piatta e in piedi) che parte dalla testa e sfuma indietro */
function streak(len: number, wd: number, color: THREE.ColorRepresentation, op = 1): THREE.Group {
  const g = new THREE.Group();
  for (const roll of [0, Math.PI / 2]) {
    // il piano steso a terra ha la parte chiara della texture in avanti (+z): la testa sta sull'origine
    const m = new THREE.Mesh(quadGeo(), glowMat(streakTex(), color, op));
    m.rotation.x = -Math.PI / 2;
    m.scale.set(wd, len, 1);
    m.position.z = -len / 2;
    const holder = new THREE.Group();
    holder.rotation.z = roll;
    holder.add(m);
    g.add(holder);
  }
  return g;
}

/** asta e punta della freccia (legno e ferro veri: il resto è luce) */
function arrowBody(len: number, thick: number, wood: string, tip: string, tipLen = 0.14): THREE.Group {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, len, 5), new THREE.MeshStandardMaterial({ color: wood, roughness: 0.8 }));
  shaft.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(thick * 2.6, tipLen, 4), new THREE.MeshStandardMaterial({ color: tip, metalness: 0.6, roughness: 0.35 }));
  head.rotation.x = Math.PI / 2;
  head.position.z = len / 2 + tipLen / 2;
  // impennaggio: tre piume sottili in coda
  const fl = new THREE.MeshStandardMaterial({ color: '#d8d0c0', roughness: 0.9, side: THREE.DoubleSide });
  const fg = new THREE.PlaneGeometry(len * 0.22, thick * 5);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(fg, fl);
    f.rotation.y = Math.PI / 2;
    f.position.set(0, thick * 3.5, -len / 2 + len * 0.13);
    const h = new THREE.Group();
    h.rotation.z = (i / 3) * Math.PI * 2;
    h.add(f);
    g.add(h);
  }
  g.add(shaft, head);
  g.position.z = -len / 2;
  return g;
}

/** Il modello del proiettile. Il gruppo guarda verso +z (la direzione del volo). */
export function buildShot(p: Projectile): THREE.Group {
  const g = new THREE.Group();
  const c = p.color;
  const s = p.r / 0.22;
  const spin = (o: THREE.Sprite, v: number) => {
    o.userData.spin = v;
    return o;
  };
  switch (p.look) {
    case 'spettrale': {
      // freccia d'osso pallido avvolta da un fantasma verde che la segue
      g.add(arrowBody(0.55, 0.018, '#cfd8cc', '#e8fff0'));
      g.add(streak(1.2, 0.26, c, 0.9));
      const tip = glowSprite(glowTex(), c, 0.55, 0.9);
      tip.position.z = 0.1;
      g.add(tip, spin(glowSprite(flareTex(), pale(c, 0.3), 0.45, 0.8), 6));
      break;
    }
    case 'giavellotto': {
      // giavellotto lungo con la punta larga e uno spirito di lupo azzurro attorno al ferro
      g.add(arrowBody(0.95 * Math.max(1, s * 0.7), 0.026, '#7a5a3a', '#d8e4f0', 0.24));
      g.add(streak(1.5 * Math.max(1, s * 0.7), 0.3 * s, c, 0.75));
      const spirit = glowSprite(glowTex(), pale(c, 0.2), 0.7 * s, 0.85);
      spirit.position.z = 0.15;
      const star = spin(glowSprite(flareTex(), '#ffffff', 0.55 * s, 0.7), -5);
      star.position.z = 0.15;
      g.add(spirit, star);
      break;
    }
    case 'quadrello': {
      // dardo corto e tozzo, la punta arroventata lascia una riga di fuoco
      g.add(arrowBody(0.4, 0.03, '#4a3a2a', '#ffb070', 0.16));
      g.add(streak(0.9, 0.2, '#ff8a2a', 0.95));
      g.add(streak(0.5, 0.08, '#fff1c0', 0.9));
      const hot = glowSprite(glowTex(), '#ffb35c', 0.4, 1);
      hot.position.z = 0.14;
      g.add(hot);
      break;
    }
    case 'alba': {
      // freccia fatta solo di luce dorata: un filo bianco al centro e una stella sulla punta
      g.add(streak(1.3, 0.26, c, 1));
      g.add(streak(0.9, 0.09, '#ffffff', 0.9));
      g.add(glowSprite(glowTex(), c, 0.55, 1));
      g.add(spin(glowSprite(flareTex(), '#fff6d0', 0.6, 1), 9));
      break;
    }
    case 'seme': {
      // seme spinoso verde con petali rosa che gli girano attorno
      g.add(glowSprite(glowTex(), '#7fd34e', 0.7 * s, 0.9));
      g.add(spin(glowSprite(flareTex(), '#d8ff9a', 0.7 * s, 1), 4));
      g.add(glowSprite(glowTex(), '#ffffff', 0.16 * s, 1));
      for (let i = 0; i < 3; i++) {
        const pet = glowSprite(glowTex(), i % 2 ? '#ffb3e6' : '#fff1a8', 0.2 * s, 1);
        pet.userData.orbit = { a: (i / 3) * Math.PI * 2, r: 0.24 * s, v: 9 };
        g.add(pet);
      }
      break;
    }
    case 'lama-vento': {
      // mezzaluna di vento che gira su se stessa, filo bianco e alone del colore dell'eroe
      const blade = new THREE.Group();
      const geo = arcGeometry(Math.PI * 1.15, 0.62, 28, -Math.PI * 0.575);
      for (const [col, op, k] of [
        [c, 1, 1],
        ['#ffffff', 0.5, 1.02],
      ] as [string, number, number][]) {
        const m = new THREE.Mesh(geo, glowMat(arcTex(), col, op));
        m.rotation.x = -Math.PI / 2;
        m.scale.setScalar(0.95 * s * k);
        blade.add(m);
      }
      blade.userData.spinY = -14;
      // un po' inclinata verso la camera: si vede la mezzaluna, non una riga
      const tiltB = new THREE.Group();
      tiltB.rotation.x = 0.45;
      tiltB.add(blade);
      g.add(tiltB, glowSprite(glowTex(), pale(c, 0.3), 0.4 * s, 0.5));
      break;
    }
    case 'ingranaggio': {
      // ruota dentata rovente che gira forte, nucleo arancio e vapore
      const gear = spin(glowSprite(gearTex(), '#ffc070', 1.05 * s, 1), 12);
      // il bagliore sta dietro ed è piccolo: i denti della ruota si devono leggere
      g.add(glowSprite(glowTex(), '#ff7a1a', 0.5 * s, 0.55), gear);
      break;
    }
    case 'scheggia': {
      // scheggia di ghiaccio sfaccettata con il gelo che le fuma attorno
      const ice = new THREE.Mesh(spireGeo(0.13 * s, 0.75 * s), new THREE.MeshStandardMaterial({ color: '#dff4ff', emissive: '#5ab4ff', emissiveIntensity: 0.9, flatShading: true, transparent: true, opacity: 0.92 }));
      ice.rotation.x = Math.PI / 2;
      ice.position.z = -0.35 * s;
      ice.userData.roll = 7;
      g.add(ice, glowSprite(glowTex(), '#9fd8ff', 0.75 * s, 0.8), spin(glowSprite(flareTex(), '#ffffff', 0.5 * s, 0.7), 3));
      break;
    }
    case 'anima': {
      // un'anima viola: alone di fumo che ondeggia e due occhi chiari
      g.add(spin(glowSprite(puffTex(), c, 0.75 * s, 0.85), 2.5));
      g.add(glowSprite(glowTex(), c, 0.5 * s, 0.9));
      for (const sx of [-1, 1]) {
        const eye = glowSprite(glowTex(), '#e8ffe0', 0.1 * s, 1);
        eye.position.set(sx * 0.06 * s, 0.04 * s, 0.1);
        g.add(eye);
      }
      g.add(streak(0.5 * s, 0.28 * s, c, 0.3));
      break;
    }
    case 'raggio': {
      // raggio di polvere di stelle: testa a stella e una coda lunga di bagliori
      g.add(streak(2.4, 0.34, c, 0.9));
      g.add(streak(1.6, 0.1, '#ffffff', 0.9));
      for (let i = 0; i < 4; i++) {
        const b = glowSprite(glowTex(), i ? c : '#ffffff', 0.5 - i * 0.09, 0.9 - i * 0.15);
        b.position.z = -i * 0.35;
        g.add(b);
      }
      g.add(spin(glowSprite(flareTex(), '#ffffff', 0.7, 1), 10));
      break;
    }
    case 'goccia': {
      // bolla d'acqua che pulsa, con un riflesso chiaro in alto
      const bub = glowSprite(glowTex(), c, 0.7 * s, 0.9);
      bub.userData.pulse = 14;
      const hl = glowSprite(glowTex(), '#ffffff', 0.16 * s, 1);
      hl.position.set(-0.07 * s, 0.08 * s, 0.05);
      g.add(bub, glowSprite(glowTex(), pale(c, 0.6), 0.32 * s, 0.9), hl);
      break;
    }
    case 'nota': {
      // nota musicale che ondeggia, con un alone caldo
      const k = p.id % 2;
      const n = glowSprite(noteTex(k), pale(c, 0.15), 0.95 * s, 1);
      n.userData.bob = 1;
      g.add(glowSprite(glowTex(), c, 0.45 * s, 0.45), n);
      break;
    }
    case 'astro': {
      // stella a quattro punte che gira, una seconda al contrario e un alone ampio
      g.add(glowSprite(glowTex(), c, p.r * 6, 0.9));
      g.add(spin(glowSprite(flareTex(), c, p.r * 8, 1), 7));
      g.add(spin(glowSprite(flareTex(), '#ffffff', p.r * 5, 0.8), -11));
      g.add(glowSprite(glowTex(), '#ffffff', p.r * 2.2, 1));
      break;
    }
    case 'sabbia': {
      // onda di sabbia bassa che corre sul terreno: arco sfrangiato e sbuffi dorati
      const geo = arcGeometry(Math.PI * 0.9, 0.55, 24, -Math.PI * 0.45);
      const front = new THREE.Mesh(geo, glowMat(arcTex(), '#ffcf7a', 0.9));
      front.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
      front.scale.setScalar(0.9 * s);
      front.position.y = -0.55;
      g.add(front);
      for (let i = 0; i < 3; i++) {
        const puff = spin(glowSprite(puffTex(), i ? '#e8b060' : '#fff1c0', 0.7 * s, 0.6), (i - 1) * 4);
        puff.position.set((i - 1) * 0.3 * s, -0.45, -0.1);
        g.add(puff);
      }
      break;
    }
    default: {
      // globo di energia: nucleo bianco, alone del suo colore e una stella che ruota
      g.add(glowSprite(glowTex(), c, p.r * 6, 1));
      g.add(spin(glowSprite(flareTex(), c, p.r * 7, 0.9), 8));
      g.add(glowSprite(glowTex(), '#ffffff', p.r * 2.6, 1));
    }
  }
  g.userData.t = 0;
  return g;
}

/** Anima il proiettile (giri, petali in orbita, onde) e lascia la sua scia. */
export function animateShot(p: Projectile, o: THREE.Object3D, dt: number, emit: (q: FxParticle) => void) {
  const t = (o.userData.t = (o.userData.t as number) + dt);
  o.traverse((ch) => {
    if (ch === o) return;
    const u = ch.userData;
    if (u.spin) (ch as THREE.Sprite).material.rotation += u.spin * dt;
    if (u.spinY) ch.rotation.y += u.spinY * dt;
    if (u.roll) ch.rotation.z += u.roll * dt;
    if (u.orbit) {
      const ob = u.orbit as { a: number; r: number; v: number };
      ch.position.set(Math.cos(ob.a + t * ob.v) * ob.r, Math.sin(ob.a + t * ob.v) * ob.r * 0.7, 0);
    }
    if (u.pulse) {
      u.base ??= ch.scale.x;
      ch.scale.setScalar(u.base * (1 + Math.sin(t * u.pulse) * 0.12));
    }
    if (u.bob) ch.position.y = Math.sin(t * 10 + p.id) * 0.08;
  });
  // ondeggia di lato lungo il volo (solo aspetto: il colpo resta sulla sua linea)
  if (p.wave) {
    const l = Math.hypot(p.vx, p.vz) || 1;
    const k = Math.sin(t * 13 + (p.id % 2) * Math.PI) * p.wave;
    o.position.x += (p.vz / l) * k;
    o.position.z += (-p.vx / l) * k;
  }
  const l = Math.hypot(p.vx, p.vz) || 1;
  const bx = -p.vx / l;
  const bz = -p.vz / l;
  const x = o.position.x;
  const y = o.position.y;
  const z = o.position.z;
  const rnd = (k: number) => (Math.random() - 0.5) * k;
  const col = (c: THREE.ColorRepresentation) => (c instanceof THREE.Color ? c : new THREE.Color(c));
  const P = (q: Partial<FxParticle> & { color: THREE.Color }) => emit({ x, y, z, vx: 0, vy: 0, vz: 0, life: 0, max: 0.3, size: 0.06, g: 0, ...q });
  const base = col(p.color);
  switch (p.look) {
    case 'spettrale':
      if (Math.random() < 0.8) P({ x: x + bx * 0.3, vx: rnd(0.6), vy: 0.4 + Math.random() * 0.4, vz: rnd(0.6), max: 0.45, size: 0.07 + Math.random() * 0.05, color: Math.random() < 0.3 ? WHITE : base, g: -0.6 });
      break;
    case 'giavellotto':
      if (Math.random() < 0.6) P({ x: x + bx * 0.5, z: z + bz * 0.5, vx: bx * 1.5 + rnd(0.8), vy: rnd(0.6), vz: bz * 1.5 + rnd(0.8), max: 0.3, size: 0.05, color: pale(p.color, 0.4) });
      break;
    case 'quadrello':
      if (Math.random() < 0.7) P({ vx: rnd(2), vy: 0.5 + Math.random(), vz: rnd(2), max: 0.3, size: 0.03, color: col(Math.random() < 0.5 ? '#ffd166' : '#ff7a1a'), g: 8 });
      break;
    case 'alba':
      P({ vx: rnd(0.5), vy: rnd(0.5), vz: rnd(0.5), max: 0.35, size: 0.05 + Math.random() * 0.03, color: Math.random() < 0.35 ? WHITE : base });
      break;
    case 'seme':
      if (Math.random() < 0.55) P({ vx: rnd(1.2), vy: 0.6, vz: rnd(1.2), max: 0.8, size: 0.05 + Math.random() * 0.03, color: col(['#ffb3e6', '#7fd34e', '#fff1a8'][Math.floor(Math.random() * 3)]), g: 2.2 });
      break;
    case 'lama-vento':
      if (Math.random() < 0.8) {
        const sx = -bz;
        const sz = bx;
        const side = Math.random() < 0.5 ? -1 : 1;
        P({ x: x + sx * side * 0.3, z: z + sz * side * 0.3, vx: sx * side * 1.8 + bx, vy: rnd(0.5), vz: sz * side * 1.8 + bz, max: 0.3, size: 0.05, color: Math.random() < 0.5 ? WHITE : base });
      }
      break;
    case 'ingranaggio':
      if (Math.random() < 0.8) P({ vx: rnd(3), vy: 1 + Math.random() * 1.5, vz: rnd(3), max: 0.35, size: 0.03, color: col(Math.random() < 0.5 ? '#ffd166' : '#ff8a2a'), g: 9 });
      if (Math.random() < 0.25) P({ vx: rnd(0.4), vy: 0.6, vz: rnd(0.4), max: 0.6, size: 0.12, color: col('#8a8f98'), g: -0.4 });
      break;
    case 'scheggia':
      if (Math.random() < 0.7) P({ x: x + bx * 0.3, z: z + bz * 0.3, vx: rnd(1), vy: rnd(0.4), vz: rnd(1), max: 0.6, size: 0.04 + Math.random() * 0.03, color: col(Math.random() < 0.5 ? '#ffffff' : '#bde0fe'), g: 1.5 });
      break;
    case 'anima':
      if (Math.random() < 0.7) P({ vx: rnd(0.5), vy: 0.6 + Math.random() * 0.5, vz: rnd(0.5), max: 0.55, size: 0.08 + Math.random() * 0.06, color: Math.random() < 0.25 ? col('#9cff8a') : base, g: -0.8 });
      break;
    case 'raggio':
      for (let i = 0; i < 2; i++) P({ x: x + bx * Math.random() * 1.5 + rnd(0.2), z: z + bz * Math.random() * 1.5 + rnd(0.2), y: y + rnd(0.2), max: 0.45, size: 0.03 + Math.random() * 0.04, color: Math.random() < 0.5 ? WHITE : base });
      break;
    case 'goccia':
      if (Math.random() < 0.6) P({ vx: rnd(1), vy: 0.8 + Math.random(), vz: rnd(1), max: 0.4, size: 0.04, color: Math.random() < 0.4 ? WHITE : base, g: 9 });
      break;
    case 'nota':
      if (Math.random() < 0.5) P({ vx: rnd(0.6), vy: 0.6, vz: rnd(0.6), max: 0.5, size: 0.05, color: base, g: -0.3 });
      break;
    case 'astro':
      if (Math.random() < 0.8) P({ x: x + rnd(0.25), y: y + rnd(0.25), z: z + rnd(0.25), max: 0.5, size: 0.03 + Math.random() * 0.05, color: Math.random() < 0.4 ? WHITE : base });
      break;
    case 'sabbia':
      for (let i = 0; i < 2; i++) P({ x: x + rnd(0.8), y: 0.15, z: z + rnd(0.8), vx: rnd(1.5) - bx, vy: 0.6 + Math.random() * 1.2, vz: rnd(1.5) - bz, max: 0.5, size: 0.05 + Math.random() * 0.04, color: col(Math.random() < 0.5 ? '#e8b060' : '#ffe0a0'), g: 3 });
      break;
    default:
      if (Math.random() < 0.9) P({ x: x + bx * 0.1, z: z + bz * 0.1, vx: bx * 0.5, vz: bz * 0.5, max: 0.3, size: 0.08, color: base });
  }
}
