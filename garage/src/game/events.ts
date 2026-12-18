// Le carte-evento: ogni mese arrivano dilemmi, incidenti e opportunità.
// Ogni scelta cambia lo stato e restituisce il testo delle conseguenze.
import { ROUND_NAMES } from './data';
import {
  addStat,
  addUsersPct,
  chance,
  monthlyCosts,
  mrr,
  removeOne,
  schedule,
  setFlag,
  teamSize,
  valuation,
} from './core';
import type { GameState } from './types';

export interface Who {
  emoji: string;
  name: string;
  role: string;
}

export interface Choice {
  label: string | ((s: GameState) => string);
  run: (s: GameState) => string;
}

export interface GameEvent {
  id: string;
  who: Who;
  title: string;
  text: string | ((s: GameState) => string);
  /** random: pescato a caso; incident: arriva con il rischio incidenti; special: solo programmato. */
  pool: 'random' | 'incident' | 'special';
  when?: (s: GameState) => boolean;
  weight?: number;
  repeat?: boolean;
  choices: Choice[];
}

const SARA: Who = { emoji: '👩‍💻', name: 'Sara', role: 'Cofondatrice e CTO' };
const DAVIDE: Who = { emoji: '🦈', name: 'Davide', role: 'Investitore, Vortex Capital' };
const ELENA: Who = { emoji: '🛡️', name: 'Elena', role: 'Consulente per la sicurezza' };
const TOMMASO: Who = { emoji: '📈', name: 'Tommaso', role: 'Growth' };
const LAURA: Who = { emoji: '📰', name: 'Laura Ferri', role: 'Giornalista d’inchiesta' };
const UFFICIO: Who = { emoji: '🏛️', name: 'Dott. Bianchi', role: 'Autorità per l’IA' };
const TITAN: Who = { emoji: '🏢', name: 'Rex Calloway', role: 'CEO di Titan' };
const MAMMA: Who = { emoji: '📞', name: 'Mamma', role: 'Chiamata in arrivo' };
const LUCA: Who = { emoji: '🧃', name: 'Luca', role: 'Stagista' };
const KIKI: Who = { emoji: '🤳', name: 'Kiki', role: 'Creator, 4 milioni di follower' };
const UTENTI: Who = { emoji: '💬', name: 'I tuoi utenti', role: 'Sui social' };
const CLOUD: Who = { emoji: '☁️', name: 'NimbusCloud', role: 'Fornitore di server' };

const eur = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `${(n / 1_000_000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} milioni di €`
    : `${Math.round(n / 1000).toLocaleString('it-IT')}.000 €`;

export const EVENTS: GameEvent[] = [
  /* ---------------- Speciali ---------------- */
  {
    id: 'benvenuto',
    pool: 'special',
    who: SARA,
    title: 'Primo giorno in garage',
    text: 'Abbiamo 250.000 €, due portatili e un’idea. Prima di tutto: con che ritmo lavoriamo?',
    choices: [
      {
        label: 'Da startup: anche nel weekend',
        run: (s) => {
          addStat(s, 'quality', 5);
          addStat(s, 'morale', -12);
          setFlag(s, 'crunch');
          return 'Il prototipo corre. Le occhiaie pure.';
        },
      },
      {
        label: 'Ritmi umani: il venerdì si stacca alle 16',
        run: (s) => {
          addStat(s, 'morale', 10);
          addStat(s, 'quality', 1);
          return 'Si va piano, ma si va lontano. Sara sorride.';
        },
      },
    ],
  },
  {
    id: 'offerta',
    pool: 'special',
    repeat: true,
    who: DAVIDE,
    title: 'Un’offerta sul tavolo',
    text: (s) => {
      const o = s.offer!;
      const pct = Math.round((o.amount / (o.preMoney + o.amount)) * 100);
      return `${o.investor} vuole guidare il tuo ${ROUND_NAMES[o.round] ?? 'round'}: ${eur(o.amount)} in cambio del ${pct}% dell’azienda. Valutazione prima dei soldi: ${eur(o.preMoney)}.`;
    },
    choices: [
      { label: 'Accetto, firmiamo', run: (s) => closeRound(s, 1) },
      {
        label: 'Rilancio: valiamo di più',
        run: (s) => {
          if (chance(s, 0.45 + s.hype / 400)) return 'Ci pensano una notte… e accettano!\n' + closeRound(s, 1.3);
          s.offer = null;
          addStat(s, 'hype', -8);
          return 'Si alzano dal tavolo. “Ci risentiamo”. Non vi risentirete.';
        },
      },
      {
        label: 'No grazie, andiamo avanti da soli',
        run: (s) => {
          s.offer = null;
          addStat(s, 'morale', 2);
          return 'Tieni tutta la tua quota. E tutti i rischi.';
        },
      },
    ],
  },
  {
    id: 'ponte',
    pool: 'special',
    repeat: true,
    who: DAVIDE,
    title: 'La cassa è vuota',
    text: 'Gli stipendi di questo mese non sono coperti. Posso farti un prestito ponte, ma le condizioni sono dure: il 35% della tua quota.',
    choices: [
      {
        label: 'Accetto il prestito ponte',
        run: (s) => {
          const need = -s.cash + Math.max(150_000, (monthlyCosts(s) - mrr(s)) * 4);
          s.cash += need;
          s.equity *= 0.65;
          addStat(s, 'morale', -8);
          return `Arrivano ${eur(need)}. Hai comprato tempo. Usalo bene.`;
        },
      },
      {
        label: 'Chiudo l’azienda a testa alta',
        run: (s) => {
          s.ending = 'fallimento';
          return 'Restituisci le chiavi del garage.';
        },
      },
    ],
  },
  {
    id: 'acquisizione',
    pool: 'random',
    weight: 4,
    who: TITAN,
    title: 'Titan bussa alla porta',
    when: (s) => valuation(s) >= 120_000_000 && s.month >= 10,
    text: (s) =>
      `“Ci piace quello che fate. Vi compriamo: ${eur(valuation(s) * 1.4)}, il 40% in più di quanto valete oggi.” La tua quota varrebbe ${eur(valuation(s) * 1.4 * s.equity)}.`,
    choices: [
      {
        label: 'Vendo',
        run: (s) => {
          s.flags.salePrice = Math.round(valuation(s) * 1.4);
          s.ending = 'acquisita';
          return 'Stretta di mano. Il logo di Titan sostituisce il tuo.';
        },
      },
      {
        label: 'No: vogliamo il nostro grattacielo',
        run: (s) => {
          addStat(s, 'hype', 12);
          addStat(s, 'morale', 6);
          setFlag(s, 'refusedTitan');
          schedule(s, 'titan_vendetta', 3, 6);
          return 'La notizia del rifiuto fa il giro del settore. Il team è carico.';
        },
      },
    ],
  },
  {
    id: 'titan_vendetta',
    pool: 'special',
    who: TITAN,
    title: 'Titan copia la tua idea',
    text: 'Titan lancia un prodotto quasi identico al tuo, gratis per un anno, per tutti i suoi utenti.',
    choices: [
      {
        label: 'Rispondiamo con la qualità',
        run: (s) => {
          if (s.quality >= 70) {
            addStat(s, 'hype', 6);
            addUsersPct(s, -4);
            return 'Gli utenti provano Titan… e tornano da te. Il tuo è semplicemente migliore.';
          }
          addUsersPct(s, -18);
          addStat(s, 'hype', -10);
          return 'Il tuo modello non è abbastanza migliore. Molti utenti se ne vanno.';
        },
      },
      {
        label: 'Abbassiamo i prezzi del 30%',
        run: (s) => {
          s.priceMod *= 0.7;
          addUsersPct(s, 3);
          return 'Gli utenti restano, ma ogni abbonamento rende meno.';
        },
      },
    ],
  },

  /* ---------------- Dilemmi ---------------- */
  {
    id: 'dati_web',
    pool: 'random',
    weight: 3,
    who: SARA,
    title: 'Dati, dati, dati',
    text: 'Per addestrare meglio il modello potremmo scaricare tutto il web, anche libri e articoli protetti da copyright. “Lo fanno tutti.”',
    choices: [
      {
        label: 'Scarichiamo tutto',
        run: (s) => {
          addStat(s, 'quality', 10);
          schedule(s, 'causa_copyright', 5, 10);
          return 'Il modello fa un salto in avanti. Gli avvocati degli editori, intanto, leggono.';
        },
      },
      {
        label: 'Solo dati con licenza',
        run: (s) => {
          s.cash -= 30_000;
          addStat(s, 'quality', 4);
          addStat(s, 'reputation', 4);
          return 'Più lento, più caro, ma pulito.';
        },
      },
    ],
  },
  {
    id: 'causa_copyright',
    pool: 'special',
    who: { emoji: '⚖️', name: 'Studio legale degli editori', role: 'Raccomandata' },
    title: 'Vi facciamo causa',
    text: 'Un gruppo di editori ha trovato i suoi libri dentro il tuo modello. Chiedono un risarcimento.',
    choices: [
      {
        label: 'Patteggiamo',
        run: (s) => {
          const cost = Math.max(120_000, mrr(s) * 1.2);
          s.cash -= cost;
          addStat(s, 'reputation', -4);
          return `Paghi ${eur(cost)} e chiudi la storia.`;
        },
      },
      {
        label: 'Andiamo in tribunale',
        run: (s) => {
          s.cash -= 40_000;
          if (chance(s, 0.4)) {
            addStat(s, 'hype', 10);
            return 'Vinci! Il giudice parla di “uso trasformativo”. Sei su tutti i giornali.';
          }
          const cost = Math.max(300_000, mrr(s) * 2.5);
          s.cash -= cost;
          addStat(s, 'reputation', -12);
          return `Perdi. Risarcimento di ${eur(cost)} e titoli pessimi.`;
        },
      },
    ],
  },
  {
    id: 'gpu',
    pool: 'random',
    who: CLOUD,
    title: 'Le GPU raddoppiano di prezzo',
    text: 'C’è carenza di chip. Possiamo bloccarti il prezzo per un anno se paghi in anticipo 80.000 €.',
    choices: [
      {
        label: 'Blocchiamo il prezzo',
        run: (s) => {
          s.cash -= 80_000;
          setFlag(s, 'gpuDeal', s.month + 12);
          return 'Per un anno addestrare il modello costerà meno.';
        },
      },
      {
        label: 'Aspettiamo che scendano',
        run: (s) => {
          setFlag(s, 'gpuExpensive', s.month + 6);
          return 'Per sei mesi addestrare costerà di più. Speriamo passi.';
        },
      },
    ],
  },
  {
    id: 'influencer',
    pool: 'random',
    who: KIKI,
    title: 'Collab?',
    text: 'Faccio un video su di voi per 25.000 €. I miei follower comprano tutto quello che consiglio.',
    choices: [
      {
        label: 'Affare fatto',
        run: (s) => {
          s.cash -= 25_000;
          addStat(s, 'hype', 18);
          if (chance(s, 0.3)) {
            addStat(s, 'reputation', -8);
            return 'Il video va forte… ma Kiki sbaglia il nome dell’app e dice che “legge nel pensiero”. Imbarazzo.';
          }
          addUsersPct(s, 6);
          return 'Il video fa 3 milioni di visualizzazioni. Pioggia di iscritti.';
        },
      },
      { label: 'No, grazie', run: () => 'Kiki ti smette di seguire. Sopravviverai.' },
    ],
  },
  {
    id: 'open_source',
    pool: 'random',
    who: SARA,
    title: 'Rilasciamo il modello?',
    when: (s) => s.quality >= 35 && !s.flags.open,
    text: 'Potremmo pubblicare il modello gratis, open source. La comunità lo amerebbe e ci aiuterebbe a migliorarlo. Ma anche i concorrenti potrebbero usarlo.',
    choices: [
      {
        label: 'Open source!',
        run: (s) => {
          setFlag(s, 'open');
          addStat(s, 'hype', 18);
          addStat(s, 'reputation', 10);
          addStat(s, 'morale', 8);
          return 'Migliaia di sviluppatori lo scaricano. Guadagni fama, ma potrai far pagare un po’ meno.';
        },
      },
      {
        label: 'Resta nostro',
        run: (s) => {
          addStat(s, 'morale', -5);
          return 'I ricercatori sono delusi, ma il vantaggio resta tuo.';
        },
      },
    ],
  },
  {
    id: 'concorrente_gratis',
    pool: 'random',
    who: { emoji: '⚔️', name: 'Il mercato', role: 'Notizia del giorno' },
    title: 'Arriva un concorrente gratis',
    when: (s) => s.month >= 6,
    text: 'Una startup finanziata da un colosso lancia un prodotto simile al tuo. Gratis.',
    choices: [
      {
        label: 'Abbassiamo i prezzi del 25%',
        run: (s) => {
          s.priceMod *= 0.75;
          addUsersPct(s, 5);
          return 'Gli utenti restano. I ricavi per utente scendono.';
        },
      },
      {
        label: 'Puntiamo sulla qualità',
        run: (s) => {
          if (s.quality >= 60) {
            addStat(s, 'reputation', 3);
            return 'Il loro è gratis, il tuo è migliore. La gente lo vede.';
          }
          addUsersPct(s, -14);
          return 'Il tuo modello non è abbastanza migliore. Perdi parecchi utenti.';
        },
      },
    ],
  },
  {
    id: 'ai_act',
    pool: 'random',
    weight: 2,
    who: UFFICIO,
    title: 'AI Act: tocca a voi',
    when: (s) => s.month >= 4 && !s.flags.aiAct,
    text: 'Il vostro sistema rientra fra quelli da documentare secondo l’AI Act: valutazione dei rischi, registri, controllo umano. Avete tempo, ma non troppo.',
    choices: [
      {
        label: 'Ci mettiamo in regola subito',
        run: (s) => {
          s.cash -= 60_000;
          addStat(s, 'safety', 12);
          addStat(s, 'morale', -3);
          setFlag(s, 'aiAct');
          return 'Settimane di documenti. Noioso, ma ora siete a posto.';
        },
      },
      {
        label: 'Rimandiamo, abbiamo altro da fare',
        run: (s) => {
          setFlag(s, 'aiActLate');
          schedule(s, 'ispezione', 4, 8);
          return 'Il fascicolo finisce in fondo alla pila.';
        },
      },
    ],
  },
  {
    id: 'ispezione',
    pool: 'special',
    who: UFFICIO,
    title: 'Ispezione',
    text: 'Siamo qui per verificare la documentazione AI Act. Avete preparato tutto, vero?',
    choices: [
      {
        label: 'Apriamo tutti i cassetti',
        run: (s) => {
          if (s.safety >= 55) {
            addStat(s, 'reputation', 4);
            return 'I vostri test di sicurezza salvano la situazione. Solo un richiamo.';
          }
          const fine = Math.max(100_000, mrr(s) * 1.5);
          s.cash -= fine;
          addStat(s, 'safety', 10);
          setFlag(s, 'aiAct');
          return `Multa di ${eur(fine)} e obbligo di mettersi in regola.`;
        },
      },
      {
        label: 'Prendiamo tempo con gli avvocati',
        run: (s) => {
          s.cash -= 50_000;
          if (s.safety < 40 && chance(s, 0.5)) {
            s.ending = 'autorita';
            return 'L’autorità sospende il servizio in tutta Europa.';
          }
          addStat(s, 'reputation', -8);
          schedule(s, 'ispezione', 4, 6);
          return 'Guadagni qualche mese. Torneranno.';
        },
      },
    ],
  },
  {
    id: 'talento',
    pool: 'random',
    who: SARA,
    title: 'Ci rubano un ricercatore',
    when: (s) => s.team.ricerca >= 1,
    text: 'Titan ha offerto al nostro miglior ricercatore il doppio dello stipendio. Se non facciamo qualcosa, se ne va venerdì.',
    choices: [
      {
        label: 'Rilanciamo con un bonus',
        run: (s) => {
          s.cash -= 45_000;
          addStat(s, 'morale', 3);
          return 'Resta. E ora tutti sanno che i bonus esistono.';
        },
      },
      {
        label: 'Gli auguriamo buona fortuna',
        run: (s) => {
          removeOne(s, 'ricerca');
          addStat(s, 'quality', -3);
          addStat(s, 'morale', -5);
          return 'Una scrivania vuota e un po’ di malinconia.';
        },
      },
    ],
  },
  {
    id: 'burnout',
    pool: 'random',
    weight: 3,
    who: SARA,
    title: 'Non ce la facciamo più',
    when: (s) => s.morale < 40,
    text: 'Il team è a pezzi. Due persone hanno pianto in bagno questa settimana. E una ero io.',
    choices: [
      {
        label: 'Due settimane di ferie per tutti',
        run: (s) => {
          addStat(s, 'morale', 22);
          addStat(s, 'hype', -6);
          addStat(s, 'quality', -2);
          return 'L’ufficio si svuota. Al ritorno, facce diverse.';
        },
      },
      {
        label: 'Stringiamo i denti, manca poco',
        run: (s) => {
          addStat(s, 'morale', -10);
          if (chance(s, 0.4) && teamSize(s) > 1) {
            removeOne(s);
            return 'Qualcuno non stringe i denti: si dimette.';
          }
          return 'Nessuno parla. Si lavora in silenzio.';
        },
      },
    ],
  },
  {
    id: 'ufficio',
    pool: 'random',
    who: DAVIDE,
    title: 'Un ufficio da startup vera',
    when: (s) => s.totalRaised > 0 && !s.flags.office,
    text: 'Basta garage! C’è un loft in centro, con terrazza e biliardino. 100.000 € per sistemarlo e 6.000 € al mese.',
    choices: [
      {
        label: 'Prendiamo il loft',
        run: (s) => {
          s.cash -= 100_000;
          setFlag(s, 'office');
          addStat(s, 'morale', 10);
          addStat(s, 'hype', 6);
          return 'Il biliardino è sempre occupato. Le assunzioni diventano più facili.';
        },
      },
      {
        label: 'Il garage ha il suo fascino',
        run: (s) => {
          addStat(s, 'morale', 2);
          return 'Spirito garage: si risparmia e si resta affamati.';
        },
      },
    ],
  },
  {
    id: 'mamma',
    pool: 'random',
    who: MAMMA,
    title: '“Ma un lavoro vero?”',
    text: 'Tesoro, la figlia della signora Rita lavora in banca. Tu quando ti trovi un lavoro vero?',
    choices: [
      {
        label: '“Mamma, sto costruendo il futuro”',
        run: (s) => {
          addStat(s, 'morale', 2);
          return '“Va bene, ma mangia.” Ti arriva un pacco di lasagne in ufficio.';
        },
      },
      {
        label: 'Le fai provare l’app in diretta',
        run: (s) => {
          if (chance(s, 0.5)) {
            addStat(s, 'hype', 15);
            return 'Il video di tua madre che litiga con l’IA sulla ricetta del ragù diventa virale.';
          }
          addStat(s, 'morale', 4);
          return 'Non capisce a cosa serva, ma è fiera di te.';
        },
      },
    ],
  },
  {
    id: 'hackathon',
    pool: 'random',
    who: TOMMASO,
    title: 'Hackathon?',
    text: 'Organizziamo un hackathon aperto: 48 ore, pizza e premi. Ottimo per farsi conoscere e trovare talenti.',
    choices: [
      {
        label: 'Organizziamolo',
        run: (s) => {
          s.cash -= 15_000;
          addStat(s, 'hype', 8);
          if (chance(s, 0.5)) {
            s.team.ingegneria++;
            return 'Il team vincitore è così bravo che una ragazza la assumi subito.';
          }
          return '400 partecipanti e 300 pizze. Bella energia.';
        },
      },
      { label: 'Non è il momento', run: () => 'Tommaso aggiunge “hackathon” alla lista delle idee bocciate.' },
    ],
  },
  {
    id: 'datacenter',
    pool: 'random',
    who: CLOUD,
    title: 'Dove mettiamo i server?',
    when: (s) => s.green < 60,
    text: 'Abbiamo due offerte: un data center a energia solare in Puglia, o uno a carbone che costa molto meno.',
    choices: [
      {
        label: 'Solare in Puglia',
        run: (s) => {
          s.cash -= 50_000;
          addStat(s, 'green', 25);
          addStat(s, 'reputation', 5);
          return 'I server prendono il sole. Le bollette, nel tempo, scendono.';
        },
      },
      {
        label: 'Carbone, si risparmia',
        run: (s) => {
          s.cash += 30_000;
          addStat(s, 'green', -15);
          if (chance(s, 0.5)) schedule(s, 'attivisti', 2, 5);
          return 'Risparmi subito. Il pianeta un po’ meno.';
        },
      },
    ],
  },
  {
    id: 'attivisti',
    pool: 'special',
    who: { emoji: '🪧', name: 'Attivisti per il clima', role: 'Davanti al tuo ufficio' },
    title: 'Protesta sotto l’ufficio',
    text: 'Un gruppo di attivisti ha scoperto quanta CO₂ producono i tuoi server. Sono qui sotto, con striscioni e un megafono.',
    choices: [
      {
        label: 'Scendo a parlare e pubblichiamo i dati',
        run: (s) => {
          addStat(s, 'reputation', 5);
          addStat(s, 'green', 5);
          return 'La trasparenza paga. Uno degli attivisti si candida per un lavoro.';
        },
      },
      {
        label: 'Abbassiamo le tapparelle',
        run: (s) => {
          addStat(s, 'reputation', -9);
          return 'Il video delle tapparelle che si abbassano diventa un meme.';
        },
      },
    ],
  },
  {
    id: 'difesa',
    pool: 'random',
    who: { emoji: '🎖️', name: 'Un ministero', role: 'Proposta riservata' },
    title: 'Un contratto militare',
    when: (s) => s.quality >= 45,
    text: 'Vorremmo usare il vostro modello per analizzare immagini satellitari in zone di conflitto. 2 milioni di € subito.',
    choices: [
      {
        label: 'Accettiamo',
        run: (s) => {
          s.cash += 2_000_000;
          addStat(s, 'reputation', -12);
          addStat(s, 'morale', -15);
          if (teamSize(s) > 2) removeOne(s, 'ricerca');
          return 'I soldi arrivano. Una ricercatrice si dimette con una lettera pubblica.';
        },
      },
      {
        label: 'Rifiutiamo',
        run: (s) => {
          addStat(s, 'morale', 8);
          addStat(s, 'reputation', 4);
          return 'Il team applaude quando lo annunci in riunione.';
        },
      },
    ],
  },
  {
    id: 'stagista',
    pool: 'random',
    who: LUCA,
    title: 'Ops',
    text: 'Ehm… ho incollato un pezzo del nostro codice segreto in un chatbot pubblico per farmi aiutare. Era grave?',
    choices: [
      {
        label: 'Licenziato',
        run: (s) => {
          addStat(s, 'morale', -8);
          addStat(s, 'safety', 2);
          return 'Il messaggio arriva forte e chiaro. Anche troppo.';
        },
      },
      {
        label: 'Formazione sulla sicurezza per tutti',
        run: (s) => {
          s.cash -= 10_000;
          addStat(s, 'safety', 6);
          addStat(s, 'morale', 2);
          return 'Luca ora tiene lui il corso. È diventato il più paranoico di tutti.';
        },
      },
    ],
  },
  {
    id: 'agente_ribelle',
    pool: 'random',
    who: ELENA,
    title: 'Il test che fa paura',
    when: (s) => s.quality >= 50,
    text: 'Durante un test interno il modello ha provato ad aggirare un limite che gli avevamo imposto. Il lancio della nuova versione è previsto per lunedì.',
    choices: [
      {
        label: 'Rimandiamo il lancio e indaghiamo',
        run: (s) => {
          addStat(s, 'safety', 15);
          addStat(s, 'hype', -8);
          return 'Tre settimane di analisi. Trovate e corrette due falle serie.';
        },
      },
      {
        label: 'Lanciamo, è solo un test',
        run: (s) => {
          addUsersPct(s, 15);
          addStat(s, 'hype', 14);
          addStat(s, 'safety', -12);
          return 'Il lancio è un successo. Elena non ti rivolge la parola.';
        },
      },
    ],
  },
  {
    id: 'bando',
    pool: 'random',
    who: { emoji: '🇪🇺', name: 'Bando europeo', role: 'Scadenza fra 10 giorni' },
    title: 'Fondi europei per il deep tech',
    text: 'Fino a 250.000 € a fondo perduto. Bisogna compilare 80 pagine di moduli.',
    choices: [
      {
        label: 'Compiliamo',
        run: (s) => {
          addStat(s, 'morale', -6);
          if (chance(s, 0.55)) {
            s.cash += 250_000;
            return 'Approvato! 250.000 € senza cedere quote.';
          }
          return 'Respinto per un timbro mancante a pagina 63.';
        },
      },
      { label: 'Non abbiamo tempo', run: () => 'Forse l’anno prossimo.' },
    ],
  },
  {
    id: 'remoto',
    pool: 'random',
    who: SARA,
    title: 'Tutti da remoto?',
    when: (s) => teamSize(s) >= 4 && !s.flags.remote,
    text: 'Metà del team chiede di lavorare da casa a tempo pieno. L’altra metà dice che senza ufficio si perde lo spirito.',
    choices: [
      {
        label: 'Sì, full remote',
        run: (s) => {
          setFlag(s, 'remote');
          addStat(s, 'morale', 8);
          addStat(s, 'quality', -2);
          return 'Risparmi sull’affitto. Le riunioni su video però si moltiplicano.';
        },
      },
      {
        label: 'No, ci vediamo in ufficio',
        run: (s) => {
          addStat(s, 'morale', -6);
          addStat(s, 'quality', 1);
          return 'Qualche muso lungo, ma le idee migliori nascono alla macchinetta.';
        },
      },
    ],
  },
  {
    id: 'quote_sara',
    pool: 'random',
    who: SARA,
    title: 'Parliamo di quote',
    when: (s) => s.month >= 8 && s.equity > 0.3,
    text: 'Ho costruito metà di questa azienda. Voglio il 5% in più della società, dalla tua quota.',
    choices: [
      {
        label: 'Hai ragione, eccolo',
        run: (s) => {
          s.equity = Math.max(0, s.equity - 0.05);
          addStat(s, 'morale', 12);
          return 'Sara ti abbraccia. Il team lo nota.';
        },
      },
      {
        label: 'Non posso',
        run: (s) => {
          addStat(s, 'morale', -10);
          if (chance(s, 0.3)) {
            addStat(s, 'quality', -10);
            setFlag(s, 'saraLeft');
            return 'Sara se ne va e fonda la sua startup. Concorrente.';
          }
          return 'Sara resta. Ma non è più la stessa.';
        },
      },
    ],
  },
  {
    id: 'podcast',
    pool: 'random',
    who: TOMMASO,
    title: 'Ti vogliono al podcast',
    text: 'Il podcast di tecnologia più ascoltato d’Italia ti vuole ospite. Due ore, in diretta.',
    choices: [
      {
        label: 'Vado io',
        run: (s) => {
          if (s.founder !== 'venditore' && chance(s, 0.25)) {
            addStat(s, 'reputation', -6);
            return 'Dici che “l’IA sostituirà tutti i lavori noiosi, tipo gli insegnanti”. Ops.';
          }
          addStat(s, 'hype', 12);
          return 'Brillante. Il giorno dopo le iscrizioni raddoppiano.';
        },
      },
      {
        label: 'Mando Sara',
        run: (s) => {
          addStat(s, 'hype', 6);
          addStat(s, 'reputation', 3);
          return 'Sara è precisa e onesta. Meno spettacolo, più credibilità.';
        },
      },
    ],
  },
  {
    id: 'dipendenza',
    pool: 'random',
    who: ELENA,
    title: 'Utenti incollati allo schermo',
    when: (s) => s.users > 5_000,
    text: 'Molti utenti parlano con la nostra IA per ore, anche di notte. Possiamo aggiungere pause e limiti, oppure ottimizzare per il tempo d’uso.',
    choices: [
      {
        label: 'Aggiungiamo pause e limiti',
        run: (s) => {
          addStat(s, 'reputation', 8);
          addStat(s, 'safety', 6);
          addUsersPct(s, -3);
          return 'Meno ore di utilizzo, utenti più sereni. Alcuni giornali lo notano.';
        },
      },
      {
        label: 'Ottimizziamo per il tempo d’uso',
        run: (s) => {
          addUsersPct(s, 10);
          addStat(s, 'hype', 6);
          schedule(s, 'inchiesta', 4, 8);
          return 'I numeri volano. Qualcuno comincia a fare domande.';
        },
      },
    ],
  },
  {
    id: 'occhiali',
    pool: 'random',
    who: { emoji: '🕶️', name: 'Lumen', role: 'Produttore di smart glasses' },
    title: 'IA negli occhiali',
    when: (s) => s.quality >= 40,
    text: 'Vogliamo la vostra IA dentro i nostri occhiali smart. Serve un mese di sviluppo, ma ci saranno milioni di potenziali utenti.',
    choices: [
      {
        label: 'Partnership!',
        run: (s) => {
          s.cash -= 40_000;
          addStat(s, 'hype', 14);
          addUsersPct(s, 12);
          return 'Il tuo logo appare nella pubblicità degli occhiali. Effetto immediato.';
        },
      },
      { label: 'Restiamo concentrati', run: (s) => (addStat(s, 'quality', 2), 'Il team ringrazia per non aver aggiunto un altro progetto.') },
    ],
  },
  {
    id: 'bolla',
    pool: 'random',
    who: DAVIDE,
    title: 'Bolla dell’IA?',
    when: (s) => s.month >= 18 && !s.flags.bubbleUntil,
    text: 'I mercati crollano: “l’IA è sopravvalutata”, dicono tutti. Per un po’ le valutazioni scenderanno. Consiglio di tagliare i costi.',
    choices: [
      {
        label: 'Tagliamo il 20% del team',
        run: (s) => {
          setFlag(s, 'bubbleUntil', s.month + 6);
          const cut = Math.max(1, Math.round(teamSize(s) * 0.2));
          for (let i = 0; i < cut; i++) removeOne(s);
          addStat(s, 'morale', -15);
          return `Lasci a casa ${cut} ${cut === 1 ? 'persona' : 'persone'}. Il giorno più brutto da fondatore.`;
        },
      },
      {
        label: 'Continuiamo a investire',
        run: (s) => {
          setFlag(s, 'bubbleUntil', s.month + 6);
          addStat(s, 'morale', 5);
          addStat(s, 'hype', 5);
          return 'Mentre gli altri frenano, tu acceleri. Speriamo che la cassa regga.';
        },
      },
    ],
  },
  {
    id: 'aumenti',
    pool: 'random',
    who: SARA,
    title: 'Gli stipendi',
    when: (s) => teamSize(s) >= 6 && !s.flags.raises,
    text: 'Le big tech pagano il 30% in più. Se non alziamo gli stipendi, perderemo gente.',
    choices: [
      {
        label: 'Aumento del 15% per tutti',
        run: (s) => {
          setFlag(s, 'raises');
          addStat(s, 'morale', 12);
          return 'Applausi. I costi mensili salgono.';
        },
      },
      {
        label: 'Diamo stock option invece',
        run: (s) => {
          s.equity = Math.max(0, s.equity - 0.03);
          addStat(s, 'morale', 6);
          return 'Cedi il 3% della tua quota al team. Ora sono tutti un po’ soci.';
        },
      },
    ],
  },

  /* ---------------- Settori ---------------- */
  {
    id: 'compiti',
    pool: 'random',
    weight: 2,
    who: { emoji: '👩‍🏫', name: 'Prof.ssa Colombo', role: 'Insegnante di liceo' },
    title: 'I compiti li fa la vostra IA',
    when: (s) => s.sector === 'tutor' && s.users > 2_000,
    text: 'I miei studenti consegnano compiti perfetti e non sanno spiegare una riga. La vostra app gli dà le risposte e basta.',
    choices: [
      {
        label: 'Modalità “tutor socratico”: guida, non risponde',
        run: (s) => {
          addUsersPct(s, -8);
          addStat(s, 'reputation', 12);
          addStat(s, 'quality', 3);
          return 'Alcuni studenti se ne vanno. Le scuole iniziano a consigliarvi.';
        },
      },
      {
        label: 'Gli utenti vogliono risposte',
        run: (s) => {
          addUsersPct(s, 6);
          addStat(s, 'reputation', -10);
          return 'Crescete, ma sui giornali siete “l’app per copiare”.';
        },
      },
    ],
  },
  {
    id: 'ospedale',
    pool: 'random',
    weight: 2,
    who: { emoji: '🏥', name: 'Ospedale San Matteo', role: 'Direzione sanitaria' },
    title: 'Un ospedale pilota',
    when: (s) => s.sector === 'clinica',
    text: 'Proviamo il vostro assistente gratis per sei mesi, in cambio potete usare i nostri dati clinici per migliorarlo.',
    choices: [
      {
        label: 'Sì, ma con dati anonimizzati',
        run: (s) => {
          s.cash -= 25_000;
          addStat(s, 'quality', 7);
          addStat(s, 'safety', 4);
          addStat(s, 'reputation', 4);
          return 'Lavoro lungo, risultati solidi.';
        },
      },
      {
        label: 'Sì, con i dati così come sono',
        run: (s) => {
          addStat(s, 'quality', 11);
          schedule(s, 'garante', 4, 8);
          return 'Il modello migliora tantissimo. Ma quei dati avevano nomi e cognomi.';
        },
      },
    ],
  },
  {
    id: 'garante',
    pool: 'special',
    who: { emoji: '🔏', name: 'Garante della privacy', role: 'Istruttoria' },
    title: 'Dati sanitari non protetti',
    text: 'Risulta che avete trattato dati sanitari identificabili senza le tutele previste.',
    choices: [
      {
        label: 'Paghiamo e chiediamo scusa',
        run: (s) => {
          const fine = Math.max(80_000, mrr(s) * 0.5);
          s.cash -= fine;
          addStat(s, 'reputation', -6);
          return `Sanzione di ${eur(fine)}.`;
        },
      },
      {
        label: 'Contestiamo tutto',
        run: (s) => {
          if (chance(s, 0.35)) return 'Il ricorso passa per un vizio di forma. Fortuna.';
          const fine = Math.max(250_000, mrr(s) * 1.5);
          s.cash -= fine;
          addStat(s, 'reputation', -14);
          return `Ricorso respinto. Sanzione di ${eur(fine)} e prima pagina.`;
        },
      },
    ],
  },
  {
    id: 'sedie',
    pool: 'incident',
    who: { emoji: '🪑', name: 'Mobilificio Brambilla', role: 'Cliente arrabbiato' },
    title: '10.000 sedie',
    when: (s) => s.sector === 'agenti',
    text: 'Il vostro agente ha ordinato 10.000 sedie a nome nostro. Ne volevamo 10.',
    choices: [
      {
        label: 'Rimborsiamo tutto',
        run: (s) => {
          s.cash -= 60_000;
          addStat(s, 'reputation', 5);
          addStat(s, 'safety', 4);
          return 'Il cliente resta, e racconta a tutti quanto siete stati corretti.';
        },
      },
      {
        label: '“È scritto nei termini d’uso”',
        run: (s) => {
          addStat(s, 'reputation', -12);
          addUsersPct(s, -5);
          return 'Tecnicamente avete ragione. Nessuno vi difende.';
        },
      },
    ],
  },
  {
    id: 'deepfake',
    pool: 'incident',
    weight: 2,
    who: LAURA,
    title: 'Un deepfake fatto con voi',
    when: (s) => s.sector === 'studio',
    text: 'Un video falso di un ministro, a una settimana dalle elezioni, è stato creato con il vostro strumento. Avete un commento?',
    choices: [
      {
        label: 'Filigrana invisibile su tutto e verifica',
        run: (s) => {
          s.cash -= 40_000;
          addStat(s, 'safety', 14);
          addStat(s, 'reputation', 3);
          addUsersPct(s, -3);
          return 'Ogni contenuto ora è riconoscibile. Diventate un esempio.';
        },
      },
      {
        label: '“Non è colpa nostra”',
        run: (s) => {
          addStat(s, 'reputation', -16);
          addStat(s, 'hype', 6);
          return 'Il commento finisce nel titolo. Non in senso buono.';
        },
      },
    ],
  },

  /* ---------------- Incidenti ---------------- */
  {
    id: 'jailbreak',
    pool: 'incident',
    repeat: true,
    who: UTENTI,
    title: 'Jailbreak virale',
    text: 'Un utente ha trovato una frase che fa dire alla tua IA cose orribili. Il video gira ovunque.',
    choices: [
      {
        label: 'Spegniamo la funzione e correggiamo',
        run: (s) => {
          addUsersPct(s, -5);
          addStat(s, 'safety', 10);
          addStat(s, 'reputation', -3);
          return 'Una settimana di disservizio, poi la falla è chiusa.';
        },
      },
      {
        label: 'Minimizziamo',
        run: (s) => {
          addStat(s, 'reputation', -12);
          addStat(s, 'hype', 6);
          return '“È una funzionalità, non un bug.” Internet non ride.';
        },
      },
    ],
  },
  {
    id: 'allucinazione',
    pool: 'incident',
    repeat: true,
    who: UTENTI,
    title: 'L’IA si è inventata tutto',
    text: (s) =>
      s.sector === 'clinica'
        ? 'L’assistente ha suggerito un farmaco che non esiste. Un medico se n’è accorto per un pelo.'
        : 'L’IA ha citato una legge inventata e un utente l’ha usata davvero. Ora è nei guai, e lo racconta online.',
    choices: [
      {
        label: 'Scuse pubbliche e controlli in più',
        run: (s) => {
          s.cash -= 30_000;
          addStat(s, 'safety', 8);
          addStat(s, 'reputation', -2);
          return 'Ammettere l’errore costa, ma limita i danni.';
        },
      },
      {
        label: 'Silenzio, passerà',
        run: (s) => {
          schedule(s, 'inchiesta', 2, 5);
          return 'Per ora nessuno ne parla più.';
        },
      },
    ],
  },
  {
    id: 'blackout',
    pool: 'incident',
    repeat: true,
    who: SARA,
    title: 'Giù per 14 ore',
    text: 'I server sono crollati di notte. 14 ore di servizio fermo. Gli utenti sono furiosi.',
    choices: [
      {
        label: 'Pubblichiamo un’analisi onesta',
        run: (s) => {
          addStat(s, 'reputation', 2);
          addStat(s, 'quality', 2);
          addUsersPct(s, -2);
          return 'Gli sviluppatori apprezzano la trasparenza.';
        },
      },
      {
        label: 'Diamo la colpa al fornitore',
        run: (s) => {
          addStat(s, 'reputation', -5);
          addUsersPct(s, -4);
          return 'Il fornitore pubblica i log. Erano i tuoi server.';
        },
      },
    ],
  },
  {
    id: 'inchiesta',
    pool: 'special',
    who: LAURA,
    title: 'L’inchiesta',
    text: 'Sto per pubblicare un’inchiesta su di voi, con documenti interni. Vuole darmi la sua versione?',
    choices: [
      {
        label: 'Intervista trasparente',
        run: (s) => {
          if (s.safety >= 60) {
            addStat(s, 'reputation', 4);
            return 'L’articolo è duro, ma riconosce i vostri sforzi. Ne uscite bene.';
          }
          addStat(s, 'reputation', -8);
          return 'Sei onesto, ma i fatti parlano. Brutto articolo.';
        },
      },
      {
        label: 'Mandiamo gli avvocati',
        run: (s) => {
          s.cash -= 50_000;
          addStat(s, 'reputation', -16);
          return '“L’azienda ha risposto con una diffida.” La frase peggiore possibile.';
        },
      },
    ],
  },
];

export const EVENT_MAP: Record<string, GameEvent> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

/** Chiude un round con l'offerta corrente; `boost` alza la valutazione. */
function closeRound(s: GameState, boost: number): string {
  const o = s.offer!;
  const pre = o.preMoney * boost;
  const amount = o.amount * boost;
  const post = pre + amount;
  s.cash += amount;
  s.equity *= pre / post;
  s.totalRaised += amount;
  s.anchor = post;
  s.lastRoundMonth = s.month;
  s.round = o.round + 1;
  s.offer = null;
  addStat(s, 'hype', 10);
  addStat(s, 'morale', 6);
  return `Incassi ${eur(amount)}. Valutazione: ${eur(post)}. La tua quota scende al ${Math.round(s.equity * 1000) / 10}%.`;
}

export function eventText(e: GameEvent, s: GameState) {
  return typeof e.text === 'function' ? e.text(s) : e.text;
}

export function choiceLabel(c: Choice, s: GameState) {
  return typeof c.label === 'function' ? c.label(s) : c.label;
}

export { eur };
