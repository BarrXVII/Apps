import { useState } from 'react';
import { celebrate } from '../../lib/motion';
import { QUIZ, shuffle, type QuizQ } from '../../lib/fun';
import { useFun } from './FunContext';
import Shell from './Shell';

const ROUND = 10;

export default function Quiz({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const [qs, setQs] = useState<QuizQ[]>(() => shuffle(QUIZ).slice(0, ROUND));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const q = qs[i];

  const pick = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.answer) setScore(score + 1);
  };
  const next = () => {
    if (i + 1 >= qs.length) {
      setOver(true);
      if (score >= 7 || score > fun.quizBest) celebrate(score === qs.length ? 'stars' : 'confetti');
      update((f) => ({ ...f, quizPlayed: f.quizPlayed + 1, quizBest: Math.max(f.quizBest, score) }));
      return;
    }
    setI(i + 1);
    setPicked(null);
  };
  const restart = () => {
    setQs(shuffle(QUIZ).slice(0, ROUND));
    setI(0);
    setPicked(null);
    setScore(0);
    setOver(false);
  };

  return (
    <Shell title="Quiz" onClose={onClose} right={<span className="tag soft">{over ? `${score}/${ROUND}` : `${i + 1}/${ROUND}`}</span>}>
      {over ? (
        <div className="card center">
          <div className="big-emoji">{score >= 9 ? '🏆' : score >= 7 ? '🌟' : score >= 5 ? '🌸' : '🌱'}</div>
          <h2 className="display">{score} su {ROUND}</h2>
          <p className="muted">{score >= 9 ? 'Sei un’esperta!' : score >= 7 ? 'Bravissima!' : score >= 5 ? 'Bene, ancora un po’!' : 'Ogni risposta è una cosa nuova imparata.'}</p>
          <p className="small muted">Record: {Math.max(fun.quizBest, score)}/{ROUND} · partite: {fun.quizPlayed}</p>
          <button className="btn primary" onClick={restart}>Nuove domande</button>
        </div>
      ) : (
        <>
          <div className="quiz-progress"><i style={{ width: `${(i / ROUND) * 100}%` }} /></div>
          <div className="card">
            <h2 className="quiz-q display">{q.q}</h2>
            <div className="quiz-opts">
              {q.options.map((o, k) => (
                <button
                  key={k}
                  className={`quiz-opt ${picked !== null && k === q.answer ? 'right' : ''} ${picked === k && k !== q.answer ? 'wrong' : ''}`}
                  onClick={() => pick(k)}
                  disabled={picked !== null}
                >
                  {o}
                </button>
              ))}
            </div>
            {picked !== null && (
              <div className={`quiz-why ${picked === q.answer ? 'ok' : 'no'}`}>
                <strong>{picked === q.answer ? '✓ Giusto!' : '✗ Non proprio'}</strong>
                <span>{q.why}</span>
              </div>
            )}
          </div>
          {picked !== null && <button className="btn primary" onClick={next}>{i + 1 >= ROUND ? 'Vedi il risultato' : 'Avanti'}</button>}
          <p className="muted small center">Punteggio: {score} · Record: {fun.quizBest}/{ROUND}</p>
        </>
      )}
    </Shell>
  );
}
