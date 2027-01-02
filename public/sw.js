/* Keeps the site's own files so it opens quickly and without internet. Nothing private is ever kept here: names, photographs and recordings live on another address, and this file leaves those alone. */
const V = 'bugaje-2', SHELL = V + '-shell', FILES = 'bugaje-files', WALK = 'bugaje-walk2', VOICE = 'bugaje-voice', MOST = 260
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/', '/manifest.webmanifest', '/brand/app-192.png']))) })
self.addEventListener('activate', (e) => { e.waitUntil((async () => { for (const k of await caches.keys()) if (![SHELL, FILES, WALK, VOICE].includes(k) && k.startsWith('bugaje-')) await caches.delete(k); const c = await caches.open(FILES); for (const q of await c.keys()) if (/^\/gate\//.test(new URL(q.url).pathname)) await c.delete(q); await self.clients.claim() })()) })
self.addEventListener('message', (e) => { if (e.data === 'now') self.skipWaiting() })
const keep = async (q, r, n = FILES) => { const c = await caches.open(n); await c.put(q, r); if (n !== FILES) return; const k = await c.keys(); if (k.length > MOST) await Promise.all(k.slice(0, k.length - MOST).map((x) => c.delete(x))) }
const good = (r) => r.ok && r.status === 200 && !(r.headers.get('content-type') || '').includes('text/html')
/* The first visit waits for the internet; after that the kept copy answers and nothing is asked for again. */
const once = (e, n) => e.respondWith((async () => { const hit = await caches.match(e.request); if (hit) return hit; const r = await fetch(e.request); if (good(r)) e.waitUntil(keep(e.request, r.clone(), n).catch(() => {})); return r })())
/* A player asks for a recording in pieces. A kept recording is cut to the piece it asks for. */
const piece = async (q, hit) => { const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.get('range') || ''); if (!m) return hit; const b = await hit.blob(), a = +m[1], z = m[2] ? Math.min(+m[2], b.size - 1) : b.size - 1; if (a >= b.size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } }); return new Response(b.slice(a, z + 1), { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': `bytes ${a}-${z}/${b.size}`, 'Content-Length': String(z - a + 1), 'Accept-Ranges': 'bytes' } }) }
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url)
  if (q.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('preview')) return
  if (u.pathname.startsWith('/narration/')) { e.respondWith((async () => { const c = await caches.open(VOICE), hit = await c.match(u.pathname); return hit ? piece(q, hit) : fetch(q) })()); return }
  if (q.headers.has('range')) return
  if (q.mode === 'navigate') { e.respondWith((async () => { try { const r = await Promise.race([fetch(q), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 6000))]); if (r.ok && !r.redirected) { const y = r.clone(); e.waitUntil(caches.open(SHELL).then((c) => c.put('/', y)).catch(() => {})) } return r.status >= 500 ? (await caches.match('/')) ?? r : r } catch { return (await caches.match('/')) ?? Response.error() } })()); return }
  /* Files in /assets and the walk through the door carry their version in the address, so a kept one is always right. */
  if (u.pathname.startsWith('/assets/') || u.pathname.startsWith('/fonts/')) return once(e, FILES)
  if (u.pathname.startsWith('/gate/walk')) return once(e, WALK)
  if (/^\/(brand|logos|img|thumbs|gate|models)\//.test(u.pathname) && !/\.(mp4|webm|mp3)$/.test(u.pathname)) e.respondWith((async () => { const hit = await caches.match(q); const fresh = fetch(q).then((r) => { if (good(r)) { const y = r.clone(); e.waitUntil(keep(q, y).catch(() => {})) } return r }); if (hit) { fresh.catch(() => {}); return hit } return fresh })())
})
