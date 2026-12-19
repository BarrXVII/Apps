---
name: natural-motion
description: >
  Rende naturali le animazioni di UI e giochi web (CSS, Web Animations API, React, three.js)
  con 6 principi: easing, timing, anticipazione, squash & stretch, follow-through/overlap e
  archi. Usala quando un'animazione sembra robotica, lineare, rigida o "da PowerPoint", per
  transizioni, comparse, pulsanti, card, modali, personaggi o oggetti che saltano e cadono.
  Use for robotic, linear or stiff animation, easing curves, keyframes, springs, motion design.
  Per screen shake, hit-stop e knockback usa `game-feel`; per le API di Godot usa `godot-animation`.
---

# Movimento naturale: 6 principi

Un'animazione sembra robotica quando ogni cosa parte e si ferma di colpo, va in linea retta
e dura lo stesso tempo. Gli oggetti veri hanno massa: accelerano, rallentano, si deformano e
non si fermano tutti nello stesso istante. Applica i principi in quest'ordine: i primi due
risolvono quasi tutto, gli altri si aggiungono quando servono.

## 1. Easing: mai lineare

`linear` va bene solo per movimenti continui (rotazione di un loader, nastro che scorre).
Tutto il resto usa una curva.

| Situazione | Curva | CSS |
|---|---|---|
| Entra in scena (arriva e si posa) | ease-out | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Esce di scena (parte e se ne va) | ease-in | `cubic-bezier(0.55, 0, 1, 0.45)` |
| Si sposta da A a B restando visibile | ease-in-out | `cubic-bezier(0.65, 0, 0.35, 1)` |
| Arriva con un piccolo rimbalzo | back-out | `cubic-bezier(0.34, 1.56, 0.64, 1)` |

Regola: chi entra rallenta alla fine, chi esce accelera alla fine. Per oggetti fisici
(trascinamenti, lanci, cose interrompibili) preferisci una molla al posto di una durata fissa:
vedi `spring()` più sotto.

## 2. Timing: la durata racconta il peso

- Micro-feedback (hover, press, toggle): **100-150 ms**.
- Elementi piccoli che entrano o escono (tooltip, toast, badge): **150-250 ms**.
- Pannelli, modali, card grandi: **250-400 ms**.
- Spostamenti lunghi a schermo intero: **400-600 ms**. Oltre i 600 ms la UI sembra lenta.
- Le uscite durano circa il **70%** delle entrate: l'utente ha già deciso, non farlo aspettare.
- Oggetti pesanti si muovono più lenti e si deformano meno; oggetti leggeri sono rapidi e
  rimbalzano di più. Scegli un "peso" per oggetto e tienilo coerente.

## 3. Anticipazione: un passo indietro prima di partire

Prima di un movimento forte, un piccolo movimento opposto (5-15% dell'ampiezza, 15-25% della
durata). Un salto parte accucciandosi; un pulsante che lancia qualcosa si ritrae un attimo.
Non usarla nei micro-feedback: rallenta la risposta al clic.

```css
@keyframes jump {
  0%   { transform: translateY(0)     scale(1, 1); }
  20%  { transform: translateY(4px)   scale(1.1, 0.9); }   /* anticipazione */
  55%  { transform: translateY(-60px) scale(0.92, 1.08); } /* stretch in salita */
  80%  { transform: translateY(0)     scale(1.12, 0.88); } /* squash all'atterraggio */
  100% { transform: translateY(0)     scale(1, 1); }
}
.jump { animation: jump 600ms cubic-bezier(0.33, 0, 0.2, 1); }
```

## 4. Squash & stretch: deformati, ma conserva il volume

Si allunga nella direzione della velocità, si schiaccia nell'impatto. Il volume resta
costante: se `scaleY = s`, allora `scaleX ≈ 1 / s` (in 3D, `x = z = 1 / √s`).

- UI: 3-8% (un pulsante premuto `scale(0.96)`, una card che atterra `scale(1.03, 0.97)`).
- Personaggi e oggetti di gioco cartoon: 10-25%.
- Oggetti rigidi (metallo, vetro, testo): niente o quasi.
- Metti il `transform-origin` dove avviene il contatto (`bottom` per chi atterra).

## 5. Follow-through e overlap: non fermare tutto insieme

Le parti di un oggetto, o gli elementi di un gruppo, arrivano a tempi leggermente diversi.

- **Stagger** per liste e griglie: 30-60 ms tra un elemento e il successivo, tetto massimo
  ~300 ms totali (oltre, riduci il ritardo per elemento).
- Il contenuto segue il contenitore: un modale entra, il suo contenuto arriva 50-80 ms dopo.
- Le appendici (capelli, code, antenne, ombre, etichette) ritardano e oltrepassano un po'
  la posizione finale prima di assestarsi: è una molla con poco smorzamento.

```ts
items.forEach((el, i) => {
  el.animate(
    [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
    { duration: 280, delay: Math.min(i * 40, 300), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' },
  );
});
```

## 6. Archi: le cose vere non vanno dritte

Un oggetto lanciato, una mano, una carta pescata dal mazzo seguono una curva. Per un
percorso a arco anima X e Y con easing diversi (X lineare o ease-out, Y ease-out in
salita ed ease-in in discesa), oppure interpola su una Bézier quadratica:

```ts
// p0 partenza, p2 arrivo, p1 punto di controllo sopra la linea: decide l'altezza dell'arco
function arc(p0: P, p1: P, p2: P, t: number): P {
  const u = 1 - t;
  return { x: u*u*p0.x + 2*u*t*p1.x + t*t*p2.x, y: u*u*p0.y + 2*u*t*p1.y + t*t*p2.y };
}
```

In CSS si ottiene un arco anche con `offset-path: path('M0,0 Q80,-60 160,0')` più
`offset-distance` animato da 0% a 100%.

## Molla riutilizzabile (TypeScript, nessuna dipendenza)

Per cose interrompibili, trascinate o fisiche. Integra a passo fisso, quindi è stabile
anche se il frame rate cala.

```ts
export function spring(opts: { stiffness?: number; damping?: number; mass?: number } = {}) {
  const k = opts.stiffness ?? 170, c = opts.damping ?? 26, m = opts.mass ?? 1;
  let x = 0, v = 0, target = 0, acc = 0;
  return {
    set(to: number) { target = to; },          // nuovo obiettivo, la velocità si conserva
    jump(to: number) { x = target = to; v = 0; },
    step(dt: number) {                          // dt in secondi
      acc += Math.min(dt, 0.1);
      while (acc >= 1 / 120) {
        const a = (-k * (x - target) - c * v) / m;
        v += a / 120; x += v / 120; acc -= 1 / 120;
      }
      return x;
    },
    get value() { return x; },
    get atRest() { return Math.abs(v) < 0.001 && Math.abs(x - target) < 0.001; },
  };
}
```

Preset: **morbida** `{170, 26}` (UI, nessun rimbalzo visibile), **vivace** `{300, 18}`
(un piccolo overshoot), **elastica** `{400, 10}` (cartoon, giochi). Più massa = più lenta e
pesante. In React tieni la molla in un `useRef` e aggiorna lo stile in un ciclo
`requestAnimationFrame`, non con `setState` a ogni frame. In three.js chiama `step(dt)` dentro
`renderer.setAnimationLoop` e scrivi su `mesh.position` / `mesh.scale`.

## Regole tecniche

- Anima solo `transform` e `opacity` (e `filter` con parsimonia): niente `top`, `left`,
  `width`, `height`, `margin`, che ricalcolano il layout e scattano.
- Le animazioni devono essere interrompibili: un nuovo clic parte dalla posizione corrente,
  non dall'inizio. Web Animations API con `getComputedStyle` o una molla risolvono.
- Rispetta `prefers-reduced-motion`: tieni le dissolvenze, togli spostamenti, rimbalzi e
  squash.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
}
```

## Checklist prima di consegnare

1. C'è ancora qualche `linear` o `ease` di default su movimenti non continui?
2. Le uscite sono più brevi delle entrate?
3. Gli elementi di un gruppo arrivano sfalsati, non tutti insieme?
4. Gli oggetti che saltano, cadono o vengono lanciati seguono un arco e si deformano
   all'impatto, con il volume conservato?
5. Si può interrompere a metà senza scatti?
6. Con `prefers-reduced-motion` attivo resta usabile?
7. Verifica guardandola: registra o cattura alcuni frame (per i giochi web vedi la skill
   `web-game-playtest`) invece di fidarti solo del codice.
