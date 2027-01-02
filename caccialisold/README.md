# Caccia li sold

Gioco da tavolo di compravendita ambientato in Abruzzo, pensato per il telefono in verticale.
È un gioco originale: tabellone, luoghi, numeri, carte, pedine, costruzioni, disegni e suoni sono fatti per questo progetto.

## Come si gioca

- Si tirano due dadi e si gira un anello di luoghi veri, dall'Aquila alla costa e ritorno. Il doppio dà un tiro in più, una volta sola.
- Al **Bivio** si sceglie: la costa (5 luoghi) o la Majella (3 luoghi, più corta).
- Un luogo libero si compra, oppure va all'asta fra tutti. Chi si ferma dagli altri paga l'affitto; alle botteghe lascia qualcosa anche chi passa.
- Con una zona completa l'affitto raddoppia e si costruisce, una costruzione per zona a turno: chiosco, ristorante, B&B, poi rifugio, trabocco, cantina o teatro.
- Le **stagioni** cambiano ogni tre mesi e danno il 50% in più a mare, valli, monti o città. Ogni anno gli affitti salgono del 20%.
- A ogni giro si vende la lana: 90 € più 10 € per pecora.
- Scambi, ipoteche e costruzioni si fanno nel proprio turno. Chi non riesce a pagare esce.
- Partita breve: due anni, vince il più ricco. Partita lunga: vince l'ultimo in piedi.

Si gioca da 2 a 4, persone o computer, sullo stesso telefono oppure online: chi ospita crea la stanza e manda il link o il codice di 5 lettere.

## Online

- Chi ospita tiene l'unica copia vera della partita: dadi, mazzo e regole. Gli altri mandano solo la mossa, che viene controllata.
- Il collegamento è diretto fra i telefoni (PeerJS); se non riesce passa, cifrato, da un server di messaggi pubblico.
- Chi perde la linea, blocca lo schermo o chiude la pagina rientra allo stesso posto, anche chi ospita. Chi ospita può far giocare il computer al posto di un assente.
- Si chiede solo un soprannome. Partite e preferenze restano nel telefono.

## Com'è fatto

| File | Che cosa contiene |
| --- | --- |
| `src/dati.ts` | luoghi, zone, prezzi, carte, stagioni |
| `src/regole.ts` | tutte le regole, senza grafica |
| `src/ia.ts` | il giocatore computer |
| `src/tavola.ts` | forma del tabellone |
| `src/vista.ts`, `modelli.ts`, `effetti.ts` | scena 3D, pedine, costruzioni, particelle |
| `src/pennello.ts`, `piatti.ts`, `lettere.ts`, `ritratti.ts` | disegni e scritte |
| `src/suoni.ts` | suoni e musica, generati dal codice |
| `src/rete/` | stanza online, collegamento, riserva |
| `src/main.ts`, `stile.css` | schermate e comandi |
| `src/salva.ts` | salvataggi (`caccialisold.` in localStorage) |

`npm ci`, `npm test`, `npm run build`. Per le prove: `?prova` espone lo stato, `?seme=7` fissa i dadi, `?peer=host:porta` e `?ponte=porta` usano server locali.

## Licenze

- three.js, PeerJS: MIT.
- Caratteri Sansita Swashed (The Sansita Swashed Project Authors) e Barlow Semi Condensed (The Barlow Project Authors), presi da Fontsource e inclusi nel gioco: SIL Open Font License 1.1.
- Le scritte "Caccia li sold" e "'Ngul a mammt", le banconote e le monete sono disegnate in codice con soggetti nostri (pecora, orso, trabocco, Gran Sasso): non riproducono denaro vero.
- Nessun'altra immagine, suono o modello esterno.
