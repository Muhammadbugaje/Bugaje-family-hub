/* Keeps the site's own files so it opens quickly and without internet. Nothing private is ever kept here: names, photographs and recordings live on another address, and this file leaves those alone. */
const V = 'bugaje-1', SHELL = V + '-shell', FILES = 'bugaje-files', MOST = 260
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/brand/app-192.png']))) })
self.addEventListener('activate', (e) => { e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== SHELL && k !== FILES && k.startsWith('bugaje-')) await caches.delete(k); await self.clients.claim() })()) })
self.addEventListener('message', (e) => { if (e.data === 'now') self.skipWaiting() })
const keep = async (q, r) => { const c = await caches.open(FILES); await c.put(q, r); const k = await c.keys(); if (k.length > MOST) await Promise.all(k.slice(0, k.length - MOST).map((x) => c.delete(x))) }
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url)
  if (q.method !== 'GET' || u.origin !== location.origin || q.headers.has('range') || u.searchParams.has('preview')) return
  if (q.mode === 'navigate') { e.respondWith((async () => { try { const r = await Promise.race([fetch(q), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]); if (r.ok && !r.redirected) e.waitUntil(caches.open(SHELL).then((c) => c.put('/', r.clone())).catch(() => {})); return r.status >= 500 ? (await caches.match('/')) ?? r : r } catch { return (await caches.match('/')) ?? Response.error() } })()); return }
  /* Files in /assets carry their version in the name, so a kept one is always right. */
  if (u.pathname.startsWith('/assets/')) { e.respondWith((async () => { const hit = await caches.match(q); if (hit) return hit; const r = await fetch(q); if (r.ok && !(r.headers.get('content-type') || '').includes('text/html')) e.waitUntil(keep(q, r.clone())); return r })()); return }
  if (/^\/(fonts|brand|logos|img|thumbs|gate|models)\//.test(u.pathname) && !/\.(mp4|webm|mp3)$/.test(u.pathname)) e.respondWith((async () => { const hit = await caches.match(q); const fresh = fetch(q).then((r) => { if (r.ok && r.status === 200) e.waitUntil(keep(q, r.clone())); return r }); if (hit) { fresh.catch(() => {}); return hit } return fresh })())
})
