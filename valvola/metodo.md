# Il metodo (dal video di riferimento di paglietta.spiega, 24 dicembre 2026)

## Cosa dice il video, passo per passo
- Il problema: quasi tutti i video fatti con l'IA *sembrano* fatti con l'IA (mani sbagliate, facce che si sciolgono, scritte senza senso). Dietro ai suoi "non c'è un solo prompt, c'è un sistema".
- **01 Copione**: prima si scrive il gancio, poi il copione.
- **02 Tempi**: ogni movimento cade sulla parola che stai ascoltando.
- **03 Mondi**: un mondo nuovo per ogni idea.
- **04 Controllo**: riguarda i suoi stessi fotogrammi, trova le parti lente e le corregge prima che le veda il pubblico (bozza 1 "lento", bozza 2 "corretto").
- Chiusura: una parola da scrivere nei commenti.
- I numeri di visualizzazioni che cita sono dichiarati da lui, non verificati.

## Cosa si vede e non dice
- Gancio nel primo secondo, con una cosa concreta già in scena e in movimento.
- Una domanda lasciata aperta (il telo col punto interrogativo) che si scopre a metà video.
- Sottotitoli parola per parola, solo la parola chiave è evidenziata.
- Quasi nessun taglio secco: la camera si muove, gli oggetti restano o cadono fuori scena.
- Succede qualcosa di nuovo ogni secondo circa, mai due pose uguali di seguito.
- Personaggio che recita: guarda ciò di cui si parla, cambia espressione sulle parole.
- Luce, ombre e profondità; niente sfondo piatto ripetuto.
- Il quarto in basso e la colonna a destra restano liberi: li coprono i pulsanti dell'app.

## Come lo applichiamo a Valvola (rubber hose, personaggio e colori nostri)
1. Copione parlato, come lo direbbe una persona: una storia, una battuta, una domanda aperta. Voce registrata a scene intere, non a frasi staccate.
2. `tempi.py` trova l'istante di ogni parola; scene ed effetti si agganciano alle parole con `w(scena,'parola')`.
3. Fondali dipinti a tempera, uno diverso per ogni idea e fermi, come nei cartoni veri; personaggi a china su rodovetro, disegnati ogni due fotogrammi, con la loro ombra.
4. Pose con anticipo e rimbalzo, camera che si muove, passaggi diversi tra le scene.
5. `controllo.py` misura quanto si muove ogni mezzo secondo, segna i tratti lenti e impagina i fotogrammi. Si corregge e si ripete finché non ne restano.
6. Mai numeri inventati e mai personaggi o grafica copiati da altri.
