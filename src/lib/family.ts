export type Sex = 'm' | 'f'
export interface Person {
  id: string; name: string; byname?: string; sex?: Sex; born?: number; died?: number
  gen: number; house?: number; parent?: string; mother?: string; page: number; order: number
  note?: string; noteHa?: string; photo?: string; removed?: boolean; phone?: string; /** The family may see the phone number and email. */ share?: boolean; place?: string; work?: string; added?: boolean
  surname?: string; kids_surname?: string; spouse?: string
  born_on?: string; died_on?: string; birth_place?: string; marital?: Marital; /** Which of the parent's marriages this child is from. */ marriage?: string
  interests?: string[]; open_to?: string[]; about?: string; email?: string; cv?: string
  /** The name exactly as it is in the records. `name` is what the site shows. */
  given?: string
}
export const MAGAJI: Person = {
  id: 'm', name: 'Alhaji Muhammadu ɗan Giɗaɗo', byname: 'Magajin Bugaje', sex: 'm', born: 1901, died: 1978,
  gen: 0, page: 7, order: 0, photo: '/img/portrait.jpg',
}

export type Marital = 'single' | 'married' | 'divorced' | 'widowed'
export interface Marriage { id: string; person: string; spouse: string; spouse_id?: string; status: 'married' | 'divorced' | 'widowed'; year_from?: number; year_to?: number; place?: string; ord: number }
export interface Study { id: string; person: string; level: string; field?: string; school?: string; place?: string; year_from?: number; year_to?: number; now: boolean }
export interface Job { id: string; person: string; title: string; rank?: string; employer?: string; place?: string; year_from?: number; year_to?: number; now: boolean }
export interface Wife { key: string; ord?: number; name: string; kids: number; en: string; ha: string; photo?: string; status?: string; year_from?: number; year_to?: number }


/** The generations before and beside the Magaji, joined up from the flat list the admin can edit. */
export interface Kin { id: string; name: string; role?: [string, string]; years?: string; kids?: Kin[]; photo?: string; main?: boolean }
export function kinTree(list: { id: string; up?: string; name: string; en?: string; ha?: string; years?: string; photo?: string; main?: boolean }[]): Kin | null {
  const make = (r: (typeof list)[number], seen: string[]): Kin => { const kids = list.filter((x) => x.up === r.id && !seen.includes(x.id)).map((x) => make(x, [...seen, r.id])); return { id: r.id, name: r.name, role: r.en || r.ha ? [r.en ?? r.ha!, r.ha ?? r.en!] : undefined, years: r.years, photo: r.photo, main: r.main, kids: kids.length ? kids : undefined } }
  const root = list.find((x) => !x.up); return root ? make(root, []) : null
}

/* Full names. The records hold what the book wrote, which is mostly one name. The site adds the rest the way the family itself does:
   the Magaji's children are "Muhammad Bugaje", a son's children carry his first name, a daughter's children carry the family name
   until someone writes their father's. A last name typed by the family always wins. */
const TITLE = /^((Alhaji|Alh\.|Hajiya|Hajia|Malam|Malama|Mallam|Mal\.|Dr\.|Ass\. Prof\.|Assoc\. Prof\.|Prof\.|Engr\.|Arc\.|Barr\.|Justice|Major|ACP|CSP|Capt\.|Pharm\.|QS\.|Surv\.)\s+)+/
export const FAMILY = 'Bugaje'
const parts = (n: string) => { const title = n.match(TITLE)?.[0] ?? ''; const rest = n.slice(title.length); const by = rest.match(/\s*\(.*\)\s*$/)?.[0].trim() ?? ''; return { title, core: rest.replace(/\s*\(.*\)\s*$/, '').trim(), by } }
export const bare = (n: string) => parts(n).core
export const firstName = (n: string) => parts(n).core.split(/\s+/)[0] ?? ''
/** The marriage a child came from: the one named on the child, or the parent's only one. */
export const marriageOf = (p: Person, wed: Marriage[] = []) => wed.find((m) => m.id === p.marriage) ?? (wed.length === 1 ? wed[0] : undefined)
/** A son's children carry his name. A daughter's children carry her husband's. */
export function lastName(p: Person, parent?: Person, wed?: Marriage[]): string {
  if (p.surname) return p.surname
  const { core } = parts(p.given ?? p.name), w = core.split(/\s+/)
  if (p.gen === 0 || w.length > 2 || core.includes(FAMILY)) return ''
  if (parent?.kids_surname) return parent.kids_surname
  if (p.gen === 1) return w.length > 1 ? FAMILY : `Muhammad ${FAMILY}`
  if (!parent) return FAMILY
  if (parent.sex === 'f') { const h = marriageOf(p, wed)?.spouse ?? (parent.spouse && !/,| and | da |&/.test(parent.spouse) ? parent.spouse : ''); const n = bare(h); return n && n.split(/\s+/)[0] !== w[1] ? n : n ? n.split(/\s+/).slice(1).join(' ') : FAMILY }
  const f = firstName(parent.given ?? parent.name); return parent.sex === 'm' && w[1] !== f ? `${f} ${FAMILY}` : FAMILY
}
/** Out of respect, each of the Magaji's own children is Alhaji or Hajiya, with any other title after it. */
const titled = (p: Person, title: string) => { if (p.gen !== 1 || !p.sex) return title.trim(); const rest = title.replace(/\b(Alhaji|Hajiya|Hajia|Malama|Malam|Mallam)\b|\b(Alh|Mal)\./g, '').replace(/\s+/g, ' ').trim(); return `${p.sex === 'f' ? 'Hajiya' : 'Alhaji'} ${rest}`.trim() }
export const fullName = (p: Person, parent?: Person, wed?: Marriage[]) => { const { title, core, by } = parts(p.given ?? p.name); return [titled(p, title), core, lastName(p, parent, wed), by].filter(Boolean).join(' ') }
/** First and last name only, for small places like lamps and tree labels. */
export const brief = (p: Person) => { const { core } = parts(p.given ?? p.name); const l = parts(p.name).core.split(/\s+/).pop() ?? ''; const n = !l || core.endsWith(l) ? core : `${core} ${l}`; return p.gen === 1 && p.sex && core ? `${p.sex === 'f' ? 'Hajiya' : 'Alhaji'} ${n}` : n }
/** Works in place of the plain records: same people, each with a first and a last name. */
export const withNames = (list: Person[], wed: Marriage[] = []): Person[] => { const by = new Map(list.map((p) => [p.id, p])), w = groupBy(wed); return list.map((p) => ({ ...p, given: p.name, name: fullName(p, p.parent ? by.get(p.parent) : undefined, p.parent ? w.get(p.parent) : undefined) })) }
export const groupBy = <T extends { person: string }>(l: T[]) => { const m = new Map<string, T[]>(); for (const x of l) { const a = m.get(x.person); if (a) a.push(x); else m.set(x.person, [x]) } return m }

/** Whole years, or undefined when the birth date is not known. */
export function ageOf(p: Person): number | undefined { const end = p.died_on ? new Date(p.died_on) : p.died ? new Date(p.died, 11, 31) : new Date(); if (p.born_on) { const b = new Date(p.born_on); let a = end.getFullYear() - b.getFullYear(); if (end.getMonth() < b.getMonth() || (end.getMonth() === b.getMonth() && end.getDate() < b.getDate())) a--; return a } return p.born ? end.getFullYear() - p.born : undefined }
/** Contact details, work and meeting people are for grown-ups. A great-grandchild of unknown age counts as a child. */
export const grown = (p: Person) => { if (p.gen <= 1) return true; const a = p.born_on ? ageOf(p) : p.born ? new Date().getFullYear() - p.born - 1 : undefined; return a === undefined ? p.gen <= 2 : a >= 18 }
/** Where someone lives. Nothing written means the same place as the parent. */
export function homeOf(ix: Index, p: Person): { place: string; from?: Person } | null { let q: Person | undefined = p, n = 0; while (q && q.gen > 0 && n++ < 8) { if (q.place) return { place: q.place, from: q === p ? undefined : q }; q = q.parent ? ix.by.get(q.parent) : undefined } return null }

export type Index = { list: Person[]; by: Map<string, Person>; kids: Map<string, Person[]> }
export function indexPeople(list: Person[]): Index {
  const by = new Map(list.map((p) => [p.id, p])); const kids = new Map<string, Person[]>()
  for (const p of list) if (p.parent) { const a = kids.get(p.parent); if (a) a.push(p); else kids.set(p.parent, [p]) }
  for (const a of kids.values()) a.sort((x, y) => x.order - y.order)
  return { list, by, kids }
}
/** The forty houses, in the order the children were born. */
export const housesOf = (ix: Index) => (ix.kids.get('m') ?? []).filter((p) => p.house).map((p) => ({ n: p.house!, id: p.id, p }))
export const lineOf = (ix: Index, id: string): Person[] => {
  const out: Person[] = []; let p = ix.by.get(id); let guard = 0
  while (p && guard++ < 12) { out.unshift(p); p = p.parent ? ix.by.get(p.parent) : undefined }
  return out
}
export const descendants = (ix: Index, id: string): number => (ix.kids.get(id) ?? []).reduce((n, c) => n + 1 + descendants(ix, c.id), 0)
/** How a person is written wherever the family is asked about them: the whole name, and after it what people call them. */
export const known = (p: Person) => (p.byname && !plain(p.name).toLowerCase().includes(p.byname.toLowerCase()) ? `${short(p.name)} (${p.byname})` : short(p.name))
/** The whole name with the parent’s name taken out of it, for when the parent is the question. */
export const gapped = (p: Person, up?: Person) => { const f = firstName(up?.given ?? up?.name ?? ''), n = short(p.name), i = f ? n.indexOf(` ${f}`) : -1; return i < 0 ? n : `${n.slice(0, i)} _____${n.slice(i + 1 + f.length)}` }
/** Without any title, for sorting and matching. */
export const plain = (n: string) => n.replace(TITLE, '')
/** For smaller places. Alhaji and Hajiya always stay, out of respect; other titles go. */
export const short = (n: string) => { const h = n.match(/^(Alhaji|Hajiya) /)?.[0] ?? ''; return h + plain(n.slice(h.length)) }
export const initials = (n: string) => plain(n).replace(/\(.*\)/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w.replace(/^['’]/, '')[0]?.toUpperCase()).join('')

/** Who is asking: "your", "Aisha’s", or "their" when the name was already said. `m`/`f` only changes the Hausa endings. */
export interface Whose { en: string; /** The second time, in the same sentence. */ en2: string; ha: (w: string, fem?: boolean) => string }
export const YOU = (sex?: Sex): Whose => ({ en: 'your', en2: 'your', ha: (w, fem) => w + (fem ? 'r' : 'n') + (sex === 'f' ? 'ki' : 'ka') })
export const OF = (p: Person): Whose => ({ en: `${p.name}’s`, en2: p.sex === 'f' ? 'her' : p.sex === 'm' ? 'his' : 'their', ha: (w, fem) => `${w}${fem ? 'r' : 'n'} ${p.name}` })
export const THEIR = (p: Person): Whose => { const e = p.sex === 'f' ? 'her' : p.sex === 'm' ? 'his' : 'their'; return { en: e, en2: e, ha: (w, fem) => w + (fem ? 'r' : 'n') + (p.sex === 'f' ? 'ta' : 'sa') } }
export interface Tie { /** Said in full, with the names in between: "the son of your cousin Aisha Sani Bugaje". */ en: string; ha: string; /** The same without names, for a question where a name would give the answer away. */ plain: { en: string; ha: string }; common?: Person; la: Person[]; lb: Person[] }
/** How b is related to a, both descending from one person. A cousin’s son is called just that, never a cousin. */
export function relation(ix: Index, a: string, b: string, whose?: Whose): Tie | null {
  const A = ix.by.get(a), B = ix.by.get(b); if (!A || !B) return null
  if (a === b) { const x = { en: 'the same person', ha: 'mutum ɗaya ne' }; return { ...x, plain: x, la: [], lb: [] } }
  const la = lineOf(ix, a), lb = lineOf(ix, b); let i = 0
  while (i < la.length && i < lb.length && la[i].id === lb[i].id) i++
  if (!i) return null
  const common = la[i - 1], up = la.length - i, down = lb.length - i, w = whose ?? YOU(A.sex)
  const by = (p: Person | undefined, m: string, f: string, n: string) => (p?.sex === 'm' ? m : p?.sex === 'f' ? f : n), great = (n: number) => 'great-'.repeat(Math.max(0, n))
  const kid = (p: Person, n: number) => (n === 1 ? by(p, 'son', 'daughter', 'child') : great(n - 2) + by(p, 'grandson', 'granddaughter', 'grandchild'))
  const old = (p: Person, n: number) => (n === 1 ? by(p, 'father', 'mother', 'parent') : great(n - 2) + by(p, 'grandfather', 'grandmother', 'grandparent'))
  const sib = (p: Person) => by(p, 'brother', 'sister', 'brother or sister')
  /* Hausa joins each word to the next: "ɗan ’yar’uwarka". Each of these gives the word, and whether it is feminine. */
  type H = [string, boolean]; const f = (p: Person) => p.sex === 'f'
  const hKid = (p: Person, n: number): H => (n === 1 ? (f(p) ? ['’ya', true] : ['ɗa', false]) : n === 2 ? ['jika', f(p)] : ['tattaɓa-kunne', false])
  const hOld = (p: Person, n: number): H => (n === 1 ? (f(p) ? ['uwa', true] : ['uba', false]) : n === 2 ? ['kaka', f(p)] : ['kakan kaka', false])
  const hSib = (p: Person): H => (f(p) ? ['’yar’uwa', true] : ['ɗan’uwa', false])
  const of = ([x, fem]: H, rest: string) => `${x}${fem ? 'r' : 'n'} ${rest}`, own = ([x, fem]: H) => w.ha(x, fem)
  const uncle = (parent: Person, u: Person): H => (f(parent) ? (f(u) ? ['inna', true] : ['kawu', false]) : f(u) ? ['gwaggo', false] : ['baffa', false])
  const say = (names: boolean): { en: string; ha: string } => {
    const N = (p: Person) => (names ? ` ${p.name}` : ''), H = (p: Person) => (names ? `, ${p.name}` : '')
    if (up === 0) return { en: `${w.en} ${kid(B, down)}`, ha: own(hKid(B, down)) }
    if (down === 0) return { en: `${w.en} ${old(B, up)}`, ha: own(hOld(B, up)) }
    const sa = la[i], sb = lb[i] /* The brothers or sisters where the two lines part. */
    if (up === 1 && down === 1) { const full = !!sa.mother && sa.mother === sb.mother, half = !!sa.mother && !!sb.mother && !full; return { en: `${w.en} ${sib(B)}${full ? ', from the same mother and father' : half ? ', from the same father' : ''}`, ha: `${own(hSib(B))}${full ? ', uwa ɗaya uba ɗaya' : half ? ', uba ɗaya' : ''}` } }
    if (up === 1) return { en: `the ${kid(B, down - 1)} of ${w.en} ${sib(sb)}${N(sb)}`, ha: `${of(hKid(B, down - 1), own(hSib(sb)))}${H(sb)}` }
    const pa = la[la.length - 2]
    if (down === 1) return up === 2 ? { en: `${w.en} ${by(B, 'uncle', 'aunt', 'uncle or aunt')}, the ${sib(B)} of ${w.en2} ${old(pa, 1)}${N(pa)}`, ha: `${own(uncle(pa, B))}, ${of(hSib(B), w.ha(...hOld(pa, 1)))}${H(pa)}` } : { en: `the ${sib(B)} of ${w.en} ${old(sa, up - 1)}${N(sa)}`, ha: `${of(hSib(B), own(hOld(sa, up - 1)))}${H(sa)}` }
    const nth = (n: number) => (n === 1 ? '' : (['', '', 'second ', 'third ', 'fourth '][n] ?? `${n}th `)) + 'cousin'
    if (down > up) { const c = lb[i - 1 + up]; return { en: `the ${kid(B, down - up)} of ${w.en} ${nth(up - 1)}${N(c)}`, ha: names ? `${of(hKid(B, down - up), c.name)}, ${up === 2 ? of(hKid(c, 1), own(uncle(pa, sb))) : of(hKid(c, up - 1), of(hSib(sb), own(hOld(sa, up - 1))))}` : `${of(hKid(B, down - 1), up === 2 ? own(uncle(pa, sb)) : of(hSib(sb), own(hOld(sa, up - 1))))}` } }
    if (up > down) { const c = la[i - 1 + down]; return { en: `the ${nth(down - 1)} of ${w.en} ${old(c, up - down)}${N(c)}`, ha: `${of(hKid(B, down - 1), of(hSib(sb), own(hOld(sa, up - 1))))}${names ? `, wato ɗan’uwan ${c.name}` : ''}` } }
    return up === 2 ? { en: `${w.en} cousin, the ${kid(B, 1)} of ${w.en2} ${old(pa, 1)}’s ${sib(sb)}${N(sb)}`, ha: `${of(hKid(B, 1), own(uncle(pa, sb)))}${H(sb)}` } : { en: `${w.en} ${nth(up - 1)}: ${w.en2} ${old(sa, up - 1)}${N(sa)} and ${B.sex === 'f' ? 'her' : B.sex === 'm' ? 'his' : 'their'} ${old(sb, down - 1)}${N(sb)} had the same father`, ha: `${of(hKid(B, down - 1), of(hSib(sb), own(hOld(sa, up - 1))))}${H(sb)}` }
  }
  return { ...say(true), plain: say(false), common, la, lb }
}
export const upper = (s: string) => s.replace(/^([’']?)(.)/, (_, q, c) => q + c.toUpperCase())
