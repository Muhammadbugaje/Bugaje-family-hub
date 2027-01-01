import type { Stop } from '../content/lists'
import type { Chapter, Lang } from '../lib/store'
import { STAY } from '../three/film'
/* The road through the story, measured in screens. At each stop the words of that stop come first. If its chapter is open, the whole chapter
   follows while the picture behind almost stands still, and only after the last line does the road move on. */
const EACH = 1.5
export interface Leg { s: Stop; /** Where it starts. */ at: number; intro: number; read: number; go: number; ch: number; /** Which paragraphs are told here. */ from: number; to: number; /** An earlier stop that tells this chapter. */ back?: number }
export interface Spot { i: number; part: 'intro' | 'read' | 'go'; k: number }

/** Every chapter has a place on the road, also those the family adds later. */
export function allStops(list: Stop[], story: Chapter[]): Stop[] {
  const out = list.filter((s) => !s.off), known = new Set(list.map((s) => s.chapter)); let last = ''
  for (const c of story) { if (!known.has(c.id)) { const i = out.map((s) => s.chapter).lastIndexOf(last), near = out[i] ?? out[0]; if (near) out.splice(i < 0 ? 1 : i + 1, 0, { id: `c-${c.id}`, scene: near.scene === 'book' ? 'school' : near.scene, light: near.light, chapter: c.id, en: c.en, ha: c.ha, more_en: c.p[0]?.en.split(/(?<=[.!?])\s+/)[0] ?? '', more_ha: c.p[0]?.ha.split(/(?<=[.!?])\s+/)[0] ?? '' }) } last = c.id }
  return out
}
export function legs(stops: Stop[], story: Chapter[], lang: Lang, open: (ch: string) => boolean, W: number, H: number): { legs: Leg[]; end: number } {
  const narrow = W <= 860, font = narrow ? 18 : 21, wide = narrow ? W - 40 : Math.min(620, W * 0.44), row = wide / (font * 0.47); const told = new Map<number, number>(), out: Leg[] = []; let at = 0
  stops.forEach((s, i) => {
    const ch = s.chapter ? story.findIndex((c) => c.id === s.chapter) : -1, leg: Leg = { s, at, intro: EACH * STAY, read: 0, go: i === stops.length - 1 ? 0 : EACH * (1 - STAY), ch, from: 0, to: 0 }
    if (ch >= 0) {
      let a = i, b = i; while (stops[a - 1]?.chapter === s.chapter) a--; while (stops[b + 1]?.chapter === s.chapter) b++
      const first = told.get(ch) ?? a; told.set(ch, first)
      if (first !== a) leg.back = first
      else { const n = story[ch].p.length, g = b - a + 1; leg.from = Math.round(((i - a) * n) / g); leg.to = Math.round(((i - a + 1) * n) / g)
        if (open(s.chapter!) && leg.to > leg.from) { leg.intro /= 2; const px = story[ch].p.slice(leg.from, leg.to).reduce((h, p) => h + Math.ceil(p[lang].length / row) * font * 1.62 + font * 1.3, 0); leg.read = Math.max(0.6, (px / H) * 1.3) } }
    }
    out.push(leg); at += leg.intro + leg.read + leg.go
  })
  return { legs: out, end: at }
}
export function spotAt(L: Leg[], u: number): Spot { let i = L.length - 1; while (i > 0 && u < L[i].at) i--; const l = L[i], q = Math.max(0, u - l.at); return q < l.intro || (!l.read && !l.go) ? { i, part: 'intro', k: Math.min(1, q / l.intro) } : q < l.intro + l.read ? { i, part: 'read', k: (q - l.intro) / l.read } : { i, part: 'go', k: l.go ? Math.min(1, (q - l.intro - l.read) / l.go) : 1 } }
export const placeOf = (L: Leg[], s: Spot) => { const l = L[Math.min(s.i, L.length - 1)]; return l.at + (s.part === 'intro' ? s.k * l.intro : s.part === 'read' ? l.intro + s.k * l.read : l.intro + l.read + s.k * l.go) }
/** Where the camera stands, counted in stops. While a chapter is read it only drifts. */
export const sceneAt = (L: Leg[], s: Spot) => s.i + (s.part === 'go' ? STAY + s.k * (1 - STAY) : !L[s.i].read ? s.k * STAY : s.part === 'intro' ? (s.k * STAY) / 2 : STAY / 2 + (s.k * STAY) / 2)
