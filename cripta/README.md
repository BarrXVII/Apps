# Cripta 🗝️

Dungeon a piani in 3D in stile pixel art dark fantasy (PWA, in italiano) con vista dall'alto leggermente inclinata. Scendi piano dopo piano con una squadra di 3 eroi, sconfiggi i mostri e i boss, raccogli monete e apri buste di carte per trovare nuovi eroi. Funziona offline e i progressi restano salvati sul telefono.

```bash
npm install
npm run dev      # sviluppo
npm test         # test del motore (buste, dungeon, combattimento con un bot)
SIM=1 npm test   # simula molte discese e stampa a che piano arriva ogni squadra
npm run build    # build di produzione in dist/
```

## Come si gioca
- **Inizio**: apri la busta di benvenuto, con 3 eroi comuni.
- **Scendi nella Cripta**: con lo stick a sinistra ti muovi e l'eroe attacca da solo il nemico più vicino. A destra ci sono l'**abilità** (con ricarica) e la **suprema**, che si carica colpendo e venendo colpito. Tocca un ritratto per cambiare eroe. Da tastiera: WASD o frecce, J/Spazio abilità, K/E suprema, 1-3 cambio eroe, Esc pausa.
- **Piani**: ogni piano è generato a caso, con forzieri, cibo e scale per scendere. Ogni 5 piani c'è un **boss**: battuto, ti dà una busta gratis e un punto di partenza per le discese successive. Se cade tutta la squadra la discesa finisce, ma le monete restano.
- **Buste**: bronzo (3 carte), argento (4, almeno una rara) e oro (5, almeno un'epica), più una bronzo gratis ogni giorno. Una leggendaria è garantita entro 30 buste.
- **Eroi**: 17, divisi in **comune, rara, epica e leggendaria**. Ognuno ha statistiche, un attacco, un'abilità, una suprema e un passivo tutti suoi, più 3 **skin** dark fantasy con armature, mantelli, rune e occhi luminosi diversi. Ogni eroe ha anche un abito (grembiule, cotta di maglia, corsetto, kimono...) e segni sul viso suoi, così si riconosce subito. Più **carte uguali** trovi, più l'eroe sale di **livello** (fino al 10): ogni livello dà +10% di vita e attacco, un po' di difesa e di critico. Al livello massimo le carte uguali diventano monete.
- **Mostri**: 9 tipi e 4 boss, ognuno con una sagoma diversa (ratto con la coda nuda, scheletro con spada e scudo, arciere incappucciato, melma con le ossa dentro, pipistrello vampiro, orco con la mazza chiodata, sciamano con la maschera cornuta, ragno peloso, spettro in catene) e animazioni proprie: mandibole che si aprono, code e mantelli che ondeggiano, occhi e rune che pulsano, attacchi diversi per arma, contraccolpo quando vengono colpiti, comparsa dal pavimento e caduta alla morte.

## Struttura
- `src/game/`: il motore, senza grafica e testabile. Contiene `heroes.ts`, `enemies.ts`, `packs.ts`, `dungeon.ts` (generazione dei piani), `combat.ts` (il mondo di gioco) e `save.ts`.
- `src/render/`: la scena three.js (modelli fatti di forme semplici, luci, effetti, ritratti delle carte). `pixel.ts` dà lo stile pixel art: texture a pixel generate dal codice, scena disegnata a bassa risoluzione e ingrandita a blocchi, contorni scuri e palette ridotta con retinatura.
- Font: Pixelify Sans e Jacquard 12 (licenza SIL OFL), da `@fontsource/pixelify-sans` e `@fontsource/jacquard-12`.
- `src/ui/`: menu, carte, apertura delle buste e HUD, in DOM semplice.
- `src/audio.ts`: suoni sintetizzati con WebAudio, senza file.
- Pubblicazione: `.github/workflows/pages.yml` la pubblica su GitHub Pages in `/cripta/`.

![Base](screenshots/base.png) ![Busta](screenshots/busta.png) ![Gioco](screenshots/gioco.png) ![Boss](screenshots/boss.png) ![Mostri](screenshots/mostri.png)
