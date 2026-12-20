import * as THREE from 'three';

/**
 * Disegna la scena 3D a bassa risoluzione e la ingrandisce con pixel netti.
 * Un passaggio a schermo intero aggiunge il contorno scuro dove la profondità salta
 * (sagome dei personaggi, bordi dei muri, tetti) e riduce i colori a gradini netti.
 */
export class PixelView {
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  private rt: THREE.WebGLRenderTarget;
  private post: THREE.ShaderMaterial;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** righe di pixel che vogliamo sullo schermo, più o meno */
  targetRows: number;
  w = 1; h = 1; scale = 1;
  setDebug(v: number) { this.post.uniforms.DEBUG.value = v; }

  constructor(parent: HTMLElement, targetRows = 220) {
    this.targetRows = targetRows;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap; // ombre a bordo netto, da pixel art
    this.canvas = this.renderer.domElement;
    this.canvas.style.imageRendering = 'pixelated';
    this.canvas.style.display = 'block';
    parent.appendChild(this.canvas);

    const depth = new THREE.DepthTexture(1, 1);
    depth.type = THREE.UnsignedIntType;
    this.rt = new THREE.WebGLRenderTarget(1, 1, { depthTexture: depth, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, colorSpace: THREE.SRGBColorSpace });
    this.post = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: depth },
        texel: { value: new THREE.Vector2(1, 1) },
        near: { value: 0.1 }, far: { value: 100 },
        outline: { value: new THREE.Color('#1b1520') },
        edge: { value: 0.035 }, DEBUG: { value: 0 },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 texel;
        uniform float near; uniform float far; uniform vec3 outline; uniform float edge; uniform float DEBUG;
        varying vec2 vUv;
        float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
        void main(){
          vec4 c = texture2D(tColor, vUv);
          float d = lin(vUv);
          // il pixel è il bordo di una sagoma se un vicino è molto più lontano
          float dmax = max(max(lin(vUv + vec2(texel.x, 0.0)), lin(vUv - vec2(texel.x, 0.0))),
                           max(lin(vUv + vec2(0.0, texel.y)), lin(vUv - vec2(0.0, texel.y))));
          float e = step(edge * d + 0.06, dmax - d);
          if (d > far * 0.98) e = 0.0;
          gl_FragColor = vec4(mix(c.rgb, outline, e * 0.92), 1.0); if (DEBUG > 0.5) gl_FragColor = vec4(vec3(fract(d / 4.0)), 1.0); if (DEBUG > 1.5) gl_FragColor = vec4(vec3(e), 1.0); if (DEBUG > 2.5) gl_FragColor = vec4(vec3((dmax - d) * 0.5), 1.0);
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    quad.frustumCulled = false;
    this.quadScene.add(quad);
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  resize() {
    const cw = innerWidth, ch = innerHeight;
    this.scale = Math.max(1, Math.round(ch / this.targetRows));
    this.w = Math.ceil(cw / this.scale); this.h = Math.ceil(ch / this.scale);
    this.renderer.setSize(this.w, this.h, false);
    this.canvas.style.width = this.w * this.scale + 'px';
    this.canvas.style.height = this.h * this.scale + 'px';
    this.rt.setSize(this.w, this.h);
    (this.post.uniforms.texel.value as THREE.Vector2).set(1 / this.w, 1 / this.h);
  }

  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    if (cam.aspect !== this.w / this.h) { cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); }
    this.post.uniforms.near.value = cam.near; this.post.uniforms.far.value = cam.far;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, cam);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }
}
