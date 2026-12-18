// Azioni che entrano ed escono dalla modalità gravidanza.
import { confirmDialog } from '../components/Confirm';
import { dateDialog, messageDialog } from '../components/Dialogs';
import { addDays, diffDays, formatShort, today } from './dates';
import { saveSettings } from './db';
import { dueFromLmp, newPregnancy, pregnancyStatus } from './pregnancy';
import type { CycleStats } from './cycle';
import type { Settings } from './types';

/** Chiede la data dell'ultimo ciclo (precompilata) e attiva la modalità. */
export async function activatePregnancy(settings: Settings, stats: CycleStats): Promise<boolean> {
  const t = today();
  const last = stats.starts[stats.starts.length - 1];
  const initial = last && diffDays(last, t) >= 0 && diffDays(last, t) < 300 ? last : addDays(t, -28);
  const lmp = await dateDialog({
    title: '🤰 Modalità gravidanza',
    body: (
      <>
        <p>Luna si trasforma: settimana per settimana, diario, visite ed esami e strumenti per la gravidanza. I dati del ciclo restano al sicuro.</p>
        <p className="muted small">
          Le settimane si contano dal primo giorno dell'ultimo ciclo, come fanno i medici{last ? ` (in Luna: ${formatShort(last)})` : ''}. Potrai correggere la data con quella del ginecologo o dell'ecografia.
        </p>
      </>
    ),
    label: "Primo giorno dell'ultimo ciclo",
    confirm: 'Attiva',
    initial,
    max: t,
  });
  if (!lmp) return false;
  const st = pregnancyStatus({ ...newPregnancy(lmp), dueDate: dueFromLmp(lmp) });
  if (st.gaDays > 43 * 7) {
    await messageDialog('Data da controllare', <p>Con questa data la gravidanza sarebbe oltre le 43 settimane. Controlla il giorno e riprova.</p>);
    return false;
  }
  await saveSettings({ ...settings, pregnancy: newPregnancy(lmp) });
  return true;
}

/** "Ho sbagliato": torna esattamente a prima, cancellando i dati della gravidanza. */
export async function undoPregnancy(settings: Settings, ask: boolean): Promise<boolean> {
  const p = settings.pregnancy;
  if (!p) return false;
  const hasData = Object.keys(p.diary).length || Object.keys(p.checklist).length || p.kicks.length || p.contractions.length || p.weights.length;
  if (ask || hasData) {
    const ok = await confirmDialog(
      hasData
        ? 'Tornare alla modalità ciclo? Diario, visite, movimenti, contrazioni e peso della gravidanza verranno cancellati.'
        : 'Tornare alla modalità ciclo come prima?',
      'Torna al ciclo',
      !!hasData
    );
    if (!ok) return false;
  }
  const { pregnancy: _drop, ...rest } = settings;
  void _drop;
  await saveSettings(rest);
  return true;
}

/** Fine della gravidanza (nascita o interruzione): la cronologia resta, il ciclo riprende. */
export async function endPregnancy(settings: Settings, outcome: 'birth' | 'loss'): Promise<boolean> {
  const p = settings.pregnancy;
  if (!p) return false;
  const end = await dateDialog(
    outcome === 'birth'
      ? { title: '🎉 È nato il bambino', body: <p>Che bella notizia! Indica il giorno della nascita.</p>, label: 'Data di nascita', confirm: 'Conferma', max: today() }
      : {
          title: 'Gravidanza interrotta',
          body: <p>Ci dispiace tantissimo. Se te la senti, indica il giorno: Luna lo usa solo per far ripartire il calendario del ciclo.</p>,
          label: 'Data',
          confirm: 'Conferma',
          max: today(),
        }
  );
  if (!end) return false;
  await saveSettings({
    ...settings,
    pregnancy: undefined,
    pregnancyHistory: [...(settings.pregnancyHistory ?? []), { lmp: p.lmp, end, outcome }],
    cycleResumeFrom: end,
  });
  if (outcome === 'birth') {
    await messageDialog(
      'Congratulazioni 💜',
      <>
        <p>Luna torna alla modalità ciclo. Il primo ciclo dopo il parto può arrivare dopo qualche settimana o dopo diversi mesi, soprattutto se allatti.</p>
        <p className="muted small">Quando arriva, segna il primo giorno: le previsioni ripartiranno da lì. Ricorda che si può rimanere incinta anche prima del primo ciclo.</p>
      </>,
      'Grazie'
    );
  } else {
    await messageDialog(
      'Ti siamo vicini 🤍',
      <>
        <p>Prenditi tutto il tempo che ti serve. Quello che provi è normale, qualunque cosa sia.</p>
        <p className="muted small">
          Di solito il ciclo torna dopo 4–6 settimane: quando arriva, segnalo e le previsioni ripartiranno. Se hai febbre, dolore forte o perdite abbondanti, contatta subito un medico. Il consultorio e il tuo medico possono aiutarti anche solo per parlarne.
        </p>
      </>,
      'Chiudi'
    );
  }
  return true;
}
