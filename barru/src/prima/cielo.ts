// La volta del cielo: dall'alto non si vedeva mai, dagli occhi dell'eroe sì. Prende i colori
// dell'ora e del tempo già calcolati dal mondo, più nuvole che scorrono, sole, luna e stelle.
import * as THREE from 'three';

const VERT = 'varying vec3 d;void main(){d=position;gl_Position=(projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.)).xyww;}';
const FRAG = /* glsl */ `
uniform vec3 basso; uniform vec3 alto; uniform vec3 sole; uniform vec3 luce; uniform float notte; uniform float nubi; uniform float t;
varying vec3 d;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.3+3.)*.15+n(p*8.7)*.08;}
void main(){
  vec3 v=normalize(d); float y=max(v.y,0.);
  vec3 c=mix(basso,alto,smoothstep(0.1,.6,y));
  float s=max(dot(v,normalize(sole)),0.);
  // alone attorno al sole o alla luna, e il disco
  c+=luce*(pow(s,14.)*.16+pow(s,90.)*.35)*(1.-nubi*.7);
  float disco=smoothstep(.9988,.9993,s);
  float mari=mix(1.,.72+.4*n(v.xy*60.+v.z*40.),notte);
  c=mix(c,luce*mix(3.2,1.5,notte)*mari,disco*(1.-nubi*.8));
  if(notte>.05&&y>0.){
    vec2 q=v.xz/(.25+y)*46.; vec2 i=floor(q); float r=h(i);
    vec2 o=vec2(h(i+3.1),h(i+9.7))-.5; float a=length(fract(q)-.5-o*.6);
    c+=vec3(.75,.84,1.)*smoothstep(.09,0.,a)*step(.86,r)*(.55+.45*sin(t*2.+r*90.))*notte*smoothstep(.05,.3,y)*(1.-nubi);
  }
  vec2 p=v.xz/(y+.13)*1.1+vec2(t*.012,t*.005);
  float f=fbm(p),g=fbm(p+normalize(sole).xz*.16);
  float m=smoothstep(.62-nubi*.34,.86-nubi*.2,f)*smoothstep(.09,.3,y);
  vec3 nuv=mix(basso*1.05,luce*.55+basso*.75,clamp(.55+(f-g)*4.,0.,1.));
  c=mix(c,nuv,m*mix(.85,.5,notte));
  gl_FragColor=vec4(c,1.);
}`;

export class Cielo {
  readonly mesh: THREE.Mesh;
  private u = {
    basso: { value: new THREE.Color() }, alto: { value: new THREE.Color() }, sole: { value: new THREE.Vector3(0, 1, 0) },
    luce: { value: new THREE.Color() }, notte: { value: 0 }, nubi: { value: 0 }, t: { value: 0 },
  };
  constructor() {
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false });
    mat.userData.steady = true;
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -100;
  }
  aggiorna(t: number, nebbia: THREE.Color, sky: THREE.Color, dir: THREE.Vector3, key: THREE.Color, notte: number, scuro: number) {
    const u = this.u;
    u.t.value = t;
    u.basso.value.copy(nebbia);
    // allo zenit il blu dell'ora, che col brutto tempo torna grigio come l'orizzonte
    u.alto.value.copy(sky).multiply(BLU).multiplyScalar(1 - notte * 0.86).lerp(nebbia, Math.min(0.85, scuro * 3));
    u.sole.value.copy(dir);
    u.luce.value.copy(key);
    u.notte.value = notte;
    u.nubi.value = Math.min(1, scuro * 3.2);
  }
}
const BLU = new THREE.Color(0.42, 0.62, 0.95);
