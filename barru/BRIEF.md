# Barrù (era: Cripta in prima persona)

QUESTION:   Cripta è divertente vista dagli occhi dell'eroe, con le magie disegnate col dito e una storia al centro?
CORE VERB:  Guardare un nemico e disegnare il segno della magia mentre si combatte.
THROWAWAY:  no, cresce. Resta una copia separata: `cripta/` non va mai toccata.
KEEP IF:    chi prova usa i segni da solo in combattimento e ha voglia di sapere come va avanti la storia.
KILL IF:    i segni non si riconoscono, o camminare e guardare stanca sul telefono.
RESULT:     provvisorio, in attesa della prova su telefono.

- **Eroe:** solo Barrù. La sua storia (13 missioni principali, 15 secondarie) sta in `src/prima/storia.ts`.
- **Valle:** `src/game/valle.ts`, 262×304 caselle: Tollo a sud, la città del Re a nord, altri sei borghi. Boss: Re dei Ratti, Cavaliere d'Ossa, Cuore di Lava, Regina delle Volte, Grumolo. Chi cade non torna.
- **Segni:** cerchio = prima abilità, V = seconda, Z = suprema; dall'albero tetto, spirale, triangolo, N, M, cappio. Il tasto Segni rallenta il tempo e aggancia la mira; poi il tempo riparte e la mano sinistra traccia il segno.
- **Scene:** `regia.ts` (regole, senza grafica), `copione.ts` (inquadrature come dati), `scena.ts` (camera e recitazione). Ogni scena parte e finisce negli occhi.
- **Schermate:** `taccuino.ts` (diario, albero, cataloghi, banchi), `mappa.ts` (carta e viaggio), `cruscotto.ts` (quello che si vede giocando), `barru.css`.
- **Vita del mondo:** `vita.ts` (stranezze, panchine, Ares), `trasporto.ts` (barili e casse), `pesca.ts`, `mercanti.ts`, `gente.ts`.
- Salvataggi con chiavi proprie (`cripta-prima-*`). `npm run pagina` fa la versione in un file solo.

## Secondo atto
- Dopo il finale: il Gigante, la notte del disastro, Tollo da ricostruire, la Voce, la scelta finale.
- Sistemi: fama dei borghi, notti di nebbia coi tre fuochi, otto segni combinati, ordini e crescita di Ares.
- In due: chi si unisce è Isotta; le magie disegnate da lei le lancia chi ospita (messaggio `arte`).
- Mani: `src/prima/mano.ts`. Sguardo degli abitanti: `src/render/view.ts`.
- Da verificare su un telefono vero: fluidità, riconoscimento dei segni, gioco in due su due reti diverse.
