import { bare, type Index, type Person } from './family'
import { fold } from './sound'
/* Finds records that may be the same person written twice. It only points them out. Joining is always done by hand. */
export type Why = 'name' | 'near' | 'phone' | 'email' | 'photo' | 'born' | 'byname' | 'parents' | 'kids'
export interface Pair { a: Person; b: Person; why: Why[]; sure: number }
const SAME: [RegExp, string][] = [[/^(muhammad|mohammed|mohammad|muhammed|mohamed|muhd|mohd|muhamad|mamman)u?$/, 'muhamad'], [/^(aisha|aishatu|aishat|a'?isha|ayisha|ashatu)$/, 'aisha'], [/^(fatima|fatimah|fatimatu|fadima|fatimat)$/, 'fatima'], [/^(hauwa|hauwau|hawwa|hauwa'u|hawa)$/, 'hauwa'], [/^(khadija|khadijah|khadijat|hadiza|khadeejah)$/, 'khadija'], [/^(usman|uthman|usmanu|uthmanu)$/, 'usman'], [/^(abubakar|abubakr|abubakari|abubacar)$/, 'abubakar'], [/^(ibrahim|ibraheem|ibrahima)$/, 'ibrahim'], [/^(yusuf|yusufu|yusif|yousuf)$/, 'yusuf'], [/^(maryam|mariya|maryamu|mariam|maimuna)$/, ''], [/^(isma'?il|ismaila|ismail|ismaeel)$/, 'ismail'], [/^(abdullahi|abdallah|abdullah)$/, 'abdulahi']]
const word = (w: string) => { for (const [r, k] of SAME) if (r.test(w)) return k || w; return w.replace(/ph/g, 'f').replace(/q/g, 'k').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/(.)\1+/g, '$1').replace(/(?<=[bcdfghjklmnpqrstvwxyz])u$/, '') }
/** A name without titles, marks and differences of spelling. */
export const key = (p: Pick<Person, 'name' | 'given'>) => fold(bare(p.given ?? p.name)).replace(/\bbugaje\b/g, '').split(/[\s-]+/).filter(Boolean).map(word).join(' ')
const far = (a: string, b: string) => { if (Math.abs(a.length - b.length) > 1) return 9; let d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(d[j] + 1, n[j - 1] + 1, d[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); d = n } return d[b.length] }
const close = (a: string, b: string) => a.length > 4 && b.length > 4 && a[0] === b[0] && !/a$/.test(a) === !/a$/.test(b) && far(a, b) === 1
const first = (k: string) => k.split(' ')[0]
const names = (a: string, b: string): Why | undefined => (!a || !b ? undefined : a === b || ((!a.includes(' ') || !b.includes(' ')) && first(a) === first(b)) ? 'name' : close(a, b) || (close(first(a), first(b)) && (!a.includes(' ') || !b.includes(' '))) ? 'near' : undefined)
const phone = (x?: string) => x?.replace(/\D/g, '').slice(-10) || ''
export function pairOf(a: Person, b: Person, ix: Index, keys: Map<string, string>): Pair | null {
  if (a.sex && b.sex && a.sex !== b.sex) return null; if (a.id === b.parent || b.id === a.parent) return null; const K = (p: Person) => keys.get(p.id) ?? key(p); const why: Why[] = []; let n = 0; const nm = names(K(a), K(b)); if (nm) { why.push(nm); n += nm === 'name' ? 3 : 1.6 }
  if (phone(a.phone).length > 8 && phone(a.phone) === phone(b.phone)) { why.push('phone'); n += nm ? 4 : 2 } if (a.email && a.email.toLowerCase() === b.email?.toLowerCase()) { why.push('email'); n += nm ? 4 : 2 } if (a.photo && a.photo === b.photo) { why.push('photo'); n += nm ? 4 : 2.5 }
  const day = !!a.born_on && a.born_on === b.born_on; if (day) { why.push('born'); n += nm ? 3 : 0.5 } if (a.byname && b.byname && fold(a.byname) === fold(b.byname)) { why.push('byname'); n += 2 }
  const same = !!a.parent && a.parent === b.parent; if (same) { why.push('parents'); n += nm ? 3 : 0 } else if (nm && a.gen === b.gen && a.parent && b.parent && a.gen > 1) { const x = ix.by.get(a.parent), y = ix.by.get(b.parent); if (x && y && x.parent === y.parent && names(K(x), K(y)) === 'name') { why.push('parents'); n += 2.5 } }
  const ka = ix.kids.get(a.id) ?? [], kb = ix.kids.get(b.id) ?? []; if (nm && ka.length > 1 && kb.length > 1) { const s = new Set(kb.map((x) => first(K(x)))); const c = ka.filter((x) => s.has(first(K(x)))).length; if (c >= 3 && c / Math.min(ka.length, kb.length) > 0.6) { why.push('kids'); n += 2 } }
  if (a.born && b.born && Math.abs(a.born - b.born) > 1) n -= 3; if (a.marriage && b.marriage && a.marriage !== b.marriage && !day) n -= 2; if (a.gen !== b.gen) n -= 2.5; /* “Junior” or “the elder” beside one of them means the family already tells them apart. */ if (/\b(jnr|jr|junior|snr|senior|babba|babban|karami|karama|ii|2)\b/.test(fold(`${a.byname ?? ''} ${a.name} ${b.byname ?? ''} ${b.name}`))) n -= 1.5
  return n >= 4 ? { a, b, why, sure: n } : null
}
let last: { ix?: Index; out: Pair[] } = { out: [] }
export function findPairs(ix: Index): Pair[] {
  if (last.ix === ix) return last.out; const l = ix.list.filter((p) => p.gen > 0), keys = new Map(l.map((p) => [p.id, key(p)])), seen = new Set<string>(), out: Pair[] = []; const groups = new Map<string, Person[]>(); const put = (k: string, p: Person) => { const g = groups.get(k); if (g) g.push(p); else groups.set(k, [p]) }
  for (const p of l) { if (p.parent && p.parent !== 'm') put(`p${p.parent}`, p); else if (p.parent) put('m', p); if (phone(p.phone).length > 8) put(`t${phone(p.phone)}`, p); if (p.email) put(`e${p.email.toLowerCase()}`, p); if (p.photo) put(`f${p.photo}`, p); if (p.born_on) put(`d${p.born_on}`, p); if (p.gen > 1) { const g = p.parent && ix.by.get(p.parent); if (g && g.parent) put(`g${g.parent}|${first(keys.get(p.id)!)}`, p) } }
  for (const g of groups.values()) if (g.length > 1 && g.length < 90) for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const [a, b] = g[i].id < g[j].id ? [g[i], g[j]] : [g[j], g[i]], k = `${a.id}|${b.id}`; if (seen.has(k)) continue; seen.add(k); const x = pairOf(a, b, ix, keys); if (x) out.push(x) }
  out.sort((x, y) => y.sure - x.sure); last = { ix, out }; return out
}
/** While a child is being added: who here already looks like them. */
export const likely = (name: string, born: string | undefined, parent: Person, ix: Index): Person[] => { const k = key({ name }); if (k.length < 3) return []; const out = (ix.kids.get(parent.id) ?? []).filter((p) => names(k, key(p))); if (born) for (const p of ix.list) if (p.born_on === born && names(k, key(p)) && !out.includes(p)) out.push(p); return out }
