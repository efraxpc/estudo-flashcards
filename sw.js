// Estudo IA – un solo service worker en la raíz: portada + flashcards + pizarras (lista en pizarras/precache.js)
importScripts('pizarras/precache.js');
const C = 'estudo-v69';
const A = 'estudo-audio-v1';  // audios de las pizarras: NO se precachean (pesan); se guardan al reproducirlos y sobreviven a los cambios de versión
const F = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'notas/', 'notas/notas.bin', 'flashcards/chat.js', 'flashcards/pc.js', 'flashcards/letra.js', 'flashcards/repaso.js', 'flashcards/recordatorios.js', 'flashcards/avance.js', 'flashcards/recordar.js', 'flashcards/migas.js', 'flashcards/musica.js', 'flashcards/mapa.js', 'flashcards/diagrama.js', 'flashcards/terminos.js', 'flashcards/retos-datos.js', 'flashcards/retos-notas.js', 'flashcards/retos.js', 'flashcards/ejercicios.js', 'flashcards/aws-aip-c01/', 'flashcards/aws-aip-c01/mazo.json', 'flashcards/cartoes-uat/', 'flashcards/cartoes-uat/mazo.json', 'flashcards/gcp-paa/', 'flashcards/gcp-paa/mazo.json', 'flashcards/libro-agentic/', 'flashcards/libro-agentic/mazo.json']
  .concat(self.PIZARRAS_FILES || []);
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F.map(u => new Request(u, {cache: 'no-cache'}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== A).map(x => caches.delete(x))))); self.clients.claim(); });
// red primero (contenido siempre al día), caché si no hay conexión; ignoreSearch para print.html?aula=...
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  if (/\/lessons\/audio\/[0-9a-f]+\.mp3$/.test(new URL(e.request.url).pathname)) {  // audio: caché primero (nombre = hash del texto)
    e.respondWith(caches.open(A).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.status === 200) c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // no-cache: pregunta siempre si cambió; sin esto el navegador reusa hasta 10 min y mezcla archivos nuevos con viejos
  e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
