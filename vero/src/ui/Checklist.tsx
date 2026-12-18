import { useState } from 'react';

const ITEMS: { id: string; q: string; tip: string }[] = [
  { id: 'hands', q: 'Mani e dita', tip: 'Dita in più o fuse, unghie strane, mani che si confondono con gli oggetti.' },
  { id: 'text', q: 'Scritte e insegne', tip: 'Lettere deformate, parole senza senso, loghi quasi giusti.' },
  { id: 'light', q: 'Luci, ombre e riflessi', tip: 'Ombre in direzioni diverse, riflessi negli occhi o negli specchi che non tornano.' },
  { id: 'face', q: 'Volti, denti, orecchie, occhiali', tip: 'Denti tutti uguali, orecchini diversi, montature che si interrompono.' },
  { id: 'skin', q: 'Pelle e capelli', tip: 'Pelle liscissima “da plastica”, capelli che si sciolgono nello sfondo.' },
  { id: 'bg', q: 'Sfondo', tip: 'Persone o oggetti deformati dietro, linee dritte che si piegano, ripetizioni.' },
  { id: 'too', q: 'Troppo perfetta o troppo emozionante', tip: 'Le immagini fatte per indignare o commuovere sono quelle da controllare di più.' },
  { id: 'source', q: 'Chi l’ha pubblicata per primo?', tip: 'Fonte sconosciuta, account nuovo, nessun giornale ne parla.' },
];

export default function Checklist() {
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const n = Object.values(marked).filter(Boolean).length;
  return (
    <div className="checklist">
      <p className="muted">Ingrandisci la foto e tocca le cose che ti sembrano strane. Le immagini dell’IA migliorano ogni mese: se non trovi nulla, non vuol dire che sia vera.</p>
      <ul>
        {ITEMS.map((it) => (
          <li key={it.id}>
            <button className={marked[it.id] ? 'mark on' : 'mark'} aria-pressed={!!marked[it.id]} onClick={() => setMarked((m) => ({ ...m, [it.id]: !m[it.id] }))}>
              <span className="box" aria-hidden>
                {marked[it.id] ? '!' : ''}
              </span>
              <span>
                <b>{it.q}</b>
                <small>{it.tip}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className={`tally ${n >= 2 ? 'hot' : ''}`}>
        {n === 0
          ? 'Nessuna stranezza segnata.'
          : n === 1
            ? '1 cosa strana: guarda meglio e fai la ricerca inversa.'
            : `${n} cose strane: tratta questa immagine come sospetta finché non trovi una fonte affidabile.`}
      </p>
    </div>
  );
}
