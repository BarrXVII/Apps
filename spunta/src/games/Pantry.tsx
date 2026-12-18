// Scadenze in cucina: fotografa il prodotto, Spunta legge il codice a barre e la data.
import { useEffect, useRef, useState } from 'react';
import { addDays, today, type ISODate } from '../lib/dates';
import { addListItem, deleteFood, saveFood, throwFood, toast, useFood, useStore } from '../lib/store';
import { expiryLabel, expiryLevel, findDates, FOOD_EMOJIS, guessFood, isBestBefore, fmtExp, lookupBarcode, pantryICS, PLACES, type DateGuess } from '../lib/pantry';
import { fileToCanvas, readBarcode, readText, thumb } from '../lib/scan';
import { saveFile } from '../lib/download';
import { confetti, play } from '../lib/feel';
import type { PantryItem, PantryPlace } from '../lib/types';
import { confirmDialog, Seg, Sheet } from '../components/Sheet';

export default function Pantry() {
  const s = useStore();
  const [place, setPlace] = useState<PantryPlace | ''>('');
  const [sheet, setSheet] = useState<{ item?: PantryItem; file?: File } | null>(null);
  const cam = useRef<HTMLInputElement>(null);
  const t = today();
  const list = s.pantry.filter((x) => !place || x.place === place).sort((a, b) => (a.expires < b.expires ? -1 : 1));
  const gone = s.pantry.filter((x) => expiryLevel(x, t) === 'gone').length;
  const soon = s.pantry.filter((x) => ['today', 'soon'].includes(expiryLevel(x, t))).length;
  const food = s.core.food ?? { used: 0, wasted: 0 };

  return (
    <div className="trip-wrap">
      <div className="card pantry-hero">
        <div className="pantry-stats">
          <div><b className="num">{s.pantry.length}</b><span>in casa</span></div>
          <div className={soon ? 'warn' : ''}><b className="num">{soon}</b><span>scadono presto</span></div>
          <div className={gone ? 'bad' : ''}><b className="num">{gone}</b><span>scaduti</span></div>
        </div>
        {/* La fotocamera si apre direttamente dal tocco (su iPhone serve). */}
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setSheet({ file: f }); }} />
        <button className="btn primary block big-photo" onClick={() => cam.current?.click()}>📷 Fotografa un prodotto</button>
        <button className="btn ghost block" onClick={() => setSheet({})}>✍️ Aggiungi a mano</button>
        <p className="tiny muted" style={{ textAlign: 'center' }}>
          Fotografa il codice a barre e la data di scadenza: riconosco il prodotto e la marca e leggo la data. Se non ci riesco, la scrivi tu.
        </p>
      </div>

      <div className="chips scroll">
        <button className={`chip ${!place ? 'on' : ''}`} onClick={() => setPlace('')}>Tutto</button>
        {PLACES.map((p) => <button key={p.id} className={`chip ${place === p.id ? 'on' : ''}`} onClick={() => setPlace(place === p.id ? '' : p.id)}>{p.emoji} {p.label} · {s.pantry.filter((x) => x.place === p.id).length}</button>)}
      </div>

      {list.map((x) => <FoodRow key={x.id} x={x} onOpen={() => setSheet({ item: x })} />)}
      {list.length === 0 && <div className="card empty tight"><div className="big">🧺</div><p>Niente qui. Fotografa quello che hai in frigo e in dispensa.</p></div>}

      {(food.used > 0 || food.wasted > 0) && (
        <div className="card row">
          <span style={{ fontSize: '1.7rem' }}>🌍</span>
          <span className="grow small"><b>{food.used} salvati dallo spreco</b><br /><span className="muted">{food.wasted} buttati · ogni 10 salvati una capsula d’argento</span></span>
        </div>
      )}
      {sheet && <FoodSheet item={sheet.item} file={sheet.file} onClose={() => setSheet(null)} />}
    </div>
  );
}

function FoodRow({ x, onOpen }: { x: PantryItem; onOpen: () => void }) {
  const lv = expiryLevel(x);
  const pl = PLACES.find((p) => p.id === x.place)!;
  return (
    <div className={`card food-row lv-${lv}`}>
      <button className="food-main" onClick={onOpen}>
        {x.image ? <img className="food-img" src={x.image} alt="" /> : <span className="food-img">{x.emoji}</span>}
        <span className="grow">
          <b>{x.name}{x.qty > 1 ? ` ×${x.qty}` : ''}</b>
          <span className="muted tiny">{[x.brand, `${pl.emoji} ${pl.label}`, x.bestBefore ? 'preferibilmente' : ''].filter(Boolean).join(' · ')}</span>
          <span className={`exp-badge ${lv}`}>{expiryLabel(x)}</span>
        </span>
      </button>
      <div className="food-acts">
        <button className="btn sm" aria-label={`Usato: ${x.name}`} onClick={(e) => {
          useFood(x.id);
          play(lv === 'gone' ? 'tick' : 'success');
          if (lv !== 'gone') { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); confetti({ x: r.left + r.width / 2, y: r.top, count: 30 }); }
        }}>✅ Usato</button>
        <button className="btn ghost sm" aria-label={`Buttato: ${x.name}`} onClick={() => { throwFood(x.id); play('tick'); }}>🗑️</button>
        <button className="btn ghost sm" aria-label={`Metti ${x.name} nella lista della spesa`} onClick={() => { addListItem(`${x.emoji} ${x.name}${x.brand ? ` (${x.brand})` : ''}`); toast('Aggiunto alla lista della spesa di «Insieme»', '🛒'); }}>🛒</button>
      </div>
    </div>
  );
}

type Scan = { status: 'idle' | 'busy' | 'ok' | 'none'; text?: string };

function FoodSheet({ item, file, onClose }: { item?: PantryItem; file?: File; onClose: () => void }) {
  const [name, setName] = useState(item?.name ?? '');
  const [brand, setBrand] = useState(item?.brand ?? '');
  const [emoji, setEmoji] = useState(item?.emoji ?? '🥫');
  const [place, setPlace] = useState<PantryPlace>(item?.place ?? 'dispensa');
  const [expires, setExpires] = useState<ISODate>(item?.expires ?? '');
  const [best, setBest] = useState(item?.bestBefore ? 'best' : 'by');
  const [qty, setQty] = useState(item?.qty ?? 1);
  const [image, setImage] = useState(item?.image);
  const [barcode, setBarcode] = useState(item?.barcode);
  const [cal, setCal] = useState(false);
  const [code, setCode] = useState<Scan>({ status: 'idle' });
  const [ocr, setOcr] = useState<Scan>({ status: 'idle' });
  const [dates, setDates] = useState<DateGuess[]>([]);
  const [shots, setShots] = useState<string[]>([]);
  const [touched, setTouched] = useState({ name: false, place: false, emoji: false });
  const input = useRef<HTMLInputElement>(null);
  const t = today();

  const onPhoto = async (file?: File) => {
    if (!file) return;
    let c: HTMLCanvasElement;
    try {
      c = await fileToCanvas(file);
    } catch {
      toast('Non riesco ad aprire la foto', '📷');
      return;
    }
    const th = thumb(c, 160);
    setShots((x) => [...x, th]);
    // Codice a barre → prodotto e marca.
    if (!barcode) {
      setCode({ status: 'busy', text: 'Cerco il codice a barre…' });
      readBarcode(c).then(async (bc) => {
        if (!bc) return setCode({ status: 'none', text: 'Codice a barre non trovato in questa foto' });
        setBarcode(bc);
        setCode({ status: 'busy', text: `Codice ${bc}: cerco il prodotto…` });
        try {
          const info = await lookupBarcode(bc);
          if (!info) return setCode({ status: 'none', text: `Codice ${bc}: prodotto non trovato, scrivi il nome` });
          setName((v) => (touched.name && v ? v : info.name));
          setBrand((v) => v || info.brand || '');
          if (!touched.emoji) setEmoji(info.emoji);
          if (!touched.place) setPlace(info.place);
          setImage(info.image ?? th);
          setCode({ status: 'ok', text: `Trovato: ${info.name}${info.brand ? ` · ${info.brand}` : ''}${info.quantity ? ` · ${info.quantity}` : ''}` });
          play('pop');
        } catch {
          setCode({ status: 'none', text: `Codice ${bc}: serve internet per cercare il prodotto` });
        }
      });
    }
    if (!image) setImage(th);
    // Testo → data di scadenza.
    setOcr({ status: 'busy', text: 'Leggo la data… (la prima volta preparo il lettore, qualche secondo)' });
    try {
      const txt = await readText(c, (p, label) => label.includes('recogn') && setOcr({ status: 'busy', text: `Leggo la data… ${Math.round(p * 100)}%` }));
      const found = findDates(txt, t);
      if (isBestBefore(txt)) setBest('best');
      if (found.length) {
        setDates((d) => [...found, ...d.filter((x) => !found.some((f) => f.date === x.date))]);
        setExpires((v) => v || found[0].date);
        setOcr({ status: 'ok', text: `Ho letto: ${fmtExp(found[0].date)}${found.length > 1 ? ' (tocca un’altra data se è sbagliata)' : ''}` });
        play('pop');
      } else setOcr({ status: 'none', text: 'Non riesco a leggere la data: rifai la foto più vicina e dritta, o sceglila qui sotto' });
    } catch {
      setOcr({ status: 'none', text: 'Lettore della data non disponibile (serve internet la prima volta): sceglila qui sotto' });
    }
  };

  const first = useRef(false);
  useEffect(() => {
    if (file && !first.current) {
      first.current = true;
      void onPhoto(file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const onName = (v: string) => {
    setName(v);
    setTouched((x) => ({ ...x, name: true }));
    if (!item && !touched.emoji && !barcode) {
      const g = guessFood(v);
      setEmoji(g.emoji);
      if (!touched.place) setPlace(g.place);
    }
  };

  const save = () => {
    if (!name.trim() || !expires) return;
    const saved = saveFood({ id: item?.id, name: name.trim(), brand: brand.trim() || undefined, emoji, place, expires, bestBefore: best === 'best' || undefined, qty, image, barcode });
    if (cal) void saveFile(`scadenza-${saved.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24)}.ics`, pantryICS(saved), 'text/calendar');
    if (!item) play('success');
    onClose();
  };
  const quick: [string, ISODate][] = [['+3 giorni', addDays(t, 3)], ['+1 settimana', addDays(t, 7)], ['+1 mese', addDays(t, 30)], ['+6 mesi', addDays(t, 182)], ['+1 anno', addDays(t, 365)]];

  return (
    <Sheet title={item ? 'Modifica' : 'Nuovo prodotto'} onClose={onClose}>
      <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onPhoto(e.target.files?.[0]); e.target.value = ''; }} />
      {!item && (
        <div className="card photo-box">
          <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {shots.map((x, i) => <img key={i} src={x} alt="" className="shot" />)}
            <button className="btn primary grow" onClick={() => input.current?.click()}>📷 {shots.length ? 'Un’altra foto' : 'Fotografa'}</button>
          </div>
          <p className="tiny muted">Consiglio: una foto al codice a barre e una alla data, vicine e dritte.</p>
          {code.status !== 'idle' && <p className={`scan-line ${code.status}`}>{code.status === 'busy' ? '⏳' : code.status === 'ok' ? '✅' : '🔎'} {code.text}</p>}
          {ocr.status !== 'idle' && <p className={`scan-line ${ocr.status}`}>{ocr.status === 'busy' ? '⏳' : ocr.status === 'ok' ? '📅' : '✍️'} {ocr.text}</p>}
        </div>
      )}
      <label className="field">
        <span>Cos’è?</span>
        <input className="input" value={name} maxLength={60} placeholder="Es. Latte, Mozzarella, Succo…" onChange={(e) => onName(e.target.value)} />
      </label>
      <label className="field"><span>Marca (facoltativa)</span><input className="input" value={brand} maxLength={40} onChange={(e) => setBrand(e.target.value)} /></label>
      <div className="field">
        <span>Scadenza</span>
        {dates.length > 1 && <div className="chips">{dates.slice(0, 4).map((d) => <button key={d.date} className={`chip ${expires === d.date ? 'on' : ''}`} onClick={() => setExpires(d.date)}>📷 {fmtExp(d.date)}</button>)}</div>}
        <input className="input" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} />
        <div className="chips">{quick.map(([l, d]) => <button key={l} className={`chip ${expires === d ? 'on' : ''}`} onClick={() => setExpires(d)}>{l}</button>)}</div>
        <Seg value={best} onChange={setBest} options={[['by', 'Da consumarsi entro'], ['best', 'Preferibilmente']]} />
      </div>
      <div className="field">
        <span>Dove lo tieni</span>
        <div className="chips">{PLACES.map((p) => <button key={p.id} className={`chip ${place === p.id ? 'on' : ''}`} onClick={() => { setPlace(p.id); setTouched((x) => ({ ...x, place: true })); }}>{p.emoji} {p.label}</button>)}</div>
      </div>
      <div className="field">
        <span>Icona</span>
        <div className="emoji-grid">{FOOD_EMOJIS.map((e) => <button key={e} className={emoji === e ? 'on' : ''} onClick={() => { setEmoji(e); setTouched((x) => ({ ...x, emoji: true })); }}>{e}</button>)}</div>
      </div>
      <div className="row between">
        <span className="small"><b>Quante confezioni</b></span>
        <span className="qty"><button aria-label="Una in meno" onClick={() => setQty(Math.max(1, qty - 1))}>−</button><b className="num">{qty}</b><button aria-label="Una in più" onClick={() => setQty(Math.min(50, qty + 1))}>+</button></span>
      </div>
      <label className="row small" style={{ gap: 10 }}>
        <input type="checkbox" checked={cal} onChange={(e) => setCal(e.target.checked)} />
        <span>📅 Avvisami nel Calendario dell’iPhone il giorno prima</span>
      </label>
      <button className="btn primary block" disabled={!name.trim() || !expires} onClick={save}>{item ? 'Salva' : 'Aggiungi'}</button>
      {!expires && name.trim() && <p className="tiny muted" style={{ textAlign: 'center' }}>Manca la data di scadenza.</p>}
      {item && <button className="btn danger block" onClick={async () => { if (await confirmDialog(`Togliere “${item.name}”?`, 'Togli', true)) { deleteFood(item.id); onClose(); } }}>Togli dall’elenco</button>}
    </Sheet>
  );
}
