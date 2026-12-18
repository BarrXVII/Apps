// Dado delle sfide: tira i dadi e ottieni una piccola sfida. Se la accetti diventa una cosa da fare di oggi.
import { useState } from 'react';
import { saveTask } from '../lib/store';
import { DIFFICULTY, CAPSULE_INFO } from '../lib/rewards';
import type { Difficulty } from '../lib/types';
import { confetti, play } from '../lib/feel';
import { today } from '../lib/dates';

const CHALLENGES: [string, string, Difficulty, string][] = [
  ['🧹', 'Riordina la scrivania', 'easy', 'casa'],
  ['🪴', 'Innaffia le piante', 'easy', 'casa'],
  ['💌', 'Scrivi un messaggio carino a qualcuno', 'easy', 'persone'],
  ['🧺', 'Piega il bucato', 'easy', 'casa'],
  ['🚶', 'Fai una passeggiata di 15 minuti', 'easy', 'salute'],
  ['🦷', 'Usa il filo interdentale', 'easy', 'salute'],
  ['📵', 'Un’ora senza social', 'medium', 'io'],
  ['🗑️', 'Butta 5 cose che non usi più', 'medium', 'casa'],
  ['🏋️', '20 squat e 10 piegamenti', 'medium', 'salute'],
  ['📞', 'Chiama un amico che non senti da tanto', 'medium', 'persone'],
  ['📚', 'Leggi 20 pagine', 'medium', 'studio'],
  ['🍳', 'Cucina qualcosa di nuovo', 'medium', 'casa'],
  ['🧾', 'Controlla gli abbonamenti che paghi', 'medium', 'commissioni'],
  ['🧘', '10 minuti di stretching', 'easy', 'salute'],
  ['✍️', 'Scrivi 3 cose per cui sei grato', 'easy', 'io'],
  ['📧', 'Svuota la casella email', 'hard', 'lavoro'],
  ['🧼', 'Pulisci a fondo il bagno', 'hard', 'casa'],
  ['🏃', 'Corri o pedala per 30 minuti', 'hard', 'salute'],
  ['🗂️', 'Metti in ordine i documenti', 'hard', 'commissioni'],
  ['🧠', 'Studia un argomento nuovo per un’ora', 'hard', 'studio'],
  ['🚫', 'Una giornata senza spese extra', 'hard', 'io'],
  ['🛏️', 'Vai a letto prima delle 23', 'medium', 'salute'],
  ['💧', 'Bevi 8 bicchieri d’acqua', 'medium', 'salute'],
  ['🎨', 'Dedica 30 minuti a un hobby', 'easy', 'io'],
  ['🏔️', 'Fai una gita o un’escursione', 'epic', 'io'],
  ['🧳', 'Sistema l’armadio cambiando stagione', 'epic', 'casa'],
  ['📖', 'Finisci un libro iniziato', 'epic', 'studio'],
  ['🤝', 'Fai un favore a un vicino', 'medium', 'persone'],
];

const FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export default function Dice() {
  const [roll, setRoll] = useState<[number, number] | null>(null);
  const [rolling, setRolling] = useState(false);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [idx, setIdx] = useState(-1);
  const c = idx >= 0 ? CHALLENGES[idx] : null;

  const throwDice = () => {
    setRolling(true);
    let n = 0;
    const t = setInterval(() => {
      setRoll([Math.floor(Math.random() * 6), Math.floor(Math.random() * 6)]);
      play('tick');
      if (++n > 9) {
        clearInterval(t);
        setIdx((old) => {
          let k = Math.floor(Math.random() * CHALLENGES.length);
          if (k === old) k = (k + 1) % CHALLENGES.length;
          return k;
        });
        setRolling(false);
        play('reveal');
      }
    }, 80);
  };

  return (
    <div className="stage">
      <p className="muted" style={{ textAlign: 'center' }}>Tira i dadi: esce una piccola sfida. Se la accetti, la trovi tra le cose da fare di oggi.</p>
      <div className={`dice ${rolling ? 'rolling' : ''}`}>
        <span>{roll ? FACES[roll[0]] : '🎲'}</span>
        <span>{roll ? FACES[roll[1]] : '🎲'}</span>
      </div>
      {c && !rolling ? (
        <div className="card col" style={{ width: '100%', alignItems: 'center', textAlign: 'center' }}>
          <div style={{ fontSize: '3rem' }}>{c[0]}</div>
          <h2>{c[1]}</h2>
          <span className="diff" style={{ background: DIFFICULTY[c[2]].color }}>{DIFFICULTY[c[2]].label} · {CAPSULE_INFO[DIFFICULTY[c[2]].capsule].emoji}</span>
          <div className="row" style={{ width: '100%' }}>
            <button className="btn grow" onClick={throwDice}>Ritira 🎲</button>
            <button className="btn primary grow" disabled={accepted.includes(c[1])} onClick={() => {
              saveTask({ title: c[1], emoji: c[0], difficulty: c[2], category: c[3], repeat: { kind: 'none' }, due: today() });
              setAccepted((a) => [...a, c[1]]);
              play('success');
              confetti({ count: 60 });
            }}>{accepted.includes(c[1]) ? 'Accettata ✓' : 'Accetto!'}</button>
          </div>
        </div>
      ) : (
        <button className="btn primary" disabled={rolling} onClick={throwDice}>{rolling ? 'Rotolano…' : 'Tira i dadi'}</button>
      )}
      {accepted.length > 0 && <p className="small muted">Sfide accettate oggi: {accepted.length}</p>}
    </div>
  );
}
