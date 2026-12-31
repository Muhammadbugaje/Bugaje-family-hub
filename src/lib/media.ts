import { db } from './supabase'
/* Every photo and recording a person adds goes through this file, so moving to Cloudinary later means changing only this file.
   Today: a photo is made small and saved with the family record; a recording stays on the device that made it. */
const small = (f: Blob, max: number) => new Promise<HTMLCanvasElement>((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width || max, i.height || max)), c = document.createElement('canvas'); c.width = Math.max(1, (i.width || max) * k); c.height = Math.max(1, (i.height || max) * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c) }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')) }; i.src = u })
export const shrink = async (f: Blob, max: number, type = 'image/jpeg') => (await small(f, max)).toDataURL(type, 0.84)
/** A picture for the public site. The admin's upload goes to the public shelf and its web address comes back. */
export async function putPicture(f: Blob): Promise<string> {
  /* Pictures that may have a see-through background stay WebP or PNG; the rest become JPEG. */
  const clear = f.type === 'image/png' || f.type === 'image/webp', c = await small(f, 2000)
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), clear ? 'image/webp' : 'image/jpeg', 0.84))
  const name = `${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`; const { error } = await db.storage.from('site').upload(name, blob, { contentType: blob.type, cacheControl: '31536000' }); if (error) throw error
  return db.storage.from('site').getPublicUrl(name).data.publicUrl
}
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('bugaje', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open(); return new Promise((ok, no) => { const r = f(db.transaction('b', mode).objectStore('b')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
export const getBlob = (k: string): Promise<Blob | undefined> => tx('readonly', (s) => s.get(k) as IDBRequest<Blob | undefined>).catch(() => undefined)
export const putBlob = (k: string, b: Blob) => tx('readwrite', (s) => s.put(b, k))
export const delBlob = (k: string) => tx('readwrite', (s) => s.delete(k))
export const blobKeys = () => tx('readonly', (s) => s.getAllKeys()).then((a) => a.map(String)).catch(() => [] as string[])
