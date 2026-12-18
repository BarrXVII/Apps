import { useState } from 'react';
import type { Analysis } from '../lib/analyze';
import { errorLevel, type ElaResult } from '../lib/ela';
import { SOURCE_LABEL } from '../lib/sources';
import { FileButton } from './Picker';
import Checklist from './Checklist';

const FORMAT: Record<string, string> = { jpeg: 'JPEG', png: 'PNG', webp: 'WebP', heic: 'HEIC', avif: 'AVIF', gif: 'GIF', altro: 'altro' };

function when(v?: string) {
  if (!v) return undefined;
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
}

function kb(n: number) {
  return n > 1_000_000 ? `${(n / 1_000_000).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1000))} KB`;
}

function Row({ k, v }: { k: string; v?: string | null }) {
  if (!v) return null;
  return (
    <div className="row">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function Section({ title, badge, children, open = false }: { title: string; badge?: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="card section" open={open}>
      <summary>
        <span>{title}</span>
        {badge && <span className="badge">{badge}</span>}
      </summary>
      <div className="body">{children}</div>
    </details>
  );
}

const SEARCH = [
  { name: 'Google Lens', url: 'https://lens.google.com/', tip: 'tocca l’icona della fotocamera e carica la foto' },
  { name: 'TinEye', url: 'https://tineye.com/', tip: 'trova la prima volta che è apparsa online' },
  { name: 'Bing', url: 'https://www.bing.com/visualsearch', tip: 'ricerca visiva di Microsoft' },
  { name: 'Yandex', url: 'https://yandex.com/images/', tip: 'ottima con volti e luoghi' },
];

export default function Report({ a, onNew, onPick }: { a: Analysis; onNew: () => void; onPick: (f: File) => void }) {
  const { verdict: v, c2pa: c, meta: m } = a;
  const [ela, setEla] = useState<ElaResult | null>(null);
  const [elaBusy, setElaBusy] = useState(false);
  const [elaErr, setElaErr] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  async function runEla() {
    setElaBusy(true);
    setElaErr(null);
    try {
      setEla(await errorLevel(a.file));
    } catch {
      setElaErr('Questo browser non riesce ad aprire il formato della foto. Prova con un JPG o un PNG.');
    } finally {
      setElaBusy(false);
    }
  }

  async function share() {
    try {
      await navigator.share({ files: [a.file], title: 'Foto da controllare' });
    } catch {
      /* annullato */
    }
  }
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [a.file] });

  return (
    <div className="report">
      <div className="preview card">
        <img src={a.url} alt="La foto che stai controllando" />
        <p className="fileinfo">
          {a.file.name || 'immagine'} · {FORMAT[m.format]} · {kb(a.size)}
          {m.width && m.height ? ` · ${m.width}×${m.height}` : ''}
        </p>
      </div>

      <section className={`verdict card tone-${v.tone}`} aria-live="polite">
        <div className="vhead">
          <span className="vemoji" aria-hidden>
            {v.emoji}
          </span>
          <h2>{v.title}</h2>
        </div>
        <p>{v.summary}</p>
        {v.points.length > 0 && (
          <ul>
            {v.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </section>

      <Section title="Certificato di origine" badge={c.found ? (c.tampered ? 'manomesso' : 'presente') : c.unreadable ? 'illeggibile' : 'assente'} open={c.found}>
        {c.found ? (
          <>
            <p className="muted">
              Le <b>Content Credentials</b> (standard C2PA) sono come un’etichetta firmata digitalmente: dicono chi ha creato il file, con cosa, e
              quali modifiche ha subito. Le usano Adobe, OpenAI, Google, Microsoft, Samsung, Leica, Sony e altri.
            </p>
            <dl>
              <Row k="Firmato da" v={c.signer} />
              <Row k="Emesso da" v={c.signerOrg} />
              <Row k="Programma" v={c.generator} />
              <Row k="Data firma" v={when(c.signedAt)} />
              <Row k="Integrità" v={c.tampered ? '⛔ Il file è stato cambiato dopo la firma' : '✅ Il file non è stato toccato dopo la firma'} />
              <Row
                k="Certificato"
                v={c.trusted ? '✅ Autorità riconosciuta' : c.trustChecked ? '⚠️ Non tra quelli riconosciuti' : 'Non verificato (serve internet)'}
              />
            </dl>
            {c.sources.length > 0 && (
              <div className="chips">
                {c.sources.map((s) => (
                  <span key={s} className={`chip src-${s}`}>
                    {SOURCE_LABEL[s]}
                  </span>
                ))}
              </div>
            )}
            {c.actions.length > 0 && (
              <>
                <h4>Storia del file</h4>
                <ol className="timeline">
                  {c.actions.map((x, i) => (
                    <li key={i}>
                      <b>{x.label}</b>
                      {x.software && <span className="muted"> con {x.software}</span>}
                      {x.source && <span className="muted"> · {SOURCE_LABEL[x.source].toLowerCase()}</span>}
                    </li>
                  ))}
                </ol>
              </>
            )}
            {c.ingredients.length > 0 && (
              <>
                <h4>Immagini usate</h4>
                <ul className="plain">
                  {c.ingredients.map((g, i) => (
                    <li key={i}>
                      {g.relationship}: <b>{g.title}</b>
                      {g.sources.length > 0 && <span className="muted"> ({g.sources.map((s) => SOURCE_LABEL[s].toLowerCase()).join(', ')})</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {c.tamperCodes.length > 0 && <p className="muted small">Codici di controllo: {c.tamperCodes.join(', ')}</p>}
          </>
        ) : (
          <p className="muted">
            {c.unreadable
              ? 'Il file sembra contenere un certificato di origine, ma non si riesce a leggerlo (forse è danneggiato o in un formato non ancora supportato).'
              : 'Nessun certificato di origine. È normale: oggi solo una parte delle immagini lo ha, e i social spesso lo cancellano. La sua assenza non dice nulla sulla foto.'}
          </p>
        )}
      </Section>

      <Section title="Dati nascosti (metadati)" badge={m.empty ? 'vuoti' : m.gps ? 'c’è la posizione' : 'presenti'} open={!c.found && !m.empty}>
        {m.empty ? (
          <p className="muted">Il file non contiene metadati utili. Succede quasi sempre con le foto passate da WhatsApp, Instagram, Facebook, Telegram o X, e con gli screenshot.</p>
        ) : (
          <dl>
            <Row k="Fotocamera" v={m.camera} />
            <Row k="Obiettivo" v={m.lens} />
            <Row k="Data" v={when(m.takenAt)} />
            <Row k="Programma" v={m.software} />
            {m.gps && (
              <div className="row">
                <dt>Posizione</dt>
                <dd>
                  <a href={`https://www.openstreetmap.org/?mlat=${m.gps.lat}&mlon=${m.gps.lon}#map=16/${m.gps.lat}/${m.gps.lon}`} target="_blank" rel="noreferrer">
                    {m.gps.lat.toFixed(5)}, {m.gps.lon.toFixed(5)} ↗
                  </a>
                </dd>
              </div>
            )}
          </dl>
        )}
        {m.gps && (
          <p className="warn">
            📍 Questa foto contiene il punto esatto in cui è stata scattata. Se la pubblichi o la mandi così, chi la riceve può vederlo. Usa <b>Pulisci</b> per toglierlo.
          </p>
        )}
        {[...m.aiHints, ...m.editHints, ...m.originHints].length > 0 && (
          <ul className="hints">
            {m.aiHints.map((h) => (
              <li key={h.label} className={h.strong ? 'strong' : ''}>
                🤖 {h.label}
                {h.detail && <span className="muted"> · {h.detail}</span>}
              </li>
            ))}
            {m.editHints.map((h) => (
              <li key={h.label}>✏️ {h.label}</li>
            ))}
            {m.originHints.map((h) => (
              <li key={h.label}>💬 {h.label}</li>
            ))}
          </ul>
        )}
        {m.prompt && (
          <>
            <h4>Testo usato per generarla (prompt)</h4>
            <blockquote>{m.prompt}</blockquote>
          </>
        )}
        <p className="muted small">I metadati non sono firmati: si possono modificare o inventare con programmi gratuiti. Sono indizi, non prove.</p>
        {m.raw.length > 0 && (
          <>
            <button className="link" onClick={() => setShowRaw((x) => !x)}>
              {showRaw ? 'Nascondi' : 'Mostra'} tutti i campi ({m.raw.length})
            </button>
            {showRaw && (
              <dl className="raw">
                {m.raw.map(([k, val], i) => (
                  <Row key={i} k={k} v={val} />
                ))}
              </dl>
            )}
          </>
        )}
      </Section>

      <Section title="Analisi dei pixel" badge="ELA">
        <p className="muted">
          Vero ricomprime la foto e mostra quanto cambia ogni zona. Le parti incollate o ritoccate a volte appaiono <b>più chiare o più scure</b> del resto.
          Bordi, testi e zone molto dettagliate sono sempre più chiari: è normale. È solo un aiuto per gli occhi, non una prova.
        </p>
        {!ela && (
          <button className="btn" onClick={runEla} disabled={elaBusy}>
            {elaBusy ? 'Analizzo…' : '🔬 Mostra l’analisi'}
          </button>
        )}
        {elaErr && <p className="error">{elaErr}</p>}
        {ela && (
          <div className="ela">
            <img src={ela.url} alt="Mappa del livello di errore" />
            <p className="muted small">Cerca macchie con una luminosità diversa da zone simili vicine (es. un volto molto più acceso degli altri).</p>
          </div>
        )}
      </Section>

      <Section title="Ricerca inversa" badge="dove è già apparsa">
        <p className="muted">
          Il controllo più utile in assoluto: scopri se la foto è già online, <b>quando</b> è apparsa la prima volta e in quale contesto. Molte foto “false” sono foto vere di
          anni fa, presentate come nuove.
        </p>
        <div className="search">
          {SEARCH.map((s) => (
            <a key={s.name} className="btn" href={s.url} target="_blank" rel="noreferrer">
              {s.name} ↗<span>{s.tip}</span>
            </a>
          ))}
        </div>
        {canShare && (
          <button className="btn" onClick={share}>
            📤 Condividi la foto con un’altra app (es. Google)
          </button>
        )}
      </Section>

      <Section title="Controllo a occhio" badge="checklist">
        <Checklist key={a.url} />
      </Section>

      <div className="actions">
        <FileButton onFile={onPick} label="📷 Controlla un’altra foto" />
        <button className="btn ghost" onClick={onNew}>
          Torna all’inizio
        </button>
      </div>
    </div>
  );
}
