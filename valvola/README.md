# Valvola
Canale a parte sull'intelligenza artificiale: reel verticali 1080×1920 in stile rubber hose, disegnati e sonorizzati in codice.
Protagonista fisso: Valvola, robot-radio degli anni '30. Il robottino bianco è il "nipote", cioè l'IA di oggi.

- `pubblicazione/`: video finiti e testi dei post
- `episodi/X/`: un reel ciascuno (`audio.py` testi, tempi ed effetti; `scene.js` disegni; `voce/` frasi registrate)
- `valvola.js`: Valvola, il nipote e gli oggetti comuni
- `reel.js`: motore grafico e colori (viola notte, menta, rosa corallo, giallo limone)
- `suono.py`: musica (swing in minore, originale) ed effetti
- `voce.py`, `voce-valvola/`: la voce fissa e il suo campione
- `profilo-e-argomenti.md`: nome, bio, idee per i prossimi reel

Rifare un reel: `python voce.py cartella_modello X && python episodi/X/audio.py && node render.js X pubblicazione/X.mp4`

La voce è sintetica e originale, progettata da una descrizione con Qwen3-TTS (Apache 2.0): non imita nessuno.
Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
I dati su funzioni e prezzi cambiano in fretta: ricontrollarli prima di pubblicare.
