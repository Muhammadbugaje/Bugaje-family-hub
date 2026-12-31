export type Sex = 'm' | 'f'
export interface Person {
  id: string; name: string; byname?: string; sex?: Sex; born?: number; died?: number
  gen: number; house?: number; parent?: string; mother?: string; page: number; order: number
  note?: string; noteHa?: string; photo?: string; removed?: boolean; phone?: string; place?: string; work?: string; added?: boolean
  surname?: string; kids_surname?: string; spouse?: string
  /** The name exactly as it is in the records. `name` is what the site shows. */
  given?: string
}
export const MAGAJI: Person = {
  id: 'm', name: 'Alhaji Muhammadu ɗan Giɗaɗo', byname: 'Magajin Bugaje', sex: 'm', born: 1901, died: 1978,
  gen: 0, page: 7, order: 0, photo: '/img/portrait.jpg',
}

export interface Wife { key: string; ord?: number; name: string; kids: number; en: string; ha: string }


/** The generations before and beside the Magaji, joined up from the flat list the admin can edit. */
export interface Kin { id: string; name: string; role?: [string, string]; years?: string; kids?: Kin[]; photo?: string; main?: boolean }
export function kinTree(list: { id: string; up?: string; name: string; en?: string; ha?: string; years?: string; photo?: string; main?: boolean }[]): Kin | null {
  const make = (r: (typeof list)[number], seen: string[]): Kin => { const kids = list.filter((x) => x.up === r.id && !seen.includes(x.id)).map((x) => make(x, [...seen, r.id])); return { id: r.id, name: r.name, role: r.en || r.ha ? [r.en ?? r.ha!, r.ha ?? r.en!] : undefined, years: r.years, photo: r.photo, main: r.main, kids: kids.length ? kids : undefined } }
  const root = list.find((x) => !x.up); return root ? make(root, []) : null
}

/* Full names. The records hold what the book wrote, which is mostly one name. The site adds the rest the way the family itself does:
   the Magaji's children are "Muhammad Bugaje", a son's children carry his first name, a daughter's children carry the family name
   until someone writes their father's. A last name typed by the family always wins. */
const TITLE = /^((Alhaji|Alh\.|Hajiya|Hajia|Malam|Malama|Mallam|Mal\.|Dr\.|Prof\.|Engr\.|Arc\.|Barr\.|Major|ACP|CSP|Capt\.)\s+)+/
export const FAMILY = 'Bugaje'
const parts = (n: string) => { const title = n.match(TITLE)?.[0] ?? ''; const rest = n.slice(title.length); const by = rest.match(/\s*\(.*\)\s*$/)?.[0].trim() ?? ''; return { title, core: rest.replace(/\s*\(.*\)\s*$/, '').trim(), by } }
export const firstName = (n: string) => parts(n).core.split(/\s+/)[0] ?? ''
export function lastName(p: Person, parent?: Person): string {
  if (p.surname) return p.surname
  const { core } = parts(p.given ?? p.name), w = core.split(/\s+/)
  if (p.gen === 0 || w.length > 2 || core.includes(FAMILY)) return ''
  if (parent?.kids_surname) return parent.kids_surname
  if (p.gen === 1) return w.length > 1 ? FAMILY : `Muhammad ${FAMILY}`
  return parent?.sex === 'm' && parent.gen > 0 ? `${firstName(parent.given ?? parent.name)} ${FAMILY}` : FAMILY
}
export const fullName = (p: Person, parent?: Person) => { const { title, core, by } = parts(p.given ?? p.name); return [title.trim(), core, lastName(p, parent), by].filter(Boolean).join(' ') }
/** First and last name only, for small places like doors, lamps and tree labels. */
export const brief = (p: Person) => { const { core } = parts(p.given ?? p.name); const l = parts(p.name).core.split(/\s+/).pop() ?? ''; return !l || core.endsWith(l) ? core : `${core} ${l}` }
/** Works in place of the plain records: same people, each with a first and a last name. */
export const withNames = (list: Person[]): Person[] => { const by = new Map(list.map((p) => [p.id, p])); return list.map((p) => ({ ...p, given: p.name, name: fullName(p, p.parent ? by.get(p.parent) : undefined) })) }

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
export const short = (n: string) => n.replace(/^(Alhaji|Hajiya|Malam|Malama|Mallam|Dr\.|Prof\.|Engr\.|Major|CSP)\s+/g, '').replace(/^(Alhaji|Malam)\s+/, '')
export const initials = (n: string) => short(n).replace(/\(.*\)/, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w.replace(/^['’]/, '')[0]?.toUpperCase()).join('')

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
