# Sotto pelle

Video verticali in cubetti 3D che spiegano cosa succede dentro il corpo. Primo video: `ubriaco-e-sigaretta.mp4` (32,8 s, 1080×1920, 30 fps).
Tutto è costruito con il codice: nessun generatore di immagini o video, nessun credito, musica originale.

| File | Cosa fa |
|---|---|
| `modelli.py` | scolpisce i modelli a cubetti (viso, cuore, cervello, recettore...) in `modelli/` |
| `motore.js` | luci, sfocato, bagliori |
| `scene.js` | le scene e i movimenti, in battute a 168 bpm |
| `scritte.js` | titoli e didascalie |
| `musica.py` | base ed effetti sonori |
| `gira.js` | produce i fotogrammi |
| `foglio.sh` | fogli di prova: `./foglio.sh "0.5,4.5,10" 3 400` |

Per rifarlo (servono numpy e scipy, ffmpeg, Playwright):
`npm i`, `python3 modelli.py`, `mkdir -p bozze && python3 musica.py`, `node gira.js film 1`, `./monta.sh`

Regole di composizione: soggetto sopra le scritte, scritte fuori dal quarto in basso e dalla colonna destra (pulsanti dell'app), qualcosa di nuovo a ogni battuta.

## Secondo video: il caffè (cartella `caffe/`)

`caffe/caffe-non-da-energia.mp4` (34 s, 174 bpm). Stessa ossatura del primo: volto al buio, tuffo dentro, viaggio nel corpo con zoom continui, ritorno sul volto che si spegne.
Cambiano colori (verde acido = caffeina, viola = sonno), font (Russo One, Share Tech Mono), scritte e quadro in alto. Dal terzo giro le scene sono tutte diverse dal primo video: vortice della tostatura, cascata nello stomaco, pioggia sul cervello, poltrona dell'adenosina, spia coperta, orologio, muro. Il volto recita: espressioni in `caffe/attori.js` (`FACCE`).
Niente personaggio a figura intera: la prima versione lo aveva ed e' stata scartata.

Per rifarlo: `python3 caffe/modelli_caffe.py`, `python3 caffe/musica_caffe.py`, `VIDEO=caffe node gira.js film 1`, `VIDEO=caffe ./monta.sh caffe/caffe-non-da-energia.mp4`.
Prove: `VIDEO=caffe BPM=174 ./foglio.sh "0.5,4.5,10" 3 400`.

Dati usati: picco nel sangue in 30-60 minuti (può variare da 15 a 120), emivita media di circa 5 ore (varia molto da persona a persona), caffeina antagonista dei recettori dell'adenosina. Fonti: NCBI Bookshelf NBK223808, StatPearls 18756.

## Terzo video: i botti (cartella `botti/`)

`botti/botti-di-capodanno.mp4` (34 s, 176 bpm). Conto alla rovescia, scoppio, viaggio nell'orecchio (padiglione, timpano, ossicini, cellule ciliate, chiocciola), poi il suono si chiude e resta il fischio.

Per rifarlo: `python3 botti/modelli_botti.py`, `python3 botti/musica_botti.py`, `VIDEO=botti node gira.js film 1`, `VIDEO=botti ./monta.sh botti/botti-di-capodanno.mp4`.

Dati usati: fino a 150 dB di picco a circa 1 metro (ASHA), cellule ciliate umane che non si riparano (NIDCD), riflesso acustico troppo lento per i suoni improvvisi. I 3 millesimi di secondo sono un calcolo: 1 metro a circa 343 m/s.

## Regole valide per tutta la serie

- Scritte senza riquadri: parole libere che entrano ed escono, con `testi.js` (`parole`).
- Superfici con grana: `trama.value=1` in `scene.js` del video (0 = lisce). `uMat`: 0 grana, 1 maglia, 2 legno.
- Nessuna scena ripetuta da un video all'altro: se torna lo stesso organo, cambiano modello, inquadratura e azione.

## Profilo TikTok (cartella `profilo/`)

`profilo/immagine-profilo.png` (1080×1080, pensata per il ritaglio tondo). Nome: Corpo a Cubetti, `@corpoacubetti`.
Bio: "Cosa succede dentro di te 🧠 / Caffè, sigarette, botti: un cubetto alla volta".
Per rifarla: `python3 profilo/modelli_profilo.py`, `profilo/ritaglia.sh 2`.
