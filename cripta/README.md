# Cripta 🗝️

Dungeon a piani in 3D dark fantasy in stile low poly anni '90 (PWA, in italiano) con vista dall'alto leggermente inclinata. Scendi piano dopo piano con una squadra di 3 eroi, sconfiggi i mostri e i boss, raccogli monete e apri buste di carte per trovare nuovi eroi. Funziona offline e i progressi restano salvati sul telefono.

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
- **Piani**: ogni piano è generato a caso, più grande di prima, con forzieri, cibo e un cerchio di rune sulle scale: entrando, l'eroe sale nella colonna di luce e lo schermo si chiude a iride, poi riappare nel piano nuovo. Ogni 5 piani c'è un **boss**: battuto, ti dà una busta gratis e un punto di partenza per le discese successive. Se cade tutta la squadra la discesa finisce, ma le monete restano.
- **Buste**: bronzo (3 carte), argento (4, almeno una rara) e oro (5, almeno un'epica), più una bronzo gratis ogni giorno. Una leggendaria è garantita entro 30 buste.
- **Eroi**: 17, divisi in **comune, rara, epica e leggendaria**. Ognuno ha statistiche, un attacco, un'abilità, una suprema e un passivo tutti suoi, più 3 **skin** dark fantasy con armature, mantelli, rune e occhi luminosi diversi. Ogni eroe ha anche un abito (grembiule, cotta di maglia, corsetto, kimono...) e segni sul viso suoi, così si riconosce subito. Più **carte uguali** trovi, più l'eroe sale di **livello** (fino al 10), e ogni livello chiede più carte del precedente (1, 2, 3, 4, 5, 7, 9, 11, 14). Ogni livello dà +10% di vita e attacco, un po' di difesa e di critico. Al livello massimo le carte uguali diventano monete.
- **Attacchi**: l'attacco base è una **combo di tre colpi**: il secondo è un rovescio, il terzo un colpo finale più forte (giro completo con la lama, tre frecce o un dardo che trapassa). Ogni eroe ha anche due **tecniche** da sbloccare ai livelli 3 e 6 (12 in tutto: Vortice d'acciaio, Balzo devastante, Nova di brina, Grandine di frecce, Catena di fulmini, Sanguisuga, Baluardo, Miasma, Dardo spettrale, Grido di guerra, Meteora, Passo spettrale); si sceglie quale usare nella scheda dell'eroe.
- **Pozioni**: ne hai 2 all'inizio (massimo 5); curano il 45% della vita e tolgono fuoco e sanguinamento. Se ne trovano nei vasi, nei calderoni e sui mostri maledetti.
- **Oggetti nella mappa** (13 tipi): altari (Forza, Pietra, Furia, Occhio, Vento) che potenziano una statistica per tutta la discesa; **terme naturali** che riportano al massimo la vita della squadra, una volta per discesa; fontana dell'anima (suprema carica); altare di sangue (vita in cambio di attacco e furto di vita); bara maledetta (libera un mostro forte che lascia un bottino ricco); pozzo dei desideri e incudine runica (si pagano in monete); statua del caduto (rianima un eroe a terra); tomo proibito; portale runico (porta vicino alle scale); calderone (pozione); braciere (armi in fiamme); vasi da rompere.
- **Mostri**: 9 tipi e 4 boss, ognuno con una sagoma diversa (ratto con la coda nuda, scheletro con spada e scudo, arciere incappucciato, melma con le ossa dentro, pipistrello vampiro, orco con la mazza chiodata, sciamano con la maschera cornuta, ragno peloso, spettro in catene) e animazioni proprie: mandibole che si aprono, code e mantelli che ondeggiano, occhi e rune che pulsano, attacchi diversi per arma, contraccolpo quando vengono colpiti, comparsa dal pavimento e caduta alla morte.

## Struttura
- `src/game/`: il motore, senza grafica e testabile. Contiene `heroes.ts`, `enemies.ts`, `packs.ts`, `dungeon.ts` (generazione dei piani), `combat.ts` (il mondo di gioco) e `save.ts`.
- `src/render/`: la scena three.js (modelli fatti di forme semplici, luci, effetti, ritratti delle carte). `pixel.ts` e `retro.ts` danno lo stile low poly anni '90: texture piccole e granulose generate dal codice, vertici che si agganciano a una griglia (il tremolio delle console di allora), texture senza correzione prospettica, colore a 15 bit con retinatura, scena a bassa risoluzione e macchie d'ombra sotto i personaggi.
- Font: Pixelify Sans e Jacquard 12 (licenza SIL OFL), da `@fontsource/pixelify-sans` e `@fontsource/jacquard-12`.
- `src/ui/`: menu, carte, apertura delle buste e HUD, in DOM semplice.
- `src/audio.ts`: suoni e musica sintetizzati con WebAudio, senza file: riverbero da cripta, tre brani dark fantasy (menu, cripta, boss) con bordone, coro, campane e tamburi, e un suono per ogni attacco, mostro e oggetto.
- `src/render/motion.ts`: curve di movimento (skill `natural-motion`). I colpi hanno anticipazione, scatto e ritorno morbido; i corpi si allungano e si schiacciano conservando il volume; mantelli e code seguono con una molla; i numeri del danno salgono ad arco. `tests/motion.test.ts` controlla che nessuna posa scatti da un fotogramma all'altro. Se il sistema chiede meno movimento, la scossa e le animazioni dei menu si riducono.
- `src/render/props.ts` (oggetti della mappa) e `src/render/portal.ts` (cerchio di rune delle scale).
- Pubblicazione: `.github/workflows/pages.yml` la pubblica su GitHub Pages in `/cripta/`.

![Base](screenshots/base.png) ![Busta](screenshots/busta.png) ![Gioco](screenshots/gioco.png) ![Boss](screenshots/boss.png) ![Mostri](screenshots/mostri.png) ![Discesa](screenshots/discesa.png) ![Terme](screenshots/terme.png)
