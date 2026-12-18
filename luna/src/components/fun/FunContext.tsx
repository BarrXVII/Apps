import { createContext, useContext } from 'react';
import { DEFAULT_FUN, type FunData } from '../../lib/fun';

export interface FunCtx {
  fun: FunData;
  /** Aggiorna i dati partendo sempre dall'ultima versione salvata. */
  update: (fn: (f: FunData) => FunData) => void;
  /** Consiglio legato alla fase di oggi (ciclo o gravidanza). */
  tip: { title: string; text: string } | null;
  openTool: (id: ToolId) => void;
}

export type ToolId = 'breathing' | 'quiz' | 'memory' | 'bubbles' | 'word' | 'gratitude' | 'habits' | 'water';

export const FunContext = createContext<FunCtx>({ fun: DEFAULT_FUN, update: () => {}, tip: null, openTool: () => {} });
export const useFun = () => useContext(FunContext);
