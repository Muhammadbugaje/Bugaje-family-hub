import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useMemo } from 'react'
import { fullName, grown, groupBy, indexPeople, MAGAJI, withNames, type Job, type Marriage, type Person, type Study, type Wife } from './family'
import { forgetShots } from './media'
import { LISTS, type Lists } from '../content/lists'
import { deep, swapper } from './live'
import { db } from './supabase'
import type { Canvas } from './canvas'
import type { Letter } from './invite'

export type Lang = 'en' | 'ha'
export type LayoutId = 'door' | 'portrait' | 'chronicle' | 'grove' | 'book' | 'courtyard' | 'listen'
export type SectionId = 'places' | 'story' | 'numbers' | 'timeline' | 'magajis' | 'town' | 'giving' | 'houses' | 'photos' | 'gallery' | 'book' | 'enter'
/** Inside the preview window in Settings the site shows the draft instead of what is published. */
export const PREVIEW = new URLSearchParams(location.search).has('preview')
export interface Chapter { id: string; part: string; en: string; ha: string; page: string; photo: string; src: string[]; p: { en: string; ha: string }[] }
export interface Part { id: string; en: string; ha: string }
export type NumKey = 'children' | 'grandchildren' | 'great'
export type NumMode = 'count' | 'own'
export interface Design {
  layout: LayoutId; hero: LayoutId | 'layout'; sections: SectionId[]; hidden: SectionId[]
  palette: string; accent: string; font: 'system' | 'onest' | 'book'; tree: '2d' | '3d'; wallpaper: string; glass: number; mode: 'auto' | 'light' | 'dark'; motion: 'full' | 'gentle' | 'still'
  shape: 'pill' | 'soft'; feel: 'calm' | 'standard' | 'springy' | 'flat'
  logos: Record<'header' | 'seal' | 'app', string>; uploads: { id: string; name: string; src: string }[]
  title: [string, string]; line: [string, string]
  numbers: Record<NumKey, { mode: NumMode; own: number }>; publicNames: boolean
  /** Everything the family has changed: words by their English original, pictures by their first address, whole lists, and the story. */
  texts: Record<string, [string, string]>; pics: Record<string, string>; lists: Partial<Lists>; story: Chapter[] | null; parts: Part[] | null
  /** The invitation and the new-code message, where the admin has rewritten them. */
  /** How fast pages and the film scroll by themselves, for everyone. 1 is the first pace. */ ride?: number
  /** Computer voices the admin has put away, and the voice each language starts with. */ hushed?: string[]; lead?: Partial<Record<Lang, string>>
  letters?: Partial<Record<'new' | 'again', Partial<Record<Lang, Partial<Letter>>>>>
}
export const LAYOUT_SECTIONS: Record<LayoutId, SectionId[]> = {
  door: ['numbers', 'story', 'gallery', 'town', 'places', 'houses', 'magajis', 'giving', 'photos', 'timeline', 'book', 'enter'],
  portrait: ['giving', 'story', 'gallery', 'numbers', 'photos', 'magajis', 'houses', 'town', 'places', 'timeline', 'book', 'enter'],
  chronicle: ['timeline', 'magajis', 'story', 'gallery', 'numbers', 'photos', 'town', 'places', 'giving', 'houses', 'book', 'enter'],
  grove: ['houses', 'numbers', 'story', 'gallery', 'giving', 'town', 'places', 'photos', 'magajis', 'timeline', 'book', 'enter'],
  book: ['book', 'story', 'gallery', 'giving', 'town', 'places', 'magajis', 'numbers', 'houses', 'photos', 'timeline', 'enter'],
  courtyard: ['numbers', 'story', 'gallery', 'houses', 'photos', 'town', 'places', 'giving', 'magajis', 'timeline', 'book', 'enter'],
  listen: ['story', 'gallery', 'giving', 'town', 'places', 'photos', 'numbers', 'houses', 'magajis', 'timeline', 'book', 'enter'],
}
const num = (own: number): { mode: NumMode; own: number } => ({ mode: 'count', own })
export const DEFAULT: Design = {
  layout: 'door', hero: 'layout', sections: LAYOUT_SECTIONS.door, hidden: [], palette: 'cover', wallpaper: 'doka', glass: 60, mode: 'auto', motion: 'full',
  shape: 'pill', feel: 'standard', logos: { header: 'yours', seal: 'yours', app: 'yours' }, uploads: [],
  title: ['The Bugaje family', 'Iyalan Bugaje'], line: ['The door is open. Come in.', 'Ƙofa a buɗe take. Shigo.'],
  numbers: { children: num(40), grandchildren: num(339), great: num(724) }, publicNames: true,
  accent: '', font: 'system', tree: '3d', texts: {}, pics: {}, lists: {}, story: null, parts: null,
}
/** A design saved before a section existed still gets that section, just before the last one. */
export const whole = (d: Partial<Design> | undefined): Design => { const x = { ...DEFAULT, ...d }; const miss = LAYOUT_SECTIONS.door.filter((k) => !x.sections.includes(k)); return miss.length ? { ...x, sections: [...x.sections.filter((k) => k !== 'enter'), ...miss.filter((k) => k !== 'enter'), 'enter'] } : x }
export type Role = 'member' | 'lead' | 'admin'
export type Access = 'loading' | 'out' | 'pending' | /** Came in with a one-time code and has no password of their own yet. */ 'first' | 'in' | 'offline'
export interface Change { id: string; person?: string; house?: number; kind: 'edit' | 'add' | 'remove'; before?: Partial<Person>; after: Partial<Person>; why: string; by_user: string; by_name: string; by_role: Role; at: string; status: 'waiting' | 'approved' | 'declined' }
export interface LogRow { id: number; at: string; who: string; role: Role; en: string; ha: string }
export interface Gathering { id: string; name: string; date: string; place: string; note: string; time?: string; link?: string; created_by?: string; coming: string[] }
export interface Question { id: string; page: string; en: string; ha: string; more_en: string; more_ha: string; picks: [string, string, string][]; answer?: string; answer_by?: string }
export interface Member { user_id: string; email: string; name: string; note: string; role: Role | 'pending'; house?: number; person_id?: string; person_ok?: boolean; may?: May[]; created_at: string; must_change?: boolean; code_until?: string; seen_at?: string }
/** What the super admin can hand to one account, one at a time. Nobody has any of them to begin with. */
export type May = 'photos' | 'tag' | 'board' | 'gather' | 'answer'
export interface Shot { id: string; path: string; caption: string; event: string; year?: number; w?: number; h?: number; people: string[]; ord: number; by_user?: string; at: string; /** Who stands where, in hundredths of the picture's width and height. */ pins?: Pin[]; /** The picture before it was cropped or turned. */ orig?: string; house?: number; front?: boolean }
export interface Pin { x: number; y: number; p?: string; n?: string }
export interface Know { user_id: string; person: string; state: 'known' | 'hello' | 'later'; who: string; from_person?: string; at: string }
export interface Post { id: string; kind: 'job' | 'work' | 'collab' | 'offer'; title: string; body: string; place?: string; link?: string; until?: string; by_user: string; who: string; person?: string; at: string }
export type LessonKind = 'pick' | 'truth' | 'type' | 'order'
export interface Lesson { id: string; unit: string; kind: LessonKind; en: string; ha: string; options: { en: string; ha: string }[]; answer: number | boolean | string[]; why_en: string; why_ha: string; pic?: string; live: boolean; ord: number }
export interface Learner { user_id: string; who: string; person?: string; xp: number; streak: number; best: number; last_day?: string; done: Record<string, number>; week?: string; week_xp?: number; /** Questions to go over again: key, due day, step. */ mem?: [string, number, number][]; hide?: boolean }
export interface Ask { id: string; person: string; house?: number; name: string; email?: string; phone?: string; note: string; by_user: string; who: string; status: 'waiting' | 'made' | 'declined'; at: string }
export interface Store { house: number; cloud?: string; preset?: string; folder?: string; drive?: string; tested: boolean }
export interface Tournament { id: string; name: string; name_ha: string; about: string; units: string[]; starts: string; ends: string; count: number; secs: number; tries: number; at: string }
export interface Score { tournament: string; user_id: string; who: string; person?: string; house?: number; points: number; right_n: number; tries: number; at: string }
export interface CertDesign { id: string; name: string; canvas: Canvas; main: boolean; at: string }
export interface Certificate { id: string; code: string; user_id?: string; person?: string; name: string; unit: string; title_en: string; title_ha: string; score?: number; design?: string; at: string }
export interface Notice { id: string; en: string; ha: string; body_en: string; body_ha: string; until?: string; house?: number; who: string; by_user?: string; at: string }
export interface Honour { id: string; person: string; kind: 'education' | 'service' | 'religion' | 'business' | 'sport' | 'arts' | 'quiet'; en: string; ha: string; year?: number; live: boolean; who: string; by_user?: string; at: string }
export interface Voice { id: string; kind: 'idea' | 'mistake' | 'photo' | 'memory' | 'outside'; body: string; about?: string; who: string; contact?: string; status: 'new' | 'seen' | 'done'; answer?: string; by_user?: string; at: string }
export interface Front { photo: string; src: string; w?: number; h?: number; en: string; ha: string; ord: number }
export interface FamilyLink { person?: string; house?: number; who: string }
/** A recording: a name said aloud, or a chapter of the story read by a real person. */
export interface Sound { id: string; kind: 'name' | 'story' | 'other'; lang: Lang; person?: string; chapter?: string; title?: string; speaker: string; path: string; pub?: string; secs?: number; marks?: [number, number, number][]; live: boolean; by_user?: string; who: string; at: string }
export interface Reading { chapter: string; lang: Lang; speaker: string; url: string; secs?: number; marks?: [number, number, number][] }
export interface Merge { id: string; keep: string; gone: string; keep_name: string; gone_name: string; undone: boolean; at: string }
export interface Rows { sounds: Sound; marriages: Marriage; studies: Study; jobs: Job; photos: Shot; posts: Post; lessons: Lesson; requests: Ask; tournaments: Tournament; cert_designs: CertDesign; certificates: Certificate; notices: Notice; honours: Honour; voices: Voice; gatherings: Gathering }
export type RowName = keyof Rows
export interface PublicFamily { children: number; grandchildren: number; great: number; later?: number; houses: { n: number; sex?: 'm' | 'f' | null; name: string | null; surname?: string | null; born: number | null; died: number | null; shape: number[] }[] }

type Row = Record<string, unknown>
const clean = <T,>(r: Row) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v ?? undefined])) as T
const toPerson = ({ ord, note_ha, updated_at: _u, ...r }: Row): Person => ({ ...clean<Person>(r), order: ord as number, noteHa: (note_ha as string) ?? undefined, ...(r.id === 'm' && !r.photo ? { photo: MAGAJI.photo } : {}) })
const toRow = ({ order, noteHa, phone: _p, email: _e, share: _s, ...p }: Person): Row => ({ byname: null, sex: null, born: null, died: null, house: null, parent: null, mother: null, note: null, photo: null, place: null, work: null, surname: null, kids_surname: null, spouse: null, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? null])), ord: order, note_ha: noteHa ?? null })
/* One reading of everything this person may see. It carries a number; asking again with that number costs a few bytes if nothing has changed.
   It is kept only for this tab, so that a reload opens at once, and it goes when the tab is closed or the person signs out. */
type Reading4 = Record<'marriages' | 'studies' | 'jobs' | 'photos' | 'knows' | 'posts' | 'lessons' | 'learners' | 'links' | 'people' | 'wives' | 'questions' | 'changes' | 'gatherings' | 'rsvps' | 'activity' | 'site_versions' | 'members' | 'requests' | 'house_stores' | 'tournaments' | 'scores' | 'cert_designs' | 'certificates' | 'notices' | 'honours' | 'voices' | 'sounds' | 'not_same' | 'merges' | 'contacts', Row[]> & { rev: number }
const TAB = 'bugaje.reading'; let last: { uid: string; role: string; r: Reading4 } | null = null
const forget = () => { last = null; try { sessionStorage.removeItem(TAB) } catch { /* not allowed here */ } }
const kept = (uid: string, role: string) => { if (!last) try { last = JSON.parse(sessionStorage.getItem(TAB) ?? 'null') } catch { last = null } if (last && (last.uid !== uid || last.role !== role)) forget(); return last?.r }
async function reading(uid: string): Promise<Reading4 | null> {
  const role = useStore.getState().role ?? ''; const old = kept(uid, role); const { data, error } = await db.rpc('family_all', { since: old?.rev ?? null }); if (error || !data) { console.warn(error); return null }
  const r = data as Reading4; if (!r.people) return old ?? null; last = { uid, role, r }; try { sessionStorage.setItem(TAB, JSON.stringify(last)) } catch { /* too large for this browser; memory will do */ } return r
}

interface State {
  lang: Lang; design: Design; draft: Design; pub?: PublicFamily; voice: { en: string; ha: string }; /** The language the story is told in, when it is not the language of the site. */ tell?: Lang; rate: number; useOwn: boolean; learned: Record<string, number>; heard?: { ch: number; para: number }; themeOwn?: 'light' | 'dark'; /** The visitor has agreed to load Google's map. */ maps?: boolean; /** How this person last looked at the tree and the houses. */ view3?: boolean; house3?: boolean
  access: Access; /** The one-time code ran out before it was used. */ codeOld?: boolean; uid?: string; email?: string; name?: string; role: Role | null; me?: string; house?: number; acting?: { id: string; why: string; until: number }; ready: boolean
  people: Person[]; wives: Wife[]; questions: Question[]; changes: Change[]; log: LogRow[]; gatherings: Gathering[]; versions: { id: number; at: string; design: Design }[]; members: Member[];
  marriages: Marriage[]; studies: Study[]; jobs: Job[]; photos: Shot[]; knows: Know[]; posts: Post[]; lessons: Lesson[]; learners: Learner[]; links: FamilyLink[]; /** The admin has joined this account to `me`. */ meOk?: boolean; may: May[]
  requests: Ask[]; stores: Store[]; tournaments: Tournament[]; scores: Score[]; cert_designs: CertDesign[]; certificates: Certificate[]; notices: Notice[]; honours: Honour[]; voices: Voice[]; sounds: Sound[]; apart: { a: string; b: string }[]; merges: Merge[]; front: Front[]; readings: Reading[]
  /** Searches this person made and kept on this device. */ finds: { name: string; q: string }[]; undo?: { before: Person[]; added: string[] }
  set: (p: Partial<State>) => void; loadPublic: () => Promise<void>; enter: () => Promise<void>; loadFamily: () => Promise<void>; /** Puts one reading of the records on the page. */ lay: (r: Reading4) => void; signOut: () => Promise<void>
  note: (en: string, ha: string) => void; editDraft: (p: Partial<Design>) => void; publish: () => Promise<boolean>; restore: (id: number) => Promise<boolean>
  propose: (c: Pick<Change, 'person' | 'kind' | 'after' | 'why'>) => Promise<boolean>; decide: (id: string, ok: boolean) => Promise<boolean>; answer: (id: string, pick: string, by: string) => Promise<boolean>
  saveStore: (x: Store) => Promise<boolean>; score: (tournament: string, points: number, right_n: number) => Promise<boolean>; setFront: (x: Shot, on: boolean, src?: string) => Promise<boolean>; live: () => () => void; bringBack: (id: string) => Promise<boolean>; bringIn: (edits: Record<string, Partial<Person>>, added: Person[]) => Promise<boolean>; undoImport: () => Promise<boolean>
  patchPerson: (id: string, p: Record<string, unknown>) => Promise<boolean>; movePerson: (id: string, to: string) => Promise<boolean>; saveWife: (w: Wife) => Promise<boolean>; dropWife: (key: string) => Promise<boolean>
  /** Straight onto the record, for those the database allows. */ savePerson: (id: string, p: Partial<Person>) => Promise<boolean>
  putRow: <K extends RowName>(t: K, row: Partial<Rows[K]>) => Promise<string | false>; dropRow: (t: RowName, id: string) => Promise<boolean>; know: (person: string, state: Know['state'] | null) => Promise<boolean>; learnt: (p: Pick<Learner, 'xp' | 'streak' | 'best' | 'last_day' | 'done'> & Partial<Pick<Learner, 'mem' | 'hide'>>) => Promise<boolean>; confirm: (uid: string, person: string | undefined) => Promise<boolean>
  addGathering: (g: Omit<Gathering, 'id' | 'coming'>) => Promise<boolean>; dropGathering: (id: string) => Promise<boolean>; coming: (id: string, yes: boolean) => Promise<boolean>
}
export const ROLE_NAME: Record<Role, [string, string]> = { member: ['Family member', 'Ɗan gida'], lead: ['House lead', 'Shugaban gida'], admin: ['Super admin', 'Babban mai kula'] }
const EMPTY = { uid: undefined, email: undefined, name: undefined, role: null, me: undefined, house: undefined, acting: undefined, ready: false, people: [], wives: [], questions: [], changes: [], log: [], gatherings: [], versions: [], members: [], undo: undefined, marriages: [], studies: [], jobs: [], photos: [], knows: [], posts: [], lessons: [], learners: [], links: [], meOk: undefined, may: [], requests: [], stores: [], tournaments: [], scores: [], cert_designs: [], certificates: [], notices: [], honours: [], voices: [], sounds: [], apart: [], merges: [] }
const done = (r: { error: unknown }) => { if (r.error) console.warn(r.error); return !r.error }

export const useStore = create<State>()(persist((set, get) => ({
  lang: 'en', design: DEFAULT, draft: DEFAULT, voice: { en: '', ha: '' }, rate: 1, useOwn: true, learned: {}, finds: [], front: [], readings: [], access: 'loading', ...EMPTY,
  set: (p) => set(p),
  /* A visitor is answered by the edge of the network, which holds one copy for everyone. Someone who may just have changed something asks the database itself. */
  loadPublic: async () => {
    type Front4 = { design?: Design; family?: PublicFamily; front?: Row[]; voices?: Row[] }; let r: Front4 | null = null
    if (get().access !== 'in' && !import.meta.env.DEV) r = await fetch('/api/front').then((x) => (x.ok && x.headers.get('content-type')?.includes('json') ? (x.json() as Promise<Front4>) : null)).catch(() => null)
    if (!r) r = (await db.rpc('front_all')).data as Front4 | null; if (!r) return
    if (r.voices) set({ readings: r.voices.map((x) => clean<Reading>(x)) }); if (r.front) set({ front: r.front.map((x) => clean<Front>(x)) })
    if (r.design) { const s = get(), design = whole(r.design); const same = JSON.stringify(s.draft) === JSON.stringify(s.design); if (JSON.stringify(design) !== JSON.stringify(s.design)) set({ design, ...(same ? { draft: design } : {}) }) }
    if (r.family) set({ pub: r.family })
  },
  enter: async () => {
    const { data } = await db.auth.getSession(); const u = data.session?.user
    if (!u) { forget(); set({ ...EMPTY, access: 'out' }); return }
    const { data: m, error } = await db.from('members').select('*').eq('user_id', u.id).maybeSingle()
    if (error) { set({ access: 'offline' }); return }
    if (!m) { await db.auth.signOut(); set({ ...EMPTY, access: 'out' }); return }
    if (m.must_change) { set({ ...EMPTY, uid: u.id, email: u.email, name: m.name, codeOld: !m.code_until || new Date(m.code_until) < new Date(), access: 'first' }); return }
    const pending = m.role === 'pending'; void db.rpc('seen').then(() => {})
    set({ uid: u.id, email: u.email, name: m.name, me: m.person_id ?? undefined, meOk: !!m.person_ok, may: m.may ?? [], house: m.house ?? undefined, role: pending ? null : m.role, access: pending ? 'pending' : 'in' })
    if (!pending) { const old = !get().ready && kept(u.id, m.role); if (old) get().lay(old); await get().loadFamily() }
  },
  loadFamily: async () => {
    try {
      const uid = get().uid; const got = await reading(uid!); if (get().uid !== uid) return; if (!got) { if (!get().ready) throw new Error('no answer'); return }
      get().lay(got)
    } catch (e) { console.warn(e); if (!get().ready) set({ access: 'offline' }) }
  },
  lay: (got) => {
      const { marriages, studies, jobs, photos, knows, posts, lessons, learners, links, people, wives, questions, changes, gatherings: g, rsvps: r, activity: log, site_versions: versions, members, requests, house_stores: stores, tournaments, scores, cert_designs, certificates, notices, honours, voices, sounds, not_same: apart, merges, contacts } = got
      const touch = new Map(contacts.map((c) => [c.person as string, { phone: (c.phone as string) ?? undefined, email: (c.email as string) ?? undefined, share: c.share as boolean }]))
      const tidy = <T,>(l: Row[]) => l.map((x) => clean<T>(x))
      set({ marriages: tidy(marriages), studies: tidy(studies), jobs: tidy(jobs), photos: tidy(photos), knows: tidy(knows), posts: tidy<Post>(posts).reverse(), lessons: tidy(lessons), learners: tidy<Learner>(learners).reverse(), links: tidy(links), people: people.map((x) => ({ ...toPerson(x), ...touch.get(x.id as string) })), requests: tidy<Ask>(requests).reverse(), stores: tidy(stores), tournaments: tidy<Tournament>(tournaments).reverse(), scores: tidy(scores), cert_designs: tidy(cert_designs), certificates: tidy<Certificate>(certificates).reverse(), notices: tidy<Notice>(notices).reverse(), honours: tidy<Honour>(honours).reverse(), voices: tidy<Voice>(voices).reverse(), sounds: tidy<Sound>(sounds).reverse(), apart: tidy(apart), merges: tidy<Merge>(merges).reverse(), wives: tidy<Wife>(wives), questions: questions.map((x) => clean<Question>(x)), changes: changes.map((x) => clean<Change>(x)).reverse(), gatherings: g.map((x) => ({ ...(x as unknown as Gathering), coming: r.filter((y) => y.gathering === x.id).map((y) => y.user_id as string) })), log: log as unknown as LogRow[], versions: versions as unknown as State['versions'], members: members.map((x) => clean<Member>(x)), ready: true })
  },
  signOut: async () => { await db.auth.signOut({ scope: 'local' }); forget(); forgetShots(); set({ ...EMPTY, access: 'out' }) },
  note: (en, ha) => { void db.from('activity').insert({ en: en.slice(0, 600), ha: ha.slice(0, 600) }).then((r) => { if (done(r) && get().role === 'admin') void get().loadFamily() }) },
  editDraft: (p) => set((s) => ({ draft: { ...s.draft, ...p } })),
  publish: async () => {
    const s = get(); if (s.acting) return false
    const { data: old } = await db.from('site_design').select('design').eq('id', 1).maybeSingle()
    if (!done(await db.from('site_design').upsert({ id: 1, design: s.draft, updated_at: new Date().toISOString() }))) return false
    if (old) await db.from('site_versions').insert({ design: old.design })
    set({ design: s.draft }); s.note('Published a new look for the site', 'An wallafa sabon tsarin shafi'); await Promise.all([s.loadPublic(), s.loadFamily()]); return true
  },
  restore: async (id) => { const v = get().versions.find((x) => x.id === id); if (!v) return false; set({ draft: { ...DEFAULT, ...v.design } }); return get().publish() },
  propose: async (c) => {
    const s = get(); if (s.acting) return false
    /* undefined would vanish on the way; null tells the database to empty the field */
    const after = Object.fromEntries(Object.entries(c.after).map(([k, v]) => [k, v ?? null]))
    if (!done(await db.from('changes').insert({ kind: c.kind, person: c.person ?? null, after, why: c.why }))) return false
    if (s.role === 'admin') { const { data } = await db.from('changes').select('id').eq('by_user', s.uid!).eq('status', 'waiting').order('at', { ascending: false }).limit(1).single(); if (!data || !done(await db.rpc('decide_change', { cid: data.id, ok: true }))) return false; const n = c.after.name ?? s.people.find((p) => p.id === c.person)?.name ?? ''; s.note(`Changed the record of ${n}`, `An gyara bayanin ${n}`) }
    await Promise.all([s.loadFamily(), s.loadPublic()]); return true
  },
  decide: async (id, ok) => { const s = get(); if (s.acting) return false; const c = s.changes.find((x) => x.id === id); const y = done(await db.rpc('decide_change', { cid: id, ok })); if (y) { const n = c?.after.name ?? c?.before?.name ?? ''; s.note(`${ok ? 'Approved' : 'Declined'} a change: ${n}`, `An ${ok ? 'amince da' : 'ƙi'} gyara: ${n}`) } await Promise.all([s.loadFamily(), s.loadPublic()]); return y },
  answer: async (id, pick, by) => { const s = get(); if (s.acting) return false; const y = done(await db.from('questions').update({ answer: pick, answer_by: by, answered_at: new Date().toISOString() }).eq('id', id)); await s.loadFamily(); return y },
  saveStore: async (x) => { const s = get(); if (s.acting) return false; const y = done(await db.from('house_stores').upsert({ house: x.house, cloud: x.cloud || null, preset: x.preset || null, folder: x.folder || null, drive: x.drive || null, tested: x.tested, updated_at: new Date().toISOString() })); if (y) set({ stores: [...get().stores.filter((z) => z.house !== x.house), x] }); return y },
  score: async (tournament, points, right_n) => { const s = get(); if (s.acting) return false; const has = s.scores.some((x) => x.tournament === tournament && x.user_id === s.uid); const y = done(has ? await db.from('scores').update({ points, right_n }).eq('tournament', tournament).eq('user_id', s.uid!) : await db.from('scores').insert({ tournament, points, right_n })); if (y) { const { data } = await db.from('scores').select('*').eq('tournament', tournament); if (data) set({ scores: [...get().scores.filter((x) => x.tournament !== tournament), ...data.map((x) => clean<Score>(x))] }) } return y },
  setFront: async (x, on, src) => { const s = get(); if (s.acting) return false; const y = done(on ? await db.from('front_photos').upsert({ photo: x.id, src, w: x.w ?? null, h: x.h ?? null, en: x.caption || x.event, ha: '', ord: s.front.length }) : await db.from('front_photos').delete().eq('photo', x.id)); if (y) await s.loadPublic(); return y },
  /* Points, tournament places, hellos and notices from others appear without reloading. */
  live: () => {
    const put = (t: 'learners' | 'scores' | 'knows' | 'notices', k: (x: Row) => string) => (e: { eventType: string; new: Row; old: Row }) => set((s) => { const row = e.eventType === 'DELETE' ? e.old : e.new, l = s[t] as unknown as Row[], rest = l.filter((x) => k(x) !== k(row)); return { [t]: e.eventType === 'DELETE' ? rest : t === 'notices' ? [clean(row), ...rest] : [...rest, clean(row)] } as never })
    const on = (t: string, f: (e: never) => void) => c.on('postgres_changes' as never, { event: '*', schema: 'public', table: t } as never, f as never)
    /* A corrected name or a new child reaches every open screen: the records, the tree, the houses, the counts and the scenes. Many at once are gathered into one reading. */
    let wait = 0, all = 0; const soon = (every: boolean) => { if (every) all = 1; clearTimeout(wait); wait = window.setTimeout(() => { const e = all; all = 0; void get().loadPublic(); if (e) void get().loadFamily() }, 1500) }
    const c = db.channel('family'); on('learners', put('learners', (x) => x.user_id as string) as never); on('scores', put('scores', (x) => `${x.tournament}${x.user_id}`) as never); on('knows', put('knows', (x) => `${x.user_id}${x.person}`) as never); on('notices', put('notices', (x) => x.id as string) as never)
    on('people', ((e: { eventType: string; new: Row; old: Row }) => { if (e.eventType !== 'UPDATE') return soon(true); set((s) => ({ people: s.people.map((p) => (p.id === e.new.id ? { ...p, phone: p.phone, email: p.email, share: p.share, ...toPerson(e.new) } : p)) })); soon(false) }) as never)
    for (const t of ['marriages', 'studies', 'jobs', 'photos', 'honours'] as const) on(t, ((e: { eventType: string; new: Row; old: Row }) => set((s) => { const l = s[t] as unknown as Row[], id = (e.eventType === 'DELETE' ? e.old : e.new).id, rest = l.filter((x) => x.id !== id); return { [t]: e.eventType === 'DELETE' ? rest : l.some((x) => x.id === id) ? l.map((x) => (x.id === id ? clean(e.new) : x)) : t === 'honours' ? [clean(e.new), ...l] : [...l, clean(e.new)] } as never })) as never)
    for (const t of ['wives', 'gatherings', 'rsvps', 'questions']) on(t, () => soon(true)); on('site_design', () => soon(false)); c.subscribe(); return () => { clearTimeout(wait); void db.removeChannel(c) }
  },
  bringBack: async (id) => { const y = done(await db.from('people').update({ removed: false }).eq('id', id)); await Promise.all([get().loadFamily(), get().loadPublic()]); return y },
  bringIn: async (edits, added) => {
    const s = get(); if (s.acting) return false; const before = s.people.filter((p) => edits[p.id])
    if (!done(await db.from('people').upsert([...before.map((p) => toRow({ ...p, ...edits[p.id] })), ...added.map(toRow)].map((r) => ({ added: false, removed: false, ...r }))))) return false
    set({ undo: { before, added: added.map((p) => p.id) } }); const call = [...Object.entries(edits).map(([id, e]) => ({ person: id, ...('phone' in e ? { phone: e.phone ?? null } : {}), ...('email' in e ? { email: e.email ?? null } : {}) })), ...added.filter((p) => p.phone || p.email).map((p) => ({ person: p.id, phone: p.phone ?? null, email: p.email ?? null }))].filter((x) => Object.keys(x).length > 1); if (call.length && !done(await db.rpc('bring_contacts', { rows: call }))) return false
    s.note(`Imported ${before.length + added.length} changes`, `An shigo da gyara ${before.length + added.length}`); await Promise.all([s.loadFamily(), s.loadPublic()]); return true
  },
  undoImport: async () => { const { undo, loadFamily, loadPublic } = get(); if (!undo) return false; if (undo.before.length && !done(await db.from('people').upsert(undo.before.map((p) => ({ added: false, removed: false, ...toRow(p) }))))) return false; if (undo.added.length && !done(await db.from('people').delete().in('id', undo.added))) return false; set({ undo: undefined }); await Promise.all([loadFamily(), loadPublic()]); return true },
  /* The admin may write to a record directly. Everyone else goes through propose(). */
  patchPerson: async (id, p) => { const s = get(); if (s.acting) return false; const { data, error } = await db.from('people').update({ ...p, updated_at: new Date().toISOString() }).eq('id', id).select('id'); const y = !error && !!data?.length; await Promise.all([s.loadFamily(), s.loadPublic()]); return y },
  movePerson: async (id, to) => {
    const s = get(), p = s.people.find((x) => x.id === id), q = s.people.find((x) => x.id === to); if (s.acting || !p || !q || q.gen !== p.gen - 1 || q.gen < 1) return false
    const below = [id]; for (const x of below) below.push(...s.people.filter((k) => k.parent === x).map((k) => k.id))
    if (!done(await db.from('people').update({ parent: to }).eq('id', id)) || !done(await db.from('people').update({ house: q.house ?? null }).in('id', below))) return false
    s.note(`Moved ${p.name} to ${q.name}`, `An mayar da ${p.name} ƙarƙashin ${q.name}`); await Promise.all([s.loadFamily(), s.loadPublic()]); return true
  },
  saveWife: async (w) => { const s = get(); if (s.acting) return false; const y = done(await db.from('wives').upsert({ key: w.key, ord: w.ord ?? 0, name: w.name, kids: w.kids, en: w.en, ha: w.ha, photo: w.photo ?? null, status: w.status ?? null, year_from: w.year_from ?? null, year_to: w.year_to ?? null })); if (y) s.note(`Changed the record of ${w.name}`, `An gyara bayanin ${w.name}`); await s.loadFamily(); return y },
  dropWife: async (key) => { const s = get(); if (s.acting || s.people.some((p) => p.mother === key)) return false; const y = done(await db.from('wives').delete().eq('key', key)); await s.loadFamily(); return y },
  /* These change what is on screen at once and do not fetch the whole family again. */
  savePerson: async (id, p) => {
    const s = get(); if (s.acting) return false; const { order, noteHa, ...rest } = p; const patch: Row = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, v ?? null])); if ('order' in p) patch.ord = order; if ('noteHa' in p) patch.note_ha = noteHa ?? null
    if (!done(await db.rpc('save_person', { pid: id, patch }))) return false
    const { data } = await db.from('people').select('*').eq('id', id).maybeSingle(); const c = (await db.from('contacts').select('phone,email,share').eq('person', id).maybeSingle()).data; if (data) set({ people: get().people.map((x) => (x.id === id ? { ...toPerson(data), ...(c ? clean<Partial<Person>>(c) : {}) } : x)) }); void get().loadPublic(); return true
  },
  putRow: async (t, row) => {
    if (get().acting) return false; const v: Row = Object.fromEntries(Object.entries(row).map(([k, x]) => [k, x ?? null])); const id = v.id as string | undefined; delete v.id
    const { data, error } = await (id ? db.from(t).update(v).eq('id', id) : db.from(t).insert(v)).select('*').maybeSingle(); if (error || !data) { console.warn(error); return false }
    const l = get()[t] as { id: string }[], x = clean<{ id: string }>(data); set({ [t]: id ? l.map((y) => (y.id === id ? x : y)) : ['posts', 'requests', 'tournaments', 'certificates', 'notices', 'honours', 'voices', 'sounds'].includes(t) ? [x, ...l] : [...l, x] } as never); return x.id
  },
  dropRow: async (t, id) => { if (get().acting) return false; const { data, error } = await db.from(t).delete().eq('id', id).select('id'); if (error || !data.length) return false; set({ [t]: (get()[t] as { id: string }[]).filter((x) => x.id !== id) } as never); return true },
  know: async (person, state) => { const s = get(); if (s.acting) return false; const y = done(state ? await db.from('knows').upsert({ user_id: s.uid, person, state }) : await db.from('knows').delete().eq('person', person).eq('user_id', s.uid!)); if (y) { const rest = get().knows.filter((k) => !(k.person === person && k.user_id === s.uid)); set({ knows: state ? [...rest, { user_id: s.uid!, person, state, who: s.name ?? '', at: new Date().toISOString() }] : rest }) } return y },
  learnt: async (p) => { const s = get(); if (s.acting) return false; const { data, error } = await db.from('learners').upsert({ user_id: s.uid, ...p }).select('*').single(); if (error) { console.warn(error); return false } set({ learners: [...get().learners.filter((x) => x.user_id !== s.uid), clean<Learner>(data)].sort((a, b) => b.xp - a.xp) }); return true },
  confirm: async (uid, person) => { const y = done(await db.rpc('confirm_person', { uid, pid: person ?? null })); await get().loadFamily(); return y },
  addGathering: async (g) => { const y = done(await db.from('gatherings').insert(g)); await get().loadFamily(); return y },
  dropGathering: async (id) => { const y = done(await db.from('gatherings').delete().eq('id', id)); await get().loadFamily(); return y },
  coming: async (id, yes) => { const y = done(yes ? await db.from('rsvps').insert({ gathering: id }) : await db.from('rsvps').delete().eq('gathering', id).eq('user_id', get().uid!)); await get().loadFamily(); return y },
/* Only the look and personal settings stay on the device. Family records never do, because phones are shared. */
}), { name: 'bugaje.hub.v2', merge: (p, c) => { const o = (p ?? {}) as Partial<State>; return { ...c, ...o, design: whole(o.design), draft: whole(o.draft) } }, partialize: (s) => ({ lang: s.lang, design: s.design, draft: s.draft, pub: s.pub, voice: s.voice, tell: s.tell, rate: s.rate, useOwn: s.useOwn, learned: s.learned, heard: s.heard, themeOwn: s.themeOwn, maps: s.maps, view3: s.view3, house3: s.house3, finds: s.finds }) as State }))

localStorage.removeItem('bugaje.home.v1')
window.addEventListener('storage', (e) => { if (e.key === 'bugaje.hub.v2') void useStore.persist.rehydrate() })
db.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { forget(); forgetShots(); useStore.setState({ ...EMPTY, access: 'out' }) } })
/* A page left open keeps its numbers right: a child added in one house shows on every open front page within two minutes. */
let fresh = Date.now(); const again = () => { if (!document.hidden && navigator.onLine && Date.now() - fresh > 60000 && !PREVIEW) { fresh = Date.now(); void useStore.getState().loadPublic().catch(() => {}) } }; setInterval(again, 120000); document.addEventListener('visibilitychange', again); addEventListener('online', again)
let seen = Date.now(); document.addEventListener('visibilitychange', () => { const s = useStore.getState(); if (!document.hidden && Date.now() - seen > 60000 && s.access !== 'loading') { seen = Date.now(); void s.enter() } })

export function usePeople() { const people = useStore((s) => s.people), wed = useStore((s) => s.marriages); return useMemo(() => indexPeople(withNames(people.filter((p) => !p.removed), wed)), [people, wed]) }
/** Schooling, work and marriages, gathered under each person. */
export function useLife() { const m = useStore((s) => s.marriages), e = useStore((s) => s.studies), j = useStore((s) => s.jobs); return useMemo(() => ({ wed: groupBy(m), studies: groupBy(e), jobs: groupBy(j) }), [m, e, j]) }
/** The public tree: the right shape, with nobody's name below the forty houses. */
export function usePublicTree() {
  const pub = useStore((s) => s.pub)
  return useMemo(() => { const l: Person[] = [MAGAJI]; pub?.houses.forEach((h, i) => { const p: Person = { id: `h${h.n}`, name: h.name ?? '', given: h.name ?? '', surname: h.surname ?? undefined, sex: h.sex ?? undefined, gen: 1, house: h.n, parent: 'm', page: 0, order: i }; if (h.name) p.name = fullName(p, MAGAJI); l.push(p); h.shape.forEach((n, a) => { l.push({ id: `h${h.n}-${a}`, name: '', gen: 2, house: h.n, parent: `h${h.n}`, page: 0, order: a }); for (let b = 0; b < n; b++) l.push({ id: `h${h.n}-${a}-${b}`, name: '', gen: 3, house: h.n, parent: `h${h.n}-${a}`, page: 0, order: b }) }) }); return indexPeople(l) }, [pub])
}
export function useNumbers(d: Design) {
  const pub = useStore((s) => s.pub); const counted = { children: pub?.children ?? 0, grandchildren: pub?.grandchildren ?? 0, great: pub?.great ?? 0 }
  const shown = {} as Record<NumKey, number>; for (const k of Object.keys(counted) as NumKey[]) shown[k] = d.numbers[k]?.mode === 'own' ? d.numbers[k].own : counted[k]
  return { shown, counted, ready: !!pub }
}
/** The language the story itself is in: that of the voice, if one was chosen, otherwise that of the site. */
export const tongue = (s: { lang: Lang; tell?: Lang }): Lang => s.tell ?? s.lang
export const useTell = () => useStore(tongue)
export function useT(other?: Lang) {
  const own = useStore((s) => s.lang), lang = other ?? own, texts = useDesign().texts, i = lang === 'ha' ? 1 : 0, live = swapper(useStore((s) => s.pub))
  const t = (en: string, ha: string) => { const x = texts[en]?.[i] || (i ? ha : en); return live ? live(x) : x }
  return { lang, t, pick: (p: [string, string]) => t(p[0], p[1]) }
}
export const useDesign = () => useStore((s) => (PREVIEW ? s.draft : s.design))
export const nowDesign = () => { const s = useStore.getState(); return PREVIEW ? s.draft : s.design }
/** Every built-in picture goes through this, so the admin can put another in its place. */
export function usePic() { const pics = useDesign().pics; return (src: string) => pics[src] || src }
export function useList<K extends keyof Lists>(k: K): Lists[K] { const l = (useDesign().lists[k] as Lists[K] | undefined) ?? LISTS[k], live = swapper(useStore((s) => s.pub)); return useMemo(() => (live ? deep(l, live) : l), [l, live]) }
/** Who may change things right now. Seeing the site as someone else is always view-only. */
export function useCan() {
  const role = useStore((s) => s.role), acting = useStore((s) => s.acting)
  const house = useStore((s) => s.house), me = useStore((s) => (s.meOk ? s.me : undefined))
  /** The same rule the database keeps: super admin, that house's lead, the person, or their parent. */
  const edit = (p: Person) => !acting && !!role && (role === 'admin' || (role === 'lead' && p.house === house) || (!!me && p.gen > 0 && (p.id === me || (p.parent === me && !grown(p)))))
  /* Full records belong to a house: the super admin reads all of them, everyone else those of their own. The database gives out no more than this. */
  const at = acting ? acting.id : me, own = useStore((s) => (at ? s.people.find((p) => p.id === at)?.house : undefined)), all = role === 'admin' && !acting
  const sees = (p: Person) => all || p.gen === 0 || (!!p.house && (p.house === own || (role === 'lead' && !acting && p.house === house)))
  const adds = (p: Person) => !acting && p.gen > 0 && p.gen < 6 && (role === 'admin' || (role === 'lead' && p.house === house))
  const mine = useStore((s) => s.may); const may = (w: May) => !acting && !!role && (role === 'admin' || mine.includes(w))
  return { role, acting, edit, sees, adds, all, own, may, me, write: !!role && !acting, approve: !acting && (role === 'lead' || role === 'admin'), admin: !acting && role === 'admin' }
}
