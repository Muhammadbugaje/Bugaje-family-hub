import { flushSync } from 'react-dom'
import { useStore } from '../lib/store'
/* Light and dark spread over the page from the button that was touched, like ink let into water.
   New browsers show the real page in its new colours inside the edge of the ink. Older ones get a flood of the new colour that then clears.
   Either way the choice itself is made at once, and a second touch never has to wait for the first. */
type Mode = 'light' | 'dark'
const N = 180, STEPS = 22
let finish: (() => void) | undefined, want: Mode | undefined
/** What was last asked for, even if the page has not caught up yet. A quick second touch turns that around, not what is still on screen. */
export const flip = (from?: Element | null) => ink((want ?? document.documentElement.dataset.mode) === 'dark' ? 'light' : 'dark', from)
/** The edge of the ink at one moment: a circle that runs ahead in some directions and lags in others. */
function edge(seed: number[], x: number, y: number, far: number, k: number) {
  const wild = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.3
  return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; let w = 0; for (let j = 0; j < 5; j++) w += Math.sin(a * (j * 2 + 2) + seed[j] + k * (1.1 + j * 0.35)) / (1.3 + j * 0.8); const r = far * 1.3 * k * (1 + w * wild * 0.55); return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const })
}
const grow = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }
export function ink(mode: Mode, from?: Element | null) {
  want = mode; finish?.(); finish = undefined
  const put = () => useStore.setState({ themeOwn: want ?? mode }), r = from?.getBoundingClientRect()
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.dataset.motion === 'still' || document.hidden) { put(); want = undefined; return }
  const x = r && r.width ? r.left + r.width / 2 : innerWidth - 40, y = r && r.height ? r.top + r.height / 2 : 40, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), seed = Array.from({ length: 5 }, () => Math.random() * 6.3)
  const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void } }
  if (doc.startViewTransition) {
    const v = doc.startViewTransition(() => flushSync(put)); finish = () => v.skipTransition()
    v.ready.then(() => { document.documentElement.animate({ clipPath: Array.from({ length: STEPS + 1 }, (_, i) => `polygon(${edge(seed, x, y, far, grow(i / STEPS)).map(([a, b]) => `${a.toFixed(1)}px ${b.toFixed(1)}px`).join(',')})`) }, { duration: 820, fill: 'both', pseudoElement: '::view-transition-new(root)' }) }).catch(() => {})
    v.finished.catch(() => {}).then(() => { if (want === mode) want = undefined }); return
  }
  const cv = document.createElement('canvas'); cv.width = innerWidth; cv.height = innerHeight; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:9999;pointer-events:none'; cv.setAttribute('aria-hidden', 'true')
  const g = cv.getContext('2d'); if (!g) return put()
  document.body.append(cv); const root = document.documentElement, was = root.dataset.mode; root.dataset.mode = mode; g.fillStyle = getComputedStyle(root).getPropertyValue('--ground').trim() || (mode === 'dark' ? '#0a0e24' : '#e8ebf3'); root.dataset.mode = was; let raf = 0, done = false; const t0 = performance.now(), flood = 560, clear = 360
  const turn = () => { if (!done) { done = true; put() } }
  finish = () => { cancelAnimationFrame(raf); cv.remove(); turn() }
  const go = (n: number) => { const t = Math.max(0, n - t0)
    if (t < flood) { g.clearRect(0, 0, cv.width, cv.height); const p = edge(seed, x, y, far, grow(t / flood)); g.beginPath(); p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % N]; if (!i) g.moveTo((a + c) / 2, (b + d) / 2); else g.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2) }); g.closePath(); g.fill() }
    else { if (!done) { g.fillRect(0, 0, cv.width, cv.height); turn() } cv.style.opacity = String(Math.max(0, 1 - (t - flood) / clear)); if (t > flood + clear) { cv.remove(); finish = undefined; want = undefined; return } }
    raf = requestAnimationFrame(go) }
  raf = requestAnimationFrame(go)
}
