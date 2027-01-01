import { ageOf, grown, homeOf, lineOf, type Index, type Job, type Person, type Study } from './family'
import { FIELDS, named, WORK } from '../content/catalog'
/* "Do you know…?" The site looks at how close two relatives are in the tree and at everything they share, and puts the likeliest first.
   It says why each person is suggested. Grown-ups come first; someone under eighteen comes up now and then, with a photo and nothing to reach them by. */
export type Why = { k: 'kin'; n: number } | { k: 'town' | 'state' | 'born' | 'field' | 'subject' | 'school' | 'job' | 'trade' | 'mother'; v: string } | { k: 'likes'; v: string[] } | { k: 'age' } | { k: 'help'; v: 'mentor' | 'learn' | 'collab' }
export interface Match { p: Person; score: number; why: Why[]; kid?: boolean }
type Life = { studies: Map<string, Study[]>; jobs: Map<string, Job[]> }
const low = (s?: string) => (s ?? '').toLowerCase().trim(), state = (s?: string) => low(s?.split(',').pop())
/** A steady shuffle that changes each day, so the same faces are not always on top. */
const today = Math.floor(Date.now() / 864e5); const dice = (s: string) => { let h = today; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (Math.abs(h) % 1000) / 1000 }
export function meet(ix: Index, me: Person, life: Life, skip: Set<string>): Match[] {
  const A = { line: lineOf(ix, me.id).map((x) => x.id), home: homeOf(ix, me)?.place, age: ageOf(me), st: life.studies.get(me.id) ?? [], jb: life.jobs.get(me.id) ?? [], likes: new Set(me.interests) }; const aField = new Set(A.st.map((x) => low(x.field)).filter(Boolean)), aSub = new Set(A.st.map((x) => x.field && named(FIELDS, x.field).g).filter(Boolean)), aSchool = new Set(A.st.map((x) => low(x.school)).filter(Boolean)), aJob = new Set(A.jb.map((x) => x.title)), aTrade = new Set(A.jb.map((x) => named(WORK, x.title).g).filter(Boolean)), top = ix.by.get(A.line[1] ?? '')
  const out: Match[] = []
  for (const p of ix.list) {
    if (p.id === me.id || p.gen === 0 || p.died || skip.has(p.id)) continue; const kid = !grown(p); const l = lineOf(ix, p.id); let i = 0; while (i < l.length && i < A.line.length && l[i].id === A.line[i]) i++
    const up = A.line.length - i, dn = l.length - i; if (up <= 1 && dn <= 1) continue /* parents, children, brothers and sisters are known already */
    const why: Why[] = []; const far = up + dn; let s = Math.max(0, 7 - far) * 1.5; why.push({ k: 'kin', n: far }); const pt = ix.by.get(l[1]?.id ?? ''); if (top?.mother && pt && pt.id !== top.id && pt.mother === top.mother) { s += 2; why.push({ k: 'mother', v: top.mother }) }
    const home = homeOf(ix, p)?.place; if (home && A.home) { if (low(home) === low(A.home)) { s += 6; why.push({ k: 'town', v: home }) } else if (state(home) === state(A.home)) { s += 3; why.push({ k: 'state', v: home.split(',').pop()!.trim() }) } } if (p.birth_place && low(p.birth_place) === low(me.birth_place)) { s += 1.5; why.push({ k: 'born', v: p.birth_place }) }
    const st = life.studies.get(p.id) ?? [], f = st.find((x) => aField.has(low(x.field))); if (f) { s += 6; why.push({ k: 'field', v: f.field! }) } else { const g = st.find((x) => x.field && aSub.has(named(FIELDS, x.field).g)); if (g) { s += 3; why.push({ k: 'subject', v: named(FIELDS, g.field!).g! }) } } const sc = st.find((x) => aSchool.has(low(x.school))); if (sc) { s += 5; why.push({ k: 'school', v: sc.school! }) }
    const jb = life.jobs.get(p.id) ?? [], j = jb.find((x) => aJob.has(x.title)); if (j) { s += 5; why.push({ k: 'job', v: j.title }) } else { const g = jb.find((x) => aTrade.has(named(WORK, x.title).g)); if (g && named(WORK, g.title).g) { s += 2.5; why.push({ k: 'trade', v: named(WORK, g.title).g! }) } }
    const both = (p.interests ?? []).filter((x) => A.likes.has(x)); if (both.length) { s += both.length * 2.2; why.push({ k: 'likes', v: both }) } const age = ageOf(p); if (age !== undefined && A.age !== undefined) { const d = Math.abs(age - A.age); s += Math.max(0, 3 - d * 0.5); if (d <= 3) why.push({ k: 'age' }) }
    if (p.open_to?.includes('mentor') && me.open_to?.includes('learn')) { s += 4; why.push({ k: 'help', v: 'mentor' }) } if (p.open_to?.includes('learn') && me.open_to?.includes('mentor')) { s += 4; why.push({ k: 'help', v: 'learn' }) } if (p.open_to?.includes('collab') && me.open_to?.includes('collab')) { s += 2; why.push({ k: 'help', v: 'collab' }) }
    /* Of someone under eighteen the page gives a face, a name and how they are related, and nothing else. */
    if (p.photo) s += 1; if (kid) { s = Math.max(0, 7 - far) * 1.5 + (p.photo ? 4 : 0); why.length = 1 } out.push({ p, score: s + dice(p.id) * 2.5, why, kid })
  }
  out.sort((a, b) => b.score - a.score); const big = out.filter((x) => !x.kid), young = out.filter((x) => x.kid), all: Match[] = []; while (big.length || young.length) { all.push(...big.splice(0, 3)); if (young.length) all.push(young.shift()!) } return all
}
