# Vero? 🔍

Controlla se una foto è vera prima di crederci (o di condividerla). Un’app per il telefono (PWA), in italiano, che funziona anche offline e non carica mai le foto su internet.

## Cosa fa

- **Certificato di origine (Content Credentials / C2PA).** Legge l’etichetta firmata che ChatGPT, Adobe, Google, Microsoft, Samsung, Leica, Sony e altri inseriscono nei file: chi l’ha creato, con cosa, quali modifiche. Controlla che il file non sia stato cambiato dopo la firma. Usa l’SDK ufficiale `@contentauth/c2pa-web` (WebAssembly, tutto nel browser).
- **Dati nascosti (metadati).** EXIF, XMP e IPTC con `exifr`: fotocamera, data, programmi, posizione GPS. Riconosce l’etichetta IPTC “Digital Source Type” (usata per dichiarare le immagini fatte con l’IA), i prompt salvati nei PNG da Stable Diffusion / ComfyUI / InvokeAI e i nomi di decine di generatori e app di fotoritocco. Riconosce anche i nomi di file tipici di WhatsApp, Telegram, screenshot.
- **Giudizio onesto.** Rosso (modificata dopo la firma), viola (IA dichiarata), verde (foto certificata), giallo (modificata o indizi), grigio (nessuna prova: non significa né vera né falsa).
- **Analisi dei pixel (ELA)**, **ricerca inversa** (Google Lens, TinEye, Bing, Yandex) e **checklist a occhio**.
- **Pulisci:** crea una copia della foto senza GPS, modello del telefono, data e programmi, da condividere o salvare.
- **Guida:** 5 domande prima di condividere, deepfake video, voci clonate, testi scritti con l’IA, cosa fare se qualcuno crea un deepfake di te.

## Limiti (detti chiaramente nell’app)

- Nessun controllo automatico è infallibile. I metadati non sono firmati e si possono falsificare; i social cancellano quasi sempre metadati e certificati.
- Il controllo dell’autorità che ha emesso il certificato richiede internet (elenco pubblico su contentcredentials.org). Offline si verifica comunque l’integrità della firma.
- L’ELA è solo un aiuto visivo.
- I file HEIC si aprono per l’analisi dei pixel solo dove il browser li supporta (Safari sì, Chrome no). Metadati e certificato si leggono comunque.

## Sviluppo

```bash
npm install
npm run dev     # sviluppo
npm test        # test (immagini di prova in tests/fixtures)
npm run build
```

Le immagini in `tests/fixtures` sono generate apposta: i certificati sono firmati con una catena di prova (non riconosciuta), e `manomessa.jpg` è stata alterata dopo la firma.

Pubblicazione: `.github/workflows/pages.yml` la mette su GitHub Pages in `/vero/` a ogni push su `master` che tocca `vero/`.
