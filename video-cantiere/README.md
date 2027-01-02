# Video del foglio per chi ristruttura

Teatrino di cartone in stop-motion, tutto fatto con il codice: pupazzi e scene in three.js, voce generata, musica ed effetti originali. Niente OpenArt.

Ogni video ha la sua cartella (`gia-che-ci-siamo/`, `frigo/`) con `copione.py`, `scene.js`, `suoni.py`. I comandi con `../` si lanciano da lì.

1. `python ../finto.py`: tempi provvisori, per provare le scene prima della voce.
2. `python ../voce_serie.py <modello Qwen3-TTS Base> 5,6 <cartella>`: registra più prove con la voce italiana della serie (`voce-campione/`).
3. `python ../allinea.py <whisper> prova.wav --salva`: divide la prova scelta in `voce/` e trova l'istante di ogni parola.
4. `python suoni.py`: crea `audio.wav` e `timeline.json`.
5. Da `video-cantiere/`: `node render.js frigo uscita.mp4`, oppure `node render.js frigo --shots cartella 0,2.5,8` per i singoli fotogrammi.

`base.js` è il palcoscenico comune (luci, sottotitoli, passaggi); `carta.js` contiene pupazzi, lettere e cartone da riusare; `scene.js` le scene del video, agganciate alle parole con `w(scena,'parola')`.

Regole: scritte fuori dal quarto in basso e dalla colonna a destra; primo fotogramma già leggibile; l'ultimo torna uguale al primo. I blocchi della torre sono in scala: 10.000 € l'uno, in arancione i 14.000 € già previsti.

Font: Dela Gothic One e Kalam (SIL Open Font License). Libreria: three.js (MIT).
