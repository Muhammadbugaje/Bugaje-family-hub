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
/** Without any title, for sorting and matching. */
export const plain = (n: string) => n.replace(TITLE, '')
/** For smaller places. Alhaji and Hajiya always stay, out of respect; other titles go. */
export const short = (n: string) => { const h = n.match(/^(Alhaji|Hajiya) /)?.[0] ?? ''; return h + plain(n.slice(h.length)) }
export const initials = (n: string) => plain(n).replace(/\(.*\)/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w.replace(/^['’]/, '')[0]?.toUpperCase()).join('')

/** How b is related to a, both descending from one person. Plain words, no guessing about sides. */
export function relation(ix: Index, a: string, b: string): { en: string; ha: string; common?: Person; la: Person[]; lb: Person[] } | null {
  if (a === b) return { en: 'This is the same person', ha: 'Mutum ɗaya ne', la: [], lb: [] }
  const la = lineOf(ix, a), lb = lineOf(ix, b); let i = 0
  while (i < la.length && i < lb.length && la[i].id === lb[i].id) i++
  if (!i) return null
  const common = la[i - 1], up = la.length - i, down = lb.length - i, s = ix.by.get(b)?.sex
  const pick = (m: string, f: string, n: string) => (s === 'm' ? m : s === 'f' ? f : n)
  let en: string, ha: string
  const great = (n: number) => 'great-'.repeat(Math.max(0, n))
  if (up === 0) {
    en = down === 1 ? pick('son', 'daughter', 'child') : great(down - 2) + pick('grandson', 'granddaughter', 'grandchild')
    ha = down === 1 ? pick('ɗa', "'ya", "ɗa ko 'ya") : down === 2 ? 'jika' : 'tattaɓa-kunne'
  } else if (down === 0) {
    en = up === 1 ? pick('father', 'mother', 'parent') : great(up - 2) + pick('grandfather', 'grandmother', 'grandparent')
    ha = up === 1 ? pick('uba', 'uwa', 'iyaye') : up === 2 ? 'kaka' : 'kakan kakanni'
  } else if (up === 1 && down === 1) {
    const full = !!la[1]?.mother && la[1]?.mother === lb[1]?.mother
    en = (common.id === 'm' ? (full ? 'full ' : '') : '') + pick('brother', 'sister', 'brother or sister'); ha = pick("ɗan'uwa", "'yar'uwa", "ɗan'uwa ko 'yar'uwa")
  } else if (down === 1) {
    en = great(up - 2) + pick('uncle', 'aunt', 'uncle or aunt'); ha = pick('kawu ko baffa', 'gwaggo ko inna', 'kawu ko gwaggo')
  } else if (up === 1) {
    en = great(down - 2) + pick('nephew', 'niece', 'nephew or niece'); ha = "ɗan'uwa na jini, ɗan ɗan'uwanka"
  } else {
    const deg = Math.min(up, down) - 1, rem = Math.abs(up - down)
    en = `${['', 'first', 'second', 'third', 'fourth'][deg] ?? deg + 'th'} cousin${rem ? `, ${['', 'once', 'twice', 'three times'][rem]} removed` : ''}`
    ha = deg === 1 && !rem ? "'yan uwa, kakanku ɗaya" : "'yan uwa na jini"
  }
  return { en, ha, common, la, lb }
}
