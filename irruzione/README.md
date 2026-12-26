# Irruzione

Sparatutto realistico in prima persona, visto da una bodycam. Un appartamento, pochi nemici, pochi colpi. Si gioca nel browser, col telefono in orizzontale o con mouse e tastiera.

    npm ci
    npm run dev      # prova in locale
    npm test         # regole, armi, percorsi, seicento missioni
    npm run build    # sito in dist/
    npm run cuoci    # ricalcola le luci (serve dopo aver cambiato pianta.ts)

## Dove sta cosa

- `src/pianta.ts`: muri, porte, mobili, lampade, ingressi. Da qui nascono geometria, luci e piantina.
- `src/missione.ts`: i sei tipi di missione, generati da un seme. `src/dati.ts`: armi, pezzi, zaino, gradi.
- `src/gioco.ts`: la missione in corso, i colpi, gli oggetti, il replay. `src/giocatore.ts` e `src/nemici.ts`: chi la gioca.
- `src/arma.ts`, `src/mani.ts`: arma in mano, ottiche, cure. `src/corpo.ts`: persone e cadute.
- `scripts/`: luci precalcolate, texture e preparazione dei modelli. Suoni e texture sono sintetizzati, non registrati.
- `?prova` nell'indirizzo mette a disposizione gli strumenti di collaudo nella console.

## Crediti

Modelli 3D da Sketchfab, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ridotti e adattati:

Renderpeople (Nathan, Manuel, Eric, Carla, Claudia, Sophia) · ccransh (FPS Pistol Animations, SMG FPS Animations) · Melonpolygons (Bedroom e Bathroom Furniture Set) · nkilstrup (Kitchen Appliances) · AleixoAlonso (Small Kitchen with Oven) · M4nt1core (Modern Wooden Wardrobe) · shooter24994 (Modern Dining Room Table Set) · meerschaumdigital (Sofa) · bilgehan.korkmaz (Floor Lamp) · attben (Potted Plant) · notanotherapocalypticco (Set of Cardboard Boxes) · rookieray (Flash Grenade) · Nikoleta.Zhecheva (Electrical Breaker Panel) · pascal.garten (Heating Radiator) · mtcollings (Wooden Bookcases with Books) · hippostance (Toilet) · lagesnpiet (Sink) · antoncla (Worn Sneakers) · thethieme (Office Chair Modern) · local.yany (Balaclava, usato solo nelle prime prove)
