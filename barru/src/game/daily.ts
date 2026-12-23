// Incarichi della bacheca di Pietranera: tre al giorno, uguali per tutto il giorno (nascono dalla data),
// adatti alla fama della compagnia. Si completano giocando normalmente e si riscuotono alla bacheca.
import { REGIONS, type RegionId } from './overworld';
import { ENEMY_BY_ID } from './enemies';

export type DailyKind = 'uccidi' | 'tipo' | 'pesca' | 'bauli' | 'cucina' | 'notte' | 'eventi';

export interface DailyTask {
  id: string;
  kind: DailyKind;
  /** tipo di mostro o regione, per gli incarichi che lo chiedono */
  arg?: string;
  goal: number;
  n: number;
  coins: number;
  xp: number;
  /** oggetto in premio (oltre alle monete) */
  item?: string;
  claimed: boolean;
}

export interface DailyState {
  day: string;
  tasks: DailyTask[];
}

function hash(s: string): number {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** Le regioni che la compagnia può affrontare con questa fama. */
function regionsFor(fame: number): RegionId[] {
  const ok = (Object.keys(REGIONS) as RegionId[]).filter((r) => r !== 'mare' && REGIONS[r].enemies.length && REGIONS[r].tier <= fame + 1);
  return ok.length ? ok : ['prati'];
}

const PRIZES = ['pozione-grande', 'pozione-forza', 'pozione-pietra', 'pozione-furia', 'idromele', 'carne', 'stufato', 'vino'];

/** I tre incarichi di oggi (se il giorno è cambiato se ne fanno di nuovi). */
export function dailyTasks(day: string, fame: number): DailyTask[] {
  let seed = hash(`${day}:bacheca`);
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const regs = regionsFor(fame);
  const kinds: DailyKind[] = ['tipo', 'uccidi', 'pesca', 'bauli', 'cucina', 'notte', 'eventi'];
  const picked: DailyKind[] = [];
  // il primo è sempre una caccia, gli altri a caso senza ripetere
  picked.push(rnd() < 0.6 ? 'tipo' : 'uccidi');
  while (picked.length < 3) {
    const k = kinds[Math.floor(rnd() * kinds.length)];
    if (!picked.includes(k) && !(k === 'tipo' && picked.includes('uccidi')) && !(k === 'uccidi' && picked.includes('tipo'))) picked.push(k);
  }
  const scale = 1 + Math.min(fame, 25) * 0.12;
  return picked.map((kind, i) => {
    const t: DailyTask = { id: `${day}-${i}`, kind, goal: 1, n: 0, coins: 0, xp: 0, claimed: false };
    if (kind === 'tipo') {
      const r = regs[Math.floor(rnd() * regs.length)];
      const pool = [...new Set(REGIONS[r].enemies)];
      t.arg = pool[Math.floor(rnd() * pool.length)];
      t.goal = 6 + Math.floor(rnd() * 5);
      t.coins = Math.round(60 * scale);
    } else if (kind === 'uccidi') {
      t.arg = regs[Math.floor(rnd() * regs.length)];
      t.goal = 12 + Math.floor(rnd() * 8);
      t.coins = Math.round(70 * scale);
    } else if (kind === 'pesca') {
      t.goal = 3 + Math.floor(rnd() * 3);
      t.coins = Math.round(50 * scale);
    } else if (kind === 'bauli') {
      t.goal = 2 + Math.floor(rnd() * 2);
      t.coins = Math.round(55 * scale);
    } else if (kind === 'cucina') {
      t.goal = 2;
      t.coins = Math.round(45 * scale);
    } else if (kind === 'notte') {
      t.goal = 8 + Math.floor(rnd() * 5);
      t.coins = Math.round(80 * scale);
    } else {
      t.goal = 1;
      t.coins = Math.round(90 * scale);
    }
    t.xp = Math.round(t.coins * 0.9);
    if (rnd() < 0.5) t.item = PRIZES[Math.floor(rnd() * PRIZES.length)];
    return t;
  });
}

/** Lo stato di oggi: se il giorno salvato è vecchio, nuovi incarichi. */
export function ensureDaily(cur: DailyState | undefined, day: string, fame: number): DailyState {
  if (cur && cur.day === day) return cur;
  return { day, tasks: dailyTasks(day, fame) };
}

export interface DailyEvent {
  kind: 'uccisione' | 'pesca' | 'baule' | 'cucina' | 'evento';
  enemy?: string;
  region?: RegionId;
  night?: boolean;
}

/** Fa avanzare gli incarichi; restituisce quelli appena completati. */
export function dailyProgress(st: DailyState | undefined, e: DailyEvent): DailyTask[] {
  if (!st) return [];
  const done: DailyTask[] = [];
  for (const t of st.tasks) {
    if (t.n >= t.goal) continue;
    let hit = false;
    if (e.kind === 'uccisione') {
      if (t.kind === 'tipo' && e.enemy === t.arg) hit = true;
      if (t.kind === 'uccidi' && e.region === t.arg) hit = true;
      if (t.kind === 'notte' && e.night) hit = true;
    } else if (e.kind === 'pesca') hit = t.kind === 'pesca';
    else if (e.kind === 'baule') hit = t.kind === 'bauli';
    else if (e.kind === 'cucina') hit = t.kind === 'cucina';
    else if (e.kind === 'evento') hit = t.kind === 'eventi';
    if (!hit) continue;
    t.n++;
    if (t.n >= t.goal) done.push(t);
  }
  return done;
}

export function taskText(t: DailyTask): string {
  switch (t.kind) {
    case 'tipo':
      return `Caccia: sconfiggi ${t.goal} ${ENEMY_BY_ID[t.arg!]?.name ?? t.arg}`;
    case 'uccidi':
      return `Ripulisci: ${t.goal} mostri in ${REGIONS[t.arg as RegionId]?.name ?? t.arg}`;
    case 'pesca':
      return `Pesca ${t.goal} pesci`;
    case 'bauli':
      return `Apri ${t.goal} bauli nel mondo`;
    case 'cucina':
      return `Cucina ${t.goal} piatti a casa`;
    case 'notte':
      return `Ronda notturna: ${t.goal} mostri di notte`;
    case 'eventi':
      return 'Aiuta in un evento: carovana, mercante o mostro antico';
  }
}
