# Sigillo

QUESTION:   Lanciare magie con le mani davanti alla webcam diverte anche fuori dal video?
CORE VERB:  Fare un segno con la mano e vedere il mondo che cambia.
THROWAWAY:  sì, è una bozza.
KEEP IF:    chi prova rifà i segni da solo, senza rileggere le istruzioni.
KILL IF:    i segni non vengono riconosciuti o il braccio si stanca subito.
RESULT:     provvisorio, in attesa della prova con una webcam vera.

- **Comandi:** si trascina per guardarsi intorno, levetta per camminare, tasto Magia (Spazio) per aprire i segni. I segni valgono solo a menu aperto. Tastiera: WASD, 1-6, R.
- **Taglio** (pizzico): linea, bianco e nero col solo oro, poi tutto scatta e cade. Il taglio è vero (`js/oggetti.js`).
- **Vuoto** (due dita): primo piano, buco nero; Rompi e va in pezzi come vetro.
- **Viola** (mano aperta, poi pugno): il cielo diventa un universo viola, la sfera scava un fiume (`js/terra.js`).
- **Drago** (corna), **Meteora** (pugno), **Gelo** (tre dita): in `js/poteri.js`.
- **Mondo:** villaggio, castello oltre il ponte, mulini, abitanti e animali (`js/gente.js`). La disposizione ha un seme fisso.
- `./prepara.sh` scarica three.js e MediaPipe in `lib/`, poi basta un server statico.
- I valori da ritoccare sono in cima a `js/main.js`.
