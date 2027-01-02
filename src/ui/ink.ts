import { flushSync } from 'react-dom'
import { useStore } from '../lib/store'
/* Light and dark spread over the page from the button that was touched, like ink let into water.
   Nothing is ever covered. Outside the edge of the ink the page keeps its old colours, inside it the same page already has the new ones, so each thing turns as the ink reaches it.
   New browsers keep a picture of the old page for this themselves. For the others a copy of the old page is laid on top, and the ink eats it away.
   Either way the choice itself is made at once, and a second touch never has to wait for the first. */
type Mode = 'light' | 'dark'
const N = 200, STEPS = 30, MS = 1150, TAU = Math.PI * 2
let finish: (() => void) | undefined, want: Mode | undefined
/** What was last asked for, even if the page has not caught up yet. A quick second touch turns that around, not what is still on screen. */
export const flip = (from?: Element | null) => ink((want ?? document.documentElement.dataset.mode) === 'dark' ? 'light' : 'dark', from)
const clamp = (t: number) => Math.max(0, Math.min(1, t)), grow = (t: number) => { const k = clamp(t); return k < 0.5 ? 1.9 * k * k + 0.05 * k : 1 - Math.pow(1 - k, 2) * 2 + 0.0 }
interface Shape { x: number; y: number; far: number; seed: number[]; drops: { a: number; d: number; r: number }[] }
/** The edge of the ink at one moment: it runs ahead in fingers, lags in bays, and small drops go before it. */
function shape({ x, y, far, seed, drops }: Shape, t: number) {
  const k = Math.max(0, grow(t)), R = far * 1.34 * k, wild = Math.min(1, R / 90) * (1 - 0.35 * k)
  const reach = (a: number) => { let w = 0; for (let j = 0; j < 5; j++) w += Math.sin(a * (j * 2 + 2) + seed[j] + k * (1.1 + j * 0.3)) / (1.5 + j * 0.8); const f = Math.sin(a * 9 + seed[1] * 3 + Math.sin(a * 4 + seed[2]) * 1.5 + k * 1.2), g = Math.sin(a * 19 + seed[3] * 5 - k * 2); return Math.max(0, R + wild * (w * 0.11 * Math.min(R, 620) + (0.5 + 0.5 * f) ** 2 * 20 + g * 3.4)) }
  const ring = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU, r = reach(a); return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const })
  const spots = drops.map(({ a, d, r }) => { const at = R * (1.04 + d * 0.2) + 14 * wild, q = k > 0.97 ? 0 : r * Math.min(1, R / 130) * (0.55 + 0.45 * Math.sin(t * 9 + a * 7)); return [x + Math.cos(a) * at, y + Math.sin(a) * at, Math.max(0.01, q)] as const })
  return { ring, spots }
}
const f1 = (n: number) => n.toFixed(1), path = (s: ReturnType<typeof shape>) => `M${s.ring.map(([a, b]) => `${f1(a)} ${f1(b)}`).join('L')}Z${s.spots.map(([a, b, r]) => `M${f1(a - r)} ${f1(b)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(r * 2)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-r * 2)} 0Z`).join('')}`
/** The wet rim: a soft shadow and a thread of light that follow the edge. */
function rim(mode: Mode) {
  const c = document.createElement('canvas'), r = Math.min(devicePixelRatio, 1.5); c.width = innerWidth * r; c.height = innerHeight * r; c.className = 'inkrim'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); document.body.append(c)
  return { free: () => c.remove(), draw: (s: ReturnType<typeof shape>, t: number) => { if (!g) return; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); const fade = Math.min(1, t * 8) * clamp((1 - t) * 5), P = new Path2D(path(s)); g.lineJoin = 'round'; for (const [w, a] of [[46, 0.022], [38, 0.026], [30, 0.032], [23, 0.04], [17, 0.05], [12, 0.065], [7, 0.085], [3, 0.11]]) { g.lineWidth = w; g.strokeStyle = mode === 'dark' ? `rgba(8,12,40,${a * fade})` : `rgba(60,84,160,${a * 0.75 * fade})`; g.stroke(P) } g.lineWidth = 1.4; g.strokeStyle = mode === 'dark' ? `rgba(150,176,255,${0.5 * fade})` : `rgba(255,255,255,${0.95 * fade})`; g.stroke(P) } }
}
/* ---- The old page, copied. It lives in a closed tree of its own, with its own copy of the styles, so the new colours cannot reach it. ---- */
let sheet = ''
const styles = () => (sheet ||= [...document.styleSheets].map((s) => { try { return [...s.cssRules].filter((r) => !r.cssText.startsWith('@font-face') && !r.cssText.includes('view-transition')).map((r) => r.cssText).join('\n') } catch { return '' } }).join('\n').replace(/:root\b/g, '.v-html').replace(/(^|[\s,{}>])html(?=[\s,{.:[])/gm, '$1.v-html').replace(/(^|[\s,{}>])body(?=[\s,{.:[])/gm, '$1.v-body'))
function copy(): HTMLElement {
  const root = document.documentElement, host = document.createElement('div'), sh = host.attachShadow({ mode: 'open' }), css = document.createElement('style'), h = document.createElement('div'), b = document.createElement('div'); host.setAttribute('aria-hidden', 'true'); host.setAttribute('inert', ''); host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;contain:strict'
  for (const a of root.attributes) if (a.name !== 'class' && a.name !== 'lang') h.setAttribute(a.name, a.value); h.className = `v-html ${root.className}`; b.className = `v-body ${document.body.className}`; b.style.cssText = `${document.body.style.cssText};min-height:100%;position:relative`; css.textContent = `${styles()}\n*,*::before,*::after{animation:none!important;transition:none!important}.v-html{position:absolute!important;inset:0;overflow:hidden!important;transform:translateZ(0);scroll-behavior:auto!important}`
  const mine = [...document.body.children].filter((x) => !/SCRIPT|STYLE/.test(x.tagName) && !x.classList.contains('inkrim')); const moving = new Set<Element>(document.getAnimations?.().map((a) => (a.effect as KeyframeEffect | null)?.target).filter((x): x is Element => !!x) ?? []), top = scrollY, pinned: HTMLElement[] = []; const inner: [HTMLElement, number, number][] = []
  for (const x of mine) { const y = x.cloneNode(true) as HTMLElement; const A = [x, ...x.querySelectorAll('*')], B = [y, ...y.querySelectorAll('*')] as HTMLElement[]
    A.forEach((p, i) => { const q = B[i]; if (!q) return
      if (p instanceof HTMLCanvasElement) { const o = q as HTMLCanvasElement; try { o.width = p.width; o.height = p.height; if (p.width) o.getContext('2d')?.drawImage(p, 0, 0) } catch { /* the place stays empty */ } }
      else if (p instanceof HTMLInputElement) { (q as HTMLInputElement).value = p.value; (q as HTMLInputElement).checked = p.checked } else if (p instanceof HTMLTextAreaElement || p instanceof HTMLSelectElement) (q as HTMLTextAreaElement).value = p.value
      else if (p instanceof HTMLVideoElement || p instanceof HTMLAudioElement || p instanceof HTMLIFrameElement) { q.removeAttribute('autoplay'); q.removeAttribute('src') } else if (p instanceof HTMLImageElement) q.setAttribute('loading', 'eager')
      if (p.scrollTop || p.scrollLeft) inner.push([q, p.scrollTop, p.scrollLeft]); if (moving.has(p)) { const c = getComputedStyle(p); for (const k of ['transform', 'translate', 'scale', 'rotate', 'opacity'] as const) q.style[k] = c[k] } if (p instanceof HTMLElement && p.offsetParent === null && getComputedStyle(p).position === 'fixed') pinned.push(q) })
    b.append(y) }
  h.append(b); sh.append(css, h); document.body.append(host); h.scrollTop = top; for (const [q, a, l] of inner) { q.scrollTop = a; q.scrollLeft = l } /* What was fixed to the glass now moves with the copy, so it is put back by as much. */ for (const q of pinned) q.style.marginTop = `calc(${getComputedStyle(q).marginTop} + ${h.scrollTop}px)`
  return host
}
export function ink(mode: Mode, from?: Element | null) {
  want = mode; finish?.(); finish = undefined; const root = document.documentElement
  const put = () => useStore.setState({ themeOwn: want ?? mode }), r = from?.getBoundingClientRect()
  if (matchMedia('(prefers-reduced-motion:reduce)').matches || root.dataset.motion === 'still' || document.hidden) { put(); want = undefined; return }
  const x = r && r.width ? r.left + r.width / 2 : innerWidth - 40, y = r && r.height ? r.top + r.height / 2 : 40, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); const S: Shape = { x, y, far, seed: Array.from({ length: 5 }, () => Math.random() * 6.3), drops: Array.from({ length: 11 }, () => ({ a: Math.random() * TAU, d: Math.random(), r: 2.5 + Math.random() * 9 })) }
  const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void } }; let raf = 0
  /* Colours change at once under the ink. Left to fade by themselves they would trail behind its edge. */
  root.classList.add('inking'); const wet = rim(mode); let over = false; const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); wet.free(); root.classList.remove('inking'); if (want === mode) want = undefined }
  const run = (each: (s: ReturnType<typeof shape>, t: number) => void, done: () => void) => { let t0 = 0; const go = (n: number) => { t0 ||= n; const t = (n - t0) / MS; if (t >= 1) { each(shape(S, 1), 1); done(); return } const s = shape(S, t); each(s, t); wet.draw(s, t); raf = requestAnimationFrame(go) }; raf = requestAnimationFrame(go) }
  if (doc.startViewTransition) {
    const v = doc.startViewTransition(() => flushSync(put)); finish = () => { v.skipTransition(); end() }
    v.ready.then(() => { root.animate({ clipPath: Array.from({ length: STEPS + 1 }, (_, i) => `path("${path(shape(S, i / STEPS))}")`) }, { duration: MS, fill: 'both', pseudoElement: '::view-transition-new(root)' }); run(() => {}, () => {}) }).catch(() => {})
    v.finished.catch(() => {}).then(end); return
  }
  /* One frame is given to the moving pictures, so that what they show can be copied. */
  raf = requestAnimationFrame(() => { let old: HTMLElement; try { old = copy() } catch { put(); end(); return }
    const stop = () => { old.remove(); end(); finish = undefined }; finish = stop; flushSync(put); const box = `M0 0H${innerWidth}V${innerHeight}H0Z`; run((s) => { const c = `path(evenodd,"${box}${path(s)}")`; old.style.clipPath = c; old.style.setProperty('-webkit-clip-path', c) }, stop) })
  finish = () => { cancelAnimationFrame(raf); put(); end() }
}
