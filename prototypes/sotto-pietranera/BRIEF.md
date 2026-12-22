# Sotto Pietranera, prototipo

QUESTION:   Col telefono in mano, in prima persona, martellate e magie disegnate col dito divertono?
CORE VERB:  Leggere il colpo del nemico, scansarsi e rispondere (martello o runa).
THROWAWAY:  sì. Usa modelli, trame e suoni di `cripta/src`, che non importa nulla da qui.
TIMEBOX:    una sessione: una stanza, tre ondate, tre rune, una suprema.
KEEP IF:    senza spiegazioni si vince la prima ondata, si disegna almeno una runa e si preme "Ancora".
KILL IF:    il pollice non riesce a mirare e colpire insieme, o le rune si evitano perché scomode.
RESULT:     provvisorio: funziona nelle prove automatiche, manca la partita dell'utente sul telefono.

Le manopole da girare (danni, tempi, distanze) sono in `K`, in cima a `src/main.ts`.

```bash
(cd ../../cripta && npm ci)   # usa le sue librerie
npm run dev                   # sviluppo
npm test                      # riconoscimento delle rune
npm run build                 # una pagina sola in dist/index.html
```

## Dopo il via dell'utente (non prima)

Chiesto dall'utente il 22 dicembre 2026, da fare solo se il prototipo gli piace:

- il protagonista è **Barrù**, prima di diventare "il boss errante" di Cripta: allora era l'eroe più riconosciuto, più forte e più temuto di tutta la regione di Pietranera;
- una storia dettagliata tutta su di lui, con un colpo di scena che spiega come è diventato cattivo;
- da tenere d'accordo con quello che Cripta dice già di lui (`cripta/src/game/barru.ts`, `story.ts`).
