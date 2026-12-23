# Professor Lampo
Reel verticali 1080×1920 in stile rubber hose, disegnati e sonorizzati tutti in codice.

- `pubblicazione/`: video finiti e testi dei post
- `episodi/X/`: un reel ciascuno (`audio.py` testi, tempi ed effetti; `scene.js` disegni; `voce/` frasi registrate)
- `mascotte.js`: il Professor Lampo, fisso in ogni reel. `CAPPELLO='natale'` o `'notte'` per cambiare cappello
- Scritta finale: "Fine!" in ogni reel (automatica), tranne quelli di Natale che hanno "Buon Natale!"
- `reel.js` motore grafico, `natale.js` scenografie natalizie, `suono.py` musica ed effetti
- `voce.py`: registra le frasi e tiene il tentativo più comprensibile
- `foto-profilo.png`, `profilo-e-argomenti.md`: profilo Instagram

Rifare un reel: `python voce.py ugo.onnx X && python episodi/X/audio.py && node render.js X pubblicazione/X.mp4`

Voce: "Ugo" di Einrich99 per Piper (https://huggingface.co/Einrich99/PiperTTS-UGO-Italian), CC BY 4.0: va citata nel post.
Musiche natalizie: melodie di pubblico dominio (Jingle Bells, Deck the Halls), eseguite da `suono.py`.
Burocrazia: Nell'antro del re della montagna (Grieg, pubblico dominio). Pistola e scroll: ragtime originale.
Font: Luckiest Guy (Apache 2.0), Lobster (OFL).
