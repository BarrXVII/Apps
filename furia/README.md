# Furia

Gioco di combattimento 2D in pixel art per browser: 16 lottatori con due stili ciascuno, 8 arene che si rompono, storie, squadre 2 contro 2, giganti e un creatore di lottatori. Si gioca da soli, in due sullo stesso dispositivo o online con un amico.

- `npm run dev` avvia, `npm test` prova regole e online, `npm run build` crea `dist/`.
- `src/game`: regole a passo fisso (60 al secondo) con stato JSON puro, uguale su tutti i dispositivi.
- `src/net`: online. I due browser si parlano direttamente (PeerJS, codice di 4 lettere); viaggiano solo i tasti e, se arrivano tardi, la lotta torna indietro e si corregge (`rollback.ts`).
- `src/render`: ogni pixel del gioco vale 3 unità di mondo (`U`); i lottatori sono disegnati dal codice e ridotti a sprite con tavolozza e contorno.
- `pixelfx/`: prepara gli effetti in `public/fx` a partire dalla libreria in `../cripta/pixelfx` (Sprite Fusion, licenza MIT). Si rilancia con `node pixelfx/prepara.mjs` solo se cambia l'elenco.

Per provare l'online senza server pubblico: avviare un server `peer` in locale e aprire due pagine con `?peer=127.0.0.1:PORTA`.
`?prova=1` espone la partita in `window.furia` per i controlli automatici.
