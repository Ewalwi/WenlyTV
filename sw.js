const CACHE_NAME = 'wenly-tv-cache-v1';
const urlsToCache = [
  '/mainMenu/index.html',
  '/mainMenu/style.css',
  '/mainMenu/intro.css',
  '/mainMenu/movie-details.css',
  '/mainMenu/tv-series-details.css',
  '/mainMenu/stats.css',
  '/mainMenu/scripts/script.js',
  '/mainMenu/scripts/movie-details.js',
  '/mainMenu/scripts/tv-series-details.js',
  '/mainMenu/scripts/movies.js',
  '/mainMenu/scripts/tv-shows.js',
  '/mainMenu/scripts/my-list.js',
  '/mainMenu/scripts/search.js',
  '/mainMenu/scripts/stats.js',
  '/mainMenu/scripts/videoplayer.js',
  '/ressources/Wenly TV_logo.png',
  '/ressources/jingleWenly.mp3',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@300;400;500;600;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Inter:wght@700;900&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        if (response) {
          return response;
        }
        return fetch(event.request);
      })
  );
});

self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});