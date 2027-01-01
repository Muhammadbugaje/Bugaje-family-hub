/* Visitors by the hundred ask the database one question. This answers everything public from memory, close to the visitor,
   and asks the database again at most once in twenty seconds from each place. If the database cannot be reached, the last answer still stands.
   Nothing private passes through here: it asks with the public key and never reads anyone's sign-in. */
const URL_ = 'https://tduiatuxqnccklxorzxe.supabase.co/rest/v1/rpc/front_all', KEY = 'sb_publishable_AQKvboNEmX1Ah7SdMmX-xQ_zXiu96Dg'
const FRESH = 20_000
let held = null, asking = null
const ask = () => asking ??= (async () => {
  try {
    const r = await fetch(URL_, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error(`front ${r.status}`)
    const body = await r.text(); const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body)); const tag = `"${[...new Uint8Array(d).slice(0, 10)].map((x) => x.toString(16).padStart(2, '0')).join('')}"`
    held = { body, tag, at: Date.now() }; return held
  } finally { asking = null }
})()
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url)
    if (u.pathname !== '/api/front') return new Response('Not found', { status: 404 })
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
    let h = held
    if (!h) { try { h = await ask() } catch { return new Response('{"error":"offline"}', { status: 503, headers: { 'content-type': 'application/json', 'retry-after': '5', 'cache-control': 'no-store' } }) } }
    else if (Date.now() - h.at > FRESH) ctx.waitUntil(ask().catch((e) => console.warn(e.message)))
    const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=15, stale-while-revalidate=600, stale-if-error=86400', etag: h.tag, 'x-content-type-options': 'nosniff' }
    if (req.headers.get('if-none-match')?.replace(/^W\//, '') === h.tag) return new Response(null, { status: 304, headers })
    return new Response(req.method === 'HEAD' ? null : h.body, { headers })
  },
}
