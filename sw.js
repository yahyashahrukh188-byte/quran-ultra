/* Keeps the app on the device, so it opens at once and works without a connection. */
const NAME = 'app-1798708000'; const HOME = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.add(HOME)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== NAME && x.startsWith('app-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || u.pathname.includes('/studio')) return;
  if (e.request.mode === 'navigate') { e.respondWith((async () => { const c = await caches.open(NAME); try { const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]); if (r.ok) { c.put(HOME, r.clone()); return r; } throw new Error('missing'); } catch { return (await c.match(HOME)) || fetch(e.request); } })()); return; }
  if (e.request.headers.has('range')) return;
  e.respondWith((async () => { const c = await caches.open(NAME); const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok && r.type === 'basic') c.put(e.request, r.clone()).catch(() => {}); return r; })());
});
