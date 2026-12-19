// Gratta e vinci del giorno: si sblocca facendo almeno una cosa oggi, e si gratta col dito.
import { useEffect, useRef, useState } from 'react';
import { claimScratch, scratchToday, useStore } from '../lib/store';
import { prizeEmoji, prizeLabel, scratchUnlocked } from '../lib/fun';
import { today } from '../lib/dates';
import { confetti, play, shake } from '../lib/feel';

export default function Scratch() {
  const s = useStore();
  const t = today();
  const open = scratchUnlocked(s, t);
  const sc = s.core.scratch?.d === t ? s.core.scratch : undefined;
  const [won, setWon] = useState(false);
  useEffect(() => {
    if (open && !sc) scratchToday();
  }, [open, sc]);

  if (!open)
    return (
      <div className="stage col" style={{ justifyContent: 'center', textAlign: 'center', gap: 10 }}>
        <div className="ticket locked"><span>🔒</span><b>Gratta e vinci</b></div>
        <p>Il biglietto di oggi è ancora chiuso.</p>
        <p className="small muted">Completa almeno una cosa da fare o un’abitudine oggi e torna qui a grattare.</p>
      </div>
    );
  if (!sc) return <div className="stage">⏳</div>;
  return (
    <div className="stage col" style={{ justifyContent: 'flex-start', gap: 14, textAlign: 'center' }}>
      <p className="small muted">Un biglietto al giorno. Gratta con il dito tutta la parte argentata!</p>
      <Ticket key={sc.d} done={sc.done && !won} emoji={prizeEmoji(sc.prize)} label={prizeLabel(sc.prize)} big={sc.prize.kind === 'capsule' && (sc.prize.c === 'gold' || sc.prize.c === 'diamond')} onReveal={(el) => {
        const p = claimScratch();
        if (!p) return;
        setWon(true);
        const big = p.kind === 'capsule' && (p.c === 'gold' || p.c === 'diamond');
        play(big ? 'legendary' : 'reveal');
        confetti({ count: big ? 180 : 80 });
        if (big) shake(el, 2);
      }} />
      {sc.done && <p><b>Hai vinto {prizeLabel(sc.prize)}!</b><br /><span className="small muted">{sc.prize.kind === 'capsule' ? 'La trovi nella macchina delle capsule.' : sc.prize.kind === 'seeds' ? 'Li trovi nella casetta di Pippo.' : 'Usala per arredi e vestiti.'} Il prossimo biglietto domani.</span></p>}
    </div>
  );
}

function Ticket({ done, emoji, label, big, onReveal }: { done: boolean; emoji: string; label: string; big: boolean; onReveal: (el: HTMLElement) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [clear, setClear] = useState(done);
  const moves = useRef(0);
  useEffect(() => {
    if (clear) return;
    const c = cv.current!;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * dpr;
    c.height = r.height * dpr;
    const g = c.getContext('2d')!;
    g.scale(dpr, dpr);
    const grad = g.createLinearGradient(0, 0, r.width, r.height);
    grad.addColorStop(0, '#d9dde3');
    grad.addColorStop(0.5, '#aab1bb');
    grad.addColorStop(1, '#e8ebef');
    g.fillStyle = grad;
    g.fillRect(0, 0, r.width, r.height);
    g.fillStyle = 'rgba(255,255,255,.35)';
    for (let i = 0; i < 60; i++) g.fillText('✦', Math.random() * r.width, Math.random() * r.height);
    g.fillStyle = '#6b7280';
    g.font = '700 20px Outfit Variable, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('GRATTA QUI ✨', r.width / 2, r.height / 2 + 7);
  }, [clear]);

  const rub = (e: React.PointerEvent) => {
    if (clear || (e.pointerType === 'mouse' && !e.buttons)) return;
    const c = cv.current!;
    const r = c.getBoundingClientRect();
    const g = c.getContext('2d')!;
    const dpr = c.width / r.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'destination-out';
    g.beginPath();
    g.arc((e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr, 20 * dpr, 0, Math.PI * 2);
    g.fill();
    if (++moves.current % 6 === 0) play('tick');
    if (moves.current % 8) return;
    // Quanto è stato grattato: controlla un punto ogni 12 pixel.
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let gone = 0, all = 0;
    const st = Math.round(12 * dpr);
    for (let y = 0; y < c.height; y += st) for (let x = 0; x < c.width; x += st) { all++; if (d[(y * c.width + x) * 4 + 3] < 40) gone++; }
    if (gone / all > 0.55) {
      setClear(true);
      onReveal(box.current!);
    }
  };

  return (
    <div ref={box} className={`ticket ${big ? 'big' : ''} ${clear ? 'clear' : ''}`}>
      <div className="ticket-prize"><span className="em">{emoji}</span><b>{label}</b></div>
      {!clear && <canvas ref={cv} className="ticket-cover" onPointerDown={rub} onPointerMove={rub} style={{ touchAction: 'none' }} aria-label="Gratta qui" />}
    </div>
  );
}
