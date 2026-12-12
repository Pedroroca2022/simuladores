// Simuladores TI — funciona sin conexión una vez visitado. Solo guarda archivos del propio sitio.
const CACHE = 'simuladores-v17';
const MAX = 120;   // tope de archivos guardados (evita llenar el almacenamiento)
const BASE = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'data/index.json',
  'version.json', 'icons/logo.svg', 'icons/favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function guardar(clave, res) {
  const c = await caches.open(CACHE);
  await c.put(clave, res);
  const ks = await c.keys();
  for (let i = 0; i < ks.length - MAX; i++) await c.delete(ks[i]);
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  if (u.pathname.endsWith('.apk') || u.pathname.endsWith('/estadisticas.html')) return;   // descargas y panel: siempre directo de la red
  const clave = u.origin + u.pathname;   // sin ?parámetros: una sola copia por archivo
  const nav = r.mode === 'navigate';
  // red primero (para ver preguntas nuevas); si no hay conexión, la copia guardada
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => {
    if (res.ok && res.type === 'basic' && !res.redirected) { const c = res.clone(); e.waitUntil(guardar(clave, c).catch(() => {})); }
    return res;
  }).catch(() => caches.match(clave).then(m => m || (nav ? caches.match('index.html') : Response.error()))));
});
