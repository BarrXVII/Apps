// Le creature delle isole: animali, spiriti e macchine. Ognuna ha scheletro e sagoma sue, così si riconosce da lontano.
import * as THREE from 'three';
import { INCHIOSTRO, box, cil, doppia, giro, lama, pelle, sasso, sfera, toro, tubo, type Costruttore, type Osso } from './figure';
import { braccia, busto, gambe, mani, mix, ossa, s2 } from './persone';

const FERRO = '#c3ccde', FERRO_S = '#8792ad', LEGNO = '#a5683a', LEGNO_S = '#6d4028', CUOIO = '#8a5130', CUOIO_S = '#54332a', CORDA = '#d9b77a', ORO = '#ffc23c';

export const CREATURE: Record<string, Costruttore> = {
  /** medusa: cupola lucente con dentro una fiamma, faccia buona, tentacoli a riccioli */
  medusa(f, q) {
    f.osso('anca', 0, 1.5, 0).osso('busto', 0, 1.5, 0, 'anca').osso('testa', 0, 1.75, 0, 'busto');
    const T: [Osso, Osso, number, number][] = [['braccioS', 'manoS', 0.34, 0.16], ['braccioD', 'manoD', -0.34, 0.16], ['gambaS', 'gambaS2', 0.24, -0.26], ['gambaD', 'gambaD2', -0.24, -0.26], ['extra', 'extra2', 0, -0.02]];
    for (const [a, b, x, z] of T) f.osso(a, x, 1.42, z, 'anca').osso(b, x * 1.1, 0.95, z * 1.1, a);
    // cupola a spicchi: orlo ondulato che si stringe verso il basso
    const cup = (k: number, y0: number, h: number, fondo: number) => pelle(36, 12, (u, v) => { const a = -u * 6.2832, r = Math.sin(0.02 + v * fondo) * (1 + 0.045 * Math.cos(a * 8) * v * v), y = Math.cos(v * fondo); return [Math.sin(a) * r * k, y0 + y * h + 0.035 * Math.cos(a * 8) * v * v, Math.cos(a) * r * k]; });
    f.p('busto', cup(0.72, 1.55, 0.72, 1.95), q.base, { mat: 'pelle', netto: true }, 0.12).p('busto', cup(0.735, 1.57, 0.735, 0.72), q.chiaro, { mat: 'pelle', netto: true }, 0.35);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832 + 0.39; f.p('busto', tubo([0.25, 0.7, 1.15, 1.6, 1.9].map((v) => [Math.sin(a) * Math.sin(v) * 0.73, 1.55 + Math.cos(v) * 0.73, Math.cos(a) * Math.sin(v) * 0.73]), 0.024, 12, 5), '#eafcff', { netto: true }, 0.5); }
    for (const [x, y, z, r] of [[0.3, 2.06, 0.34, 0.08], [-0.38, 1.98, 0.3, 0.06], [0.1, 2.2, 0.22, 0.05], [-0.12, 2.16, -0.3, 0.09], [0.48, 1.85, -0.2, 0.07], [-0.5, 1.86, -0.18, 0.08]]) f.p('busto', sfera(r, 10), '#fff6c8', { x, y, z, s: 1 }, 0.8);
    // orlo: una collana di gocce
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832; f.p('busto', sfera(0.062, 9), i % 2 ? '#ffffff' : q.chiaro, { x: Math.sin(a) * 0.68, y: 1.28, z: Math.cos(a) * 0.68, sy: 1.5 }, 0.45); }
    // faccia
    for (const s of [1, -1]) { f.p('busto', sfera(0.115, 14), '#fffdf4', { x: s * 0.225, y: 1.57, z: 0.665, ry: s * 0.32, sz: 0.5, netto: true }, 0.45).p('busto', sfera(0.072, 12), INCHIOSTRO, { x: s * 0.215, y: 1.56, z: 0.715, ry: s * 0.32, sz: 0.4, netto: true }).p('busto', sfera(0.026, 8), '#ffffff', { x: s * 0.215 + 0.03, y: 1.6, z: 0.74, netto: true }, 1).p('busto', sfera(0.07, 10), '#ff9ab8', { x: s * 0.4, y: 1.44, z: 0.585, ry: s * 0.6, sz: 0.3, sy: 0.7, netto: true }, 0.3); }
    f.p('busto', tubo([[-0.075, 1.455, 0.71], [0, 1.42, 0.725], [0.075, 1.455, 0.71]], 0.016, 8, 5), INCHIOSTRO, { netto: true });
    // tentacoli: due metà, la seconda finisce a ricciolo
    for (const [a, b, x, z] of T) { const c = a === 'extra' ? '#fff0d0' : q.chiaro, k = a === 'extra' ? 1.35 : 1;
      f.p(a, tubo([[x, 1.5, z], [x * 1.12, 1.25, z * 1.12], [x * 1.1, 0.94, z * 1.1]], 0.085 * k, 10, 8), c, { mat: 'pelle' }, 0.2).p(b, tubo([[x * 1.1, 0.96, z * 1.1], [x * 1.25, 0.7, z * 1.2], [x * 1.1, 0.46, z * 1.3], [x * 0.85, 0.36, z * 1.2 + 0.05], [x * 0.8, 0.47, z * 1.1 + 0.08]], 0.06 * k, 14, 7), c, { mat: 'pelle' }, 0.25).p(b, sfera(0.085 * k, 10), '#fff6c8', { x: x * 0.8, y: 0.49, z: z * 1.1 + 0.08 }, 0.9); }
    f.p('testa', sfera(0.2, 12), '#fff3b0', { y: 1.3, sy: 1.3 }, 1).p('busto', new THREE.ConeGeometry(0.1, 0.26, 8), ORO, { y: 2.38, mat: 'oro' }).p('busto', toro(0.13, 0.035, 14), ORO, { y: 2.26, rx: 1.571, mat: 'oro' });
  },

  /** talpa: tonda e bassa, manone da scavo, elmetto con la lampada, zaino pieno di gemme */
  talpa(f, q) {
    const p = ossa(f, { anca: 0.42, gin: 0.24, hx: 0.17, passo: 0.05, vita: 0.62, tor: 0.86, sp: 0.98, sx: 0.32, collo: 1.02, testa: [0, 1.25, 0.12], br: 0.24, av: 0.22, largo: 0.5, rAnca: [0.3, 0.2, 0.27], rVita: [0.33, 0.29], rTor: [0.31, 0.22, 0.25], coscia: 0.13, polp: 0.1, cav: 0.085, spalla: 0.13, rBr: 0.1, rAv: 0.11, rCollo: 0.2, mano: 1.4, piede: 1.3, pancia: [0.6, 0.1, 0.3] });
    const PE = '#6a5468', PS = '#48384e', RO = '#ffa3a8', T = p.testa;
    const k = f.creta(0.044, { c: PE, m: 'pelo', k: 0.1, morbido: 0.1 }); busto(k, p, 0); braccia(k, p, 0.01, 2); gambe(k, p, 0, 2);
    k.cono('testa', [0, 1.05, 0.0], [0, T[1], T[2]], 0.27, 0.29).uovo('testa', [0, T[1], T[2]], [0.3, 0.28, 0.3]).cono('testa', [0, T[1] - 0.04, 0.3], [0, T[1] - 0.07, 0.62], 0.17, 0.085, { k: 0.12 }).uovo('testa', [0.11, T[1] - 0.12, 0.38], [0.11, 0.09, 0.14], { due: true }).macchia([0, 0.62, 0.4], 0.3, '#a48c98', 0.8).macchia([0, T[1] - 0.1, 0.55], 0.2, '#b598a0', 0.8).fine();
    // muso rosa, dentini, baffi, occhi piccoli e svegli
    f.p('testa', sfera(0.1, 12), RO, { y: T[1] - 0.04, z: 0.69, sx: 1.15, mat: 'pelle' }).p('testa', sfera(0.035, 8), '#ffffff', { x: -0.03, y: T[1] - 0.0, z: 0.77 }, 0.7);
    for (const s of [1, -1]) { f.p('testa', box(0.042, 0.075, 0.02, 0.008), '#fffbe8', { x: s * 0.024, y: T[1] - 0.18, z: 0.6, rx: 0.15 }); for (const d of [0, 1]) f.p('testa', tubo([[s * 0.07, T[1] - 0.08, 0.6], [s * 0.2, T[1] - 0.07 - d * 0.05, 0.62], [s * 0.31, T[1] - 0.03 - d * 0.1, 0.56]], 0.008, 6, 4), '#f0e0e6', {}); f.p('testa', sfera(0.055, 12), '#1a1020', { x: s * 0.15, y: T[1] + 0.07, z: 0.375, ry: s * 0.4, sz: 0.7 }).p('testa', sfera(0.018, 7), '#ffffff', { x: s * 0.15 + 0.018, y: T[1] + 0.092, z: 0.41 }, 1).p('testa', tubo([[s * 0.07, T[1] + 0.12, 0.4], [s * 0.15, T[1] + 0.155, 0.385], [s * 0.23, T[1] + 0.13, 0.32]], 0.018, 7, 5), PS, { mat: 'pelo' }); }
    // manone: palmo rosa largo e cinque unghie a pala
    { const [x, y, z] = p.P; f.creta(0.032, { c: RO, m: 'pelle', k: 0.04 }).cono('manoS', s2(p.P, 0, 0.07), p.P, 0.09, 0.1, { due: true }).uovo('polsoS', [x, y - 0.13, z + 0.01], [0.085, 0.16, 0.17], { due: true }).fine(); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.34; f.p('polsoS', lama([[-0.036, 0], [0.036, 0], [0.03, 0.15], [0, 0.23], [-0.03, 0.15]], 0.03, 0.01), '#fff2d2', { x, y: y - 0.24 - Math.cos(a) * 0.02, z: z + Math.sin(a) * 0.19, rx: Math.PI - a * 0.7, ry: 1.571 * 0, specchio: true, mat: 'liscio' }); } }
    // gilet della squadra, cintura, zaino
    f.creta(0.038, { c: q.base, m: 'stoffa', k: 0.05 }).uovo('busto', [0, 0.74, -0.01], [0.375, 0.36, 0.325]).uovo('busto', [0, 0.72, 0.36], [0.15, 0.7, 0.3], { via: true, k: 0.03 }).uovo('busto', [0, 1.1, 0.02], [0.3, 0.14, 0.3], { via: true, k: 0.03 }).uovo('busto', [0, 0.38, 0], [0.7, 0.14, 0.6], { via: true, k: 0.02 }).fine();
    f.p('anca', toro(0.325, 0.045, 24), CUOIO_S, { y: 0.5, rx: 1.571, sy: 0.9, mat: 'cuoio' }).p('anca', box(0.14, 0.12, 0.06, 0.025), ORO, { y: 0.5, z: 0.315, mat: 'oro' });
    f.p('extra', box(0.44, 0.42, 0.24, 0.09), CUOIO, { y: 0.84, z: -0.4, mat: 'cuoio' }).p('extra', box(0.46, 0.13, 0.27, 0.05), CUOIO_S, { y: 1.02, z: -0.4, mat: 'cuoio' }); for (const [x, c, r] of [[-0.12, '#7ff0c0', 0.3], [0.05, '#ff9ae0', -0.1], [0.16, '#8fd8ff', -0.45]] as [number, string, number][]) f.p('extra', lama([[-0.06, 0], [0.06, 0], [0.075, 0.13], [0, 0.24], [-0.075, 0.13]], 0.07, 0.015), c, { x, y: 1.05, z: -0.4, rz: r }, 0.5);
    // elmetto con lampada
    f.creta(0.034, { c: '#ffb52e', m: 'metallo', k: 0.03 }).uovo('testa', [0, T[1] + 0.13, T[2] - 0.02], [0.325, 0.27, 0.33]).uovo('testa', [0, T[1] + 0.12, T[2] + 0.04], [0.385, 0.035, 0.42], { k: 0.04 }).uovo('testa', [0, T[1] - 0.08, T[2]], [0.5, 0.19, 0.6], { via: true, k: 0.01 }).cono('testa', [0, T[1] + 0.4, 0.28], [0, T[1] + 0.38, -0.14], 0.035, 0.035).fine();
    f.p('testa', cil(0.1, 0.12, 0.09, 14), FERRO_S, { y: T[1] + 0.25, z: 0.41, rx: 1.3, mat: 'metallo' }).p('testa', sfera(0.088, 12), '#fff6b8', { y: T[1] + 0.255, z: 0.45, sz: 0.5, rx: -0.2 }, 1);
  },

  /** castoro: spalle strette, fianchi larghi, dentoni, coda a pagaia, berretto e mazzuolo */
  castoro(f, q) {
    const p = ossa(f, { anca: 0.58, gin: 0.32, hx: 0.17, passo: 0.05, vita: 0.78, tor: 1.03, sp: 1.17, sx: 0.27, collo: 1.25, testa: [0, 1.5, 0.08], br: 0.27, av: 0.25, largo: 0.36, rAnca: [0.29, 0.2, 0.25], rVita: [0.28, 0.24], rTor: [0.24, 0.2, 0.19], coscia: 0.15, polp: 0.1, cav: 0.075, spalla: 0.095, rBr: 0.08, rAv: 0.078, rCollo: 0.15, mano: 1.3, piede: 1.5, pancia: [0.72, 0.09, 0.27] });
    const PE = '#a5683c', PS = '#6e3f28', PA = '#e9c592', T = p.testa;
    const k = f.creta(0.044, { c: PE, m: 'pelo', k: 0.09, morbido: 0.1 }); busto(k, p, 0); braccia(k, p, 0.004, 2); gambe(k, p, 0.01, 2);
    k.cono('testa', [0, 1.24, 0], [0, T[1], 0.05], 0.18, 0.24).uovo('testa', [0, T[1] + 0.03, 0.04], [0.26, 0.27, 0.26]).uovo('testa', [0.105, T[1] - 0.1, 0.25], [0.13, 0.115, 0.14], { due: true, k: 0.05 }).uovo('testa', [0.215, T[1] + 0.22, -0.01], [0.075, 0.085, 0.045], { due: true, k: 0.03 }).uovo('testa', [0, T[1] - 0.2, 0.2], [0.11, 0.07, 0.1], { k: 0.05 }).macchia([0, 0.74, 0.34], 0.33, PA, 0.95).macchia([0.1, T[1] - 0.12, 0.37], 0.17, PA, 0.9, true).macchia([0.215, T[1] + 0.22, 0.05], 0.05, '#e59a86', 0.8, true).fine();
    f.p('testa', sfera(0.075, 12), '#3a2230', { y: T[1] - 0.0, z: 0.395, sx: 1.25, sy: 0.85 }).p('testa', sfera(0.022, 7), '#ffffff', { x: -0.03, y: T[1] + 0.03, z: 0.45 }, 0.8);
    for (const s of [1, -1]) f.p('testa', box(0.062, 0.13, 0.03, 0.014), '#fff6dc', { x: s * 0.034, y: T[1] - 0.235, z: 0.335, rx: 0.08, netto: true }).p('testa', sfera(0.07, 13), '#fffaf0', { x: s * 0.125, y: T[1] + 0.09, z: 0.235, sz: 0.7, ry: s * 0.3, netto: true }, 0.25).p('testa', sfera(0.045, 11), '#3a2018', { x: s * 0.122, y: T[1] + 0.088, z: 0.275, sz: 0.6, netto: true }).p('testa', sfera(0.016, 7), '#ffffff', { x: s * 0.122 + 0.016, y: T[1] + 0.108, z: 0.3, netto: true }, 1).p('testa', tubo([[s * 0.05, T[1] + 0.165, 0.29], [s * 0.13, T[1] + 0.195, 0.27], [s * 0.2, T[1] + 0.165, 0.2]], 0.022, 7, 5), PS, { mat: 'pelo' });
    // piedoni palmati
    { const [x, , z] = p.C; f.creta(0.036, { c: '#4a3038', m: 'cuoio', k: 0.05 }).uovo('piedeS', [x, 0.07, z], [0.1, 0.085, 0.12], { due: true }).filo('piedeS', [[x, 0.06, z], [x - 0.08, 0.04, z + 0.28]], [0.075, 0.045], { due: true }).filo('piedeS', [[x, 0.06, z], [x + 0.03, 0.04, z + 0.31]], [0.075, 0.045], { due: true }).filo('piedeS', [[x, 0.06, z], [x + 0.13, 0.04, z + 0.26]], [0.075, 0.045], { due: true }).uovo('piedeS', [x, -0.06, z], [0.5, 0.062, 0.6], { via: true, due: true, k: 0.01 }).fine(); }
    mani(f, p, '#5a3830', 'pelle');
    // coda a pagaia con le squame incrociate
    f.creta(0.04, { c: '#4a3240', m: 'scaglie', k: 0.06, morbido: 0.1 }).cono('extra2', [0, 0.5, -0.2], [0, 0.34, -0.42], 0.13, 0.085).uovo('extra2', [0, 0.27, -0.74], [0.2, 0.06, 0.36], { rx: 0.12, k: 0.1 }).fine();
    // grembiule da falegname, cintura con chiodi e metro
    f.creta(0.036, { c: q.base, m: 'stoffa', k: 0.05 }).uovo('busto', [0, 0.72, 0.075], [0.325, 0.33, 0.315]).uovo('busto', [0, 1.02, 0.04], [0.19, 0.16, 0.2]).uovo('busto', [0, 0.76, -0.25], [0.6, 0.7, 0.33], { via: true, k: 0.02 }).fine();
    f.p('busto', box(0.26, 0.14, 0.05, 0.025), q.scuro, { y: 0.66, z: 0.395, rx: 0.1, mat: 'stoffa' }).p('busto', cil(0.022, 0.022, 0.19, 7), ORO, { x: -0.06, y: 0.76, z: 0.4, mat: 'legno' }).p('busto', box(0.05, 0.16, 0.02, 0.008), FERRO, { x: 0.05, y: 0.76, z: 0.405, mat: 'metallo' }).p('busto', tubo([[0.12, 1.1, 0.17], [0.15, 1.2, 0.03], [0.11, 1.1, -0.17], [0.03, 0.84, -0.25]], 0.024, 12, 6), q.scuro, { specchio: true, mat: 'stoffa' });
    // berretto con la visiera e la matita dietro l'orecchio
    f.creta(0.034, { c: q.base, m: 'stoffa', k: 0.04 }).uovo('testa', [0, T[1] + 0.25, -0.0], [0.245, 0.15, 0.245]).uovo('testa', [0, T[1] + 0.215, 0.25], [0.17, 0.025, 0.15], { rx: 0.22 }).uovo('testa', [0, T[1] + 0.06, 0], [0.5, 0.12, 0.5], { via: true, k: 0.01 }).fine();
    f.p('testa', sfera(0.035, 8), q.chiaro, { y: T[1] + 0.4 }).p('testa', cil(0.018, 0.018, 0.3, 6), '#ffb52e', { x: -0.265, y: T[1] + 0.16, z: 0.1, rx: 1.35, mat: 'legno' }).p('testa', new THREE.ConeGeometry(0.018, 0.05, 6), '#3a2230', { x: -0.265, y: T[1] + 0.2, z: 0.27, rx: 1.35 });
    const [mx, my, mz] = p.M; // mazzuolo di legno cerchiato
    f.p('polsoD', cil(0.034, 0.038, 0.95, 10), LEGNO, { x: -mx, y: my, z: mz + 0.22, rx: 1.571, mat: 'legno' }).p('polsoD', cil(0.17, 0.17, 0.48, 16), '#c98a4a', { x: -mx, y: my, z: mz + 0.66, mat: 'legno' }); for (const s of [-1, 1]) f.p('polsoD', toro(0.172, 0.03, 18), FERRO_S, { x: -mx, y: my + s * 0.16, z: mz + 0.66, rx: 1.571, mat: 'metallo' }).p('polsoD', cil(0.145, 0.145, 0.02, 14), '#efc98f', { x: -mx, y: my + s * 0.245, z: mz + 0.66 });
  },

  /** granchio: guscio largo con piastre inchiodate e conchiglie, otto zampe, una chela più grossa */
  granchio(f, q) {
    f.osso('anca', 0, 0.62, 0).osso('busto', 0, 0.66, 0, 'anca').osso('testa', 0, 0.92, 0.42, 'busto').osso('braccioS', 0.62, 0.72, 0.38, 'busto').osso('manoS', 0.98, 0.78, 0.72, 'braccioS').osso('polsoS', 0.9, 0.9, 1.04, 'manoS').osso('braccioD', -0.62, 0.72, 0.38, 'busto').osso('manoD', -0.98, 0.78, 0.72, 'braccioD').osso('polsoD', -0.9, 0.9, 1.04, 'manoD')
      .osso('gambaS', 0.6, 0.62, 0.15, 'anca').osso('gambaS2', 0.6, 0.62, -0.25, 'anca').osso('gambaD', -0.6, 0.62, 0.15, 'anca').osso('gambaD2', -0.6, 0.62, -0.25, 'anca').osso('extra', 0, 1.1, -0.2, 'busto');
    const A = '#ef7a4a', B = '#ffb98a', S = '#b5452e';
    f.creta(0.05, { c: A, m: 'liscio', k: 0.08, morbido: 0.1 }).uovo('busto', [0, 0.7, 0.02], [0.84, 0.3, 0.6]).uovo('busto', [0, 0.62, 0.3], [0.56, 0.24, 0.36]).macchia([0, 0.5, 0.5], 0.45, B, 0.9).macchia([0.5, 0.55, 0.3], 0.35, B, 0.6, true).fine();
    // guscio della squadra a cupola, piastre di ferro e spuntoni
    f.creta(0.046, { c: q.base, m: 'legno', k: 0.07 }).uovo('busto', [0, 0.86, -0.06], [0.9, 0.4, 0.62]).uovo('busto', [0.42, 0.98, -0.02], [0.3, 0.26, 0.36], { due: true }).uovo('busto', [0, 1.1, -0.08], [0.34, 0.24, 0.4]).uovo('busto', [0, 0.52, 0.0], [1.3, 0.26, 1.0], { via: true, k: 0.02 }).fine();
    f.p('busto', tubo(Array.from({ length: 15 }, (_, i) => { const a = -1.75 + i * 0.25; return [Math.sin(a) * 0.895, 0.82, -0.06 + Math.cos(a) * 0.62]; }), 0.05, 30, 7), FERRO, { mat: 'metallo' });
    for (const s of [0, 1, -1]) { f.p('busto', lama([[-0.16, 0.18], [0.16, 0.18], [0.2, -0.05], [0, -0.22], [-0.2, -0.05]], 0.06, 0.02), FERRO, { x: s * 0.5, y: s ? 1.2 : 1.33, z: s ? 0.06 : 0.02, rx: -1.25, rz: s * -0.35, mat: 'metallo' }); for (const d of [-1, 1]) f.p('busto', sfera(0.035, 8), ORO, { x: s * 0.5 + d * 0.12, y: (s ? 1.235 : 1.375) - (d * s > 0 ? 0.06 : 0), z: 0.0, mat: 'oro' }); }
    for (const [x, y, z, r] of [[0.74, 0.98, -0.28, 0.5], [-0.74, 0.98, -0.28, -0.5], [0.3, 1.26, -0.38, 0.15], [-0.3, 1.26, -0.38, -0.15]]) f.p('busto', new THREE.ConeGeometry(0.1, 0.3, 8), '#fff0d0', { x, y: y + 0.12, z, rz: -r, rx: -0.5 });
    f.p('busto', giro([[0, 0.14], [0.05, 0.14], [0.12, 0], [0, 0]], 9), '#e9dfd2', { x: -0.62, y: 1.12, z: 0.18, rz: 0.5, rx: 0.4 }).p('busto', giro([[0, 0.1], [0.035, 0.1], [0.09, 0], [0, 0]], 9), '#d8cbb8', { x: -0.74, y: 1.0, z: 0.1, rz: 0.8 });
    // occhi su peduncoli, bocca a baffi
    for (const s of [1, -1]) f.p('testa', tubo([[s * 0.16, 0.84, 0.46], [s * 0.19, 1.02, 0.56], [s * 0.2, 1.16, 0.58]], 0.05, 8, 7), A, {}).p('testa', sfera(0.125, 14), '#fffaf0', { x: s * 0.2, y: 1.24, z: 0.6 }, 0.2).p('testa', sfera(0.072, 11), INCHIOSTRO, { x: s * 0.19, y: 1.24, z: 0.69, sz: 0.55 }).p('testa', sfera(0.024, 7), '#ffffff', { x: s * 0.19 + 0.03, y: 1.28, z: 0.725 }, 1).p('testa', new THREE.SphereGeometry(0.14, 14, 6, 0, 6.3, 0, 1.05), S, { x: s * 0.2, y: 1.24, z: 0.6, rz: s * 0.42, rx: 0.15 }).p('testa', tubo([[s * 0.06, 0.7, 0.64], [s * 0.13, 0.62, 0.7], [s * 0.1, 0.52, 0.68]], 0.042, 7, 6), B, {});
    f.p('testa', tubo([[-0.13, 0.76, 0.655], [0, 0.73, 0.68], [0.13, 0.76, 0.655]], 0.018, 8, 5), INCHIOSTRO, {});
    // zampe: ginocchio in alto e punta nera
    for (const s of [1, -1]) for (const [o, z, a] of [['gamba', 0.28, 0.5], ['gamba', 0.06, 0.12], ['gamba2', -0.2, -0.25], ['gamba2', -0.38, -0.65]] as [string, number, number][]) {
      const os = ('gamba' + (s > 0 ? 'S' : 'D') + (o === 'gamba2' ? '2' : '')) as Osso, X = (d: number) => s * (0.6 + Math.cos(a) * d), Z = (d: number) => z + Math.sin(a) * d;
      f.p(os, tubo([[X(0), 0.62, Z(0)], [X(0.28), 0.84, Z(0.28)], [X(0.46), 0.74, Z(0.46)]], 0.088, 8, 8), A, {}).p(os, sfera(0.1, 10), S, { x: X(0.44), y: 0.76, z: Z(0.44) }).p(os, tubo([[X(0.44), 0.76, Z(0.44)], [X(0.62), 0.42, Z(0.62)], [X(0.64), 0.14, Z(0.64)]], 0.062, 8, 7), A, {}).p(os, new THREE.ConeGeometry(0.06, 0.22, 7), INCHIOSTRO, { x: X(0.64), y: 0.1, z: Z(0.64), rx: Math.PI }); }
    // chele: la destra da martello, la sinistra da pinza
    for (const s of [1, -1]) { const l = s > 0 ? 'S' : 'D', G = s > 0 ? 0.85 : 1.25, br = ('braccio' + l) as Osso, ma = ('mano' + l) as Osso, po = ('polso' + l) as Osso, x = s * 0.9, y = 0.9, z = 1.04;
      f.creta(0.042, { c: A, m: 'liscio', k: 0.05, morbido: 0.06 }).cono(br, [s * 0.58, 0.7, 0.34], [s * 0.98, 0.78, 0.72], 0.14, 0.12).cono(ma, [s * 0.98, 0.78, 0.72], [s * 0.9, 0.88, 1.0], 0.12, 0.13).uovo(po, [x, y + 0.03, z + 0.16 * G], [0.19 * G, 0.23 * G, 0.26 * G]).filo(po, [[x, y + 0.14 * G, z + 0.3 * G], [x - s * 0.02, y + 0.25 * G, z + 0.48 * G], [x - s * 0.1, y + 0.16 * G, z + 0.66 * G]], [0.13 * G, 0.1 * G, 0.025]).filo(po, [[x, y - 0.06 * G, z + 0.28 * G], [x - s * 0.02, y - 0.12 * G, z + 0.44 * G], [x - s * 0.08, y + 0.0 * G, z + 0.6 * G]], [0.1 * G, 0.075 * G, 0.022]).macchia([x, y + 0.1, z + 0.62 * G], 0.24 * G, '#fff0d8', 0.9).macchia([x, y - 0.1, z + 0.1], 0.25, S, 0.5).fine();
      f.p(ma, toro(0.15, 0.04, 16), s > 0 ? q.chiaro : FERRO, { x: s * 0.92, y: 0.86, z: 0.94, rx: 0.35, ry: -s * 0.2, mat: 'metallo' }); }
  },

  /** spettro corsaro: niente gambe, la veste finisce in fumo; cappuccio, tricorno e due occhi accesi */
  spettro(f, q) {
    const p = ossa(f, { anca: 0.95, gin: 0.5, hx: 0.1, vita: 1.14, tor: 1.36, sp: 1.5, sx: 0.25, collo: 1.58, testa: [0, 1.84, 0.06], br: 0.33, av: 0.31, largo: 0.36, rAnca: [0.21, 0.16, 0.17], rVita: [0.16, 0.13], rTor: [0.22, 0.19, 0.155], coscia: 0.1, polp: 0.07, cav: 0.05, spalla: 0.1, rBr: 0.07, rAv: 0.06, rCollo: 0.08, mano: 1.3, piede: 1 });
    const C = '#cfeef0', O = '#7fb9c8', G = '#8dffe0', T = p.testa;
    // veste strappata che si assottiglia a coda
    const v = busto(f.creta(0.044, { c: C, m: 'stoffa', k: 0.08, morbido: 0.16 }), p, 0.02); braccia(v, p, 0.015, 1);
    v.cono('anca', [0, 0.98, 0], [0, 0.66, -0.05], 0.22, 0.27, { k: 0.12 }).filo(['extra2', 'extra2', 'gambaD2'], [[0, 0.72, -0.05], [0.04, 0.42, -0.2], [-0.06, 0.2, -0.42], [0.05, 0.12, -0.7]], [0.25, 0.17, 0.1, 0.012], { k: 0.12 }); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.2; v.filo('extra2', [[Math.sin(a) * 0.2, 0.72, Math.cos(a) * 0.18 - 0.04], [Math.sin(a) * 0.31, 0.48, Math.cos(a) * 0.28 - 0.08], [Math.sin(a + 0.3) * 0.33, 0.24 + (i % 3) * 0.08, Math.cos(a + 0.3) * 0.3 - 0.14]], [0.09, 0.07, 0.01], { k: 0.06 }); }
    v.macchia([0, 0.15, -0.5], 0.5, G, 0.8).macchia([0, 0.3, 0.1], 0.35, O, 0.6).fine();
    // maniche larghe e mani d'osso luminoso
    f.creta(0.036, { c: C, m: 'stoffa', k: 0.05 }).cono('manoS', p.G, mix(p.G, p.P, 0.9), 0.08, 0.15, { due: true }).filo('manoS', [mix(p.G, p.P, 0.7), s2(p.P, 0.05, -0.1, -0.14), s2(p.P, 0.06, -0.26, -0.2)], [0.1, 0.06, 0.01], { due: true }).uovo('manoS', s2(p.P, 0, -0.07, 0.02), [0.115, 0.1, 0.115], { via: true, due: true, k: 0.02 }).fine(); mani(f, p, '#dffff4', 'liscio');
    // giacca corta della squadra, cinturone, cravatta
    f.creta(0.038, { c: q.base, m: 'stoffa', k: 0.05 }).uovo('busto', [0, 1.28, -0.01], [0.3, 0.36, 0.25]).uovo('busto', [0, 1.15, 0.3], [0.085, 0.5, 0.2], { via: true, k: 0.03 }).uovo('busto', [0, 1.62, 0.04], [0.19, 0.13, 0.2], { via: true, k: 0.03 }).uovo('busto', [p.S[0] + 0.1, 1.45, 0], [0.12, 0.3, 0.3], { via: true, due: true, k: 0.03 }).fine();
    for (const s of [1, -1]) { for (let i = 0; i < 3; i++) f.p('busto', sfera(0.026, 8), ORO, { x: s * 0.125, y: 1.16 + i * 0.1, z: 0.222 - i * 0.002, mat: 'oro' }); f.p('braccioS', doppia(pelle(10, 5, (u, w) => { const a = u * 3.4 - 1.7, r = 0.15 * Math.sin(0.4 + w * 1.2); return [Math.cos(a) * r, 0.12 * Math.cos(0.3 + w * 1.3), Math.sin(a) * r]; }), 0.014), ORO, { x: p.S[0] + 0.02, y: p.S[1] + 0.03, rz: -0.25, mat: 'oro', specchio: s < 0 }); }
    f.p('anca', toro(0.205, 0.042, 22), CUOIO_S, { y: 1.03, rx: 1.5, sy: 0.82, mat: 'cuoio' }).p('anca', box(0.15, 0.13, 0.05, 0.02), ORO, { y: 1.03, z: 0.19, mat: 'oro' }).p('busto', tubo([[0.25, 1.5, 0.1], [0.09, 1.32, 0.25], [-0.12, 1.12, 0.24], [-0.27, 1.0, 0.03]], 0.03, 14, 6), CUOIO, { mat: 'cuoio' });
    // testa: cappuccio col vuoto dentro, occhi e ghigno di luce
    f.creta(0.034, { c: C, m: 'stoffa', k: 0.05, morbido: 0.08 }).uovo('testa', [0, T[1] - 0.0, T[2] - 0.05], [0.25, 0.29, 0.26]).cono('testa', [0, T[1] - 0.18, -0.02], [0, p.sp + 0.06, -0.02], 0.19, 0.17).uovo('testa', [0, T[1] - 0.04, T[2] + 0.22], [0.175, 0.225, 0.2], { via: true, k: 0.03 }).fine();
    f.p('testa', sfera(0.205, 16), '#1b2c44', { y: T[1] - 0.03, z: T[2] - 0.0, sy: 1.1, netto: true });
    for (const s of [1, -1]) f.p('testa', lama([[-0.07, 0.0], [-0.02, 0.045], [0.06, 0.06], [0.075, 0.0], [0.02, -0.05], [-0.045, -0.04]], 0.03, 0.012), G, { x: s * 0.085, y: T[1] + 0.015, z: T[2] + 0.19, ry: s * 0.35, sx: s, netto: true }, 1);
    f.p('testa', tubo([[-0.1, T[1] - 0.1, T[2] + 0.175], [-0.05, T[1] - 0.145, T[2] + 0.195], [0, T[1] - 0.125, T[2] + 0.205], [0.05, T[1] - 0.145, T[2] + 0.195], [0.1, T[1] - 0.095, T[2] + 0.175]], 0.014, 14, 5), G, { netto: true }, 1);
    // tricorno: tre falde rialzate, gallone d'oro e piuma
    f.creta(0.034, { c: '#3b3560', m: 'stoffa', k: 0.05 }).uovo('testa', [0, T[1] + 0.25, -0.02], [0.21, 0.17, 0.21]).uovo('testa', [0, T[1] + 0.2, 0.17], [0.3, 0.13, 0.05], { rx: 0.35 }).uovo('testa', [0.2, T[1] + 0.22, -0.1], [0.05, 0.13, 0.29], { due: true, ry: -0.55, rz: -0.3 }).uovo('testa', [0, T[1] + 0.02, 0], [0.24, 0.15, 0.26], { via: true, k: 0.01 }).fine();
    f.p('testa', tubo([[-0.3, T[1] + 0.25, 0.14], [-0.15, T[1] + 0.33, 0.235], [0, T[1] + 0.345, 0.25], [0.15, T[1] + 0.33, 0.235], [0.3, T[1] + 0.25, 0.14]], 0.02, 16, 6), ORO, { mat: 'oro' }).p('testa', lama([[0, 0], [0.07, 0.12], [0.06, 0.3], [-0.03, 0.44], [-0.08, 0.25], [-0.06, 0.08]], 0.02, 0.01), q.chiaro, { x: -0.2, y: T[1] + 0.27, z: 0.1, rz: 0.55, rx: -0.5, mat: 'foglia' }).p('testa', sfera(0.045, 9), G, { y: T[1] + 0.25, z: 0.245 }, 0.9);
    const [mx, my, mz] = p.M; // sciabola curva di luce
    f.p('polsoD', lama([[-0.05, 0], [0.05, 0], [0.085, 0.35], [0.05, 0.72], [-0.07, 1.0], [-0.03, 0.66], [-0.035, 0.35]], 0.022, 0.014), '#dffff6', { x: -mx, y: my, z: mz + 0.12, rx: 1.571, rz: 1.571, mat: 'metallo' }, 0.45).p('polsoD', tubo([[0, 0.1, 0.1], [0, 0.11, -0.04], [0, 0.02, -0.13]], 0.022, 10, 6), ORO, { x: -mx, y: my, z: mz, mat: 'oro' }).p('polsoD', cil(0.03, 0.03, 0.24, 8), CUOIO_S, { x: -mx, y: my, z: mz, rx: 1.571, mat: 'cuoio' }).p('polsoD', cil(0.085, 0.085, 0.03, 14), ORO, { x: -mx, y: my, z: mz + 0.12, rx: 1.571, mat: 'oro' });
  },

  /** tamburo di guerra: cassa a doghe su due cavalletti, pelle dipinta, due mazze che battono da sole */
  tamburo(f, q) {
    f.osso('anca', 0, 0, 0).osso('busto', 0, 0.8, 0, 'anca').osso('testa', 0, 1.42, 0, 'busto').osso('braccioS', 0.98, 1.95, -0.1, 'anca').osso('braccioD', -0.98, 1.95, -0.1, 'anca').osso('extra', 0, 2.5, -0.75, 'anca');
    f.p('anca', sasso(0.95, 4, 2), '#e2c48c', { y: -0.1, sy: 0.3, mat: 'liscio' });
    for (const s of [1, -1]) { f.p('anca', box(0.16, 1.15, 0.2, 0.05), LEGNO, { x: s * 0.84, y: 0.55, z: 0.25, rx: -0.3, mat: 'legno' }).p('anca', box(0.16, 1.15, 0.2, 0.05), LEGNO, { x: s * 0.84, y: 0.55, z: -0.25, rx: 0.3, mat: 'legno' }).p('anca', box(0.18, 0.14, 0.95, 0.05), LEGNO_S, { x: s * 0.84, y: 0.34, mat: 'legno' }).p('anca', cil(0.07, 0.08, 1.35, 9), LEGNO_S, { x: s * 0.98, y: 1.35, z: -0.1, mat: 'legno' }).p('anca', sfera(0.1, 10), ORO, { x: s * 0.98, y: 2.06, z: -0.1, mat: 'oro' }); }
    f.p('busto', giro([[0, -0.42], [0.55, -0.42], [0.7, -0.1], [0.74, 0.15], [0.7, 0.42], [0.62, 0.58], [0, 0.58]], 28), '#b8623a', { y: 0.84, mat: 'legno' });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, b = a + 0.262; f.p('busto', tubo([[Math.sin(a) * 0.66, 1.38, Math.cos(a) * 0.66], [Math.sin(b) * 0.77, 1.0, Math.cos(b) * 0.77], [Math.sin(a) * 0.6, 0.48, Math.cos(a) * 0.6]], 0.026, 10, 5), CORDA, { mat: 'corda' }).p('busto', sfera(0.045, 8), ORO, { x: Math.sin(b) * 0.77, y: 1.02, z: Math.cos(b) * 0.77, mat: 'oro' }); }
    f.p('busto', toro(0.67, 0.07, 30), q.base, { y: 1.4, rx: 1.571, mat: 'legno' }).p('busto', toro(0.58, 0.06, 28), q.scuro, { y: 0.45, rx: 1.571, mat: 'legno' });
    f.p('testa', giro([[0, -0.05], [0.64, -0.05], [0.64, 0.0], [0.4, 0.045], [0, 0.05]], 28), '#ffeccb', { y: 1.44, mat: 'liscio' }).p('testa', toro(0.36, 0.035, 26), q.base, { y: 1.487, rx: 1.571, sz: 0.3 }); for (let i = 0; i < 6; i++) f.p('testa', lama([[0, 0.05], [0.055, 0.14], [0, 0.25], [-0.055, 0.14]], 0.01, 0.006), i % 2 ? q.chiaro : q.base, { y: 1.492, rx: -1.571, ry: i * 1.047 });
    // bandana davanti col simbolo
    f.p('busto', doppia(pelle(10, 6, (u, v) => { const a = (u - 0.5) * 1.1, r = 0.84 - v * 0.03; return [Math.sin(a) * r * (1 - v * 0.55), 1.28 - v * 0.62, Math.cos(a) * r]; }), 0.02), q.base, { mat: 'stoffa' }).p('busto', lama([[0, 0.14], [0.11, 0.02], [0.06, -0.13], [-0.06, -0.13], [-0.11, 0.02]], 0.03, 0.01), ORO, { y: 1.08, z: 0.86, mat: 'oro' });
    for (const s of ['S', 'D'] as const) { const x = s === 'S' ? 0.98 : -0.98, k = s === 'S' ? -1 : 1; f.p(('braccio' + s) as Osso, tubo([[x, 1.95, -0.1], [x + k * 0.25, 2.12, -0.02], [x + k * 0.58, 2.1, 0.06]], 0.045, 10, 7), LEGNO_S, { mat: 'legno' }).p(('braccio' + s) as Osso, sfera(0.17, 14), '#fff0d8', { x: x + k * 0.64, y: 2.08, z: 0.08, mat: 'pelo' }).p(('braccio' + s) as Osso, toro(0.1, 0.03, 12), q.chiaro, { x: x + k * 0.47, y: 2.11, z: 0.04, ry: 1.571, mat: 'stoffa' }); }
    f.p('anca', cil(0.05, 0.06, 2.6, 8), LEGNO_S, { y: 1.3, z: -0.75, mat: 'legno' }).p('anca', cil(0.035, 0.035, 0.9, 7), LEGNO_S, { y: 2.48, z: -0.72, rz: 1.571, mat: 'legno' }).p('extra', doppia(pelle(8, 8, (u, v) => [(u - 0.5) * 0.8 * (1 - 0.25 * v * v), 2.46 - v * 0.85 - (1 - Math.abs(u - 0.5) * 2) * v * 0.2, -0.68 + 0.05 * Math.sin(v * 5)]), 0.02), q.base, { mat: 'stoffa' }).p('extra', sfera(0.13, 12), '#fff6e0', { y: 2.05, z: -0.62, sz: 0.3 }).p('anca', sfera(0.09, 9), ORO, { y: 2.63, z: -0.75, mat: 'oro' });
  },

  /** onda: cresta arricciata con la schiuma, larga un metro e mezzo per parte */
  onda(f) {
    f.osso('anca', 0, 0, 0);
    const P: [number, number][] = [[-0.95, -0.72], [-0.6, -0.5], [-0.32, -0.05], [-0.12, 0.42], [0.12, 0.72], [0.42, 0.78], [0.62, 0.58], [0.6, 0.34], [0.44, 0.27]], Q: [number, number][] = [[0.44, 0.27], [0.34, 0.44], [0.2, 0.34], [0.12, 0.02], [0.2, -0.38], [0.42, -0.6], [0.75, -0.72]];
    const c1 = new THREE.CatmullRomCurve3(P.map(([z, y]) => new THREE.Vector3(0, y, z))), c2 = new THREE.CatmullRomCurve3(Q.map(([z, y]) => new THREE.Vector3(0, y, z)));
    const sup = (c: THREE.CatmullRomCurve3, r: boolean) => pelle(18, 22, (u, v) => { const p = c.getPoint(v), a = (r ? 1 - u : u) * 2 - 1, h = 1 - 0.3 * a * a + 0.05 * Math.sin(a * 9); return [a * 1.0, (p.y + 0.72) * h - 0.72, p.z + 0.1 * Math.sin(a * 5) - 0.16 * a * a]; });
    f.p('anca', sup(c1, true), '#2a9fd0', { netto: true }, 0.3).p('anca', sup(c2, true), '#7fe0f2', { netto: true }, 0.4);
    for (let i = 0; i < 9; i++) { const a = (i / 8) * 1.9 - 0.95, h = 1 - 0.3 * a * a; f.p('anca', sfera(0.15 + 0.05 * Math.sin(i * 2.3), 10), '#ffffff', { x: a, y: (0.55 + 0.72) * h - 0.72, z: 0.6 - 0.16 * a * a + 0.05 * Math.sin(i * 3), sz: 1.1 }, 0.55).p('anca', sfera(0.1 + 0.03 * Math.sin(i * 1.7), 9), '#e8fbff', { x: a + 0.08, y: (0.85 + 0.72) * h - 0.76, z: 0.34 - 0.16 * a * a }, 0.5).p('anca', sfera(0.12, 9), '#f4fdff', { x: a, y: -0.68, z: 0.74 - 0.16 * a * a, sy: 0.6 }, 0.5); }
    for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; f.p('anca', tubo([0.1, 0.3, 0.5, 0.7].map((v) => { const p = c1.getPoint(v), h = 1 - 0.3 * a * a; return [a + 0.05 * Math.sin(v * 9), (p.y + 0.74) * h - 0.72, p.z - 0.02 - 0.16 * a * a + 0.1 * Math.sin(a * 5)]; }), 0.022, 12, 5), '#bff2fb', { netto: true }, 0.5); }
  },
  ...Object.fromEntries([['#a5683a', '#c3ccde', '#8792ad'], ['#5d6a8c', '#dfe6f4', '#9aa6c4'], ['#7a2f6a', '#ffc23c', '#d98a16']].map(([c, m, m2], n) => ['baule' + n, ((f) => baule(f, c, m, m2, n)) as Costruttore])),
};
/** forziere: cassa a doghe cerchiata, coperchio bombato che si apre e, dentro, monete e gemme */
function baule(f: Parameters<Costruttore>[0], c: string, m: string, m2: string, n: number) {
  f.osso('anca', 0, 0, 0).osso('testa', 0, 0.82, -0.52, 'anca'); const mat = n === 2 ? 'oro' : 'metallo', G = pelle;
  for (let i = 0; i < 4; i++) f.p('anca', box(1.72, 0.2, 1.06, 0.05), c, { y: 0.14 + i * 0.2, mat: 'legno' });
  f.p('anca', box(1.56, 0.05, 0.9, 0.02), '#2a1626', { y: 0.84 });
  for (const x of [-0.68, 0.68]) f.p('anca', box(0.2, 0.86, 1.16, 0.05), m, { x, y: 0.43, mat }); f.p('anca', box(1.82, 0.14, 1.16, 0.05), m2, { y: 0.07, mat }).p('anca', box(1.8, 0.12, 1.14, 0.04), m, { y: 0.79, mat });
  for (const s of [-1, 1]) for (const y of [0.24, 0.6]) f.p('anca', sfera(0.06, 9), m2, { x: s * 0.68, y, z: 0.59, mat }).p('anca', sfera(0.06, 9), m2, { x: s * 0.87, y, z: 0.3, mat });
  // tesoro
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.62 * Math.sqrt(i / 26); f.p('anca', cil(0.13, 0.13, 0.04, 12), i % 3 ? '#ffc23c' : '#ffe07a', { x: Math.cos(a) * r, y: 0.94 + (0.62 - r) * 0.34, z: Math.sin(a) * r * 0.55, rx: Math.sin(i * 3) * 0.6, rz: Math.cos(i * 5) * 0.6, mat: 'oro' }, 0.25); }
  for (const [x, z, k, r] of [[-0.35, 0.16, '#7ff0c0', 0.3], [0.3, 0.2, '#ff8ad0', -0.4], [0.02, 0.05, '#8fd8ff', 0]] as [number, number, string, number][]) f.p('anca', lama([[-0.08, 0], [0.08, 0], [0.12, 0.12], [0, 0.28], [-0.12, 0.12]], 0.1, 0.02), k, { x, y: 0.95, z, rz: r }, 0.5);
  // coperchio bombato
  const volta = (r: number, w: number) => G(22, 2, (u, v) => { const a = Math.PI * (1 - u); return [(v - 0.5) * w, 0.84 + Math.sin(a) * r * 0.86, Math.cos(a) * r]; });
  f.p('testa', doppia(volta(0.54, 1.7), 0.06), c, { mat: 'legno' }); for (const x of [-0.68, 0.68]) f.p('testa', doppia(volta(0.585, 0.2), 0.05), m, { x, mat });
  for (const s of [-1, 1]) f.p('testa', giro([[0, 0.04], [0.5, 0.04], [0.5, -0.03], [0, -0.03]], 20), c, { x: s * 0.82, y: 0.84, rz: 1.571, sz: 1, mat: 'legno' });
  f.p('testa', box(1.8, 0.11, 1.14, 0.04), m2, { y: 0.89, mat }).p('testa', box(0.34, 0.4, 0.12, 0.06), m, { y: 0.84, z: 0.58, mat }).p('testa', sfera(0.07, 10), '#2a1626', { y: 0.87, z: 0.64, sz: 0.5 }).p('testa', box(0.05, 0.13, 0.05, 0.015), '#2a1626', { y: 0.79, z: 0.64 });
}
