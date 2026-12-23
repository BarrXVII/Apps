# Reel "Come funziona una pistola"
Video verticale 1080×1920 in stile rubber hose, disegnato tutto in codice.

- `reel-pistola.mp4`: il video finito
- `build_audio.py`: testi, voce, musica, effetti e tempi (`timeline.json`, `audio.wav`)
- `voce.py` e `voce/`: le frasi registrate con la voce della mascotte
- `mascotte.js`: il Professor Lampo, personaggio fisso da riusare in ogni reel
- `reel.js` / `reel.html`: i disegni animati (aprendo la pagina da un server locale, un clic avvia l'anteprima)
- `render.js`: genera il video

Rifare il video: `python voce.py ugo.onnx && python build_audio.py && node render.js reel-pistola.mp4`

Voce: "Ugo" di Einrich99 per Piper (https://huggingface.co/Einrich99/PiperTTS-UGO-Italian), licenza CC BY 4.0: va citata nel post. Musica ed effetti: sintetizzati da `build_audio.py`. Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
