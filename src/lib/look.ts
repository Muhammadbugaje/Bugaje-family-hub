/* How rich the pictures are. A strong phone or computer on a good connection gets everything; a weak one, or one that asks to save data, gets a lighter scene that still moves well.
   Whoever is looking can choose for themselves, and the scene steps down by itself if it cannot keep up. */
export type Look = 'plain' | 'good' | 'fine'
const KEY = 'bugaje.look'
export const chosen = (): Look | 'auto' => { const v = localStorage.getItem(KEY); return v === 'plain' || v === 'good' || v === 'fine' ? v : 'auto' }
export const choose = (v: Look | 'auto') => { if (v === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); dispatchEvent(new Event('bugaje-look')) }
type Net = { saveData?: boolean; effectiveType?: string; downlink?: number }
const net = () => (navigator as { connection?: Net }).connection
/** A slow or costly connection. */
export const thin = () => { const n = net(); return !!n && (!!n.saveData || /(^|-)[23]g$/.test(n.effectiveType ?? '') || (n.downlink ?? 9) < 1.2) }
export const handheld = () => innerWidth < 760 || matchMedia('(pointer:coarse)').matches
export function best(): Look {
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8, cores = navigator.hardwareConcurrency || 4
  if (thin() || mem <= 2 || cores <= 2) return 'plain'
  return handheld() ? (cores >= 6 && mem >= 6 && devicePixelRatio >= 2 ? 'fine' : 'good') : cores >= 4 && mem >= 4 ? 'fine' : 'good'
}
export const look = (): Look => { const c = chosen(); return c === 'auto' ? best() : c }
