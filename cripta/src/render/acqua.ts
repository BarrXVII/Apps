// Acqua ferma delle pozze al chiuso: vicino a riva si vede il fondo, al largo è scura e profonda;
// ci si specchiano le luci vere della grotta (cristalli, torce, funghi) stirate e mosse dalle onde,
// e tutt'attorno la terra è bagnata. Si muove piano, con lo stesso orologio delle fiamme.
import * as THREE from 'three';
import { tempoFiamme } from './fiamma';

/**
 * `uv.x`: 1 al centro, 0 sulla riva, negativo sulla sponda bagnata; `uv.y`: un numero diverso per
 * pozza. `luci` è la mappa delle luci della grotta vista dall'alto (W×H caselle).
 */
export function materialeAcqua(fondo: string, cielo: string, luci: THREE.Texture | null, W: number, H: number): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: fondo, transparent: true, depthWrite: false });
  m.userData.steady = true;
  const c = new THREE.Color(cielo);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = tempoFiamme;
    sh.uniforms.uCielo = { value: c };
    sh.uniforms.uLuci = { value: luci };
    sh.uniforms.uLati = { value: new THREE.Vector2(W, H) };
    sh.vertexShader = 'varying vec3 vPos;\nvarying vec2 vRiva;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPos = (modelMatrix * vec4(position, 1.0)).xyz;\n  vRiva = uv;');
    sh.fragmentShader =
      'uniform float uTempo;\nuniform vec3 uCielo;\nuniform sampler2D uLuci;\nuniform vec2 uLati;\nvarying vec3 vPos;\nvarying vec2 vRiva;\n' +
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
          luce = min(luce, vec3(0.55));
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
