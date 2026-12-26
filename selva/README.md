# Selva

Sopravvivenza e costruzione in prima persona, in stile low poly. Il tuo aereo è caduto su un'isola abitata: si abbattono alberi, si alza una base pezzo per pezzo, si resiste agli assalti notturni e si ripara una radio per chiamare aiuto. C'è anche una modalità pacifica, senza nemici. Si gioca nel browser, col telefono in orizzontale o con mouse e tastiera.

    npm ci
    npm run dev      # prova in locale
    npm test         # regole della base, economia, isola
    npm run build    # sito in dist/

## Dove sta cosa

- `src/dati.ts`: cose, ricette, pezzi, costi, durata del giorno, forza degli assalti.
- `src/base.ts`: griglia, stabilità, crolli, urti. Senza grafica. `src/cantiere.ts`: anteprima, aggancio, montaggio, oggetti posati.
- `src/terreno.ts`: isola, lago, alberi e cose da raccogliere, tutto da un seme. `src/scena.ts`: cielo, luci, bosco, effetti sull'immagine.
- `src/forme.ts`: alberi, muri e oggetti fatti a mano, un colore per faccia. Nessuna texture.
- `src/gioco.ts`: la partita. `src/creature.ts`: Pallidi, Radici, cervi, lepri. `src/mani.ts`: braccia e attrezzi.
- `src/suoni.ts`: tutti i suoni, sintetizzati.
- `scripts/modelli.mjs`: riduce i modelli scaricati in low poly e scrive `public/m/`.
- `?prova` nell'indirizzo mette a disposizione gli strumenti di collaudo nella console.

## Crediti

Modelli 3D da Sketchfab, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ridotti in low poly e ricolorati:

jazbattgl (Terror Engine – Decayed, Terror Engine – Medusa) · WildMesh_3D (Realistic Animated Elk) · bluekiwi.dog (Hare animated) · bamenwo05 (FPS Female Arms) · skyjimtw (Stone Axe) · Got2b (Primitive stone axe) · Faust_D_Readfull (Spear) · JeanStroh (Recurve Bow) · bumstrum (Torch stick) · volvor (Wooden Workbench) · Melonpolygons (Medieval Chest) · Batuhan13 (Old transmitter) · jhepic (Sleeping bag) · LostModels2025 (Totem) · INGSOC1984 (Piper PA-28)

Luce, vento, erba, alberi e acqua: le tecniche sono spiegate nella skill `lowpoly-realistico` (`.agents/skills`), il codice in `src/natura.ts` e `src/scena.ts`.
