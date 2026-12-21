import * as THREE from 'three';
import { PAL, PixTex, toonOwn } from './toon';
import { limb, pillow, headGeo, torsoGeo, helmetGeo, bootGeo, handGeo } from './organic';
import { mulberry32 } from '../core/util';

/**
 * Personaggi chibi 3D: un pezzo per ogni parte del corpo (anche, cosce, stinchi, busto,
 * testa, spalle, gomiti), animati a codice. Testa grande (~1/3 dell'altezza), corpo corto
 * e tozzo, gambe corte e larghe. Avanti = +Z locale.
 */
export type ChibiKind = 'survivor' | 'zombie';
export interface ChibiOpts {
  kind: ChibiKind;
  seed?: number;
  shirt?: string;
  pants?: string;
  vest?: string;
  helmet?: string | null;
}

const HIP = 0.84, THIGH = 0.42, SHIN = 0.34;
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => { const c = 1.7; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const bounceOut = (t: number) => {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; }
  if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; }
  t -= 2.625 / 2.75; return 7.5625 * t * t + 0.984375;
};

/** molla smorzata 1D integrata a passo fisso (stabile anche se gli fps calano) */
class Spring {
  x = 0; v = 0; target = 0; acc = 0;
  constructor(public k = 120, public c = 10) {}
  step(dt: number) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= 1 / 120) { const a = -this.k * (this.x - this.target) - this.c * this.v; this.v += a / 120; this.x += this.v / 120; this.acc -= 1 / 120; }
    return this.x;
  }
}

function faceTex(kind: ChibiKind, r: () => number): THREE.CanvasTexture {
  const p = new PixTex(16, 16, Math.floor(r() * 1e6));
  if (kind === 'survivor') {
    p.fill(PAL.skin); p.speckle([PAL.skinD], 6);
    p.fill(PAL.skinD, 0, 0, 16, 2);                        // ombra del casco sulla fronte
    p.fill(PAL.black, 4, 7, 2, 2); p.fill(PAL.black, 10, 7, 2, 2);
    p.px(4, 7, '#f0e8d8'); p.px(10, 7, '#f0e8d8');          // riflesso negli occhi
    p.fill(PAL.skinD, 3, 6, 4, 1); p.fill(PAL.skinD, 9, 6, 4, 1); // sopracciglia aggrottate
    p.fill('#7a3a2a', 6, 12, 4, 1); p.px(9, 11, '#7a3a2a');      // bocca decisa
    p.px(8, 10, PAL.skinD);
  } else {
    p.fill(PAL.zskin); p.speckle([PAL.zskinD, PAL.zskinL], 14);
    // occhi gialli squadrati con pupilla nera, uno più piccolo dell'altro
    const big = r() < 0.5;
    const eye = (x: number, y: number, s: number) => {
      p.fill(PAL.black, x - 1, y - 1, s + 2, s + 2); p.fill(PAL.eye, x, y, s, s);
      const ps = s >= 5 ? 2 : 1; p.fill(PAL.black, x + Math.floor((s - ps) / 2) + 1, y + Math.floor((s - ps) / 2), ps, ps);
    };
    eye(big ? 2 : 3, 4, big ? 5 : 4); eye(big ? 10 : 9, 5, big ? 4 : 5);
    // bocca aperta rossa e scura con denti
    p.fill(PAL.black, 4, 10, 8, 5); p.fill(PAL.mouthR, 5, 11, 6, 3); p.fill(PAL.mouth, 6, 12, 4, 2);
    p.px(6, 11, '#efe3b6'); p.px(9, 11, '#efe3b6'); p.px(7, 13, '#efe3b6');
    // sangue che cola
    p.px(10, 15, PAL.blood); p.px(5, 15, PAL.bloodD); if (r() < 0.6) p.fill(PAL.blood, 12, 2, 2, 2);
  }
  return p.tex();
}

function torsoTex(o: ChibiOpts, r: () => number): THREE.CanvasTexture {
  const p = new PixTex(16, 16, Math.floor(r() * 1e6));
  if (o.kind === 'survivor') {
    const v = o.vest ?? PAL.oliveD;
    p.fill(v); p.speckle([PAL.olive, '#3e4626'], 14);
    // giubbotto tattico: tasche, cinghie, toppa
    for (const x of [1, 6, 11]) { p.fill('#3a4226', x, 7, 4, 4); p.fill(PAL.olive, x, 7, 4, 1); p.px(x + 1, 8, PAL.metal); }
    p.fill('#2e3420', 0, 12, 16, 1);
    p.fill('#2e3420', 3, 0, 2, 7); p.fill('#2e3420', 11, 0, 2, 7);   // spallacci
    p.fill('#8a3a2a', 7, 2, 3, 2); p.px(8, 2, '#c8b060');            // toppa
    p.fill(PAL.olive, 6, 0, 4, 2);                                   // colletto
  } else {
    const s = o.shirt ?? '#5a6a7a';
    p.fill(s); p.speckle(['#00000033'], 0);
    const d = shade(s, -0.25);
    p.speckle([d], 18);
    // strappi con la pelle sotto e macchie di sangue
    for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 12), y = 4 + Math.floor(r() * 9); p.fill(PAL.black, x, y, 3, 2); p.fill(PAL.zskinD, x + 1, y, 1, 1); }
    for (let i = 0; i < 4; i++) p.fill(r() < 0.5 ? PAL.blood : PAL.bloodD, Math.floor(r() * 14), Math.floor(r() * 14), 2, 1 + Math.floor(r() * 3));
    p.fill(d, 5, 0, 6, 2); p.fill(PAL.zskinD, 6, 0, 4, 2);          // scollo
  }
  return p.tex();
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16); const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (k < 0 ? c * k : (255 - c) * k))));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('');
}

export class Chibi {
  readonly root = new THREE.Group();     // posizione a terra e rotazione verso cui guarda
  readonly body = new THREE.Group();     // dondolio, inclinazione, squash & stretch
  readonly torso = new THREE.Group();
  readonly head = new THREE.Group();
  readonly shL = new THREE.Group(); readonly shR = new THREE.Group();
  readonly elL = new THREE.Group(); readonly elR = new THREE.Group();
  readonly hipL = new THREE.Group(); readonly hipR = new THREE.Group();
  readonly knL = new THREE.Group(); readonly knR = new THREE.Group();
  readonly handR = new THREE.Group();
  weapon: THREE.Group | null = null;
  readonly kind: ChibiKind;
  private mats: THREE.MeshToonMaterial[] = [];

  // stato dell'animazione
  dist = 0;                 // distanza percorsa: lega i passi al terreno
  private walkW = 0;
  private t = Math.random() * 10;
  private attackT = -1; private attackDur = 0.6; private onStrike: (() => void) | null = null; private struck = false;
  private hitT = -1;
  deadT = -1;
  private armLag = new Spring(90, 7); private headLag = new Spring(140, 6); private weapLag = new Spring(160, 14);
  private knock = new Spring(160, 18); private tilt = new Spring(140, 12);
  private lastYaw = 0;
  readonly stride: number;
  private limp: number;

  constructor(o: ChibiOpts) {
    this.kind = o.kind;
    const r = mulberry32(o.seed ?? 1);
    const zb = o.kind === 'zombie';
    this.stride = zb ? 1.05 : 1.45;
    this.limp = zb ? 0.15 + r() * 0.2 : 0;
    const M = (c: string, map?: THREE.Texture) => { const m = toonOwn(c, map); this.mats.push(m); return m; };
    const skin = zb ? PAL.zskin : PAL.skin;
    const pants = o.pants ?? (zb ? ['#3a3a42', '#2e3a4e', '#4a3e2e', '#5a5040'][Math.floor(r() * 4)] : PAL.khaki);
    const shirt = o.shirt ?? (zb ? ['#5a6a7a', '#7a4a3a', '#4a6a4a', '#8a7a5a', '#6a5a7a', '#c8c0b0'][Math.floor(r() * 6)] : PAL.olive);
    const hair = zb ? ['#2a2420', '#4a3a28', '#5a5a52'][Math.floor(r() * 3)] : '#3a2a1e';

    this.root.add(this.body);
    this.body.position.y = HIP;

    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
    const ball = (rad: number, m: THREE.Material, y = 0, x = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
      const o = mesh(new THREE.SphereGeometry(rad, 12, 9), m, x, y, z); o.scale.set(sx, sy, sz); return o;
    };
    const ring = (rad: number, tube: number, m: THREE.Material, y: number, sz = 1) => {
      const o = mesh(new THREE.TorusGeometry(rad, tube, 6, 22), m, 0, y, 0); o.rotation.x = Math.PI / 2; o.scale.set(1, sz, 1); return o;
    };
    const thin = r() * 0.12 - 0.04; // corporatura: alcuni più magri, altri più robusti

    // gambe: anca -> coscia (muscolo in alto, ginocchio stretto) -> stinco con polpaccio -> scarpone
    const legMat = M(pants), bootMat = M(PAL.boot), soleM = M('#1e1a16'), padMat = M('#2e3420');
    for (const [hip, kn, sx] of [[this.hipL, this.knL, 1], [this.hipR, this.knR, -1]] as const) {
      hip.position.set(0.15 * sx, 0, 0);
      hip.add(mesh(limb(THIGH, [0.16, 0.15, 0.13, 0.11], { sz: 0.95, front: [0.03, 0.35, 0.3], folds: 0.035, seed: sx * 3 }), legMat, 0, 0.04));
      kn.position.y = -THIGH; hip.add(kn);
      const bare = zb && sx < 0 && r() < 0.6;
      kn.add(mesh(limb(SHIN, bare ? [0.085, 0.095, 0.07, 0.06] : [0.115, 0.12, 0.11, 0.115], { back: [0.04, 0.3, 0.25], folds: bare ? 0 : 0.04, seed: sx * 7 }), bare ? M(skin) : legMat, 0, 0.02));
      if (bare) kn.add(ring(0.1, 0.03, legMat, -0.02)); // pantalone strappato al ginocchio
      kn.add(mesh(bootGeo(0.24, 0.17, 0.4), bootMat, 0, -SHIN + 0.04, 0.06));
      kn.add(mesh(bootGeo(0.26, 0.05, 0.42), soleM, 0, -SHIN - 0.04, 0.06));
      if (!zb) kn.add(mesh(pillow(0.2, 0.15, 0.08, 0.6), padMat, 0, -0.03, 0.12)); // ginocchiere
      this.body.add(hip);
    }

    // busto tornito: fianchi, vita stretta, petto, scapole, base del collo
    this.body.add(this.torso);
    const tw = (zb ? 0.58 : 0.66) + thin, td = tw * 0.66;
    const sideCol = zb ? shirt : (o.vest ?? PAL.oliveD);
    const wrapT = new PixTex(48, 24, Math.floor(r() * 1e6)).fill(sideCol).speckle([shade(sideCol, -0.2), shade(sideCol, 0.1)], 30);
    wrapT.x.imageSmoothingEnabled = false;
    wrapT.x.drawImage(torsoTex(o, r).image as HTMLCanvasElement, 14, 3, 20, 20);
    if (!zb) { wrapT.fill('#2e3420', 0, 3, 4, 16).fill('#2e3420', 44, 3, 4, 16); wrapT.fill('#2e3420', 0, 19, 48, 2); }
    else for (let i = 0; i < 3; i++) wrapT.fill(r() < 0.5 ? PAL.blood : PAL.black, Math.floor(r() * 46), 4 + Math.floor(r() * 16), 2, 2);
    this.torso.add(mesh(torsoGeo(tw, 0.8, td, zb), M('#fff', wrapT.tex())));
    this.torso.add(mesh(limb(0.14, [0.11, 0.1, 0.1], {}), M(skin), 0, 0.86, zb ? -0.08 : 0)); // collo
    if (!zb) {
      this.torso.add(ring(tw * 0.44, 0.04, M('#2a2420'), 0.1, td / tw));                  // cintura
      this.torso.add(mesh(pillow(0.1, 0.08, 0.04, 0.5), M(PAL.metalL), 0, 0.1, td / 2 + 0.03)); // fibbia
      const pack = M('#3e4626');
      this.torso.add(mesh(pillow(0.42, 0.5, 0.2, 0.5), pack, 0, 0.44, -td / 2 - 0.1));    // zaino morbido
      const roll = mesh(limb(0.36, [0.07, 0.075, 0.07], {}), M('#5a5236'), 0.18, 0.74, -td / 2 - 0.1); roll.rotation.z = Math.PI / 2; this.torso.add(roll); // coperta arrotolata
      this.torso.add(mesh(pillow(0.15, 0.13, 0.09, 0.55), M('#3a4226'), tw * 0.36, 0.13, td * 0.36)); // tasca alla cintura
      for (const x of [-0.13, 0.13]) this.torso.add(mesh(pillow(0.11, 0.12, 0.06, 0.55), M('#3a4226'), x, 0.36, td / 2 + 0.02)); // tasche del giubbotto
    }

    // braccia: deltoide -> braccio con bicipite -> gomito -> avambraccio affusolato -> mano
    const sleeve = M(zb ? shirt : PAL.olive), arm = M(skin), glove = M(zb ? skin : '#26221e');
    for (const [sh, el, sx] of [[this.shL, this.elL, 1], [this.shR, this.elR, -1]] as const) {
      sh.position.set((tw / 2 + 0.04) * sx, 0.66, zb ? -0.04 : 0);
      const torn = zb && r() < 0.4;
      sh.add(ball(0.13, torn ? arm : (zb ? sleeve : M(o.vest ?? PAL.oliveD)), -0.02, 0, 0, 1.05, 1, 1));   // spalla
      sh.add(mesh(limb(0.34, torn ? [0.085, 0.09, 0.075, 0.07] : [0.11, 0.105, 0.095, 0.085], { front: [0.025, 0.45, 0.25], folds: torn ? 0 : 0.04, seed: sx }), torn ? arm : sleeve, 0, -0.04));
      el.position.y = -0.36; sh.add(el);
      el.add(mesh(limb(0.27, [0.085, 0.09, 0.07, 0.055], { front: [0.012, 0.25, 0.2] }), zb ? arm : sleeve));
      if (!zb) el.add(ring(0.09, 0.03, sleeve, -0.04));       // manica arrotolata
      if (zb && torn) el.add(ball(0.04, M(PAL.blood), -0.08, 0.06 * sx, 0.04));
      el.add(mesh(handGeo(0.07), glove, 0, -0.33, 0));
      el.add(mesh(limb(0.07, [0.03, 0.028], {}), glove, 0.06 * sx, -0.27, 0.04).rotateZ(0.5 * sx)); // pollice
      this.torso.add(sh);
    }
    this.handR.position.y = -0.34; this.elR.add(this.handR);

    // testa scolpita: cranio, mascella, mento, zigomi, naso, orecchie; viso a pixel davanti
    this.head.position.y = 0.76; this.head.scale.setScalar(0.72); this.torso.add(this.head);
    const R = 0.42;
    const ht = new PixTex(48, 24, Math.floor(r() * 1e6)).fill(skin).speckle([zb ? PAL.zskinD : PAL.skinD], 30);
    ht.x.imageSmoothingEnabled = false;
    ht.x.drawImage(faceTex(o.kind, r).image as HTMLCanvasElement, 16, 4);
    if (zb) { ht.clumps([hair], 9, 3); ht.fill(skin, 14, 6, 20, 2); if (r() < 0.5) ht.fill(PAL.blood, 4 + Math.floor(r() * 8), 3, 3, 2); }
    else { ht.fill(hair, 0, 0, 48, 4).fill(hair, 0, 0, 12, 13).fill(hair, 36, 0, 12, 13); }
    const skinM = M(skin);
    this.head.add(mesh(headGeo(R, zb), M('#fff', ht.tex()), 0, 0.38));
    this.head.add(ball(0.06, skinM, 0.3, 0, R * 0.62, 0.8, 1.1, 0.9));                    // naso
    for (const sx of [1, -1]) this.head.add(ball(0.065, skinM, 0.36, (R - 0.03) * sx, -0.02, 0.4, 1.0, 0.75)); // orecchie
    if (o.helmet !== null && !zb) {
      const hm = M(o.helmet ?? PAL.olive);
      const helm = mesh(helmetGeo(R * 1.04), hm, 0, 0.5, -0.02); this.head.add(helm);     // casco con tesa svasata
      for (const sx of [1, -1]) this.head.add(mesh(limb(0.3, [0.022, 0.022], {}), M('#2a2420'), 0.41 * sx, 0.55, 0.1)); // cinghie
    } else if (zb && r() < 0.5) {
      this.head.add(ball(0.12, M(hair), 0.74, (r() - 0.5) * 0.3, -0.12, 1.2, 0.5, 1));    // ciuffo
    }

    if (!zb) this.weapon = this.makeRifle();
    this.root.traverse((m) => { if ((m as THREE.Mesh).isMesh) m.castShadow = true; });
  }

  private makeRifle(): THREE.Group {
    const g = new THREE.Group();
    const dark = toonOwn('#2a2a2e'), wood = toonOwn(PAL.woodD), met = toonOwn(PAL.metal);
    this.mats.push(dark, wood, met);
    const b = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); s.position.set(x, y, z); s.castShadow = true; g.add(s); };
    b(0.1, 0.14, 0.62, dark, 0, 0, 0.18);   // corpo
    b(0.05, 0.05, 0.42, met, 0, 0.02, 0.68); // canna
    b(0.09, 0.2, 0.1, dark, 0, -0.14, 0.22); // caricatore
    b(0.1, 0.14, 0.3, wood, 0, -0.03, -0.24); // calcio
    b(0.04, 0.06, 0.1, met, 0, 0.1, 0.12);  // mirino
    g.position.set(0, -0.02, 0.02);
    g.rotation.x = Math.PI / 2;               // la mano punta in basso: ruota il fucile in avanti
    this.handR.add(g);
    return g;
  }

  /** attacco in tre fasi: carica, colpo (qui chiama onStrike), recupero */
  attack(onStrike: () => void, dur = this.kind === 'zombie' ? 0.75 : 0.55) {
    if (this.attackT >= 0 || this.deadT >= 0) return false;
    this.attackT = 0; this.attackDur = dur; this.onStrike = onStrike; this.struck = false; return true;
  }
  get attacking() { return this.attackT >= 0; }
  /** colpito: lampo, spinta all'indietro, testa che scatta */
  hit(power = 1) {
    if (this.deadT >= 0) return;
    this.hitT = 0; this.knock.v -= 5 * power; this.tilt.v -= 9 * power; this.headLag.v += 6 * power;
  }
  die() { if (this.deadT < 0) { this.deadT = 0; this.attackT = -1; } }
  revive() { this.deadT = -1; this.hitT = -1; this.body.rotation.set(0, 0, 0); this.root.visible = true; this.setOpacity(1); }

  private setFlash(k: number) { for (const m of this.mats) m.emissive.setScalar(k); }
  private setOpacity(o: number) { for (const m of this.mats) { m.transparent = o < 1; m.opacity = o; } }

  /** speed = velocità reale sul terreno (unità/s), usata per legare i passi alla distanza */
  update(dt: number, speed: number) {
    this.t += dt;
    const zb = this.kind === 'zombie';
    this.dist += speed * dt;
    this.walkW += ((speed > 0.05 ? 1 : 0) - this.walkW) * damp(10, dt);
    const w = this.walkW, idle = 1 - w;

    // fase del passo legata alla distanza; gli zombie hanno un'andatura irregolare
    const c = this.dist / this.stride;
    const p = 2 * Math.PI * (zb ? c + 0.09 * Math.sin(2 * Math.PI * c) : c);
    const sp = Math.sin(p), cp = Math.cos(p);

    // --- gambe
    const aL = zb ? 0.42 : 0.62, aR = zb ? 0.62 : 0.62;
    this.hipL.rotation.x = -sp * aL * w; this.hipR.rotation.x = sp * aR * w;
    this.knL.rotation.x = Math.max(0, cp) * 1.0 * w; this.knR.rotation.x = Math.max(0, -cp) * 1.0 * w;

    // --- corpo: dondolio, rollio sulla gamba d'appoggio, torsione
    const bob = (zb ? 0.07 : 0.05) * Math.abs(sp) * w;
    const by = HIP - bob + (zb ? -0.03 : 0);
    let rz = sp * (zb ? 0.13 : 0.05) * w + (zb ? this.limp * 0.25 : 0);
    let rx = zb ? 0.28 + 0.06 * Math.abs(sp) * w : 0.04 * w;
    this.torso.rotation.y = sp * 0.12 * w;
    // respiro e piccoli movimenti da fermo (volume conservato)
    const br = Math.sin(this.t * (zb ? 1.4 : 2.2));
    const sy = 1 + 0.025 * br * idle;
    if (zb) rz += Math.sin(this.t * 1.1) * 0.07 * idle;

    // --- braccia
    const lag = this.armLag; lag.target = sp * 0.28 * w + Math.sin(this.t * 1.7) * 0.06 * idle; const la = lag.step(dt);
    if (zb) {
      this.shL.rotation.set(-1.42 + la, 0, 0.12); this.shR.rotation.set(-1.32 - la * 0.8, 0, -0.16);
      this.elL.rotation.x = -0.15 - Math.abs(la) * 0.3; this.elR.rotation.x = -0.25;
    } else {
      // fucile tenuto davanti: braccio destro piegato, sinistro all'astina
      const sw = sp * 0.06 * w;
      this.shR.rotation.set(-0.55 + sw, 0.25, -0.1); this.elR.rotation.x = -1.0;
      this.shL.rotation.set(-1.05 - sw, -0.45, 0.25); this.elL.rotation.x = -0.75;
    }
    // l'arma segue il corpo con un leggero ritardo
    const yaw = this.root.rotation.y; let dy = yaw - this.lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.lastYaw = yaw;
    this.weapLag.target = 0; this.weapLag.v -= dy * 4; const wl = this.weapLag.step(dt);
    if (this.weapon) this.weapon.rotation.z = wl;

    // --- testa: ciondola con ritardo (zombie) o resta salda (sopravvissuto)
    const hl = this.headLag; hl.target = zb ? -rz * 1.6 + Math.sin(this.t * 2.3) * 0.12 : 0; const hz = hl.step(dt);
    this.head.rotation.set(zb ? 0.05 + Math.sin(this.t * 1.7) * 0.06 : -0.16 + br * 0.02 * idle, 0, hz);

    // --- attacco
    let sq = 1, lunge = 0;
    if (this.attackT >= 0) {
      this.attackT += dt;
      const u = this.attackT / this.attackDur;
      const W = 0.42, S = 0.56;  // fine carica, fine colpo
      let a: number;              // -1 = carica massima, +1 = colpo completo
      if (u < W) a = -easeOutBack(u / W);
      else if (u < S) { a = -1 + 2 * easeIn((u - W) / (S - W)); if (!this.struck && u > W + (S - W) * 0.6) { this.struck = true; this.onStrike?.(); } }
      else a = 1 - easeOut((u - S) / (1 - S));
      if (u >= 1) { this.attackT = -1; a = 0; }
      const k = u < S ? 1 : 1 - easeOut((u - S) / (1 - S));
      if (zb) {
        // braccia alzate e poi abbattute ad arco, busto che si sbilancia in avanti
        const up = Math.max(0, -a), down = Math.max(0, a);
        this.shL.rotation.x += -1.1 * up + 0.75 * down; this.shR.rotation.x += -1.0 * up + 0.8 * down;
        this.elL.rotation.x += -0.6 * up; this.elR.rotation.x += -0.6 * up;
        rx += -0.22 * up + 0.35 * down; lunge = 0.22 * down;
      } else {
        // colpo col calcio del fucile: torsione indietro, poi arco orizzontale
        this.torso.rotation.y += -0.85 * a * k;
        this.shR.rotation.x += -0.5 * Math.max(0, -a); this.shL.rotation.x += 0.3 * Math.max(0, -a);
        rx += 0.12 * Math.max(0, a); lunge = 0.18 * Math.max(0, a);
      }
      // squash & stretch senza cambiare volume: allungato nel colpo, schiacciato all'impatto
      if (u >= W && u < S) sq = 1.12; else if (u >= S && u < S + 0.12) sq = 0.86; else sq = 1 + (a < 0 ? -0.06 * -a : 0);
    }

    // --- colpito
    if (this.hitT >= 0) {
      this.hitT += dt;
      this.setFlash(this.hitT < 0.06 ? 0.32 : this.hitT < 0.11 ? 0.12 : 0);
      if (this.hitT > 0.4) this.hitT = -1;
    }
    const kb = this.knock.step(dt), tl = this.tilt.step(dt);

    // --- morte: caduta all'indietro con rimbalzo, poi svanisce
    if (this.deadT >= 0) {
      this.deadT += dt;
      const f = Math.min(1, this.deadT / 0.55);
      this.body.rotation.set(-Math.PI / 2 * bounceOut(f), 0, rz * (1 - f));
      this.body.position.set(0, HIP * (1 - easeOut(f)) + 0.2 * easeOut(f), -0.35 * easeOut(f) + kb * 0.1);
      this.shL.rotation.x = -2.6 * easeOut(f); this.shR.rotation.x = -2.2 * easeOut(f);
      this.hipL.rotation.x = -0.5 * f; this.knL.rotation.x = 0.6 * f;
      this.head.rotation.z = 0.4 * f;
      this.body.scale.set(1, 1, 1);
      this.setFlash(this.deadT < 0.07 ? 0.55 : 0);
      if (this.deadT > 1.6) this.setOpacity(Math.max(0, 1 - (this.deadT - 1.6) / 0.6));
      if (this.deadT > 2.3) this.root.visible = false;
      return;
    }

    const s = sq * sy, inv = 1 / Math.sqrt(s);
    this.body.scale.set(inv, s, inv);
    this.body.position.set(0, by * (sq < 1 ? sq : 1), lunge + kb * 0.6);
    this.body.rotation.set(rx + tl * 0.5, 0, rz);
  }
}
