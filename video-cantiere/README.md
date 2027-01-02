# Video del foglio per chi ristruttura

Teatrino di cartone in stop-motion, tutto fatto con il codice: pupazzi e scene in three.js, voce generata, musica ed effetti originali. Niente OpenArt.

1. `copione.py`: il testo, una riga per scena.
2. `python voce.py <modello> 11,22 <cartella>`: registra più prove (Qwen3-TTS VoiceDesign, Apache 2.0).
3. `python allinea.py <whisper> prova.wav --salva`: divide la prova scelta in `voce/` e trova l'istante di ogni parola.
4. `python suono.py`: crea `audio.wav` e `timeline.json`.
5. `node render.js uscita.mp4`, oppure `node render.js --shots cartella 0,2.5,8` per i singoli fotogrammi.

`carta.js` contiene pupazzi, lettere e cartone da riusare; `scene.js` le scene, agganciate alle parole con `w(scena,'parola')`.

Regole: scritte fuori dal quarto in basso e dalla colonna a destra; primo fotogramma già leggibile; l'ultimo torna uguale al primo. I blocchi della torre sono in scala: 10.000 € l'uno, in arancione i 14.000 € già previsti.

Font: Dela Gothic One e Kalam (SIL Open Font License). Libreria: three.js (MIT).
