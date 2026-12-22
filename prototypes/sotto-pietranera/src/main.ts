import './stile.css';
import * as THREE from 'three';
import { play, playForge, playGiant, playMusic, setSound, unlockAudio } from '../../../cripta/src/audio';
import { ENEMY_BY_ID } from '../../../cripta/src/game/enemies';
import { creaFiamma, tempoFiamme } from '../../../cripta/src/render/fiamma';
import { discGeo, flareTex, glowMat, glowSprite, glowTex, jaggedGeo, shockTex, spireGeo } from '../../../cripta/src/render/fxtex';
import { animateRig, buildEnemy, type Rig } from '../../../cripta/src/render/models';
import { backOut, clamp01, easeInOutSine, easeInQuad, easeOutCubic, easeOutQuad } from '../../../cripta/src/render/motion';
import { riconosci, type P, type Runa } from './rune';
import { COLONNE, META, Nastro, Polvere, SFOGHI, V, caso, mani, pianoCrepe, stanza } from './scena';

// ───────── manopole ─────────
const K = {
  vel: 3.7, vita: 100, occhi: 1.55,
  portata: 2.7, danno: [26, 26, 48], durata: [0.5, 0.5, 0.78], colpoA: [0.2, 0.19, 0.36],
  schivaVel: 11, schivaT: 0.28, invuln: 0.36, schivaOgni: 0.75, bullet: 0.55,
  mana: 3, manaOgni: 5, lento: 0.16, disegnoMax: 6,
  fuoco: 62, raggioFuoco: 2.8, fulmine: 38, gelo: 16, geloT: 3.6, frantuma: 2.2,
  suprema: 150, raggioSuprema: 7.5,
};
const TIPI = {
  scheletro: { nome: 'Scheletro', hp: 95, danno: 14, vel: 2.1, portata: 1.75, tell: 0.75, ripresa: 0.9, scala: 1.42, peso: 1, area: 0 },
  orco: { nome: 'Orco', hp: 290, danno: 30, vel: 1.7, portata: 2.3, tell: 1.15, ripresa: 1.5, scala: 1.6, peso: 3.2, area: 3 },
} as const;
type Tipo = keyof typeof TIPI;
const ONDATE: Tipo[][] = [['scheletro'], ['scheletro', 'scheletro'], ['orco', 'scheletro']];

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const gioco = $('#gioco'), hud = $('#hud'), msgEl = $('#msg'), velo = $('#velo'), tela = $<HTMLCanvasElement>('#runa');
const dito = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
gioco.classList.toggle('mouse', !dito);
$('#come').textContent = dito
  ? 'Pollice sinistro per muoverti, destro per guardare.\nQuando il nemico alza l’arma, schiva. Col tasto blu disegni una runa.'
  : 'WASD per muoverti, mouse per guardare, clic per colpire, Spazio per schivare.\nE per disegnare una runa, R per la suprema.';

// ───────── grafica ─────────
const renderer = new THREE.WebGLRenderer({ canvas: $<HTMLCanvasElement>('#scena'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.autoClear = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0f16');
scene.fog = new THREE.Fog('#0d0f16', 7, 24);
const cam = new THREE.PerspectiveCamera(72, 2, 0.06, 60), camM = new THREE.PerspectiveCamera(58, 2, 0.02, 10);
cam.rotation.order = 'YXZ';
const { luci, fiamme } = stanza(scene);
const M = mani();
const luce = new Polvere(1100, true), fumo = new Polvere(260, false), luceM = new Polvere(260, true);
scene.add(luce.pts, fumo.pts);
M.scene.add(luceM.pts);
const lampo = new THREE.PointLight('#ff8a3a', 0, 16, 1.5);
scene.add(lampo);
const scia = new Nastro('#ff7a20', 26);
M.scene.add(scia.mesh);

let W = 0, H = 0, girato = false, dens = Math.min(1.5, devicePixelRatio || 1);
function misura() {
  const w = innerWidth, h = innerHeight;
  // telefono tenuto dritto: si gira il gioco, così si può giocare anche se l'app non ruota
  girato = dito && h > w;
  [W, H] = girato ? [h, w] : [w, h];
  gioco.style.cssText = `width:${W}px;height:${H}px;transform:${girato ? `translateX(${w}px) rotate(90deg)` : 'none'}`;
  renderer.setPixelRatio(dens);
  renderer.setSize(W, H, false);
  tela.width = W;
  tela.height = H;
  for (const c of [cam, camM]) {
    c.aspect = W / H;
    c.updateProjectionMatrix();
  }
  for (const [p, c] of [[luce, cam], [fumo, cam], [luceM, camM]] as const) p.scala.value = (H * dens) / (2 * Math.tan((c.fov * Math.PI) / 360));
}
addEventListener('resize', misura);
misura();
const locale = (e: PointerEvent): P => (girato ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

// ───────── stato ─────────
interface Nemico { tipo: Tipo; rig: Rig; hp: number; x: number; z: number; yaw: number; stato: 'nasce' | 'segue' | 'carica' | 'colpo' | 'ripresa' | 'stordito' | 'morto'; t: number; atk: number; hit: number; gelo: number; vx: number; vz: number; colpito: boolean; lato: number; orologio: number; muove: boolean; ombra: THREE.Mesh; segno: THREE.Mesh; barra: HTMLElement; bianco: number; caduta: number }
const io = { x: 0, z: 5.5, yaw: 0, pitch: 0, hp: K.vita, mana: K.mana, sup: 0, schiva: 0, inv: 0, attesaSchiva: 0, dx: 0, dz: 0, passo: 0, vm: 0 };
let fase: 'inizio' | 'gioco' | 'morto' | 'fine' = 'inizio', ondata = -1, tOndata = 0, nemici: Nemico[] = [];
let T = 0, ferma = 0, lentoFino = 0, trauma = 0, colpoCam = { x: 0, y: 0, r: 0 }, ora = 0;
let att = { n: -1, t: 9, dato: true, prossimo: 0, coda: 0 }, sup = -1, supDato = false;
let magia: { r: Runa; t: number; fatto: boolean } | null = null, disegno: { p: P[]; id: number; t: number } | null = null;
let conta = { colpi: 0, segno: 0, perfette: 0, rune: 0, tempo: 0 };
let detto = { corri: false, schiva: false, runa: false, sup: false };
/** cose che vivono un po' e poi si tolgono: passo restituisce false alla fine */
let effetti: { passo(dt: number): boolean; via(): void }[] = [];

function effetto(o: THREE.Object3D, dur: number, f: (k: number, dt: number) => void, tieni = false) {
  let t = 0;
  scene.add(o);
  f(0, 0);
  effetti.push({
    passo: (dt) => ((t += dt), f(Math.min(1, t / dur), dt), t < dur),
    via: () => {
      scene.remove(o);
      if (!tieni) o.traverse((q) => { const m = q as THREE.Mesh; if (m.geometry && !m.geometry.userData.shared && !(q as THREE.Sprite).isSprite) m.geometry.dispose(); if (m.material) (m.material as THREE.Material).dispose(); });
    },
  });
}
let msgT = 0;
function di(s: string, dur = 2.6) {
  msgEl.textContent = s;
  msgEl.classList.add('si');
  msgT = dur;
}
const scossa = (k: number) => (trauma = Math.min(1, trauma + k));
const fermo = (s: number) => (ferma = Math.max(ferma, ora + s));
const vibra = (n: number) => { try { navigator.vibrate?.(n); } catch { /* non c'è */ } };
function baglio(col: string, a: number, dur = 420) {
  velo.style.background = col;
  velo.getAnimations().forEach((q) => q.cancel());
  velo.animate([{ opacity: a }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
}
function accendi(p: THREE.Vector3, col: string, forza: number) {
  lampo.position.copy(p);
  lampo.color.set(col);
  lampo.intensity = Math.max(lampo.intensity, forza);
}
const COL = { fuoco: ['#ff5a10', '#ffb040', '#ff2a08'], osso: ['#efe4c8', '#ffd9a0'], gelo: ['#7cd0ff', '#e0f6ff', '#3f8fe0'], lampo: ['#ffe86a', '#fff6c8', '#8fb8ff'] };
const uno = <X,>(l: readonly X[]) => l[Math.floor(Math.random() * l.length)];
function schizzi(p: THREE.Vector3, n: number, col: readonly string[], v: number, r = 0.07, g = 9, vita = 0.7) {
  for (let i = 0; i < n; i++) {
    const a = caso(0, 6.283), s = caso(0.2, 1) * v, u = caso(-0.2, 1);
    luce.metti({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: u * v * 0.8, vz: Math.sin(a) * s, r: caso(0.5, 1.4) * r, col: uno(col), vita: caso(0.4, 1.2) * vita, g, freno: 1 });
  }
}
function polvere(p: THREE.Vector3, n: number, v = 1.6, r = 0.7, col = '#8a8078', a = 0.4) {
  for (let i = 0; i < n; i++) {
    const g = caso(0, 6.283), s = caso(0.3, 1) * v;
    fumo.metti({ x: p.x, y: p.y + caso(0, 0.2), z: p.z, vx: Math.cos(g) * s, vy: caso(0.1, 0.8), vz: Math.sin(g) * s, r: r * 0.5, r2: r * caso(1.2, 2), col, vita: caso(0.7, 1.5), freno: 2.2, a });
  }
}
// detriti: sassi, ossa e schegge storte che rimbalzano
const DET = 130, geoSasso = jaggedGeo(0.5, 9), detMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, flatShading: true });
const det = new THREE.InstancedMesh(geoSasso, detMat, DET), detriti: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; s: THREE.Vector3; t: number }[] = [];
det.frustumCulled = false;
M.bracD.scale.set(0.68, 0.68, 1);
M.bracS.scale.set(0.68, 0.68, 1);
scene.add(det);
for (let i = 0; i < DET; i++) detriti.push({ p: V(0, -5, 0), v: V(), r: new THREE.Euler(), w: V(), s: V(), t: 0 });
let detI = 0;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _c = new THREE.Color();
function detrito(p: THREE.Vector3, n: number, v: number, su: number, col: string, mis: number, lungo = 1) {
  for (let i = 0; i < n; i++) {
    const d = detriti[detI], a = caso(0, 6.283), s = caso(0.3, 1) * v, r = mis * caso(0.5, 1.3);
    d.p.copy(p).add(V(caso(-0.2, 0.2), caso(0, 0.3), caso(-0.2, 0.2)));
    d.v.set(Math.cos(a) * s, caso(0.4, 1) * su, Math.sin(a) * s);
    d.r.set(a, s, a);
    d.w.set(caso(-9, 9), caso(-9, 9), caso(-9, 9));
    d.s.set(r, r * lungo, r * 0.8);
    d.t = caso(1.6, 2.8);
    det.setColorAt(detI, _c.set(col).multiplyScalar(caso(0.7, 1.1)));
    detI = (detI + 1) % DET;
  }
  det.instanceColor!.needsUpdate = true;
}
function onda(p: THREE.Vector3, r: number, col: string, dur = 0.6) {
  const m = new THREE.Mesh(discGeo(), glowMat(shockTex(), col, 1));
  m.position.copy(p).setY(0.06);
  m.rotation.y = caso(0, 6);
  effetto(m, dur, (k) => (m.scale.setScalar(0.2 + r * easeOutCubic(k)), ((m.material as THREE.MeshBasicMaterial).opacity = (1 - k) ** 1.4)));
}
function stella(p: THREE.Vector3, col: string, s: number, dur = 0.16) {
  const q = glowSprite(flareTex(), col, s);
  q.position.copy(p);
  q.material.rotation = caso(0, 3);
  effetto(q, dur, (k) => (q.scale.setScalar(s * (0.6 + easeOutCubic(k) * 0.7)), (q.material.opacity = 1 - k)));
}

// ───────── nemici ─────────
function nasci(tipo: Tipo, x: number, z: number) {
  const d = TIPI[tipo], rig = buildEnemy(ENEMY_BY_ID[tipo]);
  rig.root.scale.setScalar(d.scala);
  rig.root.rotation.order = 'YXZ';
  rig.root.traverse((o) => (o.castShadow = false));
  const ombra = new THREE.Mesh(discGeo(), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#000', transparent: true, opacity: 0.6, depthWrite: false }));
  const segno = new THREE.Mesh(discGeo(), glowMat(shockTex(), '#ff3a18', 0));
  ombra.scale.setScalar(d.scala * 0.6);
  scene.add(rig.root, ombra, segno);
  const barra = document.createElement('div');
  barra.innerHTML = `<span>${d.nome}</span><div class="barra"><i></i><b></b></div>`;
  $('#nemici').append(barra);
  nemici.push({ tipo, rig, hp: d.hp, x, z, yaw: Math.atan2(io.x - x, io.z - z), stato: 'nasce', t: 0, atk: 9, hit: 0, gelo: 0, vx: 0, vz: 0, colpito: false, lato: Math.random() < 0.5 ? 1 : -1, orologio: caso(0, 9), muove: false, ombra, segno, barra, bianco: 0, caduta: 0 });
  polvere(V(x, 0.1, z), 14, 1.8, 0.9);
  detrito(V(x, 0.1, z), 10, 2.2, 5, '#7d7780', 0.1);
}
function togli(n: Nemico) {
  scene.remove(n.rig.root, n.ombra, n.segno);
  n.barra.remove();
}
const vivi = () => nemici.filter((n) => n.stato !== 'morto');
const petto = (n: Nemico) => V(n.x, TIPI[n.tipo].scala * n.rig.height * 0.62, n.z);
const angolo = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** differenza d'angolo fra dove guardo e un punto */
const versoDi = (x: number, z: number) => angolo(Math.atan2(io.x - x, io.z - z) - io.yaw);

function ferisci(n: Nemico, danno: number, spinta: number, ax: number, az: number, stordisci: boolean) {
  if (n.stato === 'morto' || n.stato === 'nasce') return;
  const d = TIPI[n.tipo], p = petto(n);
  if (n.gelo > 0 && spinta > 0) {
    danno *= K.frantuma;
    n.gelo = 0;
    detrito(p, 16, 5, 4, '#a8e4ff', 0.1, 1.7);
    schizzi(p, 40, COL.gelo, 6, 0.1);
    stella(p, '#bfeaff', 3.4, 0.25);
    play('gelo');
  }
  n.hp -= danno;
  n.hit = 0.15;
  n.bianco = 1;
  const l = Math.hypot(ax, az) || 1;
  n.vx += ((ax / l) * spinta) / d.peso;
  n.vz += ((az / l) * spinta) / d.peso;
  if (sup < 0) io.sup = Math.min(1, io.sup + danno / 420);
  if (n.hp <= 0) return muori(n, ax / l, az / l);
  if (stordisci && (d.peso < 2 || danno > 45)) (n.stato = 'stordito'), (n.t = 0), (n.atk = 9);
}
function muori(n: Nemico, ax: number, az: number) {
  n.stato = 'morto';
  n.t = 0;
  n.yaw = Math.atan2(-ax, -az);
  n.vx += (ax * 5) / TIPI[n.tipo].peso;
  n.vz += (az * 5) / TIPI[n.tipo].peso;
  n.gelo = 0;
  const p = petto(n);
  if (n.tipo === 'scheletro') detrito(p, 16, 4, 5, '#e8dfc4', 0.07, 2.6);
  schizzi(p, 34, n.tipo === 'scheletro' ? COL.osso : COL.fuoco, 5, 0.09);
  play('morte-mostro');
  if (n.tipo === 'orco') playGiant('pestone');
  io.hp = Math.min(K.vita, io.hp + 18);
  if (!vivi().length) {
    lentoFino = ora + 0.9;
    scossa(0.3);
    tOndata = 2.6;
  }
}
function feritoIo(danno: number, n: Nemico) {
  if (fase !== 'gioco') return;
  if (io.inv > 0) {
    if (sup < 0) {
      conta.perfette++;
      lentoFino = ora + K.bullet;
      io.sup = Math.min(1, io.sup + 0.18);
      baglio('radial-gradient(#0000 40%, #6fc6ff)', 0.75, 700);
      di('Schivata perfetta!', 1.1);
      play('vento');
    }
    return;
  }
  io.hp -= danno;
  const a = versoDi(n.x, n.z);
  colpoCam.r += a > 0 ? -0.16 : 0.16;
  colpoCam.x -= 0.1;
  scossa(danno > 20 ? 0.9 : 0.55);
  fermo(0.05);
  vibra(60);
  baglio('radial-gradient(#0000 25%, #d01010)', 0.95, 650);
  play('ferito');
  io.vm = 1;
  if (io.hp <= 0) finisci(false);
}

function passoNemico(n: Nemico, dt: number, soloUno: boolean) {
  const d = TIPI[n.tipo], dx = io.x - n.x, dz = io.z - n.z, dist = Math.hypot(dx, dz) || 1, r = n.rig.root;
  const gelato = n.gelo > 0;
  n.t += gelato ? 0 : dt;
  if (gelato) n.gelo -= dt;
  else n.orologio += dt;
  n.hit = Math.max(0, n.hit - dt);
  n.bianco = Math.max(0, n.bianco - dt * 7);
  n.muove = false;
  let tell = -1, giu = 0, scala = 1;
  const segno = n.segno.material as THREE.MeshBasicMaterial;
  segno.opacity = Math.max(0, segno.opacity - dt * 5);
  const gira = (v: number) => (n.yaw += angolo(Math.atan2(dx, dz) - n.yaw) * Math.min(1, v * dt));
  const avanza = (v: number, a = n.yaw) => ((n.x += Math.sin(a) * v * dt), (n.z += Math.cos(a) * v * dt));
  if (!gelato)
    switch (n.stato) {
      case 'nasce': {
        const k = clamp01(n.t / 1.1);
        giu = -(1 - easeOutCubic(k)) * n.rig.height * d.scala;
        gira(6);
        if (Math.random() < dt * 30) polvere(V(n.x + caso(-0.4, 0.4), 0.05, n.z + caso(-0.4, 0.4)), 1, 0.6, 0.6);
        if (k >= 1) (n.stato = 'segue'), (n.t = 0);
        break;
      }
      case 'segue': {
        gira(7);
        const giusto = d.portata * 0.92;
        // uno attacca, gli altri girano attorno in attesa
        if (!soloUno && dist < 3.6) {
          n.muove = true;
          avanza(d.vel * 0.55, n.yaw + (n.lato * Math.PI) / 2);
          if (dist < 2.8) avanza(-d.vel * 0.5);
          if (Math.random() < dt * 0.3) n.lato *= -1;
        } else if (dist > giusto) {
          n.muove = true;
          avanza(d.vel);
        } else if (n.t > 0.25) {
          n.stato = 'carica';
          n.t = 0;
          play('carica');
          if (!detto.schiva) (detto.schiva = true), di('Alza l’arma: schiva!', 1.6);
        }
        break;
      }
      case 'carica': {
        const k = n.t / d.tell;
        tell = Math.min(1, k);
        if (k < 0.7) gira(5);
        if (d.area) {
          // l'orco segna a terra dove arriverà
          n.segno.position.set(n.x + Math.sin(n.yaw) * 1.3, 0.05, n.z + Math.cos(n.yaw) * 1.3);
          n.segno.scale.setScalar(d.area * (0.5 + 0.5 * easeOutQuad(k)));
          n.segno.rotation.y += dt;
          segno.opacity = 0.25 + k * 0.75;
        }
        if (Math.random() < dt * 40 * k) luce.metti({ x: n.x + caso(-0.7, 0.7), y: caso(0.2, 2.2), z: n.z + caso(-0.7, 0.7), r: 0.09, col: '#ff4a20', vita: 0.5, verso: petto(n) });
        if (k >= 1) {
          n.stato = 'colpo';
          n.t = 0;
          n.atk = 0;
          n.colpito = false;
          stella(petto(n).add(V(Math.sin(n.yaw) * 0.4, 0.3, Math.cos(n.yaw) * 0.4)), '#ffb080', 1.1, 0.14);
          play('fendente');
        }
        break;
      }
      case 'colpo': {
        if (n.t < 0.18 && dist > 1.1) avanza(d.area ? 1.5 : 3.4);
        if (!n.colpito && n.t >= 0.14) {
          n.colpito = true;
          const cx = n.x + Math.sin(n.yaw) * 1.3, cz = n.z + Math.cos(n.yaw) * 1.3;
          if (d.area) {
            const p = V(cx, 0.05, cz);
            onda(p, d.area * 1.1, '#ff8a4a', 0.5);
            polvere(p, 20, 4, 1.1);
            detrito(p, 18, 4.5, 5.5, '#7d7780', 0.13);
            schizzi(p, 26, COL.fuoco, 6);
            scossa(0.5);
            playGiant('pestone');
            if (Math.hypot(io.x - cx, io.z - cz) < d.area * 0.85) feritoIo(d.danno, n);
          } else if (dist < d.portata + 0.45 && Math.abs(angolo(Math.atan2(dx, dz) - n.yaw)) < 0.9) feritoIo(d.danno, n);
        }
        if (n.t > 0.5) (n.stato = 'ripresa'), (n.t = 0);
        break;
      }
      case 'ripresa':
        if (n.t > 0.35) gira(2.5);
        if (n.t > d.ripresa) (n.stato = 'segue'), (n.t = 0);
        break;
      case 'stordito':
        if (n.t > 0.42) (n.stato = 'segue'), (n.t = 0.1);
        break;
      case 'morto': {
        // cade all'indietro, rimbalza e si consuma in braci
        const k = clamp01(n.t / 0.55);
        n.caduta = (Math.PI / 2) * (k < 0.8 ? easeInQuad(k / 0.8) : 1 - Math.sin(((k - 0.8) / 0.2) * Math.PI) * 0.06);
        if (k >= 0.8 && !n.colpito) (n.colpito = true), polvere(V(n.x, 0.1, n.z), 12, 2, 0.8), play('tonfo');
        if (n.t < 0.02) n.colpito = false;
        if (n.t > 0.9) {
          const q = clamp01((n.t - 0.9) / 0.9);
          giu = -q * 0.55;
          scala = 1 - q * 0.25;
          if (Math.random() < dt * 70) luce.metti({ x: n.x - Math.sin(n.yaw) * caso(0, 1.6), y: 0.15, z: n.z - Math.cos(n.yaw) * caso(0, 1.6), vy: caso(0.5, 1.8), vx: caso(-0.4, 0.4), vz: caso(-0.4, 0.4), r: 0.08, col: uno(COL.fuoco), vita: 0.9 });
        }
        break;
      }
    }
  // spinta, muri, colonne
  const f = Math.exp(-5.5 * dt);
  n.x += n.vx * dt; n.z += n.vz * dt;
  n.vx *= f; n.vz *= f;
  const c = fuoriDaiMuri(n.x, n.z, 0.5);
  n.x = c[0]; n.z = c[1];
  if (n.stato !== 'morto') {
    for (const o of nemici) {
      if (o === n || o.stato === 'morto') continue;
      const ox = n.x - o.x, oz = n.z - o.z, q = Math.hypot(ox, oz);
      if (q < 1.15 && q > 0.01) (n.x += (ox / q) * (1.15 - q) * 0.5), (n.z += (oz / q) * (1.15 - q) * 0.5);
    }
    const q = Math.hypot(n.x - io.x, n.z - io.z);
    if (q < 0.95 && q > 0.01) (n.x = io.x + ((n.x - io.x) / q) * 0.95), (n.z = io.z + ((n.z - io.z) / q) * 0.95);
  }
  if (n.stato === 'colpo' || n.atk < 1) n.atk += gelato ? 0 : dt;
  r.position.set(n.x, giu, n.z);
  r.rotation.y = n.yaw;
  r.rotation.x = -n.caduta;
  r.scale.setScalar(d.scala * scala);
  animateRig(n.rig, n.orologio, n.muove, n.atk, 9, d.vel / 3, n.hit, 1, null, -1, tell);
  n.ombra.position.set(n.x, 0.03, n.z);
  (n.ombra.material as THREE.MeshBasicMaterial).opacity = n.stato === 'morto' ? Math.max(0, 0.6 - n.t * 0.5) : 0.6;
  // lampo bianco del colpo, azzurro se gelato, rosso mentre carica
  for (const m of n.rig.mats) {
    const b = m.userData.baseEmissive as THREE.Color | undefined;
    if (!b) continue;
    m.emissive.copy(b);
    m.emissiveIntensity = m.userData.baseEI ?? 1;
    if (n.gelo > 0) m.emissive.set('#2f8fd8'), (m.emissiveIntensity = 0.75);
    else if (tell > 0.5) m.emissive.lerp(_c.set('#ff2a08'), (tell - 0.5) * 0.36);
    if (n.bianco > 0) m.emissive.lerp(_c.set('#ffe8d0'), n.bianco), (m.emissiveIntensity = Math.max(m.emissiveIntensity, 1));
  }
}
function fuoriDaiMuri(x: number, z: number, r: number): [number, number] {
  const m = META - 0.35 - r;
  x = Math.max(-m, Math.min(m, x));
  z = Math.max(-m, Math.min(m, z));
  for (const [a, b] of COLONNE) {
    const q = Math.hypot(x - a, z - b), R = 0.62 + r;
    if (q < R && q > 0.001) (x = a + ((x - a) / q) * R), (z = b + ((z - b) / q) * R);
  }
  return [x, z];
}

// ───────── azioni ─────────
function bersaglio(max: number, cono: number) {
  let b: Nemico | null = null, best = 1e9;
  for (const n of vivi()) {
    const d = Math.hypot(n.x - io.x, n.z - io.z), a = Math.abs(versoDi(n.x, n.z));
    if (d > max || a > cono || n.stato === 'nasce') continue;
    const q = d + a * 3;
    if (q < best) (best = q), (b = n);
  }
  return b;
}
const occupato = () => fase !== 'gioco' || sup >= 0 || !!disegno || !!magia;
function colpisci() {
  if (occupato()) return;
  if (att.n >= 0 && att.t < K.durata[att.n]) return void (att.coda = 0.35); // ricordato
  att = { n: att.t < 1.1 ? att.prossimo : 0, t: 0, dato: false, prossimo: 0, coda: 0 };
  att.prossimo = (att.n + 1) % 3;
  conta.colpi++;
  play(att.n === 2 ? 'finale' : 'fendente');
}
function schiva() {
  if (occupato() || io.attesaSchiva > 0) return;
  const [mx, mz] = mossa();
  const l = Math.hypot(mx, mz), [a, b] = l > 0.2 ? [mx / l, mz / l] : [0, 1]; // da fermi: indietro
  const s = Math.sin(io.yaw), c = Math.cos(io.yaw);
  io.dx = a * c + b * s;
  io.dz = -a * s + b * c;
  io.schiva = K.schivaT;
  io.inv = K.invuln;
  io.attesaSchiva = K.schivaOgni;
  colpoCam.r -= a * 0.1;
  if (att.n >= 0 && !att.dato) (att.dato = true), (att.t = 9);
  polvere(V(io.x, 0.1, io.z), 8, 2, 0.7);
  play('vento');
}
function apriDisegno() {
  if (occupato()) return;
  if (io.mana < 1) return di('La magia si sta ricaricando', 1.3);
  if (document.pointerLockElement) document.exitPointerLock();
  disegno = { p: [], id: -1, t: 0 };
  tasti.clear();
  hud.classList.add('disegna');
  di('Disegna una runa', 6);
  play('abilita');
}
function chiudiDisegno() {
  disegno = null;
  hud.classList.remove('disegna');
  msgT = 0;
}
function tracciata() {
  const r = riconosci(disegno!.p);
  if (!r) {
    // la runa si spezza: non costa nulla, si riprova subito
    briciole = disegno!.p.filter((_, i) => i % 2 === 0).map(([x, y]) => ({ x, y, vx: caso(-90, 90), vy: caso(-140, 40), t: 0 }));
    disegno!.p = [];
    disegno!.id = -1;
    di('La runa si è spezzata, riprova', 6);
    return play('vaso');
  }
  runaFatta = { p: disegno!.p, r, t: 0 };
  chiudiDisegno();
  detto.runa = true;
  conta.rune++;
  io.mana -= 1;
  magia = { r, t: 0, fatto: false };
  baglio(`radial-gradient(#0000 30%, ${COL[r === 'fulmine' ? 'lampo' : r][0]})`, 0.6);
  play('magia');
}
function supremaVia() {
  if (occupato() || io.sup < 1) return;
  sup = 0;
  supDato = false;
  io.sup = 0;
  detto.sup = true;
  att.t = 9;
  att.n = -1;
  play('suprema');
}

const davanti = (d: number, y = K.occhi) => V(io.x - Math.sin(io.yaw) * d, y, io.z - Math.cos(io.yaw) * d);
function mira() {
  const b = bersaglio(14, 0.6);
  if (b) return petto(b);
  const d = V(0, 0, -1).applyEuler(cam.rotation);
  return cam.position.clone().addScaledVector(d, 8);
}
const manoSx = () => davanti(0.6, K.occhi - 0.15).add(V(-Math.cos(io.yaw) * 0.3, 0, Math.sin(io.yaw) * 0.3));
function lancia(r: Runa) {
  const da = manoSx(), a = mira();
  colpoCam.x += 0.05;
  if (r === 'fuoco') {
    const v = a.clone().sub(da).normalize().multiplyScalar(15), g = new THREE.Group(), fi = creaFiamma('#ff7a20', 2.2), al = glowSprite(glowTex(), '#ff6a18', 1.5, 0.9), cu = glowSprite(flareTex(), '#ffd890', 0.9);
    fi.position.y = -0.12;
    g.add(fi, al, cu);
    g.position.copy(da);
    let morta = false;
    play('fuoco');
    effetto(g, 1.6, (_, dt) => {
      if (morta) return;
      g.position.addScaledVector(v, dt);
      cu.material.rotation += dt * 9;
      accendi(g.position, '#ff7a2a', 40);
      for (let i = 0; i < 3; i++) luce.metti({ x: g.position.x + caso(-0.12, 0.12), y: g.position.y + caso(-0.12, 0.12), z: g.position.z + caso(-0.12, 0.12), vx: caso(-0.8, 0.8), vy: caso(0, 1), vz: caso(-0.8, 0.8), r: caso(0.12, 0.34), col: uno(COL.fuoco), vita: 0.45 });
      const p = g.position, m = META - 0.4;
      if (dt && (p.y < 0.15 || p.y > 4.4 || Math.abs(p.x) > m || Math.abs(p.z) > m || COLONNE.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.6) || vivi().some((n) => n.stato !== 'nasce' && Math.hypot(p.x - n.x, p.z - n.z) < 0.75))) {
        morta = true;
        g.visible = false;
        scoppio(p.clone());
      }
    });
  } else if (r === 'fulmine') {
    play('fulmine');
    let da2 = da, prima: Nemico | null = bersaglio(14, 0.7);
    const presi: Nemico[] = [];
    const punti: [THREE.Vector3, THREE.Vector3][] = [];
    if (!prima) punti.push([da, a]);
    while (prima) {
      presi.push(prima);
      punti.push([da2, petto(prima)]);
      da2 = petto(prima);
      prima = vivi().filter((n) => !presi.includes(n) && n.stato !== 'nasce' && Math.hypot(n.x - da2.x, n.z - da2.z) < 7)[0] ?? null;
    }
    // più scariche in fila sullo stesso percorso: il lampo trema e si riaccende
    for (const [p, q] of punti) {
      for (let j = 0; j < 4; j++) {
        const b = new Nastro(j ? '#7fa8ff' : '#ffe86a', 18), largo = j ? 0.09 : 0.26;
        let prossimo = 0, ora2 = 0;
        effetto(b.mesh, 0.55, (k, dt) => {
          ora2 += dt;
          b.mesh.material.uniforms.a.value = (1 - k) ** 1.5 * (0.6 + Math.random() * 0.4);
          if (ora2 < prossimo) return;
          prossimo = ora2 + 0.05;
          const l = p.distanceTo(q) * (j ? 0.14 : 0.07);
          b.linea(Array.from({ length: 16 }, (_, i) => {
            const s = i / 15, w = Math.sin(s * Math.PI) * l;
            return p.clone().lerp(q, s).add(V(caso(-w, w), caso(-w, w), caso(-w, w)));
          }), largo, cam.position);
        });
      }
      schizzi(q, 46, COL.lampo, 7, 0.08);
      stella(q, '#fff2a8', 3.6, 0.28);
      accendi(q, '#cfe0ff', 130);
    }
    for (const n of presi) {
      ferisci(n, K.fulmine, 1.2, n.x - io.x, n.z - io.z, true);
      if (n.stato === 'stordito') n.t = -0.9; // il fulmine stordisce più a lungo
    }
    scossa(0.5);
    fermo(0.05);
    baglio('#dfe8ff', 0.4, 220);
  } else {
    play('gelo');
    // una fila di guglie di ghiaccio che esplode dal pavimento verso il nemico
    const dir = Math.atan2(-(a.x - io.x), -(a.z - io.z));
    const presi = new Set<Nemico>();
    for (let i = 0; i < 11; i++) {
      const d = 1.2 + i * 0.62, quante = 1 + (i > 3 ? 1 : 0) + (i > 7 ? 1 : 0);
      for (let j = 0; j < quante; j++) {
        const lat = (j - (quante - 1) / 2) * 0.75 + caso(-0.2, 0.2);
        const x = io.x - Math.sin(dir) * d + Math.cos(dir) * lat, z = io.z - Math.cos(dir) * d - Math.sin(dir) * lat;
        if (Math.max(Math.abs(x), Math.abs(z)) > META - 0.4) continue;
        const h = caso(0.7, 1.25) * (1 + i * 0.05), m = new THREE.Mesh(spireGeo(caso(0.16, 0.28), h), new THREE.MeshStandardMaterial({ color: '#bfeaff', emissive: '#2f8fd8', emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.88, flatShading: true }));
        m.position.set(x, 0, z);
        m.rotation.set(caso(-0.3, 0.3), caso(0, 6), caso(-0.3, 0.3));
        const rit = i * 0.032;
        let nata = false, rotta = false;
        effetto(m, 2.4, (k) => {
          const t = k * 2.4 - rit;
          m.visible = t > 0 && !rotta;
          m.scale.set(1, Math.max(0.01, t < 0.24 ? backOut(clamp01(t / 0.24), 2.4) : 1), 1);
          if (t > 0 && !nata) {
            nata = true;
            const p = V(x, 0.2, z);
            schizzi(p, 7, COL.gelo, 3.4, 0.08);
            polvere(p, 2, 1, 1, '#cfeeff', 0.3);
            accendi(p, '#7cd0ff', 45);
            for (const n of vivi()) if (!presi.has(n) && n.stato !== 'nasce' && Math.hypot(n.x - x, n.z - z) < 1.15) {
              presi.add(n);
              ferisci(n, K.gelo, 0, 0, 0, false);
              if ((n.stato as string) !== 'morto') (n.gelo = K.geloT), (n.stato = 'ripresa'), (n.t = 0.4), (n.atk = 9);
              stella(petto(n), '#bfeaff', 2.6, 0.3);
              scossa(0.25);
            }
          }
          if (t > 1.7 + (i % 4) * 0.1 && !rotta) (rotta = true), detrito(V(x, h * 0.4, z), 3, 2, 2.5, '#a8e4ff', 0.09, 1.8), schizzi(V(x, h * 0.4, z), 5, COL.gelo, 2.4);
        });
      }
    }
    scossa(0.35);
  }
}
function scoppio(p: THREE.Vector3) {
  play('esplosione');
  scossa(0.65);
  fermo(0.06);
  vibra(40);
  accendi(p, '#ff7a20', 190);
  stella(p, '#ffd090', 5, 0.25);
  onda(p, K.raggioFuoco * 1.2, '#ff7a30');
  schizzi(p, 90, COL.fuoco, 9, 0.12, 7, 0.9);
  for (let i = 0; i < 26; i++) luce.metti({ x: p.x, y: p.y, z: p.z, vx: caso(-5, 5), vy: caso(-1, 5), vz: caso(-5, 5), r: 0.5, r2: 1.5, col: uno(COL.fuoco), vita: caso(0.25, 0.6), freno: 4, a: 0.7 });
  polvere(p, 18, 3, 1.4, '#3a302c', 0.55);
  for (let i = 0; i < 6; i++) {
    const f = creaFiamma('#ff7a20', caso(2, 3.6)), a = (i / 6) * 6.28, x = p.x + Math.cos(a) * caso(0.3, 1.5), z = p.z + Math.sin(a) * caso(0.3, 1.5), s = caso(0.8, 1.2);
    f.position.set(x, 0.3, z);
    effetto(f, caso(0.8, 1.5), (k) => f.scale.setScalar(Math.max(0.01, s * Math.min(1, k * 6) * (1 - easeInQuad(k)))), true);
  }
  for (const n of vivi()) {
    const d = Math.hypot(n.x - p.x, n.z - p.z);
    if (d < K.raggioFuoco) ferisci(n, K.fuoco * (1 - (d / K.raggioFuoco) * 0.4), 6, n.x - p.x || 0.01, n.z - p.z, true);
  }
}
function impatto(n: Nemico, forte: boolean) {
  const p = petto(n).lerp(cam.position, 0.25);
  conta.segno++;
  stella(p, '#ffc070', forte ? 3 : 1.9, forte ? 0.24 : 0.16);
  schizzi(p, forte ? 46 : 22, [...COL.osso, '#ff9a40'], forte ? 8 : 5.5, 0.06, 11, 0.55);
  accendi(p, '#ffb060', forte ? 34 : 16);
  if (n.tipo === 'scheletro') detrito(p, forte ? 7 : 3, 3.4, 3, '#e8dfc4', 0.05, 2.4);
  play(n.tipo === 'scheletro' ? 'ossa' : 'colpo');
  play(forte ? 'colpo-critico' : 'colpo');
}
function martellata() {
  const forte = att.n === 2, portata = K.portata + (forte ? 0.3 : 0);
  let preso = false;
  for (const n of vivi()) {
    const d = Math.hypot(n.x - io.x, n.z - io.z);
    if (n.stato === 'nasce' || d > portata + (TIPI[n.tipo].peso > 2 ? 0.4 : 0) || Math.abs(versoDi(n.x, n.z)) > (forte ? 0.75 : 1)) continue;
    preso = true;
    impatto(n, forte);
    ferisci(n, K.danno[att.n] * caso(0.92, 1.1), forte ? 8 : 4.5, n.x - io.x, n.z - io.z, true);
  }
  if (forte) {
    const p = davanti(1.7, 0.05);
    onda(p, 2.2, '#ffa050', 0.45);
    polvere(p, 14, 3, 0.9);
    detrito(p, 12, 3.2, 4.5, '#7d7780', 0.1);
    schizzi(p, 20, COL.fuoco, 5);
    scossa(preso ? 0.7 : 0.4);
    playForge('martello');
  } else if (preso) scossa(0.34);
  if (preso) fermo(forte ? 0.12 : 0.055), vibra(forte ? 40 : 18);
  colpoCam.x -= forte ? 0.09 : 0.02;
  colpoCam.r += [0.05, -0.05, 0][att.n];
  colpoCam.y += [0.05, -0.05, 0][att.n];
}
const S = { carica: 1.05, vola: 1.42, giu: 1.6, fine: 2.7 };
function schianto() {
  const p = davanti(0.9, 0.05), c = pianoCrepe(K.raggioSuprema);
  c.position.set(p.x, 0.025, p.z);
  c.rotation.z = caso(0, 6);
  const m = c.material as THREE.ShaderMaterial, g = c.rotation.z;
  const sf = SFOGHI.map(([x, y]) => ({ x: p.x + (x * Math.cos(g) + y * Math.sin(g)) * K.raggioSuprema, z: p.z + (x * Math.sin(g) - y * Math.cos(g)) * K.raggioSuprema, d: Math.hypot(x, y), via: false }));
  effetto(c, 7, (k, dt) => {
    const t = k * 7;
    m.uniforms.t.value += dt;
    m.uniforms.r.value = easeOutCubic(clamp01(t / 0.55)) * 1.1;
    m.uniforms.caldo.value = t < 1 ? 1 : Math.exp(-(t - 1) * 0.9);
    m.uniforms.a.value = 1 - clamp01((t - 5.5) / 1.5);
    // dove passa il fronte sgorga il fuoco
    for (const s of sf) if (!s.via && m.uniforms.r.value > s.d) {
      s.via = true;
      if (Math.max(Math.abs(s.x), Math.abs(s.z)) > META - 0.4) continue;
      const q = V(s.x, 0.1, s.z), f = creaFiamma(uno(['#ff6a18', '#ff8a30']), caso(3.4, 5.6)), v = caso(0.8, 1.15);
      f.position.set(s.x, 0.45, s.z);
      effetto(f, caso(0.9, 1.7), (j) => f.scale.set(v * Math.max(0.01, 1 - j * j), Math.max(0.01, v * Math.min(1, j * 9) * 1.3 * (1 - easeInQuad(j))), 1), true);
      schizzi(q, 12, COL.fuoco, 5, 0.11, 6, 1);
      detrito(q, 4, 2.6, 7.5, '#5d5862', 0.15);
      polvere(q, 2, 1.4, 1.2, '#4a3c36');
    }
  });
  onda(p, K.raggioSuprema * 1.15, '#ff9a50', 0.8);
  setTimeout(() => onda(p, K.raggioSuprema * 0.9, '#ff4a18', 0.9), 110);
  detrito(p, 46, 7, 9, '#7d7780', 0.2);
  schizzi(p, 160, COL.fuoco, 11, 0.13, 8, 1.3);
  polvere(p, 34, 6, 1.7);
  stella(V(p.x, 0.5, p.z), '#ffe0a0', 7, 0.3);
  accendi(V(p.x, 1.4, p.z), '#ff6a18', 420);
  scossa(1);
  fermo(0.15);
  vibra(160);
  baglio('#ffd9a0', 0.55, 380);
  play('esplosione');
  playGiant('pestone');
  playForge('martello');
  colpoCam.x -= 0.16;
  for (const n of vivi()) {
    const d = Math.hypot(n.x - p.x, n.z - p.z);
    if (d < K.raggioSuprema) ferisci(n, K.suprema * (1 - (d / K.raggioSuprema) * 0.35), 9, n.x - p.x || 0.01, n.z - p.z, true);
  }
}

// ───────── mani: pose come "dove sta la mano" e "dove punta la testa del martello" ─────────
type Posa = { p: THREE.Vector3; q: THREE.Quaternion };
const Y = V(0, 1, 0);
const posa = (p: number[], d: number[], giro = 0): Posa => ({ p: V(...p), q: new THREE.Quaternion().setFromUnitVectors(Y, V(...d).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, giro)) });
const G = Math.PI, RIPOSO = posa([0.5, -0.46, -0.84], [0.06, 0.86, -0.5], 0.5);
const COLPI: Posa[][] = [
  [posa([0.6, -0.12, -0.55], [0.72, 0.62, 0.2]), posa([0.12, -0.2, -0.85], [-0.12, 0.24, -1]), posa([-0.45, -0.36, -0.62], [-0.95, -0.12, -0.35])],
  [posa([-0.4, -0.1, -0.6], [-0.8, 0.55, 0.1], G), posa([0.02, -0.18, -0.85], [0.05, 0.2, -1], G), posa([0.58, -0.36, -0.62], [0.95, -0.12, -0.3], G)],
  [posa([0.16, 0.26, -0.6], [0.1, 0.75, 0.55], G / 2), posa([0.07, -0.18, -0.9], [-0.05, 0.12, -1], G / 2), posa([0.05, -0.42, -0.85], [-0.05, -0.42, -0.9], G / 2)],
];
const ALZATO = posa([0.05, 0.2, -0.68], [-0.05, 1, 0.12], G / 2), DIETRO = posa([0.05, 0.32, -0.5], [0, 0.6, 0.8], G / 2), SBATTUTO = posa([0.03, -0.3, -0.8], [0, -0.3, -0.95], G / 2);
const mostra: Posa = { p: RIPOSO.p.clone(), q: RIPOSO.q.clone() };
const mescola = (a: Posa, b: Posa, k: number): Posa => ({ p: a.p.clone().lerp(b.p, k), q: a.q.clone().slerp(b.q, k) });
let daPosa = RIPOSO, tracce: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = [], sxP = V(-0.42, -0.62, -0.72);

function passoMani(dt: number, reale: number) {
  let q = RIPOSO, segue = 14, veloce = false;
  if (att.n >= 0 && att.t < K.durata[att.n]) {
    const [a, b, c] = COLPI[att.n], h = K.colpoA[att.n], t = att.t, car = h * 0.68;
    if (t < car) q = mescola(daPosa, a, easeInOutSine(t / car));
    else if (t < h) q = mescola(a, b, easeInQuad((t - car) / (h - car)));
    else if (t < h + 0.09) q = mescola(b, c, easeOutQuad((t - h) / 0.09));
    else q = mescola(c, RIPOSO, easeInOutSine(clamp01((t - h - 0.14) / (K.durata[att.n] - h - 0.14))));
    veloce = t > car && t < h + 0.12;
    segue = 999;
  } else if (sup >= 0) {
    if (sup < S.carica) q = mescola(RIPOSO, ALZATO, easeInOutSine(clamp01(sup / 0.45)));
    else if (sup < S.vola) q = mescola(ALZATO, DIETRO, easeInOutSine((sup - S.carica) / (S.vola - S.carica)));
    else if (sup < S.giu) q = mescola(DIETRO, SBATTUTO, easeInQuad((sup - S.vola) / (S.giu - S.vola)));
    else q = mescola(SBATTUTO, RIPOSO, easeInOutSine(clamp01((sup - S.giu - 0.5) / 0.6)));
    veloce = sup > S.vola && sup < S.giu + 0.08;
    segue = 999;
    if (sup < S.carica) q.p.add(V(caso(-1, 1), caso(-1, 1), 0).multiplyScalar(0.007 * (sup / S.carica)));
  } else daPosa = RIPOSO;
  const k = segue > 900 ? 1 : 1 - Math.exp(-segue * dt);
  mostra.p.lerp(q.p, k);
  mostra.q.slerp(q.q, k);
  const vai = Math.min(1, velocita / K.vel), ox = Math.cos(io.passo) * 0.014 * vai - sbanda * 0.02, oy = -Math.abs(Math.sin(io.passo)) * 0.02 * vai + Math.sin(T * 1.9) * 0.004;
  M.destra.position.copy(mostra.p).add(V(ox, oy, 0));
  M.destra.quaternion.copy(mostra.q);
  // mano sinistra: brace accesa nel palmo, si alza per lanciare, stringe il manico nella suprema
  const due = sup >= 0 && sup < S.giu + 0.6 || (att.n === 2 && att.t < 0.6);
  let bersP = V(-0.42, -0.5, -0.8), fuo = 0.35 + 0.1 * Math.min(1, io.mana);
  if (disegno) (bersP = V(-0.34, -0.3, -0.75)), (fuo = 0.9);
  if (magia) {
    const t = magia.t;
    bersP = t < 0.26 ? V(-0.24, -0.17, -0.62) : t < 0.42 ? V(-0.12, -0.13, -1.02) : V(-0.36, -0.42, -0.8);
    fuo = t < 0.26 ? 1 + t * 5 : 0.2;
  }
  M.chiusa.visible = due;
  M.aperta.visible = !due;
  M.fuoco.visible = !due && io.mana >= 0.05;
  if (due) {
    bersP = M.destra.position.clone().add(V(0, -0.13, 0).applyQuaternion(mostra.q));
    M.sinistra.quaternion.copy(mostra.q);
    sxP.lerp(bersP, 1 - Math.exp(-40 * dt));
  } else {
    M.sinistra.rotation.set(magia && magia.t > 0.26 ? 0.9 : 0.25, -0.15, 0.1);
    sxP.lerp(bersP, 1 - Math.exp(-(magia ? 26 : 9) * reale));
  }
  M.sinistra.position.copy(sxP).add(V(-ox, oy * 0.8, 0));
  const r = magia?.r ?? 'fuoco';
  (M.fuoco.material as THREE.MeshBasicMaterial).color.set(magia ? COL[r === 'fulmine' ? 'lampo' : r][0] : '#ff8a2a');
  M.fuoco.scale.setScalar(fuo);
  M.bracD.position.copy(M.destra.position);
  M.bracD.lookAt(0.85, -1.1, 0.1);
  M.bracS.position.copy(M.sinistra.position);
  M.bracS.lookAt(-0.85, -1.1, 0.1);
  // testa del martello: scia, bagliore, scintille
  const testa = (y: number) => V(0, y, 0).applyQuaternion(M.destra.quaternion).add(M.destra.position);
  if (veloce) tracce.push({ a: testa(0.42), b: testa(0.76), t: 0 });
  tracce = tracce.filter((s) => (s.t += dt) < 0.16);
  scia.bordi(tracce.map((s) => [s.a, s.b]));
  scia.mesh.visible = tracce.length > 1;
  scia.mesh.material.uniforms.a.value = sup >= 0 ? 1 : 0.7;
  const car = sup >= 0 && sup < S.giu ? clamp01(sup / S.carica) : io.sup >= 1 ? 0.25 + 0.1 * Math.sin(T * 5) : 0;
  for (const m of M.metalli) (m.emissive.set('#ff5a10')), (m.emissiveIntensity = 0.12 + car * 1.5);
  M.lampo.intensity = car * 5 + (magia && magia.t < 0.4 ? 3 : 0.5) + lampo.intensity * 0.03;
  M.lampo.color.set(magia ? COL[r === 'fulmine' ? 'lampo' : r][0] : '#ff9a4a');
  const h = testa(0.6);
  if (car && Math.random() < reale * (sup >= 0 ? 110 : 8)) {
    const a = caso(0, 6.28), d = caso(0.5, 1.1);
    if (sup >= 0) luceM.metti({ x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d, z: h.z + caso(-0.3, 0.3), r: caso(0.02, 0.05), col: uno(COL.fuoco), vita: 0.5, verso: h });
    else luceM.metti({ x: h.x, y: h.y, z: h.z, vy: 0.4, vx: caso(-0.1, 0.1), r: 0.02, col: '#ff9a40', vita: 0.6 });
  }
  if (magia && magia.t < 0.26) for (let i = 0; i < 2; i++) {
    const a = caso(0, 6.28);
    luceM.metti({ x: sxP.x + Math.cos(a) * 0.35, y: sxP.y + 0.1 + Math.sin(a) * 0.35, z: sxP.z, r: 0.03, col: uno(COL[r === 'fulmine' ? 'lampo' : r]), vita: 0.25, verso: V(sxP.x, sxP.y + 0.1, sxP.z) });
  }
}

// ───────── comandi ─────────
const tasti = new Set<string>();
let leva: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
const sguardi = new Map<number, P>();
const levaEl = $('#leva'), pomo = $('#leva i');
function mossa(): P {
  let x = (tasti.has('KeyD') || tasti.has('ArrowRight') ? 1 : 0) - (tasti.has('KeyA') || tasti.has('ArrowLeft') ? 1 : 0);
  let y = (tasti.has('KeyS') || tasti.has('ArrowDown') ? 1 : 0) - (tasti.has('KeyW') || tasti.has('ArrowUp') ? 1 : 0);
  if (leva) (x += leva.x / 50), (y += leva.y / 50);
  const l = Math.hypot(x, y);
  return l > 1 ? [x / l, y / l] : l < 0.12 ? [0, 0] : [x, y];
}
function guarda(dx: number, dy: number, k: number) {
  if (sup >= 0 || disegno || fase !== 'gioco') return;
  io.yaw -= dx * k;
  io.pitch = Math.max(-0.9, Math.min(0.9, io.pitch - dy * k * 0.8));
}
let tenuto = -1;
function premi(b: string, id: number) {
  if (b === 'via') return comincia();
  if (b === 'annulla') return chiudiDisegno();
  if (b === 'colpo') (tenuto = id), colpisci();
  if (b === 'schiva') schiva();
  if (b === 'magia') apriDisegno();
  if (b === 'suprema') supremaVia();
}
gioco.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const el = e.target as HTMLElement;
  if (el.closest('#muto')) return;
  const b = el.closest<HTMLElement>('[data-b]'), q = locale(e);
  // da schermate ferme si risponde al clic (vale anche per la tastiera)
  if (b?.dataset.b === 'via' || b?.dataset.b === 'annulla') return;
  e.preventDefault();
  try { gioco.setPointerCapture(e.pointerId); } catch { /* puntatore già andato */ }
  if (disegno) {
    if (disegno.id < 0) (disegno.id = e.pointerId), (disegno.p = [q]), (msgT = 0);
    return;
  }
  if (b) {
    b.classList.add('giu');
    setTimeout(() => b.classList.remove('giu'), 130);
    premi(b.dataset.b!, e.pointerId);
    sguardi.set(e.pointerId, q); // trascinando dal tasto si continua a mirare
  } else if (e.pointerType === 'mouse') {
    if (fase === 'gioco' && document.pointerLockElement !== gioco) try { void Promise.resolve(gioco.requestPointerLock()).catch(() => {}); } catch { /* vietato qui */ }
    tenuto = e.pointerId;
    colpisci();
    sguardi.set(e.pointerId, q);
  } else if (q[0] < W * 0.42 && !leva) {
    leva = { id: e.pointerId, ox: q[0], oy: q[1], x: 0, y: 0 };
    levaEl.style.left = `${Math.max(62, q[0])}px`;
    levaEl.style.top = `${Math.min(H - 62, q[1])}px`;
  } else sguardi.set(e.pointerId, q);
});
gioco.addEventListener('pointermove', (e) => {
  const q = locale(e);
  if (disegno) {
    if (disegno.id !== e.pointerId) return;
    for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const z = locale(c), u = disegno.p[disegno.p.length - 1];
      if (Math.hypot(z[0] - u[0], z[1] - u[1]) > 4) disegno.p.push(z);
    }
    return;
  }
  if (document.pointerLockElement === gioco) return guarda(e.movementX, e.movementY, 0.0024);
  if (leva?.id === e.pointerId) {
    const dx = q[0] - leva.ox, dy = q[1] - leva.oy, l = Math.hypot(dx, dy), k = l > 50 ? 50 / l : 1;
    leva.x = dx * k;
    leva.y = dy * k;
    pomo.style.transform = `translate(${leva.x}px,${leva.y}px)`;
    return;
  }
  const s = sguardi.get(e.pointerId);
  if (s) guarda(q[0] - s[0], q[1] - s[1], 0.0062), sguardi.set(e.pointerId, q);
});
const lascia = (e: PointerEvent) => {
  if (disegno?.id === e.pointerId) {
    if (e.type === 'pointercancel') (disegno.p = []), (disegno.id = -1);
    else tracciata();
  }
  if (leva?.id === e.pointerId) {
    leva = null;
    levaEl.style.left = levaEl.style.top = pomo.style.transform = '';
  }
  if (tenuto === e.pointerId) tenuto = -1;
  sguardi.delete(e.pointerId);
};
gioco.addEventListener('pointerup', lascia);
gioco.addEventListener('pointercancel', lascia);
gioco.addEventListener('contextmenu', (e) => e.preventDefault());
gioco.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-b]')?.dataset.b;
  if (b === 'via' || b === 'annulla') premi(b, -1);
});
let suono = true;
$('#muto').addEventListener('click', () => ((suono = !suono), setSound(suono), $('#muto').classList.toggle('no', !suono)));
addEventListener('keydown', (e) => {
  if (e.repeat || fase !== 'gioco') return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (disegno) {
    if (e.code === 'KeyE' || e.code === 'Escape') chiudiDisegno();
    return;
  }
  tasti.add(e.code);
  if (e.code === 'KeyJ') colpisci();
  if (e.code === 'Space' || e.code === 'ShiftLeft') schiva();
  if (e.code === 'KeyE') apriDisegno();
  if (e.code === 'KeyR') supremaVia();
});
addEventListener('keyup', (e) => tasti.delete(e.code));
addEventListener('blur', () => (tasti.clear(), (tenuto = -1)));

// ───────── partita ─────────
function comincia() {
  if (fase === 'gioco') return;
  unlockAudio();
  if (dito && fase === 'inizio') try { void document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch { /* vietato qui */ }
  nemici.forEach(togli);
  effetti.forEach((q) => q.via());
  nemici = [];
  effetti = [];
  Object.assign(io, { x: 0, z: 5.5, yaw: 0, pitch: 0, hp: K.vita, mana: K.mana, sup: 0, schiva: 0, inv: 0, attesaSchiva: 0, passo: 0 });
  conta = { colpi: 0, segno: 0, perfette: 0, rune: 0, tempo: 0 };
  detto = { corri: false, schiva: false, runa: false, sup: false };
  ondata = -1;
  tOndata = 0.8;
  sup = -1;
  magia = null;
  att = { n: -1, t: 9, dato: true, prossimo: 0, coda: 0 };
  trauma = lentoFino = ferma = 0;
  chiudiDisegno();
  $('#inizio').hidden = $('#fine').hidden = true;
  hud.classList.remove('via');
  fase = 'gioco';
  (document.activeElement as HTMLElement | null)?.blur();
  playMusic('cripta');
}
function finisci(vinto: boolean) {
  fase = vinto ? 'fine' : 'morto';
  if (document.pointerLockElement) document.exitPointerLock();
  chiudiDisegno();
  sup = -1;
  magia = null;
  play(vinto ? 'vittoria' : 'sconfitta');
  playMusic(null);
  const mira = conta.colpi ? Math.round((Math.min(conta.segno, conta.colpi) / conta.colpi) * 100) : 0, c = conta;
  setTimeout(() => {
    hud.classList.add('via');
    $('#fine h1').textContent = vinto ? 'La cripta tace' : 'Sei caduto';
    $('#fine p').textContent = `${vinto ? 'Tre ondate superate' : `Ondata ${ondata + 1} di ${ONDATE.length}`} in ${Math.round(c.tempo)} secondi\nMartellate a segno ${mira}%, schivate perfette ${c.perfette}, rune ${c.rune}`;
    $('#fine').hidden = false;
  }, vinto ? 1500 : 1700);
}
function passoOndate(dt: number) {
  if (fase !== 'gioco' || vivi().length) return;
  tOndata -= dt;
  if (tOndata > 0) return;
  ondata++;
  if (ondata >= ONDATE.length) return finisci(true);
  $('#ondata').textContent = `Ondata ${ondata + 1}/${ONDATE.length}`;
  const o = ONDATE[ondata], a0 = Math.atan2(-io.x, -io.z);
  o.forEach((t, i) => {
    const a = a0 + (i - (o.length - 1) / 2) * 0.9, [x, z] = fuoriDaiMuri(io.x + Math.sin(a) * 6.5, io.z + Math.cos(a) * 6.5, 0.6);
    nasci(t, x, z);
  });
  di(['Qualcosa si muove', 'Sono in due', 'L’orco delle fondamenta'][ondata], 2.4);
  play('ossa');
  if (ondata === 2) playMusic('boss'), playGiant('entrata');
}

let velocita = 0, sbanda = 0;
function passoIo(dt: number, reale: number) {
  io.attesaSchiva = Math.max(0, io.attesaSchiva - dt);
  io.inv = Math.max(0, io.inv - dt);
  const pieno = Math.floor(io.mana);
  io.mana = Math.min(K.mana, io.mana + dt / K.manaOgni);
  if (Math.floor(io.mana) > pieno) playForge('gemma');
  let vx = 0, vz = 0;
  const s = Math.sin(io.yaw), c = Math.cos(io.yaw);
  if (fase === 'gioco' && sup < 0 && !disegno) {
    const [mx, mz] = mossa(), k = K.vel * (mz > 0.3 ? 0.8 : 1) * (att.n >= 0 && att.t < K.durata[att.n] ? 0.65 : 1);
    vx = (mx * c + mz * s) * k;
    vz = (-mx * s + mz * c) * k;
    sbanda += (mx - sbanda) * Math.min(1, dt * 8);
    if (!detto.corri && Math.hypot(mx, mz) > 0.5) detto.corri = true;
  }
  if (io.schiva > 0) {
    const k = io.schiva / K.schivaT;
    io.schiva -= dt;
    vx = io.dx * K.schivaVel * (0.35 + 0.65 * k);
    vz = io.dz * K.schivaVel * (0.35 + 0.65 * k);
  }
  velocita += (Math.hypot(vx, vz) - velocita) * Math.min(1, dt * 12);
  // martello: la mira aiuta verso il nemico davanti e il passo chiude la distanza
  if (att.n >= 0) {
    const prima = att.t;
    att.t += dt;
    const h = K.colpoA[att.n], b = bersaglio(3.8, 0.95);
    if (b && att.t < h) {
      io.yaw += versoDi(b.x, b.z) * Math.min(1, dt * 11);
      if (Math.hypot(b.x - io.x, b.z - io.z) > 1.7) (vx -= Math.sin(io.yaw) * 4.2), (vz -= Math.cos(io.yaw) * 4.2);
    }
    if (!att.dato && prima < h && att.t >= h) (att.dato = true), martellata();
    att.coda -= dt;
    if (att.t >= K.durata[att.n] && prima < K.durata[att.n] && (att.coda > 0 || tenuto !== -1)) (daPosa = { p: mostra.p.clone(), q: mostra.q.clone() }), colpisci();
  }
  if (magia) {
    magia.t += reale;
    const b = bersaglio(14, 0.6);
    if (b && magia.t < 0.3) io.yaw += versoDi(b.x, b.z) * Math.min(1, reale * 7);
    if (!magia.fatto && magia.t > 0.3) (magia.fatto = true), lancia(magia.r);
    if (magia.t > 0.55) magia = null;
  }
  if (sup >= 0) {
    const prima = sup;
    sup += dt;
    io.inv = 0.3;
    io.pitch *= Math.exp(-6 * dt);
    if (sup < S.carica) {
      scossa(dt * 0.9 * (0.5 + sup));
      const a = caso(0, 6.28), d = caso(1, 3.5);
      if (Math.random() < dt * 90) luce.metti({ x: io.x + Math.cos(a) * d, y: caso(0, 0.4), z: io.z + Math.sin(a) * d, r: caso(0.06, 0.16), col: uno(COL.fuoco), vita: 0.8, verso: davanti(0.8, 2.4) });
      if (Math.random() < dt * 14) detrito(V(io.x + Math.cos(a) * d, 0, io.z + Math.sin(a) * d), 1, 0.3, 3.2, '#7d7780', 0.07);
    }
    if (sup > S.carica && sup < S.giu) (vx = -s * 4), (vz = -c * 4);
    if (prima < S.carica && sup >= S.carica) play('finale'), polvere(V(io.x, 0, io.z), 16, 3, 1);
    if (!supDato && sup >= S.giu) (supDato = true), schianto();
    if (sup >= S.fine) sup = -1;
  }
  const [x, z] = fuoriDaiMuri(io.x + vx * dt, io.z + vz * dt, 0.35);
  const fatta = Math.hypot(x - io.x, z - io.z), pp = io.passo;
  io.x = x;
  io.z = z;
  if (io.schiva <= 0 && sup < 0) io.passo += fatta * 2.1;
  if (Math.floor(io.passo / Math.PI) > Math.floor(pp / Math.PI)) playGiant('passo', 0.05);
}
const RUMORE = (t: number, a: number) => Math.sin(t * 31 + a) * 0.6 + Math.sin(t * 47 + a * 2.7) * 0.4;
let altoMorto = 0;
function passoCamera(dt: number, reale: number) {
  trauma = Math.max(0, trauma - reale * 1.5);
  const f = Math.exp(-9 * reale), k = trauma * trauma, vai = Math.min(1, velocita / K.vel);
  colpoCam.x *= f; colpoCam.y *= f; colpoCam.r *= f;
  let y = K.occhi - Math.abs(Math.sin(io.passo)) * 0.045 * vai, px = 0, fov = 72;
  if (io.schiva > 0) (y -= 0.22 * Math.sin((io.schiva / K.schivaT) * Math.PI)), (fov += 9);
  if (sup >= 0) {
    if (sup < S.carica) (px = 0.3 * easeInOutSine(sup / S.carica)), (y -= 0.25 * easeInOutSine(sup / S.carica)), (fov -= 8 * (sup / S.carica));
    else if (sup < S.vola) { const q = (sup - S.carica) / (S.vola - S.carica); (y += -0.25 + 1.6 * easeOutQuad(q)), (px = 0.3 - 0.75 * q), (fov += 14 * q); }
    else if (sup < S.giu) { const q = easeInQuad((sup - S.vola) / (S.giu - S.vola)); (y += 1.35 - 1.85 * q), (px = -0.45 - 0.1 * q), (fov += 14); }
    else { const q = easeInOutSine(clamp01((sup - S.giu - 0.35) / 0.7)); (y -= 0.5 * (1 - q)), (px = -0.3 * (1 - q)), (fov += 10 * (1 - q)); }
  }
  altoMorto += ((fase === 'morto' ? 1 : 0) - altoMorto) * (1 - Math.exp(-3.4 * reale));
  y -= altoMorto * 1.15;
  if (fase === 'inizio') (io.yaw = Math.sin(T * 0.12) * 0.5), (io.x = Math.sin(T * 0.1) * 0.6);
  cam.position.set(io.x, y, io.z);
  cam.rotation.set(io.pitch + px + colpoCam.x + RUMORE(ora, 1) * 0.045 * k, io.yaw + colpoCam.y + RUMORE(ora, 5) * 0.045 * k, colpoCam.r - sbanda * 0.018 + altoMorto * 1.1 + RUMORE(ora, 9) * 0.05 * k);
  if (Math.abs(cam.fov - fov) > 0.05) {
    cam.fov += (fov - cam.fov) * (1 - Math.exp(-14 * reale));
    cam.updateProjectionMatrix();
  }
  lampo.intensity *= Math.exp(-7 * dt);
  luci.forEach((l, i) => (l.intensity = (sup >= 0 && sup < S.giu ? 14 : 34) * (0.88 + 0.12 * Math.sin(T * 9 + i * 2) * Math.sin(T * 5.3 + i))));
}

// ───────── tratto della runa ─────────
const tr = tela.getContext('2d')!;
let runaFatta: { p: P[]; r: Runa; t: number } | null = null, briciole: { x: number; y: number; vx: number; vy: number; t: number }[] = [], sporca = false;
function scrivi(p: P[], col: string, a: number, s = 1) {
  if (p.length < 2) return;
  const cx = p.reduce((q, z) => q + z[0], 0) / p.length, cy = p.reduce((q, z) => q + z[1], 0) / p.length;
  const v = p.map(([x, y]): P => [cx + (x - cx) * s, cy + (y - cy) * s]);
  tr.lineCap = tr.lineJoin = 'round';
  for (const [c, w, al] of [[col, 26, 0.16], [col, 13, 0.4], ['#ffffff', 4.5, 1]] as const) {
    tr.globalAlpha = a * al;
    tr.strokeStyle = c;
    tr.lineWidth = w;
    tr.beginPath();
    tr.moveTo(...v[0]);
    for (let i = 1; i < v.length - 1; i++) tr.quadraticCurveTo(v[i][0], v[i][1], (v[i][0] + v[i + 1][0]) / 2, (v[i][1] + v[i + 1][1]) / 2);
    tr.lineTo(...v[v.length - 1]);
    tr.stroke();
  }
}
const scintille: typeof briciole = [];
function passoRuna(reale: number) {
  if (!disegno && !runaFatta && !briciole.length && !scintille.length) {
    if (sporca) tr.clearRect(0, 0, W, H), (sporca = false);
    return;
  }
  sporca = true;
  tr.globalCompositeOperation = 'source-over';
  tr.globalAlpha = 1;
  tr.clearRect(0, 0, W, H);
  if (disegno) {
    tr.fillStyle = 'rgba(8,14,40,.42)';
    tr.fillRect(0, 0, W, H);
  }
  tr.globalCompositeOperation = 'lighter';
  if (disegno) {
    scrivi(disegno.p, '#5fb8ff', 1);
    const u = disegno.p[disegno.p.length - 1];
    if (u) scintille.push({ x: u[0], y: u[1], vx: caso(-90, 90), vy: caso(-90, 90), t: 0 });
  }
  if (runaFatta) {
    const k = (runaFatta.t += reale) / 0.4;
    if (k >= 1) runaFatta = null;
    else scrivi(runaFatta.p, COL[runaFatta.r === 'fulmine' ? 'lampo' : runaFatta.r][0], 1 - k, 1 + easeOutCubic(k) * 0.35);
  }
  for (const l of [briciole, scintille]) {
    for (let i = l.length - 1; i >= 0; i--) {
      const b = l[i];
      if ((b.t += reale) > 0.6) { l.splice(i, 1); continue; }
      b.vy += 300 * reale;
      b.x += b.vx * reale;
      b.y += b.vy * reale;
      const r = 9 * (1 - b.t / 0.6), g = tr.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
      g.addColorStop(0, l === briciole ? '#ff9a8a' : '#d8f0ff');
      g.addColorStop(1, 'rgba(80,150,255,0)');
      tr.globalAlpha = 1 - b.t / 0.6;
      tr.fillStyle = g;
      tr.fillRect(b.x - r, b.y - r, r * 2, r * 2);
    }
  }
}

// ───────── hud ─────────
$('#mana').innerHTML = '<u></u>'.repeat(K.mana);
const gemme = [...document.querySelectorAll<HTMLElement>('#mana u')], barreIo = document.querySelectorAll<HTMLElement>('#io .barra > *');
const tSup = $('#tasti [data-b=suprema]'), tMag = $('#tasti [data-b=magia]'), tSch = $('#tasti [data-b=schiva]');
function passoHud(reale: number) {
  const v = `scaleX(${clamp01(io.hp / K.vita)})`;
  barreIo.forEach((b) => (b.style.transform = v));
  gemme.forEach((g, i) => g.style.setProperty('--p', String(io.mana >= i + 1 ? 1 : Math.max(0, io.mana - i) * 0.4)));
  tSup.style.setProperty('--p', io.sup.toFixed(3));
  tSup.classList.toggle('pronta', io.sup >= 1);
  tMag.classList.toggle('no', io.mana < 1);
  tSch.classList.toggle('no', io.attesaSchiva > 0);
  for (const n of nemici) {
    n.barra.style.display = n.stato === 'morto' ? 'none' : '';
    n.barra.querySelectorAll<HTMLElement>('.barra > *').forEach((b) => (b.style.transform = `scaleX(${clamp01(n.hp / TIPI[n.tipo].hp)})`));
  }
  if (msgT > 0 && (msgT -= reale) <= 0) msgEl.classList.remove('si');
  if (msgT <= 0) {
    msgEl.classList.remove('si');
    if (fase === 'gioco' && sup < 0 && !disegno) {
      if (io.sup >= 1 && !detto.sup) (detto.sup = true), di('La suprema è pronta!', 2.5);
      else if (!detto.runa && ondata === 1 && vivi().length) (detto.runa = true), di(dito ? 'Tasto blu: disegna una runa' : 'Premi E e disegna una runa', 3);
    }
  }
}

// ───────── giro ─────────
let prec = performance.now(), lenti = 0, buoni = 0;
function giro(t: number) {
  requestAnimationFrame(giro);
  const reale = Math.min(0.05, Math.max(0.001, (t - prec) / 1000));
  prec = t;
  ora += reale;
  // se il telefono fatica si disegnano meno pixel
  if (reale > 0.026) lenti++;
  else buoni++;
  if (lenti + buoni > 90) {
    if (lenti > 50 && dens > 0.7) (dens = Math.max(0.7, dens * 0.8)), misura();
    lenti = buoni = 0;
  }
  let vel = 1;
  if (ora < lentoFino) vel = 0.35;
  if (disegno) vel = K.lento;
  if (ora < ferma) vel = 0.04;
  const dt = reale * vel;
  T += dt;
  tempoFiamme.value = T;
  if (fase === 'gioco') conta.tempo += reale;
  if (disegno && (disegno.t += reale) > K.disegnoMax && disegno.id < 0) chiudiDisegno();
  passoOndate(dt);
  if (fase !== 'inizio') passoIo(dt, reale);
  // attacca uno alla volta: chi già attacca, altrimenti il più vicino
  const v = vivi(), att1 = v.find((n) => n.stato === 'carica' || n.stato === 'colpo') ?? [...v].filter((n) => n.stato === 'segue').sort((a, b) => Math.hypot(a.x - io.x, a.z - io.z) - Math.hypot(b.x - io.x, b.z - io.z))[0];
  const dtN = sup >= 0 && sup < S.giu ? dt * 0.25 : dt;
  for (const n of nemici) passoNemico(n, dtN, n === att1 && fase === 'gioco');
  nemici = nemici.filter((n) => n.stato !== 'morto' || n.t < 1.8 || (togli(n), false));
  const ora2 = effetti;
  effetti = [];
  const restano = ora2.filter((q) => q.passo(dt) || (q.via(), false));
  effetti = [...restano, ...effetti];
  for (let i = 0; i < DET; i++) {
    const d = detriti[i];
    if (d.t > 0) {
      d.t -= dt;
      d.v.y -= 15 * dt;
      d.p.addScaledVector(d.v, dt);
      d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt;
      if (d.p.y < d.s.x * 0.6 && d.v.y < 0) (d.p.y = d.s.x * 0.6), (d.v.y *= -0.38), (d.v.x *= 0.6), (d.v.z *= 0.6), d.w.multiplyScalar(0.55);
    }
    det.setMatrixAt(i, _m.compose(d.p, _q.setFromEuler(d.r), _s.copy(d.s).multiplyScalar(clamp01(d.t * 3) * clamp01((d.p.distanceTo(cam.position) - 0.5) / 1.2))));
  }
  det.instanceMatrix.needsUpdate = true;
  if (Math.random() < reale * 5) {
    // braci che salgono dalle torce e pulviscolo
    const f = uno(fiamme).position;
    luce.metti({ x: f.x, y: f.y + 0.2, z: f.z, vx: caso(-0.2, 0.2), vy: caso(0.4, 1), vz: caso(-0.2, 0.2), r: 0.035, col: '#ff9a40', vita: 1.6 });
  }
  luce.passo(dt);
  fumo.passo(dt);
  luceM.passo(reale);
  passoCamera(dt, reale);
  passoMani(dt, reale);
  passoRuna(reale);
  passoHud(reale);
  renderer.clear();
  renderer.render(scene, cam);
  if (fase !== 'inizio' && altoMorto < 0.6) {
    renderer.clearDepth();
    renderer.render(M.scene, camM);
  }
}
hud.classList.add('via');
requestAnimationFrame(giro);
// solo per le prove automatiche: si legge, non si tocca
(window as unknown as { prova: unknown }).prova = () => ({ fase, ondata, hp: io.hp, mana: io.mana, sup: io.sup, supT: sup, x: io.x, z: io.z, yaw: io.yaw, dis: !!disegno, girato, conta: { ...conta }, dens, fili: renderer.info.render.calls, nemici: vivi().map((n) => ({ tipo: n.tipo, hp: n.hp, stato: n.stato, t: n.t, gelo: n.gelo, d: Math.hypot(n.x - io.x, n.z - io.z), a: versoDi(n.x, n.z) })) });
