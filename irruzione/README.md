# Irruzione

Sparatutto realistico in prima persona, visto da una bodycam. Sei tipi di missione in un appartamento, più partite a squadre e tutti contro tutti contro il computer in tre mappe. Si gioca nel browser, col telefono in orizzontale o con mouse e tastiera.

    npm ci
    npm run dev      # prova in locale
    npm test         # regole, armi, percorsi, seicento missioni
    npm run build    # sito in dist/
    npm run cuoci    # ricalcola le luci (serve dopo aver cambiato pianta.ts)

## Dove sta cosa

- `src/pianta.ts`: muri, porte, mobili, lampade, ingressi. Da qui nascono geometria, luci e piantina.
- `src/missione.ts`: i sei tipi di missione, generati da un seme. `src/dati.ts`: armi, pezzi, zaino, gradi.
- `src/mappe.ts`: deposito e metro. `src/sfida.ts`: modi, classi, punteggio. `src/partita.ts`: gli avversari delle partite e i rientri.
- `src/gioco.ts`: la missione in corso, i colpi, gli oggetti, il replay. `src/giocatore.ts` e `src/nemici.ts`: chi la gioca.
- `src/arma.ts`, `src/mani.ts`: arma in mano, ottiche, cure. `src/corpo.ts`: persone e cadute.
- `scripts/`: luci precalcolate, texture e preparazione dei modelli. Suoni e texture sono sintetizzati, non registrati.
- `?prova` nell'indirizzo mette a disposizione gli strumenti di collaudo nella console.

## Crediti

Modelli 3D da Sketchfab, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), ridotti e adattati:

Renderpeople (Nathan, Manuel, Eric, Carla, Claudia, Sophia) · ccransh (FPS Pistol Animations, SMG FPS Animations, FPS AK-74m animations, FPS Arms Saiga animations remake, FPS animations sniper rifle) · Melonpolygons (Bedroom e Bathroom Furniture Set) · nkilstrup (Kitchen Appliances) · AleixoAlonso (Small Kitchen with Oven) · M4nt1core (Modern Wooden Wardrobe) · shooter24994 (Modern Dining Room Table Set) · meerschaumdigital (Sofa) · bilgehan.korkmaz (Floor Lamp) · attben (Potted Plant) · notanotherapocalypticco (Set of Cardboard Boxes) · rookieray (Flash Grenade) · Nikoleta.Zhecheva (Electrical Breaker Panel) · pascal.garten (Heating Radiator) · mtcollings (Wooden Bookcases with Books) · hippostance (Toilet) · lagesnpiet (Sink) · antoncla (Worn Sneakers) · thethieme (Office Chair Modern) · local.yany (Balaclava, usato solo nelle prime prove) · Evanz (Shipping container) · yadrogames (Pallet Racking, Wooden Crate, Wooden Pallets, Concrete Barrier) · a_l_e_x_a_n_d_e_r (Oil Barrel) · 380660711785 (Forklift low poly) · Agustin_Honnun (Trash Can) · caboose3d (Outdoor Vending Machines) · cguick (Plastic Bench) · gunnarcorrea (Subway Turnstile)

## Movimento e mira
- Premendo spara la mira si alza da sola e si abbassa quando smetti (Opzioni → Mira da sola quando spari).
- Di corsa contro casse, barriere e mobili bassi si scavalca; da tastiera anche con Spazio.
- Anche gli altri corrono, scavalcano, si tuffano di lato sotto tiro e si sporgono dagli angoli.
- Fumo e polvere hanno un limite: non coprono mai del tutto la vista.
