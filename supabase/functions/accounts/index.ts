// Creates accounts and resets passwords without needing an email service.
// A new account can see nothing until an admin approves it, so 'join' is open; the other actions check the caller is an admin.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return out({ error: 'method' }, 405)
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return out({ error: 'bad_request' }, 400) }
  const s = (k: string, n: number) => String(b[k] ?? '').trim().slice(0, n)

  if (b.action === 'join') {
    if (b.website) return out({ ok: true }) // filled in only by robots
    const email = s('email', 200).toLowerCase(), password = String(b.password ?? ''), name = s('name', 120), note = s('note', 500)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || name.length < 2) return out({ error: 'bad_request' }, 400)
    if (password.length < 8 || password.length > 72) return out({ error: 'weak_password' }, 400)
    const { count, error: ce } = await db.from('members').select('user_id', { count: 'exact', head: true }).eq('role', 'pending').gte('created_at', new Date(Date.now() - 3600e3).toISOString())
    if (ce) return out({ error: 'server' }, 500)
    if ((count ?? 0) >= 40) return out({ error: 'busy' }, 429)
    const { error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name, note } })
    if (error) return out({ error: error.code === 'email_exists' ? 'email_exists' : error.code === 'weak_password' ? 'weak_password' : 'server' }, 400)
    return out({ ok: true })
  }

  const { data: u } = await db.auth.getUser((req.headers.get('Authorization') ?? '').replace(/^Bearer /, ''))
  if (!u?.user) return out({ error: 'signed_out' }, 401)
  const { data: me } = await db.from('members').select('role').eq('user_id', u.user.id).single()
  if (me?.role !== 'admin') return out({ error: 'not_allowed' }, 403)
  const id = s('user', 40)
  if (!id || id === u.user.id) return out({ error: 'bad_request' }, 400)
  if (b.action === 'password') {
    const abc = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(12))
    const password = [...r].map((x, i) => (i && i % 4 === 0 ? '-' : '') + abc[x % abc.length]).join('')
    const { error } = await db.auth.admin.updateUserById(id, { password })
    return error ? out({ error: 'server' }, 500) : out({ password })
  }
  if (b.action === 'remove') {
    const { error } = await db.auth.admin.deleteUser(id)
    return error ? out({ error: 'server' }, 500) : out({ ok: true })
  }
  return out({ error: 'bad_request' }, 400)
})
