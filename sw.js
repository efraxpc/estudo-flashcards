// Estudo IA – un solo service worker en la raíz: portada + flashcards + pizarras (lista en pizarras/precache.js)
importScripts('pizarras/precache.js');
const C = 'estudo-v2';
const F = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'flashcards/aula1/', 'flashcards/aula1/index.html']
  .concat(self.PIZARRAS_FILES || []);
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
// red primero (contenido siempre al día), caché si no hay conexión; ignoreSearch para print.html?aula=...
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
