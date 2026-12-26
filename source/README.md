<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/564ded6e-34e7-472c-b2ef-7a09e70be3b4

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Modifiche v1.3 (Claude)
- Tasti Esci/Reset grandi (44px), lingue: it, en, es, fr, de, nl (selettore nell'intestazione, voce nella lingua scelta).
- Partita salvata ad ogni turno (riprende dopo ricarica/blocco schermo), Double Out con conferma, Double In funzionante.
- Formato a leg (singola, al meglio di 3, al meglio di 5), schermo sempre acceso, vibrazione, pulsante "Offrimi un caffè" (link in `src/config.ts`).
- Corretti suggerimenti di chiusura (Single Out e 105 in Double Out).
- `tools/build-single-file.mjs`: build in un unico file HTML senza npm (usata per l'anteprima).
