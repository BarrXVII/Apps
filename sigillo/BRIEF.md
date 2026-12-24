# Sigillo

QUESTION:   Lanciare magie con le mani davanti alla webcam diverte anche fuori dal video?
CORE VERB:  Fare un segno con la mano e vedere il mondo che cambia.
THROWAWAY:  sì, è una bozza.
KEEP IF:    chi prova rifà i segni da solo, senza rileggere le istruzioni.
KILL IF:    i segni non vengono riconosciuti o il braccio si stanca subito.
RESULT:     provvisorio, in attesa della prova con una webcam vera.

- **Comandi:** terza persona. Trascinare gira la camera, levetta o WASD per muoversi, Shift (o levetta tutta in fuori) per correre, Spazio o Salta, tasto Magia (F/E) per i segni. Tasti 1-9 e 0 per le mosse, R per ricostruire.
- **Segni:** valgono solo a menu aperto. Il pugno è sempre a riposo: un segno conta se viene dopo il riposo ed è tenuto fermo 0,7 s, altrimenti il doppio (`segni` in `js/main.js`, `leggi` in `js/mani.js`).
- **Mosse:** Taglio (pizzico), Vuoto (due dita), Viola (mano aperta, si lancia puntando l'indice), Drago (corna), Meteora (pollice e indice), Gelo (tre dita), Vortice (mignolo), Fenice (telefono), Titano (pollice su), Tempo (quattro dita, pollice chiuso).
- **Combinazioni segrete:** due mosse di fila entro 14 s, in qualunque ordine. Tabella `COMBO` in `js/main.js`; il menu non le mostra.
- **Mago:** `js/eroe.js`. Velocità e rotazione le guida il codice, niente root motion. Stati: fermo, passo, corsa, aria, atterra.
- **Camera:** `inquadra` e `libera` in `js/main.js`: perno sulla testa, spalla, sfera contro muri e terreno, rientro veloce e uscita lenta.
- **Luce:** `js/luce.js`: rilievo, ruvidità, controluce, riflesso, giochi d'acqua, AO, nebbia. Il tasto Grafica passa a quella leggera; se il gioco rallenta ci passa da solo.
- **Mondo:** low poly, villaggio fitto, castello oltre il ponte, mulini, abitanti e animali (`js/oggetti.js`, `js/gente.js`). La disposizione ha un seme fisso.
- `./prepara.sh` scarica three.js e MediaPipe in `lib/`, poi basta un server statico.
- I valori da ritoccare sono in cima a `js/main.js`.
