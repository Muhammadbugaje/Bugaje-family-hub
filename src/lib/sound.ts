import { db } from './supabase'
/* Cleans a recording on this device before it is sent: one channel, no rumble, silence cut at both ends, and every voice equally loud. */
export const SR = 32000
export async function decode(b: Blob): Promise<Float32Array> { const c = new OfflineAudioContext(1, 1, SR); const a = await c.decodeAudioData(await b.arrayBuffer()); const o = new OfflineAudioContext(1, a.length, SR), s = o.createBufferSource(), hp = o.createBiquadFilter(); s.buffer = a; hp.type = 'highpass'; hp.frequency.value = 85; s.connect(hp).connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0) }
const F = 320 /* ten milliseconds */
const energy = (x: Float32Array) => { const n = Math.floor(x.length / F), e = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let j = i * F; j < (i + 1) * F; j++) s += x[j] * x[j]; e[i] = Math.sqrt(s / F) } return e }
/** Where speaking stands out from the quiet of the room. */
const gate = (e: Float32Array) => { const s = Float32Array.from(e).sort(), floor = s[Math.floor(s.length * 0.1)] || 0, loud = s[Math.floor(s.length * 0.95)] || 0; return Math.max(0.0015, Math.min(floor * 3.2, loud * 0.28), loud * 0.045) }
const heard = new WeakMap<Float32Array, { e: Float32Array; g: number }>()
/** The stretches where someone is speaking, in samples. Listening once is enough, however many lengths of silence are tried. */
export function spoken(x: Float32Array, gapMs: number, leastMs = 180): [number, number][] { let k = heard.get(x); if (!k) { const e = energy(x); heard.set(x, (k = { e, g: gate(e) })) } const { e, g } = k, out: [number, number][] = []; let a = -1, quiet = 0; for (let i = 0; i <= e.length; i++) { const on = i < e.length && e[i] > g; if (on) { if (a < 0) a = i; quiet = 0 } else if (a >= 0 && (++quiet * 10 >= gapMs || i === e.length)) { const b = i - quiet + 1; if ((b - a) * 10 >= leastMs) out.push([a * F, b * F]); a = -1; quiet = 0 } } return out }
export interface Clean { trim: boolean; quiet: boolean; pauses: boolean }
export const CLEAN: Clean = { trim: true, quiet: true, pauses: false }
export function tidy(x: Float32Array, o: Clean = CLEAN, pad = 0.14): Float32Array {
  const parts = spoken(x, o.pauses ? 900 : 1e9, 60); if (!parts.length) return x; const P = Math.round(pad * SR); let y = x
  if (o.trim) { const cut = (o.pauses ? parts : [[parts[0][0], parts[parts.length - 1][1]] as [number, number]]).map(([a, b]) => x.subarray(Math.max(0, a - P), Math.min(x.length, b + P * 2))); const gap = Math.round(0.4 * SR); y = new Float32Array(cut.reduce((n, c) => n + c.length, 0) + gap * (cut.length - 1)); let at = 0; for (const c of cut) { y.set(c, at); at += c.length + gap } } else y = x.slice()
  const e = energy(y), g = gate(e)
  if (o.quiet) { let k = 1; for (let i = 0; i < e.length; i++) { let near = false; for (let j = Math.max(0, i - 6); j < Math.min(e.length, i + 7); j++) if (e[j] > g) { near = true; break } const to = near ? 1 : 0.28; for (let j = i * F; j < (i + 1) * F; j++) { k += (to - k) * (to > k ? 0.02 : 0.0012); y[j] *= k } } }
  let s = 0, n = 0; for (const v of e) if (v > g) { s += v * v; n++ } const rms = Math.sqrt(s / Math.max(1, n)), gain = Math.min(14, 0.12 / Math.max(rms, 1e-4)); for (let i = 0; i < y.length; i++) { const v = y[i] * gain, a = Math.abs(v); y[i] = a < 0.7 ? v : Math.sign(v) * (0.7 + 0.28 * Math.tanh((a - 0.7) / 0.28)) }
  const f = Math.min(480, y.length >> 2); for (let i = 0; i < f; i++) { y[i] *= i / f; y[y.length - 1 - i] *= i / f } return y
}
/** One recording of many names: cut where the reader paused. */
export const split = (x: Float32Array, gap: number): Float32Array[] => spoken(x, gap, 160).map(([a, b]) => tidy(x.slice(Math.max(0, a - SR * 0.2), Math.min(x.length, b + SR * 0.25))))
export async function mp3(x: Float32Array, step?: (k: number) => void): Promise<Blob> { const { Mp3Encoder } = await import('@breezystack/lamejs'); const en = new Mp3Encoder(1, SR, 64), out: BlobPart[] = [], N = 1152; const buf = new Int16Array(N); let t = performance.now(); for (let i = 0; i < x.length; i += N) { const m = Math.min(N, x.length - i); for (let j = 0; j < m; j++) buf[j] = Math.max(-1, Math.min(1, x[i + j])) * 32767; const d = en.encodeBuffer(m === N ? buf : buf.subarray(0, m)); if (d.length) out.push(new Uint8Array(d)); if (performance.now() - t > 40) { step?.(i / x.length); await new Promise((ok) => setTimeout(ok)); t = performance.now() } } const d = en.flush(); if (d.length) out.push(new Uint8Array(d)); return new Blob(out, { type: 'audio/mpeg' }) }
export async function ready(b: Blob, o: Clean = CLEAN): Promise<{ file: Blob; secs: number; x: Float32Array }> { const y = tidy(await decode(b), o); return { x: y, file: await mp3(y), secs: Math.round((y.length / SR) * 10) / 10 } }
export async function putSound(b: Blob): Promise<string> { const path = `${crypto.randomUUID()}.mp3`; const { error } = await db.storage.from('sounds').upload(path, b, { contentType: 'audio/mpeg', cacheControl: '31536000' }); if (error) throw error; return path }
export const dropSound = (path: string, pub?: string) => { if (path) void db.storage.from('sounds').remove([path]); const n = pub?.split('/object/public/site/')[1]; if (n) void db.storage.from('site').remove([decodeURIComponent(n)]) }
/** A reading for visitors is copied to the open shelf, because the family's own shelf needs an account. */
export async function openSound(path: string, have?: Blob): Promise<string> { let data = have; if (!data) { const r = await db.storage.from('sounds').download(path); if (r.error) throw r.error; data = r.data } const to = `voices/${path}`; const r = await db.storage.from('site').upload(to, data, { contentType: 'audio/mpeg', cacheControl: '31536000', upsert: true }); if (r.error) throw r.error; return db.storage.from('site').getPublicUrl(to).data.publicUrl }
const links = new Map<string, { u: string; at: number }>(); export async function soundUrl(path: string) { const k = links.get(path); if (k && Date.now() - k.at < 3e6) return k.u; const { data, error } = await db.storage.from('sounds').createSignedUrl(path, 3600); if (error) throw error; links.set(path, { u: data.signedUrl, at: Date.now() }); return data.signedUrl }
let one: HTMLAudioElement | undefined
/** Plays one short sound at a time. Resolves when it has ended. */
export async function playOne(src: string | Blob): Promise<void> { one?.pause(); const u = typeof src === 'string' ? (/^(blob|https?|\/)/.test(src) ? src : await soundUrl(src)) : URL.createObjectURL(src); const a = (one = new Audio(u)); await new Promise<void>((ok, no) => { a.onended = () => ok(); a.onpause = () => ok(); a.onerror = () => no(new Error('sound')); a.play().catch(no) }); if (typeof src !== 'string') URL.revokeObjectURL(u) }
export const stopOne = () => one?.pause()
/** Hausa letters, marks and spelling differences are set aside when names are compared. */
export const fold = (s: string) => s.toLowerCase().replace(/[ɓ]/g, 'b').replace(/[ɗ]/g, 'd').replace(/[ƙ]/g, 'k').replace(/[ƴ]/g, 'y').normalize('NFD').replace(/[\u0300-\u036f’'ʼ`´]/g, '')
