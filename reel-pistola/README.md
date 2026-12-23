# Reel "Come funziona una pistola"
Video verticale 1080×1920 in stile rubber hose, disegnato tutto in codice.

- `reel-pistola.mp4`: il video finito
- `build_audio.py`: testi, voce, musica, effetti e tempi (`timeline.json`, `audio.wav`)
- `reel.js` / `reel.html`: i disegni animati (aprendo la pagina da un server locale, un clic avvia l'anteprima)
- `render.js`: genera il video

Rifare il video: `python build_audio.py it_IT-paola-medium.onnx && node render.js reel-pistola.mp4`

Voce: Piper "paola" (dati CC0). Musica ed effetti: sintetizzati da `build_audio.py`. Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
