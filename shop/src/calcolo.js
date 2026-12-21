// Funzioni pure: il sito le usa e i test le controllano.

const SETTIMANE_AL_MESE = 4.33;

/** Ore risparmiate al mese, dato {id: ore a settimana} e l'elenco delle attività. */
export function oreRisparmiateAlMese(ore, attivita) {
  let totale = 0;
  for (const a of attivita) {
    const h = Number(ore[a.id] ?? 0);
    if (Number.isFinite(h) && h > 0) totale += h * a.risparmio;
  }
  return Math.round(totale * SETTIMANE_AL_MESE * 10) / 10;
}

/** Valore in euro del tempo risparmiato, a una tariffa oraria. */
export function valoreTempo(oreMese, tariffa) {
  const t = Number(tariffa);
  if (!Number.isFinite(t) || t <= 0) return 0;
  return Math.round(oreMese * t);
}

export function euro(n) {
  return new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
}

// Il generatore di prompt: modelli con campi da riempire.
export const MODELLI = [
  {
    id: 'email',
    nome: 'Rispondere a un cliente',
    campi: [
      ['chi', 'Chi sei', 'titolare di un negozio di bici'],
      ['situazione', 'Cosa è successo', 'un cliente si lamenta di un ritardo nella consegna'],
      ['tono', 'Tono', 'gentile ma professionale'],
    ],
    testo: (v) =>
      `Sei un esperto di comunicazione con i clienti. Io sono ${v.chi}. Situazione: ${v.situazione}.\n` +
      `Scrivi una risposta via email con tono ${v.tono}, al massimo 120 parole, che:\n` +
      `1. riconosca il problema senza scuse eccessive;\n2. proponga una soluzione concreta;\n3. chiuda con una frase che inviti a tornare.\n` +
      `Dammi anche un oggetto dell'email e una versione più breve per WhatsApp.`,
  },
  {
    id: 'social',
    nome: 'Post per i social',
    campi: [
      ['attivita', 'La tua attività', 'pasticceria artigianale'],
      ['tema', 'Di cosa parla il post', 'il nuovo panettone al pistacchio'],
      ['social', 'Dove lo pubblichi', 'Instagram'],
    ],
    testo: (v) =>
      `Agisci come social media manager. La mia attività: ${v.attivita}. Scrivi 3 versioni di un post per ${v.social} su: ${v.tema}.\n` +
      `Ogni versione deve avere un gancio nella prima riga, massimo 80 parole, una chiamata all'azione chiara e 5 hashtag pertinenti.\n` +
      `Versione 1: emozionale. Versione 2: ironica. Versione 3: informativa. Alla fine suggerisci l'immagine o il video da abbinare.`,
  },
  {
    id: 'riassunto',
    nome: 'Riassumere un documento',
    campi: [
      ['documento', 'Che documento è', 'un contratto di affitto'],
      ['scopo', 'Cosa ti serve sapere', 'scadenze, costi e cosa succede se disdico'],
      ['livello', 'Spiegato come a', 'una persona senza competenze legali'],
    ],
    testo: (v) =>
      `Ti incollo qui sotto ${v.documento}. Leggilo tutto e poi:\n` +
      `1. fammi un riassunto in 5 punti, spiegato come a ${v.livello};\n` +
      `2. estrai in una tabella: ${v.scopo};\n` +
      `3. segnalami clausole insolite o punti a cui fare attenzione.\n` +
      `Se qualcosa non è chiaro nel testo, dimmelo invece di inventare.\n\n[INCOLLA QUI IL DOCUMENTO]`,
  },
];

export function componiPrompt(modello, valori) {
  const v = {};
  for (const [id, , esempio] of modello.campi) {
    const s = String(valori[id] ?? '').trim();
    v[id] = s || esempio;
  }
  return modello.testo(v);
}
