// Tutto quello che cambi spesso sta qui: nome, prezzi, link di pagamento, contatti.
// I link di pagamento (checkout) si creano su Lemon Squeezy, Gumroad o Stripe: incollali qui.
// Finché un checkout è vuoto, il pulsante mostra "In arrivo" e non porta da nessuna parte.

export const NEGOZIO = {
  nome: 'Scorciatoia',
  slogan: "Fai in 10 minuti il lavoro di un pomeriggio, con l'IA.",
  email: '', // es. 'ciao@tuodominio.it'
  tiktok: '', // es. 'https://www.tiktok.com/@tuonome'
  instagram: '',
  titolare: '', // nome o ragione sociale, obbligatorio per vendere
  partitaIva: '',
  garanziaGiorni: 14,
};

export const OFFERTE = [
  {
    id: 'starter',
    nome: 'Starter',
    prezzo: 9.9,
    perChi: 'Per provare subito',
    checkout: '',
    include: [
      '50 prompt pronti da copiare e incollare',
      'Guida: il metodo in 5 passi per scrivere prompt che funzionano',
      'Funziona con ChatGPT, Claude, Gemini e Copilot',
    ],
  },
  {
    id: 'completo',
    nome: 'Kit Completo',
    prezzo: 24,
    perChi: 'Per cambiare davvero il modo in cui lavori',
    consigliata: true,
    checkout: '',
    include: [
      'Tutto lo Starter',
      '200 prompt divisi per 8 mestieri e situazioni',
      'Mini-corso video: 7 lezioni da 10 minuti',
      '10 flussi pronti: email, social, preventivi, riassunti, Excel…',
      'Bonus: prompt per immagini e video',
      'Aggiornamenti gratuiti per 12 mesi',
    ],
  },
];

export const FAQ = [
  ['Devo saper usare l’IA?', 'No. Il kit parte da zero: copi il prompt, cambi le parti tra parentesi quadre e incolli. Il mini-corso ti mostra lo schermo passo per passo.'],
  ['Mi serve un abbonamento a pagamento?', 'No, i prompt funzionano anche con le versioni gratuite di ChatGPT, Claude e Gemini.'],
  ['Come ricevo il kit?', 'Subito dopo il pagamento ricevi un’email con il link per scaricarlo. Nessuna spedizione, nessuna attesa.'],
  ['E se non mi serve?', 'Scrivimi entro i giorni della garanzia e ti rimborso, senza domande.'],
  ['Va bene per il mio lavoro?', 'Ci sono prompt per negozi, freelance, uffici, studenti, social media manager, ristorazione, professionisti e chi cerca lavoro. Il generatore qui sopra ti fa provare gratis.'],
];

// Il calcolatore: ore a settimana spese in ogni attività e quota che l'IA aiuta a togliere.
// Sono stime prudenti, non promesse: il sito lo dice accanto al risultato.
export const ATTIVITA = [
  { id: 'email', nome: 'Scrivere email e messaggi', ore: 4, risparmio: 0.5 },
  { id: 'social', nome: 'Post e testi per i social', ore: 3, risparmio: 0.6 },
  { id: 'documenti', nome: 'Leggere e riassumere documenti', ore: 3, risparmio: 0.5 },
  { id: 'preventivi', nome: 'Preventivi, offerte, presentazioni', ore: 2, risparmio: 0.4 },
  { id: 'excel', nome: 'Fogli di calcolo e formule', ore: 2, risparmio: 0.4 },
  { id: 'ricerche', nome: 'Cercare informazioni e idee', ore: 2, risparmio: 0.3 },
];
