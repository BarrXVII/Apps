// Fa vedere la partita: legge lo stato e gli eventi della simulazione, non li cambia mai.
import * as THREE from 'three';
import { ARIA, Arena } from './arena';
import { CARTE, type IdCarta, type IdFigura } from './carte';
import { Effetti, type Grano } from './effetti';
import { BOCCA, GUARDIA, SQUADRA, haLeggera, leggera, modello, monta, speciale, type Modello, type Osso } from './figure';
import { materiale } from './tessuti';
import { PASSI, arrivo, curvaColpo, dolce, entra, esci, esulta, molla, posa, posaArrivo, stringi } from './pose';
import type { Tocco } from './vibra';
import { FIUME, MX, MZ, ONDA_L, PONTI, type Campo, type Onda, type Corpo, type Evento, type Falco, type Lato, type Partita } from './sim';
import type { Suoni } from './suono';

const SCALA: Partial<Record<IdFigura, number>> = { scudiero: 1.12, arcieri: 1.0, golem: 1.14, fungacci: 0.9, cinghiale: 1.05, strega: 1.05, corvi: 1.1, bombardiere: 1.18, balestra: 1.05, fungaia: 1, bruna: 1.18, vesper: 1.12, medusa: 1, talpa: 1.2, castoro: 1.14, granchio: 0.95, spettro: 1.08 };
const ALTO: Partial<Record<IdFigura, number>> = { golem: 2.9, corvi: 3.0, fungacci: 1.5, fungaia: 2.6, balestra: 2.5, strega: 2.75, cinghiale: 1.9, bombardiere: 1.95, bruna: 2.55, vesper: 2.45, scudiero: 2.35, medusa: 3.1, talpa: 1.85, castoro: 2.05, granchio: 1.6, spettro: 2.5, tamburo: 2.8 };
/** quanto dura la caduta, in secondi */
const durataMorte = (f: IdFigura) => ({ golem: 0.95, corvi: 0.7, strega: 0.75, fungacci: 0.5, cinghiale: 0.75, bruna: 1.1, vesper: 1.1, scudiero: 0.75, arcieri: 0.65, medusa: 0.8, granchio: 0.9, spettro: 0.8, talpa: 0.7 } as Partial<Record<IdFigura, number>>)[f] ?? 0.7;
/** di che cosa è fatto, per scegliere i pezzi che saltano via */
const LEGNO = new Set<IdFigura>(['coffa', 'zattera', 'polena', 'galeone', 'balestra', 'tamburo']);
const mischia = (a: number, b: number, k: number) => a + (b - a) * k;

interface Attore {
  id: number; c: Corpo; m: Modello; guardia?: Modello; s: number; yaw: number; fase: number; t: number;
  gesto: number; lungo: number; botta: number; schiaccia: number; muore: number; nato: number; veloce: boolean; suprema: number; atterrato: boolean; serie: number;
  /** spinta ricevuta: sposta e inclina, poi torna */ sx: number; sz: number; vx: number; vz: number; va: number; passo: number;
  /** danni della nave: quando si è rotto ogni pezzo */ rotto: number[]; rinculo: number;
  /** inclinazione nelle curve, scatto quando riceve un ordine, da dove è arrivato l'ultimo colpo, passo fatto */ curva: number; scatto: number; bx: number; bz: number; orma: number; gira: number;
}

/** barre della vita: un disegno solo per tutte */
class Barre {
  mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private p: THREE.InstancedBufferAttribute; private d: THREE.InstancedBufferAttribute; n = 0;
  constructor() {
    const q = new THREE.PlaneGeometry(1, 1); this.g.index = q.index; this.g.setAttribute('position', q.attributes.position); this.g.setAttribute('uv', q.attributes.uv);
    this.p = new THREE.InstancedBufferAttribute(new Float32Array(90 * 3), 3); this.d = new THREE.InstancedBufferAttribute(new Float32Array(90 * 4), 4);
    this.g.setAttribute('iP', this.p); this.g.setAttribute('iD', this.d);
    this.mesh = new THREE.Mesh(this.g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'attribute vec3 iP; attribute vec4 iD; varying vec2 u; varying vec4 d; void main(){ u=uv; d=iD; vec4 v=viewMatrix*vec4(iP,1.0); v.xy+=position.xy*vec2(iD.y,iD.w); gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying vec2 u; varying vec4 d; void main(){ vec2 s=vec2(d.y,d.w), q=(u-0.5)*s, b=abs(q)-s*0.5+0.1; float r=length(max(b,0.0))-0.1; if(r>0.0) discard; vec3 c=vec3(0.133,0.086,0.2); if(r<-0.055){ vec3 f=d.z<0.5?vec3(0.24,0.86,0.92):d.z<1.5?vec3(1.0,0.4,0.28):vec3(1.0,0.78,0.24); float x=(u.x*s.x-0.055)/(s.x-0.11); c=x<d.x?f*(u.y>0.55?1.15:0.86):vec3(0.24,0.17,0.32);} gl_FragColor=vec4(c,1.0); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 9;
  }
  metti(x: number, y: number, z: number, v: number, w: number, col: number, h = 0.27) { const i = this.n++; if (i >= 90) return; this.p.setXYZ(i, x, y, z); this.d.setXYZW(i, v, w, col, h); }
  chiudi() { this.g.instanceCount = Math.min(90, this.n); this.p.needsUpdate = this.d.needsUpdate = true; this.n = 0; }
}

export class Vista {
  r: THREE.WebGLRenderer; scena = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 1, 220);
  arena = new Arena('isola'); private aria = ARIA.isola; fx = new Effetti(); private barre = new Barre();
  private attori = new Map<number, Attore>(); private morti: Attore[] = [];
  private sole = new THREE.DirectionalLight('#fff0cf', 2.7); private cielo = new THREE.HemisphereLight('#dcecff', '#94809c', 1.55);
  private frecce: THREE.InstancedMesh[] = []; private bombe: THREE.InstancedMesh;
  private falchi = new Map<Falco, Modello>(); private onde = new Map<Onda, Modello>(); private martelli: { m: Modello; t: number; x: number; z: number; giu: boolean; lato: Lato }[] = [];
  private meteore: { m: Modello; t: number; tra: number; x: number; z: number; id: IdCarta; r: number; lato: Lato }[] = [];
  private rovine: THREE.Object3D[] = [];
  private fant?: { id: IdCarta; m: Modello[]; x: number; z: number; t: number; vx: number; vz: number };
  t = 0; private cosmo = 0; private cosmoT = 0; private bn = 0; private ferma = 0; private lenta = 0; private zoom = 0; private zx = 0; private zz = 0;
  /** dove guarda la telecamera, quanto è vicina, e dove sta andando */
  fuoco = { x: 0, z: 15.5 }; ingr = 1; private vel = { x: 0, z: 0 }; private meta?: { x: number; z: number; g: number }; private tenuto = false; private incl = 0.95; private ppu = 20; largo = 17; private numeriCb?: (id: number, danno: number, lato: Lato, grosso: boolean) => void;
  private affondi: { m: Modello; c: Corpo; t: number; dura: number; s: number; ry: number; fatto: number }[] = [];
  private base = new THREE.Vector3(); private guarda = new THREE.Vector3(); casa?: { id: IdFigura; m: Modello; s: number };
  margini = { su: 60, giu: 180 }; scosse = true; W = 1; H = 1;
  p?: Partita;

  constructor(public tela: HTMLCanvasElement, private suoni: Suoni, bassa = false) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.toneMapping = THREE.NoToneMapping;
    this.qualita(bassa);
    this.scena.background = new THREE.Color(this.aria.cielo); this.scena.fog = new THREE.Fog(this.aria.cielo, 70, 130);
    this.sole.position.set(-13, 29, 13); this.sole.castShadow = true; this.sole.shadow.mapSize.set(2048, 2048); this.sole.shadow.normalBias = 0.05; this.sole.shadow.bias = -0.0005;
    Object.assign(this.sole.shadow.camera, { left: -15, right: 15, top: 27, bottom: -27, near: 1, far: 80 });
    this.scena.add(this.sole, this.sole.target, this.cielo, this.arena.gruppo, this.fx.gruppo, this.barre.mesh);
    for (const l of [0, 1] as Lato[]) { const { g } = speciale('freccia', l); const { m } = materiale(), im = new THREE.InstancedMesh(g, m, 60); im.frustumCulled = false; this.frecce.push(im); this.scena.add(im); }
    this.bombe = new THREE.InstancedMesh(speciale('bomba', 0).g, materiale().m, 24); this.bombe.frustumCulled = false; this.scena.add(this.bombe);
  }
  /** cambia arena: terreno, piante, mare e luce */
  tema(c: Campo) {
    if (this.arena.tema === c) return; this.arena.butta(); this.arena = new Arena(c); this.aria = ARIA[c]; this.scena.add(this.arena.gruppo); this.cielo.groundColor.set(this.aria.giu);
  }
  /** 0 tutto, 1 figure leggere e meno punti, 2 ombre più piccole, 3 senza ombre: scende da sola se il telefono fatica */
  peso = 0;
  alleggerisci() { if (this.peso >= 3) return false; this.peso++; if (this.peso === 3) this.qualita(true); else { this.fx.quanti = this.peso > 1 ? 0.6 : 0.8; if (this.peso === 2) { const s = this.sole.shadow; s.mapSize.set(1024, 1024); s.map?.dispose(); s.map = null; } this.misura(this.W, this.H); } return true; }
  qualita(bassa: boolean) { this.peso = bassa ? 3 : Math.min(this.peso, 2); this.r.shadowMap.enabled = !bassa; this.r.shadowMap.type = THREE.PCFShadowMap; this.fx.quanti = bassa ? 0.55 : 1; this.scena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; }); if (this.W > 1) this.misura(this.W, this.H); }

  misura(W: number, H: number) {
    this.W = W; this.H = H;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [2, 1.6, 1.35, 1.25][this.peso])); this.r.setSize(W, H, false);
    this.inquadra();
  }
  /** quanto campo si vede: la larghezza comoda sul telefono, di più se lo schermo è largo */
  inquadra() {
    const { W, H, cam } = this; cam.aspect = W / H; cam.clearViewOffset();
    if (this.casa) {
      const st = W / H; cam.fov = st < 0.8 ? 38 : 28; this.base.set(-4.4, 2.5, 38.2); this.guarda.set(-2.3, st < 0.8 ? 1.0 : 0.9, 24);
      cam.updateProjectionMatrix(); cam.position.copy(this.base); cam.lookAt(this.guarda); this.scena.fog = new THREE.Fog(this.aria.cielo, 40, 90); return;
    }
    const alt = H - this.margini.su - this.margini.giu; cam.fov = 24; cam.updateProjectionMatrix();
    this.ppu = Math.max(alt / 34, Math.min(W / this.largo, alt / 20)); this.fx.incl = Math.cos(this.incl);
    cam.setViewOffset(W, H, 0, H / 2 - (this.margini.su + alt / 2), W, H); this.ingr = Math.max(this.minimo(), Math.min(1.5, this.ingr)); this.punta();
  }
  private get alt() { return this.H - this.margini.su - this.margini.giu; }
  /** ingrandimento a cui entra tutta la mappa */
  minimo() { return Math.min(1, this.alt / (this.ppu * 47 * Math.sin(this.incl)), this.W / (this.ppu * 21)); }
  private limiti() { const p = this.ppu * this.ingr, hx = this.W / p / 2, hz = this.alt / (p * Math.sin(this.incl)) / 2; return { x: Math.max(0, MX + 0.6 - hx), z: Math.max(0, MZ + 1.2 - hz), hx, hz }; }
  private punta() {
    const l = this.limiti(); this.fuoco.x = stringi(this.fuoco.x, -l.x, l.x); this.fuoco.z = stringi(this.fuoco.z, -l.z, l.z);
    const D = this.H / 2 / (Math.tan((12 * Math.PI) / 180) * this.ppu * this.ingr); this.guarda.set(this.fuoco.x, 0, this.fuoco.z); this.base.set(this.fuoco.x, Math.sin(this.incl) * D, this.fuoco.z + Math.cos(this.incl) * D);
    const f = this.scena.fog as THREE.Fog; if (f) { f.near = D + 26; f.far = D + 80; }
  }
  /** il dito trascina il campo */
  prendi() { this.tenuto = true; this.meta = undefined; this.vel.x = this.vel.z = 0; }
  sposta(px: number, py: number, dt = 0.016) { const p = this.ppu * this.ingr, x = -px / p, z = -py / (p * Math.sin(this.incl)); this.fuoco.x += x; this.fuoco.z += z; this.meta = undefined; const k = 0.35, d = Math.max(0.008, dt); this.vel.x += (x / d - this.vel.x) * k; this.vel.z += (z / d - this.vel.z) * k; }
  molla() { this.tenuto = false; }
  zooma(k: number) { this.meta = undefined; this.ingr = stringi(this.ingr * k, this.minimo(), 1.5); }
  vai(x: number, z: number, g = Math.max(this.ingr, 1)) { this.meta = { x, z, g }; this.vel.x = this.vel.z = 0; }
  /** tutta la mappa, e di nuovo da vicino */
  tutta() { const m = this.minimo(); if ((this.meta?.g ?? this.ingr) > m + 0.05) this.vai(0, 0, m); else this.vai(0, 15.5, 1); }
  get lontana() { return (this.meta?.g ?? this.ingr) < Math.min(0.97, this.minimo() + 0.06); }
  /** si vede? m = margine in metri */
  inVista(x: number, z: number, m = 0) { const l = this.limiti(); return Math.abs(x - this.fuoco.x) < l.hx + m && Math.abs(z - this.fuoco.z) < l.hz + m; }
  private tatto?: (q: Tocco) => void; private festa = -1;
  /** avvisa quando la mano deve sentire qualcosa */
  sente(f: (q: Tocco) => void) { this.tatto = f; }
  /** quanti punti di schermo vale un metro */
  get scala() { return this.ppu * this.ingr; }
  /** l'eroe ha capito: scatta subito verso l'ordine */
  obbedisci() { const e = this.p?.eroe(0), a = e && this.attori.get(e.id); if (!a) return; a.scatto = 1; if (a.gesto >= 0 && e.colpo < 0) a.gesto = -1; this.fx.polvere(e.x, e.z, 3, 0.45); }
  numeri(f: NonNullable<Vista['numeriCb']>) { this.numeriCb = f; }
  private telecamera(dt: number) {
    if (this.casa) return;
    if (this.meta) { const m = this.meta, k = 1 - Math.exp(-dt * 6.5), l = this.limiti(); this.ingr += (m.g - this.ingr) * k; const tx = stringi(m.x, -l.x, l.x), tz = stringi(m.z, -l.z, l.z); this.fuoco.x += (tx - this.fuoco.x) * k; this.fuoco.z += (tz - this.fuoco.z) * k; if (Math.abs(tx - this.fuoco.x) + Math.abs(tz - this.fuoco.z) + Math.abs(m.g - this.ingr) * 9 < 0.04) this.meta = undefined; }
    else if (!this.tenuto) { this.fuoco.x += this.vel.x * dt; this.fuoco.z += this.vel.z * dt; const f = Math.exp(-dt * 5.5); this.vel.x *= f; this.vel.z *= f; } else { const f = Math.exp(-dt * 9); this.vel.x *= f; this.vel.z *= f; }
    this.punta();
  }
  aTerra(px: number, py: number) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((px / this.W) * 2 - 1, 1 - (py / this.H) * 2), this.cam);
    const v = new THREE.Vector3(); return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v) ? { x: v.x, z: v.z } : undefined;
  }
  suSchermo(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) * this.W / 2, y: (1 - v.y) * this.H / 2 }; }

  /** disegni delle carte: gli stessi personaggi, fotografati da vicino */
  ritratti(lista: IdFigura[], lato: Lato = 0, aperto = false): Record<string, string> {
    const out: Record<string, string> = {}, s = new THREE.Scene(), W = 300, H = 340, cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 50), c = document.createElement('canvas'); c.width = W; c.height = H;
    const l = new THREE.DirectionalLight('#fff0cf', 2.8); l.position.set(-3, 5, 5); s.add(l, new THREE.HemisphereLight('#e4efff', '#8a739c', 1.7));
    const vp = this.r.getPixelRatio(), ombre = this.r.shadowMap.enabled; this.r.shadowMap.enabled = false; this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.r.setClearColor(0, 0);
    const Q: Partial<Record<IdFigura, [number, number, number, number]>> = { scudiero: [1.42, 4.5, 0.4, 0.04], arcieri: [1.48, 4.1, 0.5, 0.02], golem: [1.55, 7.2, 0.45, 0.12], fungacci: [0.82, 4.4, 0.4, 0.05], cinghiale: [0.95, 5.6, 0.75, 0.2], corvi: [0.8, 5.4, 0.55, 0.15], balestra: [1.25, 7.4, 0.6, 0.35], fungaia: [1.2, 7.8, 0.3, 0.15], meteora: [0, 5.2, 0.4, 0.2], gelo: [0, 5.2, 0.2, 0.2], strega: [1.72, 4.9, 0.35, -0.02], bruna: [1.62, 4.9, 0.35, 0.03], vesper: [1.72, 4.6, 0.4, 0.02], bombardiere: [1.12, 4.4, 0.3, 0.05], medusa: [1.5, 6.3, 0.25, 0.04], talpa: [0.98, 4.4, 0.4, 0.06], castoro: [1.25, 4.5, 0.4, 0.04], granchio: [0.82, 7.4, 0.4, 0.28], spettro: [1.62, 5.0, 0.4, 0.02], onda: [0.02, 6.4, 0.5, 0.18], tamburo: [1.35, 8.4, 0.4, 0.22], mozzo: [1.35, 4.2, 0.4, 0.03], capitano: [1.42, 4.3, 0.4, 0.03], polena: [2.0, 5.2, 0.35, 0.05], baule0: [0.85, 6.6, 0.5, 0.35], baule1: [0.85, 6.6, 0.5, 0.35], baule2: [0.85, 6.6, 0.5, 0.35] };
    for (const id of lista) {
      const m = modello(id, lato, 1), [y, d, ry, pit] = Q[id] ?? [1.35, 5.1, 0.45, 0.05]; m.radice.rotation.y = ry; this.posaRitratto(id, m); if (aperto) m.ossa.testa!.rotation.x = -1.25; s.add(m.radice);
      cam.position.set(0, y + Math.sin(pit) * d, Math.cos(pit) * d); cam.lookAt(0, y, 0); this.r.render(s, cam);
      const g = c.getContext('2d')!; g.clearRect(0, 0, W, H); g.drawImage(this.r.domElement, 0, 0); out[id + (lato ? '1' : '')] = c.toDataURL('image/webp', 0.9); m.butta();
    }
    this.r.shadowMap.enabled = ombre; this.r.setPixelRatio(vp);
    return out;
  }
  private posaRitratto(id: IdFigura, m: Modello) {
    const [t, fase, va, colpo] = ({ arcieri: [0.4, 0, 0, -0.95], vesper: [0.4, 0, 0, -0.95], scudiero: [1.4, 0, 0, 0], strega: [2.1, 0, 0, 0], bruna: [1.0, 0, 0, 0], bombardiere: [0.2, 0, 0, -0.5], golem: [0.5, 0, 0, -0.9], fungacci: [1, 1.6, 1, 0], cinghiale: [1, 2.0, 1, 0], corvi: [0.62, 0, 0, 0], granchio: [1, 0, 0, 0], spettro: [1, 0, 0, 0], castoro: [2.6, 0, 0, 0], tamburo: [0.2, 0, 0, 0] } as Record<string, number[]>)[id] ?? [0, 0, 0, 0];
    const R = posa(id, m, { t, fase, va, colpo, serie: 0 }); m.radice.position.y = id === 'corvi' ? 0 : R.y;
    const o = m.ossa; if (id === 'arcieri' || id === 'vesper') o.testa!.rotation.y -= 0.35; if (id === 'cinghiale') { m.radice.rotation.x = -0.12; o.testa!.rotation.y -= 0.35; }
  }

  // ---------- partita ----------

  nuova(p: Partita) {
    for (const a of [...this.attori.values(), ...this.morti]) { a.m.butta(); a.guardia?.butta(); }
    this.attori.clear(); this.morti = []; this.rovine.forEach((o) => o.removeFromParent()); this.rovine = [];
    this.tema(p.campo); for (const m of [...this.onde.values(), ...this.falchi.values(), ...this.martelli.map((x) => x.m), ...this.meteore.map((x) => x.m), ...this.affondi.map((x) => x.m)]) m.butta(); this.affondi = [];
    this.onde.clear(); this.falchi.clear(); this.martelli = []; this.meteore = []; this.cosmoT = this.cosmo = this.bn = this.ferma = this.lenta = this.zoom = 0; this.fx.trauma = 0;
    this.anteprima(); this.p = p; this.festa = -1;
    for (const c of p.corpi) this.entra(c, true);
  }
  /** fondale della schermata principale: tramonto sul mare, sole basso coi raggi, nuvole tonde, isole lontane */
  private fondale?: THREE.Mesh;
  private tramonto() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 768; const g = c.getContext('2d')!, oriz = 560, sx = 455, sy = 335;
    let q = g.createLinearGradient(0, 0, 0, oriz); for (const [k, v] of [[0, '#3d4fa8'], [0.35, '#b565b0'], [0.68, '#ff8f6e'], [1, '#ffd98a']] as [number, string][]) q.addColorStop(k, v); g.fillStyle = q; g.fillRect(0, 0, 1024, oriz);
    for (let i = 0; i < 18; i++) { const a = i * 0.349 + 0.1, w = i % 2 ? 0.05 : 0.085; q = g.createRadialGradient(sx, sy, 50, sx, sy, 620); q.addColorStop(0, '#fff0b055'); q.addColorStop(1, '#fff0b000'); g.fillStyle = q; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, 640, a - w, a + w); g.fill(); }
    q = g.createRadialGradient(sx, sy, 50, sx, sy, 230); q.addColorStop(0, '#fff3c0cc'); q.addColorStop(1, '#ffd98a00'); g.fillStyle = q; g.fillRect(0, 0, 1024, oriz); g.fillStyle = '#fff6d2'; g.beginPath(); g.arc(sx, sy, 58, 0, 7); g.fill();
    const nube = (x: number, y: number, s: number, su: string, giu: string) => { const P = [[-1.5, 0, 0.55], [-0.75, -0.35, 0.8], [0.15, -0.6, 1], [1, -0.25, 0.75], [1.7, 0.05, 0.5]]; for (const [col, dy] of [[giu, 0.16], [su, 0]] as [string, number][]) { g.fillStyle = col; g.beginPath(); for (const [a, b, r] of P) { g.moveTo(x + a * s + r * s, y + (b + dy) * s); g.arc(x + a * s, y + (b + dy) * s, r * s, 0, 7); } g.rect(x - 1.5 * s, y + dy * s, 3.2 * s, 0.54 * s); g.fill(); } };
    nube(270, 330, 36, '#ffd9c4', '#e98fa0'); nube(860, 265, 36, '#ffe2bd', '#f09a8c'); nube(590, 190, 32, '#ffc9c9', '#c8709e'); nube(545, 395, 26, '#ffe4b8', '#ffab80');
    for (const [x, w, h, k] of [[170, 190, 92, '#b0618f'], [330, 120, 54, '#c9708f'], [900, 170, 76, '#b0618f']] as [number, number, number, string][]) { g.fillStyle = k; g.beginPath(); g.moveTo(x - w, oriz); g.bezierCurveTo(x - w * 0.5, oriz - h * 0.3, x - w * 0.35, oriz - h, x, oriz - h); g.bezierCurveTo(x + w * 0.3, oriz - h, x + w * 0.4, oriz - h * 0.2, x + w, oriz); g.fill(); }
    q = g.createLinearGradient(0, oriz, 0, 768); q.addColorStop(0, '#ffc98a'); q.addColorStop(0.25, '#4fc0b8'); q.addColorStop(1, '#168fa6'); g.fillStyle = q; g.fillRect(0, oriz, 1024, 208);
    g.fillStyle = '#fff3c0'; for (let i = 0; i < 9; i++) { const y = oriz + 5 + i * 9, w = (74 - i * 3) * (i % 2 ? 0.62 : 1); g.beginPath(); g.ellipse(sx + (i % 3 - 1) * 9, y, w, 2.6, 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(56, 42), new THREE.MeshBasicMaterial({ map: t, fog: false })); m.position.set(3, 7.6, -4); m.rotation.y = -0.15; return m;
  }
  mostraCasa(id?: IdFigura) {
    this.casa?.m.butta(); this.casa = undefined; if (id) this.scena.add((this.fondale ??= this.tramonto())); else this.fondale?.removeFromParent();
    if (id) { const m = modello(id, 0, 1); m.radice.position.set(-2.4, 0, 28.6); m.radice.scale.setScalar(1.15); m.radice.rotation.y = id === 'capitano' ? -0.3 : -0.02; this.scena.add(m.radice); this.casa = { id, m, s: 0 }; }
    for (const a of this.attori.values()) { if (a.c.genere === 'eroe') a.m.radice.visible = !id; if (a.guardia && a.c.figura === 'galeone') a.guardia.radice.visible = id !== 'capitano'; }
    this.inquadra();
  }

  private entra(c: Corpo, subito = false) {
    const m = modello(c.figura, c.lato), s = SCALA[c.figura] ?? 1;
    m.radice.scale.setScalar(s); this.scena.add(m.radice);
    const a: Attore = { id: c.id, c, m, s, yaw: Math.atan2(c.dx, c.dz), fase: (c.id % 7) * 0.9, t: c.id * 0.37, gesto: -1, lungo: 1, botta: 0, schiaccia: 0, muore: 0, nato: subito ? 9 : 0, veloce: false, suprema: 0, atterrato: subito, serie: c.id % 2, sx: 0, sz: 0, vx: 0, vz: 0, va: 0, passo: 0, rotto: [], rinculo: 0, curva: 0, scatto: 0, bx: 0, bz: 0, orma: 0, gira: c.id * 1.7 };
    if (c.genere === 'torre') {
      m.radice.position.set(c.x, 0, c.z); m.radice.rotation.y = a.yaw = c.lato ? 0 : Math.PI; const gd = GUARDIA[c.figura];
      if (gd) { a.guardia = modello(gd.id, c.lato); a.guardia.radice.scale.setScalar(gd.s); a.guardia.radice.position.set(gd.x, gd.y, gd.z); m.radice.add(a.guardia.radice); }
    }
    this.attori.set(c.id, a);
    return a;
  }

  eventi(ev: Evento[]) {
    const fx = this.fx, S = this.suoni;
    for (const e of ev) switch (e.t) {
      case 'schiera': { const c = this.p!.corpo(e.id); if (c && !this.attori.has(e.id)) this.entra(c); break; }
      case 'gesto': { const a = this.attori.get(e.id); if (a) { a.gesto = 0; a.lungo = Math.max(0.12, a.c.c.gesto); a.serie++; if (a.c.figura === 'scudiero' || a.c.figura === 'bruna') this.suoni.suona('fendente', a.c.x); } break; }
      case 'spara': { const a = this.attori.get(e.id); if (a) this.sparo(a); break; }
      case 'colpito': {
        const a = this.attori.get(e.id); if (!a) break;
        this.botta(a, e.danno, e.dx, e.dz, e.da); if (!a.c.lato && a.c.figura === 'galeone') this.tatto?.('ferita');
        if (e.da === 'falco') { fx.colpo(a.c.x, 1.2, a.c.z, '#6fe3ff', 2.2); for (let i = 0; i < 3; i++) fx.metti({ x: a.c.x + fx.tra(-0.6, 0.6), y: 2 + i * 0.5, z: a.c.z, vita: 0.25, attesa: i * 0.05, da: 2, a: 3, alto: 1.8, col: '#ffffff', col2: '#58c8ff', tex: 'fulmine', rot: fx.tra(-0.3, 0.3), luce: true }); fx.scossa(0.16); S.suona('fulmine', a.c.x); }
        if (e.da === 'fiume') fx.spruzzo(a.c.x, 0, 8, 6);
        break;
      }
      case 'impatto': this.impatto(e); if (!e.lato && (e.da === 'bruna' || e.da === 'golem')) this.tatto?.('botta'); if (!e.lato && e.da === 'meteora') this.tatto?.('pesante'); break;
      case 'magia': this.lanciaMagia(e); break;
      case 'crepa': { const x = PONTI[e.ponte].x; fx.scossa(0.15); fx.legni(x, 0.4, 0, 6, 3.4, true, 0.45); S.suona('crepa', x); break; }
      case 'crollo': this.tatto?.('ponte'); this.arena.crollo(e.ponte, fx); S.suona('crollo', PONTI[e.ponte].x); break;
      case 'riparato': S.suona('legno', PONTI[e.ponte].x); break;
      case 'lavora': S.suona('legno', PONTI[e.ponte].x); break;
      case 'rinforzo': { const P = PONTI[e.ponte]; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) fx.metti({ x: P.x + s * P.l, y: 0.5, z: (i / 6 - 0.5) * FIUME * 2, vy: fx.tra(1.5, 3.5), g: 2, vita: fx.tra(0.5, 0.9), attesa: i * 0.05, da: 0.6, a: 0.1, col: '#ffffff', col2: '#ffc23c', tex: 'stella', luce: true, vr: 3 }); fx.metti({ x: P.x, y: 0.2, z: 0, vita: 0.6, da: 1, a: P.l * 3 + 2, col: '#ffe48a', tex: 'onda', terra: true, luce: true }); S.suona('pronta', P.x); break; }
      case 'cura': { const m = this.attori.get(e.id); if (m) { fx.metti({ x: m.c.x, y: 0.09, z: m.c.z, vita: 0.7, da: 1.2, a: 6.6, col: '#b8ffd8', col2: '#4fe0b0', tex: 'onda', terra: true, luce: true, rot: fx.r() * 6 }); fx.metti({ x: m.c.x, y: 2, z: m.c.z, vita: 0.35, da: 1.4, a: 3.2, col: '#ffffff', col2: '#7dffc8', tex: 'stella', luce: true }); } for (const id of e.chi) { const b = this.attori.get(id); if (b) for (let i = 0; i < 5; i++) { const an = i * 1.26 + fx.r(); fx.metti({ x: b.c.x + Math.cos(an) * 0.5, y: fx.tra(0.2, 0.9), z: b.c.z + Math.sin(an) * 0.5, vy: fx.tra(1.6, 2.8), vita: fx.tra(0.45, 0.8), attesa: i * 0.05, da: 0.42, a: 0.12, col: '#eafff2', col2: '#4fe0a0', tex: i % 2 ? 'stella' : 'bolla', luce: true }); } } S.suona('cura', m?.c.x); break; }
      case 'scava': { const a = this.attori.get(e.id); if (a && a.atterrato) { fx.pietre(a.c.x, 0.3, a.c.z, 7, ['#8b7a60', '#b39a74', '#6a4a38'], 4, 0.22); fx.polvere(a.c.x, a.c.z, 6, 0.8); S.suona('scavo', a.c.x); } break; }
      case 'emerge': { const a = this.attori.get(e.id); if (a) { a.nato = 0; a.atterrato = false; fx.pietre(a.c.x, 0.2, a.c.z, 12, ['#8b7a60', '#b39a74', '#6a4a38'], 6, 0.3); fx.polvere(a.c.x, a.c.z, 9, 1); fx.metti({ x: a.c.x, y: 0.05, z: a.c.z, vita: 2.4, da: 1.2, a: 2.4, col: '#4a3328', tex: 'crepa', terra: true, rot: fx.r() * 6 }); fx.scossa(0.14); S.suona('terra', a.c.x); } break; }
      case 'svelato': { const a = this.attori.get(e.id); if (a) { for (let i = 0; i < 9; i++) { const an = i * 0.7; fx.metti({ x: a.c.x + Math.cos(an) * 0.7, y: fx.tra(0.3, 1.8), z: a.c.z + Math.sin(an) * 0.7, vx: Math.cos(an) * 1.6, vy: 1, vz: Math.sin(an) * 1.6, vita: 0.5, da: 0.9, a: 1.6, col: '#dffff4', col2: '#4fbfae', tex: 'fumo', alfa: 0.6, rot: an }); } fx.metti({ x: a.c.x, y: 1.3, z: a.c.z, vita: 0.28, da: 1, a: 3.4, col: '#ffffff', col2: '#8dffe0', tex: 'stella', luce: true }); S.suona('spettro', a.c.x); } break; }
      case 'onda': S.suona('onda', e.x); fx.scossa(0.2); break;
      case 'marea': if (e.fase === 'avviso') { for (let i = -6; i <= 6; i++) fx.spruzzo(i * 1.9, 0, 3, 3); } else if (e.fase === 'alta') { fx.scossa(0.35); S.suona('onda'); for (const i of [0, 2]) for (let j = -2; j <= 2; j++) fx.spruzzo(PONTI[i].x + j * 0.4, j * 0.4, 5, 5); } else S.suona('getto'); break;
      case 'suprema': this.suprema(e); break;
      case 'martello': this.martellata(e.x, e.z, e.r); this.tatto?.('suprema'); break;
      case 'falco': this.tatto?.('suprema'); S.suona('falco'); fx.scossa(0.5); this.bn = 0.16; break;
      case 'fine': { for (const a of this.attori.values()) a.gesto = -1; this.festa = e.esito > 0 ? 0 : e.esito < 0 ? 1 : -1; const g = this.p!.corpi.find((c) => c.figura === 'galeone' && c.lato === (e.esito > 0 ? 0 : 1)); if (e.esito > 0 && g) { for (let i = 0; i < 3; i++) fx.monete(g.x - 1.5 + i * 1.5, 3, g.z, 12); } break; }
      case 'torre': case 'sveglia': case 'doppia': case 'supplementari': break;
      case 'morto': this.morte(e.c); break;
    }
  }

  /** chi spara: lampo, fumo e rinculo alla bocca dell'arma */
  private sparo(a: Attore) {
    const c = a.c, f = c.figura, fx = this.fx, S = this.suoni, { dx, dz } = c, y = BOCCA[f] ?? 1.5; a.rinculo = 1;
    switch (f) {
      case 'coffa': fx.bocca(c.x + dx * 0.9, y, c.z + dz * 0.9, dx, dz, 0.45); S.suona('schiocco', c.x); break;
      case 'zattera': fx.bocca(c.x + dx * 1.3, y, c.z + dz * 1.3, dx, dz, 1.1); fx.scossa(0.06); S.suona('cannone', c.x); break;
      case 'galeone': fx.bocca(c.x + Math.sin(a.serie * 2.1) * 1.5 + dx * 0.5, y, c.z + dz * 1.3, dx, dz, 0.9); fx.scossa(0.05); S.suona('cannone', c.x); break;
      case 'polena': for (let i = 0; i < 7; i++) fx.metti({ x: c.x + dx * 0.7, y, z: c.z + dz * 0.7, vx: dx * fx.tra(2, 6) + fx.tra(-1, 1), vy: fx.tra(0, 1.8), vz: dz * fx.tra(2, 6) + fx.tra(-1, 1), g: 7, vita: fx.tra(0.25, 0.5), da: 0.35, a: 0.12, col: '#ffffff', col2: '#7fdcf2', tex: 'goccia', lungo: true }); S.suona('getto', c.x); break;
      case 'strega': S.suona('fuoco', c.x); break;
      case 'bombardiere': S.suona('lancio', c.x); break;
      case 'balestra': fx.polvere(c.x, c.z, 2, 0.35); S.suona('freccia', c.x); break;
      default: S.suona('freccia', c.x);
    }
  }
  /** chi prende un colpo si sposta, si inclina dalla parte giusta e perde pezzi di quello che è */
  private botta(a: Attore, danno: number, dx: number, dz: number, da: string) {
    const c = a.c, fx = this.fx, f = c.figura, torre = c.genere === 'torre', peso = Math.sqrt(c.c.massa || 6), v = Math.min(1, 0.25 + danno / 140), x = c.x - dx * Math.min(1.5, c.c.raggio), z = c.z - dz * Math.min(1.5, c.c.raggio);
    a.botta = Math.max(a.botta, torre ? 0.55 : 1); a.schiaccia = Math.min(1, a.schiaccia + 0.25 + v * 0.35); a.bx = dx; a.bz = dz;
    const k = (torre ? 0.9 : c.genere === 'edificio' ? 1.3 : 7 / peso) * v; a.vx = stringi(a.vx + dx * k, -7, 7); a.vz = stringi(a.vz + dz * k, -7, 7);
    if (this.inVista(c.x, c.z, 2)) {
      if (LEGNO.has(f)) fx.legni(x, 0.9, z, danno > 70 ? 3 : 1, 3, false, 0.38); else if (f === 'golem') fx.pietre(x, 1.2, z, danno > 70 ? 3 : 1, ['#8b8fa3', '#a5a8ba'], 2.8, 0.2);
      else if (f === 'fungacci' || f === 'fungaia') fx.spore(x, 0.9, z, 3, '#ffd98a'); else if (f === 'corvi') fx.piume(x, 1.9, z, 1, '#5d5890', 2); else if (f === 'scudiero') fx.scintille(x, 1.1, z, 2, '#ffffff', '#ffd36a', 4, 0.32);
    }
    this.numeriCb?.(a.id, danno, c.lato, danno > 150 || da === 'martello' || da === 'falco' || da === 'meteora');
  }

  private impatto(e: Extract<Evento, { t: 'impatto' }>) {
    const fx = this.fx, S = this.suoni, q = SQUADRA[e.lato];
    switch (e.da) {
      case 'meteora': fx.scoppio(e.x, e.z, e.r, 2); fx.scossa(0.75); this.ferma = Math.max(this.ferma, 0.07); fx.metti({ x: e.x, y: 0.055, z: e.z, vita: 4, da: e.r * 1.4, a: e.r * 1.9, col: '#ff9a3a', col2: '#3a1a22', tex: 'crepa', terra: true, rot: fx.r() * 6 }); fx.pietre(e.x, 0.5, e.z, 18, ['#5a3340', '#7a4148', '#ff8a1e'], 7, 0.42); S.suona('botto', e.x); break;
      case 'gelo': fx.gelata(e.x, e.z, e.r); fx.scossa(0.2); S.suona('gelo', e.x); break;
      case 'strega': fx.scoppio(e.x, e.z, e.r * 0.72, 0.7); fx.scossa(0.08); S.suona('vampa', e.x); break;
      case 'zattera': case 'bombardiere': fx.scoppio(e.x, e.z, e.r * 0.85, 1); fx.pietre(e.x, 0.3, e.z, 5, ['#d9b77a', '#b39a74'], 4, 0.2); fx.scossa(0.16); S.suona('scoppio', e.x); break;
      case 'galeone': fx.colpo(e.x, 0.7, e.z, '#ffb347', 1.4); fx.polvere(e.x, e.z, 5, 0.6); fx.pietre(e.x, 0.3, e.z, 3, ['#d9b77a', '#b39a74'], 3.5, 0.16); S.suona('masso', e.x); break;
      case 'polena': fx.zampillo(e.x, e.z, 0.8); S.suona('tuffo', e.x); break;
      case 'coffa': fx.scintille(e.x, 0.9, e.z, 4, '#fff3c4', '#ffb347', 4, 0.35); fx.polvere(e.x, e.z, 2, 0.3); S.suona('punta', e.x); break;
      case 'golem': if (e.r) { fx.scoppio(e.x, e.z, e.r * 0.9, 1); fx.pietre(e.x, 1, e.z, 16, ['#8b8fa3', '#6c6f88', '#6fae4a'], 6, 0.5); fx.scossa(0.4); S.suona('scoppio', e.x); } else { fx.colpo(e.x, 1, e.z, '#ffd9a0', 1.8); fx.pietre(e.x, 0.6, e.z, 5, ['#b3a294', '#d8cbb8'], 4, 0.24); fx.polvere(e.x, e.z, 6, 0.8); fx.scossa(0.2); S.suona('masso', e.x); } break;
      case 'bruna': if (e.r < 2) { fx.colpo(e.x, 0.8, e.z, '#ffb13d', 1.6); fx.metti({ x: e.x, y: 0.05, z: e.z, vita: 0.4, da: 0.6, a: 3, col: '#fff2d0', tex: 'onda', terra: true, rot: fx.r() * 6 }); fx.polvere(e.x, e.z, 5, 0.7); fx.scossa(0.12); S.suona('martello', e.x); } break;
      case 'cinghiale': fx.colpo(e.x, 0.9, e.z, '#ffd9a0', 1.4); fx.polvere(e.x, e.z, 5, 0.6); fx.scossa(0.1); S.suona('masso', e.x); break;
      case 'talpa': fx.colpo(e.x, 0.8, e.z, '#ffe2b0', 1.1); fx.pietre(e.x, 0.5, e.z, 4, ['#b39a74', '#8b7a60'], 3.6, 0.18); S.suona('scavo', e.x); break;
      case 'castoro': fx.colpo(e.x, 0.9, e.z, '#ffd9a0', 1.3); fx.legni(e.x, 0.8, e.z, 2, 3, false, 0.3); S.suona('martello', e.x); break;
      case 'granchio': fx.colpo(e.x, 0.9, e.z, '#ffb98a', 1.4); fx.scintille(e.x, 0.9, e.z, 4, '#ffffff', '#ffb98a', 5, 0.35); fx.polvere(e.x, e.z, 3, 0.5); fx.scossa(0.06); S.suona('chela', e.x); break;
      case 'spettro': fx.colpo(e.x, 1.1, e.z, '#8dffe0', 1.3); S.suona('spada', e.x); break;
      case 'vesper': fx.colpo(e.x, 1, e.z, '#6fe3ff', 1); S.suona('punta', e.x); break;
      case 'scudiero': fx.colpo(e.x, 1.1, e.z, '#dfe9ff', 1.1); S.suona('spada', e.x); break;
      default: fx.colpo(e.x, 0.9, e.z, q.chiaro, 0.7); S.suona('punta', e.x);
    }
  }

  private lanciaMagia(e: Extract<Evento, { t: 'magia' }>) {
    this.fx.metti({ x: e.x, y: 0.08, z: e.z, vita: e.tra + 0.1, da: e.r * 2.3, a: e.r * 2.1, col: SQUADRA[e.lato].chiaro, tex: 'mira', terra: true, vr: 1.5, sale: 0.12 });
    const m = modello(e.carta, e.lato); m.radice.visible = false; this.scena.add(m.radice);
    this.meteore.push({ m, t: 0, tra: e.tra, x: e.x, z: e.z, id: e.carta, r: e.r, lato: e.lato }); this.suoni.suona(e.carta === 'gelo' ? 'brina' : e.carta === 'onda' ? 'getto' : 'fischio', e.x);
  }

  private suprema(e: Extract<Evento, { t: 'suprema' }>) {
    const a = this.attori.get(e.id); if (a) { a.suprema = 0.0001; a.gesto = -1; }
    this.arena.centraCosmo(e.x, e.z, e.eroe === 'bruna' ? (e.lato ? '#ff4a6a' : '#8a3cff') : e.lato ? '#c03cff' : '#2f7dff');
    this.cosmoT = e.eroe === 'bruna' ? 2.0 : 2.5; this.zoom = this.inVista(e.x, e.z) ? 1 : 0; this.zx = e.x; this.zz = e.z;
    this.suoni.suona('carica');
    if (e.eroe === 'bruna') { const m = monta(speciale('martello', e.lato)); this.scena.add(m.radice); this.martelli.push({ m, t: 0, x: e.x, z: e.z, giu: false, lato: e.lato }); }
  }
  private martellata(x: number, z: number, r: number) {
    const fx = this.fx;
    fx.scossa(1); this.ferma = 0.13; this.bn = 0.42; this.lenta = 0.35;
    fx.scoppio(x, z, r * 0.95, 2.4);
    for (const [k, c] of [[1, '#ffcf5a'], [1.35, '#ff7a3a']] as [number, string][]) fx.metti({ x, y: 0.06, z, vita: 5, da: r * 1.6 * k, a: r * 2.0 * k, col: c, col2: '#2a1a22', tex: 'crepa', terra: true, rot: fx.r() * 6 });
    fx.metti({ x, y: 0.08, z, vita: 0.8, da: r, a: r * 5.5, col: '#ffffff', tex: 'onda', terra: true, rot: 1 }); fx.metti({ x, y: 0.1, z, vita: 0.6, attesa: 0.12, da: r, a: r * 4, col: '#ffcf5a', tex: 'onda', terra: true, luce: true });
    fx.pietre(x, 0.6, z, 34, ['#8b7a60', '#b39a74', '#6c6f88', '#d8cbb8'], 9, 0.6);
    for (let i = 0; i < fx.n(12); i++) { const a = (i / 12) * 6.283; fx.metti({ x: x + Math.cos(a) * r * 0.75, y: 1.6, z: z + Math.sin(a) * r * 0.75, vita: 0.35, attesa: fx.r() * 0.25, da: 2.4, a: 3.4, alto: 2, col: '#ffffff', col2: '#ffcf5a', tex: 'fulmine', rot: fx.tra(-0.4, 0.4), luce: true }); }
    fx.fuoco(x, 0.2, z, r, 40); this.suoni.suona('suprema');
  }

  /** ognuno cade a modo suo */
  private cade(a: Attore, dt: number) {
    const f = a.c.figura, m = a.m, o = m.ossa, R = m.radice, fx = this.fx, t = a.muore / durataMorte(f), sp = Math.hypot(a.vx, a.vz) || 1, px = a.vx / sp, pz = a.vz / sp, S = a.s, via = stringi((t - 0.72) / 0.28);
    if (R.userData.y0 === undefined) R.userData.y0 = R.position.y; const y0 = R.userData.y0 as number, spinta = (k: number) => { R.position.x += px * dt * k * (1 - t); R.position.z += pz * dt * k * (1 - t); };
    const asse = new THREE.Vector3(pz || 0.001, 0, -px); m.u.tinta.value.set('#fff6e0'); m.u.lampo.value = Math.max(0, 0.6 - a.muore * 5) + via * 0.8; R.rotation.set(0, a.yaw, 0, 'YXZ'); R.scale.setScalar(S * (1 - entra(via)) + 0.001);
    const ginocchia = (k: number) => { for (const n of ['S', 'D']) { o[('gamba' + n) as Osso]?.rotation.set(-0.55 * k, 0, 0); o[('gamba' + n + '2') as Osso]?.rotation.set(2.0 * k, 0, 0); } R.position.y = y0 - 0.42 * S * k; if (o.testa) o.testa.rotation.x += 0.05 * k; };
    switch (f) {
      case 'golem': { // si sgretola: trema, si siede e resta un mucchio di sassi
        const k = dolce(stringi((t - 0.08) / 0.5)); R.position.x += Math.sin(a.muore * 70) * 0.05 * (1 - t); R.scale.set(S * (1 + k * 0.35), S * (1 - k * 0.8) + 0.001, S * (1 + k * 0.35)); if (via) R.scale.multiplyScalar(1 - via + 0.001); if (o.testa) o.testa.position.y -= k * 0.02;
        if (fx.r() < dt * 26) { fx.pietre(R.position.x + fx.tra(-0.8, 0.8), 1.6 * (1 - k) + 0.3, R.position.z + fx.tra(-0.6, 0.6), 1, ['#8b8fa3', '#6c6f88', '#6fae4a'], 2.2, 0.4); fx.polvere(R.position.x + fx.tra(-0.8, 0.8), R.position.z, 1, 0.8); } break; }
      case 'corvi': { // precipita in vite
        const k = entra(t); R.position.y = y0 - (y0 + 1.6 * S) * stringi(k * 1.15); spinta(3); R.rotation.set(1.1 * esci(t * 2), a.yaw + a.muore * 15, 0.7, 'YXZ'); if (fx.r() < dt * 16) fx.piume(R.position.x, R.position.y + 1.6, R.position.z, 1, '#5d5890', 1.6); break; }
      case 'strega': { // si avvita e se la portano via le sue fiamme
        const k = dolce(t); R.position.y = y0 + k * 1.1; R.rotation.y = a.yaw + entra(t) * 13; R.scale.set(S * (1 - entra(t) * 0.92), S * (1 + k * 0.25 - via), S * (1 - entra(t) * 0.92)); for (let i = 0; i < 1; i++) { const q = a.muore * 13 + fx.r(); fx.metti({ x: R.position.x + Math.cos(q) * 0.6, y: y0 + fx.tra(0.2, 2.2), z: R.position.z + Math.sin(q) * 0.6, vy: 2, vita: 0.4, da: 0.8, a: 0.1, col: '#ffd0ff', col2: '#b03cff', tex: 'fiamma', luce: true }); } break; }
      case 'fungacci': { // si gonfia e scoppia in spore
        const k = stringi(t / 0.55); R.scale.setScalar(S * (k < 1 ? 1 + esci(k) * 0.45 + Math.sin(a.muore * 60) * 0.05 : 0.001)); if (k >= 1 && !R.userData.b) { R.userData.b = 1; fx.spore(R.position.x, 0.8, R.position.z, 10, SQUADRA[a.c.lato].chiaro); } break; }
      case 'cinghiale': { // slitta sul fianco sollevando terra
        spinta(7); R.rotateOnWorldAxis(new THREE.Vector3(Math.sin(a.yaw), 0, Math.cos(a.yaw)), esci(t * 1.6) * 1.45); R.position.y = Math.sin(stringi(t * 2) * Math.PI) * 0.5; if (t < 0.6 && fx.r() < dt * 30) fx.polvere(R.position.x, R.position.z, 1, 0.55); break; }
      case 'medusa': { // si sgonfia e sale come una bolla
        const k = esci(t); R.position.y = y0 + k * 1.6; R.scale.set(S * (1 + k * 0.35) * (1 - via) + 0.001, S * (1 - k * 0.55) * (1 - via) + 0.001, S * (1 + k * 0.35) * (1 - via) + 0.001); if (fx.r() < dt * 24) fx.metti({ x: R.position.x + fx.tra(-0.6, 0.6), y: R.position.y + fx.tra(0.6, 1.8), z: R.position.z + fx.tra(-0.4, 0.4), vy: 1.6, vita: 0.7, da: 0.4, a: 0.7, col: '#eafcff', col2: SQUADRA[a.c.lato].chiaro, tex: 'bolla', alfa: 0.9 }); break; }
      case 'spettro': { // torna fumo
        const k = dolce(t); R.position.y = y0 + k * 1.3; R.rotation.y = a.yaw + k * 5; R.scale.set(S * (1 - k * 0.7) * (1 - via) + 0.001, S * (1 + k * 0.7) * (1 - via) + 0.001, S * (1 - k * 0.7) * (1 - via) + 0.001); m.u.tinta.value.set('#8dffe0'); m.u.lampo.value = 0.3 + k * 0.7; if (fx.r() < dt * 30) fx.metti({ x: R.position.x + fx.tra(-0.5, 0.5), y: R.position.y + fx.tra(0.1, 1.6), z: R.position.z, vy: 1.4, vita: 0.6, da: 0.7, a: 1.3, col: '#dffff4', col2: '#4fbfae', tex: 'fumo', alfa: 0.55, rot: fx.r() * 6 }); break; }
      case 'granchio': { // si ribalta a pancia in su e scalcia
        const k = esci(stringi(t * 2.2)); R.position.y = Math.sin(stringi(t * 2.2) * Math.PI) * 1.1 + k * 0.95 * S; spinta(2.5); R.rotateOnWorldAxis(new THREE.Vector3(Math.sin(a.yaw), 0, Math.cos(a.yaw)), k * Math.PI); for (const [i, n] of (['gambaS', 'gambaD', 'gambaS2', 'gambaD2'] as Osso[]).entries()) o[n]?.rotation.set(0, 0, Math.sin(a.muore * 26 + i * 1.6) * 0.4); break; }
      case 'talpa': { // gira su sé stessa e si tappa la buca
        const k = entra(t); R.position.y = y0 - k * 2.1 * S; R.rotation.y = a.yaw + k * 9; if (t < 0.8 && fx.r() < dt * 26) { fx.pietre(R.position.x, 0.2, R.position.z, 1, ['#8b7a60', '#b39a74'], 3, 0.2); fx.polvere(R.position.x, R.position.z, 1, 0.6); } break; }
      case 'bruna': case 'vesper': { // un ginocchio a terra, poi diventa luce
        const k = dolce(t * 2.6); ginocchia(k); spinta(1.2); if (o.busto) o.busto.rotation.x += 0.03 * k; const s = entra(stringi((t - 0.5) / 0.5)); m.u.lampo.value = s; R.position.y += s * 0.9; R.scale.set(S * (1 - s * 0.75), S * (1 + s * 0.5) * (1 - via) + 0.001, S * (1 - s * 0.75)); if (t > 0.4) fx.metti({ x: R.position.x + fx.tra(-0.5, 0.5), y: fx.tra(0.2, 2), z: R.position.z + fx.tra(-0.5, 0.5), vy: fx.tra(2, 5), vita: 0.6, da: 0.45, a: 0.08, col: '#ffffff', col2: f === 'bruna' ? '#ffc23c' : '#6fe3ff', tex: 'stella', luce: true }); break; }
      case 'scudiero': case 'arcieri': { // cede sulle ginocchia e poi va giù lungo
        ginocchia(dolce(t * 3)); const k = entra(stringi((t - 0.25) / 0.35)); spinta(2); R.rotateOnWorldAxis(asse, k * 1.45); if (k >= 1 && !R.userData.b) { R.userData.b = 1; fx.polvere(R.position.x + px, R.position.z + pz, 5, 0.55); } R.position.y += k * 0.42 * S; break; }
      default: { // sbalzato: vola, ricade, rimbalza
        spinta(5); const k = stringi(t / 0.6); R.position.y = y0 * (1 - entra(k)) + Math.sin(k * Math.PI) * 1.0; R.rotateOnWorldAxis(asse, esci(k) * 1.5); }
    }
  }
  private morte(c: Corpo) {
    const a = this.attori.get(c.id); if (!a) return;
    this.attori.delete(c.id); const fx = this.fx, q = SQUADRA[c.lato];
    if (c.genere === 'torre') {
      const g = c.figura === 'galeone'; fx.scossa(g ? 0.8 : 0.5); this.ferma = 0.09; this.lenta = g ? 1.5 : 0.3; this.suoni.suona('scricchiolio', c.x); this.suoni.suona('scoppio', c.x);
      fx.legni(c.x, 1.6, c.z, g ? 26 : 14, 6.5); fx.metti({ x: c.x, y: 1.5, z: c.z, vita: 0.25, da: 2, a: g ? 9 : 5, col: '#ffffff', col2: '#ffb347', tex: 'stella', luce: true });
      if (a.guardia) { const h = a.guardia; h.radice.removeFromParent(); const v = new THREE.Vector3(GUARDIA[c.figura]!.x * (c.lato ? 1 : -1), GUARDIA[c.figura]!.y, 0); h.radice.position.set(c.x + v.x, v.y, c.z); this.scena.add(h.radice); const s = GUARDIA[c.figura]!.s; this.morti.push({ ...a, m: h, guardia: undefined, s, muore: 0.0001, vx: (c.x > 0 ? -1 : 1) * 3, vz: 0 }); a.guardia = undefined; }
      this.affondi.push({ m: a.m, c, t: 0, dura: g ? 2.6 : c.figura === 'coffa' ? 1.15 : 1.6, s: a.m.radice.scale.x, ry: a.m.radice.rotation.y, fatto: 0 }); return;
    }
    if (c.genere === 'edificio') { if (c.figura === 'balestra' || c.figura === 'tamburo') fx.legni(c.x, 1, c.z, 14, 5); else { fx.pietre(c.x, 1, c.z, 9, ['#ffe7c2', '#6d4b3c', q.base], 5, 0.36); fx.spore(c.x, 1.2, c.z, 14, '#ffd98a'); } fx.polvere(c.x, c.z, 10, 1.1); fx.scossa(0.2); this.suoni.suona('crepa', c.x); a.m.butta(); return; }
    if (c.genere === 'eroe') { fx.scossa(0.4); this.ferma = 0.08; fx.metti({ x: c.x, y: 1.2, z: c.z, vita: 0.5, da: 1, a: 6, col: '#ffffff', col2: '#ffc23c', tex: 'stella', luce: true }); for (let i = 0; i < 14; i++) fx.metti({ x: c.x, y: 1, z: c.z, vx: fx.tra(-3, 3), vy: fx.tra(2, 7), vz: fx.tra(-3, 3), g: 5, vita: fx.tra(0.8, 1.6), da: 0.5, a: 0.1, col: '#ffe48a', col2: '#ff9a2e', tex: 'stella', luce: true }); this.suoni.suona('eroeMorto', c.x); }
    else this.suoni.suona('via', c.x);
    if (c.figura === 'golem') fx.pietre(c.x, 1.4, c.z, 6, ['#8b8fa3', '#6c6f88', '#6fae4a'], 4.5, 0.5);
    if (c.figura === 'corvi') fx.piume(c.x, 1.8, c.z, 9, '#5d5890');
    a.muore = 0.0001; this.morti.push(a);
  }

  anteprima(id?: IdCarta, x = 0, z = 0, ok = true, dt = 0.016, pronta = -1) {
    const u = this.arena.zona.uniforms, magia = !!id && CARTE[id].tipo === 'magia', attende = pronta >= 0;
    u.k.value += ((id && !magia && !attende ? 1 : 0) - u.k.value) * 0.25;
    if (this.fant && this.fant.id !== id) { this.fant.m.forEach((m) => m.butta()); this.fant = undefined; }
    if (!id) return;
    if (this.p) { const giu = (cx: number) => !this.p!.corpi.some((c) => c.genere === 'torre' && c.lato === 1 && c.corsia === cx); u.lib.value.set(+giu(-1), +giu(0), +giu(1)); }
    const carta = CARTE[id], n = carta.quanti ?? 1, S = SCALA[id] ?? 1;
    if (!this.fant) { this.fant = { id, x, z, t: 0, vx: 0, vz: 0, m: magia ? [] : Array.from({ length: n }, () => modello(id, 0)) }; this.fant.m.forEach((m) => this.scena.add(m.radice)); }
    // la figura insegue il dito, dondola con la velocità e si muove già da viva
    const F = this.fant, k = 1 - Math.exp(-dt * 26), ox = F.x, oz = F.z; F.t += dt; F.x += (x - F.x) * k; F.z += (z - F.z) * k; const d = Math.max(0.008, dt); F.vx += ((F.x - ox) / d - F.vx) * 0.2; F.vz += ((F.z - oz) / d - F.vz) * 0.2;
    const nasce = molla(stringi(F.t / 0.32));
    F.m.forEach((m, j) => {
      const a = (j / n) * 6.283 + (n === 2 ? 0 : 0.6), r = n > 1 ? 0.55 + n * 0.06 : 0; this.riposa(m); const P = posa(id, m, { t: F.t + j * 0.7, fase: 0, va: 0, colpo: 0, serie: 0 });
      m.radice.position.set(F.x + Math.cos(a) * r, (attende ? 0.05 : 0.45 + Math.sin(F.t * 5 + j) * 0.09) + P.y, F.z + Math.sin(a) * r); m.radice.rotation.set(stringi(F.vz * 0.045, -0.45, 0.45) * -1, Math.PI, stringi(F.vx * 0.05, -0.5, 0.5), 'YXZ'); m.radice.scale.setScalar(S * (0.3 + 0.7 * nasce));
      m.u.tinta.value.set(ok ? (attende ? '#d9a6ff' : '#bff6ff') : '#ff4a4a'); m.u.lampo.value = !ok ? 0.65 : attende ? 0.75 - pronta * 0.6 : 0.22;
    });
    const R = carta.magia?.raggio ?? 0, c = !ok ? '#ff5a5a' : attende ? '#d08aff' : '#ffffff', batte = 1 + Math.sin(F.t * 7) * 0.04;
    this.istante({ x, y: 0.09, z, da: (R ? R * 2.2 : 1.6 + n * 0.25) * batte, col: c, tex: 'mira', rot: F.t });
    if (R && !attende) this.istante({ x, y: 0.085, z, da: R * 1.5 * batte, col: carta.id === 'gelo' ? '#8fe9ff' : carta.id === 'onda' ? '#5fd8f0' : '#ff9a3a', tex: 'rune', rot: -F.t * 1.4, alfa: 0.8 });
    if (carta.magia?.corre && !attende) for (let i = 1; i < 4; i++) this.istante({ x, y: 0.085, z: z - (i / 3) * carta.magia.corre + Math.sin(F.t * 6 - i) * 0.12, da: R * 2 * (1 - i * 0.12), col: '#bff2fb', tex: 'onda', rot: Math.PI, alfa: 0.75 - i * 0.14 });
    const portata = carta.ritmo ?? carta.corpo?.cura?.raggio; if (portata && !attende) this.istante({ x, y: 0.08, z, da: portata * 2.2, col: carta.ritmo ? '#ffb13d' : '#7dffc8', tex: 'mira', rot: -F.t * 0.3, alfa: 0.7 });
    // per chi tira da lontano si vede fin dove arriva
    if (carta.corpo && carta.corpo.gittata > 3 && !attende) this.istante({ x, y: 0.08, z, da: (carta.corpo.gittata + carta.corpo.raggio + 0.5) * 2.25, col: '#ffffff', tex: 'mira', rot: -F.t * 0.2, alfa: 0.45 });
  }
  /** segno a terra che dura un fotogramma */
  private istante(o: Omit<Grano, 'vita'>) { this.fx.metti({ ...o, vita: 1, terra: true, attimo: true }); }
  /** strada dell'eroe: puntini fino alla meta, o cerchio rosso sul nemico scelto */
  private guida() {
    const p = this.p; if (!p || this.casa || p.fase === 'finita') return; const e = p.eroe(0), o = e?.ordine; if (!e || !o || e.nasce > 0) return;
    const b = o.chi ? p.corpo(o.chi) : undefined, meta = o.chi ? b : o; if (!meta || (!b && o.fermo)) return;
    if (b) this.istante({ x: b.x, y: 0.1, z: b.z, da: (b.c.raggio + (b.c.mezza ?? 0) * 0.5) * 2.6 + 0.9 + Math.sin(this.t * 7) * 0.12, col: '#ff5a4a', tex: 'mira', rot: this.t * 1.5 });
    else this.istante({ x: o.x, y: 0.1, z: o.z, da: 1.8 + Math.sin(this.t * 7) * 0.14, col: '#ffffff', tex: 'mira', rot: this.t * 1.5 });
    let x = e.x, z = e.z, resto = 1.1 - ((this.t * 2.4) % 0.8), q = 0; if (b && Math.hypot(b.x - x, b.z - z) < e.c.gittata + b.c.raggio + 1) return;
    for (const v of p.strada(e, meta.x, meta.z)) { const L = Math.hypot(v.x - x, v.z - z); for (; resto < L && q < 40; resto += 0.8, q++) this.istante({ x: x + ((v.x - x) * resto) / L, y: 0.11, z: z + ((v.z - z) * resto) / L, da: 0.62, col: b ? '#ff6a4a' : '#ffffff', tex: 'moneta' as const, alfa: 0.95 }); resto -= L; x = v.x; z = v.z; }
  }
  bandiera(x: number, z: number) { for (let i = 0; i < 2; i++) this.fx.metti({ x, y: 0.09, z, vita: 0.5, attesa: i * 0.12, da: 2.2, a: 0.7, col: '#ffe48a', tex: 'mira', terra: true, vr: 3 }); this.fx.metti({ x, y: 0.9, z, vita: 0.4, da: 0.4, a: 1.4, col: '#ffffff', col2: '#ffc23c', tex: 'stella', luce: true }); }

  /** quanto corre il tempo della partita: si ferma un attimo sui colpi grossi */
  tempo(dt: number) { if (this.ferma > 0) { this.ferma -= dt; return 0; } if (this.lenta > 0) { this.lenta -= dt; return 0.35; } return 1; }

  // ---------- fotogramma ----------

  disegna(dt: number, k: number) {
    this.t += dt;
    const p = this.p, fx = this.fx, fermo = this.ferma > 0 ? 0 : 1, dv = dt * fermo * (this.lenta > 0 ? 0.35 : 1);
    if (p) for (const c of p.corpi) if (!this.attori.has(c.id)) this.entra(c);
    for (const a of this.attori.values()) this.muovi(a, dv, k);
    for (const a of this.morti) {
      a.muore += dt; this.cade(a, dt);
      if (a.muore >= durataMorte(a.c.figura)) { const R = a.m.radice; if (!['golem', 'strega'].includes(a.c.figura)) this.fx.anima(R.position.x, 1.1, R.position.z, SQUADRA[a.c.lato].chiaro, a.c.c.massa > 5 ? 1.7 : 1); a.m.butta(); }
    }
    this.morti = this.morti.filter((a) => a.muore < durataMorte(a.c.figura));
    if (p) { this.proiettili(p, k); this.atmosfera(dt); this.dettaglio(p); }
    this.speciali(dv, k);
    if (this.casa) { const c = this.casa; c.s += dt; this.riposa(c.m); const R = posa(c.id, c.m, { t: c.s, fase: 0, va: 0, colpo: 0, serie: 0 }); c.m.radice.position.y = R.y; }
    this.guida(); this.telecamera(dt); this.affonda(dv);
    if (this.casa) this.barre.n = 0;
    this.barre.chiudi();
    fx.passo(dv);
    this.arena.passo(this.t, dv, p, fx, (i, z) => { let s = 0; for (const a of this.attori.values()) { const c = a.c; if (!c.c.vola && Math.abs(c.x - PONTI[i].x) < PONTI[i].l + 0.2 && Math.abs(c.z - z) < 0.5) s += Math.min(1.6, c.c.massa / 6); } return Math.min(1.8, s); });

    // il cielo cambia durante le supreme
    this.cosmoT = Math.max(0, this.cosmoT - dv); this.cosmo += ((this.cosmoT > 0 ? 1 : 0) - this.cosmo) * Math.min(1, dt * (this.cosmoT > 0 ? 2.6 : 5)); if (this.cosmo < 0.01 && !this.cosmoT) this.cosmo = 0;
    this.arena.cosmo.uniforms.k.value = this.cosmo;
    const f = this.cosmo, A = this.aria; this.sole.intensity = A.fs - f * A.fs * 0.55; this.cielo.intensity = A.fc - f * 0.2; this.sole.color.set(A.sole).lerp(new THREE.Color('#b9a0ff'), f); this.cielo.color.set(A.su).lerp(new THREE.Color('#9a7bff'), f);
    (this.scena.background as THREE.Color).set(A.cielo).lerp(new THREE.Color('#160a34'), f); this.scena.fog!.color.copy(this.scena.background as THREE.Color);
    this.bn = Math.max(0, this.bn - dt); const filtro = this.bn > 0 ? 'grayscale(1) contrast(1.55) brightness(1.12)' : ''; if (this.tela.style.filter !== filtro) this.tela.style.filter = filtro;

    // camera: scossa e avvicinamento
    this.zoom = Math.max(0, this.zoom - dv / 1.7); const z = Math.sin(dolce(1 - this.zoom) * Math.PI) * (this.zoom > 0 ? 1 : 0), tr = this.scosse ? fx.trauma * fx.trauma : 0, T = this.t * 30;
    const vx = this.casa ? 0 : (this.zx - this.fuoco.x) * z * 0.3, vz = this.casa ? 0 : (this.zz - this.fuoco.z) * z * 0.3, vic = 1 - z * 0.1;
    this.cam.position.set(this.guarda.x + (this.base.x - this.guarda.x) * vic + vx + Math.sin(T * 1.7) * tr * 0.6, this.guarda.y + (this.base.y - this.guarda.y) * vic + Math.sin(T * 2.3) * tr * 0.45, this.guarda.z + (this.base.z - this.guarda.z) * vic + vz);
    if (this.casa) this.cam.position.x += Math.sin(this.t * 0.25) * 0.35;
    this.cam.lookAt(this.guarda.x + vx, this.guarda.y, this.guarda.z + vz); this.cam.rotateZ(Math.sin(T * 1.1) * tr * 0.025);
    this.r.render(this.scena, this.cam);
  }

  /** l'aria dell'arena: fiocchi, lucciole, spruzzi. Pochi, e solo dove si guarda */
  private atmosfera(dt: number) {
    const fx = this.fx, c = this.arena.tema; if (this.casa || c === 'isola') return; const l = this.limiti(), x = this.fuoco.x + fx.tra(-1, 1) * (l.hx + 1), z = this.fuoco.z + fx.tra(-1, 1) * (l.hz + 2);
    if (c === 'neve' && fx.r() < dt * 15) fx.metti({ x, y: 6, z, vx: fx.tra(-0.6, 0.3), vy: -1.7, vz: fx.tra(-0.2, 0.3), vita: 3.4, da: fx.tra(0.14, 0.3), a: 0.16, col: '#ffffff', tex: 'fiocco', alfa: 0.85, vr: fx.tra(-1, 1), rot: fx.r() * 6 });
    if (c === 'notte' && fx.r() < dt * 5) fx.metti({ x, y: fx.tra(0.4, 1.8), z, vx: fx.tra(-0.5, 0.5), vy: fx.tra(-0.1, 0.35), vz: fx.tra(-0.5, 0.5), vita: fx.tra(1.6, 2.8), da: 0.1, a: 0.42, col: '#fff6b0', col2: '#b8ff7a', tex: 'alone', luce: true });
    if (c === 'marea' && fx.r() < dt * (this.arena.livello > 0.3 || this.p?.marea.detto ? 20 : 4)) fx.metti({ x, y: -0.1 + this.arena.livello * 0.4, z: fx.tra(-1.4, 1.4), vy: fx.tra(0.5, 1.4), vita: 0.9, da: 0.15, a: 0.36, col: '#f2fffb', tex: 'bolla', alfa: 0.85 });
  }
  /** figure leggere quando sono piccole o quando sono tante: una conversione per fotogramma, così non c'è scatto */
  private dettaglio(p: Partita) {
    const fitte = this.peso > 0 || this.scala * this.r.getPixelRatio() < 30 || p.corpi.length > 26; let una = true;
    for (const a of this.attori.values()) {
      const g = a.m.radice.userData, M = a.m.mesh, piena = (g.piena ??= M.geometry) as THREE.BufferGeometry, torre = a.c.genere === 'torre', vuole = fitte && (!torre || this.peso > 0 || this.scala * this.r.getPixelRatio() < 30);
      if (!vuole) { M.geometry = piena; continue; } if (M.geometry !== piena) continue; if (!haLeggera(piena)) { if (!una) continue; una = false; } M.geometry = leggera(piena);
    }
  }
  private riposa(m: Modello) { for (const k in m.ossa) { const b = m.ossa[k as Osso]!; b.rotation.set(0, 0, 0); b.position.copy(m.riposo[k as Osso]!); } }

  /** le pose non scattano mai: ogni osso raggiunge la sua, così capelli e mantelli restano un attimo indietro */
  private ammorbida(a: Attore, m: Modello, k: number) { for (const n in m.ossa) { const b = m.ossa[n as Osso]!, p = (b.userData.q ??= b.quaternion.clone()) as THREE.Quaternion; p.slerp(b.quaternion, n === 'extra' || n === 'extra2' ? k * 0.45 : k); b.quaternion.copy(p); } void a; }
  private molleggia(a: Attore, dt: number) { const K = 190, C = 15, n = 2, h = dt / n; for (let i = 0; i < n; i++) { a.vx += (-a.sx * K - a.vx * C) * h; a.vz += (-a.sz * K - a.vz * C) * h; a.sx += a.vx * h; a.sz += a.vz * h; } }
  private inclina(a: Attore, forza: number) { const R = a.m.radice, l = Math.hypot(a.sx, a.sz); if (l > 0.002) R.rotateOnWorldAxis(new THREE.Vector3(a.sz / l, 0, -a.sx / l), Math.min(0.5, l * forza)); }

  private muovi(a: Attore, dt: number, k: number) {
    const { c, m } = a, o = m.ossa, fx = this.fx, gelato = c.gelo > 0, d = gelato ? 0 : dt;
    a.t += d; a.nato += dt; a.botta = Math.max(0, a.botta - dt * 7); a.schiaccia = Math.max(0, a.schiaccia - dt * 5); a.rinculo = Math.max(0, a.rinculo - dt * 3.2); this.molleggia(a, dt);
    m.u.lampo.value = a.botta * 0.7; m.u.tinta.value.set('#ffffff');
    m.u.gelo.value += ((gelato ? 1 : 0) - m.u.gelo.value) * Math.min(1, dt * 9);
    const x = mischia(c.px, c.x, k), z = mischia(c.pz, c.z, k), R = m.radice, f = c.figura, vola = !!c.c.vola;
    // colpo: carica lenta, scatto veloce, ritorno morbido
    let colpo = 0;
    if (a.gesto >= 0) { a.gesto += d; const w = a.lungo, q = a.gesto; colpo = curvaColpo(q, w); if (q > w + 0.4 || (c.colpo < 0 && q < w * 0.7 && q > 0.1)) { a.gesto = -1; if (q < w * 0.7) colpo = 0; } }
    const y0 = Math.atan2(c.dx, c.dz); let dy = y0 - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (c.c.velocita || c.genere === 'torre' || f === 'balestra') a.yaw += dy * Math.min(1, d * 12);
    if (c.genere === 'torre') { this.torre(a, d, colpo); return; }
    const cam = c.muove && !gelato && c.stordito <= 0 && c.nasce <= 0; if (cam) a.fase += (d * c.c.velocita * (PASSI[f] ?? 5)) / a.s;
    // sottoterra: resta solo la scia di terra smossa; invisibile: solo qualche ricciolo di nebbia, se è nemico
    if (a.atterrato && (c.nascosto === 2 || (c.nascosto === 1 && c.lato === 1))) {
      R.visible = false; a.passo = 0; if (!this.inVista(x, z, 2) || this.casa) return;
      if (c.nascosto === 2) { const acqua = Math.abs(z) < FIUME; if (fx.r() < d * 22) { if (acqua) fx.metti({ x: x + fx.tra(-0.4, 0.4), y: 0, z: z + fx.tra(-0.4, 0.4), vy: 1.2, vita: 0.6, da: 0.16, a: 0.4, col: '#eafcff', tex: 'bolla' }); else { fx.pietre(x + fx.tra(-0.4, 0.4), 0.05, z + fx.tra(-0.3, 0.3), 1, ['#8b7a60', '#b39a74', '#6a4a38'], 2.2, 0.2); fx.polvere(x + fx.tra(-0.3, 0.3), z + fx.tra(-0.3, 0.3), 1, 0.45); } } if (!acqua && fx.r() < d * 7) fx.metti({ x: x + fx.tra(-0.15, 0.15), y: 0.045, z, vita: 1.8, da: 1.1, a: 0.9, col: '#6a4a38', tex: 'crepa', terra: true, alfa: 0.75, rot: fx.r() * 6 }); this.istante({ x, y: 0.07, z, da: 1.3 + Math.sin(a.t * 12) * 0.12, col: SQUADRA[c.lato].chiaro, tex: 'mira', rot: a.t * 2, alfa: 0.7 }); }
      else if (fx.r() < d * 5) fx.metti({ x: x + fx.tra(-0.4, 0.4), y: fx.tra(0.2, 0.9), z, vy: 0.5, vita: 0.9, da: 0.5, a: 1.1, col: '#dffff4', col2: '#9fd8d0', tex: 'fumo', alfa: 0.28, rot: fx.r() * 6 });
      return;
    }
    if (c.nascosto === 1) { m.u.tinta.value.set('#8dffe0'); m.u.lampo.value = 0.5 + Math.sin(a.t * 4) * 0.12; }
    if (c.lavora > 0) { const q = (a.t * 1.7) % 1; colpo = curvaColpo(q * 0.75, 0.42, 0.3); if (a.passo < 0 && colpo >= 0) { fx.legni(x, 0.4, z - Math.sign(z) * 0.9, 2, 3, true, 0.3); fx.scintille(x, 0.5, z - Math.sign(z) * 0.9, 3, '#ffffff', '#ffc23c', 4, 0.35); this.suoni.suona('martello', x); } }
    if (c.ritmo > 0 && cam && fx.r() < d * 7) fx.metti({ x: x + fx.tra(-0.35, 0.35), y: fx.tra(0.2, 1.2), z, vx: -c.dx * 2.5, vz: -c.dz * 2.5, vita: 0.3, da: 0.9, a: 0.2, col: '#ffe2a0', col2: '#ff8a2e', tex: 'scia', lungo: true, luce: true });
    R.visible = !(this.casa && c.genere === 'eroe') && this.inVista(x, z, 5); if (!R.visible) { a.passo = colpo; if (a.nato > 1.2) a.atterrato = true; return; }

    // supreme: la stessa arma, il gesto più grande che ha
    let y = 0, sy = 1, dietro = 0, rx = 0, ry = 0, sc = 1;
    if (a.suprema > 0) {
      a.suprema += d; const t = a.suprema;
      if (f === 'bruna') { colpo = t < 1.02 ? -esci((t - 0.15) / 0.35) : t < 1.2 ? -1 + 2 * entra((t - 1.02) / 0.18) : 1 - dolce((t - 1.4) / 0.3); y += t < 0.35 ? 0 : t < 1.2 ? Math.sin(stringi((t - 0.35) / 0.85) * Math.PI) * 2.8 : 0; sy = t < 0.35 ? 1 - 0.18 * esci(t / 0.35) : t < 1.2 ? 1.05 : 1 - 0.2 * (1 - dolce((t - 1.2) / 0.4)); }
      else { colpo = t < 1.2 ? -esci(t / 0.3) : 1 - dolce((t - 1.2) / 0.5); y += t < 1.2 ? Math.sin(stringi(t / 1.2) * Math.PI * 0.5) * 0.9 : 0.9 * (1 - dolce((t - 1.2) / 0.5)); }
      if (t < 1.15) for (let i = 0; i < 2; i++) { const an = fx.r() * 6.283, D = fx.tra(1.5, 3.2), cl = f === 'bruna' ? '#ffcf5a' : '#6fe3ff'; fx.metti({ x: x + Math.cos(an) * D, y: fx.tra(0.2, 2.8), z: z + Math.sin(an) * D, vx: -Math.cos(an) * D * 2.6, vy: 0.5, vz: -Math.sin(an) * D * 2.6, vita: 0.36, da: 0.75, a: 0.15, col: '#ffffff', col2: cl, tex: f === 'bruna' ? 'scia' : i ? 'piuma' : 'scia', lungo: true, luce: true }); }
      if (t < 1.2) this.istante({ x, y: 0.09, z, da: 4.4, col: f === 'bruna' ? '#ffcf5a' : '#8fe9ff', tex: 'rune', rot: this.t * 2 });
      if (t > 1.7) a.suprema = 0;
    }
    this.riposa(m);
    const P = posa(f, m, { t: a.t, fase: a.fase, va: cam ? 1 : 0, colpo, serie: a.serie }); y += P.y; sy *= P.sy; dietro -= P.avanti;
    if (f === 'fungaia' && c.prossimo < 0.6) sy += Math.sin((0.6 - c.prossimo) * 18) * 0.09;
    // il momento in cui l'arma passa: falce di luce
    if (a.passo < 0 && colpo >= 0 && colpo !== 0) {
      const X = x + Math.sin(a.yaw) * 0.9, Z = z + Math.cos(a.yaw) * 0.9, verso = Math.atan2(c.dx, -c.dz);
      if (f === 'scudiero') fx.fendente(X, 1.35, Z, (a.serie % 2 ? 0.9 : -0.5) - verso, 2.7, SQUADRA[c.lato].chiaro);
      if (f === 'bruna' && a.suprema <= 0) fx.fendente(X, 1.6, Z, 0.5 - verso, 3.4, '#ffcf5a');
      if (f === 'spettro') fx.fendente(X, 1.5, Z, 0.4 - verso, 3.1, '#8dffe0');
      if (f === 'granchio') fx.fendente(X, 1, Z, (a.serie % 2 ? 0.8 : -0.4) - verso, 2.3, '#ffc9a0');
      if (f === 'corvi') fx.fendente(X, 1.8, Z, -verso, 1.7, '#dcd6ff');
    }
    a.passo = colpo;
    if (f === 'strega' && colpo < -0.3) fx.metti({ x: x + Math.sin(a.yaw - 0.6) * 0.5, y: 2.6 + y, z: z + Math.cos(a.yaw - 0.6) * 0.5, vy: 1, vita: 0.2, da: -colpo * 0.9, a: 0.2, col: '#ffe28a', col2: '#ff5a1f', tex: 'fiamma', rot: fx.tra(-0.5, 0.5), luce: true });
    if (f === 'tamburo' && !this.casa) { const b = Math.floor(a.t * 3.8); if (b !== a.orma) { a.orma = b; this.suoni.suona('tamburo', x); fx.metti({ x, y: 1.55, z, vita: 0.22, da: 0.8, a: 2, col: '#fff0c8', tex: 'onda', terra: true, rot: fx.r() * 6 }); if (b % 2 === 0) fx.metti({ x, y: 0.08, z, vita: 0.7, da: 1.5, a: CARTE.tamburo.ritmo! * 2.1, col: SQUADRA[c.lato].chiaro, tex: 'onda', terra: true, alfa: 0.55, rot: fx.r() * 6 }); } }
    if ((f === 'spettro' || f === 'granchio') && cam && Math.abs(z) < FIUME && fx.r() < d * 14) fx.spruzzo(x, z, 1, 2.4); if (f === 'granchio') y -= dolce(stringi((FIUME + 0.35 - Math.abs(z)) / 0.7)) * 0.85;
    if (f === 'cinghiale') {
      if (cam && fx.r() < d * 9) fx.polvere(x - c.dx * 0.7, z - c.dz * 0.7, 1, 0.42);
      if (Math.abs(z) < FIUME + 0.5) { const t = stringi((z + FIUME + 0.5) / (2 * FIUME + 1)); y += Math.sin(t * Math.PI) * 1.7; rx += (t - 0.5) * 0.9 * -Math.sign(c.dz || 1); }
    }
    // passo pesante: uno sbuffo a ogni piede
    if (cam && !vola && f !== 'golem' && f !== 'cinghiale') { const o2 = Math.floor(a.fase / Math.PI); if (o2 !== a.orma) { a.orma = o2; if (c.c.massa > 3 || c.genere === 'eroe') fx.polvere(x - c.dx * 0.25, z - c.dz * 0.25, 1, 0.3); } }
    // nelle curve si piega verso l'interno; quando riceve un ordine scatta
    a.curva += (stringi((cam ? dy : 0) * 0.5, -0.32, 0.32) - a.curva) * Math.min(1, d * 9); a.scatto = Math.max(0, a.scatto - d * 3.4);
    if (a.scatto > 0) { const h = 1 - a.scatto; y += Math.sin(h * Math.PI) * 0.34; sy *= 1 + Math.sin(h * Math.PI * 2) * -0.13; rx += Math.sin(h * Math.PI) * 0.16; }
    // il colpo subito piega busto e testa, non solo il corpo intero
    if (a.schiaccia > 0.05 && a.suprema <= 0) { const av = a.bx * Math.sin(a.yaw) + a.bz * Math.cos(a.yaw), la = a.bx * Math.cos(a.yaw) - a.bz * Math.sin(a.yaw), h = a.schiaccia; if (o.busto) { o.busto.rotation.x += av * h * 0.34; o.busto.rotation.z -= la * h * 0.3; } if (o.testa) { o.testa.rotation.x -= av * h * 0.3; o.testa.rotation.z -= la * h * 0.32; } }
    // fine partita: chi vince salta e alza le armi, chi perde abbassa la testa
    if (this.festa >= 0 && c.genere !== 'edificio') {
      const h = this.t * 5.4 + a.gira;
      if (c.lato === this.festa) { y += Math.abs(Math.sin(h)) * (f === 'golem' ? 0.22 : 0.55); sy *= 1 + Math.cos(h * 2) * -0.05; esulta(f, a.m, h); }
      else { if (o.testa) { o.testa.rotation.x += 0.5; o.testa.rotation.y += Math.sin(this.t * 2 + a.gira) * 0.18; } if (o.busto) o.busto.rotation.x += 0.2; }
    }
    if (f === 'golem' && cam && Math.sign(Math.sin(a.fase)) !== Math.sign(Math.sin(a.fase - d * c.c.velocita * 2.4))) { fx.polvere(x, z, 4, 0.6); fx.scossa(0.05); this.suoni.suona('passo', x); }

    // entrata in campo: ognuno a modo suo
    if (a.nato < 1.25 && !(a.atterrato && a.nato > 1.1)) {
      const kk = Math.max(0, a.nato - (CARTE[f as IdCarta]?.quanti ? (c.id % 3) * 0.09 : 0)), A = arrivo(f, kk);
      if (kk < A.dura) { y += A.y; dietro += A.dietro; sy *= A.sy; rx += A.rx; ry += A.ry; sc *= A.s; y += posaArrivo(f, m, A, kk); if (kk < A.tocca) this.arrivando(a, kk / A.tocca, x, z, y, dietro); }
      if (!a.atterrato && kk >= A.tocca) { a.atterrato = true; this.atterra(a, x, z); }
    }
    if (c.stordito > 0 && a.suprema <= 0) { if (o.testa) o.testa.rotation.z += Math.sin(a.t * 7) * 0.2; if (fx.r() < dt * 7) { const an = this.t * 5; fx.metti({ x: x + Math.cos(an) * 0.6, y: (ALTO[f] ?? 2.1) + 0.1, z: z + Math.sin(an) * 0.6, vita: 0.4, da: 0.5, a: 0.2, col: '#fff6c0', col2: '#ffc23c', tex: 'stella', luce: true, vr: 4 }); } }
    if (d > 0) this.ammorbida(a, m, 1 - Math.exp(-d * (colpo > 0 || colpo < -0.95 ? 60 : 20)));
    sy *= 1 - a.schiaccia * 0.1; const s = a.s * sc, sl = s / Math.sqrt(sy), ponte = !vola && Math.abs(z) < FIUME ? 0.06 + this.arena.livello * (Math.abs(x) < 2.2 ? 0.42 : 0) : 0;
    R.position.set(x + a.sx - Math.sin(a.yaw) * dietro, y * a.s + ponte, z + a.sz - Math.cos(a.yaw) * dietro); R.rotation.set(rx, a.yaw + ry, a.curva, 'YXZ'); this.inclina(a, 1.3); R.scale.set(sl, s * sy, sl);
    if (c.genere === 'eroe') this.istante({ x, y: 0.07, z, da: 2.2, col: c.lato ? '#ff8a5c' : '#ffd75a', tex: 'rune', rot: this.t * 0.7, alfa: 0.95 });
    else this.istante({ x, y: 0.065, z, da: c.c.raggio * 3.4 * Math.min(1, a.nato * 4), col: SQUADRA[c.lato].base, tex: 'bruciato', alfa: 0.6 });
    if (c.hp < c.hpMax - 0.5 || c.genere === 'eroe') this.barre.metti(x, (ALTO[f] ?? 2.15) * (vola ? 1 : a.s) + 0.45, z, stringi(c.hp / c.hpMax), c.genere === 'eroe' ? 1.9 : c.c.massa > 5 ? 1.6 : 1.15, c.genere === 'eroe' && !c.lato ? 2 : c.lato, c.genere === 'eroe' ? 0.33 : 0.25);
  }
  /** mentre arriva: la scia giusta per ognuno */
  private arrivando(a: Attore, t: number, x: number, z: number, y: number, dietro: number) {
    if (!a.c.c.vola) this.istante({ x, y: 0.095, z, da: a.c.c.raggio * 2 + 0.9 + (1 - t) * 2.2, col: SQUADRA[a.c.lato].chiaro, tex: 'mira', rot: t * 2.5, alfa: 0.35 + t * 0.65 });
    const fx = this.fx, c = a.c, px = x - Math.sin(a.yaw) * dietro, pz = z - Math.cos(a.yaw) * dietro, Y = y * a.s;
    switch (c.figura) {
      case 'golem': if (fx.r() < 0.55) { const an = fx.r() * 6.283; fx.pietre(x + Math.cos(an) * 0.9, 0.1, z + Math.sin(an) * 0.9, 1, ['#8b7a60', '#b39a74', '#6c6f88'], 3.4, 0.24); fx.polvere(x + Math.cos(an), z + Math.sin(an), 1, 0.6); } if (a.nato < 0.05) { this.suoni.suona('terra', x); fx.metti({ x, y: 0.05, z, vita: 2.2, da: 1.5, a: 3.6, col: '#4a3328', tex: 'crepa', terra: true, rot: fx.r() * 6 }); } fx.trauma = Math.max(fx.trauma, 0.22); break;
      case 'cinghiale': if (fx.r() < 0.6) fx.polvere(px, pz, 1, 0.6); break;
      case 'talpa': if (fx.r() < 0.5) { fx.pietre(x, 0.1, z, 1, ['#8b7a60', '#b39a74', '#6a4a38'], 4, 0.22); fx.polvere(x, z, 1, 0.5); } if (a.nato < 0.05) this.suoni.suona('scavo', x); break;
      case 'medusa': for (let i = 0; i < 2; i++) { const an = t * 8 + i * Math.PI; fx.metti({ x: x + Math.cos(an) * 0.9, y: 0.3 + t * 2.2, z: z + Math.sin(an) * 0.9, vy: 1, vita: 0.5, da: 0.3, a: 0.55, col: '#eafcff', col2: '#7fe0f2', tex: 'bolla' }); } if (a.nato < 0.05) this.suoni.suona('cura', x); break;
      case 'spettro': { const an = t * 10; fx.metti({ x: x + Math.cos(an) * 1.2 * (1 - t * 0.6), y: fx.tra(0.1, 1.6), z: z + Math.sin(an) * 1.2 * (1 - t * 0.6), vy: 0.8, vita: 0.5, da: 0.8, a: 1.4, col: '#dffff4', col2: '#4fbfae', tex: 'fumo', alfa: 0.5, rot: an }); if (a.nato < 0.05) this.suoni.suona('spettro', x); break; }
      case 'strega': for (let i = 0; i < 2; i++) { const an = t * 11 + i * Math.PI, r = 1.15 * (1 - t * 0.6); fx.metti({ x: x + Math.cos(an) * r, y: 0.3 + t * 2, z: z + Math.sin(an) * r, vy: 1.2, vita: 0.35, da: 0.85, a: 0.12, col: '#ffe28a', col2: '#b03cff', tex: 'fiamma', rot: fx.tra(-0.5, 0.5), luce: true }); } if (a.nato < 0.05) this.suoni.suona('magia', x); break;
      case 'corvi': if (fx.r() < 0.35) fx.piume(px, Y, pz, 1, '#5d5890', 1.4); if (a.nato < 0.05) this.suoni.suona('ali', x); break;
      case 'vesper': if (fx.r() < 0.7) { const an = t * 9 + fx.r(); fx.metti({ x: x + Math.cos(an) * 1.1, y: Y + fx.tra(0.2, 2), z: z + Math.sin(an) * 1.1, vy: -0.8, frena: 1, vita: 0.6, da: 0.5, a: 0.15, col: '#ffffff', col2: '#6fe3ff', tex: 'piuma', rot: fx.r() * 6, vr: 4, luce: true }); } break;
      case 'bombardiere': fx.metti({ x: px, y: Y + 1, z: pz, vita: 0.4, da: 0.5, a: 1, col: '#fff0d8', col2: '#b9adb8', tex: 'fumo', alfa: 0.55, rot: fx.r() * 6 }); break;
      case 'bruna': fx.metti({ x: px + fx.tra(-0.3, 0.3), y: Y + 1.5, z: pz, vy: 8, vita: 0.2, da: 1.1, a: 0.2, col: '#ffffff', col2: '#ffb13d', tex: 'scia', lungo: true, luce: true }); break;
      case 'fungacci': case 'fungaia': if (a.nato < 0.05) { this.suoni.suona('fungo', x); fx.pietre(x, 0.1, z, 3, ['#8b7a60', '#6fae4a'], 2.6, 0.16); } break;
    }
  }
  /** quando tocca terra */
  private atterra(a: Attore, x: number, z: number) {
    const fx = this.fx, c = a.c, q = SQUADRA[c.lato], S = this.suoni, onda = (d: number, col = '#fff6e0') => fx.metti({ x, y: 0.05, z, vita: 0.42, da: d * 0.35, a: d, col, tex: 'onda', terra: true, rot: fx.r() * 6 });
    const peso = c.figura === 'golem' || c.figura === 'bruna' ? 2 : c.figura === 'balestra' || c.figura === 'bombardiere' || c.figura === 'cinghiale' || c.figura === 'scudiero' || c.figura === 'granchio' || c.figura === 'tamburo' ? 1 : 0;
    if (!c.lato && c.genere !== 'torre') this.tatto?.(peso === 2 ? 'pesante' : peso ? 'medio' : 'leggero');
    // chi sta vicino sobbalza
    if (peso) for (const b of this.attori.values()) { if (b === a || b.c.genere === 'torre' || b.c.c.vola) continue; const dx = b.c.x - x, dz = b.c.z - z, d = Math.hypot(dx, dz) || 1, R = 1.6 + peso * 0.9; if (d < R) { const k = ((1 - d / R) * (3 + peso * 2)) / Math.sqrt(b.c.c.massa || 4); b.vx += (dx / d) * k; b.vz += (dz / d) * k; b.schiaccia = Math.min(1, b.schiaccia + 0.5 * (1 - d / R)); } }
    switch (c.figura) {
      case 'scudiero': fx.polvere(x, z, 7, 0.7); onda(3.2, q.chiaro); fx.scintille(x + Math.sin(a.yaw) * 0.6, 0.5, z + Math.cos(a.yaw) * 0.6, 7, '#ffffff', '#ffd36a', 5, 0.42); fx.scossa(0.12); S.suona('scudo', x); break;
      case 'arcieri': fx.polvere(x, z, 4, 0.45); S.suona('posa', x); break;
      case 'golem': fx.pietre(x, 0.4, z, 12, ['#8b8fa3', '#6c6f88', '#6fae4a', '#b39a74'], 5, 0.36); fx.polvere(x, z, 12, 1.3); onda(5); fx.scossa(0.32); S.suona('tonfo', x); break;
      case 'fungacci': fx.spore(x, 0.8, z, 4, q.chiaro); S.suona('posa', x); break;
      case 'granchio': fx.polvere(x, z, 10, 0.9); fx.pietre(x, 0.3, z, 5, ['#d9b77a', '#b39a74'], 4, 0.2); onda(4.2, '#ffe0c0'); fx.scossa(0.2); S.suona('chela', x); S.suona('tonfo', x); break;
      case 'castoro': fx.polvere(x, z, 6, 0.6); fx.legni(x, 0.4, z, 4, 3, false, 0.34); onda(2.6); S.suona('legno', x); break;
      case 'talpa': fx.pietre(x, 0.2, z, 8, ['#8b7a60', '#b39a74', '#6a4a38'], 4.5, 0.24); fx.polvere(x, z, 7, 0.7); fx.metti({ x, y: 0.05, z, vita: 2, da: 1, a: 2, col: '#4a3328', tex: 'crepa', terra: true, rot: fx.r() * 6 }); S.suona('posa', x); break;
      case 'medusa': for (let i = 0; i < 9; i++) { const an = i * 0.7; fx.metti({ x, y: 1.9, z, vx: Math.cos(an) * 2.4, vy: fx.tra(-0.3, 1.2), vz: Math.sin(an) * 2.4, vita: 0.7, da: 0.25, a: 0.5, col: '#eafcff', col2: q.chiaro, tex: 'bolla' }); } onda(3, '#b8ffd8'); break;
      case 'spettro': onda(2.8, '#8dffe0'); fx.metti({ x, y: 1.2, z, vita: 0.3, da: 0.8, a: 2.8, col: '#ffffff', col2: '#8dffe0', tex: 'stella', luce: true }); break;
      case 'tamburo': fx.legni(x, 0.3, z, 6, 3.4, false, 0.4); fx.polvere(x, z, 9, 1); onda(4.4, '#ffe2a0'); fx.scossa(0.22); S.suona('tonfo', x); S.suona('tamburo', x); break;
      case 'fungaia': fx.spore(x, 1.3, z, 16, '#ffd98a'); fx.polvere(x, z, 8, 0.8); S.suona('fungo', x); break;
      case 'cinghiale': fx.polvere(x + Math.sin(a.yaw) * 0.8, z + Math.cos(a.yaw) * 0.8, 10, 0.9); fx.pietre(x + Math.sin(a.yaw) * 0.8, 0.2, z + Math.cos(a.yaw) * 0.8, 4, ['#8b7a60', '#b39a74'], 3.5, 0.18); fx.scossa(0.12); S.suona('masso', x); break;
      case 'strega': fx.metti({ x, y: 1.2, z, vita: 0.25, da: 1.2, a: 4, col: '#ffffff', col2: '#ff9a2e', tex: 'stella', luce: true }); fx.metti({ x, y: 0.07, z, vita: 1.1, da: 1.6, a: 3.2, col: '#ff9a3a', col2: '#b03cff', tex: 'rune', terra: true, luce: true, vr: 2 }); fx.fuoco(x, 0.2, z, 0.7, 9); S.suona('vampa', x); break;
      case 'corvi': fx.piume(x, 1.8, z, 5, '#5d5890', 2.4); fx.polvere(x, z, 3, 0.5); break;
      case 'bombardiere': fx.polvere(x, z, 9, 0.9); onda(3.4); fx.scossa(0.16); S.suona('tonfo', x); break;
      case 'balestra': fx.legni(x, 0.3, z, 7, 3.6, false, 0.45); fx.polvere(x, z, 9, 1); onda(4); fx.scossa(0.2); S.suona('legno', x); S.suona('tonfo', x); break;
      case 'bruna': fx.metti({ x, y: 0.055, z, vita: 3, da: 2, a: 4.2, col: '#ffcf5a', col2: '#4a3328', tex: 'crepa', terra: true, rot: fx.r() * 6 }); fx.pietre(x, 0.3, z, 12, ['#8b7a60', '#b39a74', '#d8cbb8'], 5.5, 0.32); fx.polvere(x, z, 12, 1.1); onda(6); fx.scossa(0.35); S.suona('martello', x); S.suona('tonfo', x); break;
      case 'vesper': fx.piume(x, 1, z, 9, '#e8fbff', 3); onda(3.6, '#8fe9ff'); fx.metti({ x, y: 1.3, z, vita: 0.3, da: 1, a: 3.6, col: '#ffffff', col2: '#6fe3ff', tex: 'stella', luce: true }); S.suona('ali', x); break;
      default: fx.polvere(x, z, 5, 0.6); S.suona('posa', x);
    }
  }

  /** le difese: oscillano, rinculano, si rompono un pezzo alla volta */
  private torre(a: Attore, d: number, colpo: number) {
    const { c, m } = a, o = m.ossa, fx = this.fx, R = m.radice, f = c.figura, v = c.hp / c.hpMax, base = c.lato ? 0 : Math.PI, t = a.t, w = Math.sin(t * 1.1);
    R.visible = this.inVista(c.x, c.z, 8); if (!R.visible) return;
    this.riposa(m); R.position.set(c.x + a.sx * 0.7, 0, c.z + a.sz * 0.7); R.rotation.set(0, base, 0); this.inclina(a, 0.5); m.u.lampo.value = a.botta * 0.4;
    let mira = a.yaw - base; mira = Math.atan2(Math.sin(mira), Math.cos(mira));
    /** un pezzo si rompe quando la vita scende sotto la soglia, e poi cade */
    const cede = (i: number, soglia: number, px: number, py: number) => { if (v < soglia && !a.rotto[i]) { a.rotto[i] = 0.0001; fx.legni(c.x + px * (c.lato ? 1 : -1), py, c.z, 12, 5); fx.scossa(0.28); this.suoni.suona('scricchiolio', c.x); this.suoni.suona('crepa', c.x); } if (!a.rotto[i]) return 0; a.rotto[i] += d; const q = a.rotto[i], T = 0.75; return q < T ? entra(q / T) : 1 - Math.abs(Math.sin((q - T) * 8)) * Math.exp(-(q - T) * 5) * 0.14; };
    if (f === 'galeone') {
      const r = a.rinculo * a.rinculo, p = cede(0, 0.75, 1.9, 3), s = cede(1, 0.5, 0.1, 4), k = cede(2, 0.25, 3.2, 2.2);
      o.busto!.rotation.x = w * 0.012 - r * 0.035 + k * 0.1; o.busto!.position.y += w * 0.02 - k * 0.15;
      o.albero2!.rotation.z = -p * 1.2 + Math.sin(t * 0.9) * 0.01; o.albero2!.rotation.x = p * 0.25; o.extra!.rotation.x = Math.sin(t * 1.3) * 0.02 + s * 0.35; o.extra!.rotation.z = s * 0.5; o.extra!.position.y -= s * 1.1; o.extra!.scale.set(1, 1 - s * 0.35, 1);
      o.albero1!.rotation.z = k * 0.35; o.prua!.rotation.z = -k * 0.55; o.prua!.position.y -= k * 0.35;
    } else if (f === 'zattera') { const k = cede(0, 0.4, 0.6, 1), r = a.rinculo * a.rinculo; o.busto!.position.y += w * 0.03 - k * 0.12; o.busto!.rotation.z = w * 0.015 + k * 0.14; o.testa!.rotation.y = mira; o.testa!.rotation.x = -r * 0.16; o.testa!.position.x -= Math.sin(mira) * r * 0.42; o.testa!.position.z -= Math.cos(mira) * r * 0.42; o.testa!.scale.set(1 + r * 0.06, 1 + r * 0.06, 1 - r * 0.08); o.extra!.rotation.y = Math.sin(t * 2.6) * 0.2; }
    else if (f === 'coffa') { const k = cede(0, 0.4, 0, 3); o.busto!.rotation.z = Math.sin(t * 0.8) * 0.012 + k * 0.13; o.busto!.rotation.x = Math.cos(t * 0.7) * 0.01; o.extra!.rotation.y = Math.sin(t * 2.8) * 0.22; }
    else { const k = cede(0, 0.4, 0, 1.5); posa('polena', m, { t, fase: 0, va: 0, colpo, serie: 0 }); o.busto!.rotation.y += stringi(mira, -1.1, 1.1); o.anca!.rotation.z = k * 0.12; if (fx.r() < d * 1.5) fx.metti({ x: c.x + fx.tra(-0.8, 0.8), y: 0.3, z: c.z + fx.tra(-0.8, 0.8), vy: fx.tra(0.5, 1), vita: 1.2, da: 0.14, a: 0.3, col: '#e8fbff', tex: 'bolla', alfa: 0.8 }); }
    const g = a.guardia; if (g) { this.riposa(g); const P = posa(GUARDIA[f]!.id, g, { t, fase: 0, va: 0, colpo: f === 'galeone' ? colpo : colpo, serie: a.serie }), gd = GUARDIA[f]!; g.radice.rotation.y = this.casa ? Math.PI + 0.5 - base : mira; g.radice.position.set(gd.x, gd.y + P.y, gd.z); if (o.busto) { g.radice.rotation.z = o.busto.rotation.z; g.radice.position.x -= Math.sin(o.busto.rotation.z) * gd.y; g.radice.position.y += o.busto.position.y - m.riposo.busto!.y; } g.u.gelo.value = m.u.gelo.value; g.u.lampo.value = a.botta * 0.4; if (d > 0) this.ammorbida(a, g, 1 - Math.exp(-d * (colpo > 0 ? 60 : 18))); }
    // fuma quando è messa male
    if (v < 0.55 && fx.r() < d * (v < 0.28 ? 6 : 2.5)) { const l = f === 'galeone' ? 2 : 0.7; fx.metti({ x: c.x + fx.tra(-l, l), y: fx.tra(1.2, 2.4), z: c.z, vx: 0.4, vy: fx.tra(1, 2), vita: fx.tra(0.9, 1.6), da: 0.5, a: 1.7, col: '#5d4a58', col2: '#a294a0', tex: 'fumo', alfa: 0.55, rot: fx.r() * 6 }); if (v < 0.28) fx.fuoco(c.x + fx.tra(-l, l), fx.tra(0.9, 2), c.z + 0.5, 0.3, 2); }
  }
  /** la fine di una difesa: la coffa cade come un albero, le altre si spezzano, il galeone si corica fra gli scoppi */
  private affonda(dt: number) {
    const fx = this.fx;
    for (const q of this.affondi) {
      q.t += dt; const { m, c } = q, R = m.radice, t = q.t / q.dura, o = m.ossa, g = c.figura === 'galeone', lat = c.x > 0 ? 1 : -1; m.u.lampo.value = Math.max(0, 0.7 - q.t * 4); R.rotation.set(0, q.ry, 0); R.visible = true;
      if (c.figura === 'coffa') { const k = t < 0.62 ? entra(t / 0.62) : 1 - Math.abs(Math.sin((t - 0.62) * 14)) * Math.exp(-(t - 0.62) * 9) * 0.1; R.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -lat * -1 * k * 1.45); if (t > 0.62 && !q.fatto) { q.fatto = 1; const X = c.x - lat * 3; fx.legni(X, 0.6, c.z, 18, 6); fx.polvere(X, c.z, 12, 1.2); fx.scossa(0.45); this.suoni.suona('crollo', c.x); } }
      else {
        const k = dolce(t); R.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), (g ? -0.75 : -0.55) * k * (c.lato ? 1 : -1)); R.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), lat * 0.18 * k); R.position.y = -entra(t) * (g ? 3.2 : 2.4); R.position.x = c.x + Math.sin(q.t * 50) * 0.05 * (1 - t);
        if (g) { o.albero1!.rotation.z = 1.1 * entra(t * 1.6); o.poppa!.rotation.z = 0.25 * k; o.prua!.rotation.z = -0.8 * k; }
        const n = Math.floor(t * (g ? 7 : 3)); if (n > q.fatto) { q.fatto = n; const X = c.x + fx.tra(-1, 1) * (g ? 2.6 : 0.8), Z = c.z + fx.tra(-0.6, 0.6); fx.scoppio(X, Z, g ? 1.7 : 1.3, 0.9); fx.legni(X, 1.2, Z, 7, 6); fx.scossa(0.3); this.suoni.suona('scoppio', c.x); }
      }
      if (t >= 1) {
        const k = g ? 1.7 : c.figura === 'zattera' ? 1.3 : 1.05; if (g) { fx.scoppio(c.x, c.z, 3.4, 2); fx.scossa(0.9); this.suoni.suona('torre', c.x); fx.monete(c.x, 1, c.z, 16); } fx.legni(c.x, 0.8, c.z, 12 * k, 6); fx.polvere(c.x, c.z, 14, 1.4 * k);
        const { g: geo } = speciale('relitto', c.lato), { m: mat } = materiale(), rel = new THREE.Mesh(geo, mat); rel.castShadow = rel.receiveShadow = true; rel.position.set(c.x, 0, c.z); rel.rotation.y = c.id; rel.scale.setScalar(k); this.scena.add(rel); this.rovine.push(rel); m.butta();
      }
    }
    this.affondi = this.affondi.filter((q) => q.t < q.dura);
  }

  private proiettili(p: Partita, k: number) {
    const n = [0, 0]; let nb = 0; const O = new THREE.Object3D(), fx = this.fx;
    for (const b of p.proiettili) {
      const x = mischia(b.px, b.x, k), z = mischia(b.pz, b.z, k), t = stringi(b.fatto / b.lungo), y0 = BOCCA[b.da] ?? (b.da === 'strega' ? 2.4 : b.da === 'bombardiere' ? 1.9 : 1.4), bom = b.da === 'bombardiere' || b.da === 'zattera' || b.da === 'galeone', brace = b.da === 'strega', arco = b.da === 'galeone' ? b.lungo * 0.1 : bom ? b.lungo * 0.26 : b.da === 'polena' ? b.lungo * 0.14 : brace ? 0.4 : b.da === 'coffa' ? 0 : b.lungo * 0.09;
      const y = mischia(y0, 0.8, t) + 4 * arco * t * (1 - t), dy = (0.8 - y0 + 4 * arco * (1 - 2 * t)) / b.lungo, an = Math.atan2(b.tx - b.x, b.tz - b.z);
      if (!this.inVista(x, z, 4)) continue;
      if (b.da === 'polena') { // getto d'acqua continuo
        for (let i = 0; i < 3; i++) { const q = i * 0.16; fx.metti({ x: x - Math.sin(an) * q + fx.tra(-0.06, 0.06), y: y - dy * q + fx.tra(-0.06, 0.06), z: z - Math.cos(an) * q, vx: Math.sin(an) * 3, vy: dy * 3, vz: Math.cos(an) * 3, g: 5, vita: fx.tra(0.14, 0.32), da: 0.62 - i * 0.1, a: 0.16, col: i ? '#7fdcf2' : '#ffffff', col2: '#4ab8dc', tex: i === 1 ? 'bolla' : 'goccia', lungo: i !== 1, alfa: 0.95 }); }
      } else if (b.da === 'coffa') { fx.metti({ x, y, z, vx: Math.sin(an), vy: dy, vz: Math.cos(an), vita: 0.09, da: 0.85, a: 0.4, col: '#ffffff', col2: '#ffb347', tex: 'scia', lungo: true, luce: true });
      } else if (brace) {
        fx.metti({ x, y, z, vita: 0.09, da: 1.5, a: 1.1, col: '#fff3c0', col2: '#ff9a2e', tex: 'alone', luce: true });
        for (let i = 0; i < 2; i++) fx.metti({ x: x + fx.tra(-0.15, 0.15), y: y + fx.tra(-0.15, 0.15), z, vx: fx.tra(-0.8, 0.8), vy: fx.tra(-0.2, 1), vz: fx.tra(-0.8, 0.8), vita: 0.3, da: 0.85, a: 0.15, col: '#ffd34d', col2: '#ff3a1a', tex: 'fiamma', rot: fx.r() * 6, luce: true });
      } else if (bom) { O.position.set(x, y, z); O.rotation.set(this.t * 9, 0, 0); O.scale.setScalar(b.da === 'galeone' ? 0.8 : 1.15); O.updateMatrix(); if (nb < 24) this.bombe.setMatrixAt(nb++, O.matrix); fx.metti({ x, y: y + 0.3, z, vita: 0.4, da: 0.35, a: 0.7, col: '#fff0d8', col2: '#a294a0', tex: 'fumo', alfa: 0.5, rot: fx.r() * 6 }); }
      else {
        const l = b.lato, gr = b.da === 'balestra' ? 1.5 : 1.1; O.position.set(x, y, z); O.rotation.set(-Math.atan(dy), an, 0, 'YXZ'); O.scale.setScalar(gr); O.updateMatrix(); if (n[l] < 60) this.frecce[l].setMatrixAt(n[l]++, O.matrix);
        if (b.da === 'vesper') { fx.metti({ x, y, z, vx: Math.sin(an) * 3, vz: Math.cos(an) * 3, vita: 0.16, da: 1.1, a: 0.3, col: '#ffffff', col2: l ? '#c07aff' : '#6fe3ff', tex: 'scia', lungo: true, luce: true }); }
        else fx.metti({ x, y, z, vita: 0.12, da: 0.22, a: 0.05, col: '#ffffff', tex: 'alone', alfa: 0.7, luce: true });
      }
    }
    for (const l of [0, 1]) { this.frecce[l].count = n[l]; this.frecce[l].instanceMatrix.needsUpdate = true; } this.bombe.count = nb; this.bombe.instanceMatrix.needsUpdate = true;
  }

  private speciali(dt: number, k: number) {
    const fx = this.fx, p = this.p;
    for (const q of this.meteore) {
      q.t += dt; const t = stringi(q.t / q.tra), R = q.m.radice;
      if (q.id === 'meteora') {
        const v = stringi((t - 0.25) / 0.75); R.visible = t > 0.25; const h = 1 - v; R.position.set(q.x + h * 7, h * 21 + 0.4, q.z - h * 5); R.rotation.set(q.t * 7, q.t * 5, 0); R.scale.setScalar(1.5);
        if (R.visible) for (let i = 0; i < 3; i++) { fx.metti({ x: R.position.x + fx.tra(-0.6, 0.6), y: R.position.y + fx.tra(-0.4, 0.8), z: R.position.z, vx: 3, vy: 7, vz: -2, vita: fx.tra(0.25, 0.5), da: 2.3, a: 0.3, col: '#ffe28a', col2: '#ff3a1a', tex: 'fiamma', rot: -0.35 + fx.tra(-0.3, 0.3), luce: true }); if (!i) fx.metti({ x: R.position.x, y: R.position.y + 0.6, z: R.position.z, vy: 2, vita: 0.7, da: 1.2, a: 2.6, col: '#6b4a55', col2: '#b0a0a8', tex: 'fumo', alfa: 0.5, rot: fx.r() * 6 }); }
      } else if (q.id === 'onda') { R.visible = false; if (fx.r() < 0.8) { const l = fx.tra(-1, 1) * ONDA_L; fx.spruzzo(q.x + l, q.z, 1, 3.4); fx.metti({ x: q.x + l, y: 0.06, z: q.z, vita: 0.5, da: 0.8, a: 1.9, col: '#7fe0f2', tex: 'bruciato', terra: true, alfa: 0.6 }); }
      } else { R.visible = true; R.position.set(q.x, 4.5 - entra(t) * 3.5, q.z); R.rotation.y = q.t * 6; R.scale.setScalar(esci(t * 2) * 1.2 + 0.01); fx.metti({ x: q.x + fx.tra(-1, 1) * q.r, y: 3, z: q.z + fx.tra(-1, 1) * q.r, vy: -4, vita: 0.5, da: 0.5, a: 0.2, col: '#ffffff', col2: '#8fdcff', tex: 'fiocco', luce: true, vr: 3 }); }
      if (q.t >= q.tra) q.m.butta();
    }
    this.meteore = this.meteore.filter((q) => q.t < q.tra);

    for (const h of this.martelli) {
      h.t += dt; const R = h.m.radice, t = h.t;
      if (t < 1.2) {
        const app = esci((t - 0.12) / 0.4), cade = entra((t - 0.88) / 0.32); R.visible = t > 0.12; R.position.set(h.x, mischia(9 + Math.sin(t * 5) * 0.3 + app * 1.5, 0, cade), h.z); R.rotation.set(0, 0.5 + (1 - app) * 4, (1 - cade) * Math.sin(t * 4) * 0.12); R.scale.setScalar(Math.max(0.01, app) * 1.0); h.m.u.lampo.value = 1 - app;
        h.m.u.tinta.value.set('#fff0b8');
        for (let i = 0; i < 2; i++) fx.metti({ x: h.x + fx.tra(-2, 2), y: R.position.y + fx.tra(0, 3), z: h.z + fx.tra(-1, 1), vy: cade > 0 ? 14 : 2, vita: 0.35, da: 1.1, a: 0.1, col: '#ffffff', col2: '#ffb13d', tex: 'scia', lungo: true, luce: true });
        if (fx.r() < 0.25) fx.metti({ x: h.x + fx.tra(-2.4, 2.4), y: R.position.y + 1.5, z: h.z + 1, vita: 0.14, da: 2, a: 2.6, alto: 1.7, col: '#ffffff', col2: '#ffcf5a', tex: 'fulmine', rot: fx.tra(-1, 1), luce: true });
        this.istante({ x: h.x, y: 0.1, z: h.z, da: 7.6, col: '#ffcf5a', tex: 'mira', rot: this.t * 2, alfa: app });
      } else { R.position.y = 0; const v = (t - 1.9) / 0.35; h.m.u.lampo.value = Math.max(0, 1 - (t - 1.2) * 4, stringi(v)); if (v > 0) R.scale.setScalar(Math.max(0.001, 1 - entra(v))); if (t > 1.9 && !h.giu) { h.giu = true; fx.scintille(h.x, 2, h.z, 40, '#ffffff', '#ffb13d', 9, 1); } }
    }
    this.martelli = this.martelli.filter((h) => { if (h.t > 2.3) { h.m.butta(); return false; } return true; });

    if (!p) return;
    // l'onda: si gonfia, corre e si rompe in schiuma
    for (const w of p.onde) {
      let m = this.onde.get(w); if (!m) { m = modello('onda', w.lato); m.radice.userData.n = 0; m.mesh.castShadow = false; this.scena.add(m.radice); this.onde.set(w, m); }
      const R = m.radice, z = mischia(w.pz, w.z, k), n = (R.userData.n += dt) as number, su = molla(stringi(n / 0.35)), via = dolce(stringi(w.resta / 1.6)); R.position.set(w.x, 0.95 * su * via - 0.1, z); R.rotation.set(Math.sin(n * 9) * 0.05, w.dz < 0 ? Math.PI : 0, 0); R.scale.set(ONDA_L * (0.7 + 0.3 * su), 0.05 + 1.35 * su * via, 1.25); R.visible = true; if (w.lato) { m.u.tinta.value.set('#ff8a7a'); m.u.lampo.value = 0.22; }
      for (let i = 0; i < 2; i++) { const l = fx.tra(-1, 1) * ONDA_L; fx.spruzzo(w.x + l, z + w.dz * 0.7, 1, 3.6); fx.metti({ x: w.x + l, y: 0.055, z: z - w.dz * 0.5, vita: 1.3, da: 1.3, a: 2, col: '#bff2fb', col2: '#4fb8dc', tex: 'bruciato', terra: true, alfa: 0.42, rot: fx.r() * 6 }); } fx.trauma = Math.max(fx.trauma, 0.16);
    }
    for (const [w, m] of this.onde) if (!p.onde.includes(w)) { const q = m.radice.position; for (let i = -3; i <= 3; i++) fx.spruzzo(q.x + i * 0.8, q.z, 4, 4.5); this.suoni.suona('tuffo', q.x); m.butta(); this.onde.delete(w); }
    for (const f of p.falchi) {
      let m = this.falchi.get(f); if (!m) { m = monta(speciale('falco', f.lato)); this.scena.add(m.radice); this.falchi.set(f, m); m.u.tinta.value.set('#c07aff'); }
      const x = mischia(f.px, f.x, k), z = mischia(f.pz, f.z, k), R = m.radice, b = Math.sin(this.t * 13); R.position.set(x, 1.9 + b * 0.15, z); R.rotation.set(0, Math.atan2(f.dx, f.dz), 0); R.scale.setScalar(1.25);
      if (f.lato) m.u.lampo.value = 0.35;
      m.ossa.braccioS!.rotation.z = b * 0.55; m.ossa.braccioD!.rotation.z = -b * 0.55; m.ossa.manoS!.rotation.z = Math.sin(this.t * 13 - 0.8) * 0.5; m.ossa.manoD!.rotation.z = -Math.sin(this.t * 13 - 0.8) * 0.5;
      const cl = f.lato ? '#b06aff' : '#58c8ff', nx = -f.dz, nz = f.dx;
      for (let i = 0; i < 4; i++) { const l = fx.tra(-2.8, 2.8); fx.metti({ x: x + nx * l, y: fx.tra(0.8, 2.4), z: z + nz * l, vx: -f.dx * 3, vy: fx.tra(-0.5, 1.5), vz: -f.dz * 3, vita: fx.tra(0.3, 0.7), da: fx.tra(0.6, 1.3), a: 0.1, col: '#ffffff', col2: cl, tex: i % 2 ? 'piuma' : 'scia', lungo: i % 2 === 0, rot: fx.r() * 6, vr: 4, luce: true }); }
      if (fx.r() < 0.5) { const l = fx.tra(-2, 2); fx.metti({ x: x + nx * l, y: 1.1, z: z + nz * l, vita: 0.18, da: 2, a: 2.6, alto: 1.5, col: '#ffffff', col2: cl, tex: 'fulmine', rot: fx.tra(-0.6, 0.6), luce: true }); }
      fx.metti({ x, y: 0.06, z, vita: 1.6, da: 2.6, a: 3.4, col: cl, tex: 'crepa', terra: true, luce: true, alfa: 0.35, rot: fx.r() * 6 }); fx.metti({ x, y: 1.6, z, vita: 0.1, da: 6, a: 5, col: cl, tex: 'alone', luce: true, alfa: 0.6 });
      fx.trauma = Math.max(fx.trauma, 0.3);
    }
    for (const [f, m] of this.falchi) if (!p.falchi.includes(f)) { fx.scintille(m.radice.position.x, 1.8, m.radice.position.z, 26, '#ffffff', '#58c8ff', 8, 0.9); m.butta(); this.falchi.delete(f); }
  }
}
