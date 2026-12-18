// Riepilogo della settimana: scheda in "Oggi", dettaglio con confronti e immagine da condividere.
import { useEffect, useMemo, useState } from 'react';
import { addDays, fmtDay, today, weekStart } from '../lib/dates';
import { fmtMoney } from '../lib/money';
import { scoreWord, weekRecap, type Recap } from '../lib/recap';
import { markRecapSeen, toast, useStore } from '../lib/store';
import { Sheet } from './Sheet';
import { IconBack, IconNext } from './Icons';
import { MOODS } from '../screens/Today';

const kmt = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });

/** In "Oggi": dal lunedì si vede quello della settimana appena finita, prima di aprirlo. */
export function RecapCard() {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const t = today();
  const last = addDays(weekStart(t), -7);
  const fresh = (s.core.recapSeen ?? '') < last && s.core.createdAt <= addDays(last, 6);
  const r = useMemo(() => weekRecap(s, fresh ? last : weekStart(t), t), [s, fresh, last, t]);
  return (
    <>
      <button className={`card row recap-card ${fresh ? 'fresh' : ''}`} onClick={() => setOpen(true)} style={{ textAlign: 'left' }}>
        <span className="recap-score num" style={{ ['--p' as string]: `${r.score * 3.6}deg` }}><span>{r.score}</span></span>
        <span className="col grow" style={{ gap: 2 }}>
          <span className="small muted" style={{ fontWeight: 700 }}>{fresh ? '✨ Il riepilogo della settimana è pronto' : 'Questa settimana finora'}</span>
          <b>{scoreWord(r.score)}</b>
          <span className="tiny muted">💧 {r.water.goalDays}/7 · 👟 {r.steps.goalDays}/7 · ✅ {r.tasks} · 🔥 {r.habits.done} · 💸 {fmtMoney(r.money.out, true)}</span>
        </span>
        <IconNext />
      </button>
      {open && <RecapSheet start={fresh ? last : weekStart(t)} onClose={() => setOpen(false)} />}
    </>
  );
}

function Delta({ now, prev }: { now: number; prev: number }) {
  if (!prev) return null;
  const d = Math.round(((now - prev) / prev) * 100);
  if (!d) return <span className="delta">=</span>;
  return <span className={`delta ${d < 0 ? 'good' : 'bad'}`}>{d > 0 ? '+' : ''}{d}%</span>;
}

export function RecapSheet({ start, onClose }: { start: string; onClose: () => void }) {
  const s = useStore();
  const t = today();
  const [from, setFrom] = useState(start);
  const isCurrent = from === weekStart(t);
  const r = useMemo(() => weekRecap(s, from, isCurrent ? t : addDays(from, 6)), [s, from, isCurrent, t]);
  useEffect(() => {
    if (!isCurrent) markRecapSeen(from);
  }, [from, isCurrent]);
  const tiles: [string, string, string][] = [
    ['💧', `${kmt(r.water.liters)} L`, `obiettivo ${r.water.goalDays} giorni su 7`],
    ['👟', r.steps.total.toLocaleString('it-IT'), `passi · obiettivo ${r.steps.goalDays} giorni${r.steps.km ? ` · ${kmt(r.steps.km)} km a piedi` : ''}`],
    ['✅', String(r.tasks), r.tasks === 1 ? 'cosa fatta' : 'cose fatte'],
    ['🔥', r.habits.planned ? `${r.habits.done}/${r.habits.planned}` : String(r.habits.done), r.habits.best ? `abitudini · ${r.habits.best.emoji} ${r.habits.best.streak} di fila` : 'abitudini'],
    ['🎯', String(r.goals), 'obiettivi raggiunti'],
    ['🙂', r.mood ? MOODS[Math.round(r.mood) - 1].e : '–', 'umore medio'],
    ['🌱', `${r.focus} min`, 'di focus'],
    ['🌙', r.sleep ? `${kmt(r.sleep)} h` : '–', 'di sonno a notte'],
  ];
  return (
    <Sheet title="Riepilogo della settimana" onClose={onClose}>
      <div className="period-nav">
        <button className="icon-btn" aria-label="Settimana prima" onClick={() => setFrom(addDays(from, -7))}><IconBack /></button>
        <h3>{fmtDay(r.from, false)} – {fmtDay(r.to, false)}</h3>
        <button className="icon-btn" aria-label="Settimana dopo" disabled={isCurrent} style={{ opacity: isCurrent ? 0.3 : 1 }} onClick={() => setFrom(addDays(from, 7))}><IconNext /></button>
      </div>
      <div className="card grad col recap-hero">
        <span className="recap-score big num" style={{ ['--p' as string]: `${r.score * 3.6}deg` }}><span>{r.score}</span></span>
        <h2>{scoreWord(r.score)}</h2>
        {isCurrent && <span className="small">La settimana non è finita: c’è ancora tempo!</span>}
      </div>
      <div className="recap-grid">
        {tiles.map(([e, v, l]) => (
          <div key={l} className="card tight col" style={{ gap: 2 }}>
            <span style={{ fontSize: '1.3rem' }}>{e}</span>
            <b className="num" style={{ fontSize: '1.15rem' }}>{v}</b>
            <span className="tiny muted">{l}</span>
          </div>
        ))}
      </div>
      <div className="card col" style={{ gap: 6 }}>
        <div className="row between"><b>💸 Uscite</b><span className="row"><b className="num amount-out">{fmtMoney(r.money.out)}</b><Delta now={r.money.out} prev={r.money.prevOut} /></span></div>
        <div className="row between small"><span className="muted">Entrate</span><b className="num amount-in">{fmtMoney(r.money.in)}</b></div>
        {r.money.top && <div className="row between small"><span className="muted">Spesa più grande</span><span>{r.money.top.emoji} {r.money.top.label} · <b className="num">{fmtMoney(r.money.top.amount)}</b></span></div>}
      </div>
      <button className="btn primary block" onClick={() => shareRecap(r, s.core.name)}>📸 Condividi come immagine</button>
    </Sheet>
  );
}

/** Disegna il riepilogo in un'immagine (1080×1350) e la condivide o la scarica. */
async function shareRecap(r: Recap, name: string) {
  const W = 1080;
  const H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const css = getComputedStyle(document.documentElement);
  const a = css.getPropertyValue('--accent').trim() || '#7c5cff';
  const b = css.getPropertyValue('--accent-2').trim() || '#ff6fb1';
  const body = css.getPropertyValue('--font').trim() || 'sans-serif';
  const display = `'Unbounded Variable', ${body}`;
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.12)';
  g.beginPath();
  g.arc(W - 120, 140, 260, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.font = `700 40px ${body}`;
  g.fillText(`${name ? name + ' · ' : ''}${fmtDay(r.from, false)} – ${fmtDay(r.to, false)}`, 80, 120);
  g.font = `800 76px ${display}`;
  g.fillText('La mia settimana', 80, 220);
  // punteggio
  g.lineWidth = 26;
  g.strokeStyle = 'rgba(255,255,255,0.25)';
  g.beginPath();
  g.arc(210, 420, 120, 0, Math.PI * 2);
  g.stroke();
  g.strokeStyle = '#fff';
  g.lineCap = 'round';
  g.beginPath();
  g.arc(210, 420, 120, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * r.score) / 100);
  g.stroke();
  g.textAlign = 'center';
  g.font = `800 84px ${display}`;
  g.fillText(String(r.score), 210, 450);
  g.textAlign = 'left';
  g.font = `800 52px ${display}`;
  g.fillText(scoreWord(r.score).replace(/ \S+$/u, ''), 380, 410);
  g.font = `600 36px ${body}`;
  g.fillText('punteggio della settimana', 380, 470);
  const rows: [string, string][] = [
    ['💧', `${kmt(r.water.liters)} L d’acqua · ${r.water.goalDays}/7 giorni`],
    ['👟', `${r.steps.total.toLocaleString('it-IT')} passi · ${r.steps.goalDays}/7 giorni`],
    ['✅', `${r.tasks} cose fatte`],
    ['🔥', r.habits.best ? `${r.habits.done} abitudini · ${r.habits.best.streak} giorni di fila` : `${r.habits.done} abitudini`],
    ['🎯', `${r.goals} obiettivi raggiunti`],
    ['💸', `${fmtMoney(r.money.out)} di uscite`],
  ];
  rows.forEach(([e, t], i) => {
    const y = 640 + i * 108;
    g.fillStyle = 'rgba(255,255,255,0.16)';
    g.beginPath();
    g.roundRect(70, y - 70, W - 140, 92, 28);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `56px ${body}`;
    g.fillText(e, 100, y);
    g.font = `700 42px ${body}`;
    g.fillText(t, 190, y - 4);
  });
  g.font = `800 40px ${display}`;
  g.globalAlpha = 0.85;
  g.fillText('Spunta ✓', 80, H - 70);
  g.globalAlpha = 1;
  const blob: Blob | null = await new Promise((res) => cv.toBlob(res, 'image/png'));
  if (!blob) return;
  const file = new File([blob], 'spunta-settimana.png', { type: 'image/png' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'La mia settimana' });
      return;
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('Immagine salvata', '📸');
}
