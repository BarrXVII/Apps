// Salvadanaio: tocca monete e banconote per comporre la cifra.
// "Risparmio" mette da parte i soldi nella carta del salvadanaio; "Speso"/"Ricevuto" li segna tra le uscite o le entrate.
import { useState } from 'react';
import { MAIN_JAR, moveSavings, saveTx, toast, useStore } from '../lib/store';
import { catOf, fmtMoney, IN_CATS, OUT_CATS } from '../lib/money';
import { fmtDay, today } from '../lib/dates';
import { confetti, play } from '../lib/feel';
import { Seg } from '../components/Sheet';
import { SavingsCard } from '../components/SavingsCard';
import { JarPicker } from '../components/Jars';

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

export default function Piggy({ jar: jar0 }: { jar?: string }) {
  const st = useStore();
  const [jar, setJar] = useState(jar0 && (jar0 === MAIN_JAR || st.core.jars?.some((j) => j.id === jar0)) ? jar0 : MAIN_JAR);
  const jarData = (jar === MAIN_JAR ? st.core.savings : st.core.jars?.find((j) => j.id === jar)) ?? st.core.savings;
  const [kind, setKind] = useState<'save' | 'in' | 'out'>('save');
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const cats = kind === 'in' ? IN_CATS : OUT_CATS;
  const balance = jarData.balance;
  const [cat, setCat] = useState(cats[0].id);
  const [bump, setBump] = useState(0);
  const [done, setDone] = useState<string | null>(null);

  const add = (v: number, e: React.MouseEvent) => {
    setTotal((t) => t + v);
    setHistory((h) => [...h, v]);
    play('coin');
    // Moneta che vola nel maialino.
    const pig = document.querySelector(kind === 'save' ? '.save-card' : '.piggy')?.getBoundingClientRect();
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

  const reset = () => {
    setTotal(0);
    setHistory([]);
  };
  const commit = () => {
    if (!total) return;
    if (kind === 'save') {
      moveSavings(total, jar);
      play('coin');
      play('success');
      confetti({ count: 70, colors: ['#ffd43b', '#fcc419', '#69db7c', '#fff'] });
      reset();
      return;
    }
    saveTx({ kind, amount: total, category: cat, date: today() });
    play('success');
    confetti({ count: 60, colors: ['#ffd43b', '#fcc419', '#69db7c', '#fff'] });
    setDone(`${kind === 'in' ? '+' : '−'}${fmtMoney(total)} · ${catOf(cat).label}`);
    reset();
    setTimeout(() => setDone(null), 1800);
  };
  const take = () => {
    if (!total || total > balance) return;
    moveSavings(-total, jar);
    play('pop');
    toast(`Hai ripreso ${fmtMoney(total)} da «${'name' in jarData && jarData.name ? jarData.name : 'Salvadanaio'}»`, '🐷');
    reset();
  };
  const recent = [...jarData.log].reverse().slice(0, 4);

  return (
    <div className="stage" style={{ justifyContent: 'flex-start' }}>
      <Seg value={kind} onChange={(v) => { setKind(v); if (v !== 'save') setCat((v === 'in' ? IN_CATS : OUT_CATS)[0].id); }} options={[['save', '🐷 Risparmio'], ['out', '⬆️ Speso'], ['in', '⬇️ Ricevuto']]} />
      {kind === 'save' && <JarPicker value={jar} onChange={setJar} />}
      {kind === 'save' ? <SavingsCard jarId={jar} /> : <div key={bump} className="piggy bump" aria-hidden>🐷</div>}
      {kind === 'save' && !total
        ? <div className="piggy-hint small">Tocca monete e banconote per mettere da parte 👇</div>
        : <div className={`num ${kind === 'out' ? 'amount-out' : 'amount-in'}`} style={{ fontFamily: 'var(--display)', fontSize: '1.9rem', fontWeight: 800 }}>{done ?? (kind === 'save' ? '+' : '') + fmtMoney(total)}</div>}
      <div className="coins">
        {COINS.map((c) => <button key={c.v} className={c.cls} onClick={(e) => add(c.v, e)} aria-label={`Aggiungi ${c.l}`}>{c.l}</button>)}
      </div>
      {kind !== 'save' && (
        <div className="chips" style={{ justifyContent: 'center' }}>
          {cats.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>{c.emoji} {c.label}</button>)}
        </div>
      )}
      <div className="row" style={{ width: '100%' }}>
        <button className="btn" aria-label="Annulla l'ultima moneta" disabled={!history.length} onClick={() => { const v = history.at(-1)!; setHistory((h) => h.slice(0, -1)); setTotal((t) => t - v); }}>↩️</button>
        {kind === 'save'
          ? <button className="btn ghost" disabled={!total || total > balance} onClick={take} title={total > balance ? 'Nel salvadanaio non ci sono abbastanza soldi' : undefined}>Riprendi</button>
          : <button className="btn ghost" disabled={!total} onClick={reset}>Svuota</button>}
        <button className="btn primary grow" disabled={!total} onClick={commit}>{kind === 'save' ? 'Metti da parte' : 'Imbuca'} {total ? fmtMoney(total) : ''}</button>
      </div>
      {kind === 'save' && (
        <p className="tiny muted" style={{ textAlign: 'center', margin: 0 }}>
          I soldi messi da parte restano nel salvadanaio: non contano come uscite.
        </p>
      )}
      {kind === 'save' && recent.length > 0 && (
        <div className="card col save-log" style={{ width: '100%' }}>
          <h3>Ultimi movimenti</h3>
          {recent.map((m) => (
            <div key={m.id} className="row between small">
              <span>{m.amount > 0 ? '🐷 Messi da parte' : '↩️ Ripresi'} · <span className="muted">{fmtDay(m.date)}</span></span>
              <b className={`num ${m.amount > 0 ? 'amount-in' : 'amount-out'}`}>{m.amount > 0 ? '+' : '−'}{fmtMoney(Math.abs(m.amount))}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
