import * as THREE from 'three';
import { PixelZombie } from './pixelchibi';

/**
 * Prova di stile: un solo zombie 3D che sembra uno sprite chibi a pixel.
 * La scena si disegna piccolissima (il personaggio è alto ~44 pixel), poi si ingrandisce
 * con pixel netti. Un passaggio finale aggiunge il contorno nero di 1 pixel intorno alla
 * sagoma e linee più scure dove una parte del corpo passa davanti a un'altra.
 */
const params = new URLSearchParams(location.search);
const PX_PER_UNIT = Number(params.get('px') || 50);   // pixel per unità: il personaggio è alto ~0.88
const ROWS = 84;                                        // righe di pixel visibili

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const canvas = renderer.domElement;
canvas.style.imageRendering = 'pixelated';
document.getElementById('stage')!.appendChild(canvas);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#18203a');
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
cam.position.set(0, 1.5, 6); cam.lookAt(0, 0.47, 0);

// pavimento appena visibile e ombra morbida sotto i piedi, come una base di luce
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: '#0f152a' }));
shadow.rotation.x = -Math.PI / 2; shadow.scale.set(1.1, 0.55, 1); shadow.position.y = 0.002;
scene.add(shadow);

const z = new PixelZombie(Number(params.get('seed') || 7));
z.root.traverse((o) => o.layers.enable(1));
scene.add(z.root);

// render target colore + profondità, e una maschera del personaggio per il contorno esterno
const depth = new THREE.DepthTexture(1, 1); depth.type = THREE.UnsignedIntType;
const rt = new THREE.WebGLRenderTarget(1, 1, { depthTexture: depth, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace });
const maskRT = new THREE.WebGLRenderTarget(1, 1, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const post = new THREE.ShaderMaterial({
  uniforms: { tC: { value: rt.texture }, tD: { value: depth }, tM: { value: maskRT.texture }, texel: { value: new THREE.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tC; uniform sampler2D tD; uniform sampler2D tM; uniform vec2 texel; varying vec2 vUv;
    float m(vec2 o){ return texture2D(tM, vUv + o * texel).r; }
    float d(vec2 o){ return texture2D(tD, vUv + o * texel).x; }
    void main(){
      vec3 c = texture2D(tC, vUv).rgb;
      float me = m(vec2(0.0));
      float nb = max(max(m(vec2(1.0, 0.0)), m(vec2(-1.0, 0.0))), max(m(vec2(0.0, 1.0)), m(vec2(0.0, -1.0))));
      if (me < 0.5 && nb > 0.5) c = vec3(0.006, 0.004, 0.008);              // contorno esterno nero
      else if (me > 0.5) {                                                   // linee interne: parte davanti a un'altra
        float dc = d(vec2(0.0));
        float dm = max(max(d(vec2(1.0, 0.0)), d(vec2(-1.0, 0.0))), max(d(vec2(0.0, 1.0)), d(vec2(0.0, -1.0))));
        if (dm - dc > 0.012) c *= vec3(0.42, 0.4, 0.5);
      }
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false,
});
const quadScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; quadScene.add(quad);
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

let W = 1, H = 1;
function resize() {
  const box = document.getElementById('stage')!;
  const cw = box.clientWidth, ch = box.clientHeight;
  const scale = Math.max(1, Math.floor(ch / ROWS));
  W = Math.max(8, Math.floor(cw / scale)); H = Math.floor(ch / scale);
  renderer.setSize(W, H, false);
  canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
  rt.setSize(W, H); maskRT.setSize(W, H);
  (post.uniforms.texel.value as THREE.Vector2).set(1 / W, 1 / H);
  const hw = W / 2 / PX_PER_UNIT, hh = H / 2 / PX_PER_UNIT;
  cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// modalità: fermo, cammina, attacca, gira (mostra tutti i lati)
let mode = params.get('mode') || 'gira';
let yaw = Number(params.get('yaw') ?? 0.6);
for (const b of document.querySelectorAll<HTMLButtonElement>('button[data-m]')) {
  b.onclick = () => { mode = b.dataset.m!; if (mode === 'attacca') z.attack(); sel(); };
}
function sel() { for (const b of document.querySelectorAll<HTMLButtonElement>('button[data-m]')) b.classList.toggle('on', b.dataset.m === mode); }
sel();

let atkTimer = 0;
function step(dt: number) {
  z.speed += ((mode === 'cammina' || mode === 'gira' ? 0.55 : 0) - z.speed) * (1 - Math.exp(-6 * dt));
  if (mode === 'gira') yaw += dt * 0.7;
  if (mode === 'cammina') yaw += (Math.PI / 2 - 0.25 - yaw) * (1 - Math.exp(-4 * dt));
  if (mode === 'attacca') { atkTimer -= dt; if (atkTimer <= 0 && !z.attacking) { z.attack(); atkTimer = 0.5; } }
  z.root.rotation.y = yaw;
  z.update(dt);
}

function render() {
  // maschera: solo il personaggio, in bianco
  cam.layers.set(1); scene.overrideMaterial = white; const bg = scene.background; scene.background = new THREE.Color('#000');
  renderer.setRenderTarget(maskRT); renderer.render(scene, cam);
  scene.overrideMaterial = null; scene.background = bg; cam.layers.set(0);
  renderer.setRenderTarget(rt); renderer.render(scene, cam);
  renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
}

const skip = Number(params.get('t') || 0);
for (let i = 0; i < skip * 60; i++) step(1 / 60);
const timer = new THREE.Timer(); timer.connect(document);
renderer.setAnimationLoop(() => {
  timer.update();
  step(Math.min(Math.max(timer.getDelta(), 0), 0.1));
  render();
});
Object.assign(window, { renderer, scene, zombie: z });
