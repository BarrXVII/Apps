// Acqua ferma delle pozze al chiuso: vicino a riva si vede il fondo, al largo è scura e profonda;
// ci si specchiano le luci vere della grotta (cristalli, torce, funghi) stirate e mosse dalle onde,
// e tutt'attorno la terra è bagnata. Si muove piano, con lo stesso orologio delle fiamme.
import * as THREE from 'three';
import { tempoFiamme } from './fiamma';

/**
 * `uv.x`: 1 al centro, 0 sulla riva, negativo sulla sponda bagnata; `uv.y`: un numero diverso per
 * pozza. `luci` è la mappa delle luci della grotta vista dall'alto (W×H caselle).
 */
export function materialeAcqua(fondo: string, cielo: string, luci: THREE.Texture | null, W: number, H: number, specchio = 1): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: fondo, transparent: true, depthWrite: false });
  m.userData.steady = true;
  const c = new THREE.Color(cielo);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = tempoFiamme;
    sh.uniforms.uCielo = { value: c };
    sh.uniforms.uLuci = { value: luci };
    sh.uniforms.uSpecchio = { value: specchio };
    sh.uniforms.uLati = { value: new THREE.Vector2(W, H) };
    sh.vertexShader = 'varying vec3 vPos;\nvarying vec2 vRiva;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPos = (modelMatrix * vec4(position, 1.0)).xyz;\n  vRiva = uv;');
    sh.fragmentShader =
      'uniform float uTempo;\nuniform vec3 uCielo;\nuniform sampler2D uLuci;\nuniform float uSpecchio;\nuniform vec2 uLati;\nvarying vec3 vPos;\nvarying vec2 vRiva;\n' +
      `float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gr(i), gr(i + vec2(1.0, 0.0)), f.x), mix(gr(i + vec2(0.0, 1.0)), gr(i + vec2(1.0, 1.0)), f.x), f.y); }
      ` +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `{
          // a gradini di un trentaduesimo di casella: resta pixel art
          vec2 p = floor(vPos.xz * 32.0) / 32.0;
          vec2 q = p + vRiva.y;
          float t = uTempo;
          // la riva vera è frastagliata: terra e ghiaia entrano nell'acqua
          float d = vRiva.x + (ru(q * 5.0) - 0.5) * 0.16 + (ru(q * 13.0) - 0.5) * 0.06;
          float prof = smoothstep(0.0, 0.5, d);
          // onde larghe e lente, due direzioni che non si ripetono
          float o1 = ru(q * vec2(1.6, 3.4) + vec2(t * 0.22, t * 0.31));
          float o2 = ru(q * vec2(2.9, 5.8) - vec2(t * 0.27, t * 0.19) + 9.0);
          float onda = o1 * 0.6 + o2 * 0.4;
          // riflesso: la luce che sta oltre la pozza, stirata verso chi guarda
          vec2 s = vec2((onda - 0.5) * 0.9, -0.7 - o2 * 1.1);
          vec3 luce = (texture2D(uLuci, (p + s) / uLati).rgb + texture2D(uLuci, (p + s * 1.9) / uLati).rgb) * 1.1;
          luce = min(luce, vec3(0.55)) * uSpecchio;
          float specchio = 0.25 + 0.75 * smoothstep(0.42, 0.7, onda);
          vec3 acqua = mix(diffuse * 0.9, diffuse * 0.28, prof) + luce * (0.1 + 0.5 * specchio) * (0.4 + 0.6 * prof);
          // un filo di cielo della volta sulle creste, spezzato
          float cresta = smoothstep(0.64, 0.7, onda) * (1.0 - smoothstep(0.7, 0.78, onda));
          acqua += uCielo * cresta * (0.05 + luce * 0.5) ;
          float dentro = smoothstep(-0.01, 0.03, d);
          // menisco: una riga sottile dove l'acqua tocca la terra, chiara solo dove c'è luce
          float men = smoothstep(0.0, 0.025, d) * (1.0 - smoothstep(0.03, 0.07, d)) * step(0.35, o1);
          acqua += uCielo * men * (0.03 + luce * 0.6);
          // sponda: terra scura e lucida che si asciuga allontanandosi
          float umido = smoothstep(-0.36, -0.02, d) * 0.62;
          vec3 terra = luce * 0.1 * step(0.6, ru(q * 19.0));
          float copre = mix(0.62, 0.94, prof);
          diffuseColor = vec4(mix(terra, acqua, dentro), mix(umido, copre, dentro));
        }`,
      );
  };
  m.customProgramCacheKey = () => 'acqua-pozza';
  return m;
}

const RUMORE = `float gr(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gr(i), gr(i + vec2(1.0, 0.0)), f.x), mix(gr(i + vec2(0.0, 1.0)), gr(i + vec2(1.0, 1.0)), f.x), f.y); }
`;

const LIQUIDI = {
  // conca piena: correnti lente che si avvolgono, cerchi dove cade qualcosa, orlo scuro e menisco
  conca: `
    vec2 p = floor(vL.xy * 34.0) / 34.0;
    float rr = length(p) / uRaggio;
    float a = atan(p.y, p.x) + rr * 1.6 - t * 0.22;
    vec2 q = vec2(cos(a), sin(a)) * rr * 3.2 + uFase;
    float n = ru(q * 1.7 + ru(q * 2.3 + t * 0.35) * 1.6) * 0.65 + ru(q * 5.1 - t * 0.4) * 0.35;
    vec3 c = diffuse * mix(0.2, 0.62, smoothstep(0.25, 0.8, n));
    c += diffuse * 0.75 * smoothstep(0.55, 0.62, n) * (1.0 - smoothstep(0.62, 0.72, n));
    c = mix(c, mix(diffuse, vec3(1.0), 0.6), smoothstep(0.76, 0.8, n) * 0.75);
    c *= 1.0 - 0.6 * smoothstep(0.72, 1.0, rr);
    c = mix(c, diffuse * 1.15, step(0.93, rr) * step(0.42, ru(q * 7.0 + t * 0.3)) * 0.55);
    diffuseColor = vec4(c * (0.35 + 0.65 * uVita), diffuseColor.a);`,
  // minestra: superficie torbida con le bolle che salgono e scoppiano, orlo più scuro
  brodo: `
    vec2 p = floor(vec2(vL.x, vL.y + vL.z) * 44.0) / 44.0;
    float rr = length(p) / uRaggio;
    float n = ru(p * 9.0 + vec2(t * 0.12, -t * 0.09)) * 0.6 + ru(p * 23.0 + t * 0.2) * 0.4;
    vec3 c = diffuse * (0.42 + 0.28 * floor(n * 5.0) / 5.0);
    vec2 g = floor(p * 13.0), h = fract(p * 13.0) - 0.5;
    float k = fract(t * (0.5 + gr(g) * 0.5) + gr(g + 3.1) * 7.0);
    float b = length(h) - 0.42 * k;
    c = mix(c, mix(diffuse, vec3(1.0), 0.45) * 0.85, step(0.62, gr(g + floor(t * (0.5 + gr(g) * 0.5) + gr(g + 3.1) * 7.0) * 0.37)) * step(abs(b), 0.1) * (1.0 - k));
    c *= 1.0 - 0.45 * smoothstep(0.75, 1.0, rr);
    diffuseColor = vec4(c, diffuseColor.a);`,
  // vasca, botte, abbeveratoio: acqua ferma e fonda, il cielo che ci dondola sopra
  vasca: `
    vec2 p = floor(vec2(vL.x, vL.y - vL.z) * 36.0) / 36.0;
    vec2 q = p * 2.3 + uFase;
    float n = ru(q + vec2(t * 0.16, sin(t * 0.5) * 0.3)) * 0.55 + ru(q * 2.7 - vec2(t * 0.2, t * 0.13)) * 0.45;
    float riga = 1.0 - smoothstep(0.0, 0.055, abs(n - 0.52));
    vec3 c = mix(diffuse * 0.16, diffuse * 0.5, smoothstep(0.3, 0.75, n));
    c = mix(c, mix(diffuse, vec3(1.0), 0.35), riga * 0.4);
    vec2 bo = min(vUvL, 1.0 - vUvL);
    c *= 0.55 + 0.45 * smoothstep(0.0, 0.12, min(bo.x, bo.y));
    diffuseColor = vec4(c, diffuseColor.a);`,
  // getto che cade: fili chiari che scorrono, più bianchi verso il basso
  getto: `
    float s = vUvL.x * 5.0 - t * 2.6;
    float n = ru(vec2(vUvL.y * 9.0 + uFase, s * 1.6)) * 0.6 + ru(vec2(vUvL.y * 21.0, s * 3.4)) * 0.4;
    vec3 c = mix(diffuse * 0.65, mix(diffuse, vec3(1.0), 0.72), smoothstep(0.42, 0.72, n + vUvL.x * 0.14));
    diffuseColor = vec4(c * (0.4 + 0.6 * uVita), diffuseColor.a * (0.45 + 0.55 * smoothstep(0.25, 0.6, n)));`,
  // velo di un portale: energia che gira verso il centro e un cuore profondo
  varco: `
    vec2 p = floor(vL.xy * 34.0) / 34.0;
    float rr = length(p) / uRaggio;
    float a = atan(p.y, p.x) / 6.2832;
    float g = a * 3.0 + rr * 1.7 - t * 0.28;
    float n = ru(vec2(sin(g * 6.2832) * 1.6 + 5.0, rr * 5.0 + t * 0.9)) * 0.6 + ru(vec2(cos(g * 6.2832) * 2.7, rr * 11.0 + t * 1.5)) * 0.4;
    float brac = smoothstep(0.46, 0.7, n);
    vec3 c = diffuse * mix(0.07, 0.5, rr * rr) + diffuse * brac * 0.9;
    c = mix(c, vec3(0.9, 1.0, 1.0), smoothstep(0.7, 0.78, n) * 0.8);
    c += diffuse * 0.8 * exp(-rr * rr * 26.0) * (0.8 + 0.2 * sin(t * 3.0));
    diffuseColor = vec4(c * (0.35 + 0.65 * uVita), diffuseColor.a * (1.0 - smoothstep(0.9 + 0.08 * ru(vec2(a * 40.0, t * 1.3)), 1.0, rr)));`,
  // letto di brace: tizzoni scuri con la cenere sopra, il rosso che respira nelle fessure
  brace: `
    vec2 p = floor(vec2(vL.x + vL.y * 0.3, vL.y - vL.z) * 34.0) / 34.0 + uFase;
    float d1 = 9.0, d2 = 9.0;
    vec2 g = floor(p * 8.0);
    float id = 0.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 o = g + vec2(float(i), float(j));
      float k = length(o + vec2(gr(o), gr(o + 17.3)) - p * 8.0);
      if (k < d1) { d2 = d1; d1 = k; id = gr(o + 5.1); } else if (k < d2) d2 = k;
    }
    float respiro = 0.55 + 0.45 * sin(t * (1.1 + id * 1.6) + id * 20.0 + ru(p * 3.0) * 4.0);
    float fess = 1.0 - smoothstep(0.05, 0.34, d2 - d1);
    vec3 c = mix(vec3(0.022, 0.008, 0.004), diffuse * 0.22, smoothstep(0.35, 1.0, id) * respiro);
    c = mix(c, mix(diffuse, vec3(1.0, 0.45, 0.06), 0.1 + 0.3 * respiro) * 0.55, fess * (0.55 + 0.45 * respiro));
    c = mix(c, vec3(0.05, 0.035, 0.028), step(0.88, id) * 0.6 * (1.0 - fess));
    diffuseColor = vec4(c * (0.35 + 0.65 * uVita), diffuseColor.a);`,
  // lava: croste scure che galleggiano e si spaccano, il bianco caldo nelle correnti
  lava: `
    vec2 p = floor(vL.xy * 32.0) / 32.0 + uFase;
    vec2 w = p + vec2(ru(p * 1.4 + t * 0.1), ru(p * 1.4 + 7.0 - t * 0.08)) * 1.1;
    float n = ru(w * 2.1 - t * 0.09) * 0.6 + ru(w * 5.3 + t * 0.13) * 0.4;
    float crosta = smoothstep(0.54, 0.62, n);
    float cald = smoothstep(0.5, 0.26, n);
    vec3 c = mix(diffuse, vec3(1.0, 0.5, 0.08), cald) * (0.95 + 0.15 * sin(t * 1.3 + n * 9.0));
    c = mix(c, vec3(0.13, 0.045, 0.03) * (0.6 + ru(p * 14.0) * 0.8), crosta * 0.92);
    c *= 1.0 - 0.45 * smoothstep(0.86, 1.0, length(vL.xy) / uRaggio);
    diffuseColor = vec4(c * 0.8, diffuseColor.a);`,
  // cascata: lamine d'acqua che si rompono in fili e schiuma scendendo
  cascata: `
    vec2 p = floor(vec2(vUvL.x * uRaggio, (1.0 - vUvL.y) * 2.6) * 34.0) / 34.0;
    float giu = 1.0 - vUvL.y;
    float cad = p.y * (1.0 - giu * 0.22) - t * 2.5;
    float lam = ru(vec2(p.x * 1.3 + 3.0, cad * 0.35));
    float fili = ru(vec2(p.x * 7.0 + lam * 2.0, cad * 0.9)) * 0.55 + ru(vec2(p.x * 17.0, cad * 1.9)) * 0.45;
    vec3 c = mix(vec3(0.03, 0.14, 0.27), diffuse * 0.62, smoothstep(0.2, 0.62, fili));
    c = mix(c, vec3(0.86, 0.94, 1.0), smoothstep(0.6, 0.7, fili + lam * 0.12 + giu * 0.05));
    float sch = smoothstep(0.76, 1.0, giu + (ru(vec2(p.x * 4.0, t * 2.2)) - 0.5) * 0.22);
    c = mix(c, vec3(0.93, 0.97, 1.0), sch * (0.55 + 0.45 * ru(vec2(p.x * 11.0, p.y * 9.0 - t * 5.0))));
    float orlo = smoothstep(0.0, 0.045, vUvL.x + (ru(vec2(cad * 1.7, 1.0)) - 0.5) * 0.05) * smoothstep(0.0, 0.045, 1.0 - vUvL.x + (ru(vec2(cad * 1.7, 8.0)) - 0.5) * 0.05);
    diffuseColor = vec4(c, diffuseColor.a * orlo * mix(0.72, 0.97, smoothstep(0.35, 0.65, fili)));`,
};

/**
 * Liquidi vivi per fontane, calderoni, altari e portali: `r` è il raggio della superficie (per la
 * cascata la larghezza). `userData.vita` va da 1 (acceso) a 0 (spento): lo muove chi anima l'oggetto.
 */
export function materialeLiquido(tipo: keyof typeof LIQUIDI, color: THREE.ColorRepresentation, r = 1, opacity = 1): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  m.userData.steady = true;
  const vita = { value: 1 }, fase = { value: ((r * 97.3) % 7) + (new THREE.Color(color).r * 31) % 5 };
  m.userData.vita = vita;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTempo: tempoFiamme, uVita: vita, uFase: fase, uRaggio: { value: r } });
    sh.vertexShader = 'varying vec3 vL;\nvarying vec2 vUvL;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vL = position;\n  vUvL = uv;');
    sh.fragmentShader = 'uniform float uTempo;\nuniform float uVita;\nuniform float uFase;\nuniform float uRaggio;\nvarying vec3 vL;\nvarying vec2 vUvL;\n' + RUMORE + sh.fragmentShader.replace('#include <map_fragment>', `{\n    float t = uTempo;${LIQUIDI[tipo]}\n  }`);
  };
  m.customProgramCacheKey = () => 'liquido-' + tipo;
  return m;
}

/** Un esemplare per ogni liquido: i programmi si preparano prima di giocare. */
export function campioniLiquidi(): THREE.Object3D[] {
  return (Object.keys(LIQUIDI) as (keyof typeof LIQUIDI)[]).map((k) => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), materialeLiquido(k, '#ffffff')));
}
