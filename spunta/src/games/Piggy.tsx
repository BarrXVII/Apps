// Salvadanaio: tocca monete e banconote per comporre la cifra, scegli la categoria e imbuca.
import { useState } from 'react';
import { saveTx } from '../lib/store';
import { catOf, fmtMoney, IN_CATS, OUT_CATS } from '../lib/money';
import { today } from '../lib/dates';
import { confetti, play } from '../lib/feel';
import { Seg } from '../components/Sheet';

const COINS = [
  { v: 10, l: '10c', cls: 'coin silver' },
  { v: 50, l: '50c', cls: 'coin' },
  { v: 100, l: '1 €', cls: 'coin' },
  { v: 200, l: '2 €', cls: 'coin' },
  { v: 500, l: '5 €', cls: 'coin note' },
  { v: 1000, l: '10 €', cls: 'coin note' },
  { v: 2000, l: '20 €', cls: 'coin note n20' },
  { v: 5000, l: '50 €', cls: 'coin note n50' },
];

export default function Piggy() {
  const [kind, setKind] = useState<'in' | 'out'>('out');
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const cats = kind === 'in' ? IN_CATS : OUT_CATS;
  const [cat, setCat] = useState(cats[0].id);
  const [bump, setBump] = useState(0);
  const [done, setDone] = useState<string | null>(null);

  const add = (v: number, e: React.MouseEvent) => {
    setTotal((t) => t + v);
    setHistory((h) => [...h, v]);
    play('coin');
    // Moneta che vola nel maialino.
    const pig = document.querySelector('.piggy')?.getBoundingClientRect();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    if (pig) {
      const el = document.createElement('div');
      el.className = 'flying';
      el.textContent = v >= 500 ? '💶' : '🪙';
      el.style.left = `${r.left + r.width / 2 - 12}px`;
      el.style.top = `${r.top}px`;
      document.body.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transform = `translate(${pig.left + pig.width / 2 - r.left - r.width / 2}px, ${pig.top + 20 - r.top}px) scale(.5)`;
        el.style.opacity = '0.2';
      });
      setTimeout(() => el.remove(), 520);
    }
    setTimeout(() => setBump((b) => b + 1), 450);
  };

  const commit = () => {
    if (!total) return;
    saveTx({ kind, amount: total, category: cat, date: today() });
    play('success');
    confetti({ count: 60, colors: ['#ffd43b', '#fcc419', '#69db7c', '#fff'] });
    setDone(`${kind === 'in' ? '+' : '−'}${fmtMoney(total)} · ${catOf(cat).label}`);
    setTotal(0);
    setHistory([]);
    setTimeout(() => setDone(null), 1800);
  };

  return (
    <div className="stage" style={{ justifyContent: 'flex-start' }}>
      <Seg value={kind} onChange={(v) => { setKind(v); setCat((v === 'in' ? IN_CATS : OUT_CATS)[0].id); }} options={[['out', '⬆️ Ho speso'], ['in', '⬇️ Ho ricevuto']]} />
      <div key={bump} className="piggy bump" aria-hidden>🐷</div>
      <div className={`num ${kind === 'in' ? 'amount-in' : 'amount-out'}`} style={{ fontFamily: 'var(--display)', fontSize: '1.9rem', fontWeight: 800 }}>{done ?? fmtMoney(total)}</div>
      <div className="coins">
        {COINS.map((c) => <button key={c.v} className={c.cls} onClick={(e) => add(c.v, e)} aria-label={`Aggiungi ${c.l}`}>{c.l}</button>)}
      </div>
      <div className="chips" style={{ justifyContent: 'center' }}>
        {cats.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {c.label}</button>)}
      </div>
      <div className="row" style={{ width: '100%' }}>
        <button className="btn" disabled={!history.length} onClick={() => { const v = history.at(-1)!; setHistory((h) => h.slice(0, -1)); setTotal((t) => t - v); }}>↩️</button>
        <button className="btn ghost" disabled={!total} onClick={() => { setTotal(0); setHistory([]); }}>Svuota</button>
        <button className="btn primary grow" disabled={!total} onClick={commit}>Imbuca {total ? fmtMoney(total) : ''}</button>
      </div>
    </div>
  );
}
