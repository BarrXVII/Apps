// Il pesce appena preso, in 3D: appeso all'amo, guizza, gocciola e brilla del colore della sua
// rarità. Disegnato a bassa risoluzione e ingrandito a pixel netti come il resto del gioco.
// Il corpo è un solido di rotazione con i colori della specie dipinti vertice per vertice
// (dorso, ventre, strisce o macchie), e si piega davvero quando la coda sbatte.
import * as THREE from 'three';
import { FISH_DEF, sizeK, type FishDef } from '../game/fish';

export interface CatchPreview {
  canvas: HTMLCanvasElement;
  dispose(): void;
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Profilo del corpo (raggio lungo l'asse, dalla bocca alla coda) secondo la forma della specie. */
function profile(f: FishDef): { len: number; pts: THREE.Vector2[] } {
  const len = f.shape === 'lungo' ? 2.3 : f.shape === 'tondo' ? 1.5 : 1.8;
  const fat = f.shape === 'lungo' ? 0.25 : f.shape === 'tondo' ? 0.42 : 0.3;
  const pts: THREE.Vector2[] = [];
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    // muso arrotondato, pancia piena verso un terzo, poi si stringe fino al peduncolo della coda
    const r = fat * Math.pow(Math.sin(Math.min(1, u * 1.08) * Math.PI), 0.75) * (1 - 0.55 * u) + (i === 0 || i === N ? 0 : 0.02);
    pts.push(new THREE.Vector2(Math.max(0.001, r), u * len));
  }
  return { len, pts };
}

/** Pinna fatta di raggi: un ventaglio sottile con il bordo frastagliato. */
function finGeo(w: number, hgt: number, rays: number, fork = 0): THREE.BufferGeometry {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  for (let i = 0; i <= rays; i++) {
    const u = i / rays;
    const notch = fork ? Math.abs(Math.cos(u * Math.PI)) * fork + (1 - fork) : 1;
    const jag = i % 2 ? 0.86 : 1;
    sh.lineTo(u * w, hgt * notch * jag * (0.6 + 0.4 * Math.sin(u * Math.PI * 0.9 + 0.2)));
  }
  sh.lineTo(w, 0);
  sh.lineTo(0, 0);
  return new THREE.ShapeGeometry(sh, 2);
}

export function catchPreview(id: string, kg: number, rarityColor: string, w = 200, hgt = 150): CatchPreview | null {
  const f = FISH_DEF[id];
  if (!f) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'catch-3d';
  canvas.width = w;
  canvas.height = hgt;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(w, hgt, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, w / hgt, 0.1, 40);
  cam.position.set(0, -0.1, 4.6);
  cam.lookAt(0, -0.25, 0);
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#1a2a3a', 1.2));
  const key = new THREE.DirectionalLight('#fff4e0', 2.6);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7fc8ff', 1.6);
  rim.position.set(-3, 1, -2);
  scene.add(rim);
  const tint = new THREE.PointLight(rarityColor, 5, 5, 1.5);
  tint.position.set(0, -0.4, 1.4);
  scene.add(tint);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // ── texture morbide: alone, goccia, stellina ──
  const soft = (draw: (g: CanvasRenderingContext2D) => void, size = 32) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d')!);
    const t = keep(new THREE.CanvasTexture(c));
    t.magFilter = THREE.NearestFilter;
    return t;
  };
  const haloTex = soft((g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffffbb');
    gr.addColorStop(0.4, '#ffffff44');
    gr.addColorStop(1, '#ffffff00');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }, 64);
  const dropTex = soft((g) => {
    const gr = g.createRadialGradient(13, 12, 1, 16, 16, 14);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.35, '#bfe8ffee');
    gr.addColorStop(1, '#5aa8ff00');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(16, 2);
    g.quadraticCurveTo(28, 18, 16, 30);
    g.quadraticCurveTo(4, 18, 16, 2);
    g.fill();
  });
  const starTex = soft((g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(15, 4, 2, 24);
    g.fillRect(4, 15, 24, 2);
    g.fillStyle = '#ffffffaa';
    g.fillRect(13, 13, 6, 6);
    g.fillStyle = '#ffffff55';
    g.fillRect(10, 10, 12, 12);
  });

  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: haloTex, color: rarityColor, transparent: true, depthWrite: false, toneMapped: false })));
  halo.scale.setScalar(3.6);
  halo.position.set(0, -0.4, -1.2);
  scene.add(halo);

  // ── il pesce ──
  const { len, pts } = profile(f);
  const bodyGeo = keep(new THREE.LatheGeometry(pts, 14));
  // asse del tornio (y) → asse del pesce (x, bocca a 0, coda a -len); schiacciato sui fianchi
  bodyGeo.rotateZ(Math.PI / 2);
  bodyGeo.scale(1, 1, f.shape === 'tondo' ? 0.55 : 0.6);
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  const base = Float32Array.from(pos.array as Float32Array);
  const colors = new Float32Array(pos.count * 3);
  const cBody = new THREE.Color(f.body);
  const cBelly = new THREE.Color(f.belly);
  const cDark = cBody.clone().multiplyScalar(0.55);
  const cGlow = new THREE.Color(f.fin);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const along = -x / len; // 0 bocca, 1 coda
    const up = THREE.MathUtils.smoothstep(y, -0.12, 0.14);
    tmp.copy(cBelly).lerp(cBody, up);
    if (f.pattern === 'strisce' && up > 0.3 && Math.sin(along * 26) > 0.35) tmp.lerp(cDark, 0.75);
    if (f.pattern === 'macchie' && hash(Math.round(along * 22), Math.round((y + z) * 18)) > 0.78) tmp.lerp(cDark, 0.8);
    if (f.pattern === 'scaglie' && (Math.round(along * 30) + Math.round(Math.atan2(y, z) * 5)) % 2 === 0) tmp.multiplyScalar(0.86);
    if (f.pattern === 'luce' && Math.abs(y) < 0.05 && Math.sin(along * 40) > 0.2) tmp.copy(cGlow).multiplyScalar(1.6);
    if (f.pattern === 'oro') tmp.lerp(new THREE.Color('#fff6c0'), 0.25 * Math.max(0, Math.sin(along * 18 + y * 9)));
    colors.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const shiny = f.pattern === 'oro';
  const bodyMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: shiny ? 0.25 : 0.45, metalness: shiny ? 0.65 : 0.12, emissive: f.pattern === 'luce' ? cGlow : new THREE.Color('#000'), emissiveIntensity: f.pattern === 'luce' ? 0.25 : 0 }));
  const body = new THREE.Mesh(bodyGeo, bodyMat);

  const finMat = keep(new THREE.MeshStandardMaterial({ color: f.fin, side: THREE.DoubleSide, transparent: true, opacity: 0.88, roughness: 0.6, flatShading: true, emissive: f.pattern === 'luce' ? cGlow : new THREE.Color('#000'), emissiveIntensity: f.pattern === 'luce' ? 0.5 : 0 }));
  const fat = Math.max(...pts.map((p) => p.x));
  // coda biforcuta: un gruppo che sbatte attaccato al peduncolo
  const tail = new THREE.Group();
  tail.position.x = -len + 0.04;
  // due lobi che partono dal peduncolo e si aprono all'indietro, uno in su e uno in giù
  const lobe = 0.5 * (len / 1.8) + fat * 0.4;
  const tailGeo = keep(finGeo(lobe, lobe * 0.42, 7));
  const tailTop = new THREE.Mesh(tailGeo, finMat);
  tailTop.rotation.z = Math.PI - 0.62;
  const tailBot = new THREE.Mesh(tailGeo, finMat);
  tailBot.rotation.z = Math.PI + 0.62;
  tailBot.scale.y = -1;
  tail.add(tailTop, tailBot);
  // pinna dorsale e ventrale
  const dorsalGeo = keep(finGeo(len * (f.shape === 'lungo' ? 0.5 : 0.38), 0.22 + fat * 0.35, 9));
  const dorsal = new THREE.Mesh(dorsalGeo, finMat);
  dorsal.position.set(-len * (f.shape === 'lungo' ? 0.72 : 0.62), fat * 0.82, 0);
  const anal = new THREE.Mesh(keep(finGeo(len * 0.22, 0.14 + fat * 0.2, 6)), finMat);
  anal.rotation.x = Math.PI;
  anal.position.set(-len * 0.74, -fat * 0.7, 0);
  // pinne pettorali, una per lato, che remano
  const pecGeo = keep(finGeo(0.28, 0.16, 5));
  const pecL = new THREE.Mesh(pecGeo, finMat);
  pecL.position.set(-len * 0.24, -fat * 0.25, fat * 0.5);
  pecL.rotation.set(0.4, 0, Math.PI + 0.5);
  const pecR = new THREE.Mesh(pecGeo, finMat);
  pecR.position.set(-len * 0.24, -fat * 0.25, -fat * 0.5);
  pecR.rotation.set(-0.4, 0, Math.PI + 0.5);
  // occhi: bulbo chiaro, iride, pupilla e un punto di luce
  const eyeGeo = keep(new THREE.SphereGeometry(0.07 + fat * 0.08, 8, 6));
  const pupGeo = keep(new THREE.SphereGeometry(0.045 + fat * 0.05, 8, 6));
  const glintGeo = keep(new THREE.SphereGeometry(0.016 + fat * 0.012, 4, 3));
  const eyeMat = keep(new THREE.MeshStandardMaterial({ color: f.pattern === 'luce' ? '#d8fff4' : '#f2ecd0', roughness: 0.3 }));
  const pupMat = keep(new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.15, metalness: 0.3 }));
  const glintMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const eyes = new THREE.Group();
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(-len * 0.1, fat * 0.3, s * fat * 0.42);
    const p = new THREE.Mesh(pupGeo, pupMat);
    p.position.set(0.012, 0.004, s * 0.05);
    const gl = new THREE.Mesh(glintGeo, glintMat);
    gl.position.set(0.03, 0.03, s * 0.08);
    e.add(p, gl);
    eyes.add(e);
  }
  // branchie: un arco più scuro dietro l'occhio
  const gillGeo = keep(new THREE.TorusGeometry(fat * 0.55, 0.012, 3, 10, Math.PI * 0.8));
  const gillMat = keep(new THREE.MeshStandardMaterial({ color: cDark, roughness: 0.7 }));
  for (const s of [1, -1]) {
    const gill = new THREE.Mesh(gillGeo, gillMat);
    gill.position.set(-len * 0.2, -fat * 0.05, s * fat * 0.36);
    gill.rotation.set(0, s > 0 ? 0.25 : -0.25, Math.PI * 0.6);
    eyes.add(gill);
  }

  const fish = new THREE.Group();
  fish.add(body, tail, dorsal, anal, pecL, pecR, eyes);
  // un pesce grosso per la sua specie si vede un po' più grande
  const big = sizeK(id, kg);
  const fit = 2.3 / len;
  fish.scale.setScalar(fit * (0.86 + 0.22 * big));

  // ── amo e lenza ──
  const hookMat = keep(new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 0.95, roughness: 0.22 }));
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.34, 0),
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0.02, -0.08, 0),
    new THREE.Vector3(0.11, -0.1, 0),
    new THREE.Vector3(0.15, -0.02, 0),
    new THREE.Vector3(0.12, 0.05, 0),
  ]);
  const hookGeo = keep(new THREE.TubeGeometry(hookCurve, 18, 0.014, 5, false));
  const hook = new THREE.Mesh(hookGeo, hookMat);
  const eyeRing = new THREE.Mesh(keep(new THREE.TorusGeometry(0.028, 0.01, 4, 8)), hookMat);
  eyeRing.position.y = 0.36;
  hook.add(eyeRing);
  const barb = new THREE.Mesh(keep(new THREE.ConeGeometry(0.018, 0.06, 4)), hookMat);
  barb.position.set(0.12, 0.07, 0);
  barb.rotation.z = 0.5;
  hook.add(barb);
  // il gruppo che dondola: amo in cima, il pesce appeso per la bocca, testa in su
  const rigTop = new THREE.Group();
  rigTop.position.y = 1.15;
  const swing = new THREE.Group();
  rigTop.add(swing);
  hook.position.y = -0.36;
  swing.add(hook);
  const hang = new THREE.Group();
  hang.position.set(0.1, -0.42, 0);
  hang.rotation.z = Math.PI / 2; // bocca in alto
  hang.add(fish);
  swing.add(hang);
  scene.add(rigTop);
  const lineGeo = keep(new THREE.BufferGeometry());
  const LINE_N = 16;
  const linePos = new Float32Array(LINE_N * 3);
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const line = new THREE.Line(lineGeo, keep(new THREE.LineBasicMaterial({ color: '#e8f0ff', transparent: true, opacity: 0.85 })));
  scene.add(line);

  // ── gocce, schizzi e scintille ──
  const dropMat = keep(new THREE.SpriteMaterial({ map: dropTex, transparent: true, depthWrite: false }));
  const starMat = keep(new THREE.SpriteMaterial({ map: starTex, color: rarityColor, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  type P = { s: THREE.Sprite; vx: number; vy: number; life: number; max: number; size: number; spin: number };
  const parts: P[] = [];
  const spawn = (mat: THREE.SpriteMaterial, x: number, y: number, vx: number, vy: number, life: number, size: number, spin = 0) => {
    if (parts.length > 70) return;
    const s = new THREE.Sprite(mat.clone());
    disposables.push(s.material);
    s.position.set(x, y, 0.5);
    s.scale.setScalar(size);
    scene.add(s);
    parts.push({ s, vx, vy, life, max: life, size, spin });
  };
  const tmpV = new THREE.Vector3();
  const tailWorld = () => tail.getWorldPosition(tmpV);
  // lo schizzo dell'uscita dall'acqua
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * (0.15 + Math.random() * 0.7);
    const v = 1.6 + Math.random() * 2.2;
    spawn(dropMat, (Math.random() - 0.5) * 0.6, -1.6, Math.cos(a) * v, Math.sin(a) * v, 0.8 + Math.random() * 0.5, 0.1 + Math.random() * 0.1);
  }

  let t = 0;
  let raf = 0;
  let last = performance.now();
  let dripT = 0;
  let starT = 0;
  const rare = (f.pattern === 'oro' ? 3 : 0) + big;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    // tirato su dall'acqua con uno strattone, poi dondola sulla lenza
    const pull = Math.min(1, t / 0.7);
    const ease = 1 + 2.4 * Math.pow(pull - 1, 3) + 1.4 * Math.pow(pull - 1, 2);
    rigTop.position.y = 1.15 - (1 - ease) * 3;
    // il guizzo: forte all'inizio, poi si calma ma non si ferma mai del tutto
    const fury = 0.35 + 0.65 * Math.exp(-t * 0.9);
    swing.rotation.z = Math.sin(t * 2.1) * 0.16 * fury + Math.sin(t * 5.3) * 0.04;
    hang.rotation.y = Math.sin(t * 1.3) * 0.55; // gira piano mostrando i fianchi
    const flap = Math.sin(t * (9 + 6 * fury)) * fury;
    // il corpo si piega: più si va verso la coda, più si sposta
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const along = Math.max(0, -x / len);
      pos.setZ(i, base[i * 3 + 2] + Math.sin(t * (9 + 6 * fury) - along * 3.2) * fury * 0.22 * along * along);
    }
    pos.needsUpdate = true;
    bodyGeo.computeVertexNormals();
    tail.rotation.y = flap * 0.7;
    tail.position.z = Math.sin(t * (9 + 6 * fury) - 3.2) * fury * 0.22;
    pecL.rotation.y = Math.sin(t * 7) * 0.4;
    pecR.rotation.y = -Math.sin(t * 7) * 0.4;
    dorsal.rotation.x = Math.sin(t * 4) * 0.08;
    // la lenza sale dall'amo fuori dal quadro, con una curva che segue il dondolio
    const top = new THREE.Vector3(0, 0.36, 0);
    eyeRing.getWorldPosition(top);
    for (let i = 0; i < LINE_N; i++) {
      const u = i / (LINE_N - 1);
      linePos[i * 3] = top.x * (1 - u) + Math.sin(u * Math.PI) * swing.rotation.z * -0.6;
      linePos[i * 3 + 1] = top.y + u * 3;
      linePos[i * 3 + 2] = 0;
    }
    lineGeo.attributes.position.needsUpdate = true;
    // l'acqua che gocciola dalla coda e dai fianchi
    dripT -= dt;
    if (dripT <= 0 && t > 0.3) {
      dripT = 0.09 + Math.random() * 0.12;
      const tw = tailWorld();
      spawn(dropMat, tw.x + (Math.random() - 0.5) * 0.3, tw.y + (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.4, -0.2, 0.9, 0.06 + Math.random() * 0.05);
    }
    // stelline del colore della rarità attorno ai pesci preziosi o grossi
    starT -= dt;
    if (starT <= 0 && t > 0.5 && rare > 0.45) {
      starT = 0.25 / Math.max(0.5, rare);
      const a = Math.random() * Math.PI * 2;
      const r = 0.7 + Math.random() * 0.8;
      spawn(starMat, Math.cos(a) * r, -0.3 + Math.sin(a) * r, 0, 0.15, 0.7 + Math.random() * 0.4, 0.14 + Math.random() * 0.12, (Math.random() - 0.5) * 4);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.s);
        p.s.material.dispose();
        parts.splice(i, 1);
        continue;
      }
      const isDrop = p.spin === 0;
      if (isDrop) p.vy -= 6 * dt;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      const k = p.life / p.max;
      p.s.material.opacity = isDrop ? Math.min(1, k * 2) : Math.sin(k * Math.PI);
      p.s.material.rotation += p.spin * dt;
      p.s.scale.setScalar(p.size * (isDrop ? 1 : 0.5 + Math.sin(k * Math.PI)));
    }
    halo.material.opacity = 0.5 + Math.sin(t * 2.6) * 0.15;
    halo.scale.setScalar(3.4 + Math.sin(t * 2.6) * 0.25);
    tint.intensity = 4 + Math.sin(t * 2.6) * 1.4;
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    canvas,
    dispose() {
      cancelAnimationFrame(raf);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
