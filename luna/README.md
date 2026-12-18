# Luna 🌙

App per il ciclo mestruale (PWA), privata: tutti i dati restano sul dispositivo (IndexedDB). Niente account, server o tracciamento.

```bash
npm install
npm run dev      # sviluppo
npm test         # test della logica del ciclo
npm run build    # build di produzione in dist/
```

## Dove usarla
- **Sul telefono (PWA)**: GitHub Pages, tramite `.github/workflows/pages.yml` (che pubblica anche Garage in `/garage/`, Vero? in `/vero/` e Spunta in `/spunta/`). La prima volta serve attivare *Settings → Pages → Source: GitHub Actions*. Poi ogni push su `master` che tocca `luna/` la ripubblica. L'app installata scarica la nuova versione alla prima apertura con internet, e i dati restano sul dispositivo.
- **Su claude.ai (artifact)**: stesso codice. Lì i dati vanno nello spazio privato dell'utente su claude.ai, e `confirm()`, i download e il service worker sono sostituiti dalle versioni compatibili.

## Funzioni
- **Onboarding** con 3 domande, poi subito alla home
- **Oggi**: anello del ciclo, settimana, bento con prossimo ciclo, finestra fertile, affidabilità della previsione e ciclo medio; spiegazione di ogni fase; avviso "nei prossimi giorni potresti notare…"
- **Calendario**: mestruazioni registrate, previste, finestra fertile e ovulazione; dettaglio del giorno
- **Analisi**: grafico della durata dei cicli (anche come tabella), regolarità, fase luteale, schemi dei sintomi, sintomi più frequenti per fase
- **Previsioni intelligenti**: media pesata sui cicli recenti, cicli anomali esclusi, durata delle mestruazioni imparata dai dati, ovulazione ricavata dai test LH positivi, affidabilità alta/media/bassa e gestione dei cicli irregolari
- **Promemoria**: ciclo in arrivo, finestra fertile e pillola, come notifiche (quando il browser le consente) o banner nell'app, più l'export `.ics` per il calendario del telefono, il metodo più affidabile
- **Privacy**: dati solo in IndexedDB, font inclusi nell'app (nessun CDN), backup JSON e cancellazione totale

## Screenshot

![Oggi](screenshots/home.png) ![Calendario](screenshots/calendario.png) ![Analisi](screenshots/analisi.png) ![Annota](screenshots/annota.png)

## Modalità gravidanza

Da "Oggi" (o dal Profilo) si attiva con "Sono incinta / possibile gravidanza". Luna passa ai colori lavanda e azzurro e mostra:

- **Oggi**: settimana e trimestre, data presunta del parto con conto alla rovescia, grandezza del bambino settimana per settimana, cosa succede al bambino e alla mamma, diario con sintomi della gravidanza.
- **Visite**: checklist di visite ed esami del percorso tipico in Italia, con data e note.
- **Strumenti**: conta-movimenti, timer delle contrazioni (regola 5-1-1), grafico del peso, quando chiamare subito.

Le settimane si contano dall'ultimo ciclo e si possono correggere con la data del medico o dell'ecografia. Subito dopo l'attivazione c'è "Annulla" (per 24 ore); dal Profilo si esce con "Ho sbagliato", "È nato il bambino" o "La gravidanza si è interrotta". I dati del ciclo non vengono mai toccati.
