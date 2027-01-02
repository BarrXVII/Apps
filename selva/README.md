# Selva

Sopravvivenza e costruzione in prima persona, in stile low poly. Il camper si è rotto a metà escursione, su un'isola abitata: si impara a giocare con una breve lezione, si raccoglie la Dentona (un'ascia fatta coi pezzi del camper), si abbattono alberi, si alza una base pezzo per pezzo, si resiste agli assalti notturni e si ripara una radio per chiamare aiuto. In alternativa si cercano tre idoli e si sfida il Re Pallido. Nei villaggi ci sono bottini, una tribù che baratta e una che va convinta; borse e zaini perduti si aprono; prede e trappole danno carne da cuocere sul fuoco. Il quaderno segna ogni creatura incontrata. C'è anche una modalità pacifica, senza nemici. Si gioca nel browser, col telefono in orizzontale o con mouse e tastiera.

    npm ci
    npm run dev      # prova in locale
    npm test         # regole della base, economia, isola
    npm run build    # sito in dist/

## Dove sta cosa

- `src/dati.ts`: cose, ricette, pezzi, costi, durata del giorno, forza degli assalti.
- `src/base.ts`: griglia, stabilità, crolli, urti. Senza grafica. `src/cantiere.ts`: anteprima, aggancio, montaggio, oggetti posati.
- `src/terreno.ts`: isola, lago, alberi e cose da raccogliere, tutto da un seme. `src/scena.ts`: cielo, luci, bosco, effetti sull'immagine.
- `src/forme.ts`: alberi, muri e oggetti fatti a mano, un colore per faccia, più la direzione della fibra. `src/pittura.ts`: la grana dipinta all'avvio (legno, pietra, aghi, terra) e il rilievo; nessun file di texture.
- `src/decoro.ts`: tutto il riempimento dell'isola, con posti e ingombri. `src/natura.ts`: vento, acqua, stormi, farfalle. `src/effetti.ts`: fiamme, fumo, urti, schegge.
- `src/scheletro.ts`: ossa, braccia e corpo di chi gioca.
- `src/filo.ts`: il collegamento diretto fra due giocatori (PeerJS: codice, ricollegamento). `src/rete.ts`: la partita in due. Chi ospita muove creature, tempo e trappole; il resto viaggia come differenze. `src/amico.ts`: l'altro giocatore. In locale: `npx peerjs --port 9000` e `?peer=127.0.0.1:9000`.
- `src/gioco.ts`: la partita. `src/creature.ts`: chi vive sull'isola. `src/ritratti.ts`: i ritratti del quaderno. `src/mani.ts`: braccia e attrezzi.
- `src/legna.ts`: i tronchi a terra, con la loro fisica (capsule con due capi, pile, sonno). `src/mappa.ts`: la carta che si disegna camminando e i segni.
- `src/luoghi.ts`: camper, campi, villaggi, borse da aprire. `src/fabbrica.ts`: Dentona, mobili, trappole, capanne, abiti.
- `src/sotto.ts` e `src/grotte.ts`: le tre grotte (stanno lontano sulla stessa griglia, oltre `SOTTO`), i cristalli e gli idoli. `src/re.ts`: l'altare, il duello col Re Pallido e il finale alternativo.
- `src/armi.ts`: armi e armature. `src/zattera.ts`: navigazione. Stagioni in `src/dati.ts` (`stagione`, 16 giorni a giro), neve e ghiaccio in `src/natura.ts`.
- `src/carro.ts`: carrello spinto a mano e teleferica (le torri si accoppiano da sole per vicinanza, in ordine di id). Note sulla mappa in `gioco.note`. I pezzi nuovi vanno aggiunti solo in fondo a `PEZZI`: i salvataggi usano la posizione.
- `src/lupo.ts`: il lupo da addomesticare. `src/tempesta.ts`: temporali, fulmini, incendi, nebbia. `src/assalto.ts`: ariete, scala e sassi dei nuovi nemici (`rinforzi` e `DUREZZA` in `src/dati.ts`).
- `src/incarichi.ts`: incarichi, stima e scambi dei due villaggi (stato in `gioco.conti`, condiviso in due). `src/relitto.ts`: il peschereccio affondato; immersione e fiato in `gioco.muoviti` e `gioco.bisogni`.
- `src/nuovi.ts`: geometria dei pezzi nuovi (curvi, triangolari, palafitte, ponti, levatoio), degli arredi tecnici e della cassa. `src/stampi.ts`: le costruzioni pronte e i progetti salvati, come sagoma da completare pezzo per pezzo. `src/muratore.ts`: annulla, posa continua, spostare, rinforzare, verniciare, copiare. `src/libretto.ts`: il menu a schede con i preferiti.
- `src/corrente.ts`: mulini, ruote, cavi automatici, lampade, recinto elettrico e fossati. La rete è calcolata uguale dalle due parti. `src/cantina.ts`: stanze sotto le botole (coordinate x > 850, z > 700) e passaggi segreti.
- `src/compagni.ts`: l'aiutante (legna, riparazioni) e il cervo da cavalcare; lo stato sta in `gioco.conti` e viaggia da solo.
- `src/sviluppo.ts`: cassa dello sviluppatore, sbloccata da un codice di cui qui c'è solo l'impronta.
- `src/caduta.ts`: come cade un albero. `src/caccia.ts`: carne, cottura, trappole.
- `src/suoni.ts`: tutti i suoni, sintetizzati.
- `scripts/modelli.mjs`: riduce i modelli scaricati in low poly e scrive `public/m/`.
- I modelli si muovono sul posto: è il gioco a spostarli. Se un file nuovo fa avanzare la radice (come cervo e orso) ci pensa `sulPosto` in `src/modelli.ts`; `vp` e `vc` in `src/creature.ts` accordano le zampe alla velocità. Lo controlla `tests/corsa.test.ts`.
- `?prova` nell'indirizzo mette a disposizione gli strumenti di collaudo nella console.

## Crediti

Modelli 3D da Sketchfab, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ridotti in low poly e ricolorati:

jazbattgl (Terror Engine – Decayed, Terror Engine – Medusa) · WildMesh_3D (Realistic Animated Elk) · bluekiwi.dog (Hare animated) · bamenwo05 (FPS Female Arms) · skyjimtw (Stone Axe) · Got2b (Primitive stone axe) · Faust_D_Readfull (Spear) · JeanStroh (Recurve Bow) · bumstrum (Torch stick) · volvor (Wooden Workbench) · Melonpolygons (Medieval Chest) · Batuhan13 (Old transmitter) · jhepic (Sleeping bag) · LostModels2025 (Totem) · INGSOC1984 (Piper PA-28) · robinmikart (Free Low-poly Vintage Hippy Camper Van) · kobiS21 (Low-poly animated Man) · WildMesh_3D (Realistic Animated Bear) · pxltiger (Fox) · anru97580 (Boar) · victory_ (wolf low poly rigged) · thomaslean (A Backpack For An Adventure) · amineloop (Duffel Bag) · sergeilihandristov (Suitcase) · herda (Basket)

Luce, vento, erba, alberi e acqua: le tecniche sono spiegate nella skill `lowpoly-realistico` (`.agents/skills`), il codice in `src/natura.ts` e `src/scena.ts`.

## Materiali

Forme low poly, superfici realistiche: `src/materia.ts` sceglie il materiale dal colore di ogni faccia e lo proietta nello spazio, senza coordinate disegnate a mano. Le immagini stanno in `public/t` (512, telefono) e `public/t2` (1024, computer in Alta); `python3 scripts/texture.py CARTELLA_DI_LAVORO` le rifà.
Origine: texture CC0 di [Poly Haven](https://polyhaven.com) (i nomi sono in `scripts/texture.py`); taglio del legno, acciaio, fogliame, pelo, pelle e osso sono generati dallo script.
Bassa usa solo il colore, Media rilievo da vicino, Alta tutto. I danni dei pezzi passano per il canale rosso del colore dell'istanza, col blu a 2 come segnale.

## Guida e HUD

- `src/guida.ts`: le cinque pagine del manualetto (mostrato una volta prima della prima partita, poi da «Come si gioca»), il progresso degli obiettivi e i consigli che arrivano una volta sola quando servono. Le foto sono in `public/guida/`.
- `src/taglio.ts`: il taglio dell'ascia. L'albero colpito esce dalla folla, lo shader toglie il cuneo e una mesh mostra il legno vivo; a ogni colpo il cuneo si allarga, poi resta il ceppo.
- HUD: vita, fiato, fame, sete e caldo a sinistra; bussola, ora e obiettivo in alto. Il titolo grande prende per un attimo il posto dell'obiettivo, così non si sovrappongono. Finché c'è il titolo gli avvisi aspettano in fila; poi se ne vedono due al massimo, o uno se sono lunghi e arriverebbero al mirino, ognuno per almeno due secondi e mezzo. Lo controlla `scripts/prova-hud.cjs` nel browser.

## Regole che non si vedono ma contano

- Posto occupato: `Gioco.gia` dice se lì c'è un masso o un oggetto dell'isola, `Gioco.sgombra` raccoglie le piante piccole sotto fondamenta e mobili, `Cantiere.libero` tiene lontani i massi e gli alberi che ricrescono all'alba.
- Muri: `Gioco.murato` ferma i colpi in mischia, le frecce si fermano al primo muro o tronco. Le finestre lasciano passare.
- Niente si perde: la sacca resta sul pavimento dove si è caduti e tiene ciò che non entra nello zaino; le cose a terra si salvano (`terra`, al massimo 80).
- Zaini persi: `G.sacche` è un elenco (`src/perso.ts`). Una seconda caduta ne aggiunge uno; se si cade entro cinque metri da un altro le cose si uniscono. Stanno tutti sulla mappa, il più vicino anche sulla bussola.
- Smontare (`src/smonta.ts`): pezzi e mobili, con la mazza in mano o dal libretto, sempre con una conferma che vale tre secondi. Torna metà di quello che il pezzo è fatto adesso, meno se è rovinato (`resaPezzo`, `resaArredo` in `src/dati.ts`). Chi aggiunge un mobile che tiene qualcosa lo deve mettere in `contenuto`, così non si perde se si smonta o se lo rompono.
- Muri e mani: una cosa si usa solo se fra gli occhi e lei non c'è un muro o una porta chiusa (`davanti` in `src/gioco.ts`).
- Ricaricare la pagina: l'assalto riparte con gli stessi nemici, almeno a 34 metri e con sette secondi di respiro; chi era caduto si risveglia e lo zaino resta a terra. Un salvataggio con campi rovinati si apre lo stesso.
- Assalti (`src/dati.ts`): quanti (`assalto`), quanto picchiano (`ferocia`), quanto rompono (`furia`, `SFONDA`), quanti insieme (`addosso`) e dopo quante ore si stancano (`ritirata`). Ognuno cresce piano con le notti; `DUREZZA` separa Facile, Normale e Difficile.
- Avvio: prima del titolo arrivano solo `cose.glb` e `roba.glb`, dietro al titolo le creature e poi i materiali. Chi tocca Gioca prima aspetta davanti alla barra (`attendi` in `src/main.ts`): in partita non manca mai nessuno. Dopo aver rifatto i modelli lanciare `node scripts/sfoglia.mjs`, che toglie le immagini rimaste dentro senza servire a niente.
- Terra sotto gli alberi: è una sfumatura nello shader del terreno (`uCol` in `src/scena.ts`, `src/materia.ts`), non un colore per faccia, altrimenti tornano gli spigoli.
- Chiudere una partita passa da `Scena.via()`: libera ombre, scheletri e trame. Chi aggiunge una risorsa nuova alla scena la liberi lì.

## Meccanico e mondo che reagisce

- `src/meccanico.ts`: Impostazioni → «Qualcosa non va?». Ogni problema (`GUASTI`) è una lista di prove che controllano e riparano lo stato della partita; chi è ospite chiede a chi ospita. Gira tutto nel gioco, senza servizi esterni; il rapporto da copiare non contiene nomi.
- `src/pendio.ts` — inclinazione e appoggio degli oggetti sui pendii
- `src/sangue.ts` — schizzi, macchie a terra e arti che si staccano (si spegne dalle impostazioni)
- `src/lotta.ts` — colpo caricato, schivata, testa e gambe
- `src/salvataggi.ts` — quattro posti e copia su file
- `src/barra.ts` — i cinque attrezzi in basso
- `src/prova.ts` — venti secondi per scegliere la grafica
- `src/memoria.ts`: tagli e pigne per zona, astuzia dei Pallidi (`conti.im_*`, `tat_*`) e orme. `src/notti.ts`: fischietto, luna rossa, casa accogliente. `src/album.ts`: foto e quadri. `src/voce.ts`: microfono vicino o via radio.
- `src/pozzi.ts` e `src/sogni.ts`: posti oltre `ALTROVE` (`src/altrove.ts`). `src/caccia.ts`: trappole legate fra loro (`lega`).
- `src/sagoma.ts`: ricava gli urti dalla forma vera di tende, capanne, barche e borse. `ingombro` in `src/decoro.ts` è lo spazio di ogni decorazione: chi aggiunge un genere nuovo lo deve mettere in `LARGO`, così niente finisce dentro qualcos'altro.

## Cima Bianca, tempio e storia

- `src/cima.ts`: la montagna a nord, sopra `CIMA_DA` metri: neve eterna, ghiaccio, stambecchi, lupi bianchi e Gelidi. `cima.qui` (0-1) dice quanto si è nella neve e comanda freddo, passo e neve che cade.
- `src/tempio.ts`: la quarta grotta, con tre prove: piastre, leve, anelli. In due servono entrambi; da soli bastano 12 pietre e una corsa. Lo stato sta in `fatti` (`@t1`-`@t3`) e `conti`.
- `src/storia.ts`: otto fogli. In due il segno a margine lo vede solo chi ha trovato il foglio (`conti.tr_*`).
- `src/eventi.ts`: mercante, lancio dall'aereo e mandria, tre ogni cinque giorni. Il giorno dice quale, chi ospita decide dove.
- `src/allevamento.ts`: pollaio e ovile. In un `Posato` gli animali stanno in `tronchi`, i giorni di cibo in `acqua`, i prodotti in `cose`.
- `src/trofei.ts`: teste e pesci da appendere, primati. `src/aspetto.ts`: vestiti e capelli, salvati sul dispositivo e mandati all'altro.
