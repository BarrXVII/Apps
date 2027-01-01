// I materiali dipinti: legno, metallo, stoffa, cuoio, pietra... Ogni materiale è uno strato di una
// sola texture, disegnato in codice come rilievo; dal rilievo si ricavano ombre, lucido e bozzi.
import * as THREE from 'three';

export const MAT = { liscio: 0, metallo: 1, legno: 2, stoffa: 3, cuoio: 4, pietra: 5, pelo: 6, oro: 7, tela: 8, foglia: 9, corda: 10, scaglie: 11, pelle: 12 } as const;
export type Mat = keyof typeof MAT;
const N = Object.keys(MAT).length, S = 256;

/** quante ripetizioni per casella, quanto contano ombra e bozzi, quanto e come luccica, quanto è metallo */
const DATI: Record<Mat, { passo: number; ombra: number; bozzi: number; lucido: number; punta: number; metallo: number }> = {
  liscio: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.3, punta: 30, metallo: 0 },
  metallo: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.75, punta: 60, metallo: 0.9 },
  legno: { passo: 0.62, ombra: 0.6, bozzi: 0.5, lucido: 0.1, punta: 16, metallo: 0 },
  stoffa: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.05, punta: 10, metallo: 0 },
  cuoio: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.26, punta: 22, metallo: 0 },
  pietra: { passo: 0.42, ombra: 0.5, bozzi: 0.45, lucido: 0.1, punta: 16, metallo: 0 },
  pelo: { passo: 0.62, ombra: 0.42, bozzi: 0.4, lucido: 0.22, punta: 18, metallo: 0 },
  oro: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.9, punta: 55, metallo: 0.8 },
  tela: { passo: 0.5, ombra: 0.35, bozzi: 0.3, lucido: 0.04, punta: 8, metallo: 0 },
  foglia: { passo: 0.8, ombra: 0.4, bozzi: 0.35, lucido: 0.22, punta: 20, metallo: 0 },
  corda: { passo: 1.5, ombra: 0.6, bozzi: 0.6, lucido: 0.05, punta: 10, metallo: 0 },
  scaglie: { passo: 0.8, ombra: 0.45, bozzi: 0.5, lucido: 0.4, punta: 26, metallo: 0 },
  pelle: { passo: 0.5, ombra: 0, bozzi: 0, lucido: 0.2, punta: 16, metallo: 0 },
};
export const passoMat = (m: Mat) => DATI[m].passo;

/** Disegna i rilievi in grigio: 128 è il piano, più chiaro sporge, più scuro è scavato.
 *  Poche forme, grandi e regolari: niente graffi, trame o macchie. Metallo, stoffa, cuoio e pelle restano lisci, ci pensa la luce. */
function rilievo(m: Mat, g: CanvasRenderingContext2D) {
  const grigio = (v: number, a = 1) => { const k = Math.round(v); return `rgba(${k},${k},${k},${a})`; };
  /** disegna anche oltre i bordi, così la texture si ripete senza giunte */
  const giro = (f: () => void) => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); f(); g.restore(); } };
  const linea = (p: [number, number][], w: number, c: string) => giro(() => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); });
  g.fillStyle = grigio(128); g.fillRect(0, 0, S, S); g.lineCap = g.lineJoin = 'round';
  if (m === 'legno') {
    // quattro assi pulite di due toni, smusso chiaro, una venatura larga e morbida per asse
    for (let k = 0; k < 4; k++) {
      const y = k * 64; giro(() => { g.fillStyle = grigio([136, 118, 130, 112][k]); g.fillRect(0, y, S, 64); g.fillStyle = grigio(172); g.fillRect(0, y + 4, S, 6); g.fillStyle = grigio(96); g.fillRect(0, y + 57, S, 4); g.fillStyle = grigio(34); g.fillRect(0, y + 60, S, 6); });
      const c = 50 + k * 53, p = (d: number): [number, number][] => Array.from({ length: 12 }, (_, i) => { const u = i / 11; return [c - 52 + u * 104, y + 34 + d * (6 + 7 * Math.sin(u * Math.PI))]; });
      linea(p(-1), 3.5, grigio(92)); linea(p(1), 3.5, grigio(92));
    }
  } else if (m === 'tela') { linea([[0, 128], [S, 128]], 6, grigio(84)); linea([[0, 135], [S, 135]], 4, grigio(176)); }
  else if (m === 'pietra') {
    // grandi facce scalpellate, piatte, con lo spigolo illuminato
    const P: [number, number][] = [[40, 36], [150, 22], [222, 92], [104, 112], [26, 150], [176, 176], [92, 218]];
    const d = g.getImageData(0, 0, S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let a = 1e9, b = 1e9, n = 0; for (let i = 0; i < P.length; i++) { const dx = Math.abs(x - P[i][0]), dy = Math.abs(y - P[i][1]), q = Math.hypot(Math.min(dx, S - dx), Math.min(dy, S - dy)); if (q < a) { b = a; a = q; n = i; } else if (q < b) b = q; }
      const e = b - a, v = [134, 116, 140, 124, 144, 120, 130][n] - (e < 7 ? 52 * (1 - e / 7) : 0) + (e > 7 && e < 15 ? 22 : 0), o = (y * S + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v;
    } g.putImageData(d, 0, 0);
  } else if (m === 'pelo') {
    // ciocche grosse e ordinate, a squame allungate
    for (let y = -1; y < 5; y++) for (let x = -1; x < 3; x++) { const cx = x * 128 + (y % 2 ? 64 : 0), cy = y * 64 + 32; giro(() => { g.fillStyle = grigio((x + y) % 2 ? 140 : 122); g.beginPath(); g.moveTo(cx - 60, cy - 24); g.quadraticCurveTo(cx + 24, cy - 30, cx + 84, cy + 8); g.quadraticCurveTo(cx + 10, cy + 34, cx - 60, cy + 24); g.fill(); g.strokeStyle = grigio(70); g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 20, cy + 30); g.quadraticCurveTo(cx + 40, cy + 28, cx + 84, cy + 8); g.stroke(); }); }
  } else if (m === 'foglia') {
    linea([[0, 128], [S, 128]], 12, grigio(182)); for (let x = 0; x < S; x += 64) for (const s of [-1, 1]) linea([[x, 128], [x + 60, 128 + s * 124]], 6, grigio(86));
  } else if (m === 'corda') { for (let x = -S; x < S * 2; x += 64) { linea([[x, 0], [x + 128, S]], 14, grigio(56)); linea([[x + 26, 0], [x + 154, S]], 18, grigio(164)); } }
  else if (m === 'scaglie') {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + (y % 2) * 32, cy = y * 64; giro(() => { g.fillStyle = grigio(136); g.beginPath(); g.moveTo(cx - 33, cy - 24); g.quadraticCurveTo(cx - 30, cy + 30, cx, cy + 40); g.quadraticCurveTo(cx + 30, cy + 30, cx + 33, cy - 24); g.fill(); g.strokeStyle = grigio(60); g.lineWidth = 5; g.stroke(); }); }
  }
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
        normal = normalize(normal + (T * b.x + B * b.y) * sc * 0.6); }`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      // luce a due toni: la parte al sole è piena e uniforme, il passaggio all'ombra è breve e pulito
      #if NUM_DIR_LIGHTS > 0
        { float nl = max(dot(normal, directionalLights[0].direction), 0.0); reflectedLight.directDiffuse *= mix(1.0, smoothstep(0.03, 0.4, nl) * 0.84 / max(nl, 0.07), 0.8); }
      #endif`)
      .replace('#include <opaque_fragment>', `
      vec3 mv = uDati[int(vPez.z + 0.5)], Vv = normalize(vViewPosition); float nv = clamp(dot(Vv, normal), 0.0, 1.0), lum = clamp(dot(reflectedLight.directDiffuse, vec3(0.6)), 0.0, 1.0);
      #if NUM_DIR_LIGHTS > 0
        vec3 Lh = normalize(directionalLights[0].direction + Vv); float sp = smoothstep(0.22, 0.62, pow(max(dot(normal, Lh), 0.0), mv.y)) * mv.x * 0.8;
      #else
        float sp = 0.0;
      #endif
      // il metallo riflette un cielo inventato: chiaro sopra, scuro all'orizzonte
      vec3 Rr = reflect(-Vv, normal); float ci = smoothstep(-0.12, 0.02, Rr.y) * 0.42 + smoothstep(0.42, 0.56, Rr.y) * 0.5 + smoothstep(0.84, 0.92, Rr.y) * 0.3; outgoingLight = mix(outgoingLight, diffuseColor.rgb * (0.52 + ci) * (0.55 + 0.45 * lum), mv.z * 0.75);
      outgoingLight += sp * mix(vec3(1.0, 0.95, 0.85), diffuseColor.rgb * 1.6 + 0.25, mv.z) * (0.25 + lum);
      // i bordi: scuri sotto, accesi sopra. Stacca la figura dal terreno senza disegnarle un contorno
      float bo = pow(1.0 - nv, 3.0), su = smoothstep(-0.35, 0.65, normal.y); outgoingLight *= 1.0 - bo * (1.0 - su) * 0.6; outgoingLight += bo * su * (diffuseColor.rgb * 0.55 + vec3(0.17, 0.16, 0.14));
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.55, vPez.w);
      float gr = dot(outgoingLight, vec3(0.3, 0.55, 0.15)); outgoingLight = max(vec3(0.0), mix(vec3(gr), outgoingLight, 1.16));
      outgoingLight = mix(outgoingLight, vec3(0.30, 0.66, 0.98) * (0.4 + gr) + bo * 0.9 + sp, uGelo * 0.85);
      outgoingLight = mix(outgoingLight, vec3(0.09, 0.05, 0.06) + vec3(1.0, 0.35, 0.05) * pow(max(0.0, tes.r - 0.42), 2.0) * 9.0, uBrucia);
      outgoingLight = mix(outgoingLight, uTinta, uLampo);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'pezzi' + (vento ? 'v' : '');
  return { m, u };
}
