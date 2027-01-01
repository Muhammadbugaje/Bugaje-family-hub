import { useEffect } from 'react'
import { create } from 'zustand'
import { db } from './supabase'
/* Every photo and recording a person adds goes through this file, so where pictures are kept can be changed here and nowhere else.
   Today: family photographs go to a private shelf that only members can open; a recording stays on the device that made it. */
const small = (f: Blob, max: number) => new Promise<HTMLCanvasElement>((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width || max, i.height || max)), c = document.createElement('canvas'); c.width = Math.max(1, (i.width || max) * k); c.height = Math.max(1, (i.height || max) * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c) }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')) }; i.src = u })
export const shrink = async (f: Blob, max: number, type = 'image/jpeg') => (await small(f, max)).toDataURL(type, 0.84)
/** A picture for the public site. The admin's upload goes to the public shelf and its web address comes back. */
export async function putPicture(f: Blob): Promise<string> {
  const blob = await blobOf(await small(f, 2000), 0.86)
  const name = `${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`; const { error } = await db.storage.from('site').upload(name, blob, { contentType: blob.type, cacheControl: '31536000' }); if (error) throw error
  return db.storage.from('site').getPublicUrl(name).data.publicUrl
}
export async function dropPicture(url: string) { const n = url.split('/object/public/site/')[1]; if (n) await db.storage.from('site').remove([decodeURIComponent(n)]) }
/* Family photographs are private. An address like "family:abc.jpg" is swapped for a link that works for six hours, and many are asked for at once. */
const useShots = create<{ got: Record<string, string> }>(() => ({ got: {} })); const asked = new Set<string>(); let queue: string[] = []
export const forgetShots = () => { asked.clear(); queue = []; useShots.setState({ got: {} }) }
const ask = (p: string) => { if (asked.has(p)) return; asked.add(p); if (!queue.length) setTimeout(() => { const list = queue; queue = []; for (let i = 0; i < list.length; i += 100) { const a = list.slice(i, i + 100); void db.storage.from('family').createSignedUrls(a, 21600).then(({ data }) => { if (!data) { a.forEach((x) => asked.delete(x)); return } useShots.setState((s) => ({ got: { ...s.got, ...Object.fromEntries(data.filter((x) => x.signedUrl).map((x) => [x.path!, x.signedUrl!])) } })) }) } }, 20); queue.push(p) }
const inside = (src: string, tiny?: boolean) => { const p = src.slice(7); return tiny ? p.replace(/\.(jpg|webp)$/, '-s.$1') : p }
const CLOUD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?!f_)/
/** A picture kept in a house's own library is asked for in the right size and as WebP. */
export const outside = (src: string, tiny?: boolean) => src.replace(CLOUD, `$1f_auto,q_auto,c_limit,w_${tiny ? 320 : 1600}/`)
/** The address to show for any picture. `tiny` asks for the small copy, for faces in lists. */
export function useShot(src: string | undefined, tiny = false): string | undefined { const mine = !!src?.startsWith('family:'), p = mine ? inside(src!, tiny) : ''; const got = useShots((s) => (mine ? s.got[p] : undefined)); useEffect(() => { if (mine) ask(p) }, [mine, p]); return mine ? got : src && outside(src, tiny) }
/** For drawings that are not made of page elements, such as the tree. */
export async function shotUrls(list: string[]) { const need = list.map((x) => inside(x, true)); need.forEach(ask); const t0 = Date.now(); while (Date.now() - t0 < 8000 && need.some((p) => !useShots.getState().got[p])) await new Promise((r) => setTimeout(r, 120)); const g = useShots.getState().got; return list.map((_, i) => g[need[i]]) }
/** Swaps every private address inside a drawing or a page for one that opens now. Returns null while some are still on their way. */
export function useOpened(html: string): string { const list = [...new Set([...html.matchAll(/"(family:[^"]+)"/g)].map((m) => m[1]))]; const got = useShots((s) => s.got); useEffect(() => { list.forEach((x) => ask(inside(x))) }, [list.join('|')]); return opened(html, got) }
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
const opened = (html: string, got: Record<string, string>) => html.replace(/"(family:[^"]+)"/g, (_, x: string) => `"${got[inside(x)]?.replace(/&/g, '&amp;') ?? BLANK}"`)
export async function openAll(html: string) { const list = [...new Set([...html.matchAll(/"(family:[^"]+)"/g)].map((m) => inside(m[1])))]; list.forEach(ask); const t0 = Date.now(); while (Date.now() - t0 < 20000 && list.some((p) => !useShots.getState().got[p])) await new Promise((r) => setTimeout(r, 120)); return opened(html, useShots.getState().got) }
/* Everything is saved as WebP, which is about a third smaller at the same quality. A browser that cannot make WebP sends JPEG instead. */
const blobOf = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? (x.type === 'image/webp' ? ok(x) : c.toBlob((y) => (y ? ok(y) : no(new Error('image'))), 'image/jpeg', q)) : no(new Error('image'))), 'image/webp', q))
export interface Kept { path: string; w: number; h: number; house?: number }
/** Puts a photograph on the family's private shelf, as a large and a small copy. */
export async function putFamily(f: Blob): Promise<Kept> {
  const id = crypto.randomUUID(); const [big, low] = await Promise.all([small(f, 1900), small(f, 300)]); const [a, b] = await Promise.all([blobOf(big, 0.86), blobOf(low, 0.8)]); const ext = a.type === 'image/webp' && b.type === 'image/webp' ? 'webp' : 'jpg'; const [x, y] = ext === 'jpg' && a.type !== b.type ? await Promise.all([big, low].map((c) => new Promise<Blob>((ok, no) => c.toBlob((z) => (z ? ok(z) : no(new Error('image'))), 'image/jpeg', 0.84)))) : [a, b]
  for (const [n, z] of [[`${id}.${ext}`, x], [`${id}-s.${ext}`, y]] as const) { const { error } = await db.storage.from('family').upload(n, z, { contentType: z.type, cacheControl: '31536000' }); if (error) throw error }
  return { path: `family:${id}.${ext}`, w: big.width, h: big.height }
}
/** Sends a photograph straight to a house's own Cloudinary library. Only the public names are used; no secret is ever asked for. */
export async function putCloud(f: Blob, s: { house: number; cloud?: string; preset?: string; folder?: string }): Promise<Kept> {
  const c = await small(f, 2400), b = await blobOf(c, 0.88), d = new FormData(); d.append('file', b, 'photo'); d.append('upload_preset', s.preset ?? ''); if (s.folder) d.append('folder', s.folder)
  const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(s.cloud ?? '')}/image/upload`, { method: 'POST', body: d }); const j = (await r.json()) as { secure_url?: string; width?: number; height?: number; error?: { message: string } }; if (!r.ok || !j.secure_url) throw new Error(j.error?.message ?? 'cloud'); return { path: j.secure_url, w: j.width ?? c.width, h: j.height ?? c.height, house: s.house }
}
/** Sends one tiny picture to see whether the library answers. */
export async function tryCloud(s: { house: number; cloud?: string; preset?: string; folder?: string }) { const c = document.createElement('canvas'); c.width = c.height = 8; c.getContext('2d')!.fillRect(0, 0, 8, 8); try { await putCloud(await blobOf(c, 0.8), s); return true } catch (e) { console.warn(e); return false } }
/** A picture that is already somewhere on the internet: a Google Drive sharing link is turned into one that shows. */
export async function fromLink(url: string): Promise<Kept | null> {
  const id = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=|thumbnail\?id=)([\w-]{20,})/)?.[1]; const src = id ? `https://lh3.googleusercontent.com/d/${id}=w1600` : url.trim(); if (!/^https:\/\//.test(src)) return null
  return new Promise((ok) => { const i = new Image(); i.referrerPolicy = 'no-referrer'; const t = setTimeout(() => ok(null), 15000); i.onload = () => { clearTimeout(t); ok({ path: src, w: i.naturalWidth, h: i.naturalHeight }) }; i.onerror = () => { clearTimeout(t); ok(null) }; i.src = src })
}
/** Reads the picture behind any of our addresses, so it can be edited. */
export async function readShot(src: string): Promise<Blob> { const u = src.startsWith('family:') ? (await db.storage.from('family').createSignedUrl(inside(src), 600)).data?.signedUrl : outside(src); const r = await fetch(u ?? ''); if (!r.ok) throw new Error('picture'); return r.blob() }
export const dropFamily = (path: string) => { if (path.startsWith('family:')) void db.storage.from('family').remove([inside(path), inside(path, true)]) }
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('bugaje', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open(); return new Promise((ok, no) => { const r = f(db.transaction('b', mode).objectStore('b')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
export const getBlob = (k: string): Promise<Blob | undefined> => tx('readonly', (s) => s.get(k) as IDBRequest<Blob | undefined>).catch(() => undefined)
export const putBlob = (k: string, b: Blob) => tx('readwrite', (s) => s.put(b, k))
export const delBlob = (k: string) => tx('readwrite', (s) => s.delete(k))
export const blobKeys = () => tx('readonly', (s) => s.getAllKeys()).then((a) => a.map(String)).catch(() => [] as string[])
