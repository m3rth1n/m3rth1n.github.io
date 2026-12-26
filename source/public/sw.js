const CACHE_NAME = 'gioco-freccette-v5';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/icon-maskable-512.png',
  '/apple-touch-icon.png'
];

// Evento Installazione: Mette in cache le risorse di base indispensabili
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => {
      return self.skipWaiting();
    })
  );
});

// Evento Attivazione: Pulisce le vecchie cache e prende controllo dei client
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Rilevata vecchia cache corrotta o obsoleta, rimozione in corso:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      return self.clients.claim();
    })
  );
});

// Evento Fetch: Strategia Network-First per la navigazione (HTML), Stale-While-Revalidate per gli asset statici
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Gestisci solo richieste dello stesso dominio (evita conflitti con API esterne o estensioni)
  if (url.origin !== self.location.origin) return;

  // 1. Per la navigazione principale (/) o l'HTML, usiamo Network-First.
  // In questo modo, se c'è connessione internet l'utente scarica SEMPRE la versione aggiornata dal server,
  // senza rimanere intrappolato in vecchie cache difettose. Se invece è offline, usa il fallback in cache.
  if (event.request.mode === 'navigate' || url.pathname === '/' || url.pathname === '/index.html') {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, responseToCache);
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Fallback offline all'index.html memorizzato
          return caches.match('/index.html') || caches.match('/');
        })
    );
    return;
  }

  // 2. Per gli asset statici (JS, CSS, immagini, manifest), usiamo Stale-While-Revalidate.
  // Caricamento istantaneo dalla cache, e aggiornamento silenzioso in background.
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Avvia il fetch in background per aggiornare la cache
        fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, networkResponse);
            });
          }
        }).catch(() => {
          // Ignora errori di fetch in background (es. se offline)
        });
        return cachedResponse;
      }

      // Se non è in cache, scarica dalla rete e memorizza per le volte successive
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }

        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return networkResponse;
      }).catch(() => {
        // Fallback generico offline per risorse non trovate
        return new Response('Contenuto non disponibile offline', { status: 503, statusText: 'Offline fallback' });
      });
    })
  );
});
