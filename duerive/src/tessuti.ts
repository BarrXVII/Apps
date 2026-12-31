// I materiali dipinti: legno, metallo, stoffa, cuoio, pietra... Ogni materiale è uno strato di una
// sola texture, disegnato in codice come rilievo; dal rilievo si ricavano ombre, lucido e bozzi.
import * as THREE from 'three';
import { caso } from './sim';

export const MAT = { liscio: 0, metallo: 1, legno: 2, stoffa: 3, cuoio: 4, pietra: 5, pelo: 6, oro: 7, tela: 8, foglia: 9, corda: 10, scaglie: 11, pelle: 12 } as const;
export type Mat = keyof typeof MAT;
const N = Object.keys(MAT).length, S = 256;

/** quante ripetizioni per casella, quanto contano ombra e bozzi, quanto e come luccica, quanto è metallo */
const DATI: Record<Mat, { passo: number; ombra: number; bozzi: number; lucido: number; punta: number; metallo: number }> = {
  liscio: { passo: 0.9, ombra: 0.16, bozzi: 0.12, lucido: 0.22, punta: 26, metallo: 0 },
  metallo: { passo: 0.85, ombra: 0.55, bozzi: 0.55, lucido: 1.1, punta: 46, metallo: 0.75 },
  legno: { passo: 0.8, ombra: 0.95, bozzi: 1.0, lucido: 0.14, punta: 18, metallo: 0 },
  stoffa: { passo: 1.0, ombra: 0.42, bozzi: 0.6, lucido: 0.07, punta: 9, metallo: 0 },
  cuoio: { passo: 1.0, ombra: 0.7, bozzi: 0.8, lucido: 0.34, punta: 22, metallo: 0 },
  pietra: { passo: 0.6, ombra: 0.8, bozzi: 1.1, lucido: 0.1, punta: 14, metallo: 0 },
  pelo: { passo: 1.0, ombra: 0.8, bozzi: 0.9, lucido: 0.32, punta: 20, metallo: 0 },
  oro: { passo: 0.9, ombra: 0.6, bozzi: 0.6, lucido: 1.3, punta: 40, metallo: 0.7 },
  tela: { passo: 0.5, ombra: 0.55, bozzi: 0.7, lucido: 0.05, punta: 8, metallo: 0 },
  foglia: { passo: 0.8, ombra: 0.65, bozzi: 0.7, lucido: 0.3, punta: 22, metallo: 0 },
  corda: { passo: 2.2, ombra: 0.9, bozzi: 1.2, lucido: 0.06, punta: 10, metallo: 0 },
  scaglie: { passo: 1.0, ombra: 0.7, bozzi: 1.0, lucido: 0.5, punta: 26, metallo: 0 },
  pelle: { passo: 0.8, ombra: 0.12, bozzi: 0.14, lucido: 0.3, punta: 18, metallo: 0 },
};
export const passoMat = (m: Mat) => DATI[m].passo;

/** disegna i rilievi in grigio: 128 è il piano, più chiaro sporge, più scuro è scavato */
function rilievo(m: Mat, g: CanvasRenderingContext2D) {
  const r = caso(MAT[m] * 31 + 5), tra = (a: number, b: number) => a + (b - a) * r();
  const grigio = (v: number, a = 1) => { const k = Math.round(v); return `rgba(${k},${k},${k},${a})`; };
  /** disegna anche oltre i bordi, così la texture si ripete senza giunte */
  const giro = (f: () => void) => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  const linea = (p: [number, number][], w: number, c: string) => giro(() => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
  const macchia = (x: number, y: number, R: number, c: number, a: number) => giro(() => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, grigio(c, a)); q.addColorStop(1, grigio(c, 0)); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); });
  g.fillStyle = grigio(128); g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 14; i++) macchia(r() * S, r() * S, tra(30, 80), r() < 0.5 ? 100 : 160, 0.35);
  if (m === 'legno') {
    // quattro assi: vena ondulata lungo x, nodi, giunte scavate col bordo chiaro
    for (let k = 0; k < 4; k++) {
      const y0 = k * 64, tono = tra(108, 150); giro(() => { g.fillStyle = grigio(tono, 0.5); g.fillRect(0, y0, S, 64); });
      for (let i = 0; i < 15; i++) { const y = y0 + 6 + r() * 52, a = tra(1, 4), f = r() * 6, p: [number, number][] = []; for (let x = 0; x <= S; x += 8) p.push([x, y + Math.sin((x / S) * 6.283 + f) * a]); linea(p, tra(0.8, 2.6), grigio(r() < 0.65 ? 72 : 178, tra(0.35, 0.8))); }
      if (k % 2 === 0) { const x = tra(40, 210), y = y0 + 32; for (let j = 4; j > 0; j--) giro(() => { g.strokeStyle = grigio(j % 2 ? 66 : 150, 0.8); g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, j * 5, j * 2.8, 0, 0, 7); g.stroke(); }); }
      giro(() => { g.fillStyle = grigio(22); g.fillRect(0, y0 - 2.5, S, 5); g.fillStyle = grigio(208, 0.85); g.fillRect(0, y0 + 3, S, 3); });
      const x = tra(20, 236); giro(() => { g.fillStyle = grigio(26); g.fillRect(x, y0, 4, 64); g.fillStyle = grigio(56); for (const q of [-9, 13]) for (const h of [14, 50]) { g.beginPath(); g.arc(x + q, y0 + h, 3, 0, 7); g.fill(); } });
    }
  } else if (m === 'metallo' || m === 'oro') {
    // martellato: tante bottarelle tonde, graffi chiari
    for (let i = 0; i < 130; i++) { const x = r() * S, y = r() * S, R = tra(8, 20); macchia(x, y, R, 88, 0.5); macchia(x - R * 0.35, y - R * 0.4, R * 0.7, 190, 0.45); }
    for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, a = r() * 6.28, L = tra(8, 34); linea([[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L]], tra(0.8, 1.8), grigio(r() < 0.6 ? 220 : 60, 0.7)); }
    if (m === 'oro') for (let y = 32; y < S; y += 128) { const p: [number, number][] = []; for (let x = 0; x <= S; x += 4) p.push([x, y + Math.sin((x / S) * 6.283 * 4) * 13]); linea(p, 7, grigio(60, 0.75)); linea(p.map(([x, q]) => [x, q + 3]), 3, grigio(225, 0.8)); }
  } else if (m === 'stoffa' || m === 'tela') {
    const t = m === 'tela';
    for (let i = 0; i < 9; i++) { const x = r() * S, p: [number, number][] = [], f = r() * 6; for (let y = 0; y <= S; y += 8) p.push([x + Math.sin((y / S) * 6.283 + f) * 14, y]); linea(p, tra(14, 26), grigio(86, 0.2)); linea(p.map(([q, y]) => [q + 14, y]), tra(8, 14), grigio(200, 0.2)); }
    for (let k = 0; k < S; k += 4) { linea([[k, 0], [k, S]], 1, grigio(k % 8 ? 96 : 160, 0.28)); linea([[0, k], [S, k]], 1, grigio(k % 8 ? 160 : 92, 0.28)); }
    if (t) for (const x of [0, 128]) { linea([[x, 0], [x, S]], 5, grigio(70, 0.8)); linea([[x + 5, 0], [x + 5, S]], 2.5, grigio(205, 0.8)); for (let y = 6; y < S; y += 13) linea([[x - 6, y], [x + 7, y + 5]], 2, grigio(212, 0.75)); }
    else { linea([[0, 128], [S, 128]], 3, grigio(74, 0.5)); for (let x = 4; x < S; x += 14) linea([[x, 135], [x + 7, 135]], 2.4, grigio(208, 0.6)); }
  } else if (m === 'cuoio') {
    for (let i = 0; i < 300; i++) { const x = r() * S, y = r() * S, a = r() * 6.28, L = tra(4, 14); linea([[x, y], [x + Math.cos(a) * L, y + Math.sin(a) * L], [x + Math.cos(a + 0.7) * L * 1.6, y + Math.sin(a + 0.7) * L * 1.6]], 1.4, grigio(r() < 0.7 ? 74 : 190, 0.5)); }
    linea([[0, 24], [S, 24]], 6, grigio(66, 0.75)); for (let x = 5; x < S; x += 18) linea([[x, 34], [x + 10, 34]], 3.6, grigio(226, 0.85));
  } else if (m === 'pietra') {
    for (let i = 0; i < 90; i++) { const x = r() * S, y = r() * S, R = tra(8, 26), a = r() * 6; giro(() => { g.fillStyle = grigio(tra(86, 178), 0.4); g.beginPath(); for (let k = 0; k < 6; k++) { const b = a + k * 1.047; g.lineTo(x + Math.cos(b) * R * (0.7 + ((k * 37 + i) % 5) * 0.1), y + Math.sin(b) * R * 0.8); } g.fill(); }); }
    for (let i = 0; i < 12; i++) { let x = r() * S, y = r() * S, a = r() * 6.28; const p: [number, number][] = [[x, y]]; for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * 14; y += Math.sin(a) * 14; p.push([x, y]); } linea(p, 3.2, grigio(40, 0.85)); linea(p.map(([q, w]) => [q + 1.5, w + 3]), 1.6, grigio(214, 0.75)); }
    for (let i = 0; i < 60; i++) macchia(r() * S, r() * S, tra(2, 5), 56, 0.7);
  } else if (m === 'pelo') {
    for (let i = 0; i < 420; i++) { const x = r() * S, y = r() * S, L = tra(24, 58), a = tra(-0.18, 0.18), c = r() < 0.5 ? tra(48, 96) : tra(160, 214); giro(() => { g.strokeStyle = grigio(c, 0.55); g.lineWidth = tra(1.4, 4.2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y + a * L, x + L, y + a * L * 2.4); g.stroke(); }); }
  } else if (m === 'foglia') {
    linea([[0, 128], [S, 128]], 8, grigio(196)); linea([[0, 134], [S, 134]], 3, grigio(56, 0.8));
    for (let x = 0; x < S; x += 16) for (const s of [-1, 1]) { linea([[x, 128], [x + 34, 128 + s * 124]], 2.6, grigio(60, 0.75)); linea([[x + 5, 128], [x + 39, 128 + s * 124]], 2.2, grigio(196, 0.65)); }
  } else if (m === 'corda') {
    for (let x = -S; x < S * 2; x += 32) { linea([[x, 0], [x + 128, S]], 9, grigio(34, 0.9)); linea([[x + 11, 0], [x + 139, S]], 7, grigio(204, 0.75)); for (let k = 0; k < 3; k++) linea([[x + 5 + k * 6, 0], [x + 133 + k * 6, S]], 1, grigio(90, 0.6)); }
  } else if (m === 'scaglie') {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const cx = x * 32 + (y % 2) * 16, cy = y * 32; giro(() => { const q = g.createLinearGradient(cx, cy - 14, cx, cy + 20); q.addColorStop(0, grigio(74)); q.addColorStop(0.7, grigio(176)); q.addColorStop(1, grigio(214)); g.fillStyle = q; g.beginPath(); g.moveTo(cx - 17, cy - 12); g.quadraticCurveTo(cx - 15, cy + 16, cx, cy + 21); g.quadraticCurveTo(cx + 15, cy + 16, cx + 17, cy - 12); g.fill(); g.strokeStyle = grigio(30, 0.8); g.lineWidth = 2; g.stroke(); }); }
  } else for (let i = 0; i < 40; i++) macchia(r() * S, r() * S, tra(3, 12), r() < 0.5 ? 100 : 158, 0.4);
}

function crea() {
  const d = new Uint8Array(S * S * 4 * N), c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  for (const m of Object.keys(MAT) as Mat[]) {
    rilievo(m, g); const p = g.getImageData(0, 0, S, S).data, o = MAT[m] * S * S * 4, k = DATI[m];
    const h = (x: number, y: number) => p[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = o + (y * S + x) * 4, v = h(x, y);
      // sotto il piano scurisce più di quanto schiarisca sopra: sembra dipinto a mano
      d[i] = 128 + 127 * Math.max(-0.95, Math.min(0.95, (v - 0.5) * (v < 0.5 ? 1.5 : 1.0) * k.ombra)); d[i + 1] = 255 * Math.min(1, Math.max(0, 0.35 + v * 0.75));
      const n = (a: number) => 128 + 127 * Math.max(-1, Math.min(1, a * 2.4 * k.bozzi)); d[i + 2] = n(h(x - 1, y) - h(x + 1, y)); d[i + 3] = n(h(x, y - 1) - h(x, y + 1));
    }
  }
  const t = new THREE.DataArrayTexture(d, S, S, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
let tex: THREE.DataArrayTexture | undefined;
const uTes = { get value() { return (tex ??= crea()); } };
const uDati = { value: (Object.keys(MAT) as Mat[]).map((m) => new THREE.Vector3(DATI[m].lucido, DATI[m].punta, DATI[m].metallo)) };

export interface Uni { lampo: { value: number }; gelo: { value: number }; tinta: { value: THREE.Color }; brucia: { value: number } }
/** un solo programma per tutto quello che è fatto di pezzi: personaggi, navi, palme, casse */
export function materiale(vento?: { value: number }): { m: THREE.MeshLambertMaterial; u: Uni } {
  const u: Uni = { lampo: { value: 0 }, gelo: { value: 0 }, tinta: { value: new THREE.Color('#ffffff') }, brucia: { value: 0 } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLampo: u.lampo, uGelo: u.gelo, uTinta: u.tinta, uBrucia: u.brucia, uTes, uDati, uV: vento ?? { value: 0 } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 pez; varying vec4 vPez; uniform float uV;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vPez = pez;
      ${vento ? 'float fz=instanceMatrix[3][0]*0.6+instanceMatrix[3][2]*0.4; float al=max(0.0,position.y-0.6); transformed.x+=(sin(uV*1.2+fz)+0.45*sin(uV*2.9+fz*2.0))*0.022*al*al; transformed.z+=sin(uV*1.7+fz)*0.012*al*al;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vPez; uniform float uLampo, uGelo, uBrucia; uniform vec3 uTinta; uniform highp sampler2DArray uTes; uniform vec3 uDati[${N}];`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec4 tes = texture(uTes, vec3(vPez.xy, floor(vPez.z + 0.5)));
      diffuseColor.rgb *= tes.r * 2.0;`)
      .replace('#include <normal_fragment_maps>', `
      { vec2 b = (tes.ba - 0.5) * 2.0; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(vPez.xy), s1 = dFdy(vPez.xy);
        vec3 q1p = cross(q1, normal), q0p = cross(normal, q0); vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float dt = max(dot(T,T), dot(B,B)); float sc = dt == 0.0 ? 0.0 : inversesqrt(dt);
        normal = normalize(normal + (T * b.x + B * b.y) * sc * 0.75); }`)
      .replace('#include <opaque_fragment>', `
      vec3 mv = uDati[int(vPez.z + 0.5)], Vv = normalize(vViewPosition); float nv = clamp(dot(Vv, normal), 0.0, 1.0), lum = clamp(dot(reflectedLight.directDiffuse, vec3(0.6)), 0.0, 1.0);
      #if NUM_DIR_LIGHTS > 0
        vec3 Lh = normalize(directionalLights[0].direction + Vv); float sp = pow(max(dot(normal, Lh), 0.0), mv.y) * mv.x * tes.g;
      #else
        float sp = 0.0;
      #endif
      // il metallo riflette un cielo inventato: chiaro sopra, scuro all'orizzonte
      vec3 Rr = reflect(-Vv, normal); float ci = smoothstep(-0.25, 0.1, Rr.y) * 0.45 + smoothstep(0.35, 0.75, Rr.y) * 0.75; outgoingLight = mix(outgoingLight, diffuseColor.rgb * (0.38 + ci * 1.25), mv.z * 0.62);
      outgoingLight += sp * mix(vec3(1.0, 0.95, 0.85), diffuseColor.rgb * 1.6 + 0.25, mv.z) * (0.25 + lum);
      // i bordi: scuri sotto, accesi sopra. Stacca la figura dal terreno senza disegnarle un contorno
      float bo = pow(1.0 - nv, 3.0), su = smoothstep(-0.35, 0.65, normal.y); outgoingLight *= 1.0 - bo * (1.0 - su) * 0.6; outgoingLight += bo * su * (diffuseColor.rgb * 0.55 + vec3(0.17, 0.16, 0.14));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.55, vPez.w);
      float gr = dot(outgoingLight, vec3(0.3, 0.55, 0.15));
      outgoingLight = mix(outgoingLight, vec3(0.30, 0.66, 0.98) * (0.4 + gr) + bo * 0.9 + sp, uGelo * 0.85);
      outgoingLight = mix(outgoingLight, vec3(0.09, 0.05, 0.06) + vec3(1.0, 0.35, 0.05) * pow(max(0.0, tes.r - 0.42), 2.0) * 9.0, uBrucia);
      outgoingLight = mix(outgoingLight, uTinta, uLampo);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pezzi' + (vento ? 'v' : '');
  return { m, u };
}
