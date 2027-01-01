/* Where things come from. Whatever was last pressed is remembered, so a page or a card can grow out of it and be drawn back into it. */
export interface Box { x: number; y: number; w: number; h: number; r: number }
let el: Element | null = null, at = 0, last: Box | undefined
const boxOf = (e: Element): Box | undefined => { const b = e.getBoundingClientRect(); if (!b.width || !b.height) return; const r = parseFloat(getComputedStyle(e).borderTopLeftRadius) || 14; return { x: b.left, y: b.top, w: b.width, h: b.height, r: Math.min(r, b.height / 2, b.width / 2) } }
const SEL = 'button,a,[role=button],[role=option],summary,label.b', still = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.dataset.motion === 'still'
const mark = (e: Element | null) => { if (!e) return; const b = boxOf(e); if (b) { el = e; at = performance.now(); last = b } }
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const t = (e.target as Element).closest?.(SEL); if (!t) return; mark(t)
    /* Light gathers under the finger and runs out through the glass. */
    if (t instanceof HTMLElement && !still()) { const b = t.getBoundingClientRect(); t.style.setProperty('--px', `${e.clientX - b.left}px`); t.style.setProperty('--py', `${e.clientY - b.top}px`); t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 620) }
  }, { capture: true, passive: true })
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') mark((e.target as Element).closest?.(SEL) ?? null) }, { capture: true })
}
/** The thing that was pressed a moment ago, if anything was. */
export const pressed = (): { el: Element; box: Box } | undefined => (el && last && performance.now() - at < 1600 ? { el, box: last } : undefined)
/** Where it is now. The page may have moved, or it may be gone, and then the place it was in has to do. */
export const placeNow = (p?: { el: Element; box: Box }): Box | undefined => { if (!p) return; if (p.el.isConnected) { const b = boxOf(p.el); if (b && b.y + b.h > -40 && b.y < innerHeight + 40) return b } else if (p.box.y > -40 && p.box.y < innerHeight) return p.box; return }
const cl = (x: number) => Math.max(0, Math.min(1, x)), mix = (a: number, b: number, k: number) => a + (b - a) * k
/* A drop of water let go: quick to start, a little too far, then at rest. */
const drop = (t: number, over = 1) => { const k = cl(t); return 1 - Math.exp(-6.2 * k) * (Math.cos(5.4 * k) + 0.55 * Math.sin(5.4 * k)) * (1 - k * 0.35) * (k < 1 ? 1 : 0) * over }
const draw = (t: number) => { const k = cl(t); return k * k * (3 - 2 * k) }
const N = 26
/** A card opening out of a button. The long side runs ahead of the short one, as liquid does. */
export function pour(box: HTMLElement, from: Box, open: boolean, rest = '') {
  const R = box.getBoundingClientRect(), W = box.offsetWidth, H = box.offsetHeight, m = new DOMMatrix(getComputedStyle(box).transform), left = R.left - m.e, top = R.top - m.f, rad = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 28
  const dx = from.x + from.w / 2 - (left + W / 2), dy = from.y + from.h / 2 - (top + H / 2), bw = Math.min(from.w, W), bh = Math.min(from.h, H)
  const one = (kx: number, ky: number, km: number) => { const w = mix(bw, W, kx), h = mix(bh, H, ky), pad = km > 0.995 && kx > 0.995 ? 70 : 0; return { transform: `translate(${mix(dx, 0, km).toFixed(2)}px,${mix(dy, 0, km).toFixed(2)}px)`, clipPath: `inset(${((H - h) / 2 - pad).toFixed(2)}px ${((W - w) / 2 - pad).toFixed(2)}px round ${mix(Math.min(from.r, bh / 2), rad, cl(ky)).toFixed(1)}px)` } }
  const K = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; if (open) return one(drop(t * 1.1), drop(t * 1.1 - 0.06), drop(t * 1.2)); const u = draw(t); return one(1 - draw(t * 1.02), 1 - draw(t * 1.25), 1 - Math.pow(u, 1.25)) })
  if (open) K[N] = { transform: rest || 'none', clipPath: 'inset(-70px round 30px)' }; else if (m.f) K[0].transform = `translate(${m.e}px,${m.f}px)`
  const a = box.animate(K, { duration: open ? 640 : 400, easing: 'linear', fill: open ? 'none' : 'forwards' })
  for (const c of box.children) c.animate(open ? [{ opacity: 0 }, { opacity: 0, offset: 0.18 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], { duration: open ? 640 : 400, fill: open ? 'none' : 'forwards' })
  return a
}
/** The button takes the card back with a small swallow. */
export const swallow = (e?: Element) => { if (e?.isConnected && !still()) e.animate([{ scale: '1' }, { scale: '1.07 .93', offset: 0.35 }, { scale: '.97 1.03', offset: 0.65 }, { scale: '1' }], { duration: 420, easing: 'ease-out' }) }

/* ---- Whole pages ---- */
type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void }
const came = new Map<string, { box: Box; el: Element }>(); let now: VT | undefined
const shape = (f: Box, k: number, over: number) => { const kx = cl(drop(k * 1.08) * over), ky = cl(drop(k * 1.08 - 0.05) * over), L = f.x * (1 - kx), R = (innerWidth - f.x - f.w) * (1 - kx), T = f.y * (1 - ky), B = (innerHeight - f.y - f.h) * (1 - ky); return { L, R, T, B, r: mix(f.r, kx > 0.985 ? 0 : 44, Math.min(1, kx * 1.6)) * (ky > 0.985 ? 0 : 1) } }
/** Turns the page. `change` puts the new page in place at once; everything else is how it looks on the way. */
export function turn(change: () => void, to: string, leaving: string, back: boolean, app: boolean) {
  const doc = document as Document & { startViewTransition?: (f: () => Promise<void>) => VT }; if (!doc.startViewTransition || still() || document.hidden) return change()
  const p = pressed(); if (!back && p) came.set(to, p); const src = back ? came.get(leaving) : p ?? came.get(to), root = document.documentElement
  now?.skipTransition(); root.classList.add('vt-page', back ? 'vt-back' : 'vt-on'); root.classList.toggle('vt-app', app); if (app && back) root.classList.add('vt-app')
  const v = doc.startViewTransition(async () => { change(); for (let i = 0; i < 24 && document.querySelector('[data-wait]'); i++) await new Promise((r) => setTimeout(r, 16)) }); now = v
  v.ready.then(() => {
    const f: Box = src?.box && src.box.y < innerHeight && src.box.y + src.box.h > 0 ? src.box : { x: innerWidth / 2 - 60, y: innerHeight - 90, w: 120, h: 56, r: 28 }, dur = back ? 520 : 680, K = Array.from({ length: N + 1 }, (_, i) => shape(f, back ? 1 - draw(i / N) : i / N, 1)); if (back) K.forEach((k, i) => { const q = 1 - Math.pow(draw(i / N), 0.9); k.L = f.x * (1 - q); k.R = (innerWidth - f.x - f.w) * (1 - q); k.T = f.y * (1 - q * (0.94 + 0.06 * q)); k.B = (innerHeight - f.y - f.h) * (1 - q * (0.94 + 0.06 * q)); k.r = i ? mix(f.r, 44, q) : 0 })
    const o = { duration: dur, easing: 'linear', fill: 'both' as const }
    root.animate({ clipPath: K.map((k) => `inset(${k.T.toFixed(1)}px ${k.R.toFixed(1)}px ${k.B.toFixed(1)}px ${k.L.toFixed(1)}px round ${k.r.toFixed(1)}px)`) }, { ...o, pseudoElement: `::view-transition-${back ? 'old' : 'new'}(root)` })
    root.animate(back ? [{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }] : [{ opacity: 0.2 }, { opacity: 1, offset: 0.22 }, { opacity: 1 }], { ...o, pseudoElement: `::view-transition-${back ? 'old' : 'new'}(root)` })
    root.animate(back ? [{ filter: 'brightness(.84)' }, { filter: 'brightness(1)' }] : [{ filter: 'brightness(1)' }, { filter: 'brightness(.84)' }], { ...o, easing: 'cubic-bezier(.25,1,.5,1)', pseudoElement: `::view-transition-${back ? 'new' : 'old'}(root)` })
    root.animate(K.map((k, i) => ({ transform: `translate(${k.L.toFixed(1)}px,${k.T.toFixed(1)}px)`, width: `${Math.max(1, innerWidth - k.L - k.R).toFixed(1)}px`, height: `${Math.max(1, innerHeight - k.T - k.B).toFixed(1)}px`, borderRadius: `${k.r.toFixed(1)}px`, opacity: back ? (i > N * 0.85 ? 0 : 1) : 1 - Math.pow(i / N, 3) })), { ...o, pseudoElement: '::view-transition-group(rim)' })
  }).catch(() => {})
  v.finished.catch(() => {}).then(() => { if (now === v) { now = undefined; root.classList.remove('vt-page', 'vt-back', 'vt-on', 'vt-app'); if (back && src) swallow(src.el) } })
}
