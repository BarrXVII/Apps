/**
 * LE PRIME CINQUE MOSSE: Corona solare, Mille fulmini, Tornado, Valanga, Luce. Le altre in abilita-voci-*.ts.
 * Effetti da pixelfx: Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
 */
import { scuotili, tiro, voce } from './abilita-base';
import { A, B, C, GIU, P, T, gesto } from './abilita-gesti';

/** CORONA SOLARE (Elios): raccoglie il sole sotto di se', salta ad ali aperte e il fuoco corre in cerchio */
voce('corona-solare', {
  gesto: gesto('corona-solare', 0.7, 1.35, [
    [0.2, { ...B(-0.9, -0.7, 1.2), ...A(-0.9, -0.6), ...C(0.35, 0.35, 0, 0.12), ...P(-0.25, 0.25, 0.1) }, 'esce'],
    [0.56, { ...B(-0.7, -0.95, 1.0), ...A(-0.7, -0.85), ...C(0.75, 0.62, -0.05, 0.3), ...P(-0.4, 0.4, 0.2), mento: 0.3 }, 'dolce'],
    [0.7, { ...B(-1.9, 1.35, 2.6), ...A(-1.9, 1.35), ...C(0, -0.35, 0, -0.2, 0.42), ...P(0.35, 0.15, 0.25), mento: -0.35 }, 'entra'],
    [0.82, {}],
    [0.95, { ...C(0, 0.3, 0, 0.24, 0), ...P(-0.4, 0.4, 0.3), ...B(-1.2, 1.2, 1.7), ...A(-1.2, 1.2) }, 'entra'],
    [1.35, GIU],
  ]),
  via(a) {
    a.px.aTerra('fire/fire-ring', a.x, a.z, 3.4);
    scuotili(a, a.x, a.z, 3.6, 0.9, 0.08);
    a.host.shake(0.15, 0.06);
  },
});

/** MILLE FULMINI (Kael, suprema): alza la spada, il cielo la colpisce, poi un fulmine su ogni nemico */
voce('mille-fulmini', {
  gesto: gesto('mille-fulmini', 1.0, 1.75, [
    [0.22, { ...B(-0.4, 0.5, 0.2), ...A(-0.7, 0.3), ...C(0.7, 0.3, -0.04, 0.2), ...P(-0.45, 0.4, 0.12) }, 'esce'],
    [0.46, { ...B(-3.0, 0, 2.95), ...A(-0.5, 0.8), ...C(0, -0.08, 0, -0.12, 0.05), ...P(-0.35, 0.3, 0.15), mento: -0.5 }, 'molla'],
    [0.76, { ...C(0.05, -0.1, 0, -0.04, 0) }, 'dolce'],
    [0.88, { ...C(0.45, -0.3, -0.04, -0.1, 0), ...B(-3.2, 0.1, 3.6) }, 'dolce'],
    [1.0, { ...B(-0.75, -0.35, 0.95), ...A(0.5, 0.7), ...C(-0.6, 0.55, 0.3, 0.2), ...P(-0.95, 0.75, 0.15), mento: 0 }, 'entra'],
    [1.16, {}],
    [1.3, { ...B(-0.5, -0.6, 0.7), ...C(-0.8, 0.5, 0.28, 0.1) }, 'esce'],
    [1.75, GIU],
  ], 1),
  carica(a) {
    // il fulmine cade sulla punta della spada, alzata al cielo
    a.voce('lightning/lightning-strike', { x: a.x, z: a.z, y: 1.7, contatto: a.t * 0.56, scala: 0.7, tinta: 'volt', strato: 'davanti', velocita: 1.5 });
  },
  via(a) {
    a.px.fronte(a.x, a.z, 0.4, 5, { tinta: 'volt', corsa: 0.4, spesso: 6 });
    a.host.shake(0.3, 0.1);
  },
  catena(a, pts) {
    const [x, z] = pts[0], d = Math.hypot(x - a.x, z - a.z);
    // dal piu' vicino al piu' lontano, tutti entro un battito
    const rit = Math.min(0.24, d * 0.028);
    a.px.aTerra('lightning/lightning-strike', x, z, 1.5, { tinta: 'volt', contatto: rit });
    scuotili(a, x - a.fx * 0.2, z - a.fz * 0.2, 0.6, 1, rit);
  },
});

/** TORNADO (Selene): avvolge l'aria col bastone in un giro intero e la scaglia avanti; il proiettile e' in View */
voce('tornado', {
  gesto: gesto('tornado', 0.55, 1.1, [
    [0.16, { ...T(-1.2, -0.7, -0.3), ...A(-1.0, 0.7), ...C(-0.9, 0.2, 0, 0.14), ...P(-0.2, 0.3, 0.25), anche: 0.3 }, 'esce'],
    [0.42, { ...T(-1.6, 0.8, 0.3), ...A(-1.5, 0.6), ...C(4.4, -0.15, -0.05, 0.04, 0.12), ...P(0.3, -0.2, 0.15), anche: 0 }, 'dolce'],
    [0.55, { ...B(-1.65, -0.15, 1.6), ...A(-1.5, 0.1), ...C(6.0, 0.42, 0.25, 0.1, 0), ...P(-0.85, 0.7, 0.1) }, 'entra'],
    [0.66, {}],
    [1.1, { ...GIU, giro: Math.PI * 2, anche: 0.75 }],
  ], 0.6),
  via(a) {
    a.host.shake(0.12, 0.03);
  },
});

/** VALANGA (Hrimgar): solleva tutto il peso e lo pianta a terra, il ghiaccio erompe a ventaglio */
voce('valanga', {
  gesto: gesto('valanga', 0.7, 1.5, [
    [0.24, { ...B(-1.0, 0.7, 0.9), ...A(-0.8, 0.8), ...C(0.4, 0.4, -0.05, 0.24), ...P(-0.3, 0.3, 0.25) }, 'esce'],
    [0.56, { ...B(-3.0, 0.25, 3.7), ...A(-2.9, 0.3), ...C(0.2, -0.45, -0.08, -0.16, 0.22), ...P(-0.7, 0.35, 0.15), mento: -0.3 }, 'dolce'],
    [0.7, { ...B(-0.9, -0.1, 0.8), ...A(-0.9, 0.1), ...C(-0.1, 0.8, 0.3, 0.32, 0), ...P(-0.95, 0.8, 0.25), mento: 0.2 }, 'entra'],
    [0.92, {}],
    [1.5, GIU],
  ], 1),
  via(a) {
    a.px.aTerra('ice/ice-spikes', a.x, a.z, 5, { dir: a.dir, arco: 2.0 });
    scuotili(a, a.x, a.z, 5, 0.8, 0.1);
    a.host.shake(0.25, 0.08);
  },
});

/** LUCE (Morwen, suprema): un martello di luce si forma sopra di lei e batte insieme alla sua mazza */
voce('luce', {
  gesto: gesto('luce', 1.0, 1.8, [
    [0.25, { ...B(-0.5, 0.6, 0.4), ...A(-0.6, 0.6), ...C(0.5, 0.3, 0, 0.18), ...P(-0.2, 0.25, 0.1) }, 'esce'],
    [0.6, { ...B(-2.9, 0.15, 3.2), ...A(-2.7, 0.5), ...C(0.1, -0.25, 0, -0.1, 0.1), ...P(-0.2, 0.2, 0.1), mento: -0.45 }, 'dolce'],
    [0.86, { ...B(-3.2, 0.05, 4.0), ...C(0.2, -0.4, 0, -0.18, 0.62), ...P(0.5, 0.9, 0.05) }, 'esce'],
    [1.0, { ...B(-0.9, -0.1, 0.75), ...A(-0.9, 0.35), ...C(0, 0.75, 0.2, 0.34, 0), ...P(-0.9, 0.7, 0.25), mento: 0.2 }, 'entra'],
    [1.22, {}],
    [1.8, GIU],
  ], 1),
  carica(a) {
    a.voce('holy/smite', { x: a.x + a.fx * 0.8, z: a.z + a.fz * 0.8, contatto: a.t, scala: 1.15 });
  },
  via(a) {
    const x = a.x + a.fx * 0.8, z = a.z + a.fz * 0.8;
    a.px.suona('crepe', { x, z, tinta: 'sacro', scala: 0.75, ruota: a.dir });
    a.px.fronte(a.x, a.z, 0.4, 4.2, { tinta: 'sacro', corsa: 0.42, spesso: 9 });
    scuotili(a, a.x, a.z, 4.4, 1, 0.05);
    a.host.shake(0.6, 0.12);
  },
});
tiro('tornado', '#ffffff', { nome: 'nature/tornado', o: { gira: false, scala: 0.99 } });
