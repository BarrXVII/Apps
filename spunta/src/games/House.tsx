// Casetta di Pippo: una stanzetta da arredare con quello che sblocchi, e una mensola per i tuoi collezionabili preferiti.
import { useEffect, useRef, useState } from 'react';
import { bathPet, buyDecor, claimPetGift, cuddlePet, feedPet, forgetWord, placeDecor, placeOnShelf, playPet, teachWord, useStore } from '../lib/store';
import { cleanWord, parrot, tryWord, WORD_MAX, WORD_REPS, wordCap } from '../lib/fun';
import { today } from '../lib/dates';
import { BOND_STEP, bondInLevel, bondLevel, FOODS, giftReady, isAsleep, NEEDS, newPet, petMood, petNow } from '../lib/pet';
import { confetti } from '../lib/feel';
import { DECOR, DECOR_BY_ID, DECOR_SLOTS, decorProgress, hasDecor, houseOf, SHELF_SIZE, type DecorSlot } from '../lib/house';
import { unlockLabel } from '../lib/wear';
import { ITEM_BY_ID, ITEMS } from '../lib/catalog';
import { PippoBird, whistle } from '../components/Pippo';
import { artVb, DecorArt, hasArt, PERCH_FIT } from '../components/HouseArt';
import { CollectibleCard } from '../components/Card';
import { Sheet } from '../components/Sheet';
import { WardrobeSheet } from '../components/Wardrobe';
import { play } from '../lib/feel';

const CHIRPS = ['Cip cip! 🎶', 'Che bella casetta!', 'Grazie per la mensola!', 'Mi piace qui 💛', 'Fiiiiu fiu! 🎵', 'Ancora un mobile? 👀'];

type Mode = null | 'food' | 'play' | 'bath';
type Fly = { id: number; emoji: string; x: number; y: number };
const BALLS = 8;

export default function House() {
  const s = useStore();
  const on = houseOf(s);
  const shelf = s.core.house?.shelf ?? [];
  const [slot, setSlot] = useState<DecorSlot>('left');
  const [pick, setPick] = useState<number | null>(null);
  const [chirp, setChirp] = useState<string | null>(null);
  const [wardrobe, setWardrobe] = useState(false);
  const [mode, setMode] = useState<Mode>(null);
  const [fx, setFx] = useState<Fly[]>([]);
  const [draft, setDraft] = useState('');
  const [teach, setTeach] = useState<{ w: string; rep: number } | null>(null);
  const [, tick] = useState(0);
  const room = useRef<HTMLDivElement>(null);
  const start = (m: 'play' | 'bath') => {
    setMode(m);
    room.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const d = (k: DecorSlot) => DECOR_BY_ID.get(on[k])!;
  const fit = PERCH_FIT[on.perch] ?? { below: 30 };
  const perchTop = -artVb(on.perch)[1];
  const got = DECOR.filter((x) => hasDecor(s, x)).length;
  const pet = s.core.pet ?? newPet();
  const v = petNow(pet);
  const mood = petMood(v);
  const lv = bondLevel(pet.bond);
  const asleep = isAsleep();
  const canGift = pet.gift !== today() && giftReady(v);

  useEffect(() => {
    const i = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(i);
  }, []);

  const say = (t: string, ms = 1800) => {
    setChirp(t);
    setTimeout(() => setChirp((c) => (c === t ? null : c)), ms);
  };
  const burst = (emoji: string, n = 1) => {
    const add = Array.from({ length: n }, (_, i) => ({ id: Date.now() + i + Math.random(), emoji, x: 40 + Math.random() * 20, y: 40 + Math.random() * 10 }));
    setFx((f) => [...f, ...add]);
    setTimeout(() => setFx((f) => f.filter((x) => !add.includes(x))), 1300);
  };

  const tapPippo = () => {
    if (mode === 'play' || mode === 'bath') return;
    play('chirp');
    cuddlePet();
    burst('💕', 2);
    const words = pet.words ?? [];
    say(asleep ? 'Zzz… cip? 😴' : mood === 'sad' ? NEEDS.find((n) => v[n.id] < 35)?.low ?? 'Cip…' : words.length && Math.random() < 0.4 ? parrot(words[Math.floor(Math.random() * words.length)]) : CHIRPS[Math.floor(Math.random() * CHIRPS.length)]);
  };
  // Insegnare una parola: va ripetuta qualche volta, e Pippo la dice un pezzo alla volta.
  const words = pet.words ?? [];
  const cap = wordCap(pet);
  const startTeach = () => {
    const w = cleanWord(draft);
    if (!w) return;
    if (words.some((x) => x.toLowerCase() === w.toLowerCase())) { play('error'); say(`«${w}» la so già! 😎`); return; }
    if (words.length >= cap) { play('error'); say('Ho la testa piena! Più amicizia = più parole 💛', 2600); return; }
    setTeach({ w, rep: 0 });
    setDraft('');
    room.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    say('Cip? 👂 Ripetimela!', 2000);
  };
  const repeat = () => {
    if (!teach) return;
    const rep = teach.rep + 1;
    if (rep < WORD_REPS) {
      setTeach({ ...teach, rep });
      play('chirp');
      say(tryWord(teach.w, rep), 2000);
      return;
    }
    setTeach(null);
    if (teachWord(teach.w)) {
      whistle(true);
      confetti({ count: 70 });
      burst('🎶', 3);
      say(`«${teach.w}!» 🎉 L’ho imparata!`, 3000);
    } else say('Uffa, non ci riesco… 🙈');
  };
  const feed = (id: string) => {
    const f = FOODS.find((x) => x.id === id)!;
    if (v.food >= 98) { play('error'); say('Sono pienissimo! 🫃'); return; }
    if (pet.seeds < f.cost) { play('error'); say('Servono altri semi: completa qualcosa! 🌾'); return; }
    if (feedPet(id)) { play('pop'); burst(f.emoji); setTimeout(() => say(['Gnam gnam! 😋', 'Buonissimo!', 'Crunch crunch!'][Math.floor(Math.random() * 3)]), 500); }
  };
  const gift = () => {
    const r = claimPetGift();
    if (!r) return;
    play('sparkle');
    confetti({ count: 60 });
    say(r.capsule ? `Ti ho portato ${r.dust} ✨ e una capsula! 🎁` : `Ti ho portato ${r.dust} ✨ polvere di stelle! 🎁`, 3000);
  };

  return (
    <div className="col house-wrap">
      <div ref={room} className={`house ${asleep ? 'night' : ''} ${mood === 'sad' ? 'sad' : ''}`} style={{ background: d('wall').bg }}>
        <i className="h-wallshade" aria-hidden />
        {on.art === 'a-window' && <i className="h-sunbeam" aria-hidden />}
        <DecorArt id={on.ceiling} fallback={d('ceiling').emoji} className={`h-ceiling ${on.ceiling === 'c-lights' ? 'wide' : ''}`} />
        <DecorArt id={on.art} fallback={d('art').emoji} className="h-art" />
        <div className="h-shelf">
          {Array.from({ length: SHELF_SIZE }, (_, i) => {
            const it = shelf[i] ? ITEM_BY_ID.get(shelf[i]!) : null;
            return (
              <button key={i} className="h-spot" aria-label={it ? `Mensola: ${it.name}` : 'Posto libero sulla mensola'} onClick={() => setPick(i)}>
                {it ? it.emoji : <span className="muted">＋</span>}
              </button>
            );
          })}
        </div>
        <div className="h-floor" style={{ background: d('floor').bg }}>
          <span className="h-rug" style={{ background: d('rug').bg }} aria-hidden />
        </div>
        <i className="h-base" aria-hidden />
        <DecorArt id={on.left} fallback={d('left').emoji} className="h-left" />
        <DecorArt id={on.right} fallback={d('right').emoji} className="h-right" />
        {v.clean < 35 && <span className="h-dirt" aria-hidden>{v.clean < 15 ? '🪶 💩 🪶' : '🪶 🪶'}</span>}
        <button className={`h-pippo ${mode === 'play' ? 'playing' : ''} ${fit.swing ? 'swinging' : ''}`} style={{ bottom: `calc(7% + ${fit.below - 13}px)` }} aria-label="Accarezza Pippo" onClick={tapPippo}>
          <DecorArt id={on.perch} fallback={d('perch').emoji} className={`h-perch ${fit.front ? 'front' : ''}`} style={{ top: 79 - 6 - perchTop + (fit.dy ?? 0) }} />
          {chirp && mode !== 'bath' && <span className="h-chirp">{chirp}</span>}
          {asleep && !chirp && <span className="h-zzz" aria-hidden>💤</span>}
          <PippoBird size={92} sing wear={s.core.wear.on} mood={chirp ? 'happy' : mood === 'sad' ? 'worried' : mood === 'happy' ? 'happy' : 'curious'} talking={!!chirp} />
        </button>
        {fx.map((f) => <span key={f.id} className="h-fly" style={{ left: `${f.x}%`, top: `${f.y}%` }} aria-hidden>{f.emoji}</span>)}
        {mode === 'play' && <BallGame onEnd={(n) => { setMode(null); playPet(n); play(n >= 5 ? 'sparkle' : 'pop'); say(n ? `Ne hai prese ${n} su ${BALLS}! ${n >= 6 ? 'Che campione! 🏆' : 'Ancora?'}` : 'Uffa, nessuna! 🙈', 2600); }} onCatch={() => { play('pop'); burst('⭐'); }} />}
        {mode === 'bath' && <Bath onDone={() => { setMode(null); bathPet(); play('sparkle'); burst('✨', 3); say('Che profumino! ✨', 2400); }} />}
      </div>

      <div className="card col pet-card">
        <div className="row between">
          <b>💛 Amicizia · livello {lv}</b>
          <span className="small"><b>🌾 {pet.seeds}</b> <span className="muted">semi</span></span>
        </div>
        <div className="progress thin"><i style={{ width: `${(bondInLevel(pet.bond) / BOND_STEP) * 100}%` }} /></div>
        <div className="pet-bars">
          {NEEDS.map((n) => (
            <div key={n.id} className={`pet-bar ${v[n.id] < 35 ? 'low' : ''}`}>
              <span>{n.emoji}</span>
              <div className="grow col" style={{ gap: 3 }}>
                <span className="tiny"><b>{n.label}</b> {Math.round(v[n.id])}%</span>
                <div className="progress thin"><i style={{ width: `${v[n.id]}%`, background: barColor(v[n.id]) }} /></div>
              </div>
            </div>
          ))}
        </div>
        <div className="pet-actions">
          <button className={`btn sm ${mode === 'food' ? 'primary' : ''}`} onClick={() => setMode(mode === 'food' ? null : 'food')}>🍎 Pappa</button>
          <button className="btn sm" disabled={!!mode && mode !== 'food'} onClick={() => start('play')}>🎾 Gioca</button>
          <button className="btn sm" disabled={!!mode && mode !== 'food' || v.clean >= 95} onClick={() => start('bath')}>🛁 Bagnetto</button>
          {canGift && <button className="btn sm primary pet-gift" onClick={gift}>🎁 Regalo</button>}
        </div>
        {mode === 'food' && (
          <div className="pet-foods">
            {FOODS.map((f) => (
              <button key={f.id} className={`pet-food ${pet.seeds < f.cost ? 'off' : ''}`} onClick={() => feed(f.id)} aria-label={`${f.name}, ${f.cost} semi`}>
                <span className="em">{f.emoji}</span>
                <span className="tiny"><b>{f.name}</b></span>
                <span className="tiny muted">🌾 {f.cost}</span>
              </button>
            ))}
          </div>
        )}
        <p className="tiny muted" style={{ margin: 0 }}>
          {mood === 'happy' ? 'Pippo è felice! ' : mood === 'sad' ? 'Pippo è giù di morale: ha bisogno di te. ' : ''}
          Guadagni 1 seme ogni 10 punti esperienza (cose fatte, acqua, abitudini…). Se fame, gioco e pulizia sono almeno al 60%, una volta al giorno Pippo ti porta un regalo. Di notte dorme e i bisogni calano più piano.
        </p>
      </div>

      <div className="card col">
        <div className="row between">
          <b>🗣️ Parole di Pippo</b>
          <span className="small muted">{words.length} su {cap}</span>
        </div>
        {teach ? (
          <div className="col teach">
            <span className="small">Stai insegnando <b>«{teach.w}»</b>: ripetila a Pippo finché non la impara.</span>
            <div className="teach-dots" aria-label={`${teach.rep} ripetizioni su ${WORD_REPS}`}>{Array.from({ length: WORD_REPS }, (_, i) => <i key={i} className={i < teach.rep ? 'on' : ''} />)}</div>
            <div className="row">
              <button className="btn grow" onClick={() => setTeach(null)}>Lascia stare</button>
              <button className="btn primary grow" onClick={repeat}>🗣️ Ripeti «{teach.w}»</button>
            </div>
          </div>
        ) : (
          <form className="row" onSubmit={(e) => { e.preventDefault(); startTeach(); }}>
            <input className="input grow" value={draft} maxLength={WORD_MAX} placeholder="Un nome, un saluto, «Ti amo»…" aria-label="Parola da insegnare" onChange={(e) => setDraft(e.target.value)} />
            <button className="btn primary" disabled={!cleanWord(draft)}>Insegna</button>
          </form>
        )}
        {words.length > 0 && (
          <div className="chips">
            {words.map((w) => (
              <span key={w} className="chip word-chip">
                <button className="link" onClick={() => { play('chirp'); say(parrot(w), 2400); }} aria-label={`Fai dire a Pippo ${w}`}>💬 {w}</button>
                <button className="word-x" aria-label={`Fai dimenticare ${w}`} onClick={() => forgetWord(w)}>×</button>
              </span>
            ))}
          </div>
        )}
        <p className="tiny muted" style={{ margin: 0 }}>Le parole che impara le ripete da solo ogni tanto, quando parla dalla barra in basso. All’inizio ne ricorda 3: ogni livello di amicizia gliene fa ricordare una in più.</p>
      </div>

      <h3 style={{ marginTop: 6 }}>🛋️ Arreda la casetta</h3>
      <div className="row between">
        <span className="small muted">{got} arredi su {DECOR.length} · ✨ {s.core.dust} polvere</span>
        <button className="btn sm" onClick={() => setWardrobe(true)}>👒 Vesti Pippo</button>
      </div>

      <div className="chips scroll">
        {DECOR_SLOTS.map((x) => (
          <button key={x.id} className={`chip ${slot === x.id ? 'on' : ''}`} onClick={() => setSlot(x.id)}>{x.label}</button>
        ))}
      </div>
      <div className="decor-grid">
        {DECOR.filter((x) => x.slot === slot).map((x) => {
          const have = hasDecor(s, x);
          const [v, max] = decorProgress(s, x);
          const canBuy = x.unlock.kind === 'dust' && !have && s.core.dust >= x.unlock.n;
          return (
            <button
              key={x.id}
              className={`decor-tile ${on[slot] === x.id ? 'on' : ''} ${have ? '' : 'locked'}`}
              aria-label={`${x.name}${have ? '' : ' (bloccato)'}`}
              onClick={() => {
                if (have) { placeDecor(slot, x.id); play('pop'); }
                else if (canBuy) { if (buyDecor(x.id)) { placeDecor(slot, x.id); play('sparkle'); } }
                else play('error');
              }}
            >
              <span className="decor-prev" style={x.bg ? { background: x.bg } : undefined}>{hasArt(x.id) ? <DecorArt id={x.id} className="prev-art" preview /> : x.emoji}</span>
              <b className="tiny">{x.name}</b>
              {!have && (
                <>
                  <span className="tiny muted">{unlockLabel(x.unlock)}</span>
                  {canBuy ? <span className="chip tiny on">Compra</span> : <div className="progress thin"><i style={{ width: `${Math.min(1, v / max) * 100}%` }} /></div>}
                </>
              )}
            </button>
          );
        })}
      </div>

      {pick !== null && <ShelfSheet spot={pick} onClose={() => setPick(null)} />}
      {wardrobe && <WardrobeSheet onClose={() => setWardrobe(false)} />}
    </div>
  );
}

function ShelfSheet({ spot, onClose }: { spot: number; onClose: () => void }) {
  const s = useStore();
  const shelf = s.core.house?.shelf ?? [];
  const R = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
  const mine = ITEMS.filter((it) => s.core.owned[it.id]).sort((a, b) => R.indexOf(a.rarity) - R.indexOf(b.rarity));
  return (
    <Sheet title="Cosa metti sulla mensola?" onClose={onClose}>
      {shelf[spot] && <button className="btn ghost block" onClick={() => { placeOnShelf(spot, null); onClose(); }}>Togli dalla mensola</button>}
      {mine.length === 0 ? (
        <p className="muted">Non hai ancora collezionabili: completa le cose da fare e apri le capsule!</p>
      ) : (
        <div className="items-grid">
          {mine.map((it) => (
            <CollectibleCard key={it.id} item={it} shiny={s.core.owned[it.id].shiny > 0} onClick={() => { placeOnShelf(spot, it.id); play('pop'); onClose(); }} />
          ))}
        </div>
      )}
    </Sheet>
  );
}

const barColor = (n: number) => (n < 25 ? 'var(--out)' : n < 50 ? 'var(--d-hard)' : 'var(--in)');

/** Palline che rimbalzano nella stanza: prendile prima che spariscano. */
function BallGame({ onEnd, onCatch }: { onEnd: (caught: number) => void; onCatch: () => void }) {
  const [i, setI] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [hit, setHit] = useState(false);
  const caught = useRef(0);
  const done = useRef(false);
  useEffect(() => {
    if (i >= BALLS) {
      if (!done.current) { done.current = true; onEnd(caught.current); }
      return;
    }
    setHit(false);
    setPos({ x: 12 + Math.random() * 70, y: 18 + Math.random() * 55 });
    const t = setTimeout(() => setI((n) => n + 1), 1150);
    return () => clearTimeout(t);
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps
  if (i >= BALLS) return null;
  return (
    <>
      <span className="ball-count" aria-live="polite">🎾 {caught.current} · {BALLS - i} rimaste</span>
      <button
        key={i}
        className={`toy-ball ${hit ? 'hit' : ''}`}
        style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
        aria-label="Prendi la pallina"
        onPointerDown={() => {
          if (hit) return;
          setHit(true);
          caught.current += 1;
          onCatch();
          setTimeout(() => setI((n) => n + 1), 250);
        }}
      >🎾</button>
    </>
  );
}

/** Bolle di sapone su Pippo: scoppiale tutte (anche strofinando col dito). */
function Bath({ onDone }: { onDone: () => void }) {
  const [bubbles] = useState(() => Array.from({ length: 10 }, (_, i) => ({ id: i, x: 26 + Math.random() * 48, y: 38 + Math.random() * 44, s: 0.7 + Math.random() * 0.5 })));
  const [popped, setPopped] = useState<number[]>([]);
  const pop = (id: number) => {
    if (popped.includes(id)) return;
    play('pop');
    const next = [...popped, id];
    setPopped(next);
    if (next.length === bubbles.length) setTimeout(onDone, 250);
  };
  return (
    <div
      className="bath"
      onPointerMove={(e) => {
        if (e.buttons === 0 && e.pointerType === 'mouse') return;
        const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
        const id = el?.dataset.bubble;
        if (id) pop(Number(id));
      }}
    >
      <span className="ball-count">🫧 Strofina via la schiuma · {popped.length}/{bubbles.length}</span>
      {bubbles.map((b) => (
        <span
          key={b.id}
          data-bubble={b.id}
          className={`foam ${popped.includes(b.id) ? 'gone' : ''}`}
          style={{ left: `${b.x}%`, top: `${b.y}%`, transform: `translate(-50%, -50%) scale(${b.s})` }}
          onPointerDown={() => pop(b.id)}
        >🫧</span>
      ))}
    </div>
  );
}
