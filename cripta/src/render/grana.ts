/**
 * LA GRANA DEGLI EFFETTI: tutti (fendenti, particelle, bagliori) si disegnano a quadretti della stessa
 * misura sullo schermo, a gradini e con lo stesso retino. Stile di pixelfx (Copyright (c) 2026 Patch, MIT).
 *
 * `PX` è una uniforme sola per tutti: la aggiorna la scena prima di ogni disegno (View: scene.onBeforeRender).
 * x = lato del quadretto in punti disegnati, y = lo stesso in frazione dell'altezza.
 * Un materiale nuovo la usa con `uniforms: { uPx: PX }`; un materiale di three con `aPixel(m)`.
 */
import * as THREE from 'three';

/** righe di quadretti a schermo */
export const RIGHE = 270;
export const PX = { value: new THREE.Vector2(4, 1 / RIGHE) };

const vista = new THREE.Vector4();
/** la risoluzione si adatta da sola: il quadretto la segue */
export function misuraPixel(r: THREE.WebGLRenderer) {
  r.getCurrentViewport(vista);
  PX.value.x = Math.max(1, Math.round(vista.w / RIGHE));
  PX.value.y = PX.value.x / vista.w;
}

/** soglia ordinata 4x4 (0..1) per una cella */
export const RETINO = /* glsl */ `
float b2(vec2 p) { return 2.0 * abs(p.x - p.y) + p.y; }
float retino4(vec2 cella) { vec2 m = mod(cella, 4.0); return (4.0 * b2(mod(m, 2.0)) + b2(floor(m / 2.0)) + 0.5) / 16.0; }`;

/** Bagliori e luci con una texture: letta al centro del quadretto e portata a cinque gradini col retino. */
export function aPixel<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPx = PX;
    sh.fragmentShader =
      'uniform vec2 uPx;\n' +
      RETINO +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 cella = floor(gl_FragCoord.xy / uPx.x), salto = (cella + 0.5) * uPx.x - gl_FragCoord.xy;
          vec4 tx = texture2D(map, vMapUv + dFdx(vMapUv) * salto.x + dFdy(vMapUv) * salto.y);
          // il velo più debole sparisce, il resto sale a gradini
          float forza = tx.a * max(tx.r, max(tx.g, tx.b));
          float gradino = floor(max(0.0, forza - 0.1) / 0.9 * 4.0 + retino4(cella) * 0.8) / 4.0;
          diffuseColor.rgb *= tx.rgb / max(0.001, max(tx.r, max(tx.g, tx.b)));
          diffuseColor.a *= gradino;
        #endif`,
      );
  };
  m.customProgramCacheKey = () => 'luce-pixel';
  return m;
}
