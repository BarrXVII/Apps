// Giochi in due sullo stesso telefono. Prima si sceglie la posta (chi perde paga o fa una faccenda),
// poi si gioca; alla fine la spesa o la faccenda finisce in "Insieme" e nelle cose da fare.
import { useEffect, useMemo, useRef, useState } from 'react';
import { finishDuo, useStore, type Stake } from '../lib/store';
import { fmtMoney, parseAmount } from '../lib/money';
import { partnerName } from '../lib/couple';
import { ITEMS } from '../lib/catalog';
import { confetti, play } from '../lib/feel';
import { Seg } from '../components/Sheet';
import { RunGame } from './Run';
import { PippoBird } from '../components/Pippo';

export type DuoKind = 'reflex' | 'tris' | 'memory' | 'wheel' | 'runduo';
type Who = 0 | 1;
type GameProps = { names: [string, string]; onEnd: (loser: Who | null) => void };

const CHORES = ['Lavare i piatti', 'Buttare la spazzatura', 'Fare la lavatrice', 'Cucinare stasera', 'Passare l’aspirapolvere', 'Stendere i panni', 'Fare la spesa', 'Scegliere il film'];
const TREATS: [string, string, number][] = [['🍦', 'Gelato', 600], ['☕', 'Colazione al bar', 700], ['🍕', 'Pizza', 2000], ['🎬', 'Cinema', 1800], ['🍣', 'Sushi', 4000], ['🍻', 'Aperitivo', 1500]];

export default function Duo({ kind }: { kind: DuoKind }) {
  const s = useStore();
  const [phase, setPhase] = useState<'setup' | 'play' | 'end'>('setup');
  const [other, setOther] = useState(s.couple.partner ? partnerName(s.couple) : '');
  const [mode, setMode] = useState<Stake['kind']>('chore');
  const [chore, setChore] = useState(CHORES[0]);
  const [treat, setTreat] = useState(0);
  const [amount, setAmount] = useState((TREATS[0][2] / 100).toFixed(2).replace('.', ','));
  const [loser, setLoser] = useState<Who | null>(null);
  const [round, setRound] = useState(0);
  const me = s.core.name || 'Io';
  const names: [string, string] = [me, other.trim() || 'Ospite'];

  const stake = (): Stake => {
    if (mode === 'pay') return { kind: 'pay', desc: TREATS[treat][1], emoji: TREATS[treat][0], amount: parseAmount(amount) ?? 0 };
    if (mode === 'chore') return { kind: 'chore', text: chore };
    return { kind: 'fun' };
  };
  const stakeText = () => {
    const k = stake();
    return k.kind === 'pay' ? `offre ${k.emoji} ${k.desc.toLowerCase()} (${fmtMoney(k.amount)})` : k.kind === 'chore' ? `deve: ${k.text.toLowerCase()}` : '';
  };

  const end = (l: Who | null) => {
    setLoser(l);
    setPhase('end');
    finishDuo(l === null ? null : l === 0 ? 'me' : 'partner', stake(), other);
    play(l === null ? 'pop' : 'success');
    if (l !== null) confetti({ count: 140 });
  };

  if (phase === 'setup') {
    return (
      <div className="stage" style={{ justifyContent: 'flex-start' }}>
        <div className="duo-vs">
          <div className="duo-p p0"><span>🙋</span><b>{me}</b></div>
          <span className="vs">VS</span>
          <div className="duo-p p1"><span>🙋‍♂️</span><input className="input" value={other} maxLength={16} placeholder="Nome" aria-label="Nome dell’altra persona" onChange={(e) => setOther(e.target.value)} /></div>
        </div>
        <div className="card col" style={{ width: '100%' }}>
          <b>Chi perde…</b>
          <Seg value={mode} onChange={setMode} options={[['chore', '🧹 Faccenda'], ['pay', '💸 Offre'], ['fun', '😄 Per gioco']]} />
          {mode === 'chore' && (
            <>
              <div className="chips">{CHORES.map((c) => <button key={c} className={`chip ${chore === c ? 'on' : ''}`} onClick={() => setChore(c)}>{c}</button>)}</div>
              <input className="input" value={chore} maxLength={50} onChange={(e) => setChore(e.target.value)} aria-label="Faccenda" />
              <span className="tiny muted">Finisce nella lista di «Insieme»; se perdi tu, anche nelle tue cose da fare di oggi.</span>
            </>
          )}
          {mode === 'pay' && (
            <>
              <div className="chips">{TREATS.map(([e, n, a], i) => <button key={n} className={`chip ${treat === i ? 'on' : ''}`} onClick={() => { setTreat(i); setAmount((a / 100).toFixed(2).replace('.', ',')); }}>{e} {n}</button>)}</div>
              <label className="row"><span className="small grow">Quanto costa circa?</span><input className="input num" style={{ width: 110 }} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Importo" /></label>
              <span className="tiny muted">Finisce tra le spese di «Insieme» come offerta di chi perde.</span>
            </>
          )}
        </div>
        <button className="btn primary block" onClick={() => { setRound((r) => r + 1); setPhase('play'); play('pop'); }}>Si gioca! ▶</button>
      </div>
    );
  }

  if (phase === 'end') {
    const winner = loser === null ? null : loser === 0 ? 1 : 0;
    return (
      <div className="stage">
        <div className="duo-result">
          <div style={{ fontSize: '4.5rem' }}>{loser === null ? '🤝' : '🏆'}</div>
          <h2>{winner === null ? 'Pareggio!' : `Vince ${names[winner]}!`}</h2>
          {loser !== null && stakeText() && <p><b>{names[loser]}</b> {stakeText()}</p>}
          <p className="tiny muted">{loser !== null && mode === 'chore' ? 'Segnato nella lista di «Insieme».' : loser !== null && mode === 'pay' ? 'Segnato tra le spese di «Insieme».' : ''}</p>
        </div>
        <div className="row" style={{ width: '100%' }}>
          <button className="btn grow" onClick={() => setPhase('setup')}>Cambia posta</button>
          <button className="btn primary grow" onClick={() => { setRound((r) => r + 1); setPhase('play'); }}>Rivincita 🔁</button>
        </div>
      </div>
    );
  }

  const G = { reflex: Reflex, tris: Tris, memory: Memory, wheel: Wheel, runduo: RunDuo }[kind];
  return <G key={round} names={names} onEnd={end} />;
}

/* ---------- Pippo Run in due: una corsa a testa, vince chi fa più punti ---------- */
function RunDuo({ names, onEnd }: GameProps) {
  const [scores, setScores] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const turn = scores.length as Who;
  if (scores.length === 1 && !ready)
    return (
      <div className="stage col" style={{ textAlign: 'center', gap: 12 }}>
        <PippoBird size={90} mood="happy" idle={false} />
        <h2>{names[0]}: {scores[0]} punti</h2>
        <p>Passa il telefono a <b>{names[1]}</b>!</p>
        <button className="btn primary" onClick={() => setReady(true)}>Tocca a {names[1]} ▶</button>
      </div>
    );
  return (
    <div className="col" style={{ gap: 10 }}>
      <div className="row between small"><span>🏃 {names[0]}: <b>{scores[0] ?? '…'}</b></span><span>{names[1]}: <b>{scores[1] ?? '…'}</b> 🏃</span></div>
      <RunGame
        key={turn}
        who={names[turn]}
        onOver={(sc) => {
          const next = [...scores, sc];
          setScores(next);
          if (next.length === 2) setTimeout(() => onEnd(next[0] === next[1] ? null : next[0] < next[1] ? 0 : 1), 400);
        }}
      />
    </div>
  );
}

/* ---------- Duello dei riflessi ---------- */
function Reflex({ names, onEnd }: GameProps) {
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const [state, setState] = useState<'ready' | 'wait' | 'go' | 'point'>('ready');
  const [msg, setMsg] = useState('Toccate «Pronti» e aspettate il verde');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const start = () => {
    setState('wait');
    setMsg('Aspettate…');
    timer.current = setTimeout(() => { setState('go'); play('tick'); }, 1300 + Math.random() * 2700);
  };
  const point = (w: Who, text: string) => {
    if (timer.current) clearTimeout(timer.current);
    const next: [number, number] = [...score] as [number, number];
    next[w]++;
    setScore(next);
    setMsg(text);
    setState('point');
    play('pop');
    if (next[w] >= 2) setTimeout(() => onEnd(w === 0 ? 1 : 0), 900);
  };
  const tap = (p: Who) => {
    const o: Who = p === 0 ? 1 : 0;
    if (state === 'wait') point(o, `${names[p]} troppo presto! Punto a ${names[o]}`);
    else if (state === 'go') point(p, `Punto a ${names[p]}! ⚡`);
  };
  const Half = ({ p }: { p: Who }) => (
    <button className={`reflex-half p${p} ${state}`} onPointerDown={() => tap(p)} aria-label={`Tocca, ${names[p]}`}>
      <span className="reflex-name">{names[p]} · {score[p]}</span>
      <span className="reflex-big">{state === 'go' ? 'ORA!' : state === 'wait' ? '✋' : '·'}</span>
    </button>
  );
  return (
    <div className="stage reflex">
      <Half p={1} />
      <div className="reflex-mid">
        <span className="small">{msg} · al meglio di 3</span>
        {(state === 'ready' || state === 'point') && <button className="btn primary sm" onClick={start}>Pronti</button>}
      </div>
      <Half p={0} />
    </div>
  );
}

/* ---------- Tris ---------- */
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
function Tris({ names, onEnd }: GameProps) {
  const [cells, setCells] = useState<(Who | null)[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<Who>(Math.random() < 0.5 ? 0 : 1);
  const [line, setLine] = useState<number[] | null>(null);
  const put = (i: number) => {
    if (cells[i] !== null || line) return;
    const next = [...cells];
    next[i] = turn;
    setCells(next);
    play('tick');
    const win = LINES.find((l) => l.every((k) => next[k] === turn));
    if (win) {
      setLine(win);
      setTimeout(() => onEnd(turn === 0 ? 1 : 0), 900);
    } else if (next.every((x) => x !== null)) setTimeout(() => onEnd(null), 700);
    else setTurn(turn === 0 ? 1 : 0);
  };
  return (
    <div className="stage">
      <p className="duo-turn">Tocca a <b className={`p${turn}`}>{names[turn]}</b> {turn === 0 ? '❌' : '⭕'}</p>
      <div className="tris">
        {cells.map((c, i) => (
          <button key={i} className={`${c !== null ? `p${c}` : ''} ${line?.includes(i) ? 'win' : ''}`} onClick={() => put(i)} aria-label={`Casella ${i + 1}${c !== null ? `: ${names[c]}` : ''}`}>
            {c === 0 ? '❌' : c === 1 ? '⭕' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- Memory in due ---------- */
function Memory({ names, onEnd }: GameProps) {
  const deck = useMemo(() => {
    const pool = [...ITEMS].sort(() => Math.random() - 0.5).slice(0, 8).map((i) => i.emoji);
    return [...pool, ...pool].map((e, k) => ({ e, k })).sort(() => Math.random() - 0.5);
  }, []);
  const [open, setOpen] = useState<number[]>([]);
  const [found, setFound] = useState<Record<number, Who>>({});
  const [turn, setTurn] = useState<Who>(0);
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || found[i] !== undefined) return;
    const next = [...open, i];
    setOpen(next);
    play('tick');
    if (next.length < 2) return;
    const [a, b] = next;
    if (deck[a].e === deck[b].e) {
      const f = { ...found, [a]: turn, [b]: turn };
      const sc: [number, number] = [...score] as [number, number];
      sc[turn]++;
      setTimeout(() => {
        setFound(f);
        setScore(sc);
        setOpen([]);
        play('success');
        if (Object.keys(f).length === deck.length) setTimeout(() => onEnd(sc[0] === sc[1] ? null : sc[0] > sc[1] ? 1 : 0), 600);
      }, 450);
    } else {
      setTimeout(() => {
        setOpen([]);
        setTurn(turn === 0 ? 1 : 0);
      }, 900);
    }
  };
  return (
    <div className="stage" style={{ justifyContent: 'flex-start' }}>
      <div className="duo-score">
        {([0, 1] as Who[]).map((p) => <span key={p} className={`p${p} ${turn === p ? 'on' : ''}`}>{names[p]} <b className="num">{score[p]}</b></span>)}
      </div>
      <div className="memory">
        {deck.map((c, i) => {
          const shown = open.includes(i) || found[i] !== undefined;
          return (
            <button key={i} className={`mem ${shown ? 'up' : ''} ${found[i] !== undefined ? `got p${found[i]}` : ''}`} onClick={() => flip(i)} aria-label={shown ? c.e : 'Carta coperta'}>
              <span className="back">?</span><span className="front">{c.e}</span>
            </button>
          );
        })}
      </div>
      <p className="tiny muted">Chi trova una coppia gioca ancora. Vince chi ne trova di più.</p>
    </div>
  );
}

/* ---------- Ruota "Chi tocca?" ---------- */
function Wheel({ names, onEnd }: GameProps) {
  const [angle, setAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const slices = 8;
  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    const pick: Who = Math.random() < 0.5 ? 0 : 1;
    // Spicchi alternati: pari = 0, dispari = 1. La freccia è in alto.
    const options = Array.from({ length: slices }, (_, i) => i).filter((i) => i % 2 === pick);
    const slice = options[Math.floor(Math.random() * options.length)];
    const target = 360 - (slice * 360) / slices - 360 / slices / 2 + (Math.random() - 0.5) * 20;
    const next = angle - (angle % 360) + 360 * 6 + target;
    setAngle(next);
    play('rumble');
    setTimeout(() => {
      setSpinning(false);
      onEnd(pick);
    }, 4200);
  };
  const colors = ['var(--accent)', 'var(--accent-2)'];
  const bg = `conic-gradient(${Array.from({ length: slices }, (_, i) => `${colors[i % 2]} ${(i * 360) / slices}deg ${((i + 1) * 360) / slices}deg`).join(',')})`;
  return (
    <div className="stage">
      <p className="duo-turn">La ruota sceglie a chi tocca</p>
      <div className="duo-wheel-wrap">
        <span className="duo-arrow">▼</span>
        <div className="duo-wheel" style={{ background: bg, transform: `rotate(${angle}deg)` }}>
          {Array.from({ length: slices }, (_, i) => (
            <span key={i} style={{ transform: `rotate(${(i * 360) / slices + 360 / slices / 2}deg) translateY(-96px)` }}>{names[(i % 2) as Who].slice(0, 8)}</span>
          ))}
        </div>
      </div>
      <button className="btn primary block" disabled={spinning} onClick={spin}>{spinning ? 'Gira…' : 'Gira la ruota 🎡'}</button>
    </div>
  );
}
