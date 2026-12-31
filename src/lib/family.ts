export type Sex = 'm' | 'f'
export interface Person {
  id: string; name: string; byname?: string; sex?: Sex; born?: number; died?: number
  gen: number; house?: number; parent?: string; mother?: string; page: number; order: number
  note?: string; noteHa?: string; photo?: string; removed?: boolean; phone?: string; place?: string; work?: string; added?: boolean
}
export const MAGAJI: Person = {
  id: 'm', name: 'Alhaji Muhammadu ɗan Giɗaɗo', byname: 'Magajin Bugaje', sex: 'm', born: 1901, died: 1978,
  gen: 0, page: 7, order: 0, photo: '/img/portrait.jpg',
}

export interface Wife { key: string; name: string; kids: number; en: string; ha: string }

/* Page 20: everyone who held the title of Magajin Bugaje. */
export const MAGAJIS = [
  { n: 1, name: 'Mallam Lali', from: 1909, to: 1913 }, { n: 2, name: 'Mallam Abe', from: 1913, to: 1916 },
  { n: 3, name: 'Muhamman Naganga', from: 1916, to: 1928 }, { n: 4, name: 'Muhammadu ɗan Giɗaɗo', from: 1928, to: 1978, us: true, id: 'm' },
  { n: 5, name: 'Muntari ɗan Muhammadu', from: 1978, to: 1982, us: true, id: 'h13' }, { n: 6, name: 'Ali Kaita ɗan Sarkin Kaita Haruna', from: 1982, to: 2000 },
  { n: 7, name: 'Mainasara ɗan Muhammadu', from: 2000, to: 2016, us: true, id: 'h10' }, { n: 8, name: 'Mannir ɗan Mainasara', from: 2016, to: 0, us: true, id: 'h10-6' },
]
export const SARKIS = [
  { n: 1, name: 'Mal. Ummarun Dunyawa', from: 1803, to: 1842 }, { n: 2, name: 'Abubakar ɗan Ummarun Dunyawa', from: 1842, to: 1889 },
  { n: 3, name: 'Ibrahim, jikan Ummarun Dunyawa', from: 1889, to: 1897 }, { n: 4, name: 'Sada, jikan Ummarun Dunyawa', from: 1897, to: 1909 },
  { n: 5, name: 'Shehu ɗan Abdulkarim ɗan Muhammadu Ara', from: 1909, to: 1926 },
]

/* Page 13 and Appendix II: the generations before and beside the Magaji. */
export interface Kin { id: string; name: string; role?: [string, string]; years?: string; kids?: Kin[]; photo?: string; main?: boolean }
const k = (id: string, name: string, role?: [string, string], kids?: Kin[], more: Partial<Kin> = {}): Kin => ({ id, name, role, kids, ...more })
export const ANCESTORS: Kin = k('ara', 'Malam Muhammadu Ara', ['Scholar, founder of Ƙusa', 'Malami, wanda ya kafa Ƙusa'], [
  k('abdulkarim', 'Abdulkarim', ['1st Magajin Ƙusa', 'Magajin Ƙusa na 1'], [
    k('lado', 'Lado', ['3rd Magajin Ƙusa', 'Magajin Ƙusa na 3'], undefined, { years: '1917–1922' }),
    k('gide', 'Muhammadu Giɗaɗo (Magaji Giɗe)', ['2nd Magajin Ƙusa', 'Magajin Ƙusa na 2'], [
      k('alu', 'Mande (Alu)', ['4th Magajin Ƙusa', 'Magajin Ƙusa na 4'], undefined, { years: '1922–1932' }),
      k('aliyu', 'Aliyu', ['6th Magajin Ƙusa', 'Magajin Ƙusa na 6'], undefined, { years: '1935–1936' }),
      k('m', 'Alhaji Muhammadu', ['4th Magajin Bugaje', 'Magajin Bugaje na 4'], undefined, { years: '1901–1978', photo: '/img/portrait.jpg', main: true }),
      k('banakowa', 'Hajiya Hasana Banakowa'), k('gambo', 'Hajiya Gambo Tandama'), k('kabel', 'Malama Kabel'),
    ]),
    k('shehu', 'Shehu', ['5th Sarkin Sulluɓawa', 'Sarkin Sulluɓawa na 5'], [
      k('wakili', 'Alhaji Ibrahim (Baba Wakili)', ['Wakilin Bugaje', 'Wakilin Bugaje'], undefined, { years: '1917–1977', photo: '/img/wakili.jpg' }),
      k('shatambaya', 'Hajiya Binta (Shatambaya)'), k('hassu', 'Hajiya Hassu'), k('kainta', 'Malam Tukur Kainta'), k('nakarkara', 'Malam Abdullahi Nakarkara'),
      k('tayidadi', 'Malam Abdulkarim (Tayi-daɗi)'), k('fari', 'Alhaji Muhammadu Fari'), k('mau', "Hajiya Ma'u"),
    ], { years: '1909–1926' }),
  ]),
], { years: '1764' })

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
