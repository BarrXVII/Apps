// Gli effetti da preparare in fogli. Per ognuno: `da` (file, se il nome e' diverso), `o` opzioni dell'effetto,
// `t0`/`t1` tratto da tenere (secondi dell'effetto), `contatto` istante del colpo, `strati` 2 = dietro/davanti a chi
// sta in mezzo, `terra` true = decalcomania vista dall'alto, `luce` forza della luce, `gruppo` chi sta nello stesso
// foglio (si caricano insieme), `fps` di base, `alto` riga massima sotto i piedi.
export default {
  'lingua-1': { da: 'parti/lingua', o: { seed: 1 }, gruppo: 'fuoco' },
  'lingua-2': { da: 'parti/lingua', o: { seed: 2, h: 28 }, gruppo: 'fuoco' },
  'lingua-3': { da: 'parti/lingua', o: { seed: 5, h: 20 }, gruppo: 'fuoco' },
  'fuoco-centro': { da: 'fire/fire-ring', t0: 0.12, t1: 0.95, contatto: 0.32, gruppo: 'fuoco' },
  crepe: { da: 'parti/crepe', terra: true, gruppo: 'terra' },
  mirino: { da: 'parti/mirino', terra: true, contatto: 0.7, gruppo: 'fulmine' },
  'ghiaccio-1': { da: 'parti/ghiaccio', o: { seed: 1, h: 58, lean: 0.24 }, gruppo: 'ghiaccio' },
  'ghiaccio-2': { da: 'parti/ghiaccio', o: { seed: 4, h: 42, lean: 0.1 }, gruppo: 'ghiaccio' },
  'ghiaccio-3': { da: 'parti/ghiaccio', o: { seed: 9, h: 27, lean: -0.2 }, gruppo: 'ghiaccio' },
  'lightning/lightning-strike': { t0: 0.48, t1: 2.3, contatto: 0.76, gruppo: 'fulmine' },
  'nature/tornado': { strati: 2, gruppo: 'vento' },
  'holy/smite': { t1: 1.7, contatto: 0.54, gruppo: 'sacro' },
};
