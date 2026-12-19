import { lazy, Suspense } from 'react';
import { useStore } from '../lib/store';
import { CAPSULES } from '../lib/rewards';
import { isDoneOn, tasksForDay } from '../lib/tasks';
import { today } from '../lib/dates';
import { scratchUnlocked } from '../lib/fun';
import { IconBack } from '../components/Icons';
import { Section } from '../components/Ui';
import type { Nav } from '../App';

const Water = lazy(() => import('../games/Water'));
const Piggy = lazy(() => import('../games/Piggy'));
const Mood = lazy(() => import('../games/Mood'));
const Bubbles = lazy(() => import('../games/Bubbles'));
const Breathe = lazy(() => import('../games/Breathe'));
const Focus = lazy(() => import('../games/Focus'));
const Capsules = lazy(() => import('../games/Capsules'));
const Sleep = lazy(() => import('../games/Sleep'));
const Steps = lazy(() => import('../games/Steps'));
const Fruit = lazy(() => import('../games/Fruit'));
const Balloon = lazy(() => import('../games/Balloon'));
const Dice = lazy(() => import('../games/Dice'));
const Duo = lazy(() => import('../games/Duo'));
const Suitcase = lazy(() => import('../games/Suitcase'));
const Pantry = lazy(() => import('../games/Pantry'));
const House = lazy(() => import('../games/House'));
const Maint = lazy(() => import('../games/Maint'));
const Wishes = lazy(() => import('../games/Wishes'));
const Run = lazy(() => import('../games/Run'));
const Scratch = lazy(() => import('../games/Scratch'));

export type GameId = 'capsules' | 'bubbles' | 'water' | 'piggy' | 'mood' | 'focus' | 'breathe' | 'sleep' | 'steps' | 'fruit' | 'balloon' | 'dice' | 'reflex' | 'tris' | 'memory' | 'wheel' | 'suitcase' | 'pantry' | 'maint' | 'wishes' | 'house' | 'run' | 'runduo' | 'scratch';
export const DUO_GAMES: GameId[] = ['runduo', 'wheel', 'reflex', 'tris', 'memory'];
/** Strumenti che si aprono come i giochi ma non compaiono nella griglia. */
export const TOOLS: GameId[] = ['pantry', 'maint', 'wishes', 'house'];

export const GAMES: { id: GameId; emoji: string; name: string; desc: string; logs: string; colors: [string, string] }[] = [
  { id: 'capsules', emoji: '🎰', name: 'Macchina delle capsule', desc: 'Gira la manovella e scopri i collezionabili', logs: 'Collezione', colors: ['#ff6fb1', '#7c5cff'] },
  { id: 'scratch', emoji: '🎟️', name: 'Gratta e vinci', desc: 'Un biglietto al giorno: fai una cosa da fare e gratta', logs: 'Premi del giorno', colors: ['#ffd43b', '#e64980'] },
  { id: 'run', emoji: '🏃', name: 'Pippo Run', desc: 'Salta vasi e gatti, raccogli semi', logs: 'Semi per Pippo', colors: ['#69db7c', '#1971c2'] },
  { id: 'bubbles', emoji: '🫧', name: 'Scoppia le bolle', desc: 'Spunta le cose di oggi', logs: 'Cose da fare', colors: ['#4dabf7', '#22d3ee'] },
  { id: 'dice', emoji: '🎲', name: 'Dado delle sfide', desc: 'Tira e accetta una piccola sfida', logs: 'Cose da fare', colors: ['#ff8787', '#c2255c'] },
  { id: 'steps', emoji: '👟', name: 'Contapassi', desc: 'Gira le rotelle del contachilometri', logs: 'Passi', colors: ['#ffa94d', '#e8590c'] },
  { id: 'fruit', emoji: '🧺', name: 'Cesto della frutta', desc: 'Metti nel cesto quello che hai mangiato', logs: 'Frutta e verdura', colors: ['#8ce99a', '#2f9e44'] },
  { id: 'balloon', emoji: '🎈', name: 'Palloncino', desc: 'Gonfialo fino all’obiettivo e fallo scoppiare', logs: 'Tutti gli obiettivi', colors: ['#f783ac', '#ae3ec9'] },
  { id: 'water', emoji: '🥤', name: 'Riempi il bicchiere', desc: 'Versa e fermati sulla linea', logs: 'Acqua', colors: ['#339af0', '#3b5bdb'] },
  { id: 'piggy', emoji: '🐷', name: 'Salvadanaio', desc: 'Metti da parte i risparmi sulla tua carta, o segna spese ed entrate', logs: 'Risparmi e soldi', colors: ['#ffa8a8', '#f06595'] },
  { id: 'mood', emoji: '🎡', name: 'Ruota dell’umore', desc: 'Gira fino a come ti senti', logs: 'Umore', colors: ['#ffd43b', '#ff922b'] },
  { id: 'suitcase', emoji: '🧳', name: 'Prepara la valigia', desc: 'Riempila fino a chiuderla', logs: 'Viaggi', colors: ['#38d9a9', '#1c7ed6'] },
  { id: 'house', emoji: '🏠', name: 'Casetta di Pippo', desc: 'Accudisci Pippo e arreda la sua casa', logs: 'Pippo', colors: ['#ffd8a8', '#f783ac'] },
  { id: 'pantry', emoji: '🥫', name: 'Scadenze in cucina', desc: 'Fotografa e non buttare niente', logs: 'Cibi e bevande', colors: ['#ffd43b', '#f76707'] },
  { id: 'maint', emoji: '🔧', name: 'Scadenze e manutenzioni', desc: 'Bollo, revisione, documenti', logs: 'Scadenze', colors: ['#868e96', '#495057'] },
  { id: 'wishes', emoji: '🎁', name: 'Lista dei desideri', desc: 'Aspetta prima di comprare', logs: 'Soldi', colors: ['#f72585', '#ffd166'] },
  { id: 'focus', emoji: '🌱', name: 'Piantina del focus', desc: 'Concentrati e falla crescere', logs: 'Focus', colors: ['#51cf66', '#2b8a3e'] },
  { id: 'breathe', emoji: '🌬️', name: 'Respira', desc: 'Un minuto di calma guidata', logs: 'Pausa', colors: ['#63e6be', '#1098ad'] },
  { id: 'sleep', emoji: '🌙', name: 'Luna del sonno', desc: 'Quanto hai dormito?', logs: 'Sonno', colors: ['#7048e8', '#1b1446'] },
  { id: 'runduo', emoji: '🏃', name: 'Pippo Run in due', desc: 'Una corsa a testa: vince chi fa più punti', logs: 'Spese divise e lista', colors: ['#69db7c', '#5f3dc4'] },
  { id: 'wheel', emoji: '🎡', name: 'Chi tocca?', desc: 'La ruota sceglie chi paga o chi lava i piatti', logs: 'Spese divise e lista', colors: ['#ff6fb1', '#f59f00'] },
  { id: 'reflex', emoji: '⚡', name: 'Duello dei riflessi', desc: 'Telefono in mezzo: tocca appena diventa verde', logs: 'Spese divise e lista', colors: ['#40c057', '#0b7285'] },
  { id: 'tris', emoji: '❌', name: 'Tris', desc: 'Tre in fila, a turno sullo stesso telefono', logs: 'Spese divise e lista', colors: ['#748ffc', '#5f3dc4'] },
  { id: 'memory', emoji: '🃏', name: 'Memory in due', desc: 'Trova le coppie di collezionabili a turno', logs: 'Spese divise e lista', colors: ['#ffa94d', '#d6336c'] },
];

export default function Games({ nav }: { nav: Nav }) {
  const s = useStore();
  const t = today();
  const caps = CAPSULES.reduce((n, c) => n + s.core.capsules[c], 0);
  const todo = tasksForDay(s.tasks, t).filter((x) => !isDoneOn(x, t)).length;
  const badge: Partial<Record<GameId, string>> = {
    capsules: caps ? `${caps} da aprire` : '',
    bubbles: todo ? `${todo} bolle` : '',
    water: `${s.days[t]?.water ?? 0} ml`,
    focus: s.days[t]?.focusMin ? `${s.days[t]!.focusMin} min` : '',
    suitcase: s.trips.filter((x) => x.from && x.from >= t).length ? `${s.trips.filter((x) => x.from && x.from >= t).length} in arrivo` : '',
    scratch: s.core.scratch?.d === t && s.core.scratch.done ? 'Domani' : scratchUnlocked(s, t) ? 'Pronto! 🎉' : '🔒',
    run: s.core.run?.best ? `Record ${s.core.run.best}` : '',
    steps: s.days[t]?.goals?.steps ? `${s.days[t]!.goals!.steps.toLocaleString('it-IT')}` : '',
  };
  const tile = (g: (typeof GAMES)[number], wide = false) => (
    <button key={g.id} className={`game-tile ${wide ? 'wide' : ''}`} style={{ background: `linear-gradient(145deg, ${g.colors[0]}, ${g.colors[1]})` }} onClick={() => nav.game(g.id)}>
      {badge[g.id] && <span className="tag">{badge[g.id]}</span>}
      <span className="ge">{g.emoji}</span>
      <div style={wide ? { flex: 1, marginLeft: 14 } : undefined}>
        <h3>{g.name}</h3>
        <p>{g.desc}</p>
        {g.logs && !DUO_GAMES.includes(g.id) && <p style={{ marginTop: 4, opacity: 0.8 }}>Segna: {g.logs}</p>}
      </div>
    </button>
  );
  const byId = (id: GameId) => GAMES.find((g) => g.id === id)!;
  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <div className="screen">
      <div>
        <h1>Giochi</h1>
        <p className="muted">{GAMES.length - TOOLS.length} giochi: ognuno segna qualcosa nell’app e ti fa guadagnare punti.</p>
      </div>
      <div className="chips scroll game-jump">
        {GROUPS.map((gr) => <button key={gr.id} className="chip" onClick={() => jump(`g-${gr.id}`)}>{gr.icon} {gr.title}</button>)}
      </div>
      {GROUPS.map((gr) => (
        <div key={gr.id} className="col" style={{ gap: 12 }}>
          <Section id={`g-${gr.id}`} icon={gr.icon} title={gr.title} hint={gr.hint} />
          <div className="game-grid">{gr.ids.map((id, i) => tile(byId(id), gr.ids.length % 2 === 1 && i === 0))}</div>
        </div>
      ))}
    </div>
  );
}

/** I giochi divisi per cosa servono. */
const GROUPS: { id: string; icon: string; title: string; hint: string; ids: GameId[] }[] = [
  { id: 'prizes', icon: '🎁', title: 'Premi', hint: 'Apri le capsule e gratta il biglietto del giorno.', ids: ['capsules', 'scratch'] },
  { id: 'health', icon: '💧', title: 'Salute', hint: 'Segna acqua, passi, frutta, sonno e gli altri obiettivi.', ids: ['water', 'steps', 'fruit', 'balloon', 'sleep', 'breathe'] },
  { id: 'mind', icon: '🧠', title: 'Testa e umore', hint: 'Concentrati e racconta come stai.', ids: ['focus', 'mood'] },
  { id: 'todo', icon: '✅', title: 'Cose da fare e soldi', hint: 'Spunta le cose di oggi, metti da parte, prepara i viaggi.', ids: ['bubbles', 'dice', 'piggy', 'suitcase'] },
  { id: 'play', icon: '🕹️', title: 'Solo per giocare', hint: 'Corri con Pippo e raccogli semi per la sua pappa.', ids: ['run'] },
  { id: 'duo', icon: '👫', title: 'In due', hint: 'Sullo stesso telefono. Chi perde paga o fa una faccenda: finisce da solo in «Insieme».', ids: DUO_GAMES },
];

export function GameScreen({ id, arg, onClose, nav }: { id: GameId; arg?: string; onClose: () => void; nav: Nav }) {
  const g = GAMES.find((x) => x.id === id)!;
  const C = { water: Water, piggy: Piggy, mood: Mood, breathe: Breathe, focus: Focus, capsules: Capsules, sleep: Sleep, steps: Steps, fruit: Fruit, dice: Dice, suitcase: Suitcase, pantry: Pantry, maint: Maint, wishes: Wishes, house: House, run: Run, scratch: Scratch, runduo: null, bubbles: null, balloon: null, reflex: null, tris: null, memory: null, wheel: null }[id];
  return (
    <div className="game-screen" role="dialog" aria-modal="true" aria-label={g.name}>
      <div className="row">
        <button className="icon-btn" aria-label="Indietro" onClick={onClose}><IconBack /></button>
        <h2 className="grow">{g.emoji} {g.name}</h2>
      </div>
      <Suspense fallback={<div className="stage">⏳</div>}>
        {DUO_GAMES.includes(id) ? <Duo kind={id as 'reflex'} /> : id === 'bubbles' ? <Bubbles onNewTask={() => nav.newTask()} /> : id === 'balloon' ? <Balloon goalId={arg} /> : id === 'piggy' ? <Piggy jar={arg} /> : C ? <C /> : null}
      </Suspense>
    </div>
  );
}
