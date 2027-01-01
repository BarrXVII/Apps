# Due Rive

Duello di carte in tempo reale per telefono in verticale. Partite da 3 minuti (più uno di supplementari) contro il computer o contro un amico.

- **Campo**: tre ponti (due ponticelli fragili ai lati, uno grande al centro) e, per parte, un galeone arenato con tre difese: coffa, cannone su zattera, polena che sputa acqua. Vince chi affonda il galeone. La mappa è più grande dello schermo: si scorre col dito, si ingrandisce con due. I ponti crollano e dopo 14 secondi si riparano; uno resta sempre in piedi.
- **Eroe**: sempre in campo, va dove tocchi; la suprema si carica col tempo e coi suoi colpi.
- **Carte**: 19, 12 subito e 7 da vincere; mazzo da 8, si potenziano con le monete.
- **Isole**: otto capitani, ognuno col suo mazzo e la sua testa; stelle, bauli e carte nuove. Quattro arene: sole, notte, neve, marea.
- **Sfida un amico**: codice da scambiarsi, i due telefoni giocano la stessa partita e si mandano solo i comandi (`src/duello.ts`). Se cambiano regole o numeri, alza `VERSIONE`.

## Com'è fatto

| File | Cosa contiene |
| --- | --- |
| `src/carte.ts` | tutti i numeri: carte, eroi, difese e loro posti |
| `src/sim.ts` | le regole, senza grafica: passo fisso, stesso seme = stessa partita |
| `src/ia.ts` | l'avversario: prova le mosse su una copia della partita |
| `src/scultura.ts`, `src/persone.ts`, `src/figure.ts` | corpi e visi modellati per unione di forme morbide; navi e difese |
| `src/volti.ts` | teste ed espressioni: forma del viso e tabella `UMORI` |
| `src/isole.ts`, `src/salva.ts` | viaggio, bauli, progressi |
| `src/duello.ts`, `src/filo.ts` | partita in due |
| `src/pose.ts` | pose, passi ed entrate di ognuno; le mani che impugnano a due arrivano sul manico con spalla e gomito veri |
| `src/tessuti.ts`, `src/oggetti.ts`, `src/arena.ts`, `src/effetti.ts` | materiali, campo e particelle, tutti fatti in codice |
| `src/vista.ts` | regia: legge stato ed eventi della partita, non li cambia |
| `src/main.ts` | menu, dita, salvataggio |

`npm run dev` per giocare, `npm test` per le regole. `tests/torneo.sh medio medio 40` fa giocare il computer contro sé stesso e stampa la percentuale di vittorie di ogni carta: da rifare quando si toccano i numeri. `figure.html` mostra i personaggi da vicino (solo in sviluppo). `?prova` nell'indirizzo espone `window.__g` per le prove automatiche.
