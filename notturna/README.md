# Notturna

Corse notturne in 3D nel browser, su telefono (in orizzontale) e computer. Due posti dove correre: la città al neon, e Tollo (CH) con le sue vere strade, dove il percorso si sceglie toccando la mappa. Cinque rivali, da uno a cinque giri, quattro auto.

`npm ci`, `npm run dev`, `npm test`, `npm run build`.

## Comandi

| | Computer | Telefono | Gamepad |
| --- | --- | --- | --- |
| Sterzo | ← → oppure A D | frecce o volante, a sinistra (si sceglie in Opzioni) | levetta sinistra |
| Gas / freno | ↑ ↓ oppure W S | automatico / Freno | grilletti |
| Derapata | Spazio + sterzo | Derapa | A o RB |
| NOS | Maiusc oppure E | NOS | X o B |
| Visuale / pausa | C / Esc | – / in alto a destra | – / Start |

Gas premuto nell'ultimo secondo prima del via: partenza perfetta. Derapate e scie degli altri ricaricano il NOS.

## Com'è fatto

- `pista`, `fisica`, `cambio`, `gara`, `dati`: il gioco, senza grafica (provato in `tests/`).
- `mappe`, `percorso`, `carta`, `paese`: le mappe personalizzate. `percorso` trova il circuito che passa per le strade scelte, `carta` è la mappa da toccare, `paese` costruisce il mondo con edifici (altezza, piani, colori, tetti), lampioni, vigne, recinti e negozi veri. Pianta in scala 1,3. `terreno`: le quote. Il gioco ragiona su un mondo piatto (y = altezza da terra); ogni vertice sale della quota solo all'ultimo, in `materia.ts` (RILIEVO). Per un altro paese: `scripts/mappa.mjs` e una voce in `src/mappe/indice.ts`.
- `citta`, `luci`, `materia`: la città generata, la mappa delle luci, i materiali bagnati.
- `meteo`: il temporale che cresce coi giri, il vento, le pozzanghere (contano anche nella guida).
- `effetti`, `fiamme`: pioggia a strati, schizzi, vapore, muri d'acqua, scintille, NOS e scie dei fanali.
- `obiettivo`: le gocce che si attaccano allo schermo, si uniscono e colano. `nebbia`: nebbia volumetrica aperta dalle auto.
- `scena`: passaggi di disegno e scelta di cosa disegnare. Si disegna solo ciò che è inquadrato: la città è divisa in 24 tratti, quelli nascosti dietro ai palazzi si saltano, le auto lontane usano modelli leggeri, i dettagli minuti solo da vicino.
- `regia`, `cruscotto`, `interfaccia`, `comandi`, `suoni`: telecamera, strumenti, schermate, comandi, audio sintetizzato.
- `?prova` nell'indirizzo espone su `window` gli appigli per le prove (`tieni`, `avanza`, `disegna`, `bot`, `guida`...).
- `scripts/modelli.mjs` e `scripts/texture.py` preparano `public/m` e `public/t` dai file originali, che non sono nel repository.

## Crediti

Auto da Sketchfab, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificate (alleggerite, ricolorate, rimaterializzate):

- "Fictional supercar – V12 Goblin" di ollitei
- "Saba V12 '95" di DanielZhabotinsky
- "Generic Coupe Azura" di mk2design
- "Tokii Abyss GT.7 V12" di fiendishfarlander76
- "Generic passenger car pack" di comrade1280 (auto in sosta)

Texture da [Poly Haven](https://polyhaven.com), CC0. Caratteri da Fontsource, licenza OFL.

Mappa di Tollo: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licenza ODbL 1.0; i dati ricavati sono in `src/mappe/tollo.json`.

Quote di Tollo: contiene dati Copernicus modificati (Copernicus DEM GLO-30). © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
