# Garage 🔧

Gioco di strategia e scelte (PWA, in italiano). Fondi una startup di intelligenza artificiale in un garage, con 250.000 €, e devi portarla a una valutazione di **1 miliardo di euro**. A ogni traguardo la sede cresce: garage → coworking → ufficio → piano intero → campus → grattacielo. Funziona offline e la partita resta salvata sul telefono.

```bash
npm install
npm run dev      # sviluppo
npm test         # test del motore di gioco
SIM=1 npm test   # simula centinaia di partite e stampa i finali (per il bilanciamento)
npm run build    # build di produzione in dist/
```

## Come si gioca
- **Inizio**: scegli il nome, il settore (tutor per studenti, assistente per medici, agenti per aziende, studio video) e chi sei (ricercatrice, venditore, idealista). Ogni scelta cambia prezzi, crescita, rischi e bonus.
- **Ogni mese**: assumi o licenzi (ricerca, ingegneria, crescita, sicurezza), poi scegli 2 azioni: addestrare il modello, nuove funzioni, marketing, test di sicurezza, cercare investitori, pausa per il team, energia rinnovabile.
- **Eventi**: dilemmi con due scelte e conseguenze, a volte mesi dopo: dati protetti da copyright, AI Act, deepfake, jailbreak virali, GPU care, offerte di Titan, la mamma che chiama…
- **Fine mese**: ricavi, costi, utenti nuovi e persi, valutazione, notizie dal mondo.
- **8 finali**: il grattacielo, venduta a Titan, piccola ma solida, startup zombie, cassa vuota, scandalo, tutti a casa, bloccati dall'Autorità.

## Struttura
- `src/game/`: il motore, senza interfaccia (`engine.ts` per i turni, `core.ts` per conti e valutazione, `events.ts` per le carte, `data.ts` per settori, azioni e notizie, `save.ts` per il salvataggio in localStorage).
- `src/ui/`: le schermate in React.
- Pubblicazione: `.github/workflows/pages.yml` la pubblica su GitHub Pages in `/garage/`, accanto a Luna.

Personaggi, aziende e fatti del gioco sono inventati.

![Titolo](screenshots/titolo.png) ![Ufficio](screenshots/ufficio.png) ![Evento](screenshots/evento.png) ![Finale](screenshots/finale.png)
