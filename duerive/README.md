# Due Rive

Duello di carte in tempo reale per telefono in verticale. Partite da 3 minuti (più uno di supplementari) contro il computer.

- **Campo**: tre ponti (due ponticelli fragili ai lati, uno grande al centro) e quattro torri per parte. I ponti crollano e dopo 14 secondi si riparano; uno resta sempre in piedi.
- **Eroe**: sempre in campo, va dove tocchi; la suprema si carica col tempo e coi suoi colpi.
- **Carte**: 12 (8 truppe, 2 magie, 2 edifici), mazzo da 8, si potenziano con le monete.

## Com'è fatto

| File | Cosa contiene |
| --- | --- |
| `src/carte.ts` | tutti i numeri: carte, eroi, torri e loro posti |
| `src/sim.ts` | le regole, senza grafica: passo fisso, stesso seme = stessa partita |
| `src/ia.ts` | l'avversario: prova le mosse su una copia della partita |
| `src/figure.ts`, `src/arena.ts`, `src/effetti.ts` | personaggi, campo e particelle, tutti fatti in codice |
| `src/vista.ts` | regia: legge stato ed eventi della partita, non li cambia |
| `src/main.ts` | menu, dita, salvataggio |

`npm run dev` per giocare, `npm test` per le regole. `tests/torneo.sh medio medio 40` fa giocare il computer contro sé stesso e stampa la percentuale di vittorie di ogni carta: da rifare quando si toccano i numeri. `figure.html` mostra i personaggi da vicino (solo in sviluppo). `?prova` nell'indirizzo espone `window.__g` per le prove automatiche.
