# Valvola
Canale a parte sull'intelligenza artificiale: reel verticali 1080×1920 in stile rubber hose, disegnati e sonorizzati in codice.
Protagonista fisso: Valvola, robot-radio degli anni '30. Il robottino bianco è il "nipote", cioè l'IA di oggi.

- `metodo.md`: il metodo con cui si fa ogni reel (copione, tempi, mondi, controllo)
- `pubblicazione/`: video finiti e testi dei post
- `episodi/X/`: un reel ciascuno. `copione.py` testo a scene, `voce/` registrazioni, `tempi.json` istante di ogni parola, `scene.js` mondi e recitazione, `suoni.py` effetti
- `valvola.js`: Valvola, il nipote, il cervello, i gatti e gli oggetti comuni
- `reel.js`: motore (fondali a tempera, camera, pose, passaggi, sottotitoli, pellicola) e colori
- `suono.py`: musica originale (tre umori), effetti e mix
- `voce.py`, `voce-valvola/`: la voce fissa e il suo campione
- `profilo-e-argomenti.md`: nome, bio, idee per i prossimi reel

Rifare un reel X:
1. `python voce.py cartella_modello X` (lento, circa un minuto a scena)
2. `python tempi.py X && python suono.py X`
3. `node render.js X pubblicazione/X.mp4`
4. `python controllo.py pubblicazione/X.mp4 cartella`: se segna tratti lenti, si correggono le scene e si torna al punto 3

La voce è sintetica e originale, progettata da una descrizione con Qwen3-TTS (Apache 2.0): non imita nessuno.
Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
I dati su funzioni e prezzi cambiano in fretta: ricontrollarli prima di pubblicare.
