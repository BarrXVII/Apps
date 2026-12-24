import * as THREE from 'three';
import { alt, base, creaTerra, comuni, fossi, MAXF, RUMORE, fiumeZ } from './terra.js';
import { Oggetti, pinete, uCaldo } from './oggetti.js';
import { Fumo } from './fumo.js';
import { Mani } from './mani.js';
import { Eroe, icona } from './eroe.js';
import { Suono } from './suono.js';
import { Gente } from './gente.js';
import { creaPoteri, Saette } from './poteri.js';
import { Aria, Riflesso, specchio, luce, SOLE } from './luce.js';

/* ---------- valori da ritoccare ---------- */
const CONFINE = 118;     // metri di mondo dal centro
const TIENI = 0.7;       // secondi in cui il segno va tenuto fermo prima che parta
const CARICA = 2.6;      // secondi per fondere blu e rosso
const GITTATA = 78;      // metri scavati dal Viola
const TRATTO_MIN = 0.22; // lunghezza minima della linea per tagliare
const ECO = 25;          // secondi in cui l'ultima mossa può fondersi con la prossima
// corpo
const PASSO = 4.6, CORSA = 8.4;                  // velocità, m/s
const SPINTA = 13, SPINTA_ARIA = 3.5, GIRO = 13; // quanto in fretta prende velocità e si volta
const SALTO = 6.1, PESO = 15, PESO_GIU = 23;     // spinta del salto, gravità in salita e in discesa
const MEMORIA = 0.14, COYOTE = 0.11;             // salto premuto un attimo prima di toccare terra o un attimo dopo il bordo
// camera
const DIST = 4.7, DIST_MIRA = 3.3, DIST_MOSSA = 5.4, SPALLA = 0.5, SPALLA_MIRA = 0.95, RAGGIO = 0.28, SU_MIN = -1.05, SU_MAX = 0.75;

const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, R = () => Math.random() - 0.5;
const tocco = matchMedia('(pointer:coarse)').matches, calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, forza = calmo ? 0.25 : 1;

/* ---------- scena ---------- */
const canvas = $('gioco'), ren = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
let dpr = Math.min(devicePixelRatio || 1, 2);
ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.autoClear = false;
const cam = new THREE.PerspectiveCamera(62, 1, 0.05, 900); cam.rotation.order = 'YXZ';
const mondo = new THREE.Scene(); mondo.fog = new THREE.Fog(new THREE.Color(0.4, 0.55, 0.76), 45, 260);
const sole = new THREE.DirectionalLight(0xfff0d2, 3.1), volta = new THREE.HemisphereLight(0xa8c4ff, 0x4a6a3a, 1.75); mondo.add(sole, sole.target, volta); sole.castShadow = true; sole.shadow.mapSize.setScalar(2048); Object.assign(sole.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 231 }); sole.shadow.radius = 1.5; sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.05;
const terra = creaTerra(mondo, tocco ? 24000 : 46000, tocco ? 270 : 380); pinete(mondo, tocco ? 900 : 1500); Oggetti.prototype.leggero = tocco;
const suono = new Suono(), fumo = new Fumo(mondo), ogg = new Oggetti(mondo, fumo, suono, tocco ? 130 : 260), mani = new Mani(), eroe = new Eroe(), gente = new Gente(mondo, ogg, fumo, suono, tocco ? 32 : 54), saette = new Saette(mondo, cam);
mondo.add(eroe.g);
let trauma = 0; const scuoti = x => { trauma = Math.min(1, trauma + x * forza); }; ogg.colpo = scuoti;

// umori del cielo: viola, tempesta, inferno, gelo → nebbia, sole, volta, intensità
const um = new THREE.Vector4(0, 0, 0, 0), C3 = (r, g, b) => new THREE.Color(r, g, b), GIORNO = [C3(0.6, 0.6, 0.64), C3(1, 0.78, 0.5), C3(0.42, 0.56, 1), 5.4, 1.5], ALTO = [C3(0.09, 0.25, 0.6), C3(0.05, 0.02, 0.18), C3(0.05, 0.08, 0.16), C3(0.16, 0.03, 0.02), C3(0.02, 0.09, 0.18)], UMORI = [[C3(0.2, 0.06, 0.42), C3(0.72, 0.4, 1), C3(0.62, 0.28, 1), 2.1, 1.7], [C3(0.07, 0.1, 0.17), C3(0.45, 0.62, 1), C3(0.3, 0.42, 0.75), 1, 1.05], [C3(0.32, 0.075, 0.03), C3(1, 0.38, 0.13), C3(1, 0.32, 0.2), 2.7, 1.15], [C3(0.13, 0.36, 0.48), C3(0.6, 0.9, 1), C3(0.4, 0.85, 1), 1.9, 1.6]];
function cieloVivo(dt) {
  const u = comuni.uUm.value; u.lerp(um, 1 - Math.exp(-dt * 3.2)); let tot = 0; const w = [u.x, u.y, u.z, u.w]; for (let i = 0; i < 4; i++) { if (w[i] < 0.003) w[i] = 0; tot += w[i]; } const g = Math.max(0, 1 - tot), n = g + tot, q = [0, 1, 2].map(k => { const c = C3(0, 0, 0); c.r = GIORNO[k].r * g; c.g = GIORNO[k].g * g; c.b = GIORNO[k].b * g; w.forEach((x, i) => { c.r += UMORI[i][k].r * x; c.g += UMORI[i][k].g * x; c.b += UMORI[i][k].b * x; }); return c.multiplyScalar(1 / n); });
  const z = luce.uCz.value.setRGB(0, 0, 0); ALTO.forEach((c, i) => { const x = (i ? w[i - 1] : g) / n; z.r += c.r * x; z.g += c.g * x; z.b += c.b * x; }); luce.uCa.value.copy(q[0]);
  mondo.fog.color.copy(q[0]); sole.color.copy(q[1]); volta.color.copy(q[2]); const f = comuni.uFl.value; sole.intensity = (GIORNO[3] * g + w.reduce((a, x, i) => a + x * UMORI[i][3], 0)) / n + f * 3; volta.intensity = (GIORNO[4] * g + w.reduce((a, x, i) => a + x * UMORI[i][4], 0)) / n + f * 2; luce.uSc.value.copy(sole.color).multiplyScalar(sole.intensity / 5);
  aria.u.uDens.value = 0.0065 * g + (w[0] * 0.007 + w[1] * 0.011 + w[2] * 0.012 + w[3] * 0.012);
}

// sovrapposizioni attaccate alla vista: mano, scia, stella
const davanti = new THREE.Scene();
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
const opz = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
const tS = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) }), tA = new THREE.WebGLRenderTarget(4, 4, opz), aria = new Aria(sole, tocco), rifl = new Riflesso(), tGelo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
const post = new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, uniforms: { tA: { value: tA.texture }, uAsp: { value: 1 }, uT: comuni.uT, uDuo: { value: 0 }, uLampo: { value: new THREE.Vector4(1, 0.96, 0.84, 0) }, uTinta: { value: new THREE.Vector4(1, 1, 1, 0) }, uLn: { value: new THREE.Vector4() }, uAb: { value: 0 }, uBN: { value: 0 }, uTieni: { value: new THREE.Vector4(1, 0.7, 0.2, 1) }, uRiv: { value: 0 }, uLama: { value: 0 }, uNeg: { value: 0 }, uLinee: { value: 0 }, uOnda: { value: new THREE.Vector4(0, 0, 0, 0) }, uBande: { value: 0 }, uUn: { value: new THREE.Vector2(1, 1) }, uPx: { value: new THREE.Vector2(1, 1) }, uDp: { value: 1 } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vU;uniform sampler2D tA;uniform float uAsp,uT,uDuo,uAb,uBN,uRiv,uLama,uNeg,uLinee,uBande,uDp;uniform vec2 uPx,uUn;uniform vec4 uLampo,uTinta,uLn,uTieni,uOnda;${RUMORE}
  // ACES da cinema: le luci forti sbiancano piano invece di bruciarsi
  vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*(c/.6);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);return mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;}
  float an(float r,float R,float w){return smoothstep(w,0.,abs(r-R));}
  void main(){vec2 u=vU,d=u-.5;float bordo=0.;
  if(uOnda.w>.001){vec2 q=(vU*2.-1.-uOnda.xy)*vec2(uAsp,1.);float r=length(q),k=(r-uOnda.z)/.16;float w=exp(-k*k)*uOnda.w*smoothstep(.02,.3,r);u-=normalize(q+1e-5)/vec2(uAsp,1.)*-w*.11*k;bordo=w;}
  vec3 c=uAb>.001?vec3(texture2D(tA,u+d*uAb*.03).r,texture2D(tA,u).g,texture2D(tA,u-d*uAb*.03).b):textureLod(tA,u,0.).rgb;
  if(uAb<=.001){vec3 a=textureLod(tA,u+vec2(uUn.x,0.),0.).rgb,b=textureLod(tA,u-vec2(uUn.x,0.),0.).rgb,e=textureLod(tA,u+vec2(0.,uUn.y),0.).rgb,f=textureLod(tA,u-vec2(0.,uUn.y),0.).rgb;c=clamp(c+(c-(a+b+e+f)*.25)*.7,min(c,min(min(a,b),min(e,f)))*.94,max(c,max(max(a,b),max(e,f)))*1.04);} // dettagli più nitidi, senza aloni
  vec3 b=max(textureLod(tA,u,2.5).rgb-1.15,0.)*.3+max(textureLod(tA,u,4.).rgb-1.,0.)*.38+max(textureLod(tA,u,5.8).rgb-.9,0.)*.42;c+=min(b,vec3(1.6));
  float l=dot(c,vec3(.3,.55,.15));c=mix(c,(c*.45+l*.35)*uTinta.rgb,uTinta.a);
  c=aces(c*1.0);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(vec3(dot(c,vec3(.33))),c,1.1);
  if(uBN>.001){ // grigi a gradini netti, come facce low poly; resta solo il colore della magia
   float g=dot(c,vec3(.32,.52,.16));float to=smoothstep(.05,.74,g)*5.,fl=floor(to);float k=mix((fl+smoothstep(.3,.7,to-fl))/5.,to/5.,.45);vec3 cr=texture2D(tA,u).rgb;float br=smoothstep(1.25,1.9,max(cr.r,max(cr.g,cr.b)));
   vec3 n=normalize(c+.001);float sa=(max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)));float m=smoothstep(.88,.98,dot(n,normalize(uTieni.rgb)))*smoothstep(.36,.62,sa)*smoothstep(.55,.9,max(c.r,max(c.g,c.b)))*uTieni.a;
   vec3 q=mix(vec3(k),c*1.15,m);float mc=max(cr.r,max(cr.g,cr.b)),sc=(mc-min(cr.r,min(cr.g,cr.b)))/max(mc,.001);q=mix(q,mix(mix(vec3(1.),uTieni.rgb*1.15,smoothstep(.45,.7,sc)),vec3(1.),smoothstep(2.2,5.,mc)),br);float r=length((vU*2.-1.)*vec2(uAsp,1.));float den=step(uRiv,r)*step(.0001,uRiv)+step(uRiv,.0001);if(uLama>.001){vec2 a=uLn.xy*vec2(uAsp,1.),v=normalize(uLn.zw*vec2(uAsp,1.)-a),s=(vU*2.-1.)*vec2(uAsp,1.)-a;float dl=abs(dot(s,vec2(-v.y,v.x)));q=mix(q,vec3(1.),smoothstep(.03*uLama,.018*uLama,dl));q=mix(q,uTieni.rgb,smoothstep(.016*uLama,.006*uLama,dl));}
   c=mix(c,q,uBN*den);c+=vec3(1.,.85,.5)*exp(-abs(r-uRiv)*14.)*step(.001,uRiv)*.9*(1.-smoothstep(1.5,2.6,uRiv));}
  if(uNeg>.001)c=mix(c,1.-c,uNeg);
  if(uLinee>.001){vec2 q=(vU*2.-1.)*vec2(uAsp,1.);float a=atan(q.y,q.x),r=length(q),k=floor(uT*18.);float li=smoothstep(.7,.98,vn(vec2(a*34.,k*7.)))*smoothstep(.5,1.5,r+.35*h21(vec2(floor(a*30.),k)));c=mix(c,uBN>.5?mix(uTieni.rgb,vec3(1.),.35):vec3(1.),li*uLinee*.8);}
  c+=bordo*.12;
  if(uDuo>.001){vec2 p=(vU*2.-1.)*vec2(uAsp,1.);float n=fbm(p*9.);float k=smoothstep(.45,.55,dot(c,vec3(.33,.5,.17))+(n-.5)*.12);vec3 G=vec3(.95,.8,.46),P=vec3(.23,.15,.47);vec3 q=mix(P,G,k);
   vec2 a=uLn.xy*vec2(uAsp,1.),e=uLn.zw*vec2(uAsp,1.),m=mix(a,e,.62);float r=length(p-m),t=atan(p.y-m.y,p.x-m.x)+uT*.4;float o=an(r,.86,.012)+an(r,.8,.006)+an(r,.62,.01)+an(r,.45,.006)+step(.82,r)*step(r,.85)*step(.8,fract(t*9.55));q=mix(q,mix(G,P,k),clamp(o,0.,1.));
   vec2 s=e-a;float h=abs((p.x-a.x)*s.y-(p.y-a.y)*s.x)/max(length(s),.01);q=mix(q,vec3(1.,.99,.95),exp(-h*26.));q=mix(q,vec3(1.),smoothstep(.02,.008,h));c=mix(c,q,uDuo);}
  c=mix(c,uLampo.rgb,uLampo.a);c*=1.-dot(d,d)*.42;c*=step(uBande,vU.y)*step(vU.y,1.-uBande);gl_FragColor=vec4(c,1.);}`,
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
const io = { x: 1.5, z: 13, yaw: 0, su: -0.1, volto: 0, vel: 0, vx: 0, vz: 0, vy: 0, aria: false, curva: 0, terra: 0, buffer: 0, spinto: 0 }, leva = { x: 0, y: 0 }, tasti = {};
let magia = 0, ritmo = 1, mirino = null, mk = 0, mv = 0, tempoMagia = 0; const miraP = V(0, 0, 0), onde = [];
let modo = 'libero', t = 0, tieni = 0, tenuto = null, passato = null, linea = null, ronzio = null, pausa = 0, fine = null, ultimoTaglio = -9, scena = mondo, domYaw = 0, orario = 0, giocando = false, fossoN = 0;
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
  if (m < TRATTO_MIN) { linea = null; dici('Linea troppo corta: allungala'); return; }
  const da = verso(a), db = verso(b), n = da.clone().cross(db).normalize(); if (n.y < 0) n.negate();
  P.uLn.value.set(a.x, a.y, b.x, b.y); P.uDuo.value = calmo ? 0 : 1; linea.via = 0.001; ultimoTaglio = orario;
  modo = 'taglio'; t = 0; pausa = 0.17; suono.fendente(); scuoti(0.75); uCaldo.value = 3.4; tp.scatto = false; P.uTieni.value.set(1, 0.72, 0.28, 1); P.uBN.value = 1; P.uRiv.value = 0; gente.spavento(cam.position, 70); classi();
  const q = ogg.fendi(cam.position, da, db); stato.tagli += q;
  // quadrante sul piano del taglio, appena inclinato perché si veda
  const c = da.clone().add(db).normalize(); quad.forEach((o, i) => { o.visible = true; o.position.copy(cam.position).addScaledVector(c, 11).addScaledVector(n, 0.75 + i * 0.35); o.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().addScaledVector(c, -0.16).normalize()); o.userData.q = o.quaternion.clone(); });
  for (let i = 0; i < 46; i++) { const w = verso({ x: a.x + (b.x - a.x) * i / 45, y: a.y + (b.y - a.y) * i / 45 }), o = cam.position.clone().addScaledVector(w, 6 + Math.random() * 12); fumo.scintille(o, 3, 3.5, [2, 1.6, 0.8], 0.15); if (i % 3 === 0) fumo.nasci(o.x, o.y, o.z, V(R() * 5, R(), R() * 5), [0.95, 0.92, 0.82], 1.7, 1.5, 5, 0, 0.4, 0, 1.5); }
  dici(q ? (q === 1 ? 'Tagliato!' : `Tagliati ${q} in un colpo!`) : 'Hai tagliato l’aria: mira a case, torri e alberi');
}

/* --- Viola --- */
function carica() { if (modo !== 'libero') return; modo = 'viola'; t = 0; fine = null; tp.fuso = 0; tp.presto = false; um.x = 1; gente.spavento(V(io.x, 0, io.z), 26); eroe.posa = 'spada'; eroe.spada.visible = true; suono.sfera(520); suono.sfera(300); ronzio = suono.tenuto([55, 82.6, 110], 'sawtooth'); dici('Blu e rosso si fondono… intanto puoi mirare'); }
function lancia() { if (modo !== 'viola' || fine !== null) return; if (t < CARICA) { tp.presto = true; return; } fine = 0; tp.o = viola.position.clone(); tp.boom = false; ronzio?.ferma(); ronzio = null; eroe.posa = 'punta'; eroe.spada.visible = false; suono.lancio(); dici(''); }
function passoViola(dt) {
  const f = avanti(), d = destra(), y = base(io.x, io.z), punta = V(io.x, y + 3.35, io.z).addScaledVector(d, 0.35).addScaledVector(f, 0.55), k = ss(0, 0.7, t);
  P.uTinta.value.set(0.95, 0.62, 1.35, (fine === null ? ss(0.3, CARICA, t) * 0.25 : 0.25 * (1 - ss(1.6, 3.2, fine))));
  if (fine === null) {
    ronzio?.vol(0.1 + 0.18 * ss(0, CARICA, t), 1 + ss(0, CARICA, t) * 0.7);
    if (t < CARICA - 0.35) {
      const v = ss(1, CARICA - 0.35, t), a = t * 1.1 + v * v * 13, r = 0.95 * (1 - v * 0.93);
      [[blu, 1], [rossa, -1]].forEach(([o, s]) => { o.visible = true; o.position.copy(punta).addScaledVector(d, Math.cos(a) * r * s).add(V(0, Math.sin(a) * r * s * 0.55, 0)).addScaledVector(f, Math.sin(a) * r * s * 0.6); o.scale.setScalar(0.2 * k * (1 + Math.sin(t * 9) * 0.05)); if (Math.random() < 0.5) fumo.scintille(o.position, 1, 0.9, s > 0 ? [0.3, 0.9, 1.8] : [1.8, 0.5, 0.15], 0.07); });
      viola.visible = false;
    } else {
      if (!tp.fuso) { tp.fuso = 1; blu.visible = rossa.visible = false; viola.visible = true; suono.fusione(); scuoti(0.45); fumo.scintille(punta, 90, 6, [1.6, 0.8, 2], 0.13); dici(mani.attiva ? 'Pronto! Punta l’indice o tocca Lancia' : 'Pronto! Tocca Lancia'); }
      const c = t - CARICA + 0.35, e = 1 - Math.exp(-c * 5) * Math.cos(c * 13); viola.position.copy(punta); viola.scale.setScalar((0.5 + 0.22 * ss(0, 4, c)) * e * (1 + Math.sin(t * 6) * 0.025));
      if (Math.random() < 0.7) { const a = Math.random() * 6.28, q = V(Math.cos(a), R() * 2, Math.sin(a)).multiplyScalar(1.7), o = punta.clone().add(q); fumo.nasci(o.x, o.y, o.z, q.multiplyScalar(-1.7), [1.3, 0.5, 1.8], 0.55, 0.09, 0.02, 1, 1, 0, 0); }
      scuoti(dt * 0.5); if (tp.presto && t > CARICA + 0.25) { tp.presto = false; lancia(); }
    }
    if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = 1.5 + Math.random() * 9, x = io.x + Math.cos(a) * r, z = io.z + Math.sin(a) * r; fumo.nasci(x, base(x, z) + 0.1, z, V(R() * 0.3, 1 + Math.random() * 2.2, R() * 0.3), Math.random() < 0.5 ? [1.2, 0.45, 1.9] : [0.24, 0.16, 0.26], 2.2, 0.16, 0.05, +(Math.random() < 0.5), 1, -0.6, 0.2); }
    if (Math.random() < dt * 5 && t > 0.8) { const a = Math.random() * 6.28, o = viola.visible ? viola.position : punta; saette.lancia(o.clone(), o.clone().add(V(Math.cos(a) * 3, R() * 3, Math.sin(a) * 3)), 0.09, 0.25, [1.3, 0.35, 2.2], 0, 0.35); }
    return;
  }
  fine += dt; const s = fine, r = 0.72 + 2.9 * ss(0.05, 0.5, s) + 0.7 * ss(0.5, 1.8, s), av = s < 0.42 ? 0 : Math.min(GITTATA, 4 + Math.pow(s - 0.42, 1.35) * 46), i = tp.i;
  const g = V(io.x, 0, io.z).addScaledVector(f, 5.5 + av); g.y = base(g.x, g.z) + r * 0.62;
  viola.position.lerpVectors(tp.o, g, ss(0, 0.42, s)); viola.scale.setScalar(r * (av >= GITTATA ? Math.max(0.001, 1 - (s - tp.arr) * 2.2) : 1));
  if (s > 0.42 && !tp.boom) {
    tp.boom = true; const j = tp.i = fossoN++ % MAXF, o = V(io.x, 0, io.z).addScaledVector(f, 2.4); fossi.uTr.value[j].set(o.x, o.z, io.yaw + Math.PI, 5); fossi.uTd.value[j] = 0; riempi[j] = 0; scuoti(1); P.uLampo.value.set(1, 0.72, 1, 0); pausa = 0.18; tp.arr = 0; P.uBN.value = 1; P.uTieni.value.set(0.62, 0.22, 0.9, 1); P.uNeg.value = calmo ? 0 : 1; onda(g, 1.2); anello(g, [1.5, 0.5, 2.4], 40); gente.spavento(g, 80);
  }
  if (tp.boom) {
    const j = tp.i, q = fossi.uTr.value[j]; if (av < GITTATA) { q.w = Math.max(5, av + 3.5); stato.crolli += ogg.travolgi(g, r); gente.travolgi(g, r + 2, 12); scuoti(dt * 2.6); } else if (!tp.arr) { tp.arr = s; scuoti(0.7); fumo.scintille(g, 160, 26, [1.6, 0.6, 2], 0.8); for (let k = 0; k < 20; k++) fumo.nasci(g.x + R() * 9, g.y + R() * 5, g.z + R() * 9, V(R() * 12, Math.random() * 8, R() * 12), [0.85, 0.6, 1], 2.6, 4, 12, 0, 0.8, 0, 1); }
    fossi.uTd.value[j] = 2.9 * ss(0.42, 0.8, s); riempi[j] = ss(1.3, 3.4, s);
    const L = Math.max(0.1, Math.min(av, GITTATA)), z = V(io.x, 0, io.z).addScaledVector(f, 4.5 + L / 2); plasma.visible = s < 2.7; plasma.position.set(z.x, base(z.x, z.z) - 0.3, z.z); plasma.rotation.y = io.yaw; const w = 1 - ss(1.3, 2.7, s); plasma.scale.set(4.3 * (0.5 + w * 0.5), 3.1 * w + 0.01, L / 2 + 1); plasma.material.uniforms.uA.value = w;
    if (s < 2.5) for (let k = 0; k < 5; k++) { const l = Math.random() * av, m = Math.random() < 0.5 ? -1 : 1, o = V(io.x, 0, io.z).addScaledVector(f, 5 + l).addScaledVector(d, m * 4.4); fumo.nasci(o.x, base(o.x, o.z) + 0.6, o.z, d.clone().multiplyScalar(m * (3 + Math.random() * 5)).add(V(0, 1 + Math.random() * 2, 0)), [0.74, 0.62, 0.9], 1.6 + Math.random() * 1.6, 1.8, 7, 0, 0.6, -0.2, 1.2); if (k < 2) fumo.nasci(o.x - d.x * m * 3, base(o.x, o.z) + 0.4, o.z - d.z * m * 3, V(R() * 2, 3 + Math.random() * 5, R() * 2), [1.5, 0.6, 1.9], 1.1, 0.28, 0.03, 1, 1, 5, 0.6); if (k === 0) fumo.nasci(o.x, base(o.x, o.z) + 0.3, o.z, d.clone().multiplyScalar(m * 4).add(V(0, 5 + Math.random() * 4, 0)), [0.3, 0.17, 0.08], 1.3, 0.35, 0.25, 0, 1.6, 13, 0.2); }
  }
  if (tp.boom) { const q = s - 0.42; if (q > 0.05) P.uNeg.value = 0; P.uBN.value = 1 - ss(0.9, 1.5, q); P.uLinee.value = 0.55 * (1 - ss(0.5, 1.3, q)); if (q < 1.5 && Math.random() < 0.4) saette.lancia(viola.position.clone(), viola.position.clone().add(V(R() * 16, Math.random() * 9, R() * 16)), 0.3, 0.25, [1.5, 0.4, 2.4], 0, 0.3); if (s > 2.6) um.x = 0; }
  if (s > 2.2) eroe.posa = 'fermo';
  if (s > 4.2 || s >= 99) { viola.visible = blu.visible = rossa.visible = plasma.visible = false; P.uTinta.value.w = P.uBN.value = P.uLinee.value = P.uNeg.value = 0; riempi[tp.i] = 1; um.x = 0; fine = null; finita('Il fiume è tuo'); }
}

/* --- Vuoto --- */
function entra() { if (modo !== 'libero') return; modo = 'entra'; t = 0; tp.s = 0; eroe.posa = 'vuoto'; eroe.segno = 'due'; eroe.spada.visible = false; io.volto = io.yaw; suono.entra(); dici(''); domYaw = 0; }
function esci() { if (modo !== 'vuoto') return; modo = 'esce'; t = 0; tp.s = 0; eroe.posa = 'vuoto'; suono.crepa(); dici(''); }
function cambiaScena(s) { scena = s; (s === mondo ? mondo : s).add(eroe.g); }
function passoVuoto() {
  if (modo === 'entra') {
    if (t < 1.75) { P.uTinta.value.set(0.62, 0.7, 1.15, ss(0.25, 1.4, t) * 0.92); P.uTieni.value.set(0.35, 0.85, 1, 1); P.uBN.value = ss(0.85, 1, t); P.uLinee.value = ss(0.9, 1.1, t) * 0.6; if (t > 0.25 && t < 1.7) scuoti(0.006); }
    else if (t < 3.3) { if (tp.s < 1) { tp.s = 1; cambiaScena(soglia); P.uTinta.value.w = P.uBN.value = P.uLinee.value = 0; gente.spavento(V(io.x, 0, io.z), 40); scuoti(0.8); } lampo.material.uniforms.uQ.value = Math.pow(ss(1.95, 2.9, t), 1.4); P.uAb.value = ss(2, 2.4, t) * 0.9; P.uLampo.value.set(0.93, 0.92, 0.88, ss(3.05, 3.3, t)); }
    else { if (tp.s < 2) { tp.s = 2; cambiaScena(vuoto); P.uAb.value = 0; scuoti(0.5); } P.uLampo.value.w = 1 - ss(3.4, 4.1, t); buco.material.uniforms.uK.value = 0.55 + 0.45 * ss(3.3, 6, t); if (t > 5.4) { modo = 'vuoto'; t = 0; eroe.posa = 'fermo'; } }
  } else if (modo === 'vuoto') dici(mani.attiva ? 'Sei nel Vuoto. Rifai le due dita o tocca Rompi' : 'Sei nel Vuoto. Guardati intorno, poi tocca Rompi');
  else if (modo === 'esce' && t > 0.25) {
    if (tp.s < 1) { tp.s = 1; ren.setRenderTarget(tGelo); ren.clear(); ren.render(vuoto, cam); ren.setRenderTarget(null); rompi(); cambiaScena(mondo); tp.dietro = true; }
    const s = t - 0.25; if (s > 0.8 && tp.s < 2) { tp.s = 2; suono.vetro(); scuoti(0.8); }
    matB.opacity = 1; for (const q of schegge) { const k = clamp((s - q.a * 1.3) * 9); q.m.children[0].scale.setScalar(1 - (1 - q.m.children[0].userData.k) * k); q.m.children[1].visible = k > 0.02; const f = s - 0.8 - q.a * 0.35; if (f > 0) { const h = f * f; q.m.position.x += q.v.x * dtv; q.m.position.y += (q.v.y - f * 4.2) * dtv; q.m.position.z += q.v.z * dtv; q.m.rotation.x += q.w.x * dtv; q.m.rotation.y += q.w.y * dtv; q.m.rotation.z += q.w.z * dtv; q.m.scale.setScalar(Math.max(0.001, 1 - h * 0.16)); } }
    if (s > 3) { pulisciVetri(); tp.dietro = false; finita('Sei tornato nel mondo'); }
  }
}
let dtv = 0;

/* ---------- effetti comuni alle mosse ---------- */
const anelloT = tela(512, (x, n) => { x.translate(n / 2, n / 2); for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, r = n * (0.47 - Math.pow(Math.random(), 2) * 0.2), l = n * (0.01 + Math.random() * 0.05); x.strokeStyle = `rgba(255,255,255,${0.12 + Math.random() * 0.4})`; x.lineWidth = 1 + Math.random() * 3; x.beginPath(); x.arc(0, 0, r, a, a + 0.05 + Math.random() * 0.35); x.stroke(); x.beginPath(); x.moveTo(Math.cos(a) * r, Math.sin(a) * r); x.lineTo(Math.cos(a) * (r - l), Math.sin(a) * (r - l)); x.stroke(); } });
const anelli = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: anelloT, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, fog: false })); m.visible = false; m.renderOrder = 4; mondo.add(m); return m; }); let na = 0;
/** Anello d'urto che corre sul terreno. */
function anello(p, c, r) { const m = anelli[na++ % 4]; m.position.copy(p).add(V(0, 0.7, 0)); m.material.color.setRGB(...c); Object.assign(m.userData, { t: 0, r }); m.visible = true; }
/** Onda che piega l'immagine attorno al punto p. */
function onda(p, f = 1) { const q = p.clone().project(cam); P.uOnda.value.set(clamp(q.x, -1.2, 1.2), clamp(q.y, -1.2, 1.2), 0.03, f * (calmo ? 0.3 : 1)); }
function effetti(dt, dtr) {
  saette.passo(dt); const o = P.uOnda.value; if (o.w > 0) { o.z += dt * 2.3; o.w = Math.max(0, o.w - dt * 0.95); }
  for (const m of anelli) if (m.visible) { const u = m.userData; u.t += dt; const k = 1 - Math.pow(1 - clamp(u.t / 1.1), 2.4); m.scale.setScalar(1 + u.r * k); m.rotation.y = u.t; m.material.opacity = 1 - clamp(u.t / 1.1); m.visible = u.t < 1.1; }
  const cin = modo !== 'libero' && modo !== 'vuoto' && !(modo === 'viola' && fine === null); P.uBande.value += ((cin ? 0.07 : 0) - P.uBande.value) * (1 - Math.exp(-dtr * 8)); if (P.uBande.value < 0.0005) P.uBande.value = 0;
  if (comuni.uBr.value > 0 && !nuovi[modo]) comuni.uBr.value = Math.max(0.12, comuni.uBr.value - dt * 0.09);
}
const X = { scene: mondo, fumo, suono, ogg, gente, io, eroe, P, um, saette, onda, anello, scuoti, avanti, destra, dici, forza, leggero: tocco, mira(p, k = 0.7) { if (p) { if (!mirino) miraP.copy(p); mirino = p.clone(); mk = k; } else mk = 0; }, ferma(s) { pausa = s; }, lento(k) { ritmo = k; }, cam, verso, caldo(k) { uCaldo.value = k; },
  // Tempo: il quadrante d'oro, i fiumi che si richiudono, il mondo come nuovo
  orologio(p, a, giro = 0) { quad.forEach((o, i) => { o.visible = a > 0.01; if (!o.visible) return; o.position.copy(p); o.quaternion.copy(cam.quaternion); o.rotateZ(giro * (i ? -0.35 : 1)); o.scale.setScalar((i ? 21 : 34) * (0.6 + 0.4 * a)); o.material.opacity = a * 0.95; }); },
  indietro(k) { if (!tp.pieno) tp.pieno = [...riempi]; for (let i = 0; i < MAXF; i++) riempi[i] = tp.pieno[i] * k; if (k === 1) tp.pieno = null; }, azzera() { tp.pieno = null; pulisciMondo(); } };
const nuovi = creaPoteri(X);

/* ---------- magia: si apre col tasto, si sceglie col segno o con un tocco ---------- */
const MOSSE = { taglio: ['Taglio', 'pizzico', 'Taglio del Mondo'], vuoto: ['Vuoto', 'due', 'Vuoto Infinito'], viola: ['Viola', 'palmo', 'Sfera Viola'], drago: ['Drago', 'corna', 'Drago di Fulmini'], meteora: ['Meteora', 'elle', 'Pioggia di Stelle'], gelo: ['Gelo', 'tre', 'Giardino di Ghiaccio'], vortice: ['Vortice', 'mignolo', 'Occhio del Ciclone'], fenice: ['Fenice', 'telefono', 'Ali di Fuoco'], titano: ['Titano', 'pollice', 'Pugno del Titano'], tempo: ['Tempo', 'quattro', 'Ritorno del Tempo'] };
/** Combinazioni nascoste: due mosse di fila, in qualunque ordine. Il menu non le mostra. */
const COMBO = { 'drago+fenice': ['danza', 'Danza Celeste'], 'drago+vortice': ['tempesta', 'Tempesta del Drago'], 'fenice+meteora': ['apocalisse', 'Apocalisse'], 'gelo+meteora': ['cometa', 'Cometa di Ghiaccio'], 'taglio+tempo': ['mille', 'Mille Tagli'], 'viola+vuoto': ['singolarita', 'Singolarità'] };
let eco = null; const combo = m => eco && orario - eco.t < ECO ? COMBO[[eco.m, m].sort().join('+')] : null;
let nomeT = 0; function titolo(m) { const e = $('nome'); e.textContent = MOSSE[m]?.[2] || Object.values(COMBO).find(c => c[0] === m)[1]; e.className = ''; void e.offsetWidth; e.className = 'su ' + m; document.body.classList.add('titolo'); clearTimeout(nomeT); nomeT = setTimeout(() => { e.className = ''; document.body.classList.remove('titolo'); }, 1500); }
function classi() { const b = document.body.classList; b.toggle('menu', magia === 1); b.toggle('mira', magia === 2); b.toggle('scena', modo !== 'libero' && modo !== 'vuoto'); b.toggle('eco', !!eco && modo === 'libero' && orario - eco.t < ECO); b.toggle('azione', modo === 'viola' && fine === null || modo === 'vuoto' && t > 0); $('b-magia').textContent = magia ? 'Chiudi' : modo === 'viola' ? 'Lancia!' : modo === 'vuoto' ? 'Rompi' : 'Magia'; }
function apri() { if (modo !== 'libero' || !giocando) return; magia = 1; tieni = 0; tenuto = null; arma = 0; suono.menu(true); dici(mani.attiva ? 'Parti dal pugno, poi fai un segno e tienilo' : 'Scegli una mossa'); ritmo = 0.25; classi(); }
function chiudi(zitto) { magia = 0; linea = null; ronzio?.ferma(); ronzio = null; ritmo = 1; mani.finto = null; mani.vis = false; $('mira').style.setProperty('--q', 0); if (!zitto) { suono.menu(false); dici(''); } classi(); }
function scegli(m) {
  if (modo !== 'libero' || !magia) return; suona();
  const c = combo(m); if (c) { avvia(c[0]); return; }
  if (m === 'taglio') { magia = 2; mani.finto = mani.attiva ? null : { x: 0.35, y: 0, segno: 'punta' }; dici('Trascina sullo schermo per tirare la linea'); classi(); return; }
  chiudi(true); titolo(m); dici('');
  eroe.segno = MOSSE[m][1]; if (m === 'vuoto') { passato = 'due'; entra(); } else if (m === 'viola') carica(); else avvia(m); classi();
}
function avvia(m) { if (magia) chiudi(true); titolo(m); const segreta = !MOSSE[m]; if (!segreta) eroe.segno = MOSSE[m][1]; else { eco = null; eroe.segno = 'palmo'; suono.fiore(); } dici(segreta ? 'Combinazione segreta!' : ''); modo = m; t = 0; eroe.spada.visible = false; nuovi[m].inizia(); classi(); }
/** Chiude una mossa e rimette tutto a posto. */
function finita(s) { if (nuovi[modo]) nuovi[modo].fine(); const fatta = modo === 'esce' ? 'vuoto' : modo; eco = MOSSE[fatta] ? { m: fatta, t: orario } : null; if (eco) $('b-magia').style.setProperty('--eco', `var(--${fatta})`); if (eco && !s) s = `Un’eco di ${MOSSE[fatta][0]} resta nell’aria…`; modo = 'libero'; ritmo = 1; magia = 0; um.set(0, 0, 0, 0); mk = 0; eroe.posa = 'fermo'; eroe.segno = null; arma = 0; eroe.spada.visible = false; P.uBN.value = P.uNeg.value = P.uLinee.value = 0; if (dito === null) { mani.finto = null; mani.vis = false; } dici(s || ''); classi(); }
let arma = 0, armata = false;
/**
 * La mano parte sempre a riposo. Pugno, indice e gesti a metà non fanno niente.
 * Un segno vale solo se la mano è ferma e viene dopo il riposo (pugno); se arriva diretto va tenuto il doppio.
 */
function segni(dt) {
  if (magia || modo === 'taglio') tempoMagia += dt;
  let s = mani.vis ? mani.segno : null; const vera = !mani.finto, riposo = s === null || s === 'pugno' || s === 'punta', nuova = vera && performance.now() - mani.vistaDa < 450;
  if (!mani.vis || nuova) { arma = 0; armata = false; } else if (riposo) { arma += dt; if (arma > 0.18) armata = true; } else arma = 0;
  if (modo === 'libero' && magia) {
    const pz = s === 'pizzico' && (vera ? !nuova && (tenuto === s ? tieni + dt : 0) > (armata ? 0.16 : 0.6) : dito !== null);
    if (pz && !linea) { const c = combo('taglio'); if (c) { avvia(c[0]); return; } if (magia === 1) { magia = 2; classi(); dici('Tira la linea, poi apri le dita'); } inizia(); }
    else if (linea && !linea.via) { if (s === 'pizzico') { traccia(dt); return; } eroe.segno = 'pizzico'; titolo('taglio'); rilascia(); if (modo === 'taglio') { magia = 0; classi(); } else { document.body.classList.remove('titolo'); $('nome').className = ''; } return; }
  }
  if (!vera) return;
  if (s !== tenuto) { tenuto = s; tieni = 0; if (s !== 'due') passato = null; } else if (mani.fermezza < 0.03) tieni += dt; else tieni = Math.max(0, tieni - dt);
  const m = magia ? Object.keys(MOSSE).find(k => k !== 'taglio' && MOSSE[k][1] === s) : null, serve = armata ? TIENI : TIENI * 2, puo = !nuova && (m || (modo === 'vuoto' && s === 'due' && passato !== 'due'));
  $('mira').style.setProperty('--q', puo ? clamp(tieni / serve) : 0);
  if (modo === 'viola' && (s === 'punta' || s === 'elle') && tieni > 0.15 && t > 0.8) { lancia(); return; }
  if (!puo || tieni < serve) return; tieni = 0; armata = false;
  if (m) scegli(m); else { passato = 'due'; esci(); }
}

/* ---------- ostacoli: scatole orientate per case e torri, cerchi per il resto ---------- */
const OI = new THREE.Matrix4(), O1 = V(0, 0, 0), O2 = V(0, 0, 0);
const pieno_ = b => b.solido ??= b.parti.some(p => p.nucleo) || (b.h > 1.6 && b.largo > 1.5 && b.largo < 7 && !b.parti.some(p => p.foglia));
const misuraB = b => { if (!b.mezzi) { const p = b.parti.some(q => q.nucleo) ? b.parti.filter(q => q.nucleo) : b.parti, B = new THREE.Box3(), v = V(0, 0, 0); for (const q of p) for (let i = 0; i < q.pos.length; i += 9) B.expandByPoint(v.set(q.pos[i], q.pos[i + 1], q.pos[i + 2])); b.mezzi = B; } return b.mezzi; };
/** Quanto si può andare da a verso b prima di toccare un muro, un tronco o il terreno (0-1). */
function libera(a, b, r) {
  let t0 = 1; const l = a.distanceTo(b);
  for (const q of ogg.blocchi) { const p = q.mesh.position; if (q.gira || q.fisso || q.h < 1.2 || q.largo < 0.5) continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d > l + q.r + 1) continue;
    const B = misuraB(q); OI.copy(q.mesh.matrixWorld).invert(); O1.copy(a).applyMatrix4(OI); O2.copy(b).applyMatrix4(OI);
    let mx = B.min.x, Mx = B.max.x, my = B.min.y, My = B.max.y, mz = B.min.z, Mz = B.max.z; if (!pieno_(q)) { const w = 0.3; mx = mz = -w; Mx = Mz = w; } let n = 0, f = 1, ok = true;
    for (const [o, e, m, M] of [[O1.x, O2.x, mx - r, Mx + r], [O1.y, O2.y, my - r, My + r], [O1.z, O2.z, mz - r, Mz + r]]) { const v = e - o; if (Math.abs(v) < 1e-6) { if (o < m || o > M) { ok = false; break; } continue; } let i = (m - o) / v, j = (M - o) / v; if (i > j) [i, j] = [j, i]; n = Math.max(n, i); f = Math.min(f, j); if (n > f) { ok = false; break; } }
    if (ok && n > 0) t0 = Math.min(t0, n); }
  for (let i = 1; i <= 10; i++) { const k = i / 10; if (k > t0) break; const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; if (a.y + (b.y - a.y) * k < Math.max(alt(x, z), -1.7) + r) { t0 = Math.min(t0, k - 0.1); break; } }
  return Math.max(0, t0);
}

/* ---------- camera in terza persona: gira attorno al mago, indipendente da dove lui guarda ---------- */
const occhio = V(0, 0, 0), perno = V(1.5, 1.6, 13), cm = { dist: DIST, spalla: SPALLA, vicino: false }, B1 = V(0, 0, 0), B2 = V(0, 0, 0);
function inquadra(dt, dtr) {
  io.y ??= quota(io.x, io.z);
  const f = avanti(), d = destra(), stretto = cam.aspect < 0.8, ex = k => 1 - Math.exp(-dtr * k); let fov = stretto ? 68 : 60; occhio.set(io.x, io.y + 1.65, io.z); eroe.g.visible = true;
  gente.cam = cam.position; if (scena === mondo) { eroe.g.position.set(io.x, io.y, io.z); eroe.g.rotation.y = io.volto; } else { eroe.g.position.set(0, 0, 0); eroe.g.rotation.y = scena === vuoto ? domYaw : 0; }
  if (modo === 'entra' && t < 1.75) { // primo piano, di fronte
    const q = 1 - Math.pow(1 - ss(0, 1.5, t), 2), D = 1.12 - q * 0.12 + (stretto ? 0.35 : 0); cam.position.set(io.x, io.y + 1.52, io.z).addScaledVector(f, D).addScaledVector(d, 0.22 - q * 0.1); cam.lookAt(io.x, io.y + 1.52 + q * 0.04, io.z); fov = 50;
  } else if (scena === soglia) { const q = t - 1.75; cam.position.set(0.3, 1.0, -3.3 - q * 0.9); cam.lookAt(0, 1.12, 0); fov = 58; }
  else if (scena === vuoto) { const q = modo === 'entra' ? ss(3.3, 5.6, t) : 1, D = 11 - q * 7.4, w = Math.sin(orario * 0.4) * 0.05; cam.position.set(0.75 * Math.cos(domYaw) + Math.sin(domYaw) * D, 2.1 + (1 - q) * 1.2 + w, -0.75 * Math.sin(domYaw) + Math.cos(domYaw) * D); cam.rotation.set(0.16 - (1 - q) * 0.02 + io.su * 0.7, domYaw, 0); }
  else {
    const mira = magia > 0 || !!linea, mossa = modo !== 'libero';
    // 1. il perno segue la testa: morbido in orizzontale, più lento in verticale (scalini e salti non scuotono)
    if (perno.distanceToSquared(occhio) > 36) perno.copy(occhio); perno.x += (io.x - perno.x) * ex(16); perno.z += (io.z - perno.z) * ex(16); perno.y += (io.y + 1.62 - perno.y) * ex(io.aria ? 5 : 10);
    // 2. distanza e spalla secondo la situazione
    cm.spalla += ((mira ? SPALLA_MIRA : SPALLA) * (stretto ? 0.4 : 1) - cm.spalla) * ex(7); const vuole = (mira ? DIST_MIRA : mossa ? DIST_MOSSA : DIST + io.vel * 0.05) * (stretto ? 1.2 : 1);
    cam.rotation.set(io.su - 0.06, io.yaw, 0); const dir = V(0, 0, 1).applyEuler(cam.rotation);
    // 3. dalla testa alla spalla, poi indietro: se c'è un muro ci si avvicina subito, ci si allontana piano
    B1.copy(perno).addScaledVector(d, cm.spalla).add(V(0, 0.12, 0)); B1.lerpVectors(perno, B1, libera(perno, B1, RAGGIO)); B2.copy(B1).addScaledVector(dir, vuole);
    const D = Math.max(0.35, vuole * libera(B1, B2, RAGGIO)); cm.dist += (D - cm.dist) * (D < cm.dist ? ex(32) : ex(3.6)); cam.position.copy(B1).addScaledVector(dir, cm.dist); cam.position.y = Math.max(cam.position.y, alt(cam.position.x, cam.position.z) + 0.25);
    cm.menu = (cm.menu || 0) + ((magia === 1 && !nuovi[modo] ? 1 : 0) - (cm.menu || 0)) * ex(7); cam.rotation.x -= cm.menu * (stretto ? 0.12 : 0.04); // col menu aperto il mago sale sopra i pulsanti
    cm.vicino = cm.vicino ? cm.dist < 1.25 : cm.dist < 1.0; eroe.g.visible = !cm.vicino; fov += 6 * ss(PASSO, CORSA, io.vel);
    mv += (mk - mv) * (1 - Math.exp(-dtr * 3.4)); if (mirino && mv > 0.002) { miraP.lerp(mirino, 1 - Math.exp(-dtr * 9)); const q0 = cam.quaternion.clone(); cam.lookAt(miraP); const q1 = cam.quaternion.clone(); cam.quaternion.slerpQuaternions(q0, q1, mv); if (nuovi[modo]) fov += 9 * mv; } else mirino = null;
    if (modo === 'viola' && fine !== null && fine < 90) fov += 12 * ss(0.3, 0.6, fine) * (1 - ss(1.4, 3, fine));
  }
  trauma = Math.max(0, trauma - dtr * 0.95); const k = trauma * trauma, o = orario * 31; cam.rotation.x += k * 0.035 * Math.sin(o * 1.7); cam.rotation.y += k * 0.035 * Math.sin(o * 2.3 + 1); cam.rotation.z += k * 0.03 * Math.sin(o * 1.3 + 2);
  if (cam.fov !== fov) { cam.fov += (fov - cam.fov) * (scena === mondo && !(modo === 'entra') ? 1 - Math.exp(-dtr * 9) : 1); cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld();
}
/** Altezza dei piedi: terreno, oppure il ponte. */
function quota(x, z) { const p = ogg.ponte; return Math.abs(x - p.x) < 1.75 && Math.abs(z - p.z) < 13.4 ? Math.max(p.h - 0.5, alt(x, z)) : Math.max(alt(x, z), -2.3); }
function guarda(dx, dy) { const k = tocco ? 0.0062 : 0.0045; if (modo === 'vuoto') domYaw -= dx * k; else if (modo === 'libero' || (modo === 'viola' && fine === null)) io.yaw -= dx * k; else return; io.su = clamp(io.su - dy * k * 0.85, SU_MIN, SU_MAX); }
function salta() { if (modo === 'libero' && !magia && giocando) io.buffer = MEMORIA; }
const giroVerso = (a, b, k) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + d * k; };
/** Comandi relativi alla camera: avanti è dove si guarda, il mago si volta verso dove va. */
function cammina(dt, dtr) {
  let x = leva.x + (tasti.d || tasti.arrowright ? 1 : 0) - (tasti.a || tasti.arrowleft ? 1 : 0), y = leva.y + (tasti.w || tasti.arrowup ? 1 : 0) - (tasti.s || tasti.arrowdown ? 1 : 0);
  if (modo === 'vuoto') { domYaw -= x * dt * 1.4; io.vel = io.vx = io.vz = 0; return; }
  const ferma = modo !== 'libero' || !giocando || magia; if (ferma) x = y = 0;
  let n = Math.hypot(x, y); const zona = 0.14; if (n < zona) x = y = n = 0; else { const k = Math.min(1, (n - zona) / (1 - zona)); x *= k / n; y *= k / n; n = k; }
  io.spinto = n > 0.96 ? io.spinto + dt : 0; const corre = tasti.shift || (leva.x || leva.y ? io.spinto > 0.7 : false), v = (corre ? CORSA : PASSO), f = avanti(), d = destra();
  const passi = Math.max(1, Math.ceil(dt / 0.02)), h = dt / passi, k = 1 - Math.exp(-h * (io.aria ? SPINTA_ARIA : SPINTA));
  io.buffer = Math.max(0, io.buffer - dt); const eraAria = io.aria;
  for (let i = 0; i < passi && h > 0; i++) {
    io.vx += ((f.x * y + d.x * x) * v - io.vx) * k; io.vz += ((f.z * y + d.z * x) * v - io.vz) * k; const ox = io.x, oz = io.z; io.x += io.vx * h; io.z += io.vz * h; urta(ox, oz);
    const s = quota(io.x, io.z); if (io.y === undefined) io.y = s; io.terra = io.aria ? io.terra + h : 0;
    if (io.buffer > 0 && (!io.aria || (io.terra < COYOTE && io.vy <= 0))) { io.vy = SALTO; io.aria = true; io.terra = 1; io.buffer = 0; suono.salto(true); fumo.polvere(V(io.x, io.y, io.z), 3, 0.2, [0.62, 0.55, 0.45], 0.5); }
    if (io.aria) { io.vy -= (io.vy > 0 && (tasti[' '] || tp.salto) ? PESO : PESO_GIU) * h; io.y += io.vy * h; if (io.y <= s) { io.y = s; if (io.vy < -4) { suono.salto(false); fumo.polvere(V(io.x, io.y, io.z), 4, 0.3, [0.62, 0.55, 0.45], 0.5); } io.aria = false; io.vy = 0; } }
    else if (io.y - s > 0.55) { io.aria = true; io.vy = 0; io.terra = 0; } else io.y += (s - io.y) * (1 - Math.exp(-h * 18));
  }
  io.vel = Math.hypot(io.vx, io.vz); if (io.vel < 0.05) io.vel = 0; const prima = io.volto;
  if (modo !== 'libero' || magia) io.volto = giroVerso(io.volto, io.yaw, 1 - Math.exp(-dtr * 14)); else if (n > 0 && io.vel > 0.4) io.volto = giroVerso(io.volto, Math.atan2(-io.vx, -io.vz), 1 - Math.exp(-dt * GIRO));
  const g = dt > 0 ? Math.atan2(Math.sin(io.volto - prima), Math.cos(io.volto - prima)) / dt : 0; io.curva += (clamp(g / 5, -1, 1) - io.curva) * (1 - Math.exp(-dt * 10)); void eraAria;
}
/** Muri, tronchi, bordi del mondo, ponte e acqua: si scivola lungo l'ostacolo. */
function urta(ox, oz) {
  const r0 = 0.34; for (const b of ogg.blocchi) { const p = b.mesh.position; if (b.gira || b.fisso || b.h < 0.9 || b.largo < 0.3) continue; const dx = io.x - p.x, dz = io.z - p.z; if (Math.abs(dx) > b.r + 1 || Math.abs(dz) > b.r + 1 || p.y - b.h / 2 > io.y + 1.8 || p.y + b.h / 2 < io.y + 0.25) continue;
    if (pieno_(b)) { const B = misuraB(b); OI.copy(b.mesh.matrixWorld).invert(); O1.set(io.x, p.y, io.z).applyMatrix4(OI); const cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2, hx = (B.max.x - B.min.x) / 2 + r0 + 0.12, hz = (B.max.z - B.min.z) / 2 + r0 + 0.12, ax = O1.x - cx, az = O1.z - cz; if (Math.abs(ax) < hx && Math.abs(az) < hz) { if (hx - Math.abs(ax) < hz - Math.abs(az)) O1.x = cx + Math.sign(ax || 1) * hx; else O1.z = cz + Math.sign(az || 1) * hz; O1.applyMatrix4(b.mesh.matrixWorld); io.x = O1.x; io.z = O1.z; } }
    else { const r = (b.parti.some(q => q.foglia) && b.h > 3 ? 0.4 : Math.min(b.largo, 1.7) * 0.75) + r0, q = Math.hypot(dx, dz); if (q < r && q > 0.01) { io.x = p.x + dx / q * r; io.z = p.z + dz / q * r; } } }
  const r = Math.hypot(io.x, io.z); if (r > CONFINE) { io.x *= CONFINE / r; io.z *= CONFINE / r; }
  const pn = ogg.ponte, su = Math.abs(io.z - pn.z) < 13.2; if (su && Math.abs(ox - pn.x) < 1.6 && Math.abs(oz - pn.z) < 13.4 && Math.abs(io.z - fiumeZ(io.x)) < 10.5) io.x = clamp(io.x, pn.x - 1.5, pn.x + 1.5); else if (base(io.x, io.z) < -1.95 && base(ox, oz) >= -1.95) { io.x = ox; io.z = oz; io.vx = io.vz = 0; }
}

/* ---------- il punto di luce che disegna ---------- */
let luceMano = 0;
function disegnaMano(dt) {
  const si = mani.vis && giocando && magia > 0 && modo === 'libero' && (magia === 2 || !!linea || mani.segno === 'pizzico'); stella.visible = bagliore.visible = si;
  scia.visible = !!linea;
  if (linea) {
    if (linea.via) { linea.via += dt; if (linea.via > 0.5) { linea = null; scia.visible = false; } }
    if (linea) { const p = linea.p, a = sciaG.attributes.position, u = sciaG.attributes.uv, n = p.length; for (let i = 0; i < n; i++) { const b = p[Math.max(0, i - 1)], c = p[Math.min(n - 1, i + 1)]; let tx = (c.x - b.x) * cam.aspect, ty = c.y - b.y; const l = Math.hypot(tx, ty) || 1, w = 0.052 * Math.min(1, i / 5 + 0.15) * (0.85 + 0.15 * Math.sin(i * 0.5 + orario * 9)); tx /= l; ty /= l; a.setXYZ(i * 2, p[i].x - ty * w / cam.aspect, p[i].y + tx * w, 0); a.setXYZ(i * 2 + 1, p[i].x + ty * w / cam.aspect, p[i].y - tx * w, 0); u.setXY(i * 2, i / 20, 1); u.setXY(i * 2 + 1, i / 20, -1); } a.needsUpdate = u.needsUpdate = true; sciaG.setDrawRange(0, Math.max(0, n - 1) * 6); sciaM.uniforms.uA.value = linea.via ? 1 - linea.via * 2 : 1; }
  }
  if (!si) return;
  const D = 0.5, h = Math.tan(cam.fov * Math.PI / 360) * D, w = h * cam.aspect, pz = mani.segno === 'pizzico', T = V(mani.punto.x * w, mani.punto.y * h, -D);
  luceMano += ((pz ? 1 : mani.segno === 'punta' ? 0.55 : 0.12) - luceMano) * (1 - Math.exp(-dt * 12));
  const s = (0.13 + 0.2 * luceMano) * (1 + 0.12 * Math.sin(orario * 13)); stella.position.copy(T).setZ(-D + 0.03); bagliore.position.copy(stella.position); stella.scale.setScalar(s); stella.material.rotation = Math.sin(orario) * 0.15; bagliore.scale.setScalar(s * 1.1); stella.material.opacity = clamp(luceMano * 1.6); bagliore.material.opacity = luceMano;
}
const camD = new THREE.PerspectiveCamera(62, 1, 0.01, 10);

/* ---------- ciclo ---------- */
function misura() { const W = innerWidth, H = innerHeight; ren.setPixelRatio(dpr); ren.setSize(W, H, false); const w = Math.round(W * dpr), h = Math.round(H * dpr); tS.setSize(w, h); tA.setSize(w, h); P.uUn.value.set(1 / w, 1 / h); tGelo.setSize(w, h); aria.misura(w, h); { const k = tocco ? 0.38 : 0.5; rifl.misura(Math.round(w * k), Math.round(h * k)); } cam.aspect = camV.aspect = camD.aspect = W / H; cam.updateProjectionMatrix(); camV.updateProjectionMatrix(); fumo.m.uniforms.uH.value = h * 0.8; P.uAsp.value = W / H; P.uPx.value.set(1.3 * dpr / w, 1.3 * dpr / h); P.uDp.value = dpr; lampo.material.uniforms.uR.value.set(W / H, 1); }
addEventListener('resize', misura); misura();
let prec = performance.now(), lenti = 0;
function passo(dtr, ora) {
  orario += dtr; mani.serve = magia > 0 || modo === 'vuoto' || modo === 'viola' || !!linea; mani.aggiorna(ora, dtr); segni(dtr);
  let dt = dtr * ritmo; if (pausa > 0) { pausa -= dtr; dt = 0; } else P.uDuo.value = 0; dtv = dt;
  t += modo === 'taglio' && dt ? dtr : dt; comuni.uT.value += dtr; cammina(dt, dtr);
  if (modo === 'taglio') { // il mondo resta in bianco e nero, quasi fermo, finché la lama non scatta
    const s = t - 1.55; if (!tp.scatto) { P.uLampo.value.set(1, 0.96, 0.84, pausa > 0 ? 0 : 0.85 * forza * (1 - ss(0, 0.3, t))); ritmo = 0.22; P.uLinee.value = 0.3 * (1 - ss(0.2, 0.9, t)); P.uLama.value = 1 + 1.6 * (1 - ss(0, 0.5, t)) - 0.7 * ss(0.8, 1.5, t); }
    if (s > 0 && !tp.scatto) { tp.scatto = true; ritmo = 1; P.uLama.value = 0; suono.sciabola(); scuoti(0.8); P.uLampo.value.set(1, 0.95, 0.8, 0.7 * forza); P.uOnda.value.set(0, 0, 0.05, 1); }
    if (tp.scatto) { P.uRiv.value = 0.02 + s * 4.2; P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dtr * 2.4); if (s > 0.75) P.uBN.value = P.uRiv.value = 0; }
    quad.forEach((o, i) => { const k = 1 - Math.pow(1 - clamp(t / 1.7), 3); o.scale.setScalar(5 + k * (34 + i * 14)); o.quaternion.copy(o.userData.q).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), (i ? -1 : 1) * t * 0.7)); o.material.opacity = 1 - ss(0.12, 0.45, t); o.visible = t < 0.45; });
    if (t > 2.7) { P.uBN.value = P.uRiv.value = P.uLinee.value = 0; finita(); } }
  else if (modo === 'viola') { passoViola(dt); if (tp.boom || fine === null) P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dt * 2.4); }
  else if (nuovi[modo]) { P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dtr * 1.9); if (nuovi[modo].passo(t, dt)) finita(); }
  else if (modo !== 'libero') passoVuoto();
  else P.uLampo.value.w = Math.max(0, P.uLampo.value.w - dt * 2);
  uCaldo.value = Math.max(0, uCaldo.value - dt * 0.8);
  cieloVivo(dtr); effetti(dt, dtr);
  if (scena === mondo) { ogg.passo(dt, cam.position); gente.passo(dt, io); for (let i = 0; i < MAXF; i++) terra.riempi(i, riempi[i]); }
  fumo.passo(dt);
  { const vede = mani.vis && magia > 0 && scena === mondo; eroe.viva = vede ? { p: mani.p, punto: mani.punto, sinistra: mani.attiva && !mani.finto && mani.sinistra } : null; eroe.passo(ritmo < 0.9 ? dtr * 0.8 : dt || dtr * 0.05, { vel: scena === mondo ? io.vel : 0, aria: io.aria && scena === mondo, vy: io.vy, curva: io.curva }); if (scena === mondo) mira(); }
  inquadra(dt, dtr); disegnaMano(dtr);
  const c = scena === mondo ? cam.position : occhio; comuni.uC.value.set(c.x, c.z); terra.cielo.position.copy(c);
  const g = Math.round(io.x / 4) * 4, h = Math.round(io.z / 4) * 4; sole.target.position.set(g - Math.sin(io.yaw) * 14, 0, h - Math.cos(io.yaw) * 14); sole.position.copy(sole.target.position).addScaledVector(SOLE, 115);
  if (scena === vuoto) { buco.position.copy(cam.position); const M = new THREE.Matrix4(); gocce.forEach((q, i) => { const a = q.a + orario * 0.035, s = q.g * (1 + 0.12 * Math.sin(orario * 1.3 + q.f)); M.makeScale(s, s, s).setPosition(Math.cos(a) * q.r, q.y + Math.sin(orario * 0.6 + q.f) * 0.3, -Math.sin(a) * q.r - 3); latte.setMatrixAt(i, M); }); latte.instanceMatrix.needsUpdate = true; for (const o of rocce) { o.rotation.y += dt * 0.2; o.position.y += Math.sin(orario * 0.7 + o.userData.f) * dt * 0.2; } }
}
/* ---------- grafica: alta = angoli scuri, raggi nella nebbia e riflesso vero; leggera = senza ---------- */
let alta = true, nRif = 0; const tronco = new THREE.Frustum(), scatola = new THREE.Box3();
function grafica(q, zitto) { alta = q; $('b-grafica').textContent = 'Grafica: ' + (q ? 'alta' : 'leggera'); mondo.fog.near = q ? 120 : 45; mondo.fog.far = q ? 520 : 260; if (!q) specchio.uRq.value = 0; if (!zitto) try { localStorage.setItem('sigillo-grafica', q ? 'alta' : 'leggera'); } catch {} }
/** Il riflesso serve solo se si vede dell'acqua: il fiume, oppure un fosso scavato dal Viola. */
function rifletti() {
  const c = cam.position; tronco.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  let y = null, d = Math.max(0, Math.abs(c.z - fiumeZ(c.x)) - 8), q = 1 - ss(60, 95, d); scatola.min.set(c.x - 90, -1.8, -84); scatola.max.set(c.x + 90, -1.6, -40); if (q > 0 && tronco.intersectsBox(scatola)) y = -1.7;
  terra.nastri.forEach((m, i) => { if (!m.visible) return; const t = fossi.uTr.value[i], a = clamp((c.x - t.x) * Math.sin(t.z) + (c.z - t.y) * Math.cos(t.z), 4, t.w - 2), x = t.x + Math.sin(t.z) * a, z = t.y + Math.cos(t.z) * a, e = Math.hypot(c.x - x, c.z - z); if (e < d && e < 60) { d = e; y = base(x, z) - 2.6 + 1.7 * riempi[i]; q = 1; } });
  specchio.uRq.value = y === null || c.y < y + 0.1 ? 0 : q; if (!specchio.uRq.value || (tocco && nRif++ % 2)) return;
  const via = [terra.prato, ...terra.acque].filter(o => o.visible), ev = eroe.g.visible; via.forEach(o => { o.visible = false; }); eroe.g.visible = true; rifl.disegna(ren, mondo, cam, y); via.forEach(o => { o.visible = true; }); eroe.g.visible = ev;
}
function mira() { if (io.vel > PASSO + 1 && !io.aria && Math.random() < 0.25) fumo.polvere(V(io.x, io.y + 0.05, io.z), 1, 0.1, [0.62, 0.55, 0.45], 0.35); }
function disegna() {
  const vivo = alta && scena === mondo, sopra = stella.visible || scia.visible, vetro = schegge.length > 0; if (vivo) rifletti();
  ren.setRenderTarget(tS); ren.clear(); ren.render(scena, cam);
  tA.texture.generateMipmaps = !sopra && !vetro; aria.stendi(ren, tS, tA, cam, vivo); ren.setRenderTarget(tA);
  if (vetro) { tA.texture.generateMipmaps = !sopra; ren.clearDepth(); ren.render(vetri, camV); }
  if (sopra) { tA.texture.generateMipmaps = true; camD.fov = cam.fov; camD.updateProjectionMatrix(); ren.clearDepth(); ren.render(davanti, camD); }
  ren.setRenderTarget(null); ren.render(pieno, camP);
}
function giro(ora) {
  const vero = (ora - prec) / 1000, dt = Math.min(0.05, vero); prec = ora; passo(dt, ora); disegna(); if (mani.attiva) mani.disegna($('specchio')); aggiornaHud();
  if (vero < 0.5) lenti = lenti * 0.97 + vero * 0.03; if (lenti > 0.032 && orario > 4) alleggerisci();
}
/** Se il gioco rallenta: prima un po' di risoluzione, poi la grafica leggera, e solo alla fine si sfoca. */
function alleggerisci() {
  const giu = m => { dpr = Math.max(m, dpr * 0.85); misura(); }; const erba = terra.prato.geometry;
  if (alta && dpr > 1.5) giu(1.5); else if (alta) grafica(false, true); else if (dpr > 1.2) { giu(1.2); erba.instanceCount = erba.instanceCount * 0.8 | 0; } else if (lenti > 0.045 && dpr > 0.85) giu(0.85); else return; lenti = 0.02;
}

/* ---------- comandi ---------- */
const NOMI_S = { punta: 'Indice', pizzico: 'Pizzico', due: 'Due dita', palmo: 'Mano aperta', pugno: 'Pugno', corna: 'Corna', tre: 'Tre dita', elle: 'Pollice e indice', mignolo: 'Mignolo', telefono: 'Telefono', pollice: 'Pollice su', quattro: 'Quattro dita' };
for (const e of document.querySelectorAll('[data-i]')) e.innerHTML = icona(e.dataset.i);
const suona = () => suono.avvia(), punto = e => ({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }); let dito = null, sguardo = null, ult = null;
$('mosse').innerHTML = Object.entries(MOSSE).map(([k, [n, s]], i) => `<button class="${k}" data-m="${k}" aria-label="${n}: ${NOMI_S[s]}"><span>${icona(s)}</span><b>${n}</b><small>${NOMI_S[s]}</small></button>`).join('');
$('mosse').addEventListener('click', e => { const b = e.target.closest('button'); if (b) scegli(b.dataset.m); });
canvas.addEventListener('pointerdown', e => { if (!giocando) return; suona(); try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (magia === 2 && modo === 'libero' && dito === null) { dito = e.pointerId; mani.finto = { ...punto(e), segno: 'pizzico' }; } else if (sguardo === null) { sguardo = e.pointerId; ult = [e.clientX, e.clientY]; } });
canvas.addEventListener('pointermove', e => { if (!giocando) return; if (dito === e.pointerId && mani.finto) Object.assign(mani.finto, punto(e)); else if (sguardo === e.pointerId) { guarda(e.clientX - ult[0], e.clientY - ult[1]); ult = [e.clientX, e.clientY]; } else if (magia === 2 && dito === null && e.pointerType === 'mouse' && mani.finto) Object.assign(mani.finto, punto(e)); });
const alza = e => { if (e.pointerId === sguardo) sguardo = null; if (e.pointerId !== dito) return; dito = null; if (mani.finto) mani.finto.segno = 'punta'; };
canvas.addEventListener('pointerup', alza); canvas.addEventListener('pointercancel', alza);
function premi() { suona(); if (magia) chiudi(); else if (modo === 'viola') lancia(); else if (modo === 'vuoto') esci(); else apri(); classi(); }
$('b-magia').onclick = premi; { const b = $('b-salta'), giu = e => { e.preventDefault(); suona(); tp.salto = true; salta(); }, su = () => { tp.salto = false; }; b.addEventListener('pointerdown', giu); for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, su); }
addEventListener('keydown', e => { if (!giocando || e.repeat || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); tasti[k] = true; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (k === ' ') { document.activeElement?.blur?.(); if (modo === 'libero' && !magia) salta(); else premi(); } if (k === 'f' || k === 'e') { document.activeElement?.blur?.(); premi(); } if (k === 'escape' && magia) chiudi(); if (k === 'r') rifai(); if (/^[0-9]$/.test(k)) { if (!magia) apri(); scegli(Object.keys(MOSSE)[(+k + 9) % 10]); } });
addEventListener('keyup', e => { tasti[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { for (const k in tasti) tasti[k] = false; });
{ const l = $('leva'), p = l.firstElementChild; let id = null; const m = e => { const r = l.getBoundingClientRect(), R0 = r.width / 2; let x = (e.clientX - r.left - R0) / R0, y = (e.clientY - r.top - R0) / R0; const n = Math.max(1, Math.hypot(x, y)); x /= n; y /= n; p.style.transform = `translate(${x * R0 * 0.55}px,${y * R0 * 0.55}px)`; leva.x = Math.abs(x) < 0.15 ? 0 : x; leva.y = Math.abs(y) < 0.15 ? 0 : -y; }, s = e => { if (e.pointerId !== id) return; id = null; leva.x = leva.y = 0; p.style.transform = ''; };
  l.addEventListener('pointerdown', e => { id = e.pointerId; try { l.setPointerCapture(id); } catch {} m(e); }); l.addEventListener('pointermove', e => { if (e.pointerId === id) m(e); }); l.addEventListener('pointerup', s); l.addEventListener('pointercancel', s); }
function pulisciMondo() { for (const c of fossi.uCr.value) c.w = 0; comuni.uBr.value = 0; for (let i = 0; i < MAXF; i++) { fossi.uTd.value[i] = 0; fossi.uTr.value[i].w = 0; riempi[i] = 0; } }
function rifai() { if (modo !== 'libero') return; if (magia) chiudi(true); pulisciMondo(); ogg.ricostruisci(); P.uLampo.value.set(1, 1, 1, 0.8 * forza); suono.sfera(660); dici('Mondo ricostruito'); }
$('b-rifai').onclick = () => { suona(); rifai(); }; $('b-suono').onclick = e => { suona(); suono.silenzio(!suono.muto); e.currentTarget.setAttribute('aria-pressed', suono.muto); e.currentTarget.textContent = suono.muto ? 'Audio: no' : 'Audio: sì'; };

let hud = '', vdt = 0, vm = '', vt = 0;
function aggiornaHud() {
  const s = mani.vis ? mani.segno : null, k = [s, modo, magia, mani.vis, fine === null, t > 0, armata, !!eco && orario - eco.t < ECO].join(); if (k !== hud) { hud = k; $('vedo').textContent = !magia && modo !== 'vuoto' && modo !== 'viola' ? 'Premi Magia' : mani.vis ? (s === 'pugno' ? 'Pugno: a riposo' : NOMI_S[s] || 'Mano vista') : 'Mostra una mano'; for (const b of $('mosse').children) b.classList.toggle('on', !mani.finto && MOSSE[b.dataset.m][1] === s); classi(); }
  if (giocando && modo === 'libero' && !magia && orario - vdt > 0.25) { vdt = orario; const v = gente.voce(io); if (v) dici(v); else if (msg.includes(': ')) dici(''); else if (msg !== vm) { vm = msg; vt = orario; } else if (msg && orario - vt > 6) dici(''); }
}
function parti() { giocando = true; document.body.classList.add('gioca'); suona(); }
$('con-mani').onclick = async () => {
  suona(); const b = $('con-mani'), st = $('avviso'); b.disabled = $('con-dito').disabled = true; st.textContent = 'Permetti l’uso della webcam…';
  try { await mani.accendi(x => { st.textContent = x; }); document.body.classList.add('cam'); parti(); dici('Trascina per guardarti intorno. Tocca Magia per i segni'); }
  catch (e) { console.warn(e); st.textContent = e.name === 'NotAllowedError' ? 'Qui la webcam non è permessa. Apri il gioco nel browser e consentila, oppure gioca col dito.' : e.name === 'NotFoundError' ? 'Non trovo una webcam. Puoi giocare col dito.' : 'Il riconoscimento delle mani non è partito. Puoi giocare col dito.'; }
  b.disabled = $('con-dito').disabled = false;
};
$('con-dito').onclick = () => { parti(); dici('Trascina per guardarti intorno. Tocca Magia per le mosse'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) suono.c?.suspend(); else if (giocando) suono.c?.resume(); });
addEventListener('pagehide', () => mani.spegni());
$('b-grafica').onclick = () => { grafica(!alta); lenti = 0; }; { let g = null; try { g = localStorage.getItem('sigillo-grafica'); } catch {} grafica(g !== 'leggera', true); }
document.body.classList.add('pronto'); ren.setAnimationLoop(giro);
// Per le prove automatiche
self.prova = { tA, tS, disegna, COMBO, eroe, cam, cm, salta, titolo, leva, avvia, set eco(x) { eco = x && { m: x, t: orario }; }, finita, grafica, aria, specchio, sole, ren, apri, scegli, premi, P, um, gente, guarda, io, mani, ogg, stato, fossi, avanza(s, fps = 30) { ren.setAnimationLoop(null); const n = Math.round(s * fps); for (let i = 0; i < n; i++) passo(1 / fps, performance.now()); disegna(); aggiornaHud(); }, get modo() { return modo; }, get t() { return t; } };
