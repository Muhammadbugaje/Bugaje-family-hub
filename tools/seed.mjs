// Puts the family records into the database once. Needs data/ (kept off GitHub) and an admin account.
// ADMIN_EMAIL=… ADMIN_PASSWORD=… node tools/seed.mjs
import { createClient } from '@supabase/supabase-js'; import fs from 'node:fs'
const db = createClient(process.env.VITE_SUPABASE_URL ?? 'https://tduiatuxqnccklxorzxe.supabase.co', process.env.VITE_SUPABASE_KEY ?? 'sb_publishable_AQKvboNEmX1Ah7SdMmX-xQ_zXiu96Dg')
const must = ({ error, data }) => { if (error) throw error; return data }
must(await db.auth.signInWithPassword({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }))
const here = new URL('../data/', import.meta.url); const raw = fs.readFileSync(new URL('family.txt', here), 'utf8')
const pageOf = (l) => l === 1 ? 26 : l <= 5 ? 27 : l <= 8 ? 28 : l <= 10 ? 29 : l <= 12 ? 30 : l <= 17 ? 31 : l <= 20 ? 32 : l <= 23 ? 33 : l <= 28 ? 34 : l <= 34 ? 35 : 36
const base = { byname: null, sex: null, born: null, died: null, house: null, parent: null, mother: null, note: null, note_ha: null, ord: 0 }
const people = [{ ...base, id: 'm', name: 'Alhaji Muhammadu ɗan Giɗaɗo', byname: 'Magajin Bugaje', sex: 'm', born: 1901, died: 1978, gen: 0, page: 7 }]
let house = 0, page = 0, kids = new Map()
for (const line of raw.split('\n')) {
  if (line.startsWith('= ')) { const [n, name, by, sex, b, d, , , mother, list] = line.slice(2).split('|'); house = +n; page = pageOf(+list); kids = new Map(); people.push({ ...base, id: `h${n}`, name, byname: by || null, sex: sex || null, born: +b || null, died: +d || null, gen: 1, house, parent: 'm', mother: mother || null, page, ord: house }) }
  else if (line.startsWith('J:')) line.slice(2).split(',').forEach((x, i) => { const p = { ...base, id: `h${house}-${i + 1}`, name: x.trim(), gen: 2, house, parent: `h${house}`, page, ord: i }; people.push(p); if (!kids.has(p.name)) kids.set(p.name, p) })
  else if (line.startsWith('@')) { const at = line.indexOf(':'); const [shown, listed] = line.slice(1, at).split('>'); let par = kids.get((listed ?? shown).trim()); if (!par) { par = { ...base, id: `h${house}-x`, name: shown.trim(), gen: 2, house, parent: `h${house}`, page, ord: 99, note: 'The book lists her children, but her own name is missing from the list of this house.', note_ha: "Littafin ya ambaci 'ya'yanta, amma sunanta ba ya cikin jerin wannan gida." }; people.push(par) } line.slice(at + 1).split(',').forEach((x, i) => people.push({ ...base, id: `${par.id}-${i + 1}`, name: x.trim(), gen: 3, house, parent: par.id, page, ord: i })) }
}
for (const g of [0, 1, 2, 3]) { const a = people.filter((p) => p.gen === g); for (let i = 0; i < a.length; i += 500) must(await db.from('people').upsert(a.slice(i, i + 500))) }
const extra = JSON.parse(fs.readFileSync(new URL('extra.json', here), 'utf8'))
must(await db.from('wives').upsert(extra.wives)); must(await db.from('questions').upsert(extra.questions, { ignoreDuplicates: true }))
console.log({ people: people.length, byGeneration: [0, 1, 2, 3].map((g) => people.filter((p) => p.gen === g).length), wives: extra.wives.length, questions: extra.questions.length })
await db.auth.signOut({ scope: 'local' })
