# 3 Darts – Segnapunti freccette

App web installabile (PWA) per segnare i punti nelle partite a freccette: 101/301/501/701, Double In/Out, leg, 11 lingue.

- **App:** https://m3rth1n.github.io
- **Informativa privacy:** https://m3rth1n.github.io/privacy.html
- **App Android:** pacchetto `com.threedarts.scorer` (PWABuilder); collegamento in `.well-known/assetlinks.json`

## Struttura
- File nella radice: l'app pubblicata da GitHub Pages così com'è (index.html, manifest, service worker, icone, privacy).
- `.nojekyll`: serve perché GitHub Pages pubblichi la cartella `.well-known`.
- `source/`: codice sorgente React/TypeScript; `source/tools/build-single-file.mjs` genera l'index.html in un unico file.

## Aggiornare l'app
Modificare `source/`, rigenerare `index.html`, aumentare la versione della cache in `sw.js`, poi fare push su `main`: GitHub Pages pubblica da solo.
