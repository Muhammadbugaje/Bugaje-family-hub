import { useMemo } from 'react'
import { create } from 'zustand'
import { deep, swapper } from './live'
import story from '../content/story.json'
import parts from '../content/parts.json'
import { nowDesign, tongue, useDesign, useStore, type Chapter, type Lang, type Part, type Reading, type Sound } from './store'
import { getBlob } from './media'
import { air } from './around'

/* The story as it was written. The admin may change it, so pages ask for useStory() and never read this directly. */
export const FIRST_STORY = story as Chapter[], FIRST_PARTS = parts as Part[]
export const useStory = () => { const d = useDesign().story ?? FIRST_STORY, live = swapper(useStore((s) => s.pub)); return useMemo(() => (live ? deep(d, live) : d), [d, live]) }
export const useParts = () => useDesign().parts ?? FIRST_PARTS
export const nowStory = () => nowDesign().story ?? FIRST_STORY
const words = (c?: Chapter, l: Lang = 'en') => c?.p.map((x) => x[l].trim()).join('\n') ?? ''
/** The ready-made voice only fits the words it was made from. Small corrections are fine, a rewritten chapter is not. */
export const voiced = (c: Chapter, l: Lang) => { const a = words(c, l), b = words(FIRST_STORY.find((x) => x.id === c.id), l); return a === b || (!!b && Math.abs(a.length - b.length) < b.length * 0.04 && FIRST_STORY.find((x) => x.id === c.id)!.p.length === c.p.length) }
export const VOICES: { id: string; lang: Lang; name: string; en: string; ha: string }[] = [
  { id: 'garba', lang: 'ha', name: 'Malam Garba', en: 'A deep, steady man’s voice', ha: 'Muryar namiji mai zurfi, a natse' },
  { id: 'sani', lang: 'ha', name: 'Malam Sani', en: 'A clear man’s voice', ha: 'Muryar namiji mai haske' },
  { id: 'audu', lang: 'ha', name: 'Malam Audu', en: 'A lively man’s voice, a little quicker', ha: 'Muryar namiji mai kuzari, da ɗan sauri' },
  { id: 'tanko', lang: 'ha', name: 'Malam Tanko', en: 'A higher man’s voice, unhurried', ha: 'Muryar namiji mai ɗan bisa, ba gaggawa' },
  { id: 'asabe', lang: 'ha', name: 'Malama Asabe', en: 'A bright woman’s voice', ha: 'Muryar mace mai haske' },
  { id: 'ladi', lang: 'ha', name: 'Malama Ladi', en: 'A warm woman’s voice that rises and falls', ha: 'Muryar mace mai hawa da sauka' },
  { id: 'talatu', lang: 'ha', name: 'Malama Talatu', en: 'A lively woman’s voice, unhurried', ha: 'Muryar mace mai kuzari, ba gaggawa' },
  { id: 'jummai', lang: 'ha', name: 'Malama Jummai', en: 'A low, calm woman’s voice', ha: 'Muryar mace ƙasa-ƙasa, a natse' },
  { id: 'cora', lang: 'en', name: 'Cora', en: 'A British woman who reads old books', ha: 'Mace ’yar Birtaniya mai karatun tsofaffin littattafai' },
  { id: 'rowan', lang: 'en', name: 'Rowan', en: 'A man from the north of England', ha: 'Namiji daga arewacin Ingila' },
  { id: 'alan', lang: 'en', name: 'Alan', en: 'A deep British man’s voice', ha: 'Namiji ɗan Birtaniya mai zurfin murya' },
  { id: 'john', lang: 'en', name: 'John', en: 'An American man, plain and steady', ha: 'Namiji Ba’amurke, a natse' },
  { id: 'kristin', lang: 'en', name: 'Kristin', en: 'An American woman', ha: 'Mace Ba’amurkiya' }
]
/** The computer voices the admin has left in use. A language is never left without one. */
export const voicesOf = (l: Lang, off: string[] = []) => { const all = VOICES.filter((v) => v.lang === l), on = all.filter((v) => !off.includes(v.id)); return on.length ? on : all.slice(0, 1) }
/** The voice this person hears in a language: their own choice, then the one the family starts with. */
export function voiceIn(l: Lang): string { const s = useStore.getState(), d = nowDesign(), ok = (id?: string) => !!id && (id.startsWith('by:') ? heard(s.readings, s.sounds).some((x) => x.lang === l && `by:${x.speaker}` === id) : voicesOf(l, d.hushed).some((v) => v.id === id)); return ok(s.voice[l]) ? s.voice[l] : ok(d.lead?.[l]) ? d.lead![l]! : voicesOf(l, d.hushed)[0].id }
export const useVoiceIn = (l: Lang) => { useStore((s) => s.voice); useDesign(); useReadings(); return voiceIn(l) }
/** Real people who have read the story, each as a voice to choose. The computer voice fills in chapters they have not read. */
/** Every reading the one who is looking may hear: the open ones, and for the family also those kept from visitors, whose address is a path that has to be asked for. */
const heard = (open: Reading[], all: Sound[]): Reading[] => [...open, ...all.filter((x) => x.kind === 'story' && x.live && !x.pub && x.chapter).map((x) => ({ chapter: x.chapter!, lang: x.lang, speaker: x.speaker, url: x.path, secs: x.secs, marks: x.marks }))]
export const useReadings = () => { const a = useStore((s) => s.readings), b = useStore((s) => s.sounds); return useMemo(() => heard(a, b), [a, b]) }
export const useNarrators = (l: Lang) => { const r = useReadings(); return [...new Set(r.filter((x) => x.lang === l).map((x) => x.speaker))].map((n) => ({ id: `by:${n}`, name: n, n: r.filter((x) => x.lang === l && x.speaker === n).length })) }
const reading = (v: string, l: Lang, ch: string) => (v.startsWith('by:') ? heard(useStore.getState().readings, useStore.getState().sounds).find((x) => x.lang === l && x.chapter === ch && x.speaker === v.slice(3)) : undefined)
type Marks = Record<string, { d: number; m: [number, number, number][] }>
const cache: Record<string, Marks> = {}
async function marks(v: string): Promise<Marks> {
  if (!cache[v]) cache[v] = await fetch(`/narration/${v}/marks.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  return cache[v]
}
interface P { ch: number; playing: boolean; time: number; dur: number; at: [number, number]; own: boolean; shown: boolean; error: boolean; stale: boolean; /** Who decides what comes after a chapter, when a page has its own order. */ after?: (ch: number) => void
  play: (ch?: number, para?: number, sent?: number) => Promise<void>; toggle: () => void; stop: () => void; seek: (t: number) => void; /** Pause without putting the story away. */ hush: () => void; next: (d: number) => void }
/** When to stop by itself: 0 never, -1 after this chapter, otherwise in so many minutes. */
export const useSleep = create<{ pick: number; at: number; set: (n: number) => void }>((set) => ({ pick: 0, at: 0, set: (n) => { set({ pick: n, at: n > 0 ? Date.now() + n * 6e4 : 0 }); if (audio) audio.volume = 1 } }))
let ahead = ''
let audio: HTMLAudioElement | null = null; let cur: Marks[string] | null = null; let run = 0; let url = ''
const el = () => {
  if (audio) return audio
  audio = new Audio(); audio.preload = 'auto'
  audio.addEventListener('timeupdate', () => {
    const z = useSleep.getState(); if (z.at) { const left = (z.at - Date.now()) / 1000; if (left < 8) audio!.volume = Math.max(0, left / 8); if (left <= 0) { audio!.pause(); audio!.volume = 1; z.set(0) } }
    /* The next chapter is fetched while this one is ending, so the story never stops to wait. */
    if (audio!.duration - audio!.currentTime < 45) { const q = usePlayer.getState(), n = nowStory()[q.ch + 1], v0 = voiceIn(tongue(useStore.getState())), v = v0.startsWith('by:') ? '' : v0; const u = n && v ? `/narration/${v}/${n.id}.mp3` : ''; if (u && u !== ahead) { ahead = u; void fetch(u, { priority: 'low' } as RequestInit).catch(() => {}) } }
    const t = audio!.currentTime; let at: [number, number] = [-2, 0]
    if (cur) for (const [i, j, s] of cur.m) { if (s <= t + 0.05) at = [i, j]; else break }
    const p = usePlayer.getState(); if (at[0] !== p.at[0] && at[0] >= 0) useStore.setState({ heard: { ch: p.ch, para: at[0] } }); usePlayer.setState({ time: t, dur: audio!.duration || 0, at: at[0] === p.at[0] && at[1] === p.at[1] ? p.at : at })
  })
  audio.addEventListener('play', () => { usePlayer.setState({ playing: true }); air(true) }); audio.addEventListener('pause', () => { usePlayer.setState({ playing: false }); air(false) })
  audio.addEventListener('ended', () => { const p = usePlayer.getState(), z = useSleep.getState(); if (z.pick === -1) { z.set(0); return } if (p.after) p.after(p.ch); else if (p.ch < nowStory().length - 1) void p.play(p.ch + 1); else p.stop() })
  return audio
}
export const usePlayer = create<P>((set, get) => ({
  ch: 0, playing: false, time: 0, dur: 0, at: [-2, 0], own: false, shown: false, error: false, stale: false,
  play: async (ch = get().ch, para, sent = 0) => {
    const a = el(), my = ++run, s = useStore.getState(), lang = tongue(s), c = nowStory()[ch], pick = voiceIn(lang); if (!c) return; const id = c.id, person = reading(pick, lang, id), voice = pick.startsWith('by:') ? voicesOf(lang, nowDesign().hushed)[0].id : pick
    set({ ch, shown: true, error: false, stale: false, at: [-2, 0], time: 0 })
    const own = s.useOwn ? await getBlob(`voice:${lang}:${id}`) : undefined
    if (!own && !person && !voiced(c, lang)) { if (my === run) { a.pause(); set({ stale: true, playing: false }) } return }
    const m = own ? null : person ? (person.marks?.length ? { d: person.secs ?? 0, m: person.marks } : null) : (await marks(voice))[id]
    if (my !== run) return
    cur = m ?? null; if (url) URL.revokeObjectURL(url); url = own ? URL.createObjectURL(own) : ''
    const far = person && !/^(https?:|\/)/.test(person.url) ? await import('./sound').then((x) => x.soundUrl(person.url)).catch(() => '') : person?.url; if (my !== run) return; a.src = url || far || `/narration/${voice}/${id}.mp3`; a.playbackRate = s.rate; set({ own: !!own })
    const start = para != null && m ? (m.m.find((x) => x[0] === para && x[1] === sent) ?? m.m.find((x) => x[0] === para))?.[2] ?? 0 : 0
    if (start) a.addEventListener('loadedmetadata', () => { a.currentTime = start }, { once: true })
    try { await a.play() } catch (e) { if (my === run && (e as Error).name !== 'AbortError') set({ playing: false, error: (e as Error).name === 'NotSupportedError' }) }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: c[lang], artist: 'Bugaje', artwork: [{ src: nowDesign().pics['/img/portrait.jpg'] || '/img/portrait.jpg' }] })
  },
  toggle: () => { const a = el(); if (!a.src) void get().play(); else if (a.paused) void a.play().catch(() => {}); else a.pause() },
  stop: () => { run++; audio?.pause(); audio?.removeAttribute('src'); set({ shown: false, playing: false, at: [-2, 0], time: 0 }) },
  hush: () => audio?.pause(),
  seek: (t) => { const a = el(); if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration - 0.1, t)) },
  next: (d) => { const n = get().ch + d; if (n >= 0 && n < nowStory().length) void get().play(n) },
}))
/* Changing the language or voice carries on from the same paragraph. */
useStore.subscribe((s, o) => {
  if (audio) audio.playbackRate = s.rate
  /* Choosing the language of the site takes the story with it. */
  if (s.lang !== o.lang && s.tell && s.tell === o.tell) { useStore.setState({ tell: undefined }); return }
  if (tongue(s) !== tongue(o) || s.voice[tongue(s)] !== o.voice[tongue(o)] || s.useOwn !== o.useOwn) {
    const p = usePlayer.getState(); if (p.shown && p.playing) void p.play(p.ch, Math.max(0, p.at[0])); else if (p.shown && s.useOwn !== o.useOwn) p.stop(); else if (p.shown) void p.play(p.ch, Math.max(0, p.at[0]))
  }
})
export const sentences = (t: string) => t.split(/(?<=[.!?:])\s+/).filter(Boolean)
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
