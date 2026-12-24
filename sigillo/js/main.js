import * as THREE from 'three';
import { alt, base, creaTerra, comuni, fossi, MAXF, RUMORE } from './terra.js';
import { Oggetti, pinete, uCaldo } from './oggetti.js';
import { Fumo } from './fumo.js';
import { Mani } from './mani.js';
import { Eroe, ManoFP, icona } from './eroe.js';
import { Suono } from './suono.js';

/* ---------- valori da ritoccare ---------- */
const TIENI = 0.42;      // secondi in cui il segno va tenuto fermo prima che parta
const CARICA = 2.6;      // secondi per fondere blu e rosso
const GITTATA = 78;      // metri scavati dal Viola
const TRATTO_MIN = 0.22; // lunghezza minima della linea per tagliare
const PASSO = 5.2;

const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, R = () => Math.random() - 0.5;
const tocco = matchMedia('(pointer:coarse)').matches, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, forza = calmo ? 0.25 : 1;

/* ---------- scena ---------- */
const canvas = $('gioco'), ren = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, tocco ? 1.6 : 1.75);
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.autoClear = false;
const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 900); cam.rotation.order = 'YXZ';
const mondo = new THREE.Scene(); mondo.fog = new THREE.Fog(new THREE.Color(0.4, 0.55, 0.76), 32, 210);
const luci = s => { const sole = new THREE.DirectionalLight(0xfff0d2, 3.1); s.add(sole, sole.target, new THREE.HemisphereLight(0xa8c4ff, 0x4a6a3a, 1.75)); return sole; };
const sole = luci(mondo); sole.castShadow = true; sole.shadow.mapSize.setScalar(tocco ? 1536 : 2048); Object.assign(sole.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 140 }); sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.05;
const terra = creaTerra(mondo, tocco ? 24000 : 46000); pinete(mondo, 900);
const suono = new Suono(), fumo = new Fumo(mondo), ogg = new Oggetti(mondo, fumo, suono, tocco ? 130 : 260), mani = new Mani(), eroe = new Eroe();
mondo.add(eroe.g);
let trauma = 0; const scuoti = x => { trauma = Math.min(1, trauma + x * forza); }; ogg.colpo = scuoti;

// sovrapposizioni attaccate alla vista: mano, scia, stella
const davanti = new THREE.Scene(), mano = new ManoFP(); davanti.add(mano.o);
const tela = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
const alone = tela(128, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
const stellaT = tela(256, (x, n) => { const c = n / 2; x.translate(c, c); for (const [a, l, w] of [[0.5, 1, 1], [2.07, 0.8, 1], [1.2, 0.45, 0.7], [2.8, 0.4, 0.7]]) { x.save(); x.rotate(a); x.scale(l, 0.022 * w); const g = x.createRadialGradient(0, 0, 0, 0, 0, c); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, c, 0, 7); x.fill(); x.restore(); } });
const luceM = (map, c, o) => new THREE.SpriteMaterial({ map, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, ...o });
const stella = new THREE.Sprite(luceM(stellaT, new THREE.Color(2.2, 1.5, 0.7), { depthTest: false })), bagliore = new THREE.Sprite(luceM(alone, new THREE.Color(1.2, 0.7, 0.25), { depthTest: false })); davanti.add(stella, bagliore);
const NS = 220, sciaG = new THREE.BufferGeometry(); sciaG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NS * 6), 3)); sciaG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(NS * 4), 2));
{ const ix = []; for (let i = 0; i < NS - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); sciaG.setIndex(ix); }
const sciaM = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...comuni, uA: { value: 1 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uT,uA;void main(){float y=abs(vU.y);float f=.85+.15*sin(vU.x*30.-uT*16.);float c=smoothstep(.34,.12,y);float g=pow(1.-y,2.4);gl_FragColor=vec4((vec3(1.7,1.6,1.4)*c+vec3(1.5,.75,.2)*g*f)*uA,1.);}' });
const scia = new THREE.Mesh(sciaG, sciaM); scia.frustumCulled = false; scia.renderOrder = -1; davanti.add(scia);

// il grande quadrante di luce che accompagna il taglio
const quadT = tela(1024, (x, n) => {
  x.translate(n / 2, n / 2); x.strokeStyle = x.fillStyle = '#fff'; const c = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  c(500, 5); c(484, 2); c(400, 4); c(330, 2); c(318, 5); c(210, 2); c(196, 3);
  for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); x.fillRect(-(i % 5 ? 1 : 3), -484, i % 5 ? 2 : 6, i % 5 ? 18 : 38); x.restore(); }
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.translate(0, -365); x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); const s = i * 7 + 3; for (let k = 0; k < 4; k++) { const a = Math.sin(s * (k + 1) * 1.7) * 20, b = Math.cos(s * (k + 2) * 2.3) * 22; k % 3 ? x.lineTo(a, b) : x.moveTo(a, b); } x.moveTo(0, -24); x.lineTo(0, 24); x.stroke(); x.restore(); }
  x.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + 0.5; x.beginPath(); x.moveTo(Math.sin(a) * 210, Math.cos(a) * 210); x.quadraticCurveTo(Math.sin(a) * 270, Math.cos(a) * 270, Math.sin(b) * 318, Math.cos(b) * 318); x.stroke(); }
});
const quad = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: quadT, color: new THREE.Color(1.9, 1.5, 0.65), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 6; mondo.add(m); return m; });

/* sfere del Viola */
function sfera(a, b) {
  const g = new THREE.Group(), u = { uT: comuni.uT, uA: { value: new THREE.Color(...a) }, uB: { value: new THREE.Color(...b) } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, vertexShader: 'varying vec3 vN,vP,vO;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 vN,vP,vO;uniform float uT;uniform vec3 uA,uB;${RUMORE}
    void main(){float f=1.-abs(dot(normalize(vN),normalize(-vP)));vec2 p=vO.xy*1.7+vO.z*.9;float t=uT*.55;vec2 q=vec2(fbm(p+t),fbm(p.yx-t+5.));float n=fbm(p*1.6+q*2.4);
    float v=1.-smoothstep(0.,.075,abs(n-.47));float w=1.-smoothstep(0.,.05,abs(fbm(p*2.6-q*2.)-.45));
    vec3 c=uA*(.3+n*.8)+uB*(v*1.5+w*.6)+uB*pow(f,3.)*2.4;c=mix(c,uB*2.2,smoothstep(.86,.96,f));gl_FragColor=vec4(c,.96);}`,
  }));
  const l = new THREE.Sprite(luceM(alone, new THREE.Color(...a).multiplyScalar(1.5))); l.scale.setScalar(5.2); g.add(m, l); g.visible = false; g.renderOrder = 4; mondo.add(g); g.luce = l; return g;
}
const blu = sfera([0.05, 0.3, 1.1], [0.4, 0.95, 1.6]), rossa = sfera([1, 0.12, 0.03], [1.6, 0.6, 0.2]), viola = sfera([0.34, 0.03, 0.8], [1.25, 0.35, 1.6]);
const plasma = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: comuni.uT, uA: { value: 1 } }, vertexShader: 'varying vec2 vU;varying vec3 vN,vP;void main(){vU=vec2(position.x*.35+position.y*.3,position.z*.5+.5);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec2 vU;varying vec3 vN,vP;uniform float uT,uA;${RUMORE} void main(){float n=fbm(vec2(vU.x*9.,vU.y*7.+uT*7.));float f=abs(dot(normalize(vN),normalize(-vP)));vec3 c=mix(vec3(.95,.25,1.3),vec3(1.7,1.05,1.8),n*1.3);gl_FragColor=vec4(c,uA*smoothstep(.0,.55,f)*(.55+n));}` })); plasma.visible = false; plasma.renderOrder = 3; mondo.add(plasma);

/* ---------- il Vuoto ---------- */
const vuoto = new THREE.Scene(); { const l = new THREE.DirectionalLight(0xdfe6ff, 2.2); l.position.set(3, 6, -8); vuoto.add(l, new THREE.HemisphereLight(0x8fa0ff, 0x10101c, 0.9)); }
const VS = 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const buco = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { uT: comuni.uT, uK: { value: 1 } }, vertexShader: VS,
  fragmentShader: `varying vec3 vD;uniform float uT,uK;${RUMORE}
  void main(){vec3 d=normalize(vD);vec3 F=normalize(vec3(0.,.3,-1.)),X=vec3(1,0,0),Y=cross(X,F);
  float n=fbm(d.xy*3.+d.z*2.+uT*.02),n2=fbm(d.yx*6.-d.z*3.);
  vec3 c=mix(vec3(.004,.005,.018),vec3(.02,.027,.085),smoothstep(.35,.8,n))+vec3(.04,.05,.12)*smoothstep(.55,.85,n*n2*2.4);
  c+=step(.9972,h21(floor(d.xy*170.)+floor(d.z*90.)))*vec3(.8,.9,1.);
  float w=dot(d,F);if(w>0.){vec2 q=vec2(dot(d,X),-dot(d,Y))/w/uK;float r=length(q),a=atan(q.y,q.x);
   float anelli=.5+.5*sin(r*150.);
   float est=smoothstep(1.02,.99,r)*smoothstep(.55,.62,r);c+=est*(vec3(.02,.045,.12)*(.55+.45*anelli)+vec3(.3,.42,.8)*smoothstep(.965,.99,r)*.8);
   float caldo=.55+.45*cos(a-.35);
   c+=vec3(1.5,1.02,.62)*caldo*exp(-abs(r-.585)*17.)*1.15;c+=vec3(1.2,1.15,1.1)*smoothstep(.012,.0,abs(r-.555));
   float s=a+log(max(r,.01))*2.4+uT*.3;vec2 z=vec2(cos(s),sin(s));float t=fbm(z*3.4+r*2.)*.6+fbm(z*9.+r*5.+7.)*.55;
   float disco=smoothstep(.55,.535,r)*smoothstep(.27,.3,r);c=mix(c,mix(vec3(.05,.05,.085),vec3(.8,.81,.92),pow(t,1.7)*1.35),disco);
   c=mix(c,vec3(0.),smoothstep(.292,.285,r));c+=vec3(1.5,1.5,1.7)*smoothstep(.014,.0,abs(r-.293))+vec3(.4,.45,.65)*exp(-abs(r-.293)*50.);
  }gl_FragColor=vec4(c,1.);}`,
})); buco.frustumCulled = false; vuoto.add(buco);
const latte = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xa9acbc }), 150); latte.frustumCulled = false; vuoto.add(latte);
const gocce = Array.from({ length: 150 }, (_, i) => { const f = i % 5, s = Math.random(), a = [2.5, 0.35, 4.1, 1.7, 5.4][f] + s * 1.15; return { r: 12 + f * 1.6 + R() * 1.6 + Math.sin(s * 9) * 1.2, a, y: [8, 9, -2, 17, 3][f] + (s - 0.5) * 9 + R() * 1.3, g: (0.25 + Math.random() * 0.9) * (1.2 - s * 0.5), f: Math.random() * 6 }; });
{ const nero = new THREE.MeshLambertMaterial({ color: 0x14151f }), pie = (w, h, d, x, y, z, r = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), nero); m.position.set(x, y, z); m.rotation.y = r; return m; }, g = new THREE.Group();
  g.add(pie(9, 0.4, 5, 0, 0, 0)); for (const z of [-1.8, 1.8]) for (let i = 0; i < 5; i++) { g.add(pie(0.55, 2.2 + (i * 7 % 3) * 0.5, 0.55, -3.8 + i * 1.9, 1.4, z)); if (i % 3 < 2) g.add(pie(1.3, 0.8, 0.9, -3.4 + i * 1.9, 3.3 + (i % 2) * 0.3, z, i * 0.2)); } for (let i = 0; i < 5; i++) g.add(pie(1.4, 0.3 * (i + 1), 0.6, -5.2, 0.1 * i, -1.5 + i * 0.7));
  g.position.set(8.5, 0.4, -13); g.rotation.y = -0.35; vuoto.add(g); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + Math.random() * 0.55, 0), nero); const a = Math.random() * 6.28, r = 5 + Math.random() * 14; m.position.set(Math.cos(a) * r, 1 + Math.random() * 8, -17 + R() * 9); m.rotation.set(a, r, 0); m.userData.f = a; vuoto.add(m); } }
const rocce = vuoto.children.filter(o => o.userData.f !== undefined);

// scoppio nero d'ingresso
const soglia = new THREE.Scene(); { const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(2, 4, -6); soglia.add(l, new THREE.HemisphereLight(0xffffff, 0x888899, 1)); }
const lampo = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uT: comuni.uT, uQ: { value: 0 } }, vertexShader: 'varying vec4 vC;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);vC=gl_Position;}',
  fragmentShader: `varying vec4 vC;uniform float uT,uQ;uniform vec2 uR;${RUMORE}
  void main(){vec2 p=vC.xy/vC.w;p.x*=uR.x;p.y-=.02;float r=length(p),a=atan(p.y,p.x);float k=floor(uT*14.);
  float sp=h21(vec2(floor(a*42.),k*.0+1.))*.5+vn(vec2(a*16.,2.))*.5+vn(vec2(a*48.,7.))*.35;float R=uQ*1.9*(.55+.75*sp);
  float nero=smoothstep(0.,.02,R-r);vec3 c=vec3(.83,.83,.88)-.12*vn(vec2(a*60.,k))*smoothstep(.2,1.4,r);
  vec3 b=vec3(.012,.01,.025);float l=h21(vec2(floor(a*95.),k)),li=smoothstep(.9,.99,l)*smoothstep(.12,.9,r);b+=li*mix(vec3(1.3,.16,.34),mix(vec3(.3,.3,1.4),vec3(1.4),step(.965,l)),step(.93,l));
  b+=vec3(.9)*smoothstep(.62,.9,fbm(vec2(a*3.,r*2.-uT*2.)))*smoothstep(1.,.1,r)*.8;
  gl_FragColor=vec4(mix(c,b,nero),1.);}` })); lampo.material.uniforms.uR = { value: new THREE.Vector2(1, 1) }; lampo.frustumCulled = false; soglia.add(lampo);

/* ---------- immagine finale ---------- */
const opz = { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
const tA = new THREE.WebGLRenderTarget(4, 4, opz), tGelo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const post = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { tA: { value: tA.texture }, uAsp: { value: 1 }, uT: comuni.uT, uDuo: { value: 0 }, uLampo: { value: new THREE.Vector4(1, 0.96, 0.84, 0) }, uTinta: { value: new THREE.Vector4(1, 1, 1, 0) }, uLn: { value: new THREE.Vector4() }, uAb: { value: 0 } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vU;uniform sampler2D tA;uniform float uAsp,uT,uDuo,uAb;uniform vec4 uLampo,uTinta,uLn;${RUMORE}
  float an(float r,float R,float w){return smoothstep(w,0.,abs(r-R));}
  void main(){vec2 u=vU,d=u-.5;vec3 c=uAb>.001?vec3(texture2D(tA,u+d*uAb*.03).r,texture2D(tA,u).g,texture2D(tA,u-d*uAb*.03).b):texture2D(tA,u).rgb;
  vec3 b=max(textureLod(tA,u,3.).rgb-.95,0.)*.3+max(textureLod(tA,u,4.5).rgb-.8,0.)*.4+max(textureLod(tA,u,6.).rgb-.7,0.)*.35;c+=min(b,vec3(1.6));
  float l=dot(c,vec3(.3,.55,.15));c=mix(c,(c*.45+l*.35)*uTinta.rgb,uTinta.a);
  c*=1.12;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(vec3(dot(c,vec3(.33))),c,1.1);
  if(uDuo>.001){vec2 p=(vU*2.-1.)*vec2(uAsp,1.);float n=fbm(p*9.);float k=step(.52,dot(c,vec3(.33,.5,.17))+(n-.5)*.5);vec3 G=vec3(.95,.8,.46),P=vec3(.23,.15,.47);vec3 q=mix(P,G,k);
   vec2 a=uLn.xy*vec2(uAsp,1.),e=uLn.zw*vec2(uAsp,1.),m=mix(a,e,.62);float r=length(p-m),t=atan(p.y-m.y,p.x-m.x)+uT*.4;float o=an(r,.86,.012)+an(r,.8,.006)+an(r,.62,.01)+an(r,.45,.006)+step(.82,r)*step(r,.85)*step(.8,fract(t*9.55));q=mix(q,mix(G,P,k),clamp(o,0.,1.));
   vec2 s=e-a;float h=abs((p.x-a.x)*s.y-(p.y-a.y)*s.x)/max(length(s),.01);q=mix(q,vec3(1.,.99,.95),exp(-h*26.));q=mix(q,vec3(1.),smoothstep(.02,.008,h));c=mix(c,q,uDuo);}
  c=mix(c,uLampo.rgb,uLampo.a);c*=1.-dot(d,d)*.42;gl_FragColor=vec4(c,1.);}`,
});
const pieno = new THREE.Scene(), camP = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); m.frustumCulled = false; pieno.add(m); }
const P = post.uniforms;

/* ---------- vetri ---------- */
const vetri = new THREE.Scene(), camV = new THREE.PerspectiveCamera(60, 1, 0.1, 50); camV.position.z = 1 / Math.tan(Math.PI / 6); let schegge = [];
const matV = new THREE.MeshBasicMaterial({ map: tGelo.texture, side: THREE.DoubleSide, fog: false }), matB = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.85, 2.3), side: THREE.DoubleSide, transparent: true });
function rompi() {
  pulisciVetri(); const A = cam.aspect, S = Array.from({ length: 54 }, () => { const r = Math.pow(Math.random(), 0.7) * 1.25, a = Math.random() * 6.283; return [clamp(Math.cos(a) * r, -1, 1) * A, clamp(Math.sin(a) * r, -1, 1)]; });
  for (const s of S) {
    let q = [[-A, -1], [A, -1], [A, 1], [-A, 1]];
    for (const o of S) if (o !== s) { const nx = o[0] - s[0], ny = o[1] - s[1], w = (o[0] ** 2 + o[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2, f = p => p[0] * nx + p[1] * ny - w, n = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], fa = f(a), fb = f(b); if (fa <= 0) n.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); n.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); q = n; }
    if (q.length < 3) continue; const c = [q.reduce((a, b) => a + b[0], 0) / q.length, q.reduce((a, b) => a + b[1], 0) / q.length], fai = (k, z) => { const p = [], uv = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length]; for (const v of [c, a, b]) { const x = (v[0] - c[0]) * k, y = (v[1] - c[1]) * k; p.push(x, y, z); uv.push((x + c[0]) / A / 2 + 0.5, (y + c[1]) / 2 + 0.5); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
    const m = new THREE.Group(), g = Math.max(...q.map(a => Math.hypot(a[0] - c[0], a[1] - c[1]))); m.add(new THREE.Mesh(fai(1, 0), matV), new THREE.Mesh(fai(1, -0.002), matB)); m.position.set(c[0], c[1], 0); m.children[0].userData.k = Math.max(0.8, 1 - 0.011 / g); vetri.add(m);
    const d = Math.hypot(...c); schegge.push({ m, d, v: V(c[0] * 0.9 + R(), c[1] * 0.7 + 0.4 + R() * 0.6, 0.5 + Math.random() * 1.3), w: V(R(), R(), R()).multiplyScalar(6), a: d * 0.28 + Math.random() * 0.15 });
  }
}
function pulisciVetri() { for (const s of schegge) { vetri.remove(s.m); s.m.children.forEach(o => o.geometry.dispose()); } schegge = []; }

/* ---------- stato ---------- */
const io = { x: 1.5, z: 13, yaw: 0, tp: 0, vuole: 0, vel: 0 }, leva = { x: 0, y: 0 }, tasti = {};
let modo = 'libero', t = 0, tieni = 0, tenuto = null, passato = null, linea = null, ronzio = null, pausa = 0, fine = null, bottone = { viola: false }, ultimoTaglio = -9, scena = mondo, domYaw = 0, orario = 0, giocando = false, fossoN = 0;
const riempi = new Array(MAXF).fill(0), stato = { tagli: 0, crolli: 0 }, tp = {};
const avanti = () => V(-Math.sin(io.yaw), 0, -Math.cos(io.yaw)), destra = () => V(Math.cos(io.yaw), 0, -Math.sin(io.yaw));
const verso = p => V(p.x, p.y, 0.5).unproject(cam).sub(cam.position).normalize();
let msg = ''; const dici = s => { if (s !== msg) { msg = s; $('dritta').textContent = s; } };

/* --- Taglio --- */
function inizia() { linea = { p: [{ ...mani.punto }], w: [0], via: 0 }; ronzio = suono.tenuto([220, 330, 441], 'triangle'); }
function traccia(dt) {
  const p = linea.p, u = p[p.length - 1], a = mani.punto, d = Math.hypot((a.x - u.x) * cam.aspect, a.y - u.y);
  if (d > 0.012) { p.push({ x: a.x, y: a.y }); if (p.length > NS) p.splice(1, 1); }
  ronzio.vol(0.12 + Math.min(0.2, d * 3), 1 + d * 3 + p.length * 0.003);
  const w = verso(a), o = cam.position.clone().addScaledVector(w, 7).add(V(0, -0.5, 0));
  if (Math.random() < dt * 34) fumo.nasci(o.x + R() * 0.7, o.y + R() * 0.7, o.z + R() * 0.7, V(R() * 0.5, -0.25 + R() * 0.4, R() * 0.5), [1, 0.95, 0.85], 2.3, 0.4, 1.9, 1, 0.3, 0.05, 0.6);
  if (Math.random() < dt * 40) fumo.scintille(cam.position.clone().addScaledVector(w, 1.6), 1, 0.8, [1.6, 1, 0.4], 0.035);
}
function rilascia() {
  ronzio?.ferma(); ronzio = null; const p = linea.p, a = p[0]; let b = p[p.length - 1], m = 0;
  for (const q of p) { const d = Math.hypot((q.x - a.x) * cam.aspect, q.y - a.y); if (d > m) { m = d; b = q; } }
  if (m < TRATTO_MIN) { linea = null; dici('Linea troppo corta: tieni il pizzico e allungala'); return; }
  const da = verso(a), db = verso(b), n = da.clone().cross(db).normalize(); if (n.y < 0) n.negate();
  P.uLn.value.set(a.x, a.y, b.x, b.y); P.uDuo.value = calmo ? 0 : 1; linea.via = 0.001; ultimoTaglio = orario;
  modo = 'taglio'; t = 0; pausa = 0.17; suono.fendente(); scuoti(0.75); uCaldo.value = 2.6;
  const q = ogg.fendi(cam.position, da, db); stato.tagli += q;
  // quadrante sul piano del taglio, appena inclinato perché si veda
  const c = da.clone().add(db).normalize(); quad.forEach((o, i) => { o.visible = true; o.position.copy(cam.position).addScaledVector(c, 11).addScaledVector(n, 0.75 + i * 0.35); o.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().addScaledVector(c, -0.16).normalize()); o.userData.q = o.quaternion.clone(); });
  for (let i = 0; i < 46; i++) { const w = verso({ x: a.x + (b.x - a.x) * i / 45, y: a.y + (b.y - a.y) * i / 45 }), o = cam.position.clone().addScaledVector(w, 6 + Math.random() * 12); fumo.scintille(o, 3, 3.5, [2, 1.6, 0.8], 0.15); if (i % 3 === 0) fumo.nasci(o.x, o.y, o.z, V(R() * 5, R(), R() * 5), [0.95, 0.92, 0.82], 1.7, 1.5, 5, 0, 0.4, 0, 1.5); }
  dici(q ? (q === 1 ? 'Tagliato!' : `Tagliati ${q} in un colpo!`) : 'Hai tagliato l’aria: mira a case, torri e alberi');
}

/* --- Viola --- */
function carica() { if (modo !== 'libero') return; modo = 'viola'; t = 0; fine = null; tp.fuso = 0; io.vuole = 1; eroe.posa = 'alza'; eroe.spada.visible = true; suono.sfera(520); suono.sfera(300); ronzio = suono.tenuto([55, 82.6, 110], 'sawtooth'); dici(bottone.viola ? 'Tieni premuto: blu e rosso si fondono…' : 'Tieni la mano aperta: blu e rosso si fondono…'); }
function lancia() { if (modo !== 'viola' || fine !== null) return; if (t < CARICA) { tp.presto = true; return; } fine = 0; tp.o = viola.position.clone(); tp.boom = false; ronzio?.ferma(); ronzio = null; eroe.posa = 'lancia'; suono.lancio(); dici(''); }
function passoViola(dt) {
  const f = avanti(), d = destra(), y = base(io.x, io.z), punta = V(io.x, y + 3.35, io.z).addScaledVector(d, 0.35).addScaledVector(f, 0.55), k = ss(0, 0.7, t);
  P.uTinta.value.set(0.95, 0.62, 1.35, (fine === null ? ss(0.3, CARICA, t) * 0.8 : 0.8 * (1 - ss(1.6, 3.2, fine))));
  if (fine === null) {
    ronzio?.vol(0.1 + 0.18 * ss(0, CARICA, t), 1 + ss(0, CARICA, t) * 0.7);
    if (t < CARICA - 0.35) {
      const v = ss(1, CARICA - 0.35, t), a = t * 1.1 + v * v * 13, r = 0.95 * (1 - v * 0.93);
      [[blu, 1], [rossa, -1]].forEach(([o, s]) => { o.visible = true; o.position.copy(punta).addScaledVector(d, Math.cos(a) * r * s).add(V(0, Math.sin(a) * r * s * 0.55, 0)).addScaledVector(f, Math.sin(a) * r * s * 0.6); o.scale.setScalar(0.2 * k * (1 + Math.sin(t * 9) * 0.05)); if (Math.random() < 0.5) fumo.scintille(o.position, 1, 0.9, s > 0 ? [0.3, 0.9, 1.8] : [1.8, 0.5, 0.15], 0.07); });
      viola.visible = false;
    } else {
      if (!tp.fuso) { tp.fuso = 1; blu.visible = rossa.visible = false; viola.visible = true; suono.fusione(); scuoti(0.45); fumo.scintille(punta, 90, 6, [1.6, 0.8, 2], 0.13); dici(bottone.viola ? 'Pronto! Lascia per lanciarlo' : 'Pronto! Chiudi il pugno per lanciarlo'); }
      const c = t - CARICA + 0.35, e = 1 - Math.exp(-c * 5) * Math.cos(c * 13); viola.position.copy(punta); viola.scale.setScalar((0.5 + 0.22 * ss(0, 4, c)) * e * (1 + Math.sin(t * 6) * 0.025));
      if (Math.random() < 0.7) { const a = Math.random() * 6.28, q = V(Math.cos(a), R() * 2, Math.sin(a)).multiplyScalar(1.7), o = punta.clone().add(q); fumo.nasci(o.x, o.y, o.z, q.multiplyScalar(-1.7), [1.3, 0.5, 1.8], 0.55, 0.09, 0.02, 1, 1, 0, 0); }
      scuoti(dt * 0.5); if (tp.presto && t > CARICA + 0.25) { tp.presto = false; lancia(); }
    }
    if (mani.attiva && !bottone.viola && !mani.finto && mani.persa > 5000 && t > 5) { fine = 99; ronzio?.ferma(); ronzio = null; fumo.scintille(viola.position, 50, 3, [1.2, 0.5, 1.7]); }
    return;
  }
  fine += dt; const s = fine, r = 0.72 + 2.9 * ss(0.05, 0.5, s) + 0.7 * ss(0.5, 1.8, s), av = s < 0.42 ? 0 : Math.min(GITTATA, 4 + Math.pow(s - 0.42, 1.35) * 46), i = tp.i;
  const g = V(io.x, 0, io.z).addScaledVector(f, 5.5 + av); g.y = base(g.x, g.z) + r * 0.62;
  viola.position.lerpVectors(tp.o, g, ss(0, 0.42, s)); viola.scale.setScalar(r * (av >= GITTATA ? Math.max(0.001, 1 - (s - tp.arr) * 2.2) : 1));
  if (s > 0.42 && !tp.boom) {
    tp.boom = true; const j = tp.i = fossoN++ % MAXF, o = V(io.x, 0, io.z).addScaledVector(f, 2.4); fossi.uTr.value[j].set(o.x, o.z, io.yaw + Math.PI, 5); fossi.uTd.value[j] = 0; riempi[j] = 0; scuoti(1); P.uLampo.value.set(1, 0.72, 1, 0.75 * forza); pausa = 0.09; tp.arr = 0;
  }
  if (tp.boom) {
    const j = tp.i, q = fossi.uTr.value[j]; if (av < GITTATA) { q.w = Math.max(5, av + 3.5); stato.crolli += ogg.travolgi(g, r); scuoti(dt * 2.6); } else if (!tp.arr) { tp.arr = s; scuoti(0.7); fumo.scintille(g, 160, 26, [1.6, 0.6, 2], 0.8); for (let k = 0; k < 20; k++) fumo.nasci(g.x + R() * 9, g.y + R() * 5, g.z + R() * 9, V(R() * 12, Math.random() * 8, R() * 12), [0.85, 0.6, 1], 2.6, 4, 12, 0, 0.8, 0, 1); }
    fossi.uTd.value[j] = 2.9 * ss(0.42, 0.8, s); riempi[j] = ss(1.3, 3.4, s);
    const L = Math.max(0.1, Math.min(av, GITTATA)), z = V(io.x, 0, io.z).addScaledVector(f, 4.5 + L / 2); plasma.visible = s < 2.7; plasma.position.set(z.x, base(z.x, z.z) - 0.3, z.z); plasma.rotation.y = io.yaw; const w = 1 - ss(1.3, 2.7, s); plasma.scale.set(4.3 * (0.5 + w * 0.5), 3.1 * w + 0.01, L / 2 + 1); plasma.material.uniforms.uA.value = w;
    if (s < 2.5) for (let k = 0; k < 5; k++) { const l = Math.random() * av, m = Math.random() < 0.5 ? -1 : 1, o = V(io.x, 0, io.z).addScaledVector(f, 5 + l).addScaledVector(d, m * 4.4); fumo.nasci(o.x, base(o.x, o.z) + 0.6, o.z, d.clone().multiplyScalar(m * (3 + Math.random() * 5)).add(V(0, 1 + Math.random() * 2, 0)), [0.74, 0.62, 0.9], 1.6 + Math.random() * 1.6, 1.8, 7, 0, 0.6, -0.2, 1.2); if (k < 2) fumo.nasci(o.x - d.x * m * 3, base(o.x, o.z) + 0.4, o.z - d.z * m * 3, V(R() * 2, 3 + Math.random() * 5, R() * 2), [1.5, 0.6, 1.9], 1.1, 0.28, 0.03, 1, 1, 5, 0.6); if (k === 0) fumo.nasci(o.x, base(o.x, o.z) + 0.3, o.z, d.clone().multiplyScalar(m * 4).add(V(0, 5 + Math.random() * 4, 0)), [0.3, 0.17, 0.08], 1.3, 0.35, 0.25, 0, 1.6, 13, 0.2); }
  }
  if (s > 1.5) eroe.posa = 'alza';
  if (s > 4.2 || s >= 99) { viola.visible = blu.visible = rossa.visible = plasma.visible = false; P.uTinta.value.w = 0; if (s < 99) riempi[tp.i] = 1; modo = 'libero'; fine = null; io.vuole = 0; eroe.posa = 'fermo'; eroe.spada.visible = false; dici('Il fiume è tuo. Prova un altro segno'); }
}

/* --- Vuoto --- */
function entra() { if (modo !== 'libero') return; modo = 'entra'; t = 0; tp.s = 0; eroe.posa = 'vuoto'; eroe.spada.visible = false; suono.entra(); dici(''); domYaw = 0; }
function esci() { if (modo !== 'vuoto') return; modo = 'esce'; t = 0; tp.s = 0; eroe.posa = 'vuoto'; suono.crepa(); dici(''); }
function cambiaScena(s) { scena = s; (s === mondo ? mondo : s).add(eroe.g); }
function passoVuoto() {
  if (modo === 'entra') {
    if (t < 1.75) { P.uTinta.value.set(0.62, 0.7, 1.15, ss(0.25, 1.4, t) * 0.92); if (t > 0.25 && t < 1.7) scuoti(0.006); }
    else if (t < 3.3) { if (tp.s < 1) { tp.s = 1; cambiaScena(soglia); P.uTinta.value.w = 0; scuoti(0.8); } lampo.material.uniforms.uQ.value = Math.pow(ss(1.95, 2.9, t), 1.4); P.uAb.value = ss(2, 2.4, t) * 0.9; P.uLampo.value.set(0.93, 0.92, 0.88, ss(3.05, 3.3, t)); }
    else { if (tp.s < 2) { tp.s = 2; cambiaScena(vuoto); P.uAb.value = 0; scuoti(0.5); } P.uLampo.value.w = 1 - ss(3.4, 4.1, t); buco.material.uniforms.uK.value = 0.55 + 0.45 * ss(3.3, 6, t); if (t > 5.4) { modo = 'vuoto'; t = 0; eroe.posa = 'fermo'; } }
  } else if (modo === 'vuoto') dici(mani.attiva ? 'Sei nel Vuoto. Rifai le due dita per romperlo' : 'Sei nel Vuoto. Tocca di nuovo Vuoto per romperlo');
  else if (modo === 'esce' && t > 0.25) {
    if (tp.s < 1) { tp.s = 1; ren.setRenderTarget(tGelo); ren.clear(); ren.render(vuoto, cam); ren.setRenderTarget(null); rompi(); cambiaScena(mondo); tp.dietro = true; }
    const s = t - 0.25; if (s > 0.8 && tp.s < 2) { tp.s = 2; suono.vetro(); scuoti(0.8); }
    matB.opacity = 1; for (const q of schegge) { const k = clamp((s - q.a * 1.3) * 9); q.m.children[0].scale.setScalar(1 - (1 - q.m.children[0].userData.k) * k); q.m.children[1].visible = k > 0.02; const f = s - 0.8 - q.a * 0.35; if (f > 0) { const h = f * f; q.m.position.x += q.v.x * dtv; q.m.position.y += (q.v.y - f * 4.2) * dtv; q.m.position.z += q.v.z * dtv; q.m.rotation.x += q.w.x * dtv; q.m.rotation.y += q.w.y * dtv; q.m.rotation.z += q.w.z * dtv; q.m.scale.setScalar(Math.max(0.001, 1 - h * 0.16)); } }
    if (s > 3) { pulisciVetri(); modo = 'libero'; tp.dietro = false; eroe.posa = 'fermo'; io.vuole = 0; dici('Sei tornato'); }
  }
}
let dtv = 0;

/* ---------- segni della mano → poteri ---------- */
function segni(dt) {
  let s = mani.vis ? mani.segno : null;
  if (modo === 'libero') {
    if (s === 'pizzico' && !linea) inizia();
    else if (linea && !linea.via) { if (s === 'pizzico') { traccia(dt); return; } rilascia(); return; }
  }
  if (mani.finto) return;
  if (modo === 'viola' && s === 'pizzico') s = 'pugno'; // chiudere la mano, comunque venga letta, lancia
  if (s !== tenuto) { tenuto = s; tieni = 0; if (s !== 'due') passato = passato === 'due' ? null : passato; } else tieni += dt;
  const serve = s === 'palmo' ? TIENI + 0.25 : TIENI; $('mira').style.setProperty('--q', (s === 'due' && passato !== 'due' && (modo === 'libero' || modo === 'vuoto')) || (s === 'palmo' && modo === 'libero' && orario - ultimoTaglio > 1.6) ? clamp(tieni / serve) : 0);
  if (tieni < serve && s !== 'pugno') return;
  if (s === 'due' && passato !== 'due') { if (modo === 'libero') { passato = 'due'; entra(); } else if (modo === 'vuoto') { passato = 'due'; esci(); } }
  if (s === 'palmo' && modo === 'libero' && orario - ultimoTaglio > 1.6) carica();
  if (s === 'pugno' && modo === 'viola' && tieni > 0.08) lancia();
}

/* ---------- camera ---------- */
const occhio = V(0, 0, 0), pTP = V(0, 0, 0);
function inquadra(dt, dtr) {
  const f = avanti(), d = destra(), stretto = cam.aspect < 0.8; let fov = stretto ? 72 : 62;
  io.tp += (io.vuole - io.tp) * (1 - Math.exp(-dtr * 7)); if (Math.abs(io.vuole - io.tp) < 0.002) io.tp = io.vuole;
  const suolo = Math.max(alt(io.x, io.z), -1.9); io.y = io.y === undefined ? suolo : io.y + (suolo - io.y) * (1 - Math.exp(-dtr * 10));
  eroe.g.visible = scena !== mondo || io.tp > 0.3 || modo === 'entra' || modo === 'esce';
  if (scena === mondo) { eroe.g.position.set(io.x, io.y, io.z); eroe.g.rotation.y = io.yaw; } else { eroe.g.position.set(0, 0, 0); eroe.g.rotation.y = scena === vuoto ? domYaw : 0; }
  if (modo === 'entra' && t < 1.75) { // primo piano, di fronte
    const q = 1 - Math.pow(1 - ss(0, 1.5, t), 2), D = 1.02 - q * 0.12 + (stretto ? 0.35 : 0); occhio.set(io.x, io.y + 1.5, io.z).addScaledVector(f, D).addScaledVector(d, 0.22 - q * 0.1); cam.position.copy(occhio); cam.lookAt(io.x, io.y + 1.5 + q * 0.04, io.z); fov = 50;
  } else if (scena === soglia) { const q = t - 1.75; cam.position.set(0.3, 1.0, -3.3 - q * 0.9); cam.lookAt(0, 1.12, 0); fov = 58; }
  else if (scena === vuoto) { const q = modo === 'entra' ? ss(3.3, 5.6, t) : 1, D = 11 - q * 7.4, w = Math.sin(orario * 0.4) * 0.05; cam.position.set(0.75 * Math.cos(domYaw) + Math.sin(domYaw) * D, 2.1 + (1 - q) * 1.2 + w, -0.75 * Math.sin(domYaw) + Math.cos(domYaw) * D); cam.rotation.set(0.16 - (1 - q) * 0.02, domYaw, 0); }
  else {
    if (modo === 'esce') { io.tp = 1; io.vuole = 1; }
    const e = io.tp * io.tp * (3 - 2 * io.tp); occhio.set(io.x, io.y + 1.72 + Math.sin(tp.passo || 0) * 0.035 * io.vel, io.z);
    pTP.set(io.x, 0, io.z).addScaledVector(f, -(stretto ? 5.2 : 4.4)).addScaledVector(d, stretto ? 0.35 : 0.95); pTP.y = Math.max(io.y + 2.5, base(pTP.x, pTP.z) + 0.7);
    cam.position.lerpVectors(occhio, pTP, e); cam.rotation.set(-0.02 - 0.06 * e + (modo === 'esce' ? 0.14 * (1 - ss(1, 3, t)) : 0), io.yaw, 0);
    if (modo === 'viola' && fine !== null && fine < 90) fov += 12 * ss(0.3, 0.6, fine) * (1 - ss(1.4, 3, fine));
  }
  trauma = Math.max(0, trauma - dtr * 0.95); const k = trauma * trauma, o = orario * 31; cam.rotation.x += k * 0.035 * Math.sin(o * 1.7); cam.rotation.y += k * 0.035 * Math.sin(o * 2.3 + 1); cam.rotation.z += k * 0.03 * Math.sin(o * 1.3 + 2);
  if (cam.fov !== fov) { cam.fov += (fov - cam.fov) * (scena === mondo && !(modo === 'entra') ? 1 - Math.exp(-dtr * 9) : 1); cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld();
}
function cammina(dt) {
  let x = leva.x + (tasti.d || tasti.arrowright ? 1 : 0) - (tasti.a || tasti.arrowleft ? 1 : 0), y = leva.y + (tasti.w || tasti.arrowup ? 1 : 0) - (tasti.s || tasti.arrowdown ? 1 : 0);
  if (modo === 'vuoto') { domYaw -= x * dt * 1.4; io.vel = 0; return; } if (modo !== 'libero' || !giocando) { io.vel = 0; return; }
  x = clamp(x, -1, 1); y = clamp(y, -1, 1); io.yaw -= x * dt * 1.7; io.vel += (Math.abs(y) - io.vel) * (1 - Math.exp(-dt * 9)); tp.passo = (tp.passo || 0) + dt * 9 * io.vel;
  const f = avanti(); io.x += f.x * y * PASSO * dt; io.z += f.z * y * PASSO * dt;
  for (const b of ogg.blocchi) { const p = b.mesh.position; if (b.gira || p.y - b.h / 2 > io.y + 1.8 || b.h < 1.4) continue; const r = Math.min(b.largo, 4.2) * 0.85 + 0.5, dx = io.x - p.x, dz = io.z - p.z, q = Math.hypot(dx, dz); if (q < r && q > 0.01) { io.x = p.x + dx / q * r; io.z = p.z + dz / q * r; } }
  const r = Math.hypot(io.x, io.z); if (r > 52) { io.x *= 52 / r; io.z *= 52 / r; } io.z = Math.max(io.z, -50);
}

/* ---------- mano davanti alla vista ---------- */
let luceMano = 0;
function disegnaMano(dt) {
  const si = mani.vis && giocando && modo !== 'entra' && modo !== 'esce' && scena === mondo && io.tp < 0.3; mano.o.visible = stella.visible = bagliore.visible = si;
  scia.visible = !!linea;
  if (linea) {
    if (linea.via) { linea.via += dt; if (linea.via > 0.5) { linea = null; scia.visible = false; } }
    if (linea) { const p = linea.p, a = sciaG.attributes.position, u = sciaG.attributes.uv, n = p.length; for (let i = 0; i < n; i++) { const b = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)]; let tx = (c.x - b.x) * cam.aspect, ty = c.y - b.y; const l = Math.hypot(tx, ty) || 1, w = 0.052 * Math.min(1, i / 5 + 0.15) * (0.85 + 0.15 * Math.sin(i * 0.5 + orario * 9)); tx /= l; ty /= l; a.setXYZ(i * 2, p[i].x - ty * w / cam.aspect, p[i].y + tx * w, 0); a.setXYZ(i * 2 + 1, p[i].x + ty * w / cam.aspect, p[i].y - tx * w, 0); u.setXY(i * 2, i / 20, 1); u.setXY(i * 2 + 1, i / 20, -1); } a.needsUpdate = u.needsUpdate = true; sciaG.setDrawRange(0, Math.max(0, n - 1) * 6); sciaM.uniforms.uA.value = linea.via ? 1 - linea.via * 2 : 1; }
  }
  if (!si) return;
  const D = 0.5, h = Math.tan(cam.fov * Math.PI / 360) * D, w = h * cam.aspect, pz = mani.segno === 'pizzico', T = V(mani.punto.x * w, mani.punto.y * h, -D);
  luceMano += ((pz ? 1 : mani.segno === 'punta' ? 0.55 : 0.12) - luceMano) * (1 - Math.exp(-dt * 12));
  mano.aggiorna(mani.p, T, cam.aspect < 0.8 ? 1.15 : 1.35, pz, { x: w, y: h }); mano.u.uPunta.value.copy(T); mano.u.uAcc.value = luceMano * (0.9 + 0.1 * Math.sin(orario * 20));
  const s = (0.13 + 0.2 * luceMano) * (1 + 0.12 * Math.sin(orario * 13)); stella.position.copy(T).setZ(-D + 0.03); bagliore.position.copy(stella.position); stella.scale.setScalar(s); stella.material.rotation = Math.sin(orario) * 0.15; bagliore.scale.setScalar(s * 1.1); stella.material.opacity = clamp(luceMano * 1.6); bagliore.material.opacity = luceMano;
}
const camD = new THREE.PerspectiveCamera(62, 1, 0.01, 10);

/* ---------- ciclo ---------- */
function misura() { const W = innerWidth, H = innerHeight; ren.setPixelRatio(dpr); ren.setSize(W, H, false); const w = Math.round(W * dpr), h = Math.round(H * dpr); tA.setSize(w, h); tGelo.setSize(w, h); cam.aspect = camV.aspect = camD.aspect = W / H; cam.updateProjectionMatrix(); camV.updateProjectionMatrix(); fumo.m.uniforms.uH.value = h * 0.8; P.uAsp.value = W / H; lampo.material.uniforms.uR.value.set(W / H, 1); }
addEventListener('resize', misura); misura();
let prec = performance.now(), lenti = 0;
function passo(dtr, ora) {
  orario += dtr; mani.aggiorna(ora, dtr); segni(dtr);
  let dt = dtr; if (pausa > 0) { pausa -= dtr; dt = 0; } else P.uDuo.value = 0; dtv = dt;
  t += dt; comuni.uT.value += dtr; cammina(dt);
  if (modo === 'taglio') { P.uLampo.value.set(1, 0.96, 0.84, pausa > 0 ? 0 : 0.92 * forza * (1 - ss(0, 0.5, t))); quad.forEach((o, i) => { const k = 1 - Math.pow(1 - clamp(t / 1.5), 3); o.scale.setScalar(5 + k * (30 + i * 12)); o.quaternion.copy(o.userData.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (i ? -1 : 1) * t * 0.9)); o.material.opacity = 1 - ss(0.35, 1.3, t); o.visible = t < 1.3; }); if (t > 1.3) modo = 'libero'; }
  else if (modo === 'viola') { passoViola(dt); if (tp.boom || fine === null) P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dt * 2.4); }
  else if (modo !== 'libero') passoVuoto();
  else P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dt * 2);
  uCaldo.value = Math.max(0, uCaldo.value - dt * 0.8);
  if (scena === mondo) { ogg.passo(dt); for (let i = 0; i < MAXF; i++) terra.riempi(i, riempi[i]); }
  fumo.passo(dt); eroe.passo(dt); inquadra(dt, dtr); disegnaMano(dtr);
  const c = scena === mondo ? cam.position : occhio; comuni.uC.value.set(c.x, c.z); terra.cielo.position.copy(c);
  const g = Math.round(io.x / 4) * 4, h = Math.round(io.z / 4) * 4; sole.position.set(g + 34, 52, h + 26); sole.target.position.set(g - Math.sin(io.yaw) * 14, 0, h - Math.cos(io.yaw) * 14); sole.position.add(V(-Math.sin(io.yaw) * 14, 0, -Math.cos(io.yaw) * 14));
  if (scena === vuoto) { buco.position.copy(cam.position); const M = new THREE.Matrix4(); gocce.forEach((q, i) => { const a = q.a + orario * 0.035, s = q.g * (1 + 0.12 * Math.sin(orario * 1.3 + q.f)); M.makeScale(s, s, s).setPosition(Math.cos(a) * q.r, q.y + Math.sin(orario * 0.6 + q.f) * 0.3, -Math.sin(a) * q.r - 3); latte.setMatrixAt(i, M); }); latte.instanceMatrix.needsUpdate = true; for (const o of rocce) { o.rotation.y += dt * 0.2; o.position.y += Math.sin(orario * 0.7 + o.userData.f) * dt * 0.2; } }
}
function disegna() {
  ren.setRenderTarget(tA); ren.clear(); ren.render(scena, cam);
  if (schegge.length) { ren.clearDepth(); ren.render(vetri, camV); }
  if (mano.o.visible || scia.visible) { camD.fov = cam.fov; camD.updateProjectionMatrix(); ren.clearDepth(); ren.render(davanti, camD); }
  ren.setRenderTarget(null); ren.render(pieno, camP);
}
function giro(ora) {
  const vero = (ora - prec) / 1000, dt = Math.min(0.05, vero); prec = ora; passo(dt, ora); disegna(); if (mani.attiva) mani.disegna($('specchio')); aggiornaHud();
  if (vero < 0.5) lenti = lenti * 0.97 + vero * 0.03; if (lenti > 0.032 && orario > 4 && dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.82); lenti = 0.02; terra.prato.geometry.instanceCount = terra.prato.geometry.instanceCount * 0.8 | 0; misura(); }
}

/* ---------- comandi ---------- */
for (const e of document.querySelectorAll('[data-i]')) e.innerHTML = icona(e.dataset.i);
const suona = () => suono.avvia(), punto = e => ({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }); let dito = null, stacco = 0;
canvas.addEventListener('pointerdown', e => { if (!giocando || dito !== null) return; suona(); dito = e.pointerId; try { canvas.setPointerCapture(dito); } catch {} clearTimeout(stacco); const q = punto(e); mani.finto = { ...q, segno: 'pizzico' }; if (modo === 'vuoto') mani.finto = { ...q, segno: 'punta' }; });
canvas.addEventListener('pointermove', e => { if (!giocando) return; if (dito === e.pointerId) Object.assign(mani.finto, punto(e)); else if (dito === null && e.pointerType === 'mouse' && !mani.attiva) mani.finto = { ...punto(e), segno: 'punta' }; });
const alza = e => { if (e.pointerId !== dito) return; dito = null; mani.finto.segno = 'punta'; clearTimeout(stacco); if (e.pointerType !== 'mouse' || mani.attiva) stacco = setTimeout(() => { if (dito === null) { mani.finto = null; mani.vis = false; } }, 700); };
canvas.addEventListener('pointerup', alza); canvas.addEventListener('pointercancel', alza);
const premiVuoto = () => { suona(); modo === 'vuoto' ? esci() : entra(); }, giuViola = () => { suona(); bottone.viola = true; carica(); }, suViola = () => { if (!bottone.viola) return; bottone.viola = false; lancia(); };
$('b-vuoto').onclick = premiVuoto; $('b-viola').addEventListener('pointerdown', e => { e.preventDefault(); try { e.target.setPointerCapture?.(e.pointerId); } catch {} giuViola(); }); for (const n of ['pointerup', 'pointercancel']) $('b-viola').addEventListener(n, suViola); $('b-taglio').onclick = () => dici(mani.attiva ? 'Pizzica pollice e indice, tira una linea, poi apri' : 'Trascina sullo schermo per tirare una linea');
addEventListener('keydown', e => { if (!giocando || e.repeat || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); tasti[k] = true; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (k === 'q') premiVuoto(); if (k === 'e') giuViola(); if (k === 'r') rifai(); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); tasti[k] = false; if (k === 'e') suViola(); }); addEventListener('blur', () => { for (const k in tasti) tasti[k] = false; suViola(); });
{ const l = $('leva'), p = l.firstElementChild; let id = null; const m = e => { const r = l.getBoundingClientRect(), R0 = r.width / 2; let x = (e.clientX - r.left - R0) / R0, y = (e.clientY - r.top - R0) / R0; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n; p.style.transform = `translate(${x * R0 * 0.55}px,${y * R0 * 0.55}px)`; leva.x = Math.abs(x) < 0.15 ? 0 : x; leva.y = Math.abs(y) < 0.15 ? 0 : -y; }, s = e => { if (e.pointerId !== id) return; id = null; leva.x = leva.y = 0; p.style.transform = ''; };
  l.addEventListener('pointerdown', e => { id = e.pointerId; try { l.setPointerCapture(id); } catch {} m(e); }); l.addEventListener('pointermove', e => { if (e.pointerId === id) m(e); }); l.addEventListener('pointerup', s); l.addEventListener('pointercancel', s); }
function rifai() { if (modo !== 'libero') return; ogg.ricostruisci(); for (let i = 0; i < MAXF; i++) { fossi.uTd.value[i] = 0; fossi.uTr.value[i].w = 0; riempi[i] = 0; } P.uLampo.value.set(1, 1, 1, 0.8 * forza); suono.sfera(660); dici('Mondo ricostruito'); }
$('b-rifai').onclick = () => { suona(); rifai(); }; $('b-suono').onclick = e => { suona(); suono.silenzio(!suono.muto); e.currentTarget.setAttribute('aria-pressed', suono.muto); e.currentTarget.textContent = suono.muto ? 'Audio: no' : 'Audio: sì'; };

const NOMI = { punta: 'Indice', pizzico: 'Pizzico', due: 'Due dita', palmo: 'Mano aperta', pugno: 'Pugno' }; let hud = '';
function aggiornaHud() {
  const s = mani.vis ? mani.segno : null, a = modo === 'taglio' || linea ? 'taglio' : modo === 'viola' ? 'viola' : modo === 'libero' ? '' : 'vuoto', k = [s, a, modo, mani.attiva, mani.vis].join(); if (k === hud) return; hud = k;
  for (const n of ['taglio', 'vuoto', 'viola']) $('b-' + n).classList.toggle('on', a === n); $('vedo').textContent = mani.vis ? NOMI[s] || 'Mano vista' : 'Mostra una mano';
}
function parti() { giocando = true; document.body.classList.add('gioca'); suona(); }
$('con-mani').onclick = async () => {
  suona(); const b = $('con-mani'), st = $('avviso'); b.disabled = $('con-dito').disabled = true; st.textContent = 'Permetti l’uso della webcam…';
  try { await mani.accendi(x => { st.textContent = x; }); document.body.classList.add('cam'); parti(); dici('Alza l’indice: la punta si accende'); }
  catch (e) { console.warn(e); st.textContent = e.name === 'NotAllowedError' ? 'Qui la webcam non è permessa. Apri il gioco nel browser e consentila, oppure gioca col dito.' : e.name === 'NotFoundError' ? 'Non trovo una webcam. Puoi giocare col dito.' : 'Il riconoscimento delle mani non è partito. Puoi giocare col dito.'; }
  b.disabled = $('con-dito').disabled = false;
};
$('con-dito').onclick = () => { parti(); dici('Trascina sullo schermo: tira una linea di luce e lasciala'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { suono.c?.suspend(); suViola(); } else if (giocando) suono.c?.resume(); });
addEventListener('pagehide', () => mani.spegni());
document.body.classList.add('pronto'); ren.setAnimationLoop(giro);
// Per le prove automatiche
self.prova = { io, mani, ogg, stato, fossi, avanza(s) { ren.setAnimationLoop(null); const n = Math.round(s * 30); for (let i = 0; i < n; i++) passo(1 / 30, performance.now()); disegna(); aggiornaHud(); }, get modo() { return modo; }, get t() { return t; } };
