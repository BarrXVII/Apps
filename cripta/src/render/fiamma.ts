// Il fuoco: lingue vere, morbide e vive, al posto dei coni. Una fiamma è un pannello che guarda
// sempre la camera (lo gira lo shader): dentro ci scorrono due lingue della texture del fuoco,
// piegate dall'aria, con il cuore chiaro alla base e la punta che si stacca, più un alone tenue.
// Un solo programma per tutte: il colore è quello del materiale, il tempo è condiviso.
import * as THREE from 'three';
import { PX, PXO, RETINO } from './grana';
import { flameTex } from './fxtex';

/** secondi di gioco: li aggiorna la vista a ogni fotogramma */
export const tempoFiamme = { value: 0 };

let geo: THREE.BufferGeometry | null = null;
/** due pannelli: l'alone (dietro) e la fiamma; `parte` dice allo shader quale dei due è */
function pannelli(): THREE.BufferGeometry {
  if (geo) return geo;
  geo = new THREE.BufferGeometry();
  const P: number[] = [], U: number[] = [], K: number[] = [];
  const q = (w: number, y0: number, y1: number, k: number) => {
    P.push(-w, y0, 0, w, y0, 0, w, y1, 0, -w, y0, 0, w, y1, 0, -w, y1, 0);
    U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (let i = 0; i < 6; i++) K.push(k);
  };
  q(0.42, -0.4, 0.44, 0);
  q(0.17, -0.15, 0.42, 1);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('parte', new THREE.Float32BufferAttribute(K, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.1, 0), 0.8);
  geo.userData.shared = true;
  return geo;
}

const VERT = `
  {
    vec4 centro = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec2 sc = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
    // in piedi, ma appena rivolta alla camera: vista dall'alto non si schiaccia
    vec3 su = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz + vec3(0.0, 0.55, 0.0));
    vec3 mv = centro.xyz + vec3(1.0, 0.0, 0.0) * position.x * sc.x * uBase + su * position.y * sc.y * uBase;
    mvPosition = vec4(mv, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    vParte = parte;
    vFase = fract(modelMatrix[3].x * 0.37 + modelMatrix[3].z * 0.71 + modelMatrix[3].y * 0.53) * 6.2832;
  }`;

const FRAG = `
  {
    vec2 u = vMapUv;
    float t = uTempo;
    if (vParte < 0.5) {
      // alone: luce che respira attorno al fuoco
      float r = length(u - 0.5) * 2.0;
      float a = pow(max(0.0, 1.0 - r), 2.2) * (0.3 + 0.05 * sin(t * 9.0 + vFase));
      diffuseColor.a *= a;
    } else {
      float y = u.y;
      float aria = sin(y * 6.0 - t * 5.5 + vFase) * 0.12 + sin(y * 13.0 - t * 9.7 + vFase * 1.7) * 0.05;
      vec2 a1 = vec2(u.x + aria * y, y * (1.0 + 0.16 * sin(t * 7.3 + vFase)));
      vec2 a2 = vec2((u.x - 0.5) * 1.5 + 0.5 - aria * 0.9 * y + 0.10 * sin(t * 4.1 + vFase * 2.0), y * 1.35 + 0.02);
      float grande = textureLod(map, clamp(a1, 0.0, 1.0), 3.2).a;
      float piccola = textureLod(map, clamp(a2, 0.0, 1.0), 2.8).a;
      // la punta si stacca in ciuffi che salgono
      float morso = 0.5 + 0.5 * sin(y * 17.0 - t * 12.0 + sin(u.x * 9.0 + vFase) * 2.0);
      grande *= mix(1.0, morso, smoothstep(0.45, 1.0, y));
      float cuore = smoothstep(0.25, 0.8, piccola) * (1.0 - smoothstep(0.35, 0.85, y));
      vec3 c = diffuseColor.rgb;
      // orlo più rosso e scuro, corpo del colore della fiamma, cuore quasi bianco
      vec3 col = mix(c * vec3(0.95, 0.42, 0.35), c * 1.25, smoothstep(0.15, 0.62, grande));
      col = mix(col, mix(c, vec3(1.0, 0.92, 0.66), 0.66) * 1.25, cuore);
      diffuseColor.rgb = col;
      diffuseColor.a *= smoothstep(0.03, 0.42, grande) * smoothstep(0.0, 0.09, y);
    }
  }`;

/** A quadretti, come gli effetti di pixelfx: si legge al centro della cella, quattro toni netti e orlo a retino. */
const FRAG_PIXEL = `
  {
    vec2 cella = quadretto(), salto = alCentro(cella);
    vec2 u = vMapUv + dFdx(vMapUv) * salto.x + dFdy(vMapUv) * salto.y;
    float t = floor(uTempo * 14.0) / 14.0, b = retino4(cella);
    if (vParte < 0.5) {
      float a = pow(max(0.0, 1.0 - length(u - 0.5) * 2.0), 1.6) * 0.55;
      if (a <= b * 0.9) discard;
      diffuseColor.a *= 0.3;
    } else {
      float y = u.y;
      float aria = sin(y * 6.0 - t * 5.5 + vFase) * 0.12 + sin(y * 13.0 - t * 9.7 + vFase * 1.7) * 0.06;
      // lingua larga in basso e appuntita, con morsi che salgono
      float largo = 0.47 * pow(max(0.0, 1.0 - y), 0.8) * smoothstep(0.0, 0.12, y + 0.05);
      float morso = 0.12 * sin(y * 15.0 - t * 13.0 + u.x * 6.0 + vFase);
      float f = 1.0 - abs(u.x - 0.5 + aria * 0.8 * y) / max(0.001, largo) + morso + 0.25 * sin(u.x * 26.0 + vFase - t * 6.0) * y;
      f -= y * 0.35;
      if (f < 0.0 || y > 0.97) discard;
      float g = f + (b - 0.5) * 0.16;
      vec3 c = diffuseColor.rgb;
      diffuseColor.rgb = g > 0.62 ? mix(c, vec3(1.0, 0.96, 0.8), 0.85) * 1.25 : g > 0.38 ? mix(c, vec3(1.0, 0.85, 0.4), 0.45) * 1.15 : g > 0.16 ? c : c * vec3(0.72, 0.4, 0.42);
    }
  }`;

/** Una fiamma alta circa mezza casella (`s` la ingrandisce, la scala resta libera per il tremolio), con l'origine poco sopra la base. */
export function creaFiamma(color: THREE.ColorRepresentation, s = 1, pixel = false): THREE.Mesh {
  const m = new THREE.MeshBasicMaterial({ map: flameTex(), color, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  m.userData.steady = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = tempoFiamme;
    sh.uniforms.uBase = { value: s };
    sh.vertexShader = 'uniform float uBase;\nattribute float parte;\nvarying float vParte;\nvarying float vFase;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition;' + VERT);
    sh.uniforms.uQuadri = { value: pixel ? 1 : 0 };
    sh.uniforms.uPx = PX;
    sh.uniforms.uPxO = PXO;
    // uno shader solo per i due aspetti: la scelta è un uniforme
    sh.fragmentShader = RETINO + 'uniform float uQuadri;\nuniform float uTempo;\nvarying float vParte;\nvarying float vFase;\n' + sh.fragmentShader.replace('#include <map_fragment>', `if (uQuadri > 0.5) ${FRAG_PIXEL} else ${FRAG}`);
  };
  m.customProgramCacheKey = () => 'fiamma';
  const f = new THREE.Mesh(pannelli(), m);
  f.renderOrder = 2;
  return f;
}
