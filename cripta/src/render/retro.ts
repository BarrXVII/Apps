// Aspetto da console 3D anni '90: vertici agganciati a una griglia grossolana
// (i modelli "tremano" quando si muovono), texture applicate senza correzione
// prospettica (si deformano un po' avvicinandosi) e una grana sulle superfici
// senza texture, come i modelli dipinti a mano di allora.
import * as THREE from 'three';

// Le luci che non arrivano a un punto (torce spente o lontane, facce girate dall'altra parte) non
// aggiungono niente: si salta tutto il loro calcolo. Il disegno è identico, lo sforzo per pixel no:
// quasi ogni pixel del mondo pagava otto torce per vederne una o nessuna.
{
  const cerca = 'vec3 irradiance = dotNL * directLight.color;';
  const pezzi = THREE.ShaderChunk as Record<string, string>;
  const c = pezzi.lights_physical_pars_fragment;
  if (c.includes(cerca) && !c.includes('luce assente'))
    pezzi.lights_physical_pars_fragment = c.replace(cerca, `${cerca}
	#if !defined( USE_CLEARCOAT ) && !defined( USE_SHEEN )
		// luce assente
		if ( irradiance == vec3( 0.0 ) ) return;
	#endif`);
}

/** Griglia di aggancio dei vertici, in mezzi pixel di gioco: la aggiorna la pipeline. */
export const retroSnap = { value: new THREE.Vector2(160, 120) };

let grain: THREE.Texture | null = null;
/** Grana 16×16 leggermente colorata: dà alle superfici lisce un aspetto "dipinto". */
function grainTex(): THREE.Texture {
  if (grain) return grain;
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d')!;
  const img = g.createImageData(16, 16);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 256; i++) {
    const v = 0.8 + rnd() * 0.2;
    const tint = (rnd() - 0.5) * 0.04;
    img.data[i * 4] = Math.round((v + tint) * 255);
    img.data[i * 4 + 1] = Math.round(v * 255);
    img.data[i * 4 + 2] = Math.round((v - tint) * 255);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grain = new THREE.CanvasTexture(c);
  grain.magFilter = THREE.NearestFilter;
  grain.minFilter = THREE.NearestFilter;
  grain.generateMipmaps = false;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.colorSpace = THREE.SRGBColorSpace;
  return grain;
}

/**
 * Pelle morbida senza un materiale (e uno shader) in più: le normali lunghe due dicono allo shader a facce
 * piatte di sfumare quel pezzo. Così il viso resta fuso col resto del corpo e i disegni non aumentano.
 */
export function morbida(g: THREE.BufferGeometry) {
  g.userData.liscio = true;
  const N = g.attributes.normal?.array as Float32Array | undefined;
  if (!N) return;
  for (let i = 0; i < N.length; i += 3) {
    const l = 2 / (Math.sqrt(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2]) || 1);
    N[i] *= l;
    N[i + 1] *= l;
    N[i + 2] *= l;
  }
}

type Sorgente = { vertexShader: string; fragmentShader: string };
/** la parte di shader che legge le normali di `morbida` */
function sfuma(sh: Sorgente) {
  const v = '#ifdef FLAT_SHADED\nvarying vec4 vMorbida;\n#endif\n';
  sh.vertexShader = v + sh.vertexShader.replace(
    '#include <normal_vertex>',
    `#include <normal_vertex>
        #ifdef FLAT_SHADED
          vMorbida = vec4(transformedNormal, step(1.5, length(normal)));
        #endif`,
  );
  sh.fragmentShader = v + sh.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `#include <normal_fragment_begin>
        #ifdef FLAT_SHADED
          // palpebre e labbra chiuse schiacciano i triangoli: normale lunga zero, luce divisa per zero e pixel
          // bianchi che lampeggiavano sul viso. Lì si guarda verso la camera
          vec3 nFaccia = cross(fdx, fdy);
          float lFaccia = dot(nFaccia, nFaccia), lPelle = dot(vMorbida.xyz, vMorbida.xyz);
          normal = lFaccia > 1e-24 && lFaccia < 1e24 ? nFaccia * inversesqrt(lFaccia) : vec3(0.0, 0.0, 1.0);
          nonPerturbedNormal = normal;
          if (vMorbida.w > 0.5 && lPelle > 1e-6) normal = vMorbida.xyz * (inversesqrt(lPelle) * faceDirection);
        #endif`,
  );
}
/** Per chi disegna i modelli senza l'aspetto anni '90 (l'anteprima dell'equipaggiamento): solo la pelle morbida. */
export function pelleMorbida(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m || Array.isArray(m) || !m.isMeshStandardMaterial || !m.flatShading || done.has(m)) return;
    done.add(m);
    m.onBeforeCompile = sfuma;
    m.customProgramCacheKey = () => 'morbida';
  });
}

const done = new WeakSet<THREE.Material>();

function patch(m: THREE.Material) {
  if (done.has(m)) return;
  done.add(m);
  // le cose velate a doppia faccia si disegnerebbero due volte (dietro e davanti), con due shader:
  // qui sono fogli piatti o bagliori, un giro basta. Meno disegni, e metà shader da preparare all'avvio
  m.forceSinglePass = true;
  if ((m as THREE.ShaderMaterial).isShaderMaterial) return;
  // punti (neve, sabbia, spore) e linee (pioggia) non hanno le coordinate di texture dei modelli
  if ((m as THREE.PointsMaterial).isPointsMaterial || (m as THREE.LineBasicMaterial).isLineBasicMaterial) return;
  const std = m as THREE.MeshStandardMaterial;
  // superfici lisce dei modelli: aggiungi la grana (non a vetri, luci e trasparenze)
  if (std.isMeshStandardMaterial && !std.map && !std.transparent && !std.vertexColors) {
    std.map = grainTex();
    std.needsUpdate = true;
  }
  // il mondo fermo (terreno, alberi, case) non trema e non si deforma: con la camera
  // che si muove, centinaia di vertici agganciati a scatti facevano sfarfallare tutto
  if (m.userData.steady) return;
  m.onBeforeCompile = (sh) => {
    sfuma(sh);
    sh.uniforms.retroSnap = retroSnap;
    sh.vertexShader =
      'uniform vec2 retroSnap;\nvarying vec3 vAffine;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        {
          // aggancio dei vertici alla griglia dello schermo
          vec2 ndc = gl_Position.xy / gl_Position.w;
          ndc = floor(ndc * retroSnap + 0.5) / retroSnap;
          gl_Position.xy = ndc * gl_Position.w;
        }
        #ifdef USE_MAP
          vAffine = vec3(vMapUv * gl_Position.w, gl_Position.w);
        #endif`,
      );
    sh.fragmentShader =
      'varying vec3 vAffine;\n' +
      // lampade e torce vicine sbiancavano i visi: la luce forte si piega verso l'alto e il colore resta
      sh.fragmentShader.replace(
        'vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;',
        `vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        {
          float forte = max(totalDiffuse.r, max(totalDiffuse.g, totalDiffuse.b));
          float oltre = max(0.0, forte - 0.42);
          totalDiffuse *= (forte - oltre + oltre / (1.0 + oltre * 1.9)) / max(forte, 1e-4);
        }`,
      ).replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          // mappatura affine: nessuna correzione prospettica, come nel 1996
          vec4 sampledDiffuseColor = texture2D( map, vAffine.xy / vAffine.z );
          diffuseColor *= sampledDiffuseColor;
        #endif`,
      );
    // sui triangoli visti di taglio il colore dei vertici, calcolato appena fuori dal bordo, esce dai limiti
    // (negativo, enorme o non valido) e nell'immagine finale diventava un pixel bianco che lampeggia
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = dot(diffuseColor.rgb, diffuseColor.rgb) >= 0.0 ? clamp(diffuseColor.rgb, 0.0, 1.5) : vec3(0.2);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = dot(gl_FragColor.rgb, gl_FragColor.rgb) >= 0.0 ? max(gl_FragColor.rgb, 0.0) : diffuseColor.rgb * 0.5;`);
  };
  m.customProgramCacheKey = () => 'retro90';
  m.needsUpdate = true;
}

/** Applica l'aspetto anni '90 a ogni materiale nuovo della scena (costa poco: una visita per fotogramma). */
export function retroizeScene(scene: THREE.Object3D) {
  const visit = (o: THREE.Object3D) => {
    // i gruppi già sistemati e fermi (il mondo) si saltano: erano migliaia di nodi a fotogramma
    if (o.userData.retroSkip) return;
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (mat) {
      if (Array.isArray(mat)) mat.forEach(patch);
      else patch(mat);
    }
    const ch = o.children;
    for (let i = 0; i < ch.length; i++) visit(ch[i]);
  };
  visit(scene);
}
