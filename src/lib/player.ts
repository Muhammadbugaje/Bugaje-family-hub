import { create } from 'zustand'
import story from '../content/story.json'
import { useStore, type Lang } from './store'
import { getBlob } from './media'

export const STORY = story
export const VOICES: { id: string; lang: Lang; name: string; en: string; ha: string }[] = [
  { id: 'garba', lang: 'ha', name: 'Malam Garba', en: 'Hausa, a man’s voice', ha: 'Hausa, muryar namiji' },
  { id: 'asabe', lang: 'ha', name: 'Malama Asabe', en: 'Hausa, a woman’s voice', ha: 'Hausa, muryar mace' },
  { id: 'alan', lang: 'en', name: 'Alan', en: 'English, a man’s voice', ha: 'Turanci, muryar namiji' },
]
type Marks = Record<string, { d: number; m: [number, number, number][] }>
const cache: Record<string, Marks> = {}
async function marks(v: string): Promise<Marks> {
  if (!cache[v]) cache[v] = await fetch(`/narration/${v}/marks.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  return cache[v]
}
interface P { ch: number; playing: boolean; time: number; dur: number; at: [number, number]; own: boolean; shown: boolean; error: boolean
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
  audio.addEventListener('ended', () => { const p = usePlayer.getState(); if (p.ch < STORY.length - 1) void p.play(p.ch + 1); else p.stop() })
  return audio
}
export const usePlayer = create<P>((set, get) => ({
  ch: 0, playing: false, time: 0, dur: 0, at: [-2, 0], own: false, shown: false, error: false,
  play: async (ch = get().ch, para, sent = 0) => {
    const a = el(), my = ++run, s = useStore.getState(), lang = s.lang, id = STORY[ch].id, voice = s.voice[lang]
    set({ ch, shown: true, error: false, at: [-2, 0], time: 0 })
    const own = s.useOwn ? await getBlob(`voice:${lang}:${id}`) : undefined
    const m = own ? null : (await marks(voice))[id]
    if (my !== run) return
    cur = m ?? null; if (url) URL.revokeObjectURL(url); url = own ? URL.createObjectURL(own) : ''
    a.src = url || `/narration/${voice}/${id}.mp3`; a.playbackRate = s.rate; set({ own: !!own })
    const start = para != null && m ? (m.m.find((x) => x[0] === para && x[1] === sent) ?? m.m.find((x) => x[0] === para))?.[2] ?? 0 : 0
    if (start) a.addEventListener('loadedmetadata', () => { a.currentTime = start }, { once: true })
    try { await a.play() } catch (e) { if (my === run && (e as Error).name !== 'AbortError') set({ playing: false, error: (e as Error).name === 'NotSupportedError' }) }
    if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: STORY[ch][lang], artist: 'Bugaje', artwork: [{ src: '/img/portrait.jpg' }] })
  },
  toggle: () => { const a = el(); if (!a.src) void get().play(); else if (a.paused) void a.play().catch(() => {}); else a.pause() },
  stop: () => { run++; audio?.pause(); audio?.removeAttribute('src'); set({ shown: false, playing: false, at: [-2, 0], time: 0 }) },
  seek: (t) => { const a = el(); if (Number.isFinite(a.duration)) a.currentTime = Math.max(0, Math.min(a.duration - 0.1, t)) },
  next: (d) => { const n = get().ch + d; if (n >= 0 && n < STORY.length) void get().play(n) },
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
