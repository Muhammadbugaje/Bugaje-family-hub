// Creates accounts and resets passwords without needing an email service.
// A new account can see nothing until an admin approves it, so 'join' is open; the other actions check the caller is an admin.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })

/* One-time codes look like K7PM-3XQD. No letters or numbers that are easily mistaken for one another. They stop working after two weeks. */
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', CODE = /^[A-HJ-NP-Z2-9]{4}-?[A-HJ-NP-Z2-9]{4}$/, DAYS = 14
const fresh = () => [...crypto.getRandomValues(new Uint8Array(8))].map((x, i) => (i === 4 ? '-' : '') + ABC[x % 32]).join('')
const until = () => new Date(Date.now() + DAYS * 864e5).toISOString()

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
  const { data: me } = await db.from('members').select('role,must_change,code_until').eq('user_id', u.user.id).single()
  /* The owner of a one-time code chooses their own password. Nothing in the family home opens before this. */
  if (b.action === 'first') {
    const password = String(b.password ?? '')
    if (!me?.must_change) return out({ error: 'not_needed' }, 400)
    if (!me.code_until || new Date(me.code_until) < new Date()) return out({ error: 'code_old' }, 403)
    if (password.length < 8 || password.length > 72 || CODE.test(password.trim().toUpperCase())) return out({ error: 'weak_password' }, 400)
    const { error } = await db.auth.admin.updateUserById(u.user.id, { password })
    if (error) return out({ error: error.code === 'weak_password' ? 'weak_password' : 'server' }, 400)
    const { error: e2 } = await db.from('members').update({ must_change: false, code_until: null }).eq('user_id', u.user.id)
    if (e2) return out({ error: 'server' }, 500)
    await db.rpc('end_sessions', { uid: u.user.id })
    return out({ ok: true })
  }
  if (me?.role !== 'admin' || me.must_change) return out({ error: 'not_allowed' }, 403)
  /* The super admin makes an account for one person in the records. One person has one account. */
  if (b.action === 'create') {
    const email = s('email', 200).toLowerCase(), person = s('person', 80)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return out({ error: 'bad_email' }, 400)
    const { data: p } = await db.from('people').select('id,name,gen,removed,died').eq('id', person).maybeSingle()
    if (!p || p.removed || p.died || p.gen < 1) return out({ error: 'bad_person' }, 400)
    const { count } = await db.from('members').select('user_id', { count: 'exact', head: true }).eq('person_id', person)
    if (count) return out({ error: 'taken' }, 400)
    const password = fresh(), name = s('name', 120) || p.name
    const { data: made, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } })
    if (error) return out({ error: error.code === 'email_exists' ? 'email_exists' : 'server' }, 400)
    const { error: me2 } = await db.from('members').update({ role: 'member', person_id: person, person_ok: true, must_change: true, code_until: until() }).eq('user_id', made.user.id)
    if (me2) { await db.auth.admin.deleteUser(made.user.id); return out({ error: 'taken' }, 400) }
    await db.from('requests').update({ status: 'made' }).eq('person', person).eq('status', 'waiting')
    return out({ password, user: made.user.id, days: DAYS })
  }
  const id = s('user', 40)
  if (!id || id === u.user.id) return out({ error: 'bad_request' }, 400)
  if (b.action === 'password') {
    const password = fresh()
    /* Lock first: if anything fails half way, the account is closed and not open. */
    const { error: e1 } = await db.from('members').update({ must_change: true, code_until: until() }).eq('user_id', id)
    if (e1) return out({ error: 'server' }, 500)
    const { error } = await db.auth.admin.updateUserById(id, { password })
    if (error) return out({ error: 'server' }, 500)
    await db.rpc('end_sessions', { uid: id })
    return out({ password, days: DAYS })
  }
  if (b.action === 'remove') {
    await db.rpc('end_sessions', { uid: id })
    const { error } = await db.auth.admin.deleteUser(id)
    return error ? out({ error: 'server' }, 500) : out({ ok: true })
  }
  return out({ error: 'bad_request' }, 400)
})
