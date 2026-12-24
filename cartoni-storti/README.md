# Cartoni storti (nome provvisorio)
Canale a parte, separato dal Professor Lampo. Reel verticali 1080×1920 in stile rubber hose: disegni, musica e rumori fatti tutti in codice.
Formula: una voce fuori campo racconta, e al protagonista (Gino) succede di tutto. Metà ironico, metà serio.

- `pubblicazione/`: video finiti e testi dei post
- `episodi/X/`: `audio.py` testi e cartelli, `effetti.py` musica, rumori e tempi, `scene.js` disegni, `voce/` frasi registrate
- `personaggi.js`: Gino, il bambino, la mamma, il sindaco. `reel.js`: motore grafico. `suono.py`: strumenti ed effetti

Rifare un video: `TONO=satira python voce_nuova.py cartella_modello X && python parole.py X && python episodi/X/audio.py && node render.js X pubblicazione/X.mp4`

Voce: Qwen3-TTS (Apache 2.0). Musica: ragtime originale. Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
