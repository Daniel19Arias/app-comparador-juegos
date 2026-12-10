/* Service worker mínimo: permite instalar la app y abrirla sin red.
 * - Navegación: red primero; sin red, esa misma página si se guardó y si no, la portada (la app enruta en el cliente).
 *   Con la web estática cada ruta tiene su HTML: se guarda cada una por su ruta (sin la consulta).
 * - /_expo/ (archivos con hash, inmutables): caché primero.
 * - Todo lo demás (APIs, tiendas, Supabase, otros dominios): NO se toca. */
const VERSION = 'v2';
const SHELL = 'shell-' + VERSION;
const ASSETS = 'assets-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.add('/')).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(SHELL).then((c) => c.put(url.pathname, res.clone()));
          return res;
        })
        .catch(() =>
          caches.open(SHELL).then((c) => c.match(url.pathname).then((r) => r || c.match('/')).then((r) => r || Response.error())),
        ),
    );
    return;
  }

  if (url.pathname.startsWith('/_expo/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(ASSETS).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
  }
});

/* Avisos push (juegos gratis): el servidor envía {title, body, url}. */
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { /* sin datos */ }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Comparador de juegos', {
      body: d.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      data: { url: d.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  // Solo rutas del propio origen: un push no puede abrir otro sitio.
  let url = '/';
  try {
    const u = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin);
    if (u.origin === self.location.origin) url = u.href;
  } catch (_) {}
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
      const c = cs.find((w) => w.url.startsWith(self.location.origin));
      return c ? c.focus() : self.clients.openWindow(url);
    }),
  );
});
