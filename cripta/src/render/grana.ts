/**
 * LA GRANA DEGLI EFFETTI: tutti (fendenti, particelle, bagliori) si disegnano a quadretti della stessa
 * misura sullo schermo, a gradini e con lo stesso retino. Stile di pixelfx (Copyright (c) 2026 Patch, MIT).
 *
 * `PX` è una uniforme sola per tutti: la aggiorna la scena prima di ogni disegno (View: scene.onBeforeRender).
 * x = lato del quadretto in punti disegnati, y = lo stesso in frazione dell'altezza.
 * Un materiale nuovo la usa con `uniforms: { uPx: PX, uPxO: PXO }`; un materiale di three con `aPixel(m)`.
 */
import * as THREE from 'three';

/** righe di quadretti a schermo */
export const RIGHE = 270;
export const PX = { value: new THREE.Vector2(4, 1 / RIGHE) };

/** dove comincia la griglia: segue un punto fermo del terreno, così a camera in moto i quadretti non brulicano */
export const PXO = { value: new THREE.Vector2() };

const vista = new THREE.Vector4(), punto = new THREE.Vector3(), guarda = new THREE.Vector3();
/** la risoluzione si adatta da sola: il quadretto la segue */
export function misuraPixel(r: THREE.WebGLRenderer, camera: THREE.Camera) {
  r.getCurrentViewport(vista);
  const px = (PX.value.x = Math.max(1, Math.round(vista.w / RIGHE)));
  PX.value.y = px / vista.w;
  // il punto di terreno al centro dello schermo, arrotondato: resta lo stesso per molti passi
  punto.setFromMatrixPosition(camera.matrixWorld);
  camera.getWorldDirection(guarda);
  const d = guarda.y < -0.1 ? -punto.y / guarda.y : 10;
  punto.addScaledVector(guarda, d);
  punto.set(Math.round(punto.x / 6) * 6, 0, Math.round(punto.z / 6) * 6).project(camera);
  const giro = px * 4;
  const x = (punto.x * 0.5 + 0.5) * vista.z, y = (punto.y * 0.5 + 0.5) * vista.w;
  PXO.value.set(((x % giro) + giro) % giro, ((y % giro) + giro) % giro);
}

/**
 * Da mettere in testa al frammento (con `uniforms: { uPx: PX, uPxO: PXO }`): `quadretto()` dà la cella,
 * `alCentro(cella)` quanto manca al suo centro, `retino4(cella)` la soglia ordinata 4x4 (0..1).
 */
export const RETINO = /* glsl */ `
uniform vec2 uPx;
uniform vec2 uPxO;
vec2 quadretto() { return floor((gl_FragCoord.xy - uPxO) / uPx.x) + 8.0; }
vec2 alCentro(vec2 cella) { return (cella - 7.5) * uPx.x + uPxO - gl_FragCoord.xy; }
float b2(vec2 p) { return 2.0 * abs(p.x - p.y) + p.y; }
float retino4(vec2 cella) { vec2 m = mod(cella, 4.0); return (4.0 * b2(mod(m, 2.0)) + b2(floor(m / 2.0)) + 0.5) / 16.0; }`;

/** Bagliori degli effetti con una texture (le luci ferme del mondo restano morbide: fxtex.ts, `Morbido`): letta al centro del quadretto e portata a cinque gradini col retino. */
export function aPixel<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPx = PX;
    sh.uniforms.uPxO = PXO;
    sh.fragmentShader =
      RETINO +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec2 cella = quadretto(), salto = alCentro(cella);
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
