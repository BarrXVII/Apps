// Gli abitanti: camminano, chiacchierano, salutano, scappano dalle magie, volano e si rialzano.
import * as THREE from 'three';
import { alt, base, comuni, fiumeZ, PIAZZA, viaX, viaZ } from './terra.js';
import { box, cil, pezzo, palla, fondi, materia, LEGNO } from './oggetti.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = () => Math.random() - 0.5, uno = a => a[Math.random() * a.length | 0], ico = (r, c, o) => pezzo(new THREE.SphereGeometry(r, 14, 10), c, o);
const NOMI = ['Rosa', 'Nando', 'Tilde', 'Gino', 'Bianca', 'Ettore', 'Mirta', 'Elio', 'Nives', 'Ugo', 'Fosca', 'Berto', 'Alma', 'Dino', 'Lia', 'Oreste', 'Iole', 'Pino'];
const FRASI = ['Bella giornata, eh? Speriamo che duri.', 'Sei tu il mago? Occhio al mio tetto!', 'Il pane di oggi è venuto benissimo.', 'Oltre il ponte c’è il vecchio castello.', 'Ho appena finito di dipingere casa…', 'Mio nonno diceva che i draghi dormono nelle nuvole.', 'Se fai il fiume, fallo lontano dall’orto.', 'Hai visto le stelle viola, l’altra notte?', 'Il mulino gira sempre, anche senza vento.', 'Mi fai vedere una magia? Una piccola!'];
const DOPO = ['Ma sei impazzito?!', 'La mia casa! Anzi… bello, rifallo.', 'Ho visto tutta la vita passarmi davanti.', 'Lo racconterò ai miei nipoti!', 'Per fortuna basta un tocco e torna tutto a posto.'];
const PELLE = [0xf0c0a0, 0xd89a74, 0xa86a48, 0x7a4a34], VESTI = [0xc84a4a, 0x4a7ac8, 0x4a9a5a, 0xd89a3a, 0x8a5ac0, 0x3a9a9a, 0xd86a9a, 0x8a6a4a], CAPELLI = [0x3a2418, 0x8a4a20, 0xd8a840, 0x9a9aa0, 0x1a1420];

function persona(i) { // guarda verso +z
  const pe = PELLE[i * 7 % 4], ve = VESTI[i % 8], ca = CAPELLI[i * 3 % 5], gonna = i % 2 === 0, p = [];
  p.push(cil(0.17, gonna ? 0.36 : 0.23, gonna ? 0.62 : 0.44, 14, ve, { p: [0, gonna ? 0.68 : 0.78, 0] }), cil(0.14, 0.185, 0.32, 14, i % 3 ? 0xf0e8d8 : ve, { p: [0, 1.08, 0] }), cil(0.19, 0.19, 0.07, 14, 0x5a3a28, { p: [0, 0.98, 0] }), cil(0.065, 0.07, 0.12, 8, pe, { p: [0, 1.27, 0] }));
  if (i % 3) p.push(box(0.2, 0.34, 0.03, ve, { p: [0, 1.05, 0.165] })); if (gonna && i % 4 === 0) p.push(box(0.3, 0.48, 0.03, 0xf4ecdc, { p: [0, 0.68, 0.3], r: [-0.28, 0, 0] }));
  const t = ico(0.215, pe, { p: [0, 1.5, 0] }); p.push(t, ico(0.04, pe, { p: [0, 1.47, 0.215] }));
  for (const s of [-1, 1]) p.push(ico(0.032, 0x1a1420, { p: [s * 0.08, 1.525, 0.19] }), ico(0.011, 0xffffff, { p: [s * 0.08 + 0.012, 1.54, 0.219] }), box(0.075, 0.016, 0.02, ca, { p: [s * 0.08, 1.585, 0.195], r: [0, 0, -s * 0.12] }), ico(0.03, 0xe88a7a, { p: [s * 0.125, 1.455, 0.165] }));
  p.push(box(0.08, 0.016, 0.02, 0x8a3a34, { p: [0, 1.415, 0.198] }), pezzo(new THREE.SphereGeometry(0.232, 14, 8, 0, 6.3, 0, 1.45), ca, { p: [0, 1.53, -0.025], r: [-0.28, 0, 0] }));
  if (gonna) { p.push(ico(0.12, ca, { p: [0, 1.56 + (i % 4 ? 0 : 0.14), -0.22] })); if (i % 4) p.push(pezzo(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), ca, { p: [0, 1.33, -0.21] })); } else if (i % 4 === 1) p.push(pezzo(new THREE.SphereGeometry(0.15, 10, 8), ca, { p: [0, 1.385, 0.1] }));
  if (i % 5 === 1) p.push(cil(0.4, 0.42, 0.035, 16, 0xd8b050, { a: LEGNO, p: [0, 1.65, 0] }), cil(0.17, 0.22, 0.17, 12, 0xd8b050, { a: LEGNO, p: [0, 1.74, 0] }), cil(0.222, 0.222, 0.05, 12, ve, { p: [0, 1.68, 0] })); else if (i % 5 === 3) p.push(pezzo(new THREE.ConeGeometry(0.2, 0.36, 10), ve, { p: [0.02, 1.82, -0.05], r: [-0.3, 0, -0.1] })); else if (i % 5 === 4) p.push(cil(0.2, 0.17, 0.2, 10, 0xffffff, { p: [0, 1.76, 0] }));
  const br = [pezzo(new THREE.CapsuleGeometry(0.052, 0.2, 4, 8), i % 3 ? 0xf0e8d8 : ve, { p: [0, -0.13, 0] }), pezzo(new THREE.CapsuleGeometry(0.042, 0.16, 4, 8), pe, { p: [0, -0.33, 0] }), ico(0.056, pe, { p: [0, -0.46, 0] })], ga = [pezzo(new THREE.CapsuleGeometry(0.068, 0.34, 4, 8), gonna ? pe : 0x4a4050, { p: [0, -0.25, 0] }), box(0.13, 0.1, 0.24, 0x4a2e20, { p: [0, -0.52, 0.045] })];
  return [fondi(p), fondi(br), fondi(ga)];
}
const pecora = () => { const p = []; for (let i = 0; i < 6; i++) p.push(palla(0.3, 0xf4f0e8, { p: [Math.cos(i * 1.05) * 0.18, 0.62, Math.sin(i * 1.05) * 0.32] })); p.push(palla(0.34, 0xffffff, { p: [0, 0.72, 0] }), pezzo(new THREE.SphereGeometry(0.17, 12, 8), 0x3a3440, { p: [0, 0.76, 0.56] })); for (const s of [-1, 1]) { p.push(ico(0.03, 0xffffff, { p: [s * 0.08, 0.82, 0.69] }), box(0.14, 0.05, 0.08, 0x3a3440, { p: [s * 0.2, 0.82, 0.52] })); for (const z of [-0.25, 0.25]) p.push(cil(0.045, 0.045, 0.42, 6, 0x3a3440, { p: [s * 0.17, 0.2, z] })); } return fondi(p); };
const gallina = c => { const p = [ico(0.17, c, { p: [0, 0.26, 0] }), ico(0.1, c, { p: [0, 0.46, 0.13] }), pezzo(new THREE.ConeGeometry(0.035, 0.1, 6), 0xf0a030, { p: [0, 0.45, 0.26], r: [1.57, 0, 0] }), box(0.025, 0.09, 0.13, 0xd83030, { p: [0, 0.57, 0.13] }), pezzo(new THREE.ConeGeometry(0.1, 0.24, 6), c, { p: [0, 0.38, -0.2], r: [-0.7, 0, 0] })]; for (const s of [-1, 1]) p.push(ico(0.016, 0x1a1420, { p: [s * 0.075, 0.49, 0.17] }), cil(0.013, 0.013, 0.14, 5, 0xf0a030, { p: [s * 0.06, 0.06, 0] })); return fondi(p); };

export class Gente {
  constructor(scene, ogg, fumo, suono, quanti) {
    Object.assign(this, { scene, ogg, fumo, suono }); this.t = 0; this.g = []; this.dette = 0;
    const M = Array.from({ length: 10 }, (_, i) => persona(i)), mesh = (g, p, x = 0, y = 0) => { const m = new THREE.Mesh(g, materia); m.castShadow = true; m.position.set(x, y, 0); p.add(m); return m; };
    const nasce = (o, x, z) => { for (let k = 0; k < 40 && !this.libero(x, z, 0.5); k++) { x += R() * 5; z += R() * 5; } Object.assign(o, { x, z, y: base(x, z), yaw: Math.random() * 6.28, st: 'fermo', t: Math.random() * 3, casa: { x, z }, v: V(0, 0, 0), vel: 0, fase: Math.random() * 6, giro: 0 }); scene.add(o.o); this.g.push(o); };
    for (let i = 0; i < quanti; i++) { const [c, b, l] = M[i % 10], o = new THREE.Group(), corpo = new THREE.Group(), s = i % 6 === 5 ? 0.68 : 0.98 + R() * 0.12; o.add(corpo); mesh(c, corpo); const br = [-1, 1].map(k => mesh(b, corpo, k * 0.2, 1.2)), ga = [-1, 1].map(k => mesh(l, corpo, k * 0.09, 0.56)); o.scale.setScalar(s); const a = Math.random() * 6.28, c0 = i < quanti * 0.45, q = R() * 190; nasce({ o, corpo, br, ga, nome: NOMI[i % NOMI.length], tipo: 'persona', s }, c0 ? PIAZZA.x + Math.cos(a) * (3.5 + Math.random() * 6) : i & 1 ? viaX(q) + R() * 4 : q, c0 ? PIAZZA.z + Math.sin(a) * (3.5 + Math.random() * 6) : i & 1 ? q : viaZ(q) + R() * 4); }
    const P = pecora(), G = [gallina(0xf4f0e8), gallina(0xb8683a)]; for (let i = 0; i < 14; i++) { const pe = i < 7, o = new THREE.Group(), corpo = new THREE.Group(); o.add(corpo); mesh(pe ? P : G[i & 1], corpo); nasce({ o, corpo, br: [], ga: [], tipo: pe ? 'pecora' : 'gallina', s: 1 }, pe ? -24 + R() * 14 : 3 + R() * 16, pe ? 12 + R() * 12 : -1 + R() * 9); }
    // rondini
    const bg = new THREE.InstancedBufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.3, -1, 0, -0.35, 0, 0, 0.35, 1, 0, -0.35, 0, 0, -0.3], 3)); bg.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: 26 * 3 }, () => Math.random())), 3)); bg.instanceCount = 26;
    const u = new THREE.Mesh(bg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uT: comuni.uT, uC: comuni.uC, uUm: comuni.uUm }, vertexShader: 'attribute vec3 aI;uniform float uT;uniform vec4 uUm;void main(){float a=uT*(.16+aI.x*.12)+aI.y*6.28,r=18.+aI.z*50.;vec3 c=vec3(cos(a)*r+aI.x*30.-10.,15.+aI.y*13.+sin(uT*.5+aI.z*9.)*2.+dot(uUm,vec4(1.))*50.,sin(a)*r-14.);vec3 f=vec3(-sin(a),0.,cos(a)),s=vec3(cos(a),0.,sin(a));vec3 p=position*.5;p.y+=abs(p.x)*sin(uT*(9.+aI.x*5.)+aI.y*9.)*.8;gl_Position=projectionMatrix*viewMatrix*vec4(c+f*p.z+s*p.x+vec3(0.,p.y,0.),1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.05,.06,.13,1.);}' })); u.frustumCulled = false; scene.add(u);
  }
  libero(x, z, r) { return Math.abs(z - fiumeZ(x)) > 9 && this.ogg.blocchi.every(b => b.gira || b.h < 0.5 || Math.hypot(b.mesh.position.x - x, b.mesh.position.z - z) > Math.min(b.largo * 0.95, b.r) + r); }
  spavento(p, r) { for (const g of this.g) if (g.st !== 'vola' && g.st !== 'terra' && Math.hypot(g.x - p.x, g.z - p.z) < r) { if (g.st !== 'scappa') g.salto = 1; g.st = 'scappa'; g.t = 4 + Math.random() * 3; g.da = p.clone(); } }
  /** Chi viene preso vola via, rotola e si rialza un po' stordito. */
  travolgi(p, r, f = 9) { for (const g of this.g) if (g.st !== 'vola') { const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d < r) { g.st = 'vola'; g.v.set(dx / (d || 1) * f * (0.7 + Math.random() * 0.5), f * (0.7 + Math.random() * 0.4), dz / (d || 1) * f * (0.7 + Math.random() * 0.5)); g.giro = 5 + Math.random() * 6; g.colpito = true; } } }
  /** La persona più vicina a chi gioca, se è a portata di voce. */
  voce(io) { let m = 3.6, q = null; for (const g of this.g) if (g.tipo === 'persona' && (g.st === 'fermo' || g.st === 'saluta' || g.st === 'va')) { const d = Math.hypot(g.x - io.x, g.z - io.z); if (d < m) { m = d; q = g; } } if (!q) return ''; if (q.st !== 'saluta') { q.st = 'saluta'; q.t = 4; q.frase = q.colpito ? uno(DOPO) : uno(FRASI); this.suono.voce(q.s); } return `${q.nome}: ${q.frase}`; }
  passo(dt, io) {
    this.t += dt; const gh = comuni.uGh.value;
    for (const g of this.g) {
      const dg = Math.hypot(g.x - io.x, g.z - io.z); g.o.visible = dg < 95; if (dg > 110 && g.st !== 'vola') continue; g.t -= dt; const gelo = gh.w > 0.5 && Math.hypot(g.x - gh.x, g.z - gh.y) < gh.z - 2 && g.st !== 'vola'; if (gelo) { if (!g.gelo) { g.gelo = true; this.fumo.scintille(V(g.x, g.y + 1, g.z), 14, 2, [0.7, 1.2, 1.6], 0.12); } continue; } if (g.gelo) { g.gelo = false; g.st = 'scappa'; g.t = 3; g.da = V(gh.x, 0, gh.y); }
      const suolo = Math.max(alt(g.x, g.z), -2.2), an = g.tipo !== 'persona'; let v = 0;
      if (g.st === 'vola') { g.v.y -= 15 * dt; g.x += g.v.x * dt; g.z += g.v.z * dt; g.y += g.v.y * dt; g.corpo.rotation.x += g.giro * dt; if (g.y < suolo && g.v.y < 0) { g.y = suolo; if (g.v.y < -5) { g.v.multiplyScalar(0.45); g.v.y = 3.2; this.fumo.polvere(V(g.x, g.y, g.z), 4, 0.4, [0.7, 0.62, 0.5]); } else { g.st = 'terra'; g.t = 1.6 + Math.random(); g.corpo.rotation.x = -Math.PI / 2; } } }
      else if (g.st === 'terra') { g.corpo.position.y = 0.2; if (Math.random() < dt * 5) this.fumo.nasci(g.x + R() * 0.5, g.y + 0.7, g.z + R() * 0.5, V(R(), 0.6, R()), [1.6, 1.3, 0.4], 0.8, 0.13, 0.05, 1, 1, 0, 0.5); if (g.t < 0) { g.st = 'scappa'; g.t = 3; g.da ||= V(io.x, 0, io.z); g.corpo.rotation.x = 0; } }
      else {
        g.corpo.position.y = 0;
        if (g.st === 'scappa') { v = an ? 3.4 : 4.2; const a = Math.atan2(g.x - g.da.x, g.z - g.da.z) + Math.sin(g.fase + this.t * 1.3) * 0.7; g.gira = a; if (g.t < 0) { g.st = 'fermo'; g.t = 1; } }
        else if (g.st === 'saluta') { g.gira = Math.atan2(io.x - g.x, io.z - g.z); if (g.t < 0 && dg > 4) g.st = 'fermo'; else if (g.t < -3) { g.st = 'va'; g.t = 0; } }
        else if (g.st === 'va') { v = an ? 0.6 : 1.25; if (g.meta) { g.gira = Math.atan2(g.meta.x - g.x, g.meta.z - g.z); if (Math.hypot(g.meta.x - g.x, g.meta.z - g.z) < 0.5) g.t = -1; } if (g.t < 0) { g.st = 'fermo'; g.t = 1.5 + Math.random() * 5; const w = !an && this.g.find(q => q !== g && q.tipo === 'persona' && q.st === 'fermo' && Math.hypot(q.x - g.x, q.z - g.z) < 2.6); if (w) { g.con = w; w.con = g; g.t = w.t = 6 + Math.random() * 5; } } }
        else { if (g.con) { g.gira = Math.atan2(g.con.x - g.x, g.con.z - g.z); if (g.con.st !== 'fermo') g.con = null; } if (g.t < 0) { g.con = null; g.st = 'va'; g.t = 5 + Math.random() * 8; const a = Math.random() * 6.28, r = 3 + Math.random() * 11; g.meta = { x: g.casa.x + Math.cos(a) * r, z: g.casa.z + Math.sin(a) * r }; if (!this.libero(g.meta.x, g.meta.z, 0.4)) { g.st = 'fermo'; g.t = 0.4; } } }
        if (g.gira !== undefined) { let d = g.gira - g.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += d * (1 - Math.exp(-dt * 7)); }
        g.vel += (v - g.vel) * (1 - Math.exp(-dt * 6));
        if (g.vel > 0.05) { const nx = g.x + Math.sin(g.yaw) * g.vel * dt, nz = g.z + Math.cos(g.yaw) * g.vel * dt; if (this.libero(nx, nz, 0.25) || !this.libero(g.x, g.z, 0.25)) { g.x = nx; g.z = nz; } else { g.yaw += 2.4 * dt * (g.fase > 3 ? 1 : -1); if (g.st === 'va') g.t -= dt * 3; } }
        g.salto = Math.max(0, (g.salto || 0) - dt * 2.6); g.y += (suolo - g.y) * (1 - Math.exp(-dt * 14)); g.fase = (g.fase + dt * g.vel * 5.2);
        const f = this.t + g.casa.x, p = Math.sin(g.fase * 1.4), k = Math.min(1, g.vel / 1.2) * (0.5 + g.vel * 0.12);
        g.corpo.position.y = Math.abs(p) * 0.05 * k * (an ? 2.4 : 1) + Math.sin(g.salto * Math.PI) * 0.45; g.corpo.rotation.set(g.st === 'scappa' ? 0.16 : 0, 0, p * 0.05 * k); g.corpo.scale.y = 1 + Math.sin(f * 2.1) * 0.009;
        if (!an) { const pa = g.st === 'scappa', par = g.con && Math.sin(f * 0.9 + g.fase) > 0; g.ga.forEach((m, i) => m.rotation.x = (i ? 1 : -1) * p * k * 1.1); g.br.forEach((m, i) => { const s = i ? 1 : -1; m.rotation.set(pa ? -2.8 + Math.sin(this.t * 17 + i * 2) * 0.35 : -s * p * k + (par ? -0.9 + Math.sin(f * 5 + i) * 0.35 : 0), 0, s * (pa ? 0.35 : 0.13)); if (g.st === 'saluta' && i && g.t > 1.5) m.rotation.set(-2.7, 0, 0.35 + Math.sin(this.t * 10) * 0.35); }); }
        else if (g.st === 'fermo' && g.tipo === 'gallina') g.corpo.rotation.x = Math.max(0, Math.sin(f * 5)) * 0.6;
      }
      g.o.position.set(g.x, g.y, g.z); g.o.rotation.y = g.yaw;
    }
  }
}
