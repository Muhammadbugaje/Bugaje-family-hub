import type { Lang } from './store'
import { SR } from './sound'
/* Finds the words inside a person's recording without sending it anywhere. The computer's own reading of the same chapter is the ruler: both voices are turned
   into the shape of their sounds, laid beside each other, and stretched until they agree. From that come three things: which chapter a recording is, how well it fits
   the words, and the moment each sentence begins. */
const N = 1024, HOP = 1280 /* forty milliseconds */, MEL = 24, D = 24, FPS = SR / HOP
const nap = () => new Promise<void>((ok) => setTimeout(ok))
const win = Float32Array.from({ length: N }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (N - 1)))
const bank = (() => { const m = (f: number) => 2595 * Math.log10(1 + f / 700), h = (x: number) => 700 * (Math.pow(10, x / 2595) - 1), a = m(120), b = m(6400), p = Array.from({ length: MEL + 2 }, (_, i) => (h(a + ((b - a) * i) / (MEL + 1)) * N) / SR); return Array.from({ length: MEL }, (_, i) => { const from = Math.floor(p[i]), to = Math.ceil(p[i + 2]), w: number[] = []; for (let k = from; k <= to; k++) w.push(Math.max(0, k < p[i + 1] ? (k - p[i]) / (p[i + 1] - p[i]) : (p[i + 2] - k) / (p[i + 2] - p[i + 1]))); return { from, w } }) })()
const dct = Array.from({ length: 12 }, (_, k) => Float32Array.from({ length: MEL }, (_, i) => Math.cos((Math.PI * (k + 1) * (i + 0.5)) / MEL)))
const flip = new Uint16Array(N); for (let i = 0, j = 0; i < N; i++) { flip[i] = j; let m = N >> 1; while (m && j & m) { j ^= m; m >>= 1 } j |= m }
const cs = Float32Array.from({ length: N / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / N)), sn = Float32Array.from({ length: N / 2 }, (_, i) => -Math.sin((2 * Math.PI * i) / N))
function fft(re: Float32Array, im: Float32Array) { for (let s = 2; s <= N; s <<= 1) { const h = s >> 1, st = N / s; for (let i = 0; i < N; i += s) for (let j = 0; j < h; j++) { const c = cs[j * st], d = sn[j * st], a = i + j, b = a + h, x = re[b] * c - im[b] * d, y = re[b] * d + im[b] * c; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y } } }
/** The shape of the sounds, twenty-five times a second, with the colour of the voice and the microphone taken out. */
export async function shape(x: Float32Array): Promise<Float32Array> {
  const n = Math.max(1, Math.floor((x.length - N) / HOP)), c = new Float32Array(n * 12), out = new Float32Array(n * D), re = new Float32Array(N), im = new Float32Array(N), mel = new Float32Array(MEL); let t = performance.now()
  for (let f = 0; f < n; f++) { for (const half of [0, 1]) { const o = f * HOP + half * (HOP >> 1); if (o + N > x.length) break; for (let i = 0; i < N; i++) { const j = flip[i]; re[i] = ((x[o + j] ?? 0) - 0.95 * (x[o + j - 1] ?? 0)) * win[j]; im[i] = 0 } fft(re, im); for (let m = 0; m < MEL; m++) { const b = bank[m]; let s = 0; for (let k = 0; k < b.w.length; k++) s += b.w[k] * (re[b.from + k] ** 2 + im[b.from + k] ** 2); mel[m] = Math.log(s + 1e-4) } for (let k = 0; k < 12; k++) { let s = 0; for (let m = 0; m < MEL; m++) s += mel[m] * dct[k][m]; c[f * 12 + k] += s / 2 } } if (performance.now() - t > 30) { await nap(); t = performance.now() } }
  for (let k = 0; k < 12; k++) { let a = 0, v = 0; for (let f = 0; f < n; f++) a += c[f * 12 + k]; a /= n; for (let f = 0; f < n; f++) v += (c[f * 12 + k] - a) ** 2; v = Math.sqrt(v / n) || 1; for (let f = 0; f < n; f++) c[f * 12 + k] = (c[f * 12 + k] - a) / v }
  for (let f = 0; f < n; f++) for (let k = 0; k < 12; k++) { out[f * D + k] = c[f * 12 + k] * (1 - k * 0.035); out[f * D + 12 + k] = (c[Math.min(n - 1, f + 2) * 12 + k] - c[Math.max(0, f - 2) * 12 + k]) * 0.55 }
  for (let f = 0; f < n; f++) { let s = 0; for (let k = 0; k < D; k++) s += out[f * D + k] ** 2; s = Math.sqrt(s) || 1; for (let k = 0; k < D; k++) out[f * D + k] /= s } return out
}
/** Stretches b onto a. Gives the average difference, and for each moment of a the moment of b that goes with it. With `open`, b may end before a does. */
export async function lay(a: Float32Array, b: Float32Array, o: { band?: number; open?: boolean; path?: boolean } = {}): Promise<{ cost: number; map?: Float32Array }> {
  const n = a.length / D, m = b.length / D, w = Math.ceil((o.open ? 0.32 : o.band ?? 0.16) * m) + 30, W = w * 2 + 1, back = o.path ? new Uint8Array(n * W) : null; let prev = new Float32Array(W).fill(1e9), cur = new Float32Array(W); let t = performance.now(), pc = 0; const slope = o.open ? 1 : m / n
  for (let i = 0; i < n; i++) { const mid = Math.round(i * slope), sh = i ? mid - pc : 0; pc = mid; cur.fill(1e9)
    for (let q = 0; q < W; q++) { const j = mid - w + q; if (j < 0 || j >= m) continue; let s = 0; const A = i * D, B = j * D; for (let k = 0; k < D; k++) s += a[A + k] * b[B + k]; const d = 1 - s; let best = 1e9, dir = 0; if (i === 0) best = j * 0.06; else { const p = q + sh; const diag = p > 0 && p - 1 < W ? prev[p - 1] + d * 1.6 : 1e9, up = p < W && p >= 0 ? prev[p] + d + 0.1 : 1e9; best = diag; if (up < best) { best = up; dir = 1 } } const left = q > 0 ? cur[q - 1] + d * 0.6 + 0.1 : 1e9; if (left < best) { best = left; dir = 2 } cur[q] = i === 0 ? Math.min(best + d, left) : best; if (back) back[i * W + q] = i === 0 ? 2 : dir }
    const x = prev; prev = cur; cur = x; if (performance.now() - t > 30) { await nap(); t = performance.now() } }
  const mid = Math.round((n - 1) * slope); let q = Math.min(W - 1, Math.max(0, m - 1 - mid + w)); if (o.open) { q = 0; for (let k = 1; k < W; k++) if (prev[k] < prev[q]) q = k } const cost = prev[q] / n; if (!back) return { cost }
  const map = new Float32Array(n); let i = n - 1; for (;;) { const j = Math.round(i * slope) - w + q; map[i] = j; const d = back[i * W + q]; if (d === 2) { if (j <= 0 || q === 0) { if (i === 0) break; i--; q += Math.round((i + 1) * slope) - Math.round(i * slope); continue } q--; continue } if (i === 0) break; const sh = Math.round(i * slope) - Math.round((i - 1) * slope); i--; q += sh - (d === 0 ? 1 : 0); q = Math.max(0, Math.min(W - 1, q)) } return { cost, map }
}
export type Marks = [number, number, number][]
/** The computer's reading of a chapter, or only its beginning. */
const RULER: Record<Lang, string[]> = { ha: ['garba', 'asabe'], en: ['alan'] }
async function open(b: ArrayBuffer) { const c = new OfflineAudioContext(1, 1, SR), a = await c.decodeAudioData(b); return a.getChannelData(0) }
/* The first twenty-four seconds of every chapter, already turned into shapes by tools/heads.py, so that finding a chapter takes one small file. */
let heads: Promise<{ lang: Lang; chapter: string; a: Float32Array }[]> | undefined
const half = (a: Float32Array) => { const n = Math.ceil(a.length / D / 2), o = new Float32Array(n * D); for (let i = 0; i < n; i++) o.set(a.subarray(i * 2 * D, i * 2 * D + D), i * D); return o }
export const headOf = async (x: Float32Array) => half(await shape(x.subarray(0, Math.min(x.length, SR * 24))))
const load = () => (heads ??= fetch('/narration/heads.bin').then(async (r) => { if (!r.ok) throw new Error('heads'); const b = await r.arrayBuffer(), k = new DataView(b).getUint32(0), l = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k))) as [Lang, string, number][]; let at = 4 + k; return l.map(([lang, chapter, n]) => { const a = Float32Array.from(new Int8Array(b, at, n), (v) => v / 127); at += n; return { lang, chapter, a } }) }).catch((e) => { heads = undefined; throw e }))
/** Which chapter this is. `sure` says how far it stands out from the next best, where 0 is a guess. */
export async function which(x: Float32Array, chapters: string[], langs: Lang[], step?: (k: number) => void): Promise<{ chapter: string; lang: Lang; sure: number } | null> {
  const all: { chapter: string; lang: Lang; cost: number }[] = [], list = (await load()).filter((h) => langs.includes(h.lang) && chapters.includes(h.chapter)), me = await headOf(x); let n = 0
  for (const h of list) { all.push({ chapter: h.chapter, lang: h.lang, cost: (await lay(me, h.a, { open: true })).cost }); step?.(++n / list.length); if (!(n % 4)) await nap() } all.sort((p, q) => p.cost - q.cost); if (!all.length) return null; const [p, q] = all; return { chapter: p.chapter, lang: p.lang, sure: q ? Math.max(0, Math.min(1, (q.cost / p.cost - 1) * 8)) : 0.5 }
}
/** The beginning of every sentence, and how well the recording fits the words: 1 is as close as two good readers are to each other. */
export async function words(x: Float32Array, lang: Lang, chapter: string): Promise<{ marks: Marks; fit: number } | null> {
  const v = RULER[lang][0]; try { const [m, f] = await Promise.all([fetch(`/narration/${v}/marks.json`).then((r) => r.json() as Promise<Record<string, { m: Marks }>>), fetch(`/narration/${v}/${chapter}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no ruler'))))]); if (!m[chapter]) return null
    const ref = await open(f), A = await shape(ref), B = await shape(x), { cost, map } = await lay(A, B, { path: true }), end = x.length / SR; let last = 0
    return { marks: m[chapter].m.map(([p, s, at]) => { const i = Math.min(map!.length - 1, Math.round(at * FPS)); last = Math.max(last, Math.min(end, Math.max(0, map![i] / FPS - 0.04))); return [p, s, Math.round(last * 100) / 100] }), fit: Math.max(0, Math.min(1, 1 - (cost - GOOD) / (BAD - GOOD))) } } catch (e) { console.warn(e); return null }
}
/* Measured on the site's own voices: the same chapter read by two different voices, and two different chapters. */
export const GOOD = 0.5, BAD = 0.9
