/* Every photo and recording a person adds goes through this file, so moving to Cloudinary later means changing only this file.
   Today: a photo is made small and saved with the family record; a recording stays on the device that made it. */
export const shrink = (f: Blob, max: number, type = 'image/jpeg') => new Promise<string>((ok, no) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { const k = Math.min(1, max / Math.max(i.width || max, i.height || max)), c = document.createElement('canvas'); c.width = Math.max(1, (i.width || max) * k); c.height = Math.max(1, (i.height || max) * k); c.getContext('2d')!.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL(type, 0.84)) }; i.onerror = () => { URL.revokeObjectURL(u); no(new Error('image')) }; i.src = u })
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('bugaje', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open(); return new Promise((ok, no) => { const r = f(db.transaction('b', mode).objectStore('b')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
}
export const getBlob = (k: string): Promise<Blob | undefined> => tx('readonly', (s) => s.get(k) as IDBRequest<Blob | undefined>).catch(() => undefined)
export const putBlob = (k: string, b: Blob) => tx('readwrite', (s) => s.put(b, k))
export const delBlob = (k: string) => tx('readwrite', (s) => s.delete(k))
export const blobKeys = () => tx('readonly', (s) => s.getAllKeys()).then((a) => a.map(String)).catch(() => [] as string[])
