const CARDS: { icon: string; title: string; body: React.ReactNode }[] = [
  {
    icon: '🧭',
    title: '5 domande prima di condividere',
    body: (
      <ol>
        <li><b>Chi</b> l’ha pubblicata per primo? Una persona o una testata che conosci?</li>
        <li><b>Quando</b>? Fai la ricerca inversa: molte “notizie” usano foto vere ma vecchie.</li>
        <li><b>Dove</b>? Il luogo che si vede corrisponde a quello raccontato?</li>
        <li><b>Perché</b> la stai vedendo? Ti fa arrabbiare o commuovere molto? È lì che si nascondono i falsi.</li>
        <li><b>Chi altro</b> ne parla? Se è vera e importante, la trovi su più fonti affidabili.</li>
      </ol>
    ),
  },
  {
    icon: '🏷️',
    title: 'Cosa sono le Content Credentials',
    body: (
      <>
        <p>
          Sono un’etichetta digitale firmata (standard <b>C2PA</b>) che viaggia dentro il file: dice chi l’ha creato, con quale fotocamera o programma, e le modifiche fatte.
          Le aggiungono già ChatGPT, Adobe Firefly, Google, Microsoft, alcuni Samsung Galaxy, Google Pixel, Leica, Sony e Nikon.
        </p>
        <p>
          Se c’è ed è integra è una prova forte. Se manca, non significa nulla: i social spesso la cancellano e la maggior parte delle foto ancora non la ha.
        </p>
      </>
    ),
  },
  {
    icon: '🎥',
    title: 'Video deepfake',
    body: (
      <ul>
        <li>Guarda bocca e denti quando parla: labbra che non seguono bene le parole, denti che cambiano forma.</li>
        <li>Occhi e sbattere delle palpebre, bordi del viso quando gira la testa, orecchini e occhiali che “tremano”.</li>
        <li>Fai uno screenshot e controllalo con Vero o con la ricerca inversa: spesso il video originale esiste, con un’altra voce.</li>
        <li>Personaggi famosi che promettono guadagni, investimenti o regali: sono quasi sempre truffe.</li>
      </ul>
    ),
  },
  {
    icon: '📞',
    title: 'Voce clonata e chiamate “di emergenza”',
    body: (
      <>
        <p>Bastano pochi secondi di audio (un vocale, una storia) per copiare una voce. La truffa tipica: un familiare che chiama piangendo e chiede soldi subito.</p>
        <ul>
          <li><b>Riattacca e richiama</b> tu, al numero che conosci.</li>
          <li>Decidete in famiglia una <b>parola d’ordine</b> da chiedere in caso di emergenza.</li>
          <li>Diffida di chi mette fretta, chiede segretezza o pagamenti con bonifico istantaneo, ricariche o criptovalute.</li>
        </ul>
      </>
    ),
  },
  {
    icon: '✍️',
    title: 'Testi scritti con l’IA',
    body: (
      <p>
        I siti che “rilevano” i testi scritti con l’IA <b>sbagliano spesso</b>, anche con testi scritti da persone (soprattutto da chi scrive in modo semplice o non nella sua
        lingua madre). Non usarli come prova contro qualcuno. Per un compito o un messaggio sospetto conta di più il contenuto: fatti, citazioni e fonti si possono
        verificare.
      </p>
    ),
  },
  {
    icon: '🛟',
    title: 'Se qualcuno crea un deepfake di te',
    body: (
      <ul>
        <li><b>Non pagare</b> e non rispondere a ricatti. Salva le prove: screenshot, link, nomi degli account, date.</li>
        <li>Segnala il contenuto alla piattaforma (tutte hanno un modulo per immagini intime o false).</li>
        <li>
          Denuncia alla <b>Polizia Postale</b> (anche online su commissariatodips.it). In Italia diffondere immagini o video falsi creati con l’IA che causano un danno è
          reato.
        </li>
        <li>Parlane con qualcuno di cui ti fidi. Non è colpa tua.</li>
      </ul>
    ),
  },
];

export default function Guide() {
  return (
    <section className="guide">
      <div className="hero">
        <h2>Guida rapida</h2>
        <p>Nessuna app può dirti con certezza se qualcosa è vero. Queste abitudini però ti proteggono quasi sempre.</p>
      </div>
      {CARDS.map((c) => (
        <details key={c.title} className="card section">
          <summary>
            <span>
              <span aria-hidden>{c.icon}</span> {c.title}
            </span>
          </summary>
          <div className="body">{c.body}</div>
        </details>
      ))}
      <p className="muted small center">Vero? non raccoglie dati, non ha account e non usa pubblicità. Le foto restano sul tuo dispositivo.</p>
    </section>
  );
}
