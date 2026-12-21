import { useEffect, useMemo, useState } from 'react';
import { celebrate } from '../../lib/motion';
import { addDays, today } from '../../lib/dates';
import { WORDS, scoreGuess, wordOfDay, type LetterMark } from '../../lib/fun';
import { useFun } from './FunContext';
import Shell from './Shell';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const TRIES = 6;

export default function WordGame({ onClose }: { onClose: () => void }) {
  const { fun, update } = useFun();
  const t = today();
  const daily = wordOfDay(t);
  const saved = fun.word?.date === t ? fun.word : undefined;
  const [free, setFree] = useState<string | null>(null); // partita libera
  const [freeGuesses, setFreeGuesses] = useState<string[]>([]);
  const target = free ?? daily;
  const guesses = free ? freeGuesses : saved?.guesses ?? [];
  const [cur, setCur] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const won = guesses.includes(target);
  const lost = !won && guesses.length >= TRIES;
  const over = won || lost;

  const marks = useMemo(() => {
    const m: Record<string, LetterMark> = {};
    const rank = { hit: 3, near: 2, miss: 1 };
    for (const g of guesses) scoreGuess(g, target).forEach((mk, i) => {
      if (!m[g[i]] || rank[mk] > rank[m[g[i]]]) m[g[i]] = mk;
    });
    return m;
  }, [guesses, target]);

  const submit = () => {
    if (over) return;
    if (cur.length !== 5) {
      setMsg('Servono 5 lettere');
      return;
    }
    const next = [...guesses, cur];
    setCur('');
    const isWin = cur === target;
    const isLoss = !isWin && next.length >= TRIES;
    if (free) setFreeGuesses(next);
    else
      update((f) => {
        const st = { ...f.wordStats };
        if (isWin || isLoss) {
          st.played++;
          if (isWin) {
            st.won++;
            st.streak = st.lastWin === addDays(t, -1) ? st.streak + 1 : 1;
            st.best = Math.max(st.best, st.streak);
            st.lastWin = t;
          } else st.streak = 0;
        }
        return { ...f, word: { date: t, guesses: next, done: isWin || isLoss }, wordStats: st };
      });
    if (isWin) celebrate('confetti');
    setMsg(isWin ? ['Geniale! 🤯', 'Magnifico! 🌟', 'Bravissima! 🎉', 'Ottimo! 💜', 'Bene! 🌸', 'Per un pelo! 😅'][next.length - 1] : isLoss ? `Era ${target}` : null);
  };

  const key = (k: string) => {
    setMsg(null);
    if (over) return;
    if (k === '⏎') submit();
    else if (k === '⌫') setCur(cur.slice(0, -1));
    else if (cur.length < 5) setCur(cur + k);
  };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Enter') key('⏎');
      else if (e.key === 'Backspace') key('⌫');
      else if (/^[a-z]$/i.test(e.key)) key(e.key.toUpperCase());
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const rows = Array.from({ length: TRIES }, (_, r) => guesses[r] ?? (r === guesses.length ? cur.padEnd(5) : '     '));
  const st = fun.wordStats;

  return (
    <Shell title={free ? 'Parola libera' : 'Parola del giorno'} onClose={onClose} right={!free && st.streak > 0 ? <span className="tag soft">🔥 {st.streak}</span> : null}>
      <p className="center muted small">Indovina la parola di 5 lettere in 6 tentativi. Verde: lettera giusta al posto giusto. Giallo: c’è, ma altrove.</p>
      <div className="word-grid">
        {rows.map((w, r) => {
          const sc = r < guesses.length ? scoreGuess(guesses[r], target) : null;
          return (
            <div key={r} className="word-row">
              {w.split('').map((ch, c) => (
                <span key={c} className={`word-cell ${sc ? sc[c] : ch.trim() ? 'typed' : ''}`}>{ch.trim()}</span>
              ))}
            </div>
          );
        })}
      </div>
      {msg && <p className="center word-msg">{msg}</p>}
      {over ? (
        <div className="card center">
          {!free && <p className="small muted">Giocate {st.played} · vinte {st.won} · serie migliore {st.best}</p>}
          {!free && <p className="small">Nuova parola domani ✨</p>}
          <button className="btn primary" onClick={() => { setFree(WORDS[Math.floor(Math.random() * WORDS.length)]); setFreeGuesses([]); setCur(''); setMsg(null); }}>
            Gioca una parola libera
          </button>
          {free && <button className="btn" onClick={() => { setFree(null); setMsg(null); }}>Torna alla parola del giorno</button>}
        </div>
      ) : (
        <div className="keyboard">
          {ROWS.map((row, i) => (
            <div key={row} className="kb-row">
              {i === 2 && <button className="kb-key wide" onClick={() => key('⏎')}>Invio</button>}
              {row.split('').map((k) => (
                <button key={k} className={`kb-key ${marks[k] ?? ''}`} onClick={() => key(k)}>{k}</button>
              ))}
              {i === 2 && <button className="kb-key wide" onClick={() => key('⌫')} aria-label="Cancella">⌫</button>}
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}
