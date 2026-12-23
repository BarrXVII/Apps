/**
 * LE MOSSE DEGLI EROI (prima meta': Bruno ... Ada). Una voce per abilita': il gesto, poi quello che si vede.
 * Effetti da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import { cade, cerchio, fila, richiamo, scuotili, suOgnuno, tiro, voce, vola, zona } from './abilita-base';
import { A, B, C, GIU, P, affondo, cielo, evoca, fende, gesto, lancia, martella, palmo, pesta, pianta, prega, schianto, scatta, spinta, tira, urla, versa, vortice } from './abilita-gesti';

// ═════════════ BRUNO, il fabbro ═════════════

/** COLPO D'INCUDINE: l'incudine vera gli cade davanti insieme al martello */
voce('incudine', {
  gesto: schianto('incudine', 0.8, { salto: 0.3, torce: 0.35, fine: 0.8 }),
  carica(a) {
    a.host.cosa('incudine', a.x + a.fx * 0.9, a.z + a.fz * 0.9, a.dir, a.t);
  },
  via(a) {
    const x = a.x + a.fx * 0.9, z = a.z + a.fz * 0.9;
    a.px.suona('impacts/ground-slam', { x, z, tinta: 'brace', scala: 0.62 });
    a.px.suona('crepe', { x, z, tinta: 'fuoco', scala: 1.05, ruota: a.dir });
    a.px.fronte(x, z, 0.3, 2.9, { tinta: 'brace', corsa: 0.3, spesso: 9 });
    a.px.suona('impacts/parry', { x, z, y: 0.5, tinta: 'fuoco', scala: 0.8 });
    scuotili(a, x, z, 2.9, 1);
    a.host.shake(0.25, 0.1);
  },
});
/** FORGIA ARDENTE (suprema): la fornace gli si accende addosso, il fuoco gli sale lungo il corpo e scoppia */
voce('forgia', {
  gesto: martella('forgia', 1.0, 3, { fine: 0.9 }),
  carica(a) {
    for (let i = 1; i < 3; i++) a.voce('impacts/parry', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, ritardo: (a.t * i) / 3, tinta: 'fuoco', scala: 0.55 + i * 0.15 });
  },
  via(a) {
    a.px.suona('fire/fire-tornado', { x: a.x, z: a.z, scala: 0.62, durata: 0.9, velocita: 1.4 });
    a.px.suona('fire/flame-pillar', { x: a.x, z: a.z - 0.5, contatto: 0.12, scala: 0.6, strato: 'dietro', velocita: 1.9 });
    a.px.aTerra('fire/fire-ring', a.x, a.z, 2);
    a.host.shake(0.4, 0.12);
  },
});
/** MARTELLO TELLURICO: spuntoni di roccia che corrono in linea, sempre piu' alti */
voce('martello-tellurico', {
  gesto: schianto('martello-tellurico', 0.8, { salto: 0.12, torce: 0.7, fermo: 0.35, ginocchio: 0.15 }),
  via: (a) => a.px.suona('impacts/ground-slam', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, tinta: 'terra', scala: 0.5 }),
  unico(a, e) {
    fila(a, 1.4, e.r - 0.4, 5, 0.34, (x, z, t, q, i) => {
      a.px.suona('nature/earth-spike', { x, z, contatto: t + 0.02, scala: 0.42 + 0.3 * q, specchia: i % 2 > 0 });
      scuotili(a, x, z, 0.9, 0.9, t);
    });
    a.host.shake(0.2, 0.06);
  },
});
/** PIOGGIA DI SCINTILLE: il metallo rovente schizza in alto a fontana e ricade tutt'attorno */
voce('pioggia-scintille', {
  gesto: martella('pioggia-scintille', 0.85, 2, { fine: 0.7 }),
  carica: (a) => void a.voce('impacts/parry', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, contatto: a.t * 0.5, tinta: 'fuoco', scala: 0.6 }),
  via(a) {
    a.px.suona('explosions/firework-burst', { x: a.x, z: a.z, y: 2.1, tinta: 'fuoco', scala: 0.85, contatto: 0.05 });
    a.px.fronte(a.x, a.z, 0.3, 3.4, { tinta: 'fuoco', corsa: 0.34, spesso: 5 });
    cerchio(a.x, a.z, 2.7, 9, 0.3, (x, z, _g, i) => {
      const t = cade(a.px, 'fire/fireball', x, z, { scala: 0.32, vel: 13, alto: 4, ritardo: 0.05 + i * 0.03 });
      a.px.suona('lingua-' + (1 + (i % 3)), { x, z, ritardo: t, velocita: 1.5 });
      a.px.suona('impacts/hit-spark', { x, z, y: 0.3, ruota: 1.2, ritardo: t, tinta: 'fuoco', scala: 0.5 });
    });
    scuotili(a, a.x, a.z, 3.4, 0.8, 0.08);
    a.host.shake(0.15, 0.07);
  },
});

// ═════════════ LIA, l'arciera ═════════════

/** RAFFICA: cinque frecce verdi a ventaglio */
voce('raffica', {
  gesto: tira('raffica', 0.55, { ginocchio: 0.4 }),
  via(a) {
    for (let i = -1; i <= 1; i++) a.px.suona('impacts/hit-spark', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, y: 0.9, dir: a.dir + i * 0.32, gira: true, tinta: 'foglia', scala: 0.6 });
  },
});
tiro('freccia', '#ffffff', { nome: 'projectiles/arrow', o: { tinta: 'foglia', scala: 0.62 } });
/** PIOGGIA DI FRECCE (suprema): scocca verso il cielo; frecce verdi si piantano una dopo l'altra per tre secondi */
voce('pioggia', {
  gesto: tira('pioggia', 1.0, { alto: 1.15, salto: 0.25, fine: 0.8 }),
  carica: (a) => void a.voce('nature/leaf-storm', { x: a.x, z: a.z, scala: 0.55, durata: a.t, tinta: 'foglia' }),
  via(a) {
    for (let i = 0; i < 5; i++) a.px.suona('projectiles/arrow', { x: a.x + (i - 2) * 0.16, z: a.z, y: 1.5, vy: 24, vx: (i - 2) * 1.2, ruota: Math.PI / 2, durata: 0.35, tinta: 'foglia', ritardo: i * 0.025, scala: 0.7 });
    a.host.shake(0.2, 0.06);
  },
});
zona('pioggia', '#d9f99d', 3.3, (z) => {
  z.px.fronte(z.x, z.z, 0.3, 3.3, { tinta: 'foglia', corsa: 0.35, spesso: 6 });
  z.ritmo(0.045, (i) => {
    const g = i * 2.4, d = Math.sqrt(((i * 0.618) % 1) * 0.96 + 0.02) * z.r, x = z.x + Math.sin(g) * d, zz = z.z + Math.cos(g) * d;
    const t = cade(z.px, 'projectiles/arrow', x, zz, { tinta: 'foglia', scala: 1, vel: 15, storto: 2 });
    if (i % 3 === 0) z.px.suona('impacts/heavy-landing', { x, z: zz, ritardo: t, scala: 0.26, tinta: 'terra' });
    else z.px.suona('impacts/hit-spark', { x, z: zz, y: 0.1, ruota: 1.3, ritardo: t, scala: 0.32, tinta: 'foglia' });
    if (i % 4 === 0) scuotili(z, x, zz, 0.8, 0.5, t);
  });
});
/** FRECCIA ESORCISTA: un fantasma corre col dardo; da chi e' colpito uno spirito scappa in cielo */
voce('freccia-esorcista', {
  gesto: tira('freccia-esorcista', 0.75, { ginocchio: 1, fine: 0.7 }),
  carica: (a) => void a.voce('arcane/arcane-orb', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: -0.7, scala: 0.5, tinta: 'notte', durata: a.t }),
  unico(a, e) {
    vola(a, 'projectiles/plasma-shot', { tinta: 'notte', scala: 1.5, gira: true, dir: a.dir }, [a.x + a.fx * 0.6, a.z + a.fz * 0.6], [e.tx, e.tz], e.r / 34, 0, 0, 0.9);
    vola(a, 'critters/ghost', { tinta: 'notte', scala: 0.8, dir: a.dir }, [a.x + a.fx, a.z + a.fz], [e.tx, e.tz], e.r / 22, 0, 0.05, 0);
    a.px.suona('arcane/mana-burst', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, tinta: 'notte', scala: 0.45 });
    let n = 0;
    for (const f of a.host.nemici(a.x + a.fx * e.r * 0.5, a.z + a.fz * e.r * 0.5, e.r * 0.55)) {
      const dx = f.x - a.x, dz = f.z - a.z, d = dx * a.fx + dz * a.fz;
      if (Math.abs(dx * a.fz - dz * a.fx) > 1.3 || d < 0 || n++ > 5) continue;
      a.px.suona('critters/ghost', { x: f.x, z: f.z - 0.1, vy: 2.6, vx: n % 2 ? 0.5 : -0.5, ritardo: d / 30, durata: 0.85, tinta: 'notte', scala: 0.6 });
      a.px.suona('impacts/crit-hit', { x: f.x, z: f.z, ritardo: d / 30, tinta: 'notte', scala: 0.6 });
      scuotili(a, f.x - a.fx * 0.2, f.z - a.fz * 0.2, 0.4, 0.8, d / 30);
    }
    a.host.shake(0.15, 0.05);
  },
});
/** RETE D'ARGENTO: fili di luna si annodano in una ragnatela e tirano verso il centro */
voce('rete-argento', { gesto: lancia('rete-argento', 0.7, { giro: 1.1, salto: 0.1 }), via: (a) => void a.px.suona('ice/snowflake-burst', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: -0.8, tinta: 'metallo', scala: 0.5 }) });
zona('pioggia', '#dfe7ff', 2.8, (z) => {
  const h = z.host.fendenti;
  z.ritmo(0.42, (k) => {
    const n = 7, punti = Array.from({ length: n }, (_, i) => { const g = (i / n) * Math.PI * 2 + k * 0.2; return [z.x + Math.sin(g) * z.r, z.z + Math.cos(g) * z.r] as const; });
    punti.forEach((p, i) => {
      const q = punti[(i + 1) % n];
      h.saetta(p[0], 0.12, p[1], z.x, 0.25, z.z, '#e8eeff', { largo: 0.028, rami: 0, vita: 0.4 });
      h.saetta(z.x + (p[0] - z.x) * 0.55, 0.16, z.z + (p[1] - z.z) * 0.55, z.x + (q[0] - z.x) * 0.55, 0.16, z.z + (q[1] - z.z) * 0.55, '#aab8e8', { largo: 0.022, rami: 0, vita: 0.4 });
    });
    richiamo(z.px, z.x, z.z, z.r, 'metallo', 0.4, 0, 4);
    if (k % 2 === 0) z.px.suona('ice/snowflake-burst', { x: z.x, z: z.z, y: -1.2, tinta: 'metallo', scala: 0.6 });
    scuotili(z, z.x, z.z, z.r, 0.4, 0.1);
  });
});

// ═════════════ TOBIA, il soldato ═════════════

/** CARICA CON LO SCUDO: lo scudo di maglie luminose davanti a lui, zolle dietro */
voce('carica', {
  gesto: scatta('carica', 0.45, 0.36, { testa: -0.1, lama: -0.8 }),
  via(a) {
    const p = a.host.corpo(a.id);
    a.px.suona('impacts/shield-block', { x: a.x, z: a.z, segue: p ?? undefined, dir: a.dir, tinta: 'fulmine', scala: 1, velocita: 1.6 });
    a.px.suona('explosions/dirt-explosion', { x: a.x - a.fx * 0.3, z: a.z - a.fz * 0.3, scala: 0.28 });
    fila(a, 0.8, 4.4, 5, 0.34, (x, z, t, _q, i) => a.px.suona('impacts/heavy-landing', { x, z, ritardo: t, scala: 0.42, specchia: i % 2 > 0 }));
    a.host.shake(0.15, 0.05);
  },
});
/** MURO DI FERRO (suprema): il richiamo stringe il cerchio e otto scudi si chiudono come una muraglia */
voce('muro', {
  gesto: pianta('muro', 1.0, { fine: 1.0 }),
  carica: (a) => void a.voce('lightning/charge-up', { x: a.x, z: a.z, contatto: a.t, tinta: 'metallo', scala: 0.55 }),
  via(a) {
    for (let i = 0; i < 3; i++) richiamo(a.px, a.x, a.z, 8, 'metallo', 0.55, i * 0.12, 10 - i * 2);
    cerchio(a.x, a.z, 1.35, 8, 0.2, (x, z, g, i) => a.px.suona('impacts/shield-block', { x, z, dir: g, tinta: 'metallo', scala: 0.62, ritardo: 0.12 + i * 0.03, velocita: 0.85 }));
    a.px.suona('impacts/ground-slam', { x: a.x, z: a.z, tinta: 'pietra', scala: 0.55 });
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'metallo', scala: 0.8 });
    scuotili(a, a.x, a.z, 8, -0.8, 0.1);
    a.host.shake(0.5, 0.12);
  },
});
/** SCUDO BOOMERANG: lo scudo gira come una sega e rimbalza da un nemico all'altro, poi torna */
voce('scudo-boomerang', {
  gesto: fende('scudo-boomerang', 0.6, { verso: -1, fine: 0.8 }),
  catena(a, pts) {
    const giro = [...pts, pts[0]];
    let t = 0;
    for (let i = 1; i < giro.length; i++) {
      const p = giro[i - 1], q = giro[i], d = Math.max(0.07, Math.hypot(q[0] - p[0], q[1] - p[1]) / 34);
      vola(a, 'projectiles/energy-disc', { tinta: 'metallo', scala: 0.95 }, p, q, d, i === giro.length - 1 ? 0.5 : 0.1, t);
      t += d;
      if (i === giro.length - 1) break;
      a.px.suona('impacts/parry', { x: q[0], z: q[1], ritardo: t, tinta: i % 2 ? 'fulmine' : 'metallo', scala: 0.7 });
      scuotili(a, q[0] - (q[0] - p[0]) * 0.1, q[1] - (q[1] - p[1]) * 0.1, 0.5, 0.9, t);
    }
    a.host.shake(0.15, 0.04);
  },
});
/** BASTIONE: pianta lo scudo e una colonna di luce azzurra scende su di lui, tirando a se' i nemici */
voce('bastione', {
  gesto: pianta('bastione', 0.8, { fine: 0.85 }),
  carica: (a) => void a.voce('holy/holy-pillar', { x: a.x, z: a.z - 0.15, contatto: a.t, tinta: 'fulmine', scala: 0.6, strato: 'dietro', velocita: 1.9 }),
  via(a) {
    richiamo(a.px, a.x, a.z, 4, 'fulmine', 0.4, 0, 10);
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'fulmine', scala: 0.6 });
    cerchio(a.x, a.z, 1.1, 4, Math.PI / 4, (x, z, g, i) => a.px.suona('impacts/shield-block', { x, z, dir: g, tinta: 'fulmine', scala: 0.75, ritardo: 0.08 + i * 0.04 }));
    scuotili(a, a.x, a.z, 4, -0.8, 0.1);
    a.host.shake(0.25, 0.07);
  },
});

// ═════════════ NINA, l'erborista ═════════════

/** POZIONE VERDE: beve un sorso e lancia il resto in aria: schizzi verdi e un fiore che sboccia */
voce('pozione', {
  gesto: versa('pozione', 0.5),
  via(a) {
    a.px.suona('nature/acid-splash', { x: a.x, z: a.z, tinta: 'cura', scala: 0.85, velocita: 2.8 });
    a.px.fronte(a.x, a.z, 0.3, 1.8, { tinta: 'cura', corsa: 0.4, spesso: 6 });
    a.px.suona('nature/healing-bloom', { x: a.x - 0.9, z: a.z + 0.35, contatto: 0.2, tinta: 'cura', scala: 0.7, velocita: 1.5 });
    a.px.suona('nature/healing-bloom', { x: a.x + 0.95, z: a.z + 0.2, contatto: 0.32, tinta: 'rosa', scala: 0.6, velocita: 1.5, specchia: true });
  },
});
/** GIARDINO SEGRETO (suprema): da terra sale un prato di fiori che continuano a sbocciare */
voce('giardino', {
  gesto: evoca('giardino', 1.0, { tiene: 0.6, fine: 1.2, largo: 0.9 }),
  carica: (a) => void a.voce('nature/leaf-storm', { x: a.x, z: a.z, scala: 0.8, durata: a.t * 1.3 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.3, 3.6, { tinta: 'cura', corsa: 0.6, spesso: 12 });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1.4, tinta: 'rosa', scala: 1 });
    a.host.shake(0.2, 0.06);
  },
});
zona('giardino', '#7dff9a', 3.6, (z) => {
  const tinte = [undefined, 'rosa', 'sacro', 'cura', 'arcano'] as const;
  const fiore = (i: number, t: number) => {
    const g = i * 2.4 + 0.5, d = 0.9 + Math.sqrt((i * 0.618) % 1) * (z.r - 1.1);
    z.voce('nature/healing-bloom', { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, ritardo: t, tinta: tinte[i % 5], scala: 0.55 + ((i * 0.37) % 1) * 0.4, specchia: i % 2 > 0, velocita: 1.15 });
  };
  for (let i = 0; i < 9; i++) fiore(i, 0.05 + i * 0.05);
  z.ritmo(0.26, (i) => i > 5 && fiore(i + 9, 0));
});
/** ROVI: spine a destra e a sinistra, e radici che stringono le gambe a chi e' dentro */
voce('rovi', {
  gesto: palmo('rovi', 0.75, { tiene: 0.5, fine: 0.95 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.3, 3.6, { tinta: 'foglia', corsa: 0.4, spesso: 7 });
    for (const s of [0, 1]) a.px.suona('nature/thorns', { x: a.x + (s ? -0.5 : 0.5), z: a.z + (s ? 0.15 : -0.15), contatto: 0.12, specchia: !!s, scala: 0.46 });
    cerchio(a.x, a.z, 2.7, 6, Math.PI / 6, (x, z, _g, i) => a.px.suona('nature/thorns', { x: x + (i % 2 ? 0.9 : -0.9), z, contatto: 0.2 + i * 0.015, specchia: i % 2 > 0, scala: 0.28 }));
    suOgnuno(a, a.x, a.z, 3.6, 7, (f, d) => a.px.suona('nature/root-snare', { x: f.x, z: f.z, contatto: 0.12 + d * 0.05, scala: 0.72 }));
    scuotili(a, a.x, a.z, 3.6, 0.6, 0.15);
    a.host.shake(0.15, 0.05);
  },
});
/** FIORITURA: gira su se' stessa e una pioggia di petali rosa si apre in cerchio */
voce('fioritura', {
  gesto: vortice('fioritura', 0.8, 1, { durata: 0.6, fine: 0.5 }),
  via(a) {
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1.2, tinta: 'rosa', scala: 1.1 });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 0.9, tinta: 'foglia', scala: 0.75, ritardo: 0.12, specchia: true });
    a.px.fronte(a.x, a.z, 0.3, 3.5, { tinta: 'rosa', corsa: 0.5, spesso: 8 });
    cerchio(a.x, a.z, 2.3, 6, 0, (x, z, _g, i) => a.px.suona('nature/healing-bloom', { x, z, contatto: 0.3 + i * 0.05, tinta: i % 2 ? 'rosa' : 'sacro', scala: 0.62, velocita: 1.5 }));
    a.host.shake(0.1, 0.04);
  },
});

// ═════════════ GRIGIO, il ladro ═════════════

/** PASSO D'OMBRA: sparisce in uno sbuffo nero, riappare alle spalle con due tagli incrociati */
voce('ombra', {
  gesto: gesto('ombra', 0.4, 1.05, [
    [0.2, { ...B(-0.4, -0.6, 2.2), ...A(-0.4, -0.7), ...C(0.2, 0.7, -0.05, 0.42), ...P(-0.5, 0.6, 0.2) }, 'esce'],
    [0.38, { ...B(-1.4, -0.9, 2.6), ...A(-1.4, -0.9), ...C(0.4, 0.8, 0, 0.5), mento: 0.4 }, 'dolce'],
    [0.41, { ...B(-3.0, 0.5, 3.6), ...A(-3.0, 0.5), ...C(0.3, -0.35, 0, -0.2, 0.3), ...P(0.4, 0.8), mento: 0 }, 'scatta'],
    [0.5, { ...B(-0.6, -0.7, 0.8), ...A(-0.6, -0.7), ...C(-0.4, 0.6, 0.3, 0.2, 0), ...P(-0.9, 0.8, 0.12) }, 'entra'],
    [0.7, {}],
    [1.05, GIU],
  ], 0.7),
  carica: (a) => void a.voce('shadow/shadow-flames', { x: a.x, z: a.z, y: -0.4, scala: 0.7, durata: a.t }),
  via(a) {
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'notte', scala: 0.75, velocita: 1.3 });
    a.host.dopo(0.04, () => {
      const p = a.host.corpo(a.id);
      if (!p) return;
      const [x, z] = [p.x, p.z], b = a.host.nemici(x, z, 1.6)[0], dir = b ? Math.atan2(b.x - x, b.z - z) : a.dir + Math.PI;
      a.px.suona('spawn/poof', { x, z, tinta: 'arcano', scala: 0.6, strato: 'dietro' });
      a.px.suona('melee/double-slash', { x: x - Math.sin(dir) * 0.8, z: z - Math.cos(dir) * 0.4, dir, tinta: 'arcano', scala: 0.62, contatto: 0.03 });
      if (b) a.px.suona('impacts/crit-hit', { x: b.x, z: b.z, dir, tinta: 'arcano', scala: 0.75, ritardo: 0.06 });
      scuotili(a, x, z, 1.4, 1, 0.05);
      a.host.shake(0.2, 0.08);
    });
  },
});
/** MILLE LAME (suprema): tre secondi di trottola fra cerchi d'acciaio e lame scagliate */
voce('lame', {
  gesto: vortice('lame', 0.8, 8, { durata: 3, basso: 0.12, fine: 0.5 }),
  via(a) {
    const p = a.host.corpo(a.id);
    let t = 0, q = 0, i = 0;
    a.host.shake(0.3, 0.08);
    a.host.ogni((dt) => {
      t += dt;
      if (t >= q && p) {
        q += 0.17;
        i++;
        a.px.suona('melee/spin-slash', { x: p.x, z: p.z, y: 0.1 + (i % 3) * 0.22, segue: p, contatto: 0.05, scala: 0.6 + (i % 2) * 0.12, specchia: i % 2 > 0, tinta: ['metallo', 'fulmine', 'metallo', 'arcano'][i % 4], velocita: 1.6 });
        const g = i * 2.4;
        a.px.suona('impacts/hit-spark', { x: p.x + Math.sin(g) * 1.2, z: p.z + Math.cos(g) * 1.2, y: 0.8, dir: g, gira: true, tinta: 'metallo', scala: 0.5 });
        if (i % 3 === 0) scuotili(a, p.x, p.z, 2, 0.5);
      }
      return t < 2.95;
    });
  },
});
/** VENTAGLIO DI PUGNALI: sette lame avvelenate che lasciano una virgola verde */
voce('ventaglio-pugnali', {
  gesto: fende('ventaglio-pugnali', 0.55, { verso: -1, salto: 0.12 }),
  via(a) {
    a.px.suona('melee/dagger-flurry', { x: a.x, z: a.z, dir: a.dir, tinta: 'veleno', scala: 0.6, contatto: 0.02 });
    a.px.suona('nature/acid-splash', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, tinta: 'veleno', scala: 0.4, velocita: 2.8 });
  },
});
tiro('stella', '#9be15d', { nome: 'projectiles/arrow', o: { tinta: 'veleno', scala: 0.55 }, fine: (px, x, z) => px.suona('nature/acid-splash', { x, z, tinta: 'veleno', scala: 0.32, velocita: 2.8 }) });
/** BOMBA FUMOGENA: la sbatte ai piedi e una nuvola viola inghiotte tutto per un istante */
voce('bomba-fumo', {
  gesto: palmo('bomba-fumo', 0.6, { lato: -1, tiene: 0.2, fine: 0.6 }),
  via(a) {
    a.px.suona('explosions/smoke-bomb', { x: a.x, z: a.z, tinta: 'notte', scala: 0.62, velocita: 2.6, contatto: 0, strato: 'dietro' });
    a.px.fronte(a.x, a.z, 0.2, 3, { tinta: 'notte', corsa: 0.3, spesso: 10 });
    a.px.suona('impacts/parry', { x: a.x, z: a.z, tinta: 'arcano', scala: 0.6 });
    scuotili(a, a.x, a.z, 3, 0.8, 0.05);
    a.host.shake(0.2, 0.06);
  },
});

// ═════════════ SELENE, la maga del vento ═════════════

/** TEMPESTA (suprema): chiama una nube sopra di se', il fulmine le scende in mano e salta su otto nemici */
voce('tempesta', {
  gesto: cielo('tempesta', 1.0, { punta: 0.25, fine: 0.9 }),
  carica: (a) => void a.voce('lightning/storm-cloud', { x: a.x, z: a.z - 0.2, y: -0.6, scala: 0.6, durata: a.t + 0.7, strato: 'dietro' }),
  via(a) {
    a.host.fendenti.saetta(a.x, 3.4, a.z, a.x, 0.9, a.z, '#9ad1ff', { largo: 0.12, rami: 4, vita: 0.25 });
    a.px.suona('lightning/thunderclap', { x: a.x, z: a.z, scala: 0.5 });
    a.host.shake(0.35, 0.1);
  },
  catena(a, pts) {
    const h = a.host.fendenti;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.055;
      a.host.dopo(t, () => {
        for (const y of [0.7, 1]) h.saetta(p[0], y, p[1], q[0], y - 0.1, q[1], y > 0.9 ? '#ffffff' : '#6ab4ff', { largo: 0.09, rami: 3, vita: 0.32 });
      });
      a.px.suona('lightning/zap-hit', { x: q[0], z: q[1], y: 0.7, contatto: t, dir: Math.atan2(q[0] - p[0], q[1] - p[1]), scala: 0.85 });
      a.px.aTerra('lightning/lightning-strike', q[0], q[1], 1, { contatto: t + 0.12 });
      scuotili(a, q[0] - 0.1, q[1], 0.5, 1, t);
    }
  },
});
/** OCCHIO DEL CICLONE: un imbuto d'aria grande quanto la zona risucchia tutti nell'occhio */
voce('occhio-ciclone', { gesto: vortice('occhio-ciclone', 0.75, 1, { durata: 0.4, fine: 0.5 }), via: (a) => a.host.shake(0.12, 0.03) });
zona('pioggia', '#bde0fe', 3, (z) => {
  z.voce('nature/leaf-storm', { x: z.x, z: z.z, scala: 1.05, durata: z.delay + z.t, velocita: 1.7 });
  // l'imbuto: cerchi d'aria uno sopra l'altro, sempre piu' larghi, che non si fermano mai
  z.ritmo(0.13, (i) => {
    const q = (i % 5) / 4;
    z.px.suona('melee/spin-slash', { x: z.x + Math.sin(i) * 0.15, z: z.z, y: 0.1 + q * 2.6, contatto: 0.04, tinta: i % 2 ? 'metallo' : 'ghiaccio', scala: 0.45 + q * 0.38, specchia: i % 2 > 0, velocita: 1.2 });
    if (i % 3 === 0) richiamo(z.px, z.x, z.z, z.r, 'metallo', 0.45, 0, 6);
    if (i % 6 === 0) scuotili(z, z.x, z.z, z.r, -0.5);
  });
});
/** LAME DI VENTO: cinque dischi d'aria affilata */
voce('lame-vento', {
  gesto: fende('lame-vento', 0.6, { verso: 1, salto: 0.2, alto: 0.3 }),
  via(a) {
    a.px.suona('melee/scythe-reap', { x: a.x, z: a.z, dir: a.dir, tinta: 'metallo', scala: 0.7, contatto: 0 });
    a.host.shake(0.1, 0.03);
  },
});
tiro('tornado', '#e8f4ff', { nome: 'projectiles/energy-disc', o: { scala: 1.15, tinta: 'ghiaccio', y: 0.75 }, fine: (px, x, z) => px.suona('spawn/poof', { x, z, scala: 0.5, tinta: 'metallo' }) });

// ═════════════ FERRO, il golem ═════════════

/** PUGNO A RAZZO: il braccio parte come un razzo e lascia fumo; dove colpisce scoppia plasma */
voce('razzo', {
  gesto: affondo('razzo', 0.6, { fine: 0.8, fermo: 0.3 }),
  carica: (a) => void a.voce('lightning/ball-lightning', { x: a.x, z: a.z, y: -0.2, scala: 0.4, durata: a.t }),
  via(a) {
    a.px.suona('explosions/dirt-explosion', { x: a.x - a.fx * 0.5, z: a.z - a.fz * 0.5, scala: 0.3 });
    a.px.suona('impacts/hit-spark', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: 0.9, dir: a.dir, gira: true, scala: 0.9, tinta: 'fuoco' });
    a.host.shake(0.25, 0.08);
  },
});
tiro('pugno', '#ffffff', { nome: 'projectiles/rocket', o: { scala: 0.6 }, fine: (px, x, z) => {
  px.suona('explosions/plasma-explosion', { x, z, y: 0.7, scala: 0.38 });
  px.suona('impacts/blunt-hit', { x, z, scala: 0.9 });
} });
/** TERREMOTO (suprema): tre colpi, tre onde: la terra si alza a cerchi sempre piu' larghi */
voce('terremoto', {
  gesto: pesta('terremoto', 1.0, [0.28, 0.56], { fine: 0.9 }),
  via: (a) => a.host.shake(0.3, 0.1),
});
for (const [i, r] of [2.6, 3.8, 5].entries())
  zona('onda', '#c2a878', r, (z) => {
    const t = z.delay;
    z.voce('crepe', { x: z.x, z: z.z, ritardo: t, tinta: i === 2 ? 'fuoco' : 'terra', scala: r / 3.6, ruota: i * 2 });
    z.px.fronte(z.x, z.z, 0.4, r, { tinta: 'terra', corsa: 0.32 + i * 0.05, ritardo: t, spesso: 10 + i * 3 });
    z.voce('nature/quake', { x: z.x, z: z.z, contatto: t, scala: 0.42 + i * 0.2, specchia: i === 1 });
    cerchio(z.x, z.z, r * 0.8, 5 + i * 2, i * 0.4, (x, zz, g, k) => z.voce('nature/earth-spike', { x, z: zz, contatto: t + 0.12 + (k % 3) * 0.02, scala: 0.3 + i * 0.1, specchia: Math.sin(g) < 0 }));
    if (i === 2) z.voce('explosions/dirt-explosion', { x: z.x, z: z.z, contatto: t, scala: 0.6 });
    scuotili(z, z.x, z.z, r, 0.7 + i * 0.15, t + 0.08);
    z.host.dopo(t, () => z.host.shake(0.25 + i * 0.15, 0.06 + i * 0.03));
  });
/** PUGNO DELLA TOMBA: mani di pietra sbucano dal terreno e afferrano */
voce('pugno-tomba', { gesto: schianto('pugno-tomba', 0.85, { salto: 0.05, torce: -0.4, fermo: 0.4 }), via: (a) => void a.px.suona('impacts/heavy-landing', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, scala: 0.7 }) });
zona('esplosione', '#c2a878', 2.2, (z) => {
  z.voce('crepe', { x: z.x, z: z.z, tinta: 'terra', scala: 0.75, ritardo: Math.max(0, z.delay - 0.25) });
  z.voce('explosions/dirt-explosion', { x: z.x, z: z.z, contatto: z.delay, scala: 0.42 });
  z.voce('shadow/grasping-hands', { x: z.x, z: z.z, contatto: z.delay, tinta: 'pietra', scala: 0.85, velocita: 2.3 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'terra', corsa: 0.25, ritardo: z.delay, spesso: 8 });
  scuotili(z, z.x, z.z, z.r, 1, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.35, 0.1));
});
/** PELLE DI GRANITO: batte i pugni sul petto, il terreno gli sale addosso e si spacca */
voce('pelle-granito', {
  gesto: pianta('pelle-granito', 0.8, { colpi: 3, fine: 0.7 }),
  via(a) {
    a.px.suona('impacts/ground-slam', { x: a.x, z: a.z, tinta: 'pietra', scala: 0.58 });
    cerchio(a.x, a.z, 1.15, 6, 0.4, (x, z, g, i) => a.px.suona('ghiaccio-' + (1 + (i % 3)), { x, z, tinta: 'pietra', scala: 0.62, ritardo: i * 0.02, specchia: Math.sin(g) < 0 }));
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'pietra', corsa: 0.3, spesso: 10 });
    scuotili(a, a.x, a.z, 3, 1, 0.05);
    for (let i = 1; i < 3; i++) a.host.dopo(i * 0.24, () => a.px.suona('impacts/blunt-hit', { x: a.x + a.fx * 0.3, z: a.z + a.fz * 0.3, scala: 0.6, tinta: 'pietra' }));
    a.host.shake(0.35, 0.09);
  },
});

// ═════════════ MIRA, la signora dei lupi ═════════════

/** RICHIAMO: un fischio con due dita, il lupo salta fuori da un varco di luna */
voce('lupo', {
  gesto: versa('lupo', 0.55, { fine: 0.6 }),
  via(a) {
    for (let i = 0; i < 2; i++) a.px.fronte(a.x, a.z, 0.4, 2 + i, { tinta: 'metallo', corsa: 0.35, ritardo: i * 0.12, spesso: 4 });
  },
});
/** IL BRANCO (suprema): sorge la luna piena, l'ululato corre sul prato e tre lupi escono dal buio */
voce('branco', {
  gesto: urla('branco', 1.0, { tiene: 0.7, fine: 0.5 }),
  carica: (a) => void a.voce('shadow/eclipse', { x: a.x, z: a.z - 0.4, y: 3.5, tinta: 'metallo', scala: 0.62, durata: a.t + 0.9, strato: 'dietro' }),
  via(a) {
    for (let i = 0; i < 4; i++) a.px.fronte(a.x, a.z, 0.4, 2.4 + i * 0.8, { tinta: i % 2 ? 'metallo' : 'notte', corsa: 0.5, ritardo: i * 0.14, spesso: 7 });
    cerchio(a.x, a.z, 1.7, 5, 0.3, (x, z, _g, i) => a.px.suona('shadow/shadow-flames', { x, z, tinta: 'notte', scala: 0.7, ritardo: i * 0.04, durata: 0.7 }));
    a.host.shake(0.35, 0.08);
  },
});
/** ULULATO: la luna, tre onde d'urlo in avanti, polvere d'argento */
voce('ululato', {
  gesto: urla('ululato', 0.8, { tiene: 0.45 }),
  carica: (a) => void a.voce('ice/snowflake-burst', { x: a.x, z: a.z, y: 0.2, contatto: a.t, tinta: 'notte', scala: 0.7 }),
  via(a) {
    for (let i = 0; i < 3; i++) a.px.fronte(a.x, a.z, 0.5, 2.8, { tinta: 'metallo', corsa: 0.45, ritardo: i * 0.13, spesso: 5 });
  },
});
/** ZANNE D'OMBRA: corre a quattro zampe e lascia tre zampate viola */
voce('zanne-ombra', {
  gesto: scatta('zanne-ombra', 0.5, 0.31, { testa: 0.25 }),
  via(a) {
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'notte', scala: 0.5, velocita: 1.5 });
    fila(a, 1.0, 4.8, 4, 0.3, (x, z, t, _q, i) => {
      a.px.suona('melee/claw-swipe', { x: x - Math.sign(a.fx || 1) * 0.6, z, dir: a.dir, contatto: t, tinta: 'arcano', scala: 0.85, specchia: false, y: (i % 2) * 0.25 });
      a.px.suona('shadow/shadow-flames', { x, z, ritardo: t, durata: 0.28, scala: 0.45 });
      scuotili(a, x, z, 0.9, 0.7, t);
    });
    a.host.shake(0.12, 0.05);
  },
});

// ═════════════ PIP, l'inventore ═════════════

/** TORRETTA: tre martellate ed eccola in piedi */
voce('torretta', {
  gesto: martella('torretta', 0.5, 3, { fine: 0.45 }),
  carica(a) {
    for (let i = 1; i < 3; i++) a.voce('impacts/parry', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, ritardo: (a.t * i) / 3, scala: 0.45 });
  },
  via(a) {
    a.px.suona('impacts/crit-hit', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, scala: 0.6, tinta: 'oro' });
  },
});
/** BOMBONA (suprema): la bomba sale in cielo, ricade a picco e fa il fungo */
voce('bomba', {
  gesto: lancia('bomba', 1.0, { basso: 1, salto: 0.2, giro: 1.2, fine: 0.8 }),
  carica: (a) => void a.voce('impacts/parry', { x: a.x, z: a.z, y: 0.4, ritardo: a.t * 0.6, scala: 0.5, tinta: 'fuoco' }),
  via(a) {
    a.px.suona('projectiles/rocket', { x: a.x, z: a.z, y: 1, vy: 15, ruota: Math.PI / 2, durata: 0.45, scala: 0.8 });
    a.px.suona('spawn/poof', { x: a.x, z: a.z, scala: 0.7 });
    a.host.shake(0.15, 0.04);
  },
});
zona('esplosione', '#ffb703', 3.8, (z) => {
  z.px.suona('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'fuoco', scala: 1.6, velocita: 0.8 });
  z.host.dopo(Math.max(0, z.delay - 0.42), () => cade(z.px, 'projectiles/rocket', z.x, z.z, { scala: 1, vel: 19, alto: 8 }));
  z.voce('explosions/nuke', { x: z.x, z: z.z, contatto: z.delay, scala: 0.66, velocita: 1.05 });
  z.host.dopo(z.delay, () => {
    z.px.aTerra('fire/fire-ring', z.x, z.z, z.r);
    z.px.suona('crepe', { x: z.x, z: z.z, tinta: 'fuoco', scala: 1.3 });
    scuotili(z, z.x, z.z, z.r, 1.2);
    z.host.shake(0.7, 0.16);
  });
});
/** CAMPO MINATO: mine che lampeggiano e saltano una dopo l'altra */
voce('campo-minato', { gesto: lancia('campo-minato', 0.65, { basso: 1, giro: -0.8 }), via: (a) => void a.px.suona('spawn/poof', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, scala: 0.45 }) });
zona('esplosione', '#ffb703', 1.5, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'sangue', scala: 0.5 });
  z.voce('explosions/big-explosion', { x: z.x, z: z.z, contatto: z.delay, scala: 0.3, velocita: 1.3 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { corsa: 0.2, ritardo: z.delay, spesso: 6 });
  scuotili(z, z.x, z.z, z.r, 0.8, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.12, 0.04));
});
/** RAGGIO TESLA: una scarica continua a zig zag dalla chiave fino in fondo */
voce('raggio-tesla', {
  gesto: spinta('raggio-tesla', 0.7, { tiene: 0.35 }),
  carica: (a) => void a.voce('lightning/ball-lightning', { x: a.x + a.fx * 0.5, z: a.z + a.fz * 0.5, y: -0.3, scala: 0.45, durata: a.t + 0.3 }),
  unico(a, e) {
    const h = a.host.fendenti, x0 = a.x + a.fx * 0.7, z0 = a.z + a.fz * 0.7;
    for (let k = 0; k < 5; k++) a.host.dopo(k * 0.07, () => {
      h.saetta(x0, 0.95, z0, e.tx, 0.6, e.tz, k % 2 ? '#7df9ff' : '#ffffff', { largo: 0.13 - k * 0.015, rami: 5, vita: 0.16 });
      h.saetta(x0, 0.95, z0, e.tx, 0.8, e.tz, '#3f8cff', { largo: 0.07, rami: 2, vita: 0.14 });
    });
    fila(a, 1.6, e.r, 4, 0.2, (x, z, t) => a.px.suona('lightning/zap-hit', { x, z, y: 0.6, contatto: t, dir: a.dir, scala: 0.7 }));
    a.px.suona('lightning/thunderclap', { x: e.tx, z: e.tz, scala: 0.4, ritardo: 0.1 });
    suOgnuno(a, a.x + (e.tx - a.x) / 2, a.z + (e.tz - a.z) / 2, e.r / 2, 5, (f) => scuotili(a, f.x - a.fx * 0.2, f.z - a.fz * 0.2, 0.3, 0.8));
    a.host.shake(0.2, 0.06);
  },
});

// ═════════════ MORWEN (Ada), la sacerdotessa ═════════════

/** BENEDIZIONE: in ginocchio, poi una cupola d'oro le si chiude attorno */
voce('benedizione', {
  gesto: prega('benedizione', 0.55, { fine: 0.8 }),
  via(a) {
    a.px.suona('holy/blessing', { x: a.x, z: a.z, scala: 0.85, durata: 1.1, strato: 'dietro' });
    a.px.fronte(a.x, a.z, 0.3, 1.4, { tinta: 'sacro', corsa: 0.35, spesso: 6 });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1, scala: 0.5, tinta: 'sacro' });
  },
});
/** RINTOCCO: una campana di bronzo cala dal cielo e suona, i cerchi corrono sul prato */
voce('rintocco', {
  gesto: cielo('rintocco', 0.85, { fine: 0.9, torce: 0.45 }),
  via(a) {
    a.host.cosa('campana', a.x, a.z, a.dir, 4);
    for (let i = 0; i < 4; i++) a.px.fronte(a.x, a.z, 0.3, 4, { tinta: i % 2 ? 'oro' : 'sacro', corsa: 0.45, ritardo: i * 0.13, spesso: 9 - i });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z - 0.3, y: 2.6, scala: 0.7, ritardo: 0.25, strato: 'dietro' });
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'sacro', scala: 0.75 });
    for (let i = 0; i < 3; i++) scuotili(a, a.x, a.z, 4, 0.8 - i * 0.2, 0.08 + i * 0.26);
    a.host.shake(0.3, 0.08);
  },
});
/** AUREOLA: un sole piccolo le si ferma dietro la testa e scende una pioggia di piume */
voce('aureola', {
  gesto: evoca('aureola', 0.8, { tiene: 0.6, fine: 1.0, largo: 1.0 }),
  via(a) {
    const p = a.host.corpo(a.id) ?? undefined;
    a.px.suona('holy/sunburst', { x: a.x, z: a.z - 0.2, y: 1.75, segue: p, scala: 0.62, durata: 1.2, strato: 'dietro' });
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'sacro', corsa: 0.6, spesso: 7 });
    cerchio(a.x, a.z, 1.9, 5, 0.2, (x, z, _g, i) => a.px.suona('holy/blessing', { x, z, scala: 0.6, ritardo: i * 0.05, durata: 0.9 }));
  },
});
