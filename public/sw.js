// Modo sin conexión: la Biblia que ya se abrió queda guardada en el dispositivo.
const APP = 'app-1', BIBLE = 'bible-2'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== APP && k !== BIBLE).map((k) => caches.delete(k)))).then(() => clients.claim()),
))
const save = async (name, req, res) => { if (res.ok) (await caches.open(name)).put(req, res.clone()); return res }
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return
  if (e.request.headers.has('X-Pack')) return // una descarga completa: la guarda la propia página (src/lib/offline.ts)
  if (/^\/(bible|assets|geo)\//.test(u.pathname)) {
    const name = u.pathname.startsWith('/bible/') ? BIBLE : APP
    e.respondWith(caches.match(e.request, { ignoreVary: true }).then((hit) => hit || fetch(e.request).then((r) => save(name, e.request, r))))
  } else if (e.request.mode === 'navigate') {
    // La página siempre se pide a la red; sin conexión se usa la última guardada
    e.respondWith(fetch(e.request).then((r) => save(APP, '/', r)).catch(() => caches.match('/')))
  } else {
    e.respondWith(fetch(e.request).then((r) => save(APP, e.request, r)).catch(() => caches.match(e.request)))
  }
})
