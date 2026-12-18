// Il giudizio finale: mette insieme credenziali e metadati in un risultato
// onesto. Nessun controllo automatico è infallibile, e lo diciamo sempre.
import type { C2paResult } from './c2pa';
import type { MetaResult } from './meta';
import { isAi, SOURCE_LABEL, type SourceKind } from './sources';

export type Tone = 'red' | 'ai' | 'green' | 'amber' | 'grey';

export interface Verdict {
  tone: Tone;
  emoji: string;
  title: string;
  summary: string;
  points: string[];
}

/** Azioni che non cambiano il contenuto dell'immagine. */
const NEUTRAL = new Set([
  'c2pa.created',
  'c2pa.opened',
  'c2pa.published',
  'c2pa.converted',
  'c2pa.transcoded',
  'c2pa.repackaged',
  'c2pa.edited.metadata',
  'c2pa.resized',
  'c2pa.orientation',
  'c2pa.watermarked',
]);

function who(c: C2paResult) {
  const name = c.signer ?? c.generator;
  return name ? ` da ${name}` : '';
}

function trustNote(c: C2paResult): string {
  if (c.trusted) return `Il certificato di ${c.signer ?? 'chi ha firmato'} è emesso da un’autorità riconosciuta.`;
  if (!c.trustChecked) return 'Non è stato possibile scaricare l’elenco delle autorità riconosciute (sei offline?): la firma è integra, ma non possiamo confermare chi l’ha emessa.';
  return `Il certificato di ${c.signer ?? 'chi ha firmato'} non risulta tra quelli riconosciuti: la firma è integra, ma il nome di chi firma potrebbe non essere verificato.`;
}

export function judge(c: C2paResult, m: MetaResult): Verdict {
  const points: string[] = [];
  const allSources: SourceKind[] = [...c.sources, ...m.sources.filter((s) => !c.sources.includes(s))];
  const aiSource = allSources.find(isAi);

  if (c.found && c.tampered) {
    return {
      tone: 'red',
      emoji: '⛔',
      title: 'Modificata dopo la firma',
      summary:
        'Il file contiene un certificato di origine (Content Credentials), ma l’immagine è stata cambiata dopo che è stato firmato. Quello che il certificato racconta non vale più per questa immagine.',
      points: [
        'È il segnale più serio che Vero possa trovare: qualcuno ha modificato il file senza aggiornare la firma.',
        'Cerca la versione originale con la ricerca inversa qui sotto.',
      ],
    };
  }

  if (c.found && aiSource && c.sources.some(isAi)) {
    points.push(`Il certificato dice: “${SOURCE_LABEL[aiSource]}”.`);
    if (c.generator) points.push(`Programma indicato: ${c.generator}.`);
    points.push(trustNote(c));
    return {
      tone: 'ai',
      emoji: '🤖',
      title: aiSource === 'ai' ? 'Creata con l’IA (dichiarato)' : 'Modificata con l’IA (dichiarato)',
      summary: `L’immagine ha un certificato di origine firmato${who(c)} che dichiara l’uso dell’intelligenza artificiale.`,
      points,
    };
  }

  const strongAi = m.aiHints.filter((h) => h.strong);
  if (strongAi.length > 0) {
    points.push(...strongAi.map((h) => h.label + '.'));
    if (m.prompt) points.push('Nel file c’è anche il testo (prompt) usato per generarla.');
    points.push('I metadati non sono firmati: è un indizio forte, ma tecnicamente si può aggiungere o togliere.');
    return {
      tone: 'ai',
      emoji: '🤖',
      title: aiSource === 'ai-edit' ? 'Modificata con l’IA, secondo i metadati' : 'Creata con l’IA, secondo i metadati',
      summary: 'Nei dati nascosti del file c’è scritto che l’immagine viene da un programma di intelligenza artificiale.',
      points,
    };
  }

  if (c.found) {
    const edits = c.actions.filter((a) => !NEUTRAL.has(a.code));
    const captured = allSources.includes('camera');
    if (edits.length > 0) points.push(`Modifiche registrate: ${[...new Set(edits.map((a) => a.label.toLowerCase()))].join(', ')}.`);
    if (c.ingredients.length > 0) points.push(`Costruita a partire da ${c.ingredients.length === 1 ? 'un’altra immagine' : `${c.ingredients.length} immagini`}.`);
    points.push(trustNote(c));
    if (edits.length === 0 && captured) {
      return {
        tone: 'green',
        emoji: '✅',
        title: 'Foto con certificato di origine',
        summary: `Il file ha un certificato firmato${who(c)} che dice che è stata scattata da una fotocamera e non è stata ritoccata.`,
        points,
      };
    }
    return {
      tone: 'amber',
      emoji: '✏️',
      title: edits.length > 0 ? 'Ha un certificato: è stata modificata' : 'Ha un certificato di origine',
      summary: `Il file ha un certificato firmato${who(c)} che racconta come è stata creata${edits.length > 0 ? ' e quali modifiche ha subito' : ''}. Leggi la storia qui sotto.`,
      points,
    };
  }

  if (m.aiHints.length > 0) {
    return {
      tone: 'amber',
      emoji: '🔎',
      title: 'Qualche indizio di IA',
      summary: 'Nei metadati compare il nome di un programma di intelligenza artificiale. Non è una prova, ma vale la pena controllare meglio.',
      points: [...m.aiHints.map((h) => h.label + '.'), 'Fai la ricerca inversa e guarda con attenzione i dettagli (mani, testi, ombre).'],
    };
  }

  if (c.unreadable) points.push('Il file sembra avere un certificato di origine che però non si riesce a leggere.');
  if (m.editHints.length > 0) points.push(...m.editHints.map((h) => h.label + '.'));
  for (const h of m.originHints) points.push(h.label);

  if (m.camera) {
    points.push(`I metadati indicano una fotocamera: ${m.camera}. Sono un buon segno, ma si possono falsificare facilmente.`);
    return {
      tone: 'grey',
      emoji: '📷',
      title: 'Sembra una foto, ma nessuna prova certa',
      summary: 'Non c’è un certificato di origine. I dati nascosti parlano di una fotocamera, ma non sono firmati.',
      points,
    };
  }

  points.push('WhatsApp, Instagram, Facebook, Telegram e X cancellano quasi sempre questi dati: è normale non trovare nulla.');
  return {
    tone: 'grey',
    emoji: '❔',
    title: 'Nessuna prova trovata',
    summary: 'Il file non contiene né un certificato di origine né metadati utili. Questo non vuol dire che sia falsa, e nemmeno che sia vera.',
    points,
  };
}
