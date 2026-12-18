// Backup in un file JSON: esportazione e lettura.
import { saveFile } from './download';
import { act, getState, toast } from './store';
import { joinState, splitState } from './storage';
import { today } from './dates';
import type { State } from './types';

export async function exportBackup() {
  const data = JSON.stringify({ app: 'spunta', version: 1, exportedAt: new Date().toISOString(), state: getState() }, null, 1);
  const ok = await saveFile(`spunta-backup-${today()}.json`, data, 'application/json');
  if (ok) act((s) => void (s.core.lastExport = today()));
  toast(ok ? 'Backup salvato' : 'Non è stato possibile salvare il file', ok ? '💾' : '⚠️');
  return ok;
}

/** Legge un file di backup; null se non è valido. */
export async function readBackup(f: File): Promise<State | null> {
  try {
    const raw = JSON.parse(await f.text());
    if (raw?.app !== 'spunta' || !raw.state?.core) return null;
    return joinState(JSON.parse(JSON.stringify(splitState(raw.state as State))));
  } catch {
    return null;
  }
}
