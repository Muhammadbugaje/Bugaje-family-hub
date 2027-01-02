import { useEffect, useState } from 'react'
import { nowStory as storyAt } from './player'
/* The whole story in one voice, kept on this phone so it can be heard without internet. Only the computer voices, which are open to everyone, are kept this way. */
const NAME = 'bugaje-voice', ready = () => 'caches' in window && !!navigator.serviceWorker?.controller
const list = (v: string) => [`/narration/${v}/marks.json`, ...storyAt().map((c) => `/narration/${v}/${c.id}.mp3`)]
export function useKept(v: string) {
  const [st, setSt] = useState<'no' | 'yes' | 'never'>('no'), [done, setDone] = useState<number | null>(null)
  useEffect(() => { let off = false; if (!ready()) { setSt('never'); return } void caches.open(NAME).then(async (c) => { const n = await Promise.all(list(v).map((u) => c.match(u))); if (!off) setSt(n.every(Boolean) ? 'yes' : 'no') }).catch(() => !off && setSt('never')); return () => { off = true } }, [v])
  return { st, done,
    keep: async () => { const l = list(v), c = await caches.open(NAME); let n = 0; setDone(0); try { void navigator.storage?.persist?.(); for (let i = 0; i < l.length; i += 3) await Promise.all(l.slice(i, i + 3).map(async (u) => { if (!(await c.match(u))) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok || r.status !== 200) throw new Error(u); await c.put(u, r) } n++; setDone(n / l.length) })); setSt('yes'); return true } catch (e) { console.warn(e); return false } finally { setDone(null) } },
    drop: async () => { const c = await caches.open(NAME); await Promise.all(list(v).map((u) => c.delete(u))); setSt('no') } }
}
