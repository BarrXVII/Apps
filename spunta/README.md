# Spunta ✅

Le cose di tutti i giorni trasformate in un gioco (PWA, in italiano). Ogni cosa fatta ti regala una capsula con un collezionabile: più è difficile, più è raro. Funziona offline e i dati restano sul telefono (IndexedDB + copia in localStorage), senza account né server.

```bash
npm install
npm run dev      # sviluppo
npm test         # test della logica (premi, ricorrenze, resoconti, archivio)
npm run build    # build di produzione in dist/
```

## Funzioni
- **Oggi**: livello e XP, capsule da aprire, anello dell'acqua, cose da fare di oggi, umore, uscite del mese, focus e riepilogo della settimana.
- **Cose da fare**: checklist con 4 difficoltà (facile, media, difficile, epica), categorie, scadenze, ripetizione ogni giorno o in alcuni giorni, serie 🔥, vista per giorno, tutte, fatte.
- **Obiettivi principali: acqua e passi**, sempre attivi e in evidenza in "Oggi".
- **Contapassi in tempo reale con la posizione (GPS)**: avvii una camminata e l'app misura la strada fatta, stima i passi con la lunghezza del passo (modificabile, 75 cm di base) e li aggiunge all'obiettivo man mano. Tempo, distanza, velocità, percorso disegnato e stato del GPS dal vivo; pausa, ripresa e fine; elenco delle camminate di oggi. Filtra il rumore del GPS e non conta i tratti oltre 15 km/h (auto, treno). Tiene lo schermo acceso (Wake Lock); con il telefono bloccato la posizione si ferma. Mentre cammini, una pastiglia in alto mostra passi e tempo in tutta l'app. I passi si possono anche segnare a mano.
- **Altri obiettivi** da scegliere (frutta e verdura, lettura e movimento attivi di base): oltre a questi meditazione, studio, aria aperta, pause dal telefono, stretching, corsa, bici, lingua straniera, strumento musicale, diario, cose belle di oggi, vitamine e medicine, skincare, cucinare a casa, sentire qualcuno, piante, passeggiata col cane, pulizie, sera senza schermi, più quelli che crei tu (nome, icona, unità, quantità, colore). Ognuno raggiunto vale una capsula di bronzo; tutti insieme, acqua compresa, una d'argento. I passi si copiano dall'app Salute o dal contapassi: un'app web non può leggerli da sola.
- **Acqua**: obiettivo e bicchiere personalizzabili, promemoria ogni N minuti in una fascia oraria (avviso con l'app aperta, più l'export `.ics` per il calendario del telefono, che li fa suonare anche ad app chiusa).
- **Soldi**: entrate e uscite con categorie, movimenti fissi mensili (stipendio, affitto…), resoconto **settimanale, mensile e annuale** con grafico, confronto col periodo prima, categorie, media al giorno e risparmio.
- **Salvadanaio dei risparmi**: nel gioco del salvadanaio, in modalità "Risparmio", le monete finiscono su una carta in stile carta di credito (nei colori del tema, con chip, titolare, versamenti e data) che mostra quanto hai messo da parte. Si possono anche riprendere soldi. Obiettivo di risparmio facoltativo con barra di avanzamento e una capsula d'oro quando lo raggiungi. I risparmi non contano come uscite; in "Soldi" c'è un riquadro con il totale e Pippo ogni tanto ricorda l'obiettivo.
- **Limiti di spesa** settimanale, mensile e annuale (anche tutti insieme): barra colorata, quanto resta e quanto si può spendere al giorno, avvisi all'80% e al 100%. Chi chiude un periodo dentro il limite vince una capsula (bronzo a settimana, argento al mese, oro all'anno). Il vecchio "budget mensile" diventa da solo il limite mensile.
- **Pippo**, la calopsite di Spunta (grigia, con la faccia grigia e le guance arancioni tonde): sta appollaiato sulla barra in basso (con il trespolo nei colori del tema) e ogni 30 minuti o ogni ora, a scelta, mentre l'app è aperta, dice qualcosa:
  - una curiosità tra oltre 100 (storia, scienza, spazio, videogiochi, social, spettacolo, animali, calopsiti, cibo, sport, mondo, parole);
  - attualità da Wikipedia in italiano: gli articoli più letti in questi giorni e "accadde oggi" (una richiesta al giorno, si può spegnere);
  - le cose da fare di oggi ancora aperte, i limiti di spesa, l'acqua e gli obiettivi, con un pulsante per andarci.
  Toccandolo parla subito. Si spegne o si regola dal Profilo.
- **12 minigiochi che segnano qualcosa**: macchina delle capsule (collezione), scoppia le bolle e dado delle sfide (cose da fare), contapassi (passi), cesto della frutta (frutta e verdura), palloncino (qualsiasi obiettivo), riempi il bicchiere (acqua), salvadanaio (soldi), ruota dell'umore, piantina del focus (pomodoro), respira (pausa guidata), luna del sonno.
- **Collezione**: 20 serie × 15 pezzi = 300 collezionabili (tra cui Safari, Fattoria, Motori e Street food), ognuno anche in versione ✨ brillante (600 in tutto). 5 rarità; le capsule bronzo/argento/oro/diamante arrivano dalle cose da fare facili/medie/difficili/epiche e hanno probabilità diverse. L'apertura ha tre fasi che crescono con la rarità: la capsula cade e trema (più volte e con un bagliore del colore della rarità), esplode con lampo, onda d'urto, particelle e scossa dello schermo, poi la carta compare girando con aura, raggi, stelline, scritta "LEGGENDARIO!" e coriandoli. I doppioni diventano polvere di stelle, che serve a creare i pezzi mancanti. Le serie complete sbloccano temi e titoli.
- **Trofei**: 28 traguardi (acqua, passi, obiettivi, umore, soldi, focus, collezione…) con capsule in premio. Ogni livello regala una capsula d'argento.
- **Font**: Unbounded per titoli e numeri, Outfit per il testo, inclusi nell'app.
- **Temi**: 8 temi liberi, 11 da sbloccare con le serie, più il tema "su misura" con due colori a scelta; modalità chiara, scura o automatica; animazioni, suoni e vibrazione disattivabili.
- **Dati**: backup JSON, ripristino e cancellazione totale.
- **Protezione dei dati**: copie di sicurezza automatiche (una al giorno per gli ultimi 3 giorni, più la più completa di sempre) in un archivio separato. Una partenza vuota non può sovrascriverle. Se l'app si apre vuota propone "Recupera i miei dati" e permette di ripristinare un file di backup già dalla schermata di benvenuto; se si ricomincia da capo, in "Oggi" compare l'avviso che c'è una copia più completa. Nel Profilo c'è l'elenco delle copie. Prima di sovrascrivere l'archivio principale, se all'avvio non si era letto, ne salva il contenuto. Consigli in "Oggi": installare l'app sulla Home (spiegando che su iPhone Safari e l'icona hanno dati separati) e fare un backup ogni due settimane.

## Struttura
- `src/lib/`: logica senza interfaccia (`store.ts` per stato e azioni, `storage.ts` per l'archivio, `rewards.ts` per capsule, livelli e trofei, `catalog.ts` per i collezionabili, `money.ts` per i resoconti, `tasks.ts` per le ricorrenze, `themes.ts` per le palette).
- `src/screens/`, `src/games/`, `src/components/`: l'interfaccia in React.
- Pubblicazione: `.github/workflows/pages.yml` la pubblica su GitHub Pages in `/spunta/`, accanto a Luna, Garage e Vero?.

![Oggi](screenshots/oggi.png) ![Giochi](screenshots/giochi.png) ![Capsula](screenshots/capsula.png) ![Soldi](screenshots/soldi.png) ![Tema scuro](screenshots/scuro.png)
