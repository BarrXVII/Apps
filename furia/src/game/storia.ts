import type { ArenaId } from './arenas';
import type { BossId } from './boss';
import type { FighterId } from './fighters';

/** Quattro capitoli a testa: due incontri, il rivale, e un gigante da abbattere insieme proprio al rivale. Le righe con '>' le dice l'altro. */
export interface Capitolo { t: string; con: FighterId; ar: ArenaId; r: string[]; dopo: string }
export interface Storia { rivale: FighterId; boss: BossId; cap: [Capitolo, Capitolo, Capitolo]; prima: string[]; fine: [string, string] }
const c = (t: string, con: FighterId, ar: ArenaId, r: string[], dopo: string): Capitolo => ({ t, con, ar, r, dopo });
export const STORIE: Record<FighterId, Storia> = {
  kael: { rivale: 'kenji', boss: 'colosso', cap: [
    c('La palestra bruciata', 'dissa', 'tetti', ['Hai suonato tutta la notte davanti alla mia palestra.', '>E tu hai dormito? Che spreco di decibel.', 'Adesso spengo l’amplificatore. A pugni.'], 'Dissa ride: “Va bene, va bene. Cerca l’uomo con la spada: l’incendio l’ha visto lui.”'),
    c('Aria e fuoco', 'oryn', 'tempio', ['Maestro, cerco chi ha bruciato casa mia.', '>Chi corre con la fiamma in mano dovrebbe chiederselo due volte.', 'Mi stai dicendo che sono stato io?', '>Ti sto dicendo di respirare. Prova a colpirmi.'], 'Oryn si inchina: “La fiamma era tua. Ma qualcuno ti ha fatto arrabbiare apposta.”'),
    c('Il testimone', 'kenji', 'vulcano', ['Tu c’eri. Hai visto tutto e sei andato via.', '>Ho visto un ragazzo perdere il controllo. Non era compito mio fermarlo.', 'Allora fermami adesso.'], 'Kenji rinfodera la spada: “Sei cambiato. E là sotto si sta svegliando qualcosa.”')],
    prima: ['La terra trema da ieri.', '>Il Colosso. È lui che respirava sotto la tua palestra.', 'Tu a destra, io a sinistra?', '>Cerca di non bruciarmi il mantello.'],
    fine: ['La nuova palestra', 'Kael ricostruisce la palestra con le pietre del Colosso. Sul muro c’è una regola sola: prima si respira, poi si picchia. Il primo iscritto ha una spada e non paga la quota.'] },
  nyx: { rivale: 'azrak', boss: 'divoratore', cap: [
    c('Un nome sulla lista', 'volt', 'tetti', ['Tre nomi. Tu sei il primo.', '>Ehi, io il conto della corrente l’ho pagato!', 'Allora non prenderla sul personale.'], 'Volt, a terra: “Chi ti paga? Perché ha pagato anche me… per fermare te.”'),
    c('Doppio gioco', 'fosco', 'colosseo', ['La lista l’hai scritta tu.', '>Io muovo solo i fili. La mano è di qualcun altro.', 'Tagliamo il filo, poi la mano.'], 'Fosco lascia cadere un ultimo burattino. Ha una corona nera.'),
    c('Il committente', 'azrak', 'vuoto', ['Il terzo nome sulla lista è il tuo.', '>Lo so. L’ho scritto io.', 'Perché?', '>Volevo vedere se l’ombra sa mordere chi la proietta.'], 'Azrak si pulisce il labbro: “Bene. Mi serviva qualcuno che non avesse paura del buio.”')],
    prima: ['Mi hai messa alla prova per questo?', '>Il Divoratore è uscito dalla sua gabbia. Da solo non basto.', 'Quando avremo finito, tu mi devi un favore.', '>Quando avremo finito, ne riparliamo. Se ci siamo ancora.'],
    fine: ['Nessuna lista', 'Nyx brucia la lista e sparisce. Azrak trova sul trono un biglietto: “Un favore. Prima o poi.” Da quella notte il Re del Vuoto dorme con la luce accesa.'] },
  boro: { rivale: 'toro', boss: 'colosso', cap: [
    c('La strada franata', 'zaira', 'giungla', ['Il tuo lupo ha mangiato il mio pranzo.', '>E tu sei seduto sulla sua tana.', 'Mh. Tutti e due arrabbiati. Giusto così.'], 'Zaira indica le montagne: “Le bestie scappano da là. Scappano da qualcosa di grande.”'),
    c('Radici profonde', 'mirta', 'giungla', ['Lasciami passare. Devo vedere la montagna.', '>La montagna si è mossa. Le montagne non si muovono.', 'La mia sì. Una volta.'], 'Mirta apre un passaggio fra i rovi. “Se è tuo parente, digli di tornare a dormire.”'),
    c('Il più forte', 'toro', 'colosseo', ['>Finalmente uno grosso! Il pubblico ti adora!', 'Non c’è nessuno sugli spalti.', '>Ci siamo noi due. È già tutto esaurito!'], 'Toro gli alza il braccio: “Hai vinto tu! Adesso andiamo a prendere quello ancora più grosso?”')],
    prima: ['Lui è mio fratello. Dorme da mille anni.', '>E noi andiamo a svegliarlo a cazzotti?', 'No. Andiamo a rimetterlo a letto.'],
    fine: ['Buonanotte, fratello', 'Il Colosso si sdraia e richiude gli occhi. Boro gli rimbocca una collina. Toro, commosso, fa un inchino a mille alberi: è il pubblico migliore che abbia mai avuto.'] },
  vesna: { rivale: 'marea', boss: 'regina', cap: [
    c('Ospiti indesiderati', 'kael', 'ghiaccio', ['Stai sciogliendo il mio pavimento.', '>Fa freddo! Come fai a vivere qui?', 'Benissimo. Senza di te.'], 'Kael se ne va starnutendo. Sotto il ghiaccio, intanto, qualcosa bussa.'),
    c('La crepa', 'sahir', 'tempio', ['Il deserto non dovrebbe salire fin quassù.', '>La sabbia va dove c’è una crepa. E tu ne hai una enorme.', 'Bada a come parli.'], 'Sahir raccoglie il guantone: “Parlavo del lago, regina. Si sta aprendo.”'),
    c('Acqua contro ghiaccio', 'marea', 'ghiaccio', ['Il lago è mio.', '>Il lago è acqua che hai messo in prigione.', 'In prigione c’è altro. Il ghiaccio serve a quello.'], 'Marea posa la mano sul ghiaccio e sbianca: “L’Idra… era lei che tenevi chiusa.”')],
    prima: ['Trecento anni a farle la guardia da sola.', '>Potevi chiedere aiuto.', 'Lo sto facendo adesso.', '>Allora congela quello che io sollevo.'],
    fine: ['Il lago aperto', 'L’Idra torna negli abissi e il lago si scioglie per la prima volta. Vesna finge di non apprezzare la vista. Marea le ha lasciato una barca, con il nome già scritto sopra: “Regina”.'] },
  volt: { rivale: 'ora', boss: 'divoratore', cap: [
    c('Merce rubata', 'boro', 'treno', ['Il braccio? L’ho trovato. Cadeva da un treno.', '>Cadeva perché l’hai tirato.', 'Dettagli.'], 'Boro lascia perdere: “Quel braccio ronza. Fallo vedere a chi capisce di orologi.”'),
    c('Interferenze', 'dissa', 'tetti', ['Il tuo concerto mi manda in tilt il braccio!', '>Si chiama ritmo, tostapane.', 'Tostapane?!'], 'Dissa ascolta il ronzio: “Non è un disturbo. È un conto alla rovescia.”'),
    c('Tempo scaduto', 'ora', 'tempio', ['Tu sai cos’è questo braccio.', '>Un cancello. L’hanno costruito per tenere chiusa una fame. E tu l’hai portato via.', 'Potevi dirlo prima.', '>L’ho detto domani.'], 'Ora ferma la lancetta: “Restano quattro minuti. Mi bastano, se corri.”')],
    prima: ['Quindi quella cosa è libera per colpa mia.', '>Sì. Ma sarà chiusa per merito tuo. In nove versioni su dieci.', 'E nella decima?', '>Non farmi domande a cui hai paura di rispondere.'],
    fine: ['Corrente alternata', 'Volt richiude il cancello lasciandoci dentro il braccio. Il giorno dopo ne trova uno nuovo sul davanzale, con un biglietto: “Questo l’ho comprato. Ora.” Funziona anche da tostapane.'] },
  oryn: { rivale: 'sahir', boss: 'colosso', cap: [
    c('Il silenzio', 'dissa', 'tempio', ['>Nonno, spostati! Qui ci monto il palco.', 'Puoi. Se riesci a spostarmi.', '>…pesi quaranta chili. Quanto ci vorrà?'], 'Mezz’ora dopo Dissa è ancora seduta a riprendere fiato. “Insegnami quella cosa del respiro.”'),
    c('La spada pesante', 'kenji', 'tempio', ['Porti una promessa troppo grande per quel fodero.', '>Ho giurato di vincere sempre.', 'E quando perderai, chi sarai?'], 'Kenji resta a guardare la lama. “Uno che ha imparato qualcosa”, dice alla fine.'),
    c('L’allievo', 'sahir', 'vulcano', ['Sei andato via senza salutare, ragazzo.', '>Il vento va e viene. Me l’hai insegnato tu.', 'Il vento, sì. Tu avevi i piatti da lavare.'], 'Sahir ride per la prima volta dopo anni. “Maestro, il deserto cammina. Devi vederlo.”')],
    prima: ['Una montagna che cammina non è cattiva. È sveglia.', '>E noi la calmiamo parlando?', 'Tu parla. Io intanto le do una spinta.'],
    fine: ['I piatti', 'Il Colosso si addormenta cullato dal vento. Sahir rimane al tempio una settimana, poi un mese. Oryn non gli chiede quanto si fermerà: gli indica il lavandino.'] },
  mirta: { rivale: 'zaira', boss: 'regina', cap: [
    c('Fumo', 'kael', 'giungla', ['Hai acceso un fuoco. Qui.', '>Era piccolo! Per il tè!', 'Le foglie hanno urlato.'], 'Kael spegne tutto con gli stivali. “Il ruscello è secco, lo sai? Volevo solo dell’acqua.”'),
    c('Sete', 'marea', 'ghiaccio', ['Ridammi il fiume.', '>Non l’ho preso io. Qualcosa lo sta bevendo dal fondo.', 'Allora perché mi blocchi la strada?', '>Perché laggiù ti annegherebbe.'], 'Marea cede: “Se vuoi andarci, almeno non andarci da sola.”'),
    c('Due foreste', 'zaira', 'giungla', ['Le tue bestie calpestano i miei germogli.', '>I tuoi germogli mordono le mie bestie.', '…quello è vero.'], 'Il lupo si addormenta ai piedi di Mirta. Zaira sospira: “Traditore. Va bene, veniamo con te.”')],
    prima: ['L’acqua torna solo se lei apre la bocca.', '>Allora facciamogliela aprire. Il lupo vuole la testa a sinistra.', 'Io prendo tutto il resto.'],
    fine: ['Piena', 'Il fiume torna nella giungla e in una notte fioriscono cose mai viste. Una è grande come una casa e ha le zanne. Mirta l’ha chiamata Zaira. Zaira non sa se ringraziare.'] },
  kenji: { rivale: 'kael', boss: 'divoratore', cap: [
    c('Il giuramento', 'nyx', 'tetti', ['Non sguaino contro chi non mi guarda negli occhi.', '>Allora girati.', 'Ecco. Adesso sì.'], 'Nyx, dal buio: “Una spada come la tua l’ha vista il Re del Vuoto. Vuole riaverla.”'),
    c('Filo contro filo', 'fosco', 'colosseo', ['Lascia andare quei fili.', '>Anche tu ne hai uno, samurai. Si chiama onore, e ti porta dove vuole.', 'Se è un filo, l’ho scelto io.'], 'Un filo cade tagliato. “Il primo che lo dice e lo dimostra”, mormora Fosco.'),
    c('Colpa mia', 'kael', 'vulcano', ['La notte dell’incendio potevo aiutarti. Non l’ho fatto.', '>E sei venuto qui a dirmelo con la spada in mano?', 'È l’unico modo in cui so parlare.', '>Anche il mio. Dai, parliamo.'], 'Kael gli tende la mano bruciata: “Scuse accettate. Ora dimmi chi è il prossimo.”')],
    prima: ['Questa lama è stata forgiata per una sola bestia.', '>Quella lì, immagino. Quella enorme.', 'Sì. Ma il mio giuramento non parlava di farlo da solo.'],
    fine: ['Sguainata', 'Il Divoratore cade in due sotto la luna. Kenji pianta la spada davanti alla palestra di Kael e se ne va a mani vuote. Torna il giorno dopo: aveva dimenticato il fodero.'] },
  marea: { rivale: 'vesna', boss: 'regina', cap: [
    c('Corrente contraria', 'volt', 'treno', ['Acqua ed elettricità. Sei sicuro?', '>Ora che me lo dici così… no.', 'Troppo tardi.'], 'Volt fuma un po’: “Ho sentito un canto nel cavo sottomarino. Diceva il tuo nome.”'),
    c('Il canto', 'dissa', 'colosseo', ['Hai registrato la voce del mare.', '>È la linea di basso migliore della mia vita. Non te la rendo.', 'Non è una canzone. È un avvertimento.'], 'Dissa riavvolge il nastro. Alla fine si sente, chiarissimo: “Madre”.'),
    c('La carceriera', 'vesna', 'ghiaccio', ['Hai chiuso mia madre sotto il ghiaccio.', '>Tua madre ha inghiottito tre villaggi.', 'Fammela vedere.', '>Prima dimmi se saprai fermarla.'], 'Vesna abbassa la mano. “Ti somiglia. Per questo non ho mai avuto il coraggio di finirla.”')],
    prima: ['Mamma. Basta così.', '>Non ti riconosce.', 'Lo so. Aiutami a farla dormire, non a ucciderla.', '>Come vuoi. Ma stai dietro di me quando arriva l’onda.'],
    fine: ['Bassa marea', 'L’Idra chiude gli occhi e il mare si calma. Ogni notte Marea scende a cantarle qualcosa. Vesna dice di passare di lì per caso. Ogni notte.'] },
  toro: { rivale: 'boro', boss: 'colosso', cap: [
    c('Biglietti gratis', 'fosco', 'colosseo', ['Il tuo spettacolo ruba il mio pubblico!', '>Il tuo pubblico è fatto di sedie.', 'Sedie molto affezionate!'], 'Fosco applaude piano: “Hai presenza. Peccato che il numero più grande lo faccia una montagna.”'),
    c('Peso piuma', 'oryn', 'tempio', ['Maestro! Un selfie prima di volare fuori dal ring?', '>Che cos’è un selfie?', 'Dopo te lo spiego. Se ti svegli!'], 'Oryn, intatto: “Ti sei fermato prima di farmi male. Quello è un campione.”'),
    c('Titolo in palio', 'boro', 'vulcano', ['Per la cintura! Per la gloria!', '>Non ho una cintura.', 'Te la presto, così posso vincerla!'], 'Boro si alza e si scrolla la polvere. “Mio fratello si è svegliato. Lui sì che è un peso massimo.”')],
    prima: ['Signore e signori! In questo angolo, duecento metri di roccia!', '>Non c’è nessuno, Toro.', 'Ci sei tu. Tieni il conto dei round!'],
    fine: ['Tutto esaurito', 'La notizia fa il giro del mondo. Al match successivo le sedie sono piene davvero, per la prima volta. Toro piange dietro la maschera. Ne riserva una sempre vuota: “È per chi c’era quando non c’era nessuno.”'] },
  azrak: { rivale: 'nyx', boss: 'divoratore', cap: [
    c('Udienza', 'toro', 'vuoto', ['Inginocchiati.', '>Prima la foto o prima la lotta?', '…la lotta.'], 'Toro, da terra: “Sei forte, re. Ma sul trono sembri parecchio solo.”'),
    c('Il futuro è chiuso', 'ora', 'tempio', ['Dimmi come finisce.', '>Finisce che chiedi aiuto.', 'Io non chiedo.', '>Lo so. È per questo che finisce male, quasi sempre.'], 'Ora raccoglie le lancette: “Ma una volta su tante, lo fai.”'),
    c('L’ombra del re', 'nyx', 'tetti', ['Ho scritto il tuo nome su una lista.', '>L’ho visto. Brutta calligrafia.', 'Mostrami se vali l’inchiostro.'], 'Nyx, col fiato corto: “Allora, cos’è che ti fa così paura?” Azrak guarda il cielo. Il cielo si muove.')],
    prima: ['Il Divoratore è più vecchio del mio trono.', '>E tu vuoi…', '…il tuo aiuto. Non farmelo ripetere.', '>Lo voglio inciso sulla pietra. Dopo.'],
    fine: ['Inciso sulla pietra', 'Il Vuoto adesso è solo un posto silenzioso. Accanto al trono c’è una lastra: “Ho chiesto aiuto. Una volta.” Sotto, graffiato con un coltello: “E ha funzionato.”'] },
  zaira: { rivale: 'mirta', boss: 'colosso', cap: [
    c('Branco disperso', 'boro', 'giungla', ['Spostati. Le mie bestie sono passate di qui.', '>Scappavano. Una mi ha lasciato i denti nel ginocchio.', 'Allora è Zanna. Sta bene!'], 'Boro indica l’impronta di un piede grande quanto un lago. “Scappavano da quello.”'),
    c('Bestia da palco', 'toro', 'colosseo', ['Chi ti ha dato quella maschera di toro?', '>Me la sono guadagnata. Vuoi vedere?', 'Il falco vuole vedere. Io guardo il falco.'], 'Il falco si posa sulla spalla di Toro. Zaira alza gli occhi: “Piaci anche a lui. Che seccatura.”'),
    c('La tana', 'mirta', 'giungla', ['Hai tu il mio lupo.', '>È venuto da solo. Gli piacciono le bacche.', 'È un lupo! Non mangia le bacche!', '>Infatti le seppellisce.'], 'Il lupo si siede esattamente a metà strada tra le due. E da lì non si muove.')],
    prima: ['Quella cosa ha calpestato metà della foresta.', '>La mia metà.', 'La nostra. Il lupo ha già deciso così.'],
    fine: ['Un branco più grande', 'Il branco torna a casa, che adesso è un po’ giungla e un po’ tana. Zaira comanda, Mirta fa crescere, il lupo seppellisce bacche. In primavera spuntano ovunque.'] },
  fosco: { rivale: 'dissa', boss: 'regina', cap: [
    c('Prova generale', 'volt', 'colosseo', ['Bel braccio. Quanti fili ha dentro?', '>Ehi, giù le mani!', 'Non uso mai le mani.'], 'Volt si scuote: “Mi muovevi tu… ma qualcuno, lassù, stava muovendo te.”'),
    c('Il pubblico ministero', 'kenji', 'tempio', ['Giudichi i fili senza sapere a cosa servono.', '>Servono a rubare la volontà.', 'Servono a tenere in piedi chi non ce la fa.'], 'Kenji abbassa la lama: il burattino che protegge Fosco ha il viso di un bambino.'),
    c('Fuori tempo', 'dissa', 'tetti', ['La tua musica spezza i miei fili.', '>Bene! Balla da solo, per una volta!', 'Io… non so ballare.', '>Si vede.'], 'Dissa gli lancia una cuffia. Fosco la tiene in mano come se scottasse.')],
    prima: ['La voce nel lago muove i fili di tutti. Anche i miei.', '>Alzo il volume, così non la senti.', 'E se cado?', '>Ti rialzi. Come fanno tutti, burattinaio.'],
    fine: ['Senza fili', 'Tagliato l’ultimo filo, Fosco non cade. Il suo nuovo spettacolo non ha burattini: c’è un uomo che balla malissimo, e una chitarra che lo segue. È sempre esaurito.'] },
  sahir: { rivale: 'oryn', boss: 'colosso', cap: [
    c('Miraggio', 'marea', 'vulcano', ['Acqua. Finalmente.', '>Io sono una persona.', 'Lo dicono tutti i miraggi.'], 'Marea gli riempie la borraccia. “Il pozzo del tuo villaggio è vuoto. Qualcosa ci cammina sopra.”'),
    c('Sabbia nel motore', 'ora', 'treno', ['Hai fermato il treno.', '>Ho fermato il minuto in cui il treno cadeva.', 'E chi non credeva ai miracoli deve picchiarsi con te?', '>Lo hai già fatto. Hai vinto. Vediamo se succede ancora.'], 'Il ponte crolla vuoto, un attimo dopo. Ora scuote la clessidra: “Il tuo maestro ti aspetta.”'),
    c('Tornare', 'oryn', 'tempio', ['Sono venuto a battermi, non a chiedere scusa.', '>Le scuse me le hai già fatte. Hai bussato.', '…metti su la guardia, vecchio.'], 'Oryn cade seduto e ride. “Finalmente. Quarant’anni che aspettavo quel destro.”')],
    prima: ['Il Colosso dorme sul pozzo del mio villaggio.', '>Allora lo faremo spostare con gentilezza.', 'E se non si sposta?', '>Col destro.'],
    fine: ['Il pozzo', 'Dove il Colosso ha posato il pugno adesso c’è un lago. Il villaggio lo chiama Il Destro. Sahir allena i bambini sulla riva. Un vecchio lava i piatti, e bara a carte.'] },
  dissa: { rivale: 'fosco', boss: 'divoratore', cap: [
    c('Prova microfono', 'boro', 'treno', ['Uno, due, prova!', '>Non urlare. Frana tutto.', 'TRE!'], 'Un pezzo di canyon viene giù a tempo. Boro ammette: “Era intonata.”'),
    c('Il critico', 'azrak', 'vuoto', ['Bel posto. Che acustica!', '>Qui non c’è suono.', 'Adesso sì.'], 'Azrak, per un istante, muove il piede a tempo. “Suona ancora”, ordina. “Tiene lontana la Fame.”'),
    c('Il pezzo mancante', 'fosco', 'colosseo', ['Mi serve qualcuno al basso. Quattro corde, dieci dita, sei perfetto.', '>Non suono per il pubblico. Il pubblico suona per me.', 'Che peccato. Audizione a pugni, allora.'], 'Fosco pizzica un filo. È un la perfetto. Dissa non dice niente, ma sorride.')],
    prima: ['Il Divoratore mangia i suoni. L’ultimo concerto è suo o nostro.', '>Abbiamo provato una volta sola.', 'Si chiama punk.'],
    fine: ['Il bis', 'Il Divoratore ingoia l’ultimo accordo e scoppia. Per tre giorni in tutto il mondo si sente un la. Il disco si intitola “Indigestione” e Fosco compare in copertina. Di spalle, ma c’è.'] },
  ora: { rivale: 'volt', boss: 'divoratore', cap: [
    c('Mancano tre minuti', 'zaira', 'giungla', ['Fra poco il tuo lupo starnutirà.', '>Non cambiare discorso.', 'Ora.'], 'Il lupo starnutisce. Zaira abbassa la frusta: “Va bene. Che cosa devo sapere?”'),
    c('Mancano due minuti', 'nyx', 'tetti', ['Alla tua sinistra. No: l’altra sinistra.', '>Come fai a…', 'È la quarta volta che ci battiamo stanotte.'], 'Nyx rinfodera: “E quante ne hai vinte?” Ora ci pensa. “Tutte. Questa per poco.”'),
    c('Manca un minuto', 'volt', 'treno', ['Ridammi il cancello che hai per braccio.', '>Mi ci sono affezionato!', 'Lo so. In ogni versione mi dici così.', '>E tu che cosa mi rispondi?'], '“Che ti accompagno io”, risponde Ora. E per la prima volta non sa come va avanti.')],
    prima: ['Da qui in poi non ho più visto niente.', '>Neanche come va a finire?', 'Neanche. È… bellissimo.', '>Tu sei strana forte. Andiamo?'],
    fine: ['Il minuto dopo', 'La lancetta supera la mezzanotte, e non era mai successo. Ora si siede su un tetto con Volt a guardare un’alba che non conosce. Arriva in ritardo di sei minuti. Perfetta.'] },
};
