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

## Quarto video: la cocaina (cartella `coca/`)

`coca/cosa-ti-fa-la-cocaina.mp4` (34 s, 178 bpm). Pupille, cristallo, vasca della dopamina con lo scarico tappato, arteria strozzata, cuore a pistoni che si grippa, palla da discoteca in pezzi, insegne che si spengono. In alto il tracciato del cuore.

Per rifarlo: `python3 coca/modelli_coca.py`, `python3 coca/musica_coca.py`, `VIDEO=coca node gira.js film 1`, `VIDEO=coca ./monta.sh coca/cosa-ti-fa-la-cocaina.mp4`.

Dati usati: blocco del riciclo della dopamina, vasi ristretti, pupille dilatate, effetto di 15-30 minuti se sniffata (NIDA). Rischio di infarto 23,7 volte nei primi 60 minuti (PubMed 10351966; stima incerta, intervallo 8,5-66,3). I battiti in alto sono illustrativi.

## Quinto video: la marijuana (cartella `canna/`)

`canna/cosa-ti-fa-una-canna.mp4` (35 s, 170 bpm). Fumo, chiave falsa, serratura, clessidra ferma, cassetta mangiata, panino, cantiere che crolla, tre omini su dieci che affondano, frenata in ritardo. In alto un lettore che rallenta fino alla pausa; anche la musica rallenta.

Per rifarlo: `python3 canna/modelli_canna.py`, `python3 canna/musica_canna.py`, `VIDEO=canna node gira.js film 1`, `VIDEO=canna ./monta.sh canna/cosa-ti-fa-una-canna.mp4`.

Dati usati: il THC somiglia all'anandamide e altera memoria, tempo e appetito (NIDA); cervello in sviluppo fino a circa 25 anni e circa 3 consumatori su 10 con un disturbo da uso (CDC); reazioni piu' lente alla guida (NIDA).

## Sesto, settimo e ottavo video (cartelle `pepe/`, `tattoo/`, `letto/`)

Usano gli attrezzi comuni: `comuni.js` (scene, telecamera, schegge), `comuni_modelli.py` (viso, busto), `comuni_musica.py` (tamburi, campanelle, suoni), `nuovo_indice.sh` (pagina e font), `coda_video.sh` (fotogrammi, montaggio e controllo in un colpo).

- **Peperoncino** (172 bpm): sezione del peperoncino, lingua, allarme, termometro a 43 gradi, casa di cartone con fiamme finte, idrante, acqua e latte, pentolaccia. In alto cinque peperoncini.
- **Tatuaggio** (174 bpm): ago, pelle a strati, castello assediato, cellula spazzino che mangia e si blocca, staffetta, metropolitana, laser. In alto il conto dei colpi d'ago.
- **Telefono a letto** (168 bpm): tunnel di video, slot, vertebre sotto 27 kg, pianeta con luna e sole, pecore al cancello, letto segato, occhi, amo. In alto ora e batteria di chi guarda.

Per rifarne uno: `python3 pepe/modelli_pepe.py`, `python3 pepe/musica_pepe.py`, `./coda_video.sh pepe cosa-ti-fa-il-peperoncino.mp4` (idem per gli altri).

Dati usati: TRPV1 si attiva a circa 43 gradi (PubMed 9349813); macrofagi che liberano e rimangiano il pigmento, studio su topi (PMC5881476); 27 kg sul collo a 60 gradi, modello al computer (PubMed 25393825); +59% di insonnia e -24 minuti per ogni ora di schermo a letto, studenti norvegesi, correlazione e non causa.

## Nono video: gli energy drink (cartella `energy/`)

`energy/cosa-ti-fa-un-energy-drink.mp4` (34 s, 176 bpm). Lattina tra i fulmini, undici zollette sulla bilancia, spina, pentola a pressione, metronomo che perde il tempo, montagne russe, scontrino "SONNO", altalena con lo zaino. In alto i giri del motore. Si rifa' come i tre precedenti.

Dati usati: 55 g di zuccheri in 500 ml (scheda Monster, zollette da 5 g) e circa 160 mg di caffeina (Altroconsumo); pressione e QTc piu' alti in 34 adulti sani dopo quasi un litro (PubMed 31137991); 3 mg di caffeina per kg, cioe' 150 mg a 50 kg (EFSA).

## Decimo, undicesimo e dodicesimo video (cartelle `sbornia/`, `gelo/`, `amore/`)

- **Sbornia** (170 bpm, Lilita One): martello pneumatico, secchio bucato, fabbrica, lavatrice, cuscino, ascensore, lumaca con l'orologio, bowling. In alto il "riavvio" che non finisce mai.
- **Doccia gelata** (174 bpm, Titan One): soffione, fisarmonica, grancassa, saracinesche, pinguini, razzo, dentiera, blocco di ghiaccio. In alto la manopola con i gradi. Il +530% di noradrenalina vale per un'ora in acqua a 14 gradi, non per una doccia: la scritta lo dice.
- **Innamorarsi** (172 bpm, Luckiest Guy): scanner, flipper, calamita, farfalle, occhiali rosa, pianoforte, vinile, faro. In alto lo stato della chat.

## Dal tredicesimo al quindicesimo video (cartelle `gas/`, `emme/`, `calmanti/`)

- `gas/`: il gas dei palloncini, 174 bpm, Bangers e Press Start 2P, in alto palloncini che scoppiano.
- `emme/`: la pasticca della festa, 176 bpm, Shrikhand e Silkscreen, in alto equalizzatore con giorno e ora.
- `calmanti/`: calmante e alcol, 168 bpm, Alfa Slab One e Special Elite, in alto il cursore di una lampadina.
- **Nomi delle sostanze sempre censurati**, nei video e nei testi (M*MA, C*C*INA, C*NNA, T*C).
- `gira.js film` salta i fotogrammi già presenti: se cambiano scritte o scene, cancellare prima quelli interessati.

## Sedicesimo e diciassettesimo video (cartelle `liquirizia/`, `sushi/`)

- `liquirizia/`: 172 bpm, Sigmar One e Bebas Neue, in alto pressione e potassio.
- `sushi/`: il pesce crudo e l'anisakis, 176 bpm, Reggae One e DotGothic16, in alto il nastro del sushi con la temperatura.

## Dal diciottesimo al ventiduesimo video (`paralisi/`, `notte/`, `dita/`, `brufoli/`, `svapo/`)

- Scheletro comune in `regista.js`: `attore` per il volto, `scenetta` per le scene da due battute.
- `paralisi/`: 168 bpm, Creepster e Cutive Mono, in alto gli interruttori MENTE e CORPO.
- `notte/`: 176 bpm, Kanit e Wallpoet, in alto le ore di veglia.
- `dita/`: 170 bpm, Black Han Sans (senza lettere accentate) e Oxanium, in alto il sonar e i crac.
- `brufoli/`: 174 bpm, Rubik Wet Paint e Sniglet, in alto la fila di brufoli.
- `svapo/`: 172 bpm, Bagel Fat One e Syncopate, in alto i frutti che perdono colore.

## Versioni corte (`dita_corto/`)

17,7 secondi, 176 bpm: il primo fotogramma e' nitido con la frase gia' intera, quattro scene, l'ultima battuta torna al volto d'apertura. Riusa le scene di `dita/`; `modelli` e' un collegamento a `dita/modelli`, da rigenerare con `dita/modelli_dita.py`.

## Regole valide per tutta la serie

- Scritte senza riquadri: parole libere che entrano ed escono, con `testi.js` (`parole`).
- Superfici con grana: `trama.value=1` in `scene.js` del video (0 = lisce). `uMat`: 0 grana, 1 maglia, 2 legno.
- Nessuna scena ripetuta da un video all'altro: se torna lo stesso organo, cambiano modello, inquadratura e azione.

## Profilo TikTok (cartella `profilo/`)

`profilo/immagine-profilo.png` (1080×1080, pensata per il ritaglio tondo). Nome del canale: Sottocute (`@sottocute`). Bio, descrizioni e hashtag in `profilo/testi.md`.
Per rifarla: `python3 profilo/modelli_profilo.py`, `profilo/ritaglia.sh 2`.
