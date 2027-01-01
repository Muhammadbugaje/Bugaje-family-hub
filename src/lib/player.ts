import { useMemo } from 'react'
import { create } from 'zustand'
import { deep, swapper } from './live'
import story from '../content/story.json'
import parts from '../content/parts.json'
import { nowDesign, useDesign, useStore, type Chapter, type Lang, type Part } from './store'
import { getBlob } from './media'

/* The story as it was written. The admin may change it, so pages ask for useStory() and never read this directly. */
export const FIRST_STORY = story as Chapter[], FIRST_PARTS = parts as Part[]
export const useStory = () => { const d = useDesign().story ?? FIRST_STORY, live = swapper(useStore((s) => s.pub)); return useMemo(() => (live ? deep(d, live) : d), [d, live]) }
export const useParts = () => useDesign().parts ?? FIRST_PARTS
export const nowStory = () => nowDesign().story ?? FIRST_STORY
const words = (c?: Chapter, l: Lang = 'en') => c?.p.map((x) => x[l].trim()).join('\n') ?? ''
/** The ready-made voice only fits the words it was made from. Small corrections are fine, a rewritten chapter is not. */
export const voiced = (c: Chapter, l: Lang) => { const a = words(c, l), b = words(FIRST_STORY.find((x) => x.id === c.id), l); return a === b || (!!b && Math.abs(a.length - b.length) < b.length * 0.04 && FIRST_STORY.find((x) => x.id === c.id)!.p.length === c.p.length) }
export const VOICES: { id: string; lang: Lang; name: string; en: string; ha: string }[] = [
  { id: 'garba', lang: 'ha', name: 'Malam Garba', en: 'Hausa, a man’s voice', ha: 'Hausa, muryar namiji' },
  { id: 'asabe', lang: 'ha', name: 'Malama Asabe', en: 'Hausa, a woman’s voice', ha: 'Hausa, muryar mace' },
  { id: 'alan', lang: 'en', name: 'Alan', en: 'English, a man’s voice', ha: 'Turanci, muryar namiji' },
]
/** Real people who have read the story, each as a voice to choose. The computer voice fills in chapters they have not read. */
export const useNarrators = (l: Lang) => { const r = useStore((s) => s.readings); return [...new Set(r.filter((x) => x.lang === l).map((x) => x.speaker))].map((n) => ({ id: `by:${n}`, name: n, n: r.filter((x) => x.lang === l && x.speaker === n).length })) }
const reading = (v: string, l: Lang, ch: string) => (v.startsWith('by:') ? useStore.getState().readings.find((x) => x.lang === l && x.chapter === ch && x.speaker === v.slice(3)) : undefined)
type Marks = Record<string, { d: number; m: [number, number, number][] }>
const cache: Record<string, Marks> = {}
async function marks(v: string): Promise<Marks> {
  if (!cache[v]) cache[v] = await fetch(`/narration/${v}/marks.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  return cache[v]
}
interface P { ch: number; playing: boolean; time: number; dur: number; at: [number, number]; own: boolean; shown: boolean; error: boolean; stale: boolean; /** Who decides what comes after a chapter, when a page has its own order. */ after?: (ch: number) => void
  play: (ch?: number, para?: number, sent?: number) => Promise<void>; toggle: () => void; stop: () => void; seek: (t: number) => void; next: (d: number) => void }
let audio: HTMLAudioElement | null = null; let cur: Marks[string] | null = null; let run = 0; let url = ''
const el = () => {
  if (audio) return audio
  audio = new Audio(); audio.preload = 'auto'
  audio.addEventListener('timeupdate', () => {
    const t = audio!.currentTime; let at: [number, number] = [-2, 0]
    if (cur) for (const [i, j, s] of cur.m) { if (s <= t + 0.05) at = [i, j]; else break }
    const p = usePlayer.getState(); if (at[0] !== p.at[0] && at[0] >= 0) useStore.setState({ heard: { ch: p.ch, para: at[0] } }); usePlayer.setState({ time: t, dur: audio!.duration || 0, at: at[0] === p.at[0] && at[1] === p.at[1] ? p.at : at })
  })
  audio.addEventListener('play', () => usePlayer.setState({ playing: true })); audio.addEventListener('pause', () => usePlayer.setState({ playing: false }))
  audio.addEventListener('ended', () => { const p = usePlayer.getState(); if (p.after) p.after(p.ch); else if (p.ch < nowStory().length - 1) void p.play(p.ch + 1); else p.stop() })
  return audio
}
export const usePlayer = create<P>((set, get) => ({
  ch: 0, playing: false, time: 0, dur: 0, at: [-2, 0], own: false, shown: false, error: false, stale: false,
  play: async (ch = get().ch, para, sent = 0) => {
    const a = el(), my = ++run, s = useStore.getState(), lang = s.lang, c = nowStory()[ch], pick = s.voice[lang]; if (!c) return; const id = c.id, person = reading(pick, lang, id), voice = VOICES.some((v) => v.id === pick && v.lang === lang) ? pick : VOICES.find((v) => v.lang === lang)!.id
    set({ ch, shown: true, error: false, stale: false, at: [-2, 0], time: 0 })
    const own = s.useOwn ? await getBlob(`voice:${lang}:${id}`) : undefined
    if (!own && !person && !voiced(c, lang)) { if (my === run) { a.pause(); set({ stale: true, playing: false }) } return }
    const m = own || person ? null : (await marks(voice))[id]
    if (my !== run) return
    cur = m ?? null; if (url) URL.revokeObjectURL(url); url = own ? URL.createObjectURL(own) : ''
    a.src = url || person?.url || `/narration/${voice}/${id}.mp3`; a.playbackRate = s.rate; set({ own: !!own })
    const start = para != null && m ? (m.m.find((x) => x[0] === para && x[1] === sent) ?? m.m.find((x) => x[0] === para))?.[2] ?? 0 : 0
    if (start) a.addEventListener('loadedmetadata', () => { a.currentTime = start }, { once: true })
    try { await a.play() } catch (e) { if (my === run && (e as Error).name !== 'AbortError') set({ playing: false, error: (e as Error).name === 'NotSupportedError' }) }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: c[lang], artist: 'Bugaje', artwork: [{ src: nowDesign().pics['/img/portrait.jpg'] || '/img/portrait.jpg' }] })
  },
  toggle: () => { const a = el(); if (!a.src) void get().play(); else if (a.paused) void a.play().catch(() => {}); else a.pause() },
  stop: () => { run++; audio?.pause(); audio?.removeAttribute('src'); set({ shown: false, playing: false, at: [-2, 0], time: 0 }) },
  seek: (t) => { const a = el(); if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration - 0.1, t)) },
  next: (d) => { const n = get().ch + d; if (n >= 0 && n < nowStory().length) void get().play(n) },
}))
/* Changing the language or voice carries on from the same paragraph. */
useStore.subscribe((s, o) => {
  if (audio) audio.playbackRate = s.rate
  if (s.lang !== o.lang || s.voice[s.lang] !== o.voice[o.lang] || s.useOwn !== o.useOwn) {
    const p = usePlayer.getState(); if (p.shown && p.playing) void p.play(p.ch, Math.max(0, p.at[0])); else if (p.shown) p.stop()
  }
})
export const sentences = (t: string) => t.split(/(?<=[.!?:])\s+/).filter(Boolean)
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
