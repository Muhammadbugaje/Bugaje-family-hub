import { createClient } from '@supabase/supabase-js'
/* Both of these are meant to be public. What anyone may read is decided by the rules inside the database. */
const url = import.meta.env.VITE_SUPABASE_URL ?? 'https://tduiatuxqnccklxorzxe.supabase.co'
const key = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_AQKvboNEmX1Ah7SdMmX-xQ_zXiu96Dg'
export const db = createClient(url, key)
/** Accounts service: joining, new passwords, removing an account. */
export async function accounts(body: Record<string, unknown>): Promise<{ error?: string; password?: string; days?: number; ok?: boolean }> {
  const { data } = await db.auth.getSession()
  try { const r = await fetch(`${url}/functions/v1/accounts`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key, ...(data.session ? { Authorization: `Bearer ${data.session.access_token}` } : {}) }, body: JSON.stringify(body) }); return await r.json() } catch { return { error: 'offline' } }
}
