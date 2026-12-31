---
name: lowpoly-realistico
description: Rende realistico un mondo 3D low poly in three.js senza texture visibili - luce, ombre, erba, alberi, vento, acqua, raggi di sole, rocce e livelli di dettaglio. Usare quando un gioco low poly sembra piatto, finto o fermo, o quando si chiedono erba, alberi, vento, acqua o luci più belli mantenendo lo stile a facce.
---

# Low poly realistico

Lo stile sta nelle **facce piatte e nei colori uniti**. Il realismo sta in **luce, movimento e
profondità**. Non aggiungere texture: aggiungi comportamento della luce e del vento.

Esempio completo e funzionante: `selva/src/natura.ts` (vento, nubi, acqua, aria, folle),
`selva/src/scena.ts` (materiali, prato, ombre, passaggi finali), `selva/src/forme.ts` (geometrie).

## Ordine di lavoro

1. Foto fisse "prima": 6-8 punti (controluce, bosco, riva, lago, notte) con posizione e ora fissate.
2. Un elemento per volta, nell'ordine sotto. Rifai le stesse foto e confronta.
3. Conta triangoli e chiamate, misura i fotogrammi contro la versione precedente.
4. Prova ogni livello grafico, pioggia e notte, non solo il tramonto bello.

## Tecniche

| Elemento | Cosa fare | Perché funziona |
|---|---|---|
| Vento | **Un solo campo** di raffiche: rumore 128×128 che scorre, letto nel vertex shader da erba, alberi e acqua | La raffica attraversa prato, chiome e lago insieme |
| Alberi | Tre strati: tronco (∝ altezza², lunghezza conservata), palchi (fase per altezza), punte. Lo stesso codice nel `customDepthMaterial` | Anche le ombre ondeggiano |
| Foglie | Lambert avvolto (`nl*0.55+0.42`) più termine in controluce `pow(dot(vista, sole), 3)` | La chioma si accende col sole dietro |
| Profondità chiome | Gradiente per vertice: scuro verso il tronco, chiaro in punta | Occlusione gratis, facce ancora leggibili |
| Erba | Lame curve; base **dello stesso colore del terreno** e con la sua normale; punta chiara che si schiarisce nella raffica; si apre attorno a chi passa | Non si vede dove comincia il prato |
| Prato lontano | Due anelli che seguono la camera: vicino lame curve, lontano ciuffi larghi da un triangolo | Prato pieno a costo fisso |
| Ombre | Mappa vicina che sfuma al bordo + ombra delle chiome cotta nei colori del terreno + ombre di nubi in movimento | Nessun bordo netto, il bosco lontano resta a terra |
| Angoli | Occlusione a mezza risoluzione dalla profondità, tinta di blu e non di nero | Gli oggetti poggiano davvero |
| Raggi | Maschera del cielo attorno al sole e sfocatura radiale a un quarto di risoluzione, due passate | Fasci tra gli alberi quando il sole è basso |
| Acqua, facce | Griglia di triangoli **calcolata nel fragment shader**: altezza dell'onda ai tre vertici, normale unica | Facce nitide di qualsiasi misura senza geometria |
| Acqua, colore | Trasparenza `1-exp(-percorso*k)`: turchese a riva, blu al largo | È la profondità a dare il colore |
| Acqua, riflessi | Raggio marciato sull'immagine **del fotogramma precedente** (colore + distanza) | Sponde riflesse senza ridisegnare la scena |
| Riva | Schiuma con rumore letto al centro della faccetta, sabbia bagnata più scura, reti di luce sul fondo | Resta a tessere, quindi in stile |
| Rocce | Sfera fitta tagliata da 10-13 piani | Scalpellate, non uova |
| Tronchi e rami | Tubi che passano per punti curvi, base allargata a lobi | Curve vere con poche facce |
| Aria | Foglie portate dal vento, polline al sole, lucciole di notte | L'aria non è mai vuota |

## Costo

- **Più poligoni vicino, meno lontano**: tre livelli per distanza in `InstancedMesh`, riempiti dalla
  CPU con ciò che sta davanti. Le piante entro il raggio delle ombre restano anche se alle spalle.
- Livelli grafici: togli prima l'occlusione, poi riflessi e raggi con parte dell'erba, e solo dopo
  scendi di risoluzione.

## Trappole

- Un materiale dell'acqua non può leggere la texture su cui si sta disegnando: usa il fotogramma prima.
- Nelle macro GLSL metti tra parentesi gli argomenti: `(z).x`, altrimenti `(a+b)/3.0.x` non compila.
- Ogni variante di `onBeforeCompile` vuole la sua `customProgramCacheKey`.
- Vento troppo forte sdraia l'erba e il prato sembra rado: tieni la piega sotto metà altezza.
- L'erba non deve coprire la visuale: massimo mezzo metro, e si abbassa attorno a chi gioca.
- Celle d'acqua oltre i 2 metri diventano macchie. Appiattiscile con la distanza.
- Se cambi la griglia del terreno, riallinea al suolo gli oggetti delle partite salvate.

## Da dove vengono

Tecniche note nel settore, qui riscritte da zero. Per approfondire:
[GPU Gems 3, cap. 16, vegetazione di Crysis](https://developer.nvidia.com/gpugems/GPUGems3/gpugems3_ch16.html),
[GPU Gems 3, cap. 6, vento sugli alberi](https://developer.nvidia.com/gpugems/GPUGems3/gpugems3_ch06.html),
[Codrops, erba soffice in three.js](https://tympanus.net/codrops/2025/02/04/how-to-make-the-fluffiest-grass-with-three-js/),
[Alexander Ameye, acqua stilizzata](https://alexanderameye.github.io/notes/stylized-water-shader),
[Codrops, acqua stilizzata](https://tympanus.net/codrops/2025/03/04/creating-stylized-water-effects-with-react-three-fiber/).
Le pagine sono state trovate con una ricerca ma non lette per intero (rete bloccata): i numeri qui
sopra vengono dalle prove fatte in Selva, non da quegli articoli.

## Grana dipinta, effetti e vista viva

Aggiunte provate in `selva/`. "Senza texture" vale per le immagini fotografiche: una grana generata all'avvio lascia lo stile low poly e toglie l'effetto plastica.

- **Una sola tela RGBA 512** disegnata a pennellate (legno, pietra, aghi, terra) con media riportata a metà, così la grana non schiarisce né scurisce. Proiezione sull'asse dominante della faccia; per tronchi e assi un attributo con giro e lunghezza, così la fibra segue il pezzo.
- **Rilievo** dalle derivate della stessa grana, spento in qualità bassa. Tieni bassa la forza sul terreno: di sera la luce radente la esagera.
- **Chiome sfrangiate**: scarta i pixel vicino al bordo delle frange dove la grana è scura. Sembrano aghi, senza un poligono in più.
- **Fiamme** come pochi fogli verticali con rumore che sale e tre o quattro toni netti. Niente triangolini.
- **Colpo che arriva**: lampo a schegge (0,2 s), trucioli nella direzione del colpo, scia della lama, polvere. Nell'ordine, tutti brevi.
- **Vista viva**: ondeggio legato alla fase del passo, inclinazione di lato, molla all'atterraggio; sempre con un cursore per spegnerla e rispetto di `prefers-reduced-motion`.
- **Mondo pieno**: ogni zona ha le sue piante a macchie (rumore a bassa frequenza), scenette rare distanti almeno 30 m, distanza di vista per genere. Togli i decori dove si costruisce o dove c'è qualcosa da raccogliere.

## Materiali fotografici su facce piatte

Se l'utente vuole superfici "da AAA", si tengono le forme e si aggiungono texture CC0 in un `sampler2DArray` (colore+altezza, normale+ruvidità+ombra). Provato in `selva/src/materia.ts`.

- Il materiale si sceglie dal colore della faccia e si proietta sull'asse dominante, seguendo la fibra: niente UV da fare.
- La tinta della faccia resta: la texture porta solo il dettaglio attorno alla sua media.
- Una seconda lettura a scala 0,21 rompe la ripetizione, soprattutto sul metallo.
- Un livello Bassa va compilato a parte (una lettura, niente rilievo): spegnerlo con un `if` lo rende comunque più lento.
- In Media il rilievo solo sotto i 24 metri ha tolto gran parte del costo in più.
