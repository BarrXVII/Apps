// Acqua ferma delle pozze al chiuso: colore del fondo che si intravede, riflesso della volta che
// ondeggia, creste chiare a pixel e un orlo di schiuma sottile. Non è una lastra di colore: si
// muove piano, con lo stesso orologio delle fiamme.
import * as THREE from 'three';
import { tempoFiamme } from './fiamma';

/** `uv.x` = 0 sulla riva, 1 al largo. `cielo` è il riflesso, `luce` il colore dei bagliori. */
export function materialeAcqua(cielo: string, luce: string): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: cielo, transparent: true, depthWrite: false, toneMapped: false });
  m.userData.steady = true;
  const l = new THREE.Color(luce);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTempo = tempoFiamme;
    sh.uniforms.uLuce = { value: l };
    sh.vertexShader = 'varying vec3 vPos;\nvarying float vRiva;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPos = (modelMatrix * vec4(position, 1.0)).xyz;\n  vRiva = uv.x;');
    sh.fragmentShader =
      'uniform float uTempo;\nuniform vec3 uLuce;\nvarying vec3 vPos;\nvarying float vRiva;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `{
          // tutto a gradini di un ventiquattresimo di casella: resta pixel art
          vec2 p = floor(vPos.xz * 24.0) / 24.0;
          float t = uTempo;
          float a = sin(p.x * 3.1 + t * 0.7 + sin(p.y * 2.3 - t * 0.5) * 1.4);
          float b = sin(p.y * 4.7 - t * 0.9 + sin(p.x * 2.9 + t * 0.4) * 1.7);
          float onda = a * b;
          float cresta = smoothstep(0.62, 0.8, sin(p.y * 9.0 + sin(p.x * 3.7 + t) * 2.0 - t * 1.3) * (0.6 + 0.4 * a));
          float lampo = step(0.93, onda) ;
          vec3 c = diffuse * (0.13 + 0.07 * onda);
          c = mix(c, diffuse * 0.6, cresta * 0.3);
          c += uLuce * lampo * 0.5;
          float orlo = smoothstep(0.075, 0.03, vRiva + onda * 0.02);
          c = mix(c, diffuse * 0.5, orlo * 0.5);
          diffuseColor = vec4(c, mix(0.6, 0.85, smoothstep(0.0, 0.5, vRiva)) * smoothstep(-0.02, 0.05, vRiva));
        }`,
      );
  };
  m.customProgramCacheKey = () => 'acqua-pozza';
  return m;
}
