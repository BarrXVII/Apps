/**
 * LE TECNICHE COMUNI: quelle di categoria (assalto, tank, supporto, tiratore, mago), il Grimorio e i mercanti erranti.
 * Effetti da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import { cade, cerchio, fila, richiamo, scuotili, suOgnuno, tiro, voce, vola, zona } from './abilita-base';
import { abbraccia, affondo, balza, cielo, evoca, fende, lancia, palmo, pesta, pianta, prega, scatta, schianto, soffia, spinta, tira, urla, vortice } from './abilita-gesti';

// ═════════════ ASSALTO ═════════════

/** TEMPESTA DI LAME: due giri completi, lame d'acciaio che schizzano a raggiera */
voce('tempesta-lame', {
  gesto: vortice('tempesta-lame', 0.6, 2, { durata: 0.5 }),
  via(a) {
    for (let i = 0; i < 3; i++) a.px.suona('melee/spin-slash', { x: a.x, z: a.z, y: i * 0.22, contatto: 0.03 + i * 0.13, tinta: i === 1 ? 'fulmine' : 'metallo', scala: 0.72 + i * 0.12, specchia: i % 2 > 0 });
    cerchio(a.x, a.z, 0.8, 8, 0.2, (x, z, g, i) => a.px.suona('melee/thrust', { x, z, y: 0.75, dir: g, gira: true, contatto: 0.06 + i * 0.045, tinta: 'metallo', scala: 0.42 }));
    a.px.fronte(a.x, a.z, 0.4, 3.4, { tinta: 'metallo', corsa: 0.32, spesso: 5 });
    scuotili(a, a.x, a.z, 3.4, 0.9, 0.06);
    a.host.shake(0.2, 0.06);
  },
});
/** CARICA DEL TORO: testa bassa, zolle enormi, urto finale */
voce('carica-toro', {
  gesto: scatta('carica-toro', 0.55, 0.34, { testa: 0.35, lama: 0.4 }),
  carica: (a) => void a.voce('impacts/heavy-landing', { x: a.x - a.fx * 0.4, z: a.z - a.fz * 0.4, ritardo: a.t * 0.4, scala: 0.45 }),
  via(a) {
    fila(a, 0.6, 5.2, 5, 0.32, (x, z, t, q, i) => {
      a.px.suona('nature/quake', { x, z, contatto: t, scala: 0.24 + q * 0.12, specchia: i % 2 > 0, velocita: 1.4 });
      scuotili(a, x, z, 1, 1, t);
    });
    a.px.suona('impacts/ground-slam', { x: a.x + a.fx * 5.3, z: a.z + a.fz * 5.3, tinta: 'terra', scala: 0.45, contatto: 0.34 });
    a.host.dopo(0.34, () => a.host.shake(0.25, 0.07));
    a.host.shake(0.15, 0.05);
  },
});
/** FENDENTE DI LUNA: una mezzaluna d'argento larga quanto il colpo */
voce('fendente-luna', {
  gesto: fende('fendente-luna', 0.65, { verso: 1, alto: 0.5, salto: 0.25 }),
  carica: (a) => void a.voce('ice/snowflake-burst', { x: a.x, z: a.z, y: -0.4, contatto: a.t * 0.8, tinta: 'notte', scala: 0.45 }),
  via(a) {
    a.px.suona('melee/scythe-reap', { x: a.x + a.fx * 0.3, z: a.z + a.fz * 0.3, dir: a.dir, contatto: 0, tinta: 'notte', scala: 1.35 });
    a.px.suona('melee/double-slash', { x: a.x, z: a.z, dir: a.dir, contatto: 0.09, tinta: 'metallo', scala: 0.8 });
    for (let i = 0; i < 2; i++) a.px.fronte(a.x, a.z, 0.8, 4.2, { tinta: i ? 'metallo' : 'notte', corsa: 0.3, ritardo: i * 0.09, spesso: 10 - i * 5, dir: a.dir, arco: 2.1 });
    scuotili(a, a.x + a.fx * 2, a.z + a.fz * 2, 2.4, 1, 0.05);
    a.host.shake(0.22, 0.07);
  },
});
/** SALTO DEL PREDATORE: vola sulla preda e la sbrana con tre zampate */
voce('salto-predatore', {
  gesto: balza('salto-predatore', 0.5, 0.42, { ali: 0.3 }),
  via: (a) => void a.px.suona('impacts/heavy-landing', { x: a.x, z: a.z, scala: 0.6 }),
  unico(a, e) {
    a.host.dopo(0.42, () => {
      for (let i = 0; i < 3; i++) a.px.suona('melee/claw-swipe', { x: e.tx + (i - 1) * 0.5 - 0.5, z: e.tz + 0.3, y: 0.1 + (i % 2) * 0.3, contatto: i * 0.06, tinta: 'sangue', scala: 1.1, specchia: i === 1 });
      a.px.suona('nature/acid-splash', { x: e.tx, z: e.tz, tinta: 'sangue', scala: 0.75 });
      a.px.fronte(e.tx, e.tz, 0.3, 2.6, { tinta: 'sangue', corsa: 0.26, spesso: 7 });
      a.px.suona('crepe', { x: e.tx, z: e.tz, tinta: 'sangue', scala: 0.75 });
      scuotili(a, e.tx, e.tz, 2.6, 1);
      a.host.shake(0.3, 0.09);
    });
  },
});
/** FURIA DEL BERSERKER: si batte il petto e la rabbia gli esce a fiammate dalle spalle */
voce('furia-berserker', {
  gesto: pianta('furia-berserker', 0.7, { colpi: 3, fine: 0.6 }),
  via(a) {
    a.px.suona('fire/flame-pillar', { x: a.x, z: a.z - 0.2, contatto: 0, tinta: 'sangue', scala: 0.42, strato: 'dietro', velocita: 1.6 });
    for (let i = 0; i < 3; i++) {
      a.px.fronte(a.x, a.z, 0.3, 2.6, { tinta: 'sangue', corsa: 0.3, ritardo: i * 0.24, spesso: 10 - i * 2 });
      for (const s of [-1, 1]) a.px.suona('lingua-' + (1 + i), { x: a.x + s * 0.5, z: a.z - 0.1, y: 0.5, ritardo: i * 0.24, tinta: 'sangue', scala: 1.1, velocita: 1.7 });
      a.host.dopo(i * 0.24, () => a.host.shake(0.14, 0.04));
    }
    scuotili(a, a.x, a.z, 2.6, 0.8, 0.04);
  },
});

// ═════════════ TANK ═════════════

/** MURO DI PIETRA: una corona di menhir sale dal terreno e resta un attimo in piedi */
voce('muro-pietra', {
  gesto: schianto('muro-pietra', 0.8, { salto: 0.08, torce: -0.2, fermo: 0.5, fine: 1.0 }),
  via(a) {
    cerchio(a.x, a.z, 3, 13, 0.1, (x, z, g, i) => a.px.suona('ghiaccio-' + (1 + (i % 2)), { x, z, tinta: 'terra', ritardo: 0.05 + (i % 3) * 0.025, scala: 1.0 + (i % 3) * 0.08, specchia: Math.sin(g) < 0, velocita: 0.85 }));
    cerchio(a.x, a.z, 3, 5, 0.6, (x, z, _g, i) => a.px.suona('impacts/heavy-landing', { x, z, ritardo: 0.05 + i * 0.02, scala: 0.6 }));
    a.px.fronte(a.x, a.z, 0.3, 3.4, { tinta: 'terra', corsa: 0.24, spesso: 12 });
    a.px.suona('crepe', { x: a.x, z: a.z, tinta: 'terra', scala: 1.1 });
    scuotili(a, a.x, a.z, 3.4, 0.9, 0.08);
    a.host.shake(0.35, 0.09);
  },
});
/** CATENE SACRE: catene d'oro sbucano in cerchio e si tendono verso il centro */
voce('catene-sacre', { gesto: abbraccia('catene-sacre', 0.7, { basso: -0.6, fine: 0.8 }) });
zona('pioggia', '#ffe28a', 3, (z) => {
  const giro = (k: number) => cerchio(z.x, z.z, z.r, 6, k * 0.5 + 0.4, (x, zz, g, i) => z.voce('catena', { x, z: zz, contatto: 0.12 + i * 0.03, specchia: Math.sin(g) > 0, scala: 0.95, velocita: 1.05 }));
  z.ritmo(1.25, (k) => {
    giro(k);
    z.px.suona('crepe', { x: z.x, z: z.z, tinta: 'sacro', scala: 0.6, ruota: k });
    z.px.suona('impacts/parry', { x: z.x, z: z.z, y: 0.5, contatto: 0.25, tinta: 'oro', scala: 0.6 });
    richiamo(z.px, z.x, z.z, z.r, 'sacro', 0.45, 0.1, 8);
    scuotili(z, z.x, z.z, z.r, -0.8, 0.2);
  });
});
/** SCOSSA DI TERRA: il suolo salta in aria a blocchi, sempre piu' lontano */
voce('scossa-terra', {
  gesto: pesta('scossa-terra', 0.75, [], { fine: 0.8 }),
  unico(a, e) {
    fila(a, 1.2, e.r - 0.3, 6, 0.36, (x, z, t, q, i) => {
      a.px.suona('explosions/dirt-explosion', { x, z, contatto: t + 0.02, scala: 0.28 + 0.12 * q, specchia: i % 2 > 0, velocita: 1.2 });
      a.px.suona('crepe', { x, z, ritardo: t, tinta: 'fuoco', scala: 0.38, ruota: i * 1.7 });
      a.px.suona('impacts/heavy-landing', { x: x + a.fz * (i % 2 ? 0.7 : -0.7), z: z - a.fx * (i % 2 ? 0.7 : -0.7), ritardo: t, scala: 0.5 });
      scuotili(a, x, z, 1.1, 1, t);
      a.host.dopo(t, () => a.host.shake(0.09, 0.02));
    });
  },
});
/** SFIDA: batte tre volte sullo scudo, a ogni colpo il cerchio si stringe */
voce('sfida', {
  gesto: pianta('sfida', 0.7, { colpi: 3, fine: 0.7 }),
  via(a) {
    for (let i = 0; i < 3; i++) {
      const t = i * 0.24;
      a.px.suona('impacts/parry', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, ritardo: t, tinta: 'fulmine', scala: 0.6 + i * 0.12 });
      richiamo(a.px, a.x, a.z, 4.5, i % 2 ? 'metallo' : 'fulmine', 0.4, t, 7 + i * 2);
      scuotili(a, a.x, a.z, 4.5, -0.6, t + 0.1);
      a.host.dopo(t, () => a.host.shake(0.12, 0.04));
    }
    a.px.suona('impacts/shield-block', { x: a.x + a.fx * 0.3, z: a.z + a.fz * 0.3, dir: a.dir, ritardo: 0.48, tinta: 'fulmine', scala: 1 });
  },
});
/** MARTELLO DEL GIUDIZIO: il martello di luce batte sul bersaglio, una colonna d'oro lo segue */
voce('martello-giudizio', { gesto: cielo('martello-giudizio', 0.85, { punta: 0.2, torce: 0.6, fine: 0.9 }) });
zona('esplosione', '#fff1a8', 2.6, (z) => {
  z.px.aTerra('holy/smite', z.x, z.z, z.r, { contatto: z.delay, tinta: 'oro' });
  z.voce('holy/holy-pillar', { x: z.x, z: z.z - 0.2, contatto: z.delay + 0.1, scala: 0.72, strato: 'dietro', velocita: 1.9 });
  cerchio(z.x, z.z, 1.8, 5, 0.3, (x, zz, _g, i) => z.voce('holy/blessing', { x, z: zz, ritardo: z.delay + 0.1 + i * 0.04, durata: 0.7, scala: 0.55 }));
  scuotili(z, z.x, z.z, z.r, 1.1, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.4, 0.11));
});

// ═════════════ SUPPORTO ═════════════

/** SORGENTE: l'acqua buona sgorga dietro di lui e le gocce curano in cerchio */
voce('sorgente', {
  gesto: prega('sorgente', 0.8, { tiene: 0.5, fine: 1.0 }),
  via(a) {
    a.px.suona('water/geyser', { x: a.x, z: a.z - 0.5, contatto: 0, tinta: 'cura', scala: 0.62, strato: 'dietro' });
    cerchio(a.x, a.z, 1.7, 6, 0.5, (x, z, _g, i) => {
      a.px.suona('water/water-orb', { x, z, y: -0.9, vy: 1, tinta: i % 2 ? 'cura' : 'mare', scala: 0.45, ritardo: i * 0.05, durata: 0.85 });
      a.px.suona('water/splash', { x, z, contatto: 0.05 + i * 0.05, tinta: 'cura', scala: 0.38 });
    });
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'cura', corsa: 0.55, spesso: 9 });
  },
});
/** NEBBIA DI VELENO: funghi che sbuffano spore, la nube bassa si allarga */
voce('nebbia-veleno', { gesto: lancia('nebbia-veleno', 0.6, { basso: 1, giro: -1 }) });
zona('pioggia', '#8be04e', 3, (z) => {
  z.voce('nature/poison-cloud', { x: z.x, z: z.z + 0.5, tinta: 'veleno', scala: 0.62, durata: z.delay + z.t, velocita: 1.6 });
  z.voce('nature/poison-cloud', { x: z.x, z: z.z - 1.4, tinta: 'veleno', scala: 0.5, durata: z.delay + z.t, velocita: 1.6, specchia: true });
  z.ritmo(0.42, (i) => {
    const g = i * 2.4, d = 0.5 + ((i * 0.618) % 1) * 2;
    z.px.suona('nature/spore-burst', { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, contatto: 0.12, tinta: i % 3 ? 'veleno' : undefined, scala: 0.5, velocita: 1.5 });
    if (i % 2) scuotili(z, z.x, z.z, z.r, 0.25);
  });
});
/** LUCE RIMBALZANTE: una sfera di luce salta da uno all'altro ad arco, piume a ogni tocco */
voce('luce-rimbalzante', {
  gesto: lancia('luce-rimbalzante', 0.55, { giro: 0.6, salto: 0.15 }),
  catena(a, pts) {
    let t = 0;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i];
      vola(a, 'holy/sunburst', { tinta: 'sacro', scala: 0.36 }, p, q, 0.11, 0.7, t, 0.8);
      t += 0.11;
      a.px.suona('holy/feather-burst', { x: q[0], z: q[1], y: 0.9, ritardo: t, scala: 0.42 });
      a.px.suona('impacts/crit-hit', { x: q[0], z: q[1], ritardo: t, tinta: 'sacro', scala: 0.5 });
      scuotili(a, q[0] - 0.1, q[1], 0.5, 0.7, t);
    }
  },
});
/** BENEDIZIONE ALATA: due ali di luce si aprono alle spalle, le piume scendono su tutti */
voce('benedizione-alata', {
  gesto: prega('benedizione-alata', 0.85, { tiene: 0.7, fine: 1.2 }),
  via(a) {
    a.px.suona('holy/resurrection', { x: a.x, z: a.z - 0.1, contatto: 0.03, scala: 1, strato: 'dietro', velocita: 1.3 });
    a.px.suona('holy/feather-burst', { x: a.x, z: a.z, y: 1.6, scala: 0.95, ritardo: 0.1 });
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'sacro', corsa: 0.6, spesso: 9 });
    a.host.shake(0.12, 0.05);
  },
});
/** GELO PROTETTIVO: fiocchi grandi e una corona di cristalli bassi attorno a lui */
voce('gelo-protettivo', {
  gesto: abbraccia('gelo-protettivo', 0.7, { basso: 0.2 }),
  via(a) {
    a.px.suona('ice/frost-nova', { x: a.x, z: a.z, contatto: 0, scala: 0.58 });
    a.px.suona('ice/snowflake-burst', { x: a.x, z: a.z, y: -0.9, scala: 0.95 });
    a.px.fronte(a.x, a.z, 0.3, 3.4, { tinta: 'ghiaccio', corsa: 0.4, spesso: 9 });
    cerchio(a.x, a.z, 0.95, 5, 0.4, (x, z, _g, i) => a.px.suona('ice/ice-crystal', { x, z, y: -0.3, ritardo: i * 0.04, scala: 0.6, durata: 1.0 }));
    suOgnuno(a, a.x, a.z, 3.4, 6, (f, d) => a.px.suona('ghiaccio-2', { x: f.x, z: f.z + 0.12, ritardo: 0.05 + d * 0.06, scala: 0.8 }));
    scuotili(a, a.x, a.z, 3.4, 0.6, 0.1);
    a.host.shake(0.15, 0.05);
  },
});

// ═════════════ TIRATORE ═════════════

/** PIOGGIA DI DARDI: sei salve fitte, ognuna pianta un ciuffo di dardi */
voce('pioggia-dardi', { gesto: tira('pioggia-dardi', 0.75, { alto: 1, ginocchio: 0.6 }), via: (a) => { for (let i = 0; i < 3; i++) a.px.suona('projectiles/arrow', { x: a.x + (i - 1) * 0.2, z: a.z, y: 1.5, vy: 24, ruota: Math.PI / 2, durata: 0.3, tinta: 'osso', scala: 0.7, ritardo: i * 0.03 }); } });
zona('esplosione', '#e8e2d0', 3, (z) => {
  z.px.fronte(z.x, z.z, z.r, 0.5, { tinta: 'osso', corsa: z.delay, spesso: 3 });
  for (let i = 0; i < 9; i++) {
    const g = i * 2.4, d = Math.sqrt((i + 0.4) / 9) * z.r * 0.9, x = z.x + Math.sin(g) * d, zz = z.z + Math.cos(g) * d, rit = Math.max(0, z.delay - 0.2 + (i % 4) * 0.02);
    const t = cade(z.px, 'projectiles/arrow', x, zz, { tinta: 'osso', scala: 0.85, vel: 26, alto: 5.2, ritardo: rit, storto: 5 });
    if (i % 2 === 0) z.px.suona('impacts/heavy-landing', { x, z: zz, ritardo: t, scala: 0.34 });
  }
  scuotili(z, z.x, z.z, z.r, 0.7, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.14, 0.03));
});
/** COLPO PERFORANTE: un tiro solo, l'aria si apre ad anelli lungo tutta la corsa */
voce('colpo-perforante', {
  gesto: tira('colpo-perforante', 0.9, { ginocchio: 1, fine: 0.8 }),
  carica: (a) => void a.voce('lightning/charge-up', { x: a.x, z: a.z, contatto: a.t, tinta: 'metallo', scala: 0.5 }),
  unico(a, e) {
    a.px.suona('melee/thrust', { x: a.x, z: a.z, y: 0.9, dir: a.dir, gira: true, contatto: 0, tinta: 'ghiaccio', scala: e.r / 6.4, velocita: 0.9 });
    vola(a, 'projectiles/arrow', { tinta: 'ghiaccio', scala: 1.6, gira: true, dir: a.dir }, [a.x + a.fx * 0.6, a.z + a.fz * 0.6], [e.tx, e.tz], e.r / 55, 0, 0, 0.9);
    fila(a, 1.8, e.r - 0.6, 4, 0.18, (x, z, t, q) => {
      a.px.fronte(x, z, 0.2, 1.1 - q * 0.3, { tinta: 'metallo', corsa: 0.26, ritardo: t, spesso: 4 });
      a.px.suona('spawn/poof', { x, z, ritardo: t, tinta: 'metallo', scala: 0.4 });
      scuotili(a, x, z, 1.4, 1, t);
    });
    a.px.suona('explosions/dirt-explosion', { x: a.x - a.fx * 0.4, z: a.z - a.fz * 0.4, scala: 0.24 });
    a.host.shake(0.3, 0.1);
  },
});
/** VENTAGLIO DI FUOCO: sette palle di fuoco aperte a raggiera */
voce('ventaglio-fuoco', {
  gesto: tira('ventaglio-fuoco', 0.6, { salto: 0.3 }),
  via(a) {
    a.px.fronte(a.x, a.z, 0.4, 1.8, { tinta: 'fuoco', corsa: 0.2, spesso: 10, dir: a.dir, arco: 1.6 });
    a.px.suona('impacts/parry', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, tinta: 'fuoco', scala: 0.6 });
    a.host.shake(0.12, 0.04);
  },
});
tiro('fuoco', '#ff8a1f', { nome: 'fire/fireball', o: { scala: 0.5 }, fine: (px, x, z) => px.suona('fuoco-centro', { x, z, scala: 0.6 }) });
/** TRAPPOLA DI GHIACCIO: la tagliola scatta: i denti di ghiaccio si chiudono da due lati */
voce('trappola-ghiaccio', { gesto: lancia('trappola-ghiaccio', 0.7, { basso: 1, giro: 0.8 }) });
zona('esplosione', '#9fd8ff', 2.4, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'ghiaccio', scala: 1.1 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) z.voce('ghiaccio-' + (1 + (i % 2)), { x: z.x + s * (0.8 + Math.abs(i - 2) * 0.12), z: z.z + (i - 2) * 0.55, ritardo: z.delay - 0.03, scala: 0.9, specchia: s > 0, velocita: 0.95 });
  z.voce('ice/ice-shatter', { x: z.x, z: z.z, contatto: z.delay + 0.5, scala: 0.7 });
  z.px.fronte(z.x, z.z, 0.2, z.r, { tinta: 'ghiaccio', corsa: 0.24, ritardo: z.delay, spesso: 7 });
  scuotili(z, z.x, z.z, z.r, 0.8, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.22, 0.06));
});
/** FRECCIA DEL TUONO: la freccia porta il filo del fulmine da un nemico all'altro */
voce('freccia-tuono', {
  gesto: tira('freccia-tuono', 0.65, { alto: 0.15 }),
  catena(a, pts) {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.08, dir = Math.atan2(q[0] - p[0], q[1] - p[1]);
      vola(a, 'projectiles/arrow', { tinta: 'volt', scala: 1.1, gira: true }, p, q, 0.08, 0, t, 0.85);
      a.host.dopo(t + 0.06, () => a.host.fendenti.saetta(p[0], 0.85, p[1], q[0], 0.8, q[1], '#ffe066', { largo: 0.08, rami: 3, vita: 0.3 }));
      a.px.suona('lightning/zap-hit', { x: q[0], z: q[1], y: 0.7, dir, contatto: t + 0.08, tinta: 'volt', scala: 0.75 });
      if (i === 1) a.px.suona('lightning/thunderclap', { x: q[0], z: q[1], contatto: 0.1, tinta: 'volt', scala: 0.42 });
      scuotili(a, q[0] - Math.sin(dir) * 0.2, q[1] - Math.cos(dir) * 0.2, 0.4, 0.9, t + 0.08);
    }
    a.host.shake(0.18, 0.05);
  },
});

// ═════════════ MAGO ═════════════

/** PIOGGIA DI METEORE: cinque meteore grosse, crateri di fuoco */
voce('pioggia-meteore', { gesto: cielo('pioggia-meteore', 0.9, { punta: 0.22, torce: -0.3 }), carica: (a) => void a.voce('fire/spirit-flame', { x: a.x, z: a.z - 0.1, y: 1.5, tinta: 'fuoco', scala: 0.5, durata: a.t }) });
zona('esplosione', '#ff6b1a', 3.2, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'fuoco', scala: 0.9 });
  z.voce('fire/meteor', { x: z.x, z: z.z, contatto: z.delay, scala: 0.82, specchia: Math.floor(z.x * 5 + z.z * 3) % 2 === 0 });
  z.host.dopo(z.delay, () => (z.px.aTerra('fire/fire-ring', z.x, z.z, z.r * 0.8), z.host.shake(0.3, 0.07)));
  scuotili(z, z.x, z.z, z.r, 1.1, z.delay);
});
/** TEMPESTA DI FULMINI: una nube ferma sopra il campo che scarica a terra senza sosta */
voce('tempesta-fulmini', { gesto: evoca('tempesta-fulmini', 0.8, { largo: 0.5, tiene: 0.5 }) });
zona('pioggia', '#ffe066', 3, (z) => {
  z.voce('lightning/storm-cloud', { x: z.x, z: z.z - 0.4, tinta: undefined, scala: 0.8, durata: z.delay + z.t, velocita: 1.5, strato: 'dietro' });
  z.ritmo(0.28, (i) => {
    const vicini = z.host.nemici(z.x, z.z, z.r), f = i % 2 ? vicini[(i >> 1) % Math.max(1, vicini.length)] : undefined, g = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * z.r * 0.85;
    const x = f ? f.x : z.x + Math.sin(g) * d, zz = f ? f.z : z.z + Math.cos(g) * d;
    z.px.aTerra('lightning/lightning-strike', x, zz, 1, { tinta: 'volt', contatto: 0.05 });
    scuotili(z, x - 0.1, zz, 0.8, 0.7, 0.05);
    if (i % 3 === 0) z.host.shake(0.08, 0.02);
  });
});
/** RAGGIO DEL VUOTO: raccoglie il buio in una sfera e lo svuota in linea */
voce('raggio-vuoto', {
  gesto: spinta('raggio-vuoto', 0.8, { tiene: 0.5, torce: -1 }),
  carica: (a) => void a.voce('shadow/void-orb', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, y: -0.9, scala: 0.6, durata: a.t + 0.45 }),
  unico(a, e) {
    a.px.suona('arcane/arcane-beam', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, y: 0.95, dir: a.dir, gira: true, tinta: 'ombra', scala: (e.r / 9) * 1.05, durata: 0.55, velocita: 1.8 });
    a.px.suona('shadow/dark-explosion', { x: e.tx, z: e.tz, contatto: 0.05, scala: 0.4 });
    fila(a, 1.8, e.r - 0.8, 5, 0.2, (x, z, t, _q, i) => {
      a.px.suona('shadow/shadow-flames', { x, z: z + (i % 2 ? 0.2 : -0.2), ritardo: t + 0.1, durata: 0.5, scala: 0.6 });
      scuotili(a, x, z, 1.2, 0.8, t);
    });
    a.host.shake(0.28, 0.08);
  },
});
/** SOFFIO ARTICO: aria gelata che esce a ventaglio e lascia brina a punte */
voce('soffio-artico', {
  gesto: soffia('soffio-artico', 0.7, 0.6),
  via(a) {
    for (const s of [-0.42, 0, 0.42]) a.px.suona('ice/frost-breath', { x: a.x, z: a.z, y: 0.9, dir: a.dir + s, gira: true, scala: 0.74, durata: 0.6 - Math.abs(s) * 0.2, ritardo: Math.abs(s) * 0.15, velocita: 1.5 });
    a.px.fronte(a.x, a.z, 0.5, 5, { tinta: 'ghiaccio', corsa: 0.5, spesso: 14, dir: a.dir, arco: 2 });
    suOgnuno(a, a.x + a.fx * 2.6, a.z + a.fz * 2.6, 2.8, 6, (f, d) => a.px.suona('ghiaccio-2', { x: f.x, z: f.z + 0.12, ritardo: 0.15 + d * 0.05, scala: 0.85 }));
    scuotili(a, a.x + a.fx * 2.6, a.z + a.fz * 2.6, 2.8, 0.7, 0.12);
    a.host.shake(0.12, 0.04);
  },
});
/** LEGIONE DI SPETTRI: un portale alle spalle, i fantasmi ne escono a frotte */
voce('legione-spettri', {
  gesto: evoca('legione-spettri', 0.9, { tiene: 0.8, fine: 1.2, largo: 0.6 }),
  carica: (a) => void a.voce('arcane/portal', { x: a.x, z: a.z - 0.7, tinta: 'notte', scala: 1.05, durata: a.t + 0.8, strato: 'dietro' }),
  via(a) {
    cerchio(a.x, a.z, 1, 7, 0.2, (_x, _z, g, i) => a.px.suona('critters/ghost', { x: a.x, z: a.z - 0.5, y: 0.4 + (i % 3) * 0.35, vx: Math.sin(g) * 3, vz: Math.cos(g) * 2.4, vy: 0.5, dir: g, tinta: i % 2 ? 'notte' : undefined, scala: 0.55 + (i % 3) * 0.12, durata: 1.0, ritardo: i * 0.05 }));
    a.px.fronte(a.x, a.z, 0.3, 2.6, { tinta: 'notte', corsa: 0.5, spesso: 7 });
    a.host.shake(0.15, 0.04);
  },
});

// ═════════════ IL GRIMORIO ═════════════

/** VORTICE: gira su se' stesso con l'arma tesa */
voce('vortice', {
  gesto: vortice('vortice', 0.45, 3, { durata: 1.2, fine: 0.4 }),
  via(a) {
    const p = a.host.corpo(a.id) ?? undefined;
    for (let i = 0; i < 6; i++) a.px.suona('melee/spin-slash', { x: a.x, z: a.z, segue: p, y: (i % 2) * 0.28, contatto: 0.05 + i * 0.2, tinta: i % 2 ? 'metallo' : 'osso', scala: 0.62, specchia: i % 2 > 0, velocita: 1.3 });
    for (let i = 0; i < 4; i++) scuotili(a, a.x, a.z, 2, 0.5, i * 0.3);
    a.host.shake(0.1, 0.03);
  },
});
/** BALZO: salta e atterra pesante */
voce('balzo', {
  gesto: balza('balzo', 0.45, 0.34),
  via(a) {
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'osso', scala: 0.7 });
    a.host.dopo(0.34, () => {
      const p = a.host.corpo(a.id);
      if (!p) return;
      a.px.suona('impacts/ground-slam', { x: p.x, z: p.z, scala: 0.48 });
      a.px.suona('crepe', { x: p.x, z: p.z, tinta: 'terra', scala: 0.7 });
      a.px.fronte(p.x, p.z, 0.3, 2.2, { tinta: 'osso', corsa: 0.24, spesso: 7 });
      scuotili(a, p.x, p.z, 2.2, 1);
      a.host.shake(0.25, 0.08);
    });
  },
});
/** NOVA DI GELO: un anello di punte basse che scappa fuori */
voce('nova', {
  gesto: palmo('nova', 0.55, { tiene: 0.25 }),
  via(a) {
    a.px.suona('ice/frost-nova', { x: a.x, z: a.z, contatto: 0, scala: 0.52 });
    a.px.aTerra('ice/ice-spikes', a.x, a.z, 3);
    scuotili(a, a.x, a.z, 3, 0.8, 0.08);
    a.host.shake(0.18, 0.06);
  },
});
/** GRANDINE: chicchi grossi e stalattiti */
voce('grandine', { gesto: cielo('grandine', 0.55, { punta: 0.15 }) });
zona('pioggia', '#e8e2d0', 2.3, (z) => {
  z.ritmo(0.075, (i) => {
    const g = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * z.r, x = z.x + Math.sin(g) * d, zz = z.z + Math.cos(g) * d;
    const t = cade(z.px, 'ice/ice-lance', x, zz, { scala: 0.36, vel: 19, alto: 4.5, storto: -2 });
    z.px.suona('ghiaccio-3', { x, z: zz, ritardo: t, scala: 0.6, velocita: 2, specchia: i % 2 > 0 });
    if (i % 12 === 6) z.px.suona('ice/icicle-fall', { x: z.x, z: z.z, contatto: 0.15, scala: 0.6 });
    if (i % 4 === 0) scuotili(z, x, zz, 0.9, 0.4, t);
  });
});
/** CATENA DI FULMINI: una palla elettrica in mano, poi salta di nemico in nemico */
voce('catena', {
  gesto: spinta('catena', 0.5, { tiene: 0.2 }),
  carica: (a) => void a.voce('lightning/ball-lightning', { x: a.x + a.fx * 0.4, z: a.z + a.fz * 0.4, y: -0.6, scala: 0.38, durata: a.t }),
  catena(a, pts) {
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], t = (i - 1) * 0.07;
      a.host.dopo(t, () => a.host.fendenti.saetta(p[0], 0.9, p[1], q[0], 0.8, q[1], '#7cc8ff', { largo: 0.09, rami: 3, vita: 0.28 }));
      a.px.suona('lightning/zap-hit', { x: q[0], z: q[1], y: 0.7, dir: Math.atan2(q[0] - p[0], q[1] - p[1]), contatto: t + 0.02, scala: 0.8 });
      a.px.suona('lightning/ball-lightning', { x: q[0], z: q[1], y: -0.6, ritardo: t + 0.05, scala: 0.34, durata: 0.35 });
      scuotili(a, q[0] - 0.1, q[1], 0.4, 0.8, t);
    }
    a.host.shake(0.15, 0.04);
  },
});
/** PATTO DI SANGUE: tentacoli rossi gli salgono addosso, poi la forza torna in lui */
voce('sanguisuga', {
  gesto: abbraccia('sanguisuga', 0.5, { basso: 0.3 }),
  via(a) {
    a.px.suona('shadow/shadow-tendrils', { x: a.x, z: a.z - 0.1, contatto: 0.02, tinta: 'sangue', scala: 0.62, velocita: 1.8, strato: 'dietro' });
    for (let i = 0; i < 2; i++) richiamo(a.px, a.x, a.z, 1.9, 'sangue', 0.4, i * 0.16, 8);
    cerchio(a.x, a.z, 1.6, 5, 0.2, (x, z, g, i) => a.px.suona('lingua-' + (1 + (i % 3)), { x, z, vx: -Math.sin(g) * 2, vz: -Math.cos(g) * 2, tinta: 'sangue', ritardo: i * 0.05, velocita: 1.6 }));
  },
});
/** BALUARDO: lo scudo d'acciaio si apre davanti, maglia per maglia */
voce('baluardo', {
  gesto: pianta('baluardo', 0.5, { fine: 0.7 }),
  via(a) {
    for (const s of [-0.7, 0, 0.7]) a.px.suona('impacts/shield-block', { x: a.x + Math.sin(a.dir + s) * 0.3, z: a.z + Math.cos(a.dir + s) * 0.3, dir: a.dir + s, tinta: 'metallo', scala: 0.85, ritardo: Math.abs(s) * 0.12 });
    a.px.fronte(a.x, a.z, 0.3, 1.6, { tinta: 'metallo', corsa: 0.3, spesso: 6 });
    a.px.suona('impacts/heavy-landing', { x: a.x, z: a.z, scala: 0.6 });
    a.host.shake(0.12, 0.05);
  },
});
/** MIASMA: pozze di acido che ribollono, schizzi verdi */
voce('miasma', { gesto: lancia('miasma', 0.5, { giro: 0.9 }) });
zona('pioggia', '#7fd34e', 2.4, (z) => {
  cerchio(z.x, z.z, 1.2, 4, 0.4, (x, zz, _g, i) => z.voce('nature/toxic-puddle', { x, z: zz, ritardo: i * 0.07, scala: 0.6, durata: z.t, velocita: 1.6, specchia: i % 2 > 0 }));
  z.ritmo(0.36, (i) => {
    const g = i * 2.4, d = 0.4 + ((i * 0.618) % 1) * 1.7;
    z.px.suona('nature/acid-splash', { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, scala: 0.46 });
    if (i % 2) scuotili(z, z.x, z.z, z.r, 0.25);
  });
});
/** DARDO SPETTRALE: un teschio in fiamme viola */
voce('dardo-spettrale', {
  gesto: affondo('dardo-spettrale', 0.5, { fine: 0.5 }),
  via: (a) => void a.px.suona('arcane/mana-burst', { x: a.x + a.fx * 0.7, z: a.z + a.fz * 0.7, tinta: 'notte', scala: 0.36 }),
});
tiro('stella', '#c8b6ff', { nome: 'critters/flying-skull', o: { gira: false, tinta: 'arcano', scala: 0.85, velocita: 2, y: -2.3 }, fine: (px, x, z) => px.suona('shadow/dark-explosion', { x, z, contatto: 0, scala: 0.28, velocita: 1.4 }) });
/** GRIDO DI GUERRA: l'aria trema a cerchi arancioni e i nemici si rannicchiano */
voce('grido', {
  gesto: urla('grido', 0.6, { avanti: 1, tiene: 0.5 }),
  via(a) {
    for (let i = 0; i < 4; i++) a.px.fronte(a.x, a.z, 0.4, 3, { tinta: i % 2 ? 'brace' : 'oro', corsa: 0.34, ritardo: i * 0.11, spesso: 9 - i });
    cerchio(a.x, a.z, 0.8, 6, 0.3, (x, z, g) => a.px.suona('impacts/hit-spark', { x, z, y: 0.9, dir: g, gira: true, tinta: 'fuoco', scala: 0.65 }));
    for (let i = 0; i < 3; i++) scuotili(a, a.x, a.z, 3, 0.7, 0.06 + i * 0.12);
    a.host.shake(0.2, 0.06);
  },
});
/** METEORA: una sola, enorme; il cratere brucia ancora un po' */
voce('meteora', { gesto: cielo('meteora', 0.7, { punta: 0.2 }) });
zona('esplosione', '#ff6a00', 2.6, (z) => {
  z.voce('mirino', { x: z.x, z: z.z, contatto: z.delay, tinta: 'fuoco', scala: 1.2 });
  z.voce('fire/meteor', { x: z.x, z: z.z, contatto: z.delay, scala: 1.02 });
  z.host.dopo(z.delay, () => (z.px.aTerra('fire/fire-ring', z.x, z.z, z.r), z.px.suona('crepe', { x: z.x, z: z.z, tinta: 'fuoco', scala: 0.95 }), z.host.shake(0.4, 0.11)));
  scuotili(z, z.x, z.z, z.r, 1.2, z.delay);
});
/** quello che resta a bruciare (meteora e sentiero di lava) */
const brucia = (n: number) => (z: Parameters<Parameters<typeof zona>[3]>[0]) =>
  z.ritmo(0.8 / n, (i) => {
    const g = i * 2.4, d = Math.sqrt((i * 0.618) % 1) * z.r * 0.9;
    z.px.suona('lingua-' + (1 + (i % 3)), { x: z.x + Math.sin(g) * d, z: z.z + Math.cos(g) * d, scala: 0.95, velocita: 1.1, specchia: i % 2 > 0 });
  });
zona('pioggia', '#ff8a3d', 2, brucia(7));
/** PASSO SPETTRALE: un fantasma resta al suo posto, scie di fuochi azzurri */
voce('passo-spettrale', {
  gesto: scatta('passo-spettrale', 0.4, 0.22, { testa: -0.15 }),
  via(a) {
    a.px.suona('critters/ghost', { x: a.x, z: a.z, tinta: 'fulmine', scala: 0.85, durata: 0.6, vy: 0.8, dir: a.dir });
    a.px.suona('spawn/poof', { x: a.x, z: a.z, tinta: 'fulmine', scala: 0.6 });
    fila(a, 0.9, 3.8, 5, 0.22, (x, z, t, _q, i) => {
      a.px.suona('fire/spirit-flame', { x: x + (i % 2 ? 0.18 : -0.18), z, ritardo: t, durata: 0.35, tinta: 'fulmine', scala: 0.42, velocita: 2 });
      scuotili(a, x, z, 0.8, 0.6, t);
    });
  },
});

// ═════════════ I MERCANTI ERRANTI ═════════════

/** CORONA DI LAME: dieci dischi verdi scattano fuori insieme */
voce('corona-lame', {
  gesto: vortice('corona-lame', 0.7, 1, { durata: 0.28, fine: 0.6 }),
  via(a) {
    a.px.suona('melee/spin-slash', { x: a.x, z: a.z, contatto: 0, tinta: 'cura', scala: 0.95 });
    a.px.fronte(a.x, a.z, 0.3, 3, { tinta: 'cura', corsa: 0.26, spesso: 8 });
    scuotili(a, a.x, a.z, 1.8, 0.8);
    a.host.shake(0.2, 0.06);
  },
});
tiro('stella', '#9fffb0', { nome: 'projectiles/energy-disc', o: { tinta: 'cura', scala: 0.85 }, fine: (px, x, z) => px.suona('impacts/hit-spark', { x, z, y: 0.7, tinta: 'cura', scala: 0.45 }) });
/** ABBRACCIO DELLA PALUDE: braccia di fango afferrano e trascinano nella pozza */
voce('abbraccio-palude', { gesto: abbraccia('abbraccio-palude', 0.75, { basso: 0.7, fine: 0.9 }) });
zona('pioggia', '#5a8a3a', 2.2, (z) => {
  for (let i = 0; i < 2; i++) richiamo(z.px, z.x, z.z, 5, 'veleno', 0.45, i * 0.14, 14 - i * 5);
  z.voce('nature/toxic-puddle', { x: z.x, z: z.z, scala: 1.1, durata: z.delay + z.t, velocita: 1.4 });
  z.voce('shadow/grasping-hands', { x: z.x, z: z.z, contatto: 0.12, tinta: 'veleno', scala: 1.1, velocita: 1.1 });
  cerchio(z.x, z.z, 2.6, 5, 0.3, (x, zz, g, i) => z.voce('shadow/shadow-tendrils', { x, z: zz, contatto: 0.05 + i * 0.03, tinta: 'veleno', scala: 0.6, specchia: Math.sin(g) > 0, velocita: 1.5 }));
  z.ritmo(0.6, (i) => i && z.px.suona('nature/acid-splash', { x: z.x + Math.sin(i * 2.4) * 1.3, z: z.z + Math.cos(i * 2.4) * 1.3, scala: 0.42 }));
  scuotili(z, z.x, z.z, 5, -1, 0.05);
  z.host.shake(0.2, 0.06);
});
/** MIETITURA: una falciata enorme, le anime volano da chi e' colpito verso di lui */
voce('mietitura', {
  gesto: fende('mietitura', 0.75, { verso: -1, alto: 0.2, fine: 0.9 }),
  via(a) {
    a.px.suona('melee/scythe-reap', { x: a.x, z: a.z, contatto: 0, tinta: 'arcano', scala: 1.6, velocita: 0.95 });
    a.px.suona('melee/spin-slash', { x: a.x, z: a.z, contatto: 0.05, tinta: 'ombra', scala: 1.0 });
    a.px.fronte(a.x, a.z, 0.4, 4.8, { tinta: 'arcano', corsa: 0.4, spesso: 10 });
    scuotili(a, a.x, a.z, 4.8, 1, 0.08);
    a.host.shake(0.25, 0.07);
  },
  catena(a, pts) {
    const f = pts[0], d = Math.hypot(f[0] - a.x, f[1] - a.z);
    vola(a, 'critters/ghost', { tinta: 'arcano', scala: 0.55 }, f, [a.x, a.z], 0.3 + d * 0.06, 0.5, 0.16, 0.2);
  },
});
/** SENTIERO DI LAVA: colonne di fuoco in fila, sempre piu' avanti */
voce('sentiero-lava', { gesto: schianto('sentiero-lava', 0.8, { salto: 0.15, torce: -0.5, fermo: 0.5 }), via: (a) => void a.px.suona('impacts/ground-slam', { x: a.x + a.fx * 0.6, z: a.z + a.fz * 0.6, tinta: 'brace', scala: 0.42 }) });
zona('esplosione', '#ff5a1a', 1.7, (z) => {
  z.voce('fire/flame-pillar', { x: z.x, z: z.z, contatto: z.delay, scala: 0.45, velocita: 1.5 });
  z.voce('crepe', { x: z.x, z: z.z, ritardo: z.delay, tinta: 'fuoco', scala: 0.62, ruota: z.x });
  z.px.fronte(z.x, z.z, 0.2, z.r, { corsa: 0.2, ritardo: z.delay, spesso: 8 });
  scuotili(z, z.x, z.z, z.r, 1, z.delay);
  z.host.dopo(z.delay, () => z.host.shake(0.16, 0.05));
});
zona('pioggia', '#ff8a3d', 1.2, brucia(4));
