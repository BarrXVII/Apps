// Fa vedere la partita: legge lo stato e gli eventi della simulazione, non li cambia mai.
import * as THREE from 'three';
import { Arena } from './arena';
import { CARTE, type IdCarta, type IdEroe, type IdFigura, type IdTorre } from './carte';
import { Effetti, type Grano } from './effetti';
import { ALTEZZA_TORRE, SQUADRA, contorno, materiale, modello, monta, speciale, type Modello, type Osso } from './figure';
import { FIUME, PONTI, type Corpo, type Evento, type Falco, type Lato, type Partita } from './sim';
import type { Suoni } from './suono';

const SCALA: Partial<Record<IdFigura, number>> = { scudiero: 0.98, arcieri: 0.86, golem: 1.02, fungacci: 0.74, cinghiale: 0.95, strega: 0.95, corvi: 0.95, bombardiere: 0.95, balestra: 0.95, fungaia: 0.88, bruna: 1.12, vesper: 1.08, vedetta: 1, baluardo: 1, rocca: 1 };
const ALTO: Partial<Record<IdFigura, number>> = { golem: 2.9, corvi: 3.1, fungacci: 1.35, fungaia: 2.6, balestra: 2.5, strega: 2.8, cinghiale: 2.0 };
const stringi = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const esci = (t: number) => 1 - Math.pow(1 - stringi(t), 3), entra = (t: number) => Math.pow(stringi(t), 3), dolce = (t: number) => { t = stringi(t); return t * t * (3 - 2 * t); };
const mischia = (a: number, b: number, k: number) => a + (b - a) * k;

interface Attore {
  id: number; c: Corpo; m: Modello; guardia?: Modello; s: number; yaw: number; fase: number; t: number;
  gesto: number; lungo: number; botta: number; schiaccia: number; muore: number; nato: number; veloce: boolean; suprema: number; atterrato: boolean; hpVisti: number;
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
  arena = new Arena(); fx = new Effetti(); private barre = new Barre();
  private attori = new Map<number, Attore>(); private morti: Attore[] = [];
  private sole = new THREE.DirectionalLight('#fff0cf', 2.7); private cielo = new THREE.HemisphereLight('#dcecff', '#94809c', 1.55);
  private frecce: THREE.InstancedMesh[] = []; private bombe: THREE.InstancedMesh;
  private falchi = new Map<Falco, Modello>(); private martelli: { m: Modello; t: number; x: number; z: number; giu: boolean; lato: Lato }[] = [];
  private meteore: { m: Modello; t: number; tra: number; x: number; z: number; id: IdCarta; r: number; lato: Lato }[] = [];
  private rovine: THREE.Object3D[] = [];
  private fant?: { id: IdCarta; m: Modello[] };
  t = 0; private cosmo = 0; private cosmoT = 0; private bn = 0; private ferma = 0; private lenta = 0; private zoom = 0; private zx = 0; private zz = 0;
  private base = new THREE.Vector3(); private guarda = new THREE.Vector3(); casa?: { id: IdEroe; m: Modello; s: number };
  margini = { su: 60, giu: 180 }; scosse = true; W = 1; H = 1;
  p?: Partita;

  constructor(public tela: HTMLCanvasElement, private suoni: Suoni, private bassa = false) {
    this.r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.r.toneMapping = THREE.NoToneMapping;
    this.qualita(bassa);
    this.scena.background = new THREE.Color('#e9c08a'); this.scena.fog = new THREE.Fog('#e9c08a', 70, 130);
    this.sole.position.set(-9, 20, 9); this.sole.castShadow = true; this.sole.shadow.mapSize.set(2048, 2048); this.sole.shadow.normalBias = 0.05; this.sole.shadow.bias = -0.0005;
    Object.assign(this.sole.shadow.camera, { left: -15, right: 15, top: 19, bottom: -19, near: 1, far: 55 });
    this.scena.add(this.sole, this.sole.target, this.cielo, this.arena.gruppo, this.fx.gruppo, this.barre.mesh);
    for (const l of [0, 1] as Lato[]) { const { g } = speciale('freccia', l); const { m } = materiale(); const im = new THREE.InstancedMesh(g, m, 60); im.frustumCulled = false; this.frecce.push(im); this.scena.add(im); }
    this.bombe = new THREE.InstancedMesh(speciale('bomba', 0).g, materiale().m, 24); this.bombe.frustumCulled = false; this.scena.add(this.bombe);
  }
  qualita(bassa: boolean) { this.bassa = bassa; this.r.shadowMap.enabled = !bassa; this.r.shadowMap.type = THREE.PCFShadowMap; this.fx.quanti = bassa ? 0.55 : 1; this.scena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) m.needsUpdate = true; }); if (this.W > 1) this.misura(this.W, this.H); }

  misura(W: number, H: number) {
    this.W = W; this.H = H;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.bassa ? 1.25 : 2)); this.r.setSize(W, H, false);
    this.inquadra();
  }
  /** la partita entra tutta fra la barra in alto e le carte in basso, su qualsiasi telefono */
  inquadra() {
    const { W, H, cam } = this;
    cam.aspect = W / H; cam.clearViewOffset();
    if (this.casa) {
      const largo = W / H;
      cam.fov = largo < 0.8 ? 36 : 28; this.base.set(1.1, 3.0, 15.2); this.guarda.set(0, 0.75, 3);
      cam.updateProjectionMatrix(); cam.position.copy(this.base); cam.lookAt(this.guarda); return;
    }
    cam.fov = 24; cam.updateProjectionMatrix();
    const v = new THREE.Vector3(), punti = [[-9.5, 0, 16.4], [9.5, 0, 16.4], [-9.3, 0, -16], [9.3, 0, -16], [4.3, 6.5, -12.6]], alt = H - this.margini.su - this.margini.giu;
    let D = 30, x0 = 0, x1 = 0, y0 = 0, y1 = 0, incl = 0.92;
    const prova = () => {
      for (D = 30; D < 160; D += 0.5) {
        cam.position.set(0, Math.sin(incl) * D, Math.cos(incl) * D); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
        x0 = y0 = 1e9; x1 = y1 = -1e9;
        for (const q of punti) { v.set(q[0], q[1], q[2]).project(cam); const x = (v.x + 1) * W / 2, y = (1 - v.y) * H / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 - x0 <= W && y1 - y0 <= alt) return;
      }
    };
    // su un telefono lungo si guarda un po' più dall'alto: il campo riempie lo spazio che c'è
    prova(); const D0 = D; let buono = incl;
    for (incl = 0.96; incl <= 1.08; incl += 0.04) { prova(); if (D > D0 + 1.5) break; buono = incl; }
    incl = buono; prova();
    this.fx.incl = Math.cos(incl);
    cam.setViewOffset(W, H, (x0 + x1) / 2 - W / 2, (y0 + y1) / 2 - (this.margini.su + alt / 2), W, H);
    this.base.copy(cam.position); this.guarda.set(0, 0, 0); this.scena.fog = new THREE.Fog('#e9c08a', D + 24, D + 75);
  }
  aTerra(px: number, py: number) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((px / this.W) * 2 - 1, 1 - (py / this.H) * 2), this.cam);
    const v = new THREE.Vector3(); return r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v) ? { x: v.x, z: v.z } : undefined;
  }
  suSchermo(x: number, y: number, z: number) { const v = new THREE.Vector3(x, y, z).project(this.cam); return { x: (v.x + 1) * this.W / 2, y: (1 - v.y) * this.H / 2 }; }

  /** disegni delle carte: gli stessi personaggi, fotografati da vicino */
  ritratti(lista: IdFigura[]): Record<string, string> {
    const out: Record<string, string> = {}, s = new THREE.Scene(), W = 300, H = 340, cam = new THREE.PerspectiveCamera(22, W / H, 0.1, 50), c = document.createElement('canvas'); c.width = W; c.height = H;
    const l = new THREE.DirectionalLight('#fff0cf', 2.8); l.position.set(-3, 5, 5); s.add(l, new THREE.HemisphereLight('#e4efff', '#8a739c', 1.7));
    const vp = this.r.getPixelRatio(), ombre = this.r.shadowMap.enabled; this.r.shadowMap.enabled = false; this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.r.setClearColor(0, 0);
    const Q: Partial<Record<IdFigura, [number, number, number, number]>> = { golem: [1.55, 7.4, 0.45, 0.12], fungacci: [0.95, 4.6, 0.4, 0.05], cinghiale: [1.0, 5.6, 0.75, 0.2], corvi: [0.85, 5.8, 0.55, 0.15], balestra: [1.25, 7.4, 0.6, 0.35], fungaia: [1.2, 7.8, 0.3, 0.15], meteora: [0, 5.2, 0.4, 0.2], gelo: [0, 5.2, 0.2, 0.2], strega: [1.62, 5.4, 0.4, -0.02], bruna: [1.4, 6.0, 0.4, 0.05], vesper: [1.35, 5.4, 0.45, 0.05], bombardiere: [1.25, 5.2, 0.35, 0.05] };
    for (const id of lista) {
      const m = modello(id, 0), [y, d, ry, pit] = Q[id] ?? [1.35, 5.1, 0.45, 0.05]; m.radice.rotation.y = ry; this.posaRitratto(id, m); s.add(m.radice);
      cam.position.set(0, y + Math.sin(pit) * d, Math.cos(pit) * d); cam.lookAt(0, y, 0); this.r.render(s, cam);
      const g = c.getContext('2d')!; g.clearRect(0, 0, W, H); g.drawImage(this.r.domElement, 0, 0); out[id] = c.toDataURL('image/webp', 0.9); m.butta();
    }
    this.r.shadowMap.enabled = ombre; this.r.setPixelRatio(vp);
    return out;
  }
  private posaRitratto(id: IdFigura, m: Modello) {
    const o = m.ossa, g = (b: Osso, x = 0, y = 0, z = 0) => o[b]?.rotation.set(x, y, z);
    if (id === 'scudiero') { g('braccioD', -2.3, 0, -0.5); g('braccioS', -0.5, 0.2, 0); g('testa', 0.05, -0.2, 0); }
    if (id === 'arcieri' || id === 'vesper') { g('braccioS', -1.1, -0.3, 0.2); g('braccioD', -0.9, 0.7, 0); g('testa', 0.05, -0.3, 0.08); }
    if (id === 'golem') { g('braccioD', -2.5, 0, -0.3); g('braccioS', -0.4, 0, 0.35); }
    if (id === 'fungacci') { g('braccioD', -2.2, 0, -0.3); g('testa', 0.08, 0, 0.12); g('gambaS', -0.7); }
    if (id === 'cinghiale') { g('gambaS', -0.8); g('gambaD', -0.4); g('testa', 0.15, -0.35, 0); m.radice.rotation.x = -0.12; }
    if (id === 'strega') { g('braccioS', -1.7, 0, 0.6); g('testa', 0.0, -0.2, 0.05); }
    if (id === 'corvi') { g('braccioS', 0, 0, 0.55); g('braccioD', 0, 0, -0.55); g('manoS', 0, 0, 0.25); g('manoD', 0, 0, -0.25); }
    if (id === 'bombardiere') { g('braccioD', -0.7, 0, 0.1); g('testa', 0, -0.2, 0.08); }
    if (id === 'bruna') { g('braccioD', -0.45, 0, -0.25); g('braccioS', -0.3, 0, 0.5); g('testa', 0, -0.15, 0.06); }
  }

  // ---------- partita ----------

  nuova(p: Partita) {
    for (const a of [...this.attori.values(), ...this.morti]) { a.m.butta(); a.guardia?.butta(); }
    this.attori.clear(); this.morti = []; this.rovine.forEach((o) => o.removeFromParent()); this.rovine = [];
    for (const m of [...this.falchi.values(), ...this.martelli.map((x) => x.m), ...this.meteore.map((x) => x.m)]) m.butta();
    this.falchi.clear(); this.martelli = []; this.meteore = []; this.cosmoT = this.cosmo = this.bn = this.ferma = this.lenta = this.zoom = 0; this.fx.trauma = 0;
    this.anteprima(); this.p = p;
    for (const c of p.corpi) this.entra(c, true);
  }
  mostraCasa(id?: IdEroe) {
    this.casa?.m.butta(); this.casa = undefined;
    if (id) { const m = modello(id, 0); m.radice.position.set(0, 0, 4.6); m.radice.scale.setScalar(1.25); m.radice.rotation.y = 0.15; this.scena.add(m.radice); this.casa = { id, m, s: 0 }; }
    for (const a of this.attori.values()) if (a.c.genere === 'eroe' || !a.c.lato) a.m.radice.visible = !id;
    this.inquadra();
  }

  private entra(c: Corpo, subito = false) {
    const m = modello(c.figura, c.lato), s = SCALA[c.figura] ?? 1;
    m.radice.scale.setScalar(s); this.scena.add(m.radice);
    const a: Attore = { id: c.id, c, m, s, yaw: Math.atan2(c.dx, c.dz), fase: (c.id % 7) * 0.9, t: c.id * 0.37, gesto: -1, lungo: 1, botta: 0, schiaccia: 0, muore: 0, nato: subito ? 9 : 0, veloce: false, suprema: 0, atterrato: subito, hpVisti: c.hp };
    if (c.genere === 'torre') { a.yaw = 0; a.guardia = modello(c.figura === 'baluardo' ? 'bombardiere' : c.figura === 'rocca' ? 'strega' : 'arcieri', c.lato); a.guardia.radice.scale.setScalar(c.figura === 'vedetta' ? 0.9 : 1.05); a.guardia.radice.position.y = ALTEZZA_TORRE[c.figura as IdTorre]; m.radice.add(a.guardia.radice); }
    this.attori.set(c.id, a);
    return a;
  }

  eventi(ev: Evento[]) {
    const fx = this.fx, S = this.suoni;
    for (const e of ev) switch (e.t) {
      case 'schiera': { const c = this.p!.corpo(e.id); if (c && !this.attori.has(e.id)) this.entra(c); break; }
      case 'gesto': { const a = this.attori.get(e.id); if (a) { a.gesto = 0; a.lungo = a.c.c.gesto; } break; }
      case 'spara': { const a = this.attori.get(e.id); if (a) { const f = a.c.figura; S.suona(f === 'strega' || f === 'rocca' ? 'fuoco' : f === 'bombardiere' || f === 'baluardo' ? 'lancio' : 'freccia', a.c.x); } break; }
      case 'colpito': {
        const a = this.attori.get(e.id); if (!a) break;
        a.botta = 1; a.schiaccia = Math.min(1, a.schiaccia + 0.5);
        if (e.da === 'falco') { fx.colpo(a.c.x, 1.2, a.c.z, '#6fe3ff', 2.2); for (let i = 0; i < 3; i++) fx.metti({ x: a.c.x + fx.tra(-0.6, 0.6), y: 2 + i * 0.5, z: a.c.z, vita: 0.25, attesa: i * 0.05, da: 2, a: 3, alto: 1.8, col: '#ffffff', col2: '#58c8ff', tex: 'fulmine', rot: fx.tra(-0.3, 0.3), luce: true }); fx.scossa(0.16); S.suona('fulmine', a.c.x); }
        if (e.da === 'fiume') fx.spruzzo(a.c.x, 0, 8, 6);
        break;
      }
      case 'impatto': this.impatto(e); break;
      case 'magia': this.lanciaMagia(e); break;
      case 'crepa': { const x = PONTI[e.ponte].x; fx.scossa(0.15); fx.pietre(x, 0.3, 0, 5, ['#b87a43', '#6d4028'], 3, 0.18, true); S.suona('crepa', x); break; }
      case 'crollo': this.arena.crollo(e.ponte, fx); S.suona('crollo', PONTI[e.ponte].x); break;
      case 'riparato': S.suona('legno', PONTI[e.ponte].x); break;
      case 'suprema': this.suprema(e); break;
      case 'martello': this.martellata(e.x, e.z, e.r); break;
      case 'falco': S.suona('falco'); fx.scossa(0.5); this.bn = 0.16; break;
      case 'torre': case 'sveglia': case 'doppia': case 'supplementari': case 'fine': break;
      case 'morto': this.morte(e.c); break;
    }
  }

  private impatto(e: Extract<Evento, { t: 'impatto' }>) {
    const fx = this.fx, S = this.suoni, q = SQUADRA[e.lato];
    switch (e.da) {
      case 'meteora': fx.scoppio(e.x, e.z, e.r, 2); fx.scossa(0.75); this.ferma = Math.max(this.ferma, 0.07); fx.metti({ x: e.x, y: 0.055, z: e.z, vita: 4, da: e.r * 1.4, a: e.r * 1.9, col: '#ff9a3a', col2: '#3a1a22', tex: 'crepa', terra: true, rot: fx.r() * 6 }); fx.pietre(e.x, 0.5, e.z, 18, ['#5a3340', '#7a4148', '#ff8a1e'], 7, 0.42); S.suona('botto', e.x); break;
      case 'gelo': fx.gelata(e.x, e.z, e.r); fx.scossa(0.2); S.suona('gelo', e.x); break;
      case 'strega': fx.scoppio(e.x, e.z, e.r * 0.72, 0.7); fx.scossa(0.08); S.suona('vampa', e.x); break;
      case 'baluardo': case 'bombardiere': fx.scoppio(e.x, e.z, e.r * 0.85, 1); fx.pietre(e.x, 0.3, e.z, 5, ['#8b7a60', '#b39a74'], 4, 0.2); fx.scossa(0.18); S.suona('scoppio', e.x); break;
      case 'golem': if (e.r) { fx.scoppio(e.x, e.z, e.r * 0.9, 1); fx.pietre(e.x, 1, e.z, 16, ['#8b8fa3', '#6c6f88', '#6fae4a'], 6, 0.5); fx.scossa(0.4); S.suona('scoppio', e.x); } else { fx.colpo(e.x, 1, e.z, '#ffd9a0', 1.8); fx.pietre(e.x, 0.6, e.z, 5, ['#b3a294', '#d8cbb8'], 4, 0.24); fx.polvere(e.x, e.z, 6, 0.8); fx.scossa(0.2); S.suona('masso', e.x); } break;
      case 'bruna': if (e.r < 2) { fx.colpo(e.x, 0.8, e.z, '#ffb13d', 1.6); fx.metti({ x: e.x, y: 0.05, z: e.z, vita: 0.4, da: 0.6, a: 3, col: '#fff2d0', tex: 'onda', terra: true, rot: fx.r() * 6 }); fx.polvere(e.x, e.z, 5, 0.7); fx.scossa(0.12); S.suona('martello', e.x); } break;
      case 'cinghiale': fx.colpo(e.x, 0.9, e.z, '#ffd9a0', 1.4); fx.polvere(e.x, e.z, 5, 0.6); fx.scossa(0.1); S.suona('masso', e.x); break;
      case 'vesper': fx.colpo(e.x, 1, e.z, '#6fe3ff', 1); S.suona('punta', e.x); break;
      case 'rocca': fx.colpo(e.x, 0.8, e.z, '#ffb347', 1.3); fx.polvere(e.x, e.z, 3, 0.5); S.suona('punta', e.x); break;
      case 'scudiero': fx.colpo(e.x, 1, e.z, '#dfe9ff', 1); S.suona('spada', e.x); break;
      default: fx.colpo(e.x, 0.9, e.z, q.chiaro, 0.7); S.suona('punta', e.x);
    }
  }

  private lanciaMagia(e: Extract<Evento, { t: 'magia' }>) {
    this.fx.metti({ x: e.x, y: 0.08, z: e.z, vita: e.tra + 0.1, da: e.r * 2.3, a: e.r * 2.1, col: SQUADRA[e.lato].chiaro, tex: 'mira', terra: true, vr: 1.5, sale: 0.12 });
    const m = modello(e.carta, e.lato); m.radice.visible = false; this.scena.add(m.radice);
    this.meteore.push({ m, t: 0, tra: e.tra, x: e.x, z: e.z, id: e.carta, r: e.r, lato: e.lato }); this.suoni.suona(e.carta === 'gelo' ? 'brina' : 'fischio', e.x);
  }

  private suprema(e: Extract<Evento, { t: 'suprema' }>) {
    const a = this.attori.get(e.id); if (a) { a.suprema = 0.0001; a.gesto = -1; }
    this.arena.centraCosmo(e.x, e.z, e.eroe === 'bruna' ? (e.lato ? '#ff4a6a' : '#8a3cff') : e.lato ? '#c03cff' : '#2f7dff');
    this.cosmoT = e.eroe === 'bruna' ? 2.0 : 2.5; this.zoom = 1; this.zx = e.x; this.zz = e.z;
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

  private morte(c: Corpo) {
    const a = this.attori.get(c.id); if (!a) return;
    this.attori.delete(c.id); const fx = this.fx, q = SQUADRA[c.lato];
    if (c.genere === 'torre') {
      const k = c.figura === 'rocca' ? 1.6 : c.figura === 'baluardo' ? 1.3 : 0.95; this.suoni.suona('torre', c.x);
      fx.scossa(0.9); this.ferma = 0.1; this.lenta = c.figura === 'rocca' ? 1.6 : 0.4;
      for (let i = 0; i < 4 * k; i++) fx.scoppio(c.x + fx.tra(-0.8, 0.8) * k, c.z + fx.tra(-0.8, 0.8) * k, 1.8 * k, 1);
      fx.pietre(c.x, 2.4 * k, c.z, 40 * k, ['#d8cbb8', '#a99a90', '#a5683a', q.base], 7.5, 0.7); for (let i = 0; i < 10; i++) fx.metti({ x: c.x + fx.tra(-1, 1), y: fx.tra(0.4, 3), z: c.z + fx.tra(-1, 1), vx: fx.tra(-1.5, 1.5), vy: fx.tra(0.6, 2), vz: fx.tra(-1, 1), frena: 1, vita: fx.tra(1.2, 2.4), attesa: i * 0.03, da: 1, a: 3.2 * k, col: '#e9dcc6', col2: '#b9a99a', tex: 'fumo', alfa: 0.8, rot: fx.r() * 6, vr: 0.5 });
      const { g } = speciale('rovine', c.lato), { m } = materiale(), o = new THREE.Group(); o.add(new THREE.Mesh(g, m), new THREE.Mesh(g, contorno)); o.children[0].castShadow = true; o.position.set(c.x, 0, c.z); o.scale.setScalar(1.15 * k); this.scena.add(o); this.rovine.push(o);
      a.guardia?.butta(); a.m.butta(); return;
    }
    if (c.genere === 'edificio') { fx.pietre(c.x, 1, c.z, 14, c.figura === 'balestra' ? ['#a5683a', '#6d4028', '#8b8fa3'] : ['#ffe7c2', '#6d4b3c', q.base], 5, 0.4); fx.polvere(c.x, c.z, 10, 1.1); fx.scossa(0.2); this.suoni.suona('crepa', c.x); a.m.butta(); return; }
    if (c.genere === 'eroe') { fx.scossa(0.4); this.ferma = 0.08; fx.metti({ x: c.x, y: 1.2, z: c.z, vita: 0.5, da: 1, a: 6, col: '#ffffff', col2: '#ffc23c', tex: 'stella', luce: true }); for (let i = 0; i < 14; i++) fx.metti({ x: c.x, y: 1, z: c.z, vx: fx.tra(-3, 3), vy: fx.tra(2, 7), vz: fx.tra(-3, 3), g: 5, vita: fx.tra(0.8, 1.6), da: 0.5, a: 0.1, col: '#ffe48a', col2: '#ff9a2e', tex: 'stella', luce: true }); this.suoni.suona('eroeMorto', c.x); }
    else this.suoni.suona('via', c.x);
    a.muore = 0.0001; this.morti.push(a);
  }

  anteprima(id?: IdCarta, x = 0, z = 0, ok = true) {
    const u = this.arena.zona.uniforms, magia = !!id && CARTE[id].tipo === 'magia';
    u.k.value += ((id && !magia ? 1 : 0) - u.k.value) * 0.25;
    if (this.fant && this.fant.id !== id) { this.fant.m.forEach((m) => m.butta()); this.fant = undefined; }
    if (!id) return;
    if (this.p) { const giu = (cx: number) => !this.p!.corpi.some((c) => c.genere === 'torre' && c.lato === 1 && c.corsia === cx); u.lib.value.set(+giu(-1), +giu(0), +giu(1)); }
    const carta = CARTE[id], n = carta.quanti ?? 1;
    if (!this.fant) { this.fant = { id, m: magia ? [] : Array.from({ length: n }, () => modello(id, 0)) }; this.fant.m.forEach((m) => { m.radice.scale.setScalar(SCALA[id] ?? 1); m.radice.rotation.y = Math.PI; this.scena.add(m.radice); }); }
    this.fant.m.forEach((m, j) => { const a = (j / n) * 6.283 + (n === 2 ? 0 : 0.6), r = n > 1 ? 0.55 + n * 0.06 : 0; m.radice.position.set(x + Math.cos(a) * r, 0.25 + Math.sin(this.t * 6) * 0.08 + (carta.corpo?.vola ? 1.2 : 0), z + Math.sin(a) * r); m.u.tinta.value.set(ok ? '#bff6ff' : '#ff4a4a'); m.u.lampo.value = ok ? 0.3 : 0.65; });
    const R = carta.magia?.raggio ?? 0;
    const c = ok ? '#ffffff' : '#ff5a5a';
    this.istante({ x, y: 0.09, z, da: R ? R * 2.2 : 1.6 + n * 0.25, col: c, tex: 'mira', rot: this.t });
    // per chi tira da lontano si vede fin dove arriva
    if (carta.corpo && carta.corpo.gittata > 3) this.istante({ x, y: 0.08, z, da: (carta.corpo.gittata + carta.corpo.raggio + 0.5) * 2.25, col: '#ffffff', tex: 'mira', rot: -this.t * 0.2, alfa: 0.45 });
  }
  /** segno a terra che dura un fotogramma */
  private istante(o: Omit<Grano, 'vita'>) { this.fx.metti({ ...o, vita: 1, terra: true, attimo: true }); }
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
      a.muore += dt; const t = a.muore / 0.42, m = a.m;
      m.radice.position.y += dt * 2.2 * (1 - t); m.radice.rotation.x = -esci(t) * 1.3; m.u.lampo.value = stringi(t * 1.6); m.u.tinta.value.set('#fff6e0'); m.radice.scale.setScalar(a.s * (1 - entra(t)) + 0.001);
      if (t >= 1) { fx.anima(a.c.x, 1.4, a.c.z, SQUADRA[a.c.lato].chiaro, a.c.c.massa > 5 ? 1.7 : 1); m.butta(); }
    }
    this.morti = this.morti.filter((a) => a.muore < 0.42);
    if (p) this.proiettili(p, k);
    this.speciali(dv, k);
    if (this.casa) { const c = this.casa; c.s += dt; const o = c.m.ossa, q = Math.sin(c.s * 2.1); this.riposa(c.m); o.busto!.rotation.x = q * 0.03; o.busto!.position.y += q * 0.012; o.testa!.rotation.set(-q * 0.02, Math.sin(c.s * 0.7) * 0.25, 0); o.braccioS!.rotation.set(-0.15, 0, 0.12 + q * 0.03); o.extra!.rotation.set(0.05 + Math.sin(c.s * 1.6) * 0.08, 0, Math.sin(c.s * 1.2) * 0.06); if (c.id === 'bruna') o.braccioD!.rotation.set(-0.15, 0, -0.08 - q * 0.02); else { o.braccioS!.rotation.set(-0.7, -0.2, 0.2); o.braccioD!.rotation.set(-0.1, 0, -0.1); } }
    if (this.casa) this.barre.n = 0;
    this.barre.chiudi();
    fx.passo(dv);
    this.arena.passo(this.t, dv, p, fx, (i, z) => { let s = 0; for (const a of this.attori.values()) { const c = a.c; if (!c.c.vola && Math.abs(c.x - PONTI[i].x) < PONTI[i].l + 0.2 && Math.abs(c.z - z) < 0.5) s += Math.min(1.6, c.c.massa / 6); } return Math.min(1.8, s); });

    // il cielo cambia durante le supreme
    this.cosmoT = Math.max(0, this.cosmoT - dv); this.cosmo += ((this.cosmoT > 0 ? 1 : 0) - this.cosmo) * Math.min(1, dt * (this.cosmoT > 0 ? 2.6 : 5)); if (this.cosmo < 0.01 && !this.cosmoT) this.cosmo = 0;
    this.arena.cosmo.uniforms.k.value = this.cosmo;
    const f = this.cosmo; this.sole.intensity = 2.7 - f * 1.5; this.cielo.intensity = 1.55 - f * 0.25; this.sole.color.set('#fff0cf').lerp(new THREE.Color('#b9a0ff'), f); this.cielo.color.set('#dcecff').lerp(new THREE.Color('#9a7bff'), f);
    (this.scena.background as THREE.Color).set('#e9c08a').lerp(new THREE.Color('#160a34'), f); this.scena.fog!.color.copy(this.scena.background as THREE.Color);
    this.bn = Math.max(0, this.bn - dt); const filtro = this.bn > 0 ? 'grayscale(1) contrast(1.55) brightness(1.12)' : ''; if (this.tela.style.filter !== filtro) this.tela.style.filter = filtro;

    // camera: scossa e avvicinamento
    this.zoom = Math.max(0, this.zoom - dv / 1.7); const z = Math.sin(dolce(1 - this.zoom) * Math.PI) * (this.zoom > 0 ? 1 : 0), tr = this.scosse ? fx.trauma * fx.trauma : 0, T = this.t * 30;
    this.cam.position.set(this.base.x + this.zx * z * 0.18 + Math.sin(T * 1.7) * tr * 0.7, this.base.y - z * this.base.y * 0.11 + Math.sin(T * 2.3) * tr * 0.5, this.base.z - z * this.base.z * 0.11 + this.zz * z * 0.12);
    if (this.casa) this.cam.position.x += Math.sin(this.t * 0.25) * 0.5;
    this.cam.lookAt(this.guarda.x + this.zx * z * 0.18, this.guarda.y, this.guarda.z + this.zz * z * 0.12); this.cam.rotateZ(Math.sin(T * 1.1) * tr * 0.03);
    this.r.render(this.scena, this.cam);
  }

  private riposa(m: Modello) { for (const k in m.ossa) { const b = m.ossa[k as Osso]!; b.rotation.set(0, 0, 0); b.position.copy(m.riposo[k as Osso]!); } }

  private muovi(a: Attore, dt: number, k: number) {
    const { c, m } = a, o = m.ossa, fx = this.fx, gelato = c.gelo > 0, d = gelato ? 0 : dt;
    a.t += d; a.nato += dt; a.botta = Math.max(0, a.botta - dt * 6); a.schiaccia = Math.max(0, a.schiaccia - dt * 5);
    m.u.lampo.value = a.botta * 0.75; m.u.tinta.value.set('#ffffff');
    m.u.gelo.value += ((gelato ? 1 : 0) - m.u.gelo.value) * Math.min(1, dt * 9);
    const x = mischia(c.px, c.x, k), z = mischia(c.pz, c.z, k), R = m.radice, f = c.figura;
    if (c.genere === 'torre') { this.torre(a, d); return; }
    // direzione
    if (c.c.velocita || f === 'balestra') { const y = Math.atan2(c.dx, c.dz); let q = y - a.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); a.yaw += q * Math.min(1, d * 12); }
    this.riposa(m);
    let y = 0, sy = 1; const vola = !!c.c.vola;
    // colpo: carica lenta, scatto veloce, ritorno morbido
    let at = 0;
    if (a.gesto >= 0) {
      a.gesto += d; const w = a.lungo, q = a.gesto;
      at = q < w * 0.75 ? -esci(q / (w * 0.75)) : q < w ? mischia(-1, 1, entra((q - w * 0.75) / (w * 0.25))) : 1 - dolce((q - w) / 0.38);
      if (q > w + 0.38 || (c.colpo < 0 && q < w * 0.8 && q > 0.1)) { a.gesto = -1; if (q < w * 0.8) at = 0; }
    }
    const cam = c.muove && !gelato && c.stordito <= 0 && c.nasce <= 0;
    if (cam) a.fase += d * c.c.velocita * (f === 'golem' ? 3.4 : f === 'fungacci' ? 7.5 : f === 'cinghiale' ? 6.4 : 6.2);
    const s = cam ? Math.sin(a.fase) : 0, cc = cam ? Math.cos(a.fase) : 0, q = Math.sin(a.t * 2.4);

    if (f === 'cinghiale') {
      if (cam) { o.gambaS!.rotation.x = s * 0.95; o.gambaD!.rotation.x = Math.sin(a.fase + 0.6) * 0.95; o.gambaS2!.rotation.x = -s * 0.95; o.gambaD2!.rotation.x = -Math.sin(a.fase + 0.6) * 0.95; o.busto!.rotation.x = cc * 0.12; y = Math.abs(s) * 0.16; if (fx.r() < dt * 9) fx.polvere(x, z, 1, 0.4); }
      o.extra!.rotation.z = Math.sin(a.t * 9) * 0.3; o.testa!.rotation.x = q * 0.04 + (at < 0 ? -at * 0.55 : -at * 0.6); o.busto!.position.z += at * 0.35; o.busto!.rotation.x += at < 0 ? at * 0.12 : at * 0.1;
      if (Math.abs(z) < FIUME + 0.5) { const t = stringi((z + FIUME + 0.5) / (2 * FIUME + 1)); y += Math.sin(t * Math.PI) * 1.9; o.busto!.rotation.x += (t - 0.5) * 0.6 * -Math.sign(c.dz || 1); o.gambaS!.rotation.x = o.gambaD!.rotation.x = -0.9; o.gambaS2!.rotation.x = o.gambaD2!.rotation.x = 0.9; }
    } else if (f === 'corvi') {
      const b = Math.sin(a.t * (at ? 19 : 12) + c.id); o.braccioS!.rotation.z = b * 0.6; o.braccioD!.rotation.z = -b * 0.6; const b2 = Math.sin(a.t * (at ? 19 : 12) + c.id - 0.9); o.manoS!.rotation.z = b2 * 0.6; o.manoD!.rotation.z = -b2 * 0.6;
      y = 1.35 - b * 0.1 + at * -0.3; o.busto!.rotation.x = (cam ? 0.2 : 0) + at * 0.6; o.busto!.position.z += at * 0.45; o.extra!.rotation.x = b * 0.12;
    } else if (f === 'balestra') { o.busto!.position.z -= at > 0 ? at * 0.28 : 0; o.busto!.rotation.x = at < 0 ? at * 0.08 : 0; }
    else if (f === 'fungaia') { const pr = c.prossimo < 0.6 ? Math.sin((0.6 - c.prossimo) * 18) * 0.09 : 0; sy = 1 + q * 0.015 + pr; o.testa!.rotation.z = q * 0.03; }
    else {
      const pesante = f === 'golem', due = f === 'bruna' || pesante, passoL = pesante ? 0.5 : 0.85;
      o.gambaS!.rotation.x = s * passoL; o.gambaD!.rotation.x = -s * passoL;
      o.braccioS!.rotation.x = -s * 0.65; o.braccioD!.rotation.x = s * (f === 'bruna' ? 0.2 : 0.5);
      y = Math.abs(cc) * (pesante ? 0.07 : 0.11) * (cam ? 1 : 0); o.busto!.rotation.z = s * (pesante ? 0.11 : 0.06); o.busto!.rotation.x = cam ? 0.13 : 0; o.testa!.rotation.z = -s * 0.05;
      if (!cam) { o.busto!.position.y += q * 0.014; o.braccioS!.rotation.z = 0.08 + q * 0.03; o.braccioD!.rotation.z = -0.08 - q * 0.03; o.testa!.rotation.y = Math.sin(a.t * 0.8) * 0.12; }
      o.extra!.rotation.x = cam ? 0.45 + Math.sin(a.fase * 2 - 1) * 0.12 : 0.05 + q * 0.05;
      if (at) {
        const su = at < 0 ? -at : 0, giu = at > 0 ? at : 0;
        if (f === 'arcieri' || f === 'vesper') { const h = Math.min(1, su * 1.6 + giu); o.busto!.rotation.y = -0.35 * h; o.braccioS!.rotation.set(-1.55 * h, 0.35 * h, 0); o.braccioD!.rotation.set(-1.5 * h, 0.75 * h, -su * 0.5); o.manoD!.rotation.x = -su * 0.7; o.busto!.rotation.x = -giu * 0.12; o.testa!.rotation.y = 0.3 * h; }
        else if (due) { const g = pesante ? 2.7 : 2.6; o.braccioD!.rotation.x = -su * g - giu * 0.7; o.braccioS!.rotation.x = -su * (pesante ? 2.7 : 2.2) - giu * 0.8; o.busto!.rotation.x = -su * 0.32 + giu * 0.5; o.busto!.rotation.y = pesante ? 0 : -su * 0.35 + giu * 0.25; y += su * (pesante ? 0.1 : 0.25); sy = 1 + su * 0.06 - giu * 0.1; }
        else if (f === 'strega' || f === 'bombardiere') { o.braccioD!.rotation.x = -su * 2.7 - giu * 1.2; o.busto!.rotation.x = -su * 0.22 + giu * 0.35; o.busto!.rotation.y = -su * 0.4 + giu * 0.25; o.braccioS!.rotation.x = -su * 0.9; if (f === 'strega' && su > 0.3) fx.metti({ x: x + Math.sin(a.yaw) * 0.3, y: 2.6, z: z + Math.cos(a.yaw) * 0.3, vy: 1, vita: 0.2, da: 0.9 * su, a: 0.2, col: '#ffe28a', col2: '#ff5a1f', tex: 'fiamma', rot: fx.tra(-0.5, 0.5), luce: true }); }
        else { o.braccioD!.rotation.x = -su * 2.6 - giu * 0.7; o.busto!.rotation.y = -su * 0.5 + giu * 0.55; o.busto!.rotation.x = -su * 0.12 + giu * 0.28; o.busto!.position.z += giu * 0.16; }
      }
      if (pesante && cam) { const g = Math.sign(s); if (g !== Math.sign(Math.sin(a.fase - d * 3))) { fx.polvere(x, z, 4, 0.6); fx.scossa(0.06); this.suoni.suona('passo', x); } }
      // suprema dell'eroe
      if (a.suprema > 0) {
        a.suprema += d; const t = a.suprema;
        if (f === 'bruna') {
          const su = t < 0.35 ? -0.18 * esci(t / 0.35) : 0, v = t < 0.35 ? 0 : t < 1.2 ? Math.sin(stringi((t - 0.35) / 0.85) * Math.PI) * 2.6 : 0; y += v; sy = 1 + su + (t > 1.2 ? -0.22 * (1 - dolce((t - 1.2) / 0.4)) : 0);
          const al = t < 1.02 ? esci((t - 0.2) / 0.3) : 1 - entra((t - 1.02) / 0.18) * 0.75; o.braccioD!.rotation.x = -3.0 * al; o.braccioS!.rotation.x = -2.9 * al; o.busto!.rotation.x = t < 1.02 ? -0.3 * al : 0.6 * (1 - dolce((t - 1.4) / 0.4));
        } else { const h = esci(t / 0.3), giu = t > 1.2 ? 1 - dolce((t - 1.2) / 0.5) : 0; o.busto!.rotation.y = -0.4 * h; o.braccioS!.rotation.set(-1.7 * h, 0.35, 0); o.braccioD!.rotation.set(-1.6 * h, 0.8 * h, t < 1.2 ? -0.6 * h : 0); o.busto!.rotation.x = -0.2 * giu; y += t < 1.2 ? Math.sin(stringi(t / 1.2) * Math.PI * 0.5) * 0.8 : 0.8 * giu; }
        if (t < 1.15) for (let i = 0; i < 2; i++) { const an = fx.r() * 6.283, D = fx.tra(1.5, 3.2), cl = f === 'bruna' ? '#ffcf5a' : '#6fe3ff'; fx.metti({ x: x + Math.cos(an) * D, y: fx.tra(0.2, 2.8), z: z + Math.sin(an) * D, vx: -Math.cos(an) * D * 2.6, vy: 0.5, vz: -Math.sin(an) * D * 2.6, vita: 0.36, da: 0.75, a: 0.15, col: '#ffffff', col2: cl, tex: f === 'bruna' ? 'scia' : i ? 'piuma' : 'scia', lungo: true, luce: true }); }
        if (t < 1.2) this.istante({ x, y: 0.09, z, da: 4.4, col: f === 'bruna' ? '#ffcf5a' : '#8fe9ff', tex: 'rune', rot: this.t * 2 });
        if (t > 1.7) a.suprema = 0;
      }
    }
    // entrata in campo: cade dal cielo, si schiaccia, alza polvere
    const giu = c.genere === 'truppa' && c.c.massa < 3 && Math.abs(c.px - c.x) < 0.01 && a.nato < 0.3 && c.nasce < 0.5 ? 0.2 : 0.3;
    if (a.nato < giu) { const t = a.nato / giu; y += (1 - entra(t)) * 7; sy *= 1.25; }
    else if (a.nato < 0.75) {
      if (!a.atterrato) { a.atterrato = true; fx.polvere(x, z, c.c.massa > 5 ? 10 : 5, c.c.massa > 5 ? 1.1 : 0.6); fx.metti({ x, y: 0.05, z, vita: 0.4, da: 0.6, a: 2 + c.c.raggio * 2.4, col: SQUADRA[c.lato].chiaro, tex: 'onda', terra: true }); if (c.c.massa > 5) fx.scossa(0.22); this.suoni.suona(c.c.massa > 5 ? 'tonfo' : 'posa', x); }
      const t = (a.nato - giu) / (0.75 - giu); sy *= 1 - Math.cos(t * 9) * Math.exp(-t * 4.5) * 0.3;
    }
    if (c.stordito > 0 && a.suprema <= 0) { o.testa && (o.testa.rotation.z = Math.sin(a.t * 7) * 0.2); if (fx.r() < dt * 7) { const an = this.t * 5; fx.metti({ x: x + Math.cos(an) * 0.6, y: (ALTO[f] ?? 2.1) + 0.1, z: z + Math.sin(an) * 0.6, vita: 0.4, da: 0.5, a: 0.2, col: '#fff6c0', col2: '#ffc23c', tex: 'stella', luce: true, vr: 4 }); } }
    sy *= 1 - a.schiaccia * 0.13; const sl = a.s / Math.sqrt(sy);
    const ponte = !vola && Math.abs(z) < FIUME ? 0.06 : 0;
    R.position.set(x, y * a.s + ponte, z); R.rotation.set(0, a.yaw, 0); R.scale.set(sl, a.s * sy, sl);
    if (c.genere === 'eroe') this.istante({ x, y: 0.07, z, da: 2.1, col: c.lato ? '#ff8a5c' : '#ffd75a', tex: 'rune', rot: this.t * 0.7, alfa: 0.95 });
    else this.istante({ x, y: 0.065, z, da: c.c.raggio * 3.4, col: SQUADRA[c.lato].base, tex: 'bruciato', alfa: 0.6 });
    if (c.hp < c.hpMax - 0.5 || c.genere === 'eroe') this.barre.metti(x, (ALTO[f] ?? 2.15) * (vola ? 1 : a.s) + 0.45, z, stringi(c.hp / c.hpMax), c.genere === 'eroe' ? 1.9 : c.c.massa > 5 ? 1.6 : 1.15, c.genere === 'eroe' && !c.lato ? 2 : c.lato, c.genere === 'eroe' ? 0.33 : 0.25);
  }

  private torre(a: Attore, d: number) {
    const { c, m } = a, g = a.guardia!, o = g.ossa, fx = this.fx, tr = a.schiaccia * 0.07;
    m.radice.position.set(c.x + Math.sin(this.t * 60) * tr, 0, c.z + Math.cos(this.t * 47) * tr);
    this.riposa(g); let at = 0;
    if (a.gesto >= 0) { a.gesto += d; const w = a.lungo, q = a.gesto; at = q < w * 0.75 ? -esci(q / (w * 0.75)) : q < w ? 1 : 1 - dolce((q - w) / 0.35); if (q > w + 0.35) a.gesto = -1; }
    const y = Math.atan2(c.dx, c.dz); let q = y - a.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); a.yaw += q * Math.min(1, d * 10); g.radice.rotation.y = a.yaw;
    const b = Math.sin(a.t * 2.3); o.busto!.position.y += b * 0.014;
    const h = Math.min(1, Math.abs(at) * 1.5);
    if (c.figura !== 'vedetta') { if (!c.sveglia) { o.testa!.rotation.x = 0.35 + b * 0.05; o.busto!.rotation.x = 0.12; } o.braccioD!.rotation.x = at < 0 ? at * 2.6 : -at * 1.1; o.busto!.rotation.x += at < 0 ? at * 0.2 : at * 0.3; }
    else { o.busto!.rotation.y = -0.35 * h; o.braccioS!.rotation.set(-1.55 * h, 0.35 * h, 0); o.braccioD!.rotation.set(-1.5 * h, 0.75 * h, at < 0 ? at * 0.5 : 0); }
    g.u.gelo.value = m.u.gelo.value; m.u.lampo.value = a.botta * 0.4;
    // fuma quando è messa male
    const v = c.hp / c.hpMax;
    if (v < 0.55 && fx.r() < d * (v < 0.28 ? 7 : 3)) { fx.metti({ x: c.x + fx.tra(-0.9, 0.9), y: fx.tra(1.2, 3), z: c.z + 0.6, vx: 0.4, vy: fx.tra(1, 2), vita: fx.tra(0.9, 1.6), da: 0.5, a: 1.7, col: '#5d4a58', col2: '#a294a0', tex: 'fumo', alfa: 0.6, rot: fx.r() * 6 }); if (v < 0.28) fx.fuoco(c.x + fx.tra(-0.8, 0.8), fx.tra(1, 2.8), c.z + 0.9, 0.3, 2); }
  }

  private proiettili(p: Partita, k: number) {
    const n = [0, 0]; let nb = 0; const O = new THREE.Object3D(), fx = this.fx;
    for (const b of p.proiettili) {
      const x = mischia(b.px, b.x, k), z = mischia(b.pz, b.z, k), t = stringi(b.fatto / b.lungo), y0 = b.alto ? (b.da === 'baluardo' ? 3 : 4.6) : b.da === 'strega' ? 2.2 : 1.25, bom = b.da === 'bombardiere' || b.da === 'baluardo', brace = b.da === 'strega' || b.da === 'rocca', arco = bom ? b.lungo * 0.28 : brace ? 0.4 : b.lungo * 0.09;
      const y = mischia(y0, 0.8, t) + 4 * arco * t * (1 - t), dy = (0.8 - y0 + 4 * arco * (1 - 2 * t)) / b.lungo, an = Math.atan2(b.tx - b.x, b.tz - b.z);
      if (brace) {
        fx.metti({ x, y, z, vita: 0.09, da: 1.5, a: 1.1, col: '#fff3c0', col2: '#ff9a2e', tex: 'alone', luce: true });
        for (let i = 0; i < 2; i++) fx.metti({ x: x + fx.tra(-0.15, 0.15), y: y + fx.tra(-0.15, 0.15), z, vx: fx.tra(-0.8, 0.8), vy: fx.tra(-0.2, 1), vz: fx.tra(-0.8, 0.8), vita: 0.3, da: 0.85, a: 0.15, col: '#ffd34d', col2: '#ff3a1a', tex: 'fiamma', rot: fx.r() * 6, luce: true });
      } else if (bom) { O.position.set(x, y, z); O.rotation.set(this.t * 9, 0, 0); O.scale.setScalar(1.15); O.updateMatrix(); if (nb < 24) this.bombe.setMatrixAt(nb++, O.matrix); fx.metti({ x, y: y + 0.3, z, vita: 0.4, da: 0.35, a: 0.7, col: '#fff0d8', col2: '#a294a0', tex: 'fumo', alfa: 0.5, rot: fx.r() * 6 }); }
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
