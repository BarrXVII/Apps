/**
 * LE MOSSE DEGLI EROI (seconda meta': Vesper ... Elios). Una voce per abilita': il gesto, poi quello che si vede.
 * Il Risveglio del Kraken resta in kraken.ts.
 * Effetti da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import { cade, cerchio, fila, richiamo, scuotili, suOgnuno, tiro, voce, vola, zona, type Atto } from './abilita-base';
import { abbraccia, affondo, balza, cielo, evoca, fende, lancia, palmo, pesta, scatta, schianto, soffia, spinta, suona, tira, urla, versa, vortice } from './abilita-gesti';

/** saetta sottile fra due punti, a mezza altezza */
const filo = (a: Atto, p: [number, number], q: [number, number], colore: string, t: number, o: { largo?: number; rami?: number; vita?: number } = {}) =>
  a.host.dopo(t, () => a.host.fendenti.saetta(p[0], 0.85, p[1], q[0], 0.8, q[1], colore, { largo: 0.07, rami: 1, vita: 0.24, ...o }));

// ═════════════ VESPER, la falce ═════════════

/** SQUARCIO: tre mezzelune rosse lungo la corsa */
voce('squarcio', {
  gesto: scatta('squarcio', 0.45, 0.28, { lama: 1 }),
  via(a) {
    a.px.suona('nature/acid-splash', { x: a.x, z: a.z, tinta: 'sangue', scala: 0.45, velocita: 2.8 });
    fila(a, 1.1, 4.2, 3, 0.24, (x, z, t, _q, i) => {
      a.px.suona('melee/scythe-reap', { x, z, dir: a.dir, contatto: t, tinta: 'sangue', scala: 0.75, y: i * 0.1, velocita: 1.7 });
      scuotili(a, x, z, 1, 0.8, t);
    });
    a.host.shake(0.15, 0.06);
  },
});
/** SETE (suprema): il sangue gli brucia addosso e uno stormo di pipistrelli gli esplode dal mantello */
voce('sete', {
  gesto: urla('sete', 1.0, { tiene: 0.6 }),
  carica: (a) => void a.voce('shadow/shadow-tendrils', { x: a.x, z: a.z, contatto: a.t * 0.3, tinta: 'sangue', scala: 0.75, strato: 'dietro', velocita: 1.6 }),
  via(a) {
    a.px.suona('shadow/dark-explosion', { x: a.x, z: a.z - 0.2, tinta: 'sangue', scala: 0.42, contatto: 0, strato: 'dietro' });
    a.px.fronte(a.x, a.z, 0.3, 2.6, { tinta: 'sangue', corsa: 0.35, spesso: 10 });
    cerchio(a.x, a.z, 1, 8, 0.2, (_x, _z, g, i) => a.px.suona('critters/bat', { x: a.x, z: a.z, y: 0.7 + (i % 3) * 0.4, vx: Math.sin(g) * 4.2, vz: Math.cos(g) * 3.4, vy: 0.9, dir: g, tinta: 'sangue', scala: 0.65, durata: 0.95, ritardo: i * 0.02, velocita: 2 }));
    a.host.shake(0.45, 0.12);
  },
});
/** DANZA DI SANGUE: avanza in piroetta, la falce disegna cerchi che schizzano */
voce('danza-sangue', {
  gesto: scatta('danza-sangue', 0.5, 0.31, { giro: 2, testa: -0.35 }),
  via(a) {
    const p = a.host.corpo(a.id) ?? undefined;
    for (let i = 0; i < 3; i++) a.px.suona('melee/spin-slash', { x: a.x, z: a.z, segue: p, y: i * 0.2, contatto: 0.05 + i * 0.1, tinta: 'sangue', scala: 0.62 + i * 0.08, specchia: i % 2 > 0 });
    fila(a, 1.6, 4.8, 3, 0.3, (x, z, t) => {
      a.px.suona('nature/acid-splash', { x, z, ritardo: t, tinta: 'sangue', scala: 0.45, velocita: 2.8 });
      scuotili(a, x, z, 1, 0.7, t);
    });
    a.host.shake(0.12, 0.05);
  },
});
/** LUNA CREMISI: una luna nera cerchiata di rosso, da cui piovono lance di sangue */
voce('luna-cremisi', { gesto: cielo('luna-cremisi', 0.75, { punta: 0.18, torce: -0.4 }) });
zona('pioggia', '#c1121f', 2.8, (z) => {
  z.voce('shadow/eclipse', { x: z.x, z: z.z - 0.6, y: 4.2, tinta: 'sangue', scala: 0.75, durata: z.delay + z.t, strato: 'dietro' });
  z.ritmo(0.12, (i) => {
    const g = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * z.r * 0.95, x = z.x + Math.sin(g) * d, zz = z.z + Math.cos(g) * d;
    const t = cade(z.px, 'ice/ice-lance', x, zz, { tinta: 'sangue', scala: 0.5, vel: 17, alto: 4 });
    z.px.suona('nature/acid-splash', { x, z: zz, ritardo: t, tinta: 'sangue', scala: 0.3, velocita: 2.8 });
    if (i % 3 === 0) scuotili(z, z.x, z.z, z.r, 0.35, t);
  });
});

// ═════════════ HRIMGAR (Orso), il gelo ═════════════

/** LANCIA DI GELO: una scheggia lunga che fischia, neve alla partenza */
voce('lancia-gelo', {
  gesto: lancia('lancia-gelo', 0.55, { salto: 0.1 }),
  carica: (a) => void a.voce('ice/ice-crystal', { x: a.x, z: a.z, y: 0.9, scala: 0.6, durata: a.t }),
  via(a) {
    a.px.suona('ice/snowflake-burst', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: -1.1, scala: 0.6 });
    a.host.shake(0.12, 0.04);
  },
});
tiro('gelo', '#ffffff', { nome: 'ice/ice-lance', o: { scala: 1.05 }, fine: (px, x, z) => px.suona('ice/ice-shatter', { x, z, scala: 0.55, contatto: 0.04 }) });
/** INVERNO (suprema): la bufera lo avvolge, poi il gelo corre per sette passi e chiude ognuno in un cristallo */
voce('inverno', {
  gesto: evoca('inverno', 1.0, { tiene: 0.6, fine: 1.2, largo: 1.0 }),
  carica: (a) => void a.voce('nature/tornado', { x: a.x, z: a.z, tinta: 'ghiaccio', scala: 0.75, durata: a.t + 0.25, velocita: 1.4 }),
  via(a) {
    for (let i = 0; i < 2; i++) a.px.fronte(a.x, a.z, 0.4, 7, { tinta: 'ghiaccio', corsa: 0.6, ritardo: i * 0.12, spesso: 14 - i * 6 });
    cerchio(a.x, a.z, 6.3, 16, 0, (x, z, g, i) => a.px.suona('ghiaccio-' + (1 + (i % 2)), { x, z, ritardo: 0.36 + (i % 4) * 0.02, scala: 0.95, specchia: Math.sin(g) < 0 }));
    suOgnuno(a, a.x, a.z, 7, 9, (f, d) => {
      a.px.suona('ghiaccio-1', { x: f.x - 0.35, z: f.z + 0.15, ritardo: 0.06 + d * 0.045, scala: 0.72, velocita: 0.8 });
      a.px.suona('ghiaccio-2', { x: f.x + 0.35, z: f.z + 0.1, ritardo: 0.09 + d * 0.045, scala: 0.72, specchia: true, velocita: 0.8 });
      if (d < 5) a.px.suona('ice/snowflake-burst', { x: f.x, z: f.z, y: -0.4, ritardo: 0.1 + d * 0.045, scala: 0.45 });
    });
    scuotili(a, a.x, a.z, 7, 0.7, 0.2);
    a.host.shake(0.5, 0.13);
  },
});
/** PRIGIONE DI GHIACCIO: stalattiti dal cielo e lame dal suolo si chiudono insieme */
voce('prigione-ghiaccio', { gesto: abbraccia('prigione-ghiaccio', 0.8, { fine: 0.8 }), via: (a) => void a.px.suona('ice/snowflake-burst', { x: a.x, z: a.z, y: -0.9, scala: 0.6 }) });
zona('esplosione', '#9fd8ff', 2, (z) => {
  z.voce('ice/icicle-fall', { x: z.x, z: z.z, contatto: z.delay, scala: 0.95 });
  cerchio(z.x, z.z, 1.25, 7, 0.2, (x, zz, g, i) => z.voce('ghiaccio-' + (1 + (i % 2)), { x, z: zz, ritardo: z.delay - 0.06 + i * 0.012, scala: 0.7, specchia: Math.sin(g) > 0, velocita: 1.15 }));
  z.px.fronte(z.x, z.z, z.r, 0.3, { tinta: 'ghiaccio', corsa: z.delay, spesso: 6 });
  scuotili(z, z.x, z.z, z.r, 0.8, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.25, 0.08));
});

// ═════════════ KAEL (Kaito), la spada del tuono ═════════════

/** LAMPO: non corre, compare: una saetta gialla e un taglio pesante su ognuno */
voce('lampo', {
  gesto: fende('lampo', 0.5, { verso: 1, fine: 0.8 }),
  carica: (a) => void a.voce('lightning/ball-lightning', { x: a.x, z: a.z, y: -0.7, tinta: 'volt', scala: 0.42, durata: a.t }),
  catena(a, pts) {
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'volt', scala: 0.55 });
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.09, dir = Math.atan2(q[0] - p[0], q[1] - p[1]);
      filo(a, p, q, '#ffe066', t, { largo: 0.14, rami: 3, vita: 0.3 });
      a.px.suona('melee/heavy-cleave', { x: q[0] - Math.sign(q[0] - p[0] || 1) * 0.9, z: q[1], dir, contatto: t + 0.03, tinta: 'volt', scala: 0.6, specchia: false });
      a.px.suona('lightning/zap-hit', { x: q[0], z: q[1], y: 0.7, dir, contatto: t + 0.03, tinta: 'volt', scala: 0.75 });
      scuotili(a, q[0] - Math.sin(dir) * 0.2, q[1] - Math.cos(dir) * 0.2, 0.4, 1, t + 0.03);
    }
    a.host.shake(0.25, 0.08);
  },
});
/** FENDENTE DEL TUONO: una stoccata lunga sette passi, il tuono arriva dopo la lama */
voce('fendente-tuono', {
  gesto: affondo('fendente-tuono', 0.6, { fine: 0.7, fermo: 0.28 }),
  unico(a, e) {
    a.px.suona('melee/thrust', { x: a.x, z: a.z, y: 0.9, dir: a.dir, gira: true, contatto: 0, tinta: 'volt', scala: 1.15 });
    filo(a, [a.x + a.fx * 0.8, a.z + a.fz * 0.8], [e.tx, e.tz], '#ffd23c', 0.03, { largo: 0.12, rami: 5, vita: 0.3 });
    fila(a, 1.8, e.r - 0.3, 4, 0.2, (x, z, t, q, i) => {
      a.px.aTerra('lightning/lightning-strike', x + (i % 2 ? 0.3 : -0.3) * a.fz, z, 0.9 + q * 0.4, { tinta: 'volt', contatto: 0.1 + t });
      scuotili(a, x, z, 1, 0.9, 0.06 + t);
    });
    a.host.shake(0.25, 0.08);
  },
});
/** CERCHIO DEL TUONO: pianta la spada e sei fulmini cadono a giro, uno dopo l'altro, come un orologio */
voce('cerchio-tuono', {
  gesto: schianto('cerchio-tuono', 0.8, { salto: 0.35, torce: 0.1, fermo: 0.45, fine: 0.9 }),
  via(a) {
    a.px.suona('lightning/thunderclap', { x: a.x, z: a.z, tinta: 'volt', scala: 0.66 });
    a.px.fronte(a.x, a.z, 0.3, 3.8, { tinta: 'volt', corsa: 0.3, spesso: 7 });
    cerchio(a.x, a.z, 2.6, 6, a.dir, (x, z, _g, i) => {
      a.px.aTerra('lightning/lightning-strike', x, z, 1.1, { tinta: 'volt', contatto: 0.05 + i * 0.055 });
      a.host.dopo(0.05 + i * 0.055, () => a.host.shake(0.07, 0.02));
    });
    scuotili(a, a.x, a.z, 3.8, 0.9, 0.06);
  },
});

// ═════════════ FIAMMA, la cuoca ═════════════

/** PADELLA ROVENTE: padellata larga, il fuoco esce a ventaglio dal fondo */
voce('padella', {
  gesto: fende('padella', 0.5, { verso: 1, fine: 0.65 }),
  via(a) {
    a.px.aTerra('fire/fire-ring', a.x, a.z, 3.4, { dir: a.dir, arco: 2.4 });
    a.px.suona('fire/fire-breath', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, y: 0.7, dir: a.dir, gira: true, scala: 0.5, durata: 0.32, velocita: 1.6 });
    a.px.suona('impacts/parry', { x: a.x + a.fx * 0.9, z: a.z + a.fz * 0.9, tinta: 'fuoco', scala: 0.6 });
    a.host.shake(0.18, 0.06);
  },
});
/** BANCHETTO (suprema): brinda, fuochi d'artificio e stelle d'oro che piovono nel piatto di tutti */
voce('banchetto', {
  gesto: versa('banchetto', 1.0, { brinda: 1, fine: 1.0 }),
  via(a) {
    const T = ['oro', 'cura', 'rosa', 'fuoco'] as const;
    for (let i = 0; i < 4; i++) a.px.suona('explosions/firework-burst', { x: a.x + (i - 1.5) * 1.5, z: a.z - 0.4, y: 3 + (i % 2) * 0.8, tinta: T[i], scala: 0.6 + (i % 2) * 0.2, contatto: 0.05 + i * 0.16 });
    cerchio(a.x, a.z, 1.7, 6, 0.2, (x, z, _g, i) => a.px.suona('pickups/power-star', { x, z, y: 0.2, vy: 1.1, tinta: 'oro', scala: 0.6, durata: 0.9, ritardo: 0.1 + i * 0.05 }));
    a.px.fronte(a.x, a.z, 0.3, 2.5, { tinta: 'oro', corsa: 0.5, spesso: 9 });
    a.host.shake(0.25, 0.08);
  },
});
/** CALDERONE: rovescia la zuppa bollente: un'onda densa che ribolle a terra */
voce('calderone', {
  gesto: spinta('calderone', 0.6, { tiene: 0.25, torce: -1 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.4, 4.5, { tinta: 'fuoco', corsa: 0.4, spesso: 14, dir: a.dir, arco: 2 });
    for (let i = 0; i < 6; i++) {
      const g = a.dir + (i % 3 - 1) * 0.55, d = i < 3 ? 1.7 : 3.4, x = a.x + Math.sin(g) * d, z = a.z + Math.cos(g) * d;
      a.px.suona('nature/acid-splash', { x, z, ritardo: d * 0.06, tinta: 'fuoco', scala: 0.5 + d * 0.06, velocita: 2.8 });
      a.px.suona('pozza', { x, z, ritardo: d * 0.07, durata: 0.9, tinta: 'brace', scala: 0.45, ruota: d * 2.1 });
      scuotili(a, x, z, 1, 0.6, d * 0.06);
    }
    a.host.shake(0.15, 0.05);
  },
});
/** SPEZIE PICCANTI: una manciata in aria, nuvolette rosse e gialle, la bocca in fiamme */
voce('spezie', {
  gesto: versa('spezie', 0.7),
  via(a) {
    a.px.suona('nature/spore-burst', { x: a.x, z: a.z - 0.1, tinta: 'fuoco', scala: 0.5, contatto: 0, velocita: 1.5, strato: 'dietro' });
    cerchio(a.x, a.z, 1.3, 5, 0.5, (x, z, _g, i) => a.px.suona('spawn/poof', { x, z, tinta: i % 2 ? 'brace' : 'oro', scala: 0.34, velocita: 1.6, ritardo: 0.05 + i * 0.05 }));
    a.px.suona('fire/spirit-flame', { x: a.x + a.fx * 0.3, z: a.z - 0.25, y: 1.2, tinta: 'fuoco', scala: 0.4, durata: 0.6, strato: 'dietro' });
  },
});

// ═════════════ CORVO, il negromante ═════════════

/** RISVEGLIO: affonda la mano e altre mani rispondono dalla terra */
voce('risveglio', {
  gesto: palmo('risveglio', 0.6, { tiene: 0.4 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.3, 2.2, { tinta: 'veleno', corsa: 0.4, spesso: 6 });
    a.px.suona('fire/spirit-flame', { x: a.x - 0.5, z: a.z - 0.3, scala: 0.5, durata: 0.6, tinta: 'cura' });
  },
});
/** ESERCITO D'OSSA (suprema): un sigillo si apre in cielo, i teschi gli girano attorno, quattro varchi a terra */
voce('esercito', {
  gesto: evoca('esercito', 1.0, { tiene: 0.8, fine: 1.4, largo: 0.8 }),
  carica: (a) => void a.voce('shadow/hex-sigil', { x: a.x, z: a.z - 0.5, y: 0.8, contatto: a.t, tinta: 'cura', scala: 0.85, strato: 'dietro', velocita: 2 }),
  via(a) {
    a.px.suona('shadow/necro-skulls', { x: a.x, z: a.z, y: -0.8, scala: 0.95, durata: 1.3, velocita: 1.5 });
    for (let i = 0; i < 2; i++) a.px.fronte(a.x, a.z, 0.3, 3.4, { tinta: 'cura', corsa: 0.5, ritardo: i * 0.18, spesso: 10 });
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'cura', scala: 1 });
    a.host.shake(0.45, 0.1);
  },
});
/** STORMO: spalanca il mantello e otto corvi viola volano via */
voce('stormo', {
  gesto: abbraccia('stormo', 0.65, { fine: 0.55 }),
  via(a) {
    a.px.suona('spawn/poof', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, tinta: 'notte', scala: 0.55, velocita: 1.5, strato: 'dietro' });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1.3, tinta: 'notte', scala: 0.5, strato: 'dietro' });
  },
});
tiro('magia', '#9b8cff', { nome: 'critters/bat', o: { gira: false, tinta: 'arcano', scala: 0.6, velocita: 3 }, fine: (px, x, z) => px.suona('spawn/poof', { x, z, y: 0.4, tinta: 'notte', scala: 0.35 }) });
/** TRONO D'OSSA: costole e zanne d'osso salgono dietro di lui come uno schienale */
voce('trono-ossa', {
  gesto: evoca('trono-ossa', 0.85, { tiene: 0.6, fine: 1.1, largo: 0.4 }),
  via(a) {
    for (let i = -3; i <= 3; i++) a.px.suona('ghiaccio-' + (Math.abs(i) < 2 ? 1 : 2), { x: a.x + i * 0.34, z: a.z - 0.55 + Math.abs(i) * 0.14, tinta: 'osso', scala: 1.0 - Math.abs(i) * 0.13, ritardo: Math.abs(i) * 0.05, specchia: i > 0, velocita: 0.8 });
    a.px.suona('shadow/necro-skulls', { x: a.x, z: a.z, y: -0.9, tinta: 'osso', scala: 0.7, durata: 0.9, velocita: 1.8 });
    a.px.suona('nature/quake', { x: a.x, z: a.z, scala: 0.35 });
    a.host.shake(0.2, 0.06);
  },
});

// ═════════════ ASTRA, l'astronoma ═════════════

/** STELLA CADENTE: strappa una stella viola dal cielo */
voce('stella', { gesto: cielo('stella', 0.6, { punta: 0.12 }), via: (a) => void a.px.suona('arcane/mana-burst', { x: a.x, z: a.z, y: 0.3, scala: 0.38 }) });
zona('stella', '#c8b6ff', 2.4, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'arcano', scala: 1 });
  z.voce('fire/meteor', { x: z.x, z: z.z, contatto: z.delay, tinta: 'arcano', scala: 0.72 });
  z.voce('arcane/mana-burst', { x: z.x, z: z.z, contatto: z.delay + 0.04, scala: 0.7 });
  z.px.fronte(z.x, z.z, 0.3, z.r, { tinta: 'arcano', corsa: 0.3, ritardo: z.delay, spesso: 8 });
  scuotili(z, z.x, z.z, z.r, 1, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.35, 0.09));
});
/** SUPERNOVA (suprema): tutto si ferma, la luce viene inghiottita in un punto, poi la stella muore */
voce('supernova', {
  gesto: evoca('supernova', 1.2, { tiene: 1.35, fine: 2.1, largo: 1.1 }),
  carica: (a) => void a.voce('shadow/void-orb', { x: a.x, z: a.z - 0.3, y: 1.2, tinta: 'rosa', scala: 0.6, durata: a.t + 1.3, strato: 'dietro' }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.4, 10, { tinta: 'notte', corsa: 0.45, spesso: 5 });
    suOgnuno(a, a.x, a.z, 10, 9, (f, d) => a.px.suona('mirino', { x: f.x, z: f.z, contatto: 1.4, ritardo: d * 0.03, tinta: 'rosa', scala: 0.5 }));
  },
});
zona('supernova', '#f72585', 10, (z) => {
  for (let i = 0; i < 4; i++) richiamo(z.px, z.x, z.z, 9 - i, i % 2 ? 'rosa' : 'arcano', 0.6, Math.max(0, z.delay - 1.2 + i * 0.22), 6);
  z.voce('explosions/implosion', { x: z.x, z: z.z, y: 1.4, contatto: z.delay - 0.02, tinta: 'rosa', scala: 1.3 });
  z.voce('explosions/plasma-explosion', { x: z.x, z: z.z, y: 1.4, contatto: z.delay, tinta: 'rosa', scala: 1.5 });
  z.voce('shadow/dark-explosion', { x: z.x, z: z.z, contatto: z.delay + 0.05, tinta: 'rosa', scala: 1.05 });
  for (let i = 0; i < 3; i++) z.px.fronte(z.x, z.z, 0.5, 10, { tinta: i === 1 ? 'sacro' : 'rosa', corsa: 0.6, ritardo: z.delay + i * 0.07, spesso: 18 - i * 5 });
  cerchio(z.x, z.z, 4.5, 6, 0.5, (x, zz, _g, i) => z.voce('arcane/star-fall', { x, z: zz, contatto: z.delay + 0.12 + i * 0.03, tinta: 'rosa', scala: 0.55 }));
  scuotili(z, z.x, z.z, 10, 1.3, z.delay + 0.05);
  z.host.dopo(z.delay, () => z.host.shake(0.8, 0.18));
});
/** BUCO NERO: il disco viola gira sopra il bersaglio e piega tutto verso di se' */
voce('buco-nero', { gesto: spinta('buco-nero', 0.85, { tiene: 0.5 }), carica: (a) => void a.voce('shadow/void-orb', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: -0.6, scala: 0.42, durata: a.t }) });
zona('pioggia', '#9d4edd', 3, (z) => {
  z.voce('shadow/black-hole', { x: z.x, z: z.z, y: -2, scala: 1, durata: z.delay + z.t, velocita: 1.7, strato: 'dietro' });
  z.ritmo(0.3, (i) => {
    richiamo(z.px, z.x, z.z, z.r, i % 2 ? 'arcano' : 'ombra', 0.42, 0, 9);
    if (i % 2) scuotili(z, z.x, z.z, z.r, -0.6);
  });
});
/** LANCIA STELLARE: un raggio rosa continuo, stelle che schizzano dal punto d'arrivo */
voce('lancia-stellare', {
  gesto: spinta('lancia-stellare', 0.7, { tiene: 0.4, torce: 1.1 }),
  carica: (a) => void a.voce('arcane/arcane-orb', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: -1, tinta: 'rosa', scala: 0.6, durata: a.t }),
  unico(a, e) {
    a.px.suona('arcane/arcane-beam', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, y: 0.9, dir: a.dir, gira: true, tinta: 'rosa', scala: e.r / 9, durata: 0.45, velocita: 2 });
    a.px.suona('arcane/mana-burst', { x: e.tx, z: e.tz, tinta: 'rosa', scala: 0.6 });
    fila(a, 2, e.r - 1, 4, 0.16, (x, z, t) => {
      a.px.suona('impacts/crit-hit', { x, z, dir: a.dir, ritardo: t, tinta: 'rosa', scala: 0.45 });
      scuotili(a, x, z, 1.2, 0.8, t);
    });
    a.host.shake(0.25, 0.07);
  },
});

// ═════════════ IGNAZIO, il drago ═════════════

/** SOFFIO: il fuoco esce davvero dalla bocca e segue dove guarda, per un secondo e mezzo */
voce('soffio', {
  gesto: soffia('soffio', 0.55, 1.5),
  via(a) {
    const p = a.host.corpo(a.id) ?? undefined;
    a.px.suona('fire/fire-breath', { x: a.x, z: a.z, y: 0.85, segue: p, dir: a.dir, gira: true, scala: 0.72, durata: 1.5, velocita: 1.3 });
    fila(a, 1.4, 3.4, 4, 0.5, (x, z, t, _q, i) => {
      for (let k = 0; k < 3; k++) a.px.suona('lingua-' + (1 + ((i + k) % 3)), { x: x + (k - 1) * 0.3 * (1 + i * 0.4), z: z + (k % 2) * 0.3, ritardo: 0.15 + t + k * 0.4, velocita: 1.4, scala: 0.7 });
    });
    a.host.shake(0.15, 0.04);
  },
});
/** FORMA DI DRAGO (suprema): un vortice di fuoco lo inghiotte, esplode, e ne esce enorme con le ali di brace */
voce('forma-drago', {
  gesto: urla('forma-drago', 1.0, { tiene: 0.9, fine: 0.5 }),
  carica: (a) => void a.voce('fire/fire-tornado', { x: a.x, z: a.z, scala: 0.8, durata: a.t + 0.1, velocita: 1.5 }),
  via(a) {
    a.px.suona('explosions/big-explosion', { x: a.x, z: a.z - 0.3, scala: 0.55, strato: 'dietro' });
    a.px.suona('holy/resurrection', { x: a.x, z: a.z - 0.15, y: 0.5, contatto: 0.05, tinta: 'brace', scala: 1.1, strato: 'dietro', velocita: 1.4 });
    a.px.aTerra('fire/fire-ring', a.x, a.z, 3);
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'fuoco', scala: 1.1 });
    scuotili(a, a.x, a.z, 3.5, 1);
    a.host.shake(0.5, 0.15);
  },
});
/** ALI DI CENERE: apre due ali di brace, vola e picchia il suolo */
voce('ali-cenere', {
  gesto: balza('ali-cenere', 0.55, 0.42, { ali: 0.8 }),
  via(a) {
    a.px.suona('holy/resurrection', { x: a.x, z: a.z, segue: a.host.corpo(a.id) ?? undefined, contatto: 0.02, tinta: 'brace', scala: 0.72, strato: 'dietro', velocita: 2, fino: 1.3 });
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'pietra', scala: 0.9 });
  },
  unico(a, e) {
    a.host.dopo(0.42, () => {
      a.px.aTerra('fire/fire-ring', e.tx, e.tz, 2.6);
      a.px.suona('impacts/ground-slam', { x: e.tx, z: e.tz, tinta: 'brace', scala: 0.5 });
      scuotili(a, e.tx, e.tz, 2.6, 1);
      a.host.shake(0.35, 0.1);
    });
  },
});
/** RUGGITO DEL DRAGO: onde di voce in fiamme, il lanciafiamme spazza da una parte all'altra */
voce('ruggito-drago', {
  gesto: urla('ruggito-drago', 0.75, { avanti: 1, tiene: 0.5 }),
  via(a) {
    for (let i = 0; i < 4; i++) a.px.fronte(a.x, a.z, 0.5, 5, { tinta: i % 2 ? 'brace' : 'fuoco', corsa: 0.45, ritardo: i * 0.09, spesso: 13 - i * 2, dir: a.dir, arco: 2.1 });
    for (const s of [-1, 0, 1]) a.px.suona('fire/flamethrower', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, y: 0.9, dir: a.dir + s * 0.55, gira: true, scala: 0.72, ritardo: 0.07 * (s + 1), durata: 0.4, velocita: 1.5 });
    scuotili(a, a.x + a.fx * 2.6, a.z + a.fz * 2.6, 2.8, 1, 0.12);
    a.host.shake(0.35, 0.09);
  },
});

// ═════════════ NEREA, la ninfa del lago ═════════════

/** ONDA DI RISACCA: tre creste in fila che si rompono piu' avanti */
voce('onda-risacca', {
  gesto: spinta('onda-risacca', 0.55, { tiene: 0.2 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.4, 4.5, { tinta: 'acqua', corsa: 0.45, spesso: 16, dir: a.dir, arco: 2 });
    fila(a, 1.2, 3.8, 3, 0.26, (x, z, t, q) => {
      a.px.suona('water/wave-crash', { x, z, dir: a.dir, contatto: t + 0.05, scala: 0.42 + q * 0.2, velocita: 1.5 });
      for (const s of [-1, 1]) a.px.suona('water/splash', { x: x + a.fz * s * (0.5 + q * 1.4), z: z - a.fx * s * (0.5 + q * 1.4), contatto: t + 0.06, scala: 0.42 });
      scuotili(a, x, z, 1.7, 0.9, t + 0.04);
    });
    a.host.shake(0.15, 0.05);
  },
});
/** MAREMOTO (suprema): il lago le esplode sotto i piedi e quattro muri d'acqua corrono fuori */
voce('maremoto', {
  gesto: evoca('maremoto', 1.0, { tiene: 0.5, fine: 1.1 }),
  carica(a) {
    a.voce('water/whirlpool', { x: a.x, z: a.z, scala: 0.75, durata: a.t + 0.15, velocita: 2 });
  },
  via(a) {
    a.px.suona('water/geyser', { x: a.x, z: a.z - 0.4, contatto: 0, scala: 1.05, strato: 'dietro', velocita: 1.7 });
    for (let i = 0; i < 3; i++) a.px.fronte(a.x, a.z, 0.5, 4.5, { tinta: 'acqua', corsa: 0.5, ritardo: i * 0.12, spesso: 18 - i * 5 });
    cerchio(a.x, a.z, 2, 6, Math.PI / 2, (x, z, g, i) => a.px.suona('water/wave-crash', { x, z, vx: Math.sin(g) * 3, vz: Math.cos(g) * 2.4, dir: g, contatto: 0.22 + (i % 2) * 0.06, scala: 0.62, velocita: 1.4 }));
    cerchio(a.x, a.z, 4, 9, 0.2, (x, z, _g, i) => a.px.suona('water/splash', { x, z, contatto: 0.32 + (i % 3) * 0.03, scala: 0.6 }));
    scuotili(a, a.x, a.z, 4.5, 1.1, 0.15);
    a.host.shake(0.5, 0.13);
  },
});
/** ZAMPILLO (colpo finale) */
voce('zampillo', {});
const getto = (scala: number, forza: number) => (z: Parameters<Parameters<typeof zona>[3]>[0]) => {
  z.voce('water/geyser', { x: z.x, z: z.z, contatto: z.delay, scala, velocita: 1.7 });
  z.voce('water/splash', { x: z.x, z: z.z, contatto: z.delay, scala: scala * 0.9 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'acqua', corsa: 0.25, ritardo: z.delay, spesso: 7 });
  scuotili(z, z.x, z.z, z.r, forza, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.1 * forza, 0.03));
};
zona('esplosione', '#9fe7ff', 1.5, getto(0.48, 0.6));
/** BOLLA PRIGIONE: una grande goccia tremolante solleva il bersaglio, bollicine tutt'attorno */
voce('bolla-prigione', { gesto: abbraccia('bolla-prigione', 0.7, { basso: 0.4 }), via: (a) => void a.px.suona('water/water-orb', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, y: -0.8, scala: 0.5, durata: 0.25 }) });
zona('pioggia', '#5ad8ff', 2.8, (z) => {
  z.voce('water/water-orb', { x: z.x, z: z.z, y: -1.9, scala: 1.35, durata: z.delay + z.t, velocita: 1.3, strato: 'dietro' });
  z.ritmo(0.34, (i) => {
    const g = i * 2.4, d = z.r * 0.75;
    z.px.suona('water/water-orb', { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, y: -0.9, vy: 1.4, vx: -Math.sin(g) * 1.2, vz: -Math.cos(g) * 1.2, scala: 0.42 + (i % 3) * 0.1, durata: 0.8 });
    richiamo(z.px, z.x, z.z, z.r, 'acqua', 0.4, 0, 6);
    if (i % 2) scuotili(z, z.x, z.z, z.r, -0.45);
  });
});
/** GEYSER: quattro getti altissimi, uno dopo l'altro */
voce('geyser', { gesto: palmo('geyser', 0.75, { tiene: 0.6, fine: 1.0 }), via: (a) => void a.px.suona('water/splash', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, scala: 0.55 }) });
zona('esplosione', '#9fe7ff', 1.7, (z) => {
  getto(0.8, 1)(z);
  // la terra cede, e grosse gocce ricadono attorno al getto
  z.voce('crepe', { x: z.x, z: z.z, ritardo: z.delay, tinta: 'mare', scala: 0.55, ruota: z.x });
  cerchio(z.x, z.z, 0.5, 3, z.x, (x, zz, g, i) => z.voce('water/water-orb', { x, z: zz, y: 1.2 + i * 0.4, vx: Math.sin(g) * 1.6, vz: Math.cos(g) * 1.4, vy: -2.2, tinta: 'mare', scala: 0.32, ritardo: z.delay + 0.18 + i * 0.05, durata: 0.55 }));
});

// ═════════════ BRANDO, il guardaboschi ═════════════

/** TRONCO ROTANTE: un tronco vero che rotola, zolle a ogni rimbalzo */
voce('tronco-rotante', {
  gesto: lancia('tronco-rotante', 0.6, { basso: 1, fine: 0.7 }),
  unico(a, e) {
    a.host.cosa('tronco', a.x, a.z, a.dir, e.r);
    fila(a, 0.9, e.r - 0.3, 6, 0.62, (x, z, t, _q, i) => {
      a.px.suona('impacts/heavy-landing', { x, z, ritardo: t, scala: 0.5, tinta: 'terra', specchia: i % 2 > 0 });
      if (i % 2) a.px.suona('nature/quake', { x, z, ritardo: t, scala: 0.26 });
      scuotili(a, x, z, 1, 0.9, t);
    });
    a.host.shake(0.2, 0.05);
  },
});
/** CADUTA DELLA QUERCIA (suprema): una quercia intera cresce e si abbatte: rami, foglie e radici strappate */
voce('caduta-quercia', { gesto: fende('caduta-quercia', 1.0, { verso: 1, alto: 0.9, salto: 0.2, fine: 0.9 }), carica: (a) => void a.voce('nature/leaf-storm', { x: a.x, z: a.z, scala: 0.7, durata: a.t }), unico: (a, e) => a.host.cosa('quercia', e.tx, e.tz, Math.atan2(e.tx - a.x, e.tz - a.z), e.r) });
zona('esplosione', '#9cd060', 3.2, (z) => {
  const t = z.delay;
  z.px.suona('nature/quake', { x: z.x, z: z.z, contatto: t, scala: 0.72 });
  z.voce('explosions/dirt-explosion', { x: z.x, z: z.z, contatto: t, scala: 0.5 });
  z.px.suona('crepe', { x: z.x, z: z.z, ritardo: t, tinta: 'terra', scala: 1.1 });
  z.px.fronte(z.x, z.z, 0.3, z.r, { tinta: 'foglia', corsa: 0.32, ritardo: t, spesso: 12 });
  for (const s of [-1, 1]) z.voce('nature/leaf-storm', { x: z.x + s * 1.5, z: z.z + 0.2, ritardo: t, scala: 0.8, durata: 0.9, velocita: 1.5 });
  cerchio(z.x, z.z, 2.4, 6, 0.3, (x, zz, g, i) => z.voce('nature/thorns', { x, z: zz, contatto: t + 0.08 + i * 0.01, specchia: Math.sin(g) < 0, scala: 0.24 }));
  scuotili(z, z.x, z.z, z.r, 1.3, t);
  z.host.dopo(t, () => z.host.shake(0.6, 0.15));
});
/** SCHEGGIA (colpo finale): il terreno si spacca in paletti */
voce('scheggia', {
  via(a) {
    a.px.suona('nature/thorns', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, dir: a.dir, contatto: 0.02, scala: 0.36, velocita: 1.3 });
    a.px.suona('impacts/hit-spark', { x: a.x + a.fx * 0.9, z: a.z + a.fz * 0.9, y: 0.7, dir: a.dir, gira: true, tinta: 'terra', scala: 0.75 });
    a.px.fronte(a.x, a.z, 0.4, 2.8, { tinta: 'terra', corsa: 0.24, spesso: 9, dir: a.dir, arco: 2 });
    a.host.shake(0.1, 0.03);
  },
});
/** RADICI D'ANCORA: radici grosse come tentacoli si alzano in cerchio e lo tengono piantato */
voce('radici-ancora', {
  gesto: pesta('radici-ancora', 0.8, [], { fine: 0.9 }),
  via(a) {
    cerchio(a.x, a.z, 2.2, 5, 0.35, (x, z, g, i) => a.px.suona('shadow/shadow-tendrils', { x, z, contatto: 0.06 + i * 0.03, tinta: 'terra', scala: 0.6, specchia: Math.sin(g) < 0, velocita: 1.9 }));
    suOgnuno(a, a.x, a.z, 3.4, 5, (f, d) => a.px.suona('nature/root-snare', { x: f.x, z: f.z, contatto: 0.14 + d * 0.03, scala: 0.7 }));
    a.px.fronte(a.x, a.z, 0.3, 3.4, { tinta: 'foglia', corsa: 0.36, spesso: 9 });
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'terra', scala: 1.05 });
    scuotili(a, a.x, a.z, 3.4, 0.8, 0.08);
    a.host.shake(0.3, 0.08);
  },
});
/** RUGGITO DEL BOSCO: le foglie del bosco gli corrono incontro in un turbine */
voce('ruggito-bosco', {
  gesto: urla('ruggito-bosco', 0.75, { tiene: 0.6 }),
  via(a) {
    a.px.suona('nature/leaf-storm', { x: a.x, z: a.z, scala: 1.35, durata: 1.0, velocita: 1.9 });
    for (let i = 0; i < 3; i++) richiamo(a.px, a.x, a.z, 4.2, 'foglia', 0.42, i * 0.12, 9 - i * 2);
    cerchio(a.x, a.z, 3.2, 6, 0.5, (x, z, g, i) => a.px.suona('nature/leaf-storm', { x, z, vx: -Math.sin(g) * 3.4, vz: -Math.cos(g) * 3.4, scala: 0.42, durata: 0.75, ritardo: i * 0.03, velocita: 2 }));
    scuotili(a, a.x, a.z, 4.2, -0.8, 0.1);
    a.host.shake(0.3, 0.07);
  },
});

// ═════════════ CASSIO, il bardo ═════════════

const note = (a: Atto, n: number, r: number, tinta: string | undefined, t0 = 0, scala = 1) =>
  cerchio(a.x, a.z, r, n, 0.4, (x, z, g, i) => a.px.suona(i % 2 ? 'nota-2' : 'nota-1', { x: a.x + (x - a.x) * 0.4, z: a.z + (z - a.z) * 0.4, vx: Math.sin(g) * r * 0.7, vz: Math.cos(g) * r * 0.55, ritardo: t0 + (i % 3) * 0.05, tinta, scala }));
/** BALLATA DI FERRO: tre pennate, tre cerchi a tempo, note che marciano */
voce('ballata-ferro', {
  gesto: suona('ballata-ferro', 0.7, { battute: 2, passo: 0.24 }),
  via(a) {
    for (let i = 0; i < 3; i++) {
      const t = i * 0.24;
      a.px.fronte(a.x, a.z, 0.4, 3, { tinta: 'oro', corsa: 0.36, ritardo: t, spesso: 9 });
      note(a, 4, 1.8, i % 2 ? 'metallo' : undefined, t, 1);
      scuotili(a, a.x, a.z, 3, 0.4, t + 0.05);
    }
    a.host.shake(0.1, 0.03);
  },
});
/** CRESCENDO (suprema): il concerto sale: ogni accordo piu' largo, l'ultimo e' un tuono d'oro */
voce('crescendo', {
  gesto: suona('crescendo', 1.0, { battute: 4, passo: 0.17, slancio: 1, fine: 0.9 }),
  carica(a) {
    for (let i = 0; i < 4; i++) a.voce(i % 2 ? 'nota-2' : 'nota-1', { x: a.x + (i - 1.5) * 0.5, z: a.z, ritardo: a.t * (0.2 + i * 0.18), scala: 1 });
  },
  via(a) {
    a.px.suona('lightning/thunderclap', { x: a.x, z: a.z, tinta: 'oro', scala: 0.82 });
    a.px.suona('holy/sunburst', { x: a.x, z: a.z - 0.3, y: 1.4, tinta: 'oro', scala: 1.1, durata: 0.35, strato: 'dietro' });
    for (let i = 0; i < 5; i++) {
      a.px.fronte(a.x, a.z, 0.4, 2.4 + i * 0.6, { tinta: ['oro', 'rosa', 'sacro', 'fulmine', 'oro'][i], corsa: 0.42, ritardo: i * 0.17, spesso: 8 + i * 2 });
      note(a, 5 + i, 1.6 + i * 0.6, ['oro', 'rosa', 'cura', 'fulmine', 'oro'][i], i * 0.17, 1 + i * 0.08);
      a.host.dopo(i * 0.17, () => a.host.shake(0.12 + i * 0.05, 0.03 + i * 0.01));
    }
    for (let i = 0; i < 3; i++) a.px.suona('explosions/firework-burst', { x: a.x + (i - 1) * 2.2, z: a.z - 0.5, y: 3.3, tinta: ['rosa', 'oro', 'fulmine'][i], scala: 0.65, contatto: 0.68 + i * 0.07 });
    for (let i = 0; i < 3; i++) scuotili(a, a.x, a.z, 4.8, 0.6 + i * 0.25, 0.06 + i * 0.25);
  },
});
/** ACCORDO (colpo finale): la nota rimbalza da uno all'altro */
voce('accordo', {
  catena(a, pts) {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.08;
      vola(a, i % 2 ? 'nota-1' : 'nota-2', { scala: 1.1 }, p, q, 0.08 + 0.03 * i, 0.3, t, 0.1);
      a.px.suona('impacts/crit-hit', { x: q[0], z: q[1], ritardo: t + 0.08, tinta: 'oro', scala: 0.5 });
      a.px.fronte(q[0], q[1], 0.2, 1, { tinta: 'oro', corsa: 0.25, ritardo: t + 0.08, spesso: 4 });
      a.px.suona(i % 2 ? 'nota-2' : 'nota-1', { x: q[0], z: q[1], ritardo: t + 0.1, scala: 0.9 });
    }
  },
});
/** NOTA STRIDULA: archi di suono stretti che viaggiano in linea fino in fondo */
voce('nota-stridula', {
  gesto: suona('nota-stridula', 0.6, { battute: 0, slancio: 0.8 }),
  unico(a, e) {
    for (let i = 0; i < 5; i++) a.px.fronte(a.x - a.fx * 0.4, a.z - a.fz * 0.4, 0.8, e.r + 0.4, { tinta: i % 2 ? 'sacro' : 'volt', corsa: 0.5, ritardo: i * 0.06, spesso: 9, dir: a.dir, arco: 0.75 });
    for (let i = 0; i < 4; i++) vola(a, i % 2 ? 'nota-1' : 'nota-2', { tinta: i % 2 ? 'sacro' : 'volt', scala: 1.5 }, [a.x + a.fx, a.z + a.fz], [e.tx + a.fz * (i - 1.5) * 0.5, e.tz - a.fx * (i - 1.5) * 0.5], 0.4, 0.25, i * 0.07, 0.1);
    fila(a, 1.6, e.r, 4, 0.3, (x, z, t) => {
      a.px.suona('impacts/parry', { x, z, ritardo: t, tinta: 'volt', scala: 0.42 });
      scuotili(a, x, z, 1.1, 0.8, t);
    });
    a.host.shake(0.15, 0.05);
  },
});
/** SERENATA: dondola piano, note rosa e petali che salgono */
voce('serenata', {
  gesto: suona('serenata', 0.8, { battute: 3, passo: 0.26, fine: 0.5 }),
  via(a) {
    for (let i = 0; i < 3; i++) note(a, 4, 1.4 + i * 0.4, 'rosa', i * 0.26, 0.95);
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1, tinta: 'rosa', scala: 0.6 });
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'rosa', corsa: 0.7, spesso: 6 });
    cerchio(a.x, a.z, 1.6, 3, 0.6, (x, z, _g, i) => a.px.suona('holy/blessing', { x, z, tinta: 'rosa', scala: 0.55, ritardo: 0.1 + i * 0.1, durata: 0.8 }));
  },
});

// ═════════════ DAGNA, la balestriera ═════════════

/** DARDO ESPLOSIVO: miccia accesa, volo ad arco, botto */
voce('dardo-esplosivo', {
  gesto: tira('dardo-esplosivo', 0.6, { ginocchio: 0.8, alto: 0.2 }),
  carica: (a) => void a.voce('impacts/hit-spark', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: 1, ruota: 1.2, ritardo: a.t * 0.55, tinta: 'fuoco', scala: 0.45 }),
  unico(a, e) {
    vola(a, 'fire/fireball', { scala: 0.42, gira: true }, [a.x + a.fx * 0.6, a.z + a.fz * 0.6], [e.tx, e.tz], 0.49, 0.9);
    a.px.suona('impacts/hit-spark', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: 0.9, dir: a.dir, gira: true, tinta: 'fuoco', scala: 0.7 });
    a.host.shake(0.1, 0.03);
  },
});
zona('esplosione', '#ff8a3a', 2.2, (z) => {
  z.voce('explosions/big-explosion', { x: z.x, z: z.z, contatto: z.delay, scala: 0.42 });
  z.host.dopo(z.delay, () => (z.px.aTerra('fire/fire-ring', z.x, z.z, z.r), z.host.shake(0.3, 0.08)));
  scuotili(z, z.x, z.z, z.r, 1, z.delay);
});
/** SALVA DI CATAPULTA (suprema): alza il segnale, e otto massi in fiamme cadono dalle montagne */
voce('salva-catapulta', {
  gesto: urla('salva-catapulta', 1.0, { tiene: 0.8, avanti: 1 }),
  via(a) {
    a.px.suona('explosions/firework-burst', { x: a.x, z: a.z, y: 4.2, tinta: 'fuoco', scala: 0.7, contatto: 0.22 });
    a.px.suona('projectiles/rocket', { x: a.x, z: a.z, y: 1, vy: 14, ruota: Math.PI / 2, durata: 0.23, scala: 0.45 });
    a.host.shake(0.2, 0.05);
  },
});
zona('esplosione', '#ff9a3a', 2, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'fuoco', scala: 0.6 });
  z.voce('fire/meteor', { x: z.x, z: z.z, contatto: z.delay, tinta: 'brace', scala: 0.5, velocita: 1.2, specchia: z.x > 0 && Math.floor(z.x * 7) % 2 === 0 });
  z.voce('explosions/dirt-explosion', { x: z.x, z: z.z, contatto: z.delay, scala: 0.38, velocita: 1.3 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { corsa: 0.24, ritardo: z.delay, spesso: 8, tinta: 'terra' });
  scuotili(z, z.x, z.z, z.r, 0.9, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.22, 0.05));
});
/** QUADRELLO (colpo finale): trapassa tutto in linea */
voce('quadrello', {
  unico(a, e) {
    vola(a, 'projectiles/arrow', { tinta: 'metallo', scala: 1.3, gira: true, dir: a.dir }, [a.x + a.fx * 0.6, a.z + a.fz * 0.6], [e.tx, e.tz], e.r / 46, 0, 0, 0.9);
    a.px.suona('melee/thrust', { x: a.x, z: a.z, y: 0.9, dir: a.dir, gira: true, tinta: 'metallo', contatto: 0, scala: 0.7 });
    fila(a, 2, e.r, 3, 0.15, (x, z, t) => scuotili(a, x, z, 1, 0.7, t));
    a.host.shake(0.12, 0.04);
  },
});
/** ARPIONE: la catena schiocca fino al primo e da li' agli altri */
voce('arpione', {
  gesto: lancia('arpione', 0.6, { giro: 1.2 }),
  catena(a, pts) {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.07, d = Math.hypot(q[0] - p[0], q[1] - p[1]), dir = Math.atan2(q[0] - p[0], q[1] - p[1]);
      a.px.suona('melee/whip-crack', { x: p[0], z: p[1], y: 0.85, dir, gira: true, contatto: t + 0.05, tinta: 'metallo', scala: Math.max(0.35, d / 6.6), velocita: 1.6 });
      a.px.suona('impacts/crit-hit', { x: q[0], z: q[1], dir, ritardo: t + 0.05, tinta: 'metallo', scala: 0.6 });
      // la catena resta tesa un attimo, poi strappa verso chi tira
      for (let k = 0; k < 4; k++) filo(a, p, q, k % 2 ? '#9aa6ba' : '#ffffff', t + 0.02 + k * 0.05, { largo: 0.045, rami: 0, vita: 0.09 });
      scuotili(a, q[0] + (q[0] - p[0]) * 0.1, q[1] + (q[1] - p[1]) * 0.1, 0.5, 0.9, t + 0.05);
    }
    a.host.shake(0.15, 0.04);
  },
});
/** MINE CHIODATE: scattano punte di ferro */
voce('mina-chiodata', { gesto: lancia('mina-chiodata', 0.65, { basso: 1 }) });
zona('esplosione', '#ffb35c', 1.5, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'metallo', scala: 0.45 });
  z.voce('impacts/parry', { x: z.x, z: z.z, contatto: z.delay, scala: 0.6, tinta: 'oro' });
  for (let i = 0; i < 4; i++) z.voce('ghiaccio-' + (2 + (i % 2)), { x: z.x + (i - 1.5) * 0.42, z: z.z + (i % 2) * 0.35, ritardo: z.delay + i * 0.012, tinta: 'metallo', scala: 0.62, specchia: i > 1, velocita: 1.6 });
  z.voce('impacts/heavy-landing', { x: z.x, z: z.z, contatto: z.delay, scala: 0.5 });
  scuotili(z, z.x, z.z, z.r, 0.8, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.1, 0.03));
});

// ═════════════ SIRIO, l'astrologo ═════════════

let ultimaStella: { x: number; z: number; t: number } | null = null;
/** COSTELLAZIONE: ogni stella si unisce alla precedente con un filo di luce, poi scoppia */
voce('costellazione', {
  gesto: cielo('costellazione', 0.7, { punta: 0.06, torce: 0.5 }),
  via(a) {
    ultimaStella = null;
    a.px.suona('arcane/star-fall', { x: a.x, z: a.z, y: 0.6, tinta: 'oro', scala: 0.35 });
  },
});
zona('esplosione', '#ffe9a0', 1.7, (z) => {
  const p = ultimaStella;
  ultimaStella = { x: z.x, z: z.z, t: z.delay };
  z.voce('pickups/power-star', { x: z.x, z: z.z, y: 1.1, tinta: 'oro', scala: 0.75, durata: z.delay, ritardo: Math.max(0, z.delay - 0.45) });
  if (p) z.host.dopo(Math.max(0, z.delay - 0.4), () => {
    for (let k = 0; k < 3; k++) z.host.dopo(k * 0.13, () => z.host.fendenti.saetta(p.x, 1.6, p.z, z.x, 1.6, z.z, '#ffe9a0', { largo: 0.03, rami: 0, vita: 0.2 }));
  });
  z.voce('arcane/mana-burst', { x: z.x, z: z.z, contatto: z.delay, tinta: 'oro', scala: 0.52 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'oro', corsa: 0.25, ritardo: z.delay, spesso: 6 });
  scuotili(z, z.x, z.z, z.r, 0.8, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.14, 0.04));
});
/** COMETA (suprema): una testa di ghiaccio azzurro con la coda lunga attraversa tutto il campo */
voce('cometa', {
  gesto: lancia('cometa', 1.0, { giro: 1.4, salto: 0.3, fine: 0.9 }),
  carica: (a) => void a.voce('arcane/arcane-orb', { x: a.x, z: a.z, y: 0.6, tinta: 'fulmine', scala: 0.85, durata: a.t }),
  unico(a, e) {
    const T = 0.42;
    vola(a, 'fire/fireball', { tinta: 'fulmine', scala: 1.75, gira: true, dir: a.dir }, [a.x + a.fx * 0.8, a.z + a.fz * 0.8], [e.tx, e.tz], T, 0, 0, 0.8);
    vola(a, 'ice/ice-lance', { tinta: 'ghiaccio', scala: 1.3, gira: true, dir: a.dir }, [a.x + a.fx * 0.8, a.z + a.fz * 0.8], [e.tx, e.tz], T, 0, 0, 0.8);
    fila(a, 1.4, e.r - 0.4, 8, T * 0.95, (x, z, t, _q, i) => {
      a.px.suona('ice/snowflake-burst', { x, z, y: -0.9, ritardo: t, tinta: i % 2 ? 'fulmine' : 'ghiaccio', scala: 0.5 });
      for (let k = 0; k < 2; k++) a.px.suona('lingua-' + (1 + ((i + k) % 3)), { x: x + a.fz * (k - 0.5) * 0.7, z: z - a.fx * (k - 0.5) * 0.7, ritardo: t + 0.04, tinta: 'fulmine', scala: 1, velocita: 1.1 });
      scuotili(a, x, z, 1.1, 1.1, t);
    });
    a.px.suona('explosions/plasma-explosion', { x: e.tx, z: e.tz, y: 0.9, contatto: T, scala: 0.7 });
    a.px.suona('crepe', { x: e.tx, z: e.tz, ritardo: T, tinta: 'fulmine', scala: 0.8 });
    a.host.dopo(T, () => a.host.shake(0.4, 0.1));
    a.host.shake(0.3, 0.08);
  },
});
/** STELLA CADENTE (colpo finale) */
voce('stella-cadente', {});
zona('esplosione', '#ffe9a0', 1.6, (z) => {
  z.host.dopo(Math.max(0, z.delay - 0.3), () => cade(z.px, 'pickups/power-star', z.x, z.z, { tinta: 'oro', scala: 0.7, vel: 17, alto: 5, storto: 5 }));
  z.voce('impacts/crit-hit', { x: z.x, z: z.z, contatto: z.delay, tinta: 'oro', scala: 0.8 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'oro', corsa: 0.22, ritardo: z.delay, spesso: 6 });
  scuotili(z, z.x, z.z, z.r, 0.7, z.delay);
});
/** ORBITA: tre pianeti di colore diverso girano sempre piu' larghi */
voce('orbita', {
  gesto: vortice('orbita', 0.75, 1, { durata: 0.55 }),
  via(a) {
    const T = ['oro', 'rosa', 'fulmine'] as const;
    for (let k = 0; k < 3; k++) {
      const p = { x: a.x, z: a.z, y: 0 };
      a.px.suona('arcane/arcane-orb', { x: p.x, z: p.z, y: -1.1, segue: p, tinta: T[k], scala: 0.62 + k * 0.08, durata: 0.8, velocita: 2 });
      let t = 0;
      a.host.ogni((dt) => {
        t += dt;
        const u = Math.min(1, t / 0.8), g = a.dir + (k * Math.PI * 2) / 3 + u * 7.5, r = 0.6 + 2.7 * Math.sqrt(u);
        p.x = a.x + Math.sin(g) * r;
        p.z = a.z + Math.cos(g) * r;
        return u < 1;
      });
    }
    a.px.fronte(a.x, a.z, 0.3, 3.6, { tinta: 'oro', corsa: 0.4, spesso: 6 });
    a.px.fronte(a.x, a.z, 0.3, 3.6, { tinta: 'notte', corsa: 0.5, ritardo: 0.2, spesso: 8 });
    scuotili(a, a.x, a.z, 3.6, 0.9, 0.08);
    a.host.shake(0.2, 0.05);
  },
});
/** VIA LATTEA: una galassia gira sul prato e le stelle ci cadono dentro */
voce('via-lattea', { gesto: evoca('via-lattea', 0.8, { largo: 0.9 }) });
zona('pioggia', '#c8d8ff', 3, (z) => {
  z.voce('water/whirlpool', { x: z.x, z: z.z, tinta: 'arcano', scala: z.r / 2.76, durata: z.delay + z.t, velocita: 1.6 });
  z.ritmo(0.5, (i) => {
    const g = i * 2.4;
    z.px.suona('arcane/star-fall', { x: z.x + Math.sin(g) * 1.2, z: z.z + Math.cos(g) * 1.2, tinta: i % 2 ? 'notte' : 'rosa', scala: 0.55, velocita: 1.4 });
    scuotili(z, z.x, z.z, z.r, -0.45, 0.2);
  });
});

// ═════════════ ZAIRA, la danzatrice della sabbia ═════════════

/** TURBINE DI SABBIA: due giri di ventaglio, la sabbia si alza in una colonna che gira con lei */
voce('turbine-sabbia', {
  gesto: vortice('turbine-sabbia', 0.5, 2, { durata: 0.62, fine: 0.4 }),
  via(a) {
    a.px.suona('nature/tornado', { x: a.x, z: a.z, segue: a.host.corpo(a.id) ?? undefined, tinta: '!sabbia', scala: 0.62, durata: 0.62, velocita: 2 });
    for (let i = 0; i < 2; i++) a.px.suona('melee/spin-slash', { x: a.x, z: a.z, y: 0.1 + i * 0.3, contatto: 0.05 + i * 0.25, tinta: 'sabbia', scala: 0.75 + i * 0.1, specchia: i > 0 });
    a.px.fronte(a.x, a.z, 0.3, 3.1, { tinta: 'sabbia', corsa: 0.4, spesso: 14 });
    cerchio(a.x, a.z, 2.4, 6, 0, (x, z, g, i) => a.px.suona('explosions/dirt-explosion', { x, z, tinta: '!sabbia', scala: 0.2, ritardo: 0.1 + i * 0.05, specchia: Math.sin(g) < 0, velocita: 1.6 }));
    scuotili(a, a.x, a.z, 3.1, 0.8, 0.08);
    a.host.shake(0.12, 0.04);
  },
});
/** TEMPESTA DEL DESERTO (suprema): tre trombe d'aria girano dentro la bufera per quattro secondi */
voce('tempesta-deserto', {
  gesto: vortice('tempesta-deserto', 1.0, 2, { durata: 0.7, fine: 0.7 }),
  carica: (a) => void a.voce('nature/tornado', { x: a.x, z: a.z, tinta: '!sabbia', scala: 0.42, durata: a.t }),
  via: (a) => a.host.shake(0.3, 0.08),
});
zona('pioggia', '#e8b060', 4.2, (z) => {
  for (let k = 0; k < 3; k++) {
    const p = { x: z.x, z: z.z, y: 0 };
    z.voce('nature/tornado', { x: z.x, z: z.z, segue: p, tinta: '!sabbia', scala: 0.72 + k * 0.1, durata: z.delay + z.t, velocita: 1.5, specchia: k % 2 > 0 });
    let t = 0;
    const fine = z.delay + z.t;
    z.host.ogni((dt) => {
      t += dt;
      const g = (k * Math.PI * 2) / 3 + t * 1.9, r = 2.5 * Math.min(1, 0.3 + t * 1.5);
      p.x = z.x + Math.sin(g) * r;
      p.z = z.z + Math.cos(g) * r * 0.9;
      return t < fine + 0.4;
    });
  }
  z.ritmo(0.24, (i) => {
    const g = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * z.r;
    if (i % 2 === 0) richiamo(z.px, z.x, z.z, z.r, 'sabbia', 0.5, 0, 16);
    z.px.suona('explosions/dirt-explosion', { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, tinta: '!sabbia', scala: 0.24, velocita: 1.7 });
    if (i % 3 === 0) scuotili(z, z.x, z.z, z.r, -0.5);
  });
});
/** LAMA DI DUNA (colpo finale): una falce di sabbia */
voce('lama-duna', {
  via(a) {
    a.px.suona('melee/scythe-reap', { x: a.x, z: a.z, dir: a.dir, contatto: 0, tinta: 'sabbia', scala: 0.95, velocita: 1.3 });
    a.px.fronte(a.x, a.z, 0.5, 3, { tinta: 'sabbia', corsa: 0.26, spesso: 12, dir: a.dir, arco: 2.1 });
    a.px.suona('explosions/dirt-explosion', { x: a.x + a.fx * 1.8, z: a.z + a.fz * 1.8, tinta: '!sabbia', scala: 0.26, velocita: 1.4 });
  },
});
/** PASSO MIRAGGIO: lascia al suo posto un miraggio che si sfa in granelli */
voce('passo-miraggio', {
  gesto: scatta('passo-miraggio', 0.45, 0.31, { giro: 1, testa: -0.3 }),
  via(a) {
    a.px.suona('spawn/disintegrate', { x: a.x, z: a.z, dir: a.dir + Math.PI, contatto: 0, tinta: 'sabbia', scala: 1, velocita: 1.5 });
    fila(a, 1.2, 4.8, 4, 0.3, (x, z, t, _q, i) => {
      a.px.suona('explosions/dirt-explosion', { x, z, ritardo: t, tinta: '!sabbia', scala: 0.2, velocita: 1.7 });
      a.px.suona('melee/double-slash', { x: x - a.fx * 0.9, z: z - a.fz * 0.4, dir: a.dir, contatto: t + 0.03, tinta: 'oro', scala: 0.45, y: (i % 2) * 0.2 });
      scuotili(a, x, z, 0.9, 0.7, t);
    });
    a.host.shake(0.1, 0.04);
  },
});
/** COLONNA DI SABBIA: un getto dal sottosuolo, alto come una torre */
voce('colonna-sabbia', { gesto: evoca('colonna-sabbia', 0.65, { tiene: 0.4, largo: 0.3 }) });
zona('esplosione', '#e8b060', 2.4, (z) => {
  z.px.fronte(z.x, z.z, z.r, 0.3, { tinta: 'sabbia', corsa: z.delay, spesso: 10 });
  z.voce('water/geyser', { x: z.x, z: z.z, contatto: z.delay, tinta: 'sabbia', scala: 1.05, velocita: 1.2 });
  z.voce('explosions/dirt-explosion', { x: z.x, z: z.z, contatto: z.delay, tinta: '!sabbia', scala: 0.5 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'sabbia', corsa: 0.26, ritardo: z.delay, spesso: 12 });
  scuotili(z, z.x, z.z, z.r, 1, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.28, 0.08));
});

// ═════════════ THALASSA, la regina dell'abisso ═════════════

/** VORTICE ABISSALE: un gorgo vero si apre a terra, ci sbucano tentacoli */
voce('vortice-abissale', { gesto: palmo('vortice-abissale', 0.7, { tiene: 0.55 }), via: (a) => void a.px.suona('water/splash', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, tinta: 'mare', scala: 0.55 }) });
zona('pioggia', '#2ab8ff', 3, (z) => {
  z.voce('water/whirlpool', { x: z.x, z: z.z, scala: z.r / 2.76, durata: z.delay + z.t, velocita: 2 });
  z.px.suona('water/splash', { x: z.x, z: z.z, contatto: z.delay, scala: 0.9 });
  z.ritmo(0.45, (i) => {
    const g = i * 2.4;
    z.px.suona('water/splash', { x: z.x + Math.sin(g) * 1.8, z: z.z + Math.cos(g) * 1.8, scala: 0.42 });
    if (i % 3 === 0) z.px.suona('shadow/shadow-tendrils', { x: z.x, z: z.z, contatto: 0.1, tinta: 'mare', scala: 0.62, velocita: 2.4 });
    scuotili(z, z.x, z.z, z.r, -0.5, 0.1);
  });
});
/** COLPO DI MAREA (colpo finale) */
voce('colpo-marea', {
  via(a) {
    a.px.suona('water/water-jet', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, y: 0.75, dir: a.dir, gira: true, tinta: 'mare', scala: 0.48, durata: 0.22, velocita: 1.5 });
    for (const s of [-0.5, 0, 0.5]) a.px.suona('water/splash', { x: a.x + Math.sin(a.dir + s) * 2.4, z: a.z + Math.cos(a.dir + s) * 2.4, contatto: 0.1, tinta: 'mare', scala: 0.45 });
    a.px.fronte(a.x, a.z, 0.4, 3.2, { tinta: 'mare', corsa: 0.26, spesso: 11, dir: a.dir, arco: 2.1 });
  },
});
/** MURO D'ACQUA: una corona di getti verde mare si alza tutt'attorno */
voce('muro-acqua', {
  gesto: evoca('muro-acqua', 0.8, { tiene: 0.45, largo: 1.1 }),
  via(a) {
    cerchio(a.x, a.z, 2.2, 9, 0.35, (x, z, g, i) => a.px.suona('water/geyser', { x, z, vx: Math.sin(g) * 1.6, vz: Math.cos(g) * 1.6, contatto: 0.03 + (i % 3) * 0.03, tinta: 'mare', scala: 0.5, velocita: 1.8 }));
    a.px.fronte(a.x, a.z, 0.4, 3.5, { tinta: 'mare', corsa: 0.36, spesso: 15 });
    a.px.fronte(a.x, a.z, 0.4, 3.5, { tinta: 'acqua', corsa: 0.45, ritardo: 0.12, spesso: 8 });
    scuotili(a, a.x, a.z, 3.5, 1, 0.08);
    a.host.shake(0.25, 0.07);
  },
});
/** TRIDENTE DELLA TEMPESTA: tre lampi verde mare per ogni nemico, come le punte del tridente */
voce('tridente-tempesta', {
  gesto: affondo('tridente-tempesta', 0.65, { alto: 0.5, fermo: 0.3 }),
  catena(a, pts) {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.07;
      for (const s of [-0.22, 0, 0.22]) filo(a, [p[0] + s, p[1]], [q[0] + s, q[1] + s * 0.5], s ? '#4ce8d8' : '#ffffff', t + Math.abs(s) * 0.1, { largo: 0.06, rami: 2, vita: 0.26 });
      a.px.suona('water/splash', { x: q[0], z: q[1], contatto: t + 0.02, tinta: 'mare', scala: 0.6 });
      a.px.suona('lightning/zap-hit', { x: q[0], z: q[1], y: 0.7, contatto: t + 0.02, tinta: 'mare', scala: 0.75, dir: Math.atan2(q[0] - p[0], q[1] - p[1]) });
      scuotili(a, q[0] - 0.1, q[1], 0.5, 0.9, t + 0.02);
    }
    a.host.shake(0.2, 0.06);
  },
});

// ═════════════ ELIOS, il sole ═════════════

/** RAGGIO SOLARE: il sole gli si accende sulla corda e diventa un raggio d'oro */
voce('raggio-solare', {
  gesto: tira('raggio-solare', 0.7, { fine: 0.8 }),
  carica: (a) => void a.voce('holy/sunburst', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: 1.1, scala: 0.5, durata: a.t + 0.35 }),
  unico(a, e) {
    a.px.suona('arcane/arcane-beam', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, y: 0.95, dir: a.dir, gira: true, tinta: 'sacro', scala: e.r / 9, durata: 0.36, velocita: 2.2 });
    fila(a, 1.6, e.r - 0.4, 7, 0.22, (x, z, t, _q, i) => {
      a.px.suona('lingua-' + (1 + (i % 3)), { x, z, ritardo: t + 0.05, tinta: 'sacro', scala: 1.05, velocita: 1.2 });
      if (i % 2) a.px.suona('impacts/crit-hit', { x, z, dir: a.dir, ritardo: t, tinta: 'sacro', scala: 0.5 });
      scuotili(a, x, z, 1.1, 0.8, t);
    });
    a.host.shake(0.22, 0.07);
  },
});
/** SOLE NASCENTE (suprema): un sole intero scende piano sul bersaglio, tocca terra e incendia tutto */
voce('sole-nascente', {
  gesto: cielo('sole-nascente', 1.1, { punta: 0.3, fine: 1.2, torce: 0 }),
  carica: (a) => void a.voce('holy/holy-pillar', { x: a.x, z: a.z - 0.15, contatto: a.t * 0.75, scala: 0.6, strato: 'dietro', velocita: 1.9 }),
});
zona('esplosione', '#ffcc33', 3.8, (z) => {
  const t = z.delay, p = { x: z.x, z: z.z, y: 0 };
  z.voce('mirino', { x: z.x, z: z.z, contatto: t, tinta: 'sacro', scala: 1.7 });
  let q = 0;
  z.voce('holy/sunburst', { x: z.x, z: z.z, y: 1, segue: p, scala: 1.55, durata: t + 0.04, velocita: 2.4 });
  z.host.ogni((dt) => ((q = Math.min(1, q + dt / Math.max(0.05, t))), (p.y = 5.5 * (1 - q * q)), q < 1));
  p.y = 5.5;
  z.voce('explosions/big-explosion', { x: z.x, z: z.z, contatto: t, tinta: 'sacro', scala: 0.75 });
  z.voce('holy/holy-pillar', { x: z.x, z: z.z, contatto: t + 0.04, scala: 0.95, velocita: 1.9 });
  z.host.dopo(t, () => {
    z.px.aTerra('fire/fire-ring', z.x, z.z, z.r, { tinta: 'sacro' });
    z.px.suona('crepe', { x: z.x, z: z.z, tinta: 'fuoco', scala: 1.3 });
    z.host.shake(0.65, 0.16);
  });
  scuotili(z, z.x, z.z, z.r, 1.3, t);
});
/** FRECCE DELL'ALBA (colpo finale) */
voce('freccia-alba', { via: (a) => void a.px.suona('impacts/hit-spark', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: 0.9, dir: a.dir, gira: true, tinta: 'sacro', scala: 0.7 }) });
tiro('freccia', '#fff3b0', { nome: 'projectiles/arrow', o: { tinta: 'sacro', scala: 0.9 } });
/** ECLISSI: il sole si fa nero, i raggi restano ai bordi e tirano dentro */
voce('eclisse', { gesto: abbraccia('eclisse', 0.8, { fine: 0.9 }) });
zona('pioggia', '#ffcc33', 3, (z) => {
  z.voce('shadow/eclipse', { x: z.x, z: z.z - 0.6, y: 4.2, tinta: 'fuoco', scala: 0.6, durata: z.delay + z.t, velocita: 2, strato: 'dietro' });
  z.ritmo(0.32, (i) => {
    richiamo(z.px, z.x, z.z, z.r, i % 2 ? 'fuoco' : 'sacro', 0.42, 0, 8);
    const g = i * 2.4;
    z.px.suona('lingua-' + (1 + (i % 3)), { x: z.x + Math.sin(g) * 2.4, z: z.z + Math.cos(g) * 2.4, vx: -Math.sin(g) * 2, vz: -Math.cos(g) * 2, scala: 1, velocita: 1.2 });
    if (i % 2) scuotili(z, z.x, z.z, z.r, -0.5);
  });
});

