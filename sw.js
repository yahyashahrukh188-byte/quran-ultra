/* Keeps the app on the device, so it opens at once and works without a connection. */
const NAME = 'app-1798893980'; const HOME = new URL('index.html', self.registration.scope).href;
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then((c) => c.add(HOME)).catch(() => {})); });
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== NAME && x.startsWith('app-')).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // Pictures of a published design never change under the same name, so one download is enough, and they are there without a connection.
  if (e.request.method === 'GET' && u.pathname.includes('/storage/v1/object/public/themes/') && !e.request.headers.has('range')) { e.respondWith((async () => { const c = await caches.open('designs-1'); const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request.url, { mode: 'cors', credentials: 'omit' }); if (r.ok) { c.put(e.request.url, r.clone()).catch(() => {}); const k = await c.keys(); if (k.length > 60) await c.delete(k[0]); } return r; })()); return; }
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope) || u.pathname.includes('/studio')) return;
  // Plain pages, such as the surah pages and the privacy page, are not the app, and must never be kept in its place.
  const path = u.pathname.slice(new URL(self.registration.scope).pathname.length); if (/^(surah|juz|topics|ar|about|ramadan|site|ayat-al-kursi|last-two|last-ayahs|first-ten|memorise-quran|quran-recitation-checker)([-/]|$)/.test(path) || (path.endsWith('.html') && path !== 'index.html') || /^(sitemap\.xml|robots\.txt)$/.test(path)) return;
  if (e.request.mode === 'navigate') { e.respondWith((async () => { const c = await caches.open(NAME); try { const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]); if (r.ok) { c.put(HOME, r.clone()); return r; } throw new Error('missing'); } catch { return (await c.match(HOME)) || fetch(e.request); } })()); return; }
  if (e.request.headers.has('range') || u.pathname.includes('/listen/')) return;
  // The engine that runs the listening model is large and rarely changes, so it outlives updates of the app.
  if (u.pathname.endsWith('/ort.wasm')) { e.respondWith((async () => { const c = await caches.open('engine-1'); const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok) { const copy = r.clone(); void (async () => { for (const k of await c.keys()) await c.delete(k); await c.put(e.request, copy); })().catch(() => {}); } return r; })()); return; }
  // The mushaf fonts never change, so a page once opened stays on the device through updates.
  if (u.pathname.includes('/mushaf/')) { e.respondWith((async () => { const c = await caches.open('mushaf-1'); const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()).catch(() => {}); return r; })()); return; }
  e.respondWith((async () => { const c = await caches.open(NAME); const hit = await c.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (r.ok && r.type === 'basic') c.put(e.request, r.clone()).catch(() => {}); return r; })());
});
