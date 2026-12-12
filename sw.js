// Simuladores TI — funciona sin conexión una vez visitado. Solo guarda archivos del propio sitio.
const CACHE = 'simuladores-v11';
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'data/index.json',
  'version.json', 'icons/logo.svg', 'icons/favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // red primero (para ver preguntas nuevas); si no hay conexión, la copia guardada
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok && res.type === 'basic') { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
    .catch(() => caches.match(r).then(m => m || caches.match('index.html'))));
});
