import { AnimatePresence, motion, useDragControls, usePresence, useReducedMotion } from 'motion/react'
import { placeNow, pour, pressed, swallow } from './from'
import { ArrowLeft, Check, TriangleAlert, X } from 'lucide-react'
import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ImgHTMLAttributes, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import { useDesign, usePic, useStore, useT } from '../lib/store'
import { useShot } from '../lib/media'
import { useKeep } from '../lib/resume'
import { initials, type Person } from '../lib/family'

export function useStill() { const r = useReducedMotion(); const m = useDesign().motion; return !!r || m === 'still' }

/* True edge refraction in Chromium: a displacement map shaped to the element bends what is behind its rim.
   Other browsers keep the plain blurred glass, which is already a complete look. */
const CHROMIUM = !!(navigator as unknown as { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((b) => /Chromium/.test(b.brand))
export function Lens({ children, className = '', radius = 32, as = 'div', style, ...rest }: { style?: React.CSSProperties; children: ReactNode; className?: string; radius?: number; as?: 'div' | 'nav' } & Record<string, unknown>) {
  const ref = useRef<HTMLDivElement>(null); const id = 'lens' + useId().replace(/\W/g, ''); const still = useStill(); const [map, setMap] = useState<{ w: number; h: number; src: string }>()
  useLayoutEffect(() => {
    if (!CHROMIUM || still || !ref.current) return
    let last = ''; const draw = () => {
      const w = Math.round(ref.current!.offsetWidth), h = Math.round(ref.current!.offsetHeight); if (!w || !h || last === `${w}x${h}`) return; last = `${w}x${h}`
      const q = 2, W = Math.ceil(w / q), H = Math.ceil(h / q), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, im = g.createImageData(W, H), r = Math.min(radius, h / 2, w / 2), rim = Math.min(20, h / 2.6)
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const px = x * q + 1 - w / 2, py = y * q + 1 - h / 2, dx = Math.abs(px) - (w / 2 - r), dy = Math.abs(py) - (h / 2 - r)
        const ox = Math.max(dx, 0), oy = Math.max(dy, 0), l = Math.hypot(ox, oy), d = r - l - Math.min(Math.max(dx, dy), 0) - (l ? 0 : 0)
        const inside = Math.max(0, l ? r - l : Math.min(w / 2 - Math.abs(px), h / 2 - Math.abs(py))); void d
        const t = Math.max(0, 1 - inside / rim), f = t * t * t; let nx = 0, ny = 0
        if (l) { nx = (ox / l) * Math.sign(px); ny = (oy / l) * Math.sign(py) } else if (w / 2 - Math.abs(px) < h / 2 - Math.abs(py)) nx = Math.sign(px); else ny = Math.sign(py)
        const i = (y * W + x) * 4; im.data[i] = 128 - nx * f * 127; im.data[i + 1] = 128 - ny * f * 127; im.data[i + 2] = 128; im.data[i + 3] = 255
      }
      g.putImageData(im, 0, 0); setMap({ w, h, src: c.toDataURL() })
    }
    draw(); const o = new ResizeObserver(draw); o.observe(ref.current); return () => o.disconnect()
  }, [radius, still])
  const Tag = as as 'div'
  return <Tag ref={ref} className={`glass lens ${className}`} style={{ borderRadius: radius, ...(map ? { ['--lens' as string]: `url(#${id}) blur(5px) saturate(180%)` } : {}), ...style }} {...rest}>
    {map && <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden><filter id={id} x="0" y="0" width={map.w} height={map.h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB"><feImage href={map.src} x="0" y="0" width={map.w} height={map.h} preserveAspectRatio="none" result="m" /><feDisplacementMap in="SourceGraphic" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G" /></filter></svg>}
    {children}</Tag>
}

export const Btn = forwardRef<HTMLButtonElement, { kind?: 'solid' | 'fill' | 'plain' | 'red' | 'white' | 'none'; size?: 'small' | 'big'; icon?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(function Btn({ kind = 'fill', size, icon, className = '', children, ...p }, ref) {
  return <button ref={ref} type="button" className={`b ${kind === 'red' ? 'fill red' : kind === 'none' ? '' : kind} ${size ?? ''} ${icon ? 'icon' : ''} ${className}`} {...p}>{children}</button>
})
export function Seg<T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: [T, string][]; label: string }) {
  const id = useId()
  return <div className="seg" role="group" aria-label={label}>{items.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>{v === value && <motion.i layoutId={id} className="th" transition={{ type: 'spring', bounce: 0.18, duration: 0.42 }} />}<span>{l}</span></button>)}</div>
}
export const Switch = ({ on, set, label, disabled }: { on: boolean; set: (v: boolean) => void; label: string; disabled?: boolean }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="sw" disabled={disabled} onClick={() => set(!on)} />
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="fld"><span>{label}</span>{children}</label>

const TINT = ['#27407f', '#0f6b45', '#9c4a20', '#6a3a78', '#0c6079', '#8a6414', '#7c2f49', '#3a5630']
export function Avatar({ p, size = 44 }: { p: Pick<Person, 'name' | 'photo' | 'house'>; size?: number }) {
  const pic = usePic(); const src = useShot(p.photo, size <= 120); return <span className="av" aria-hidden style={{ width: size, height: size, fontSize: size * 0.37, background: TINT[(p.house ?? 0) % TINT.length] }}>{src ? <img src={pic(src)} alt="" loading="lazy" style={{ objectPosition: '50% 12%' }} /> : initials(p.name)}</span>
}

/** Type anything, with ready-made answers offered as you go. */
export function Combo({ value, onChange, options, placeholder, label }: { value: string; onChange: (v: string) => void; options: readonly (string | { en: string; ha: string })[]; placeholder?: string; label?: string }) {
  const id = useId(); const ha = useStore((s) => s.lang) === 'ha'; return <><input className="in" list={id} value={value} placeholder={placeholder} aria-label={label} autoComplete="off" onChange={(e) => onChange(e.target.value)} /><datalist id={id}>{options.map((o) => { const v = typeof o === 'string' ? o : ha ? o.ha : o.en; return <option key={typeof o === 'string' ? o : o.en} value={v} /> })}</datalist></>
}
/** Several answers at once, as buttons that stay pressed. */
export function Chips<T extends string>({ value, onChange, items, label }: { value: T[]; onChange: (v: T[]) => void; items: [T, string][]; label: string }) { return <div className="chips" role="group" aria-label={label}>{items.map(([v, l]) => <button key={v} type="button" aria-pressed={value.includes(v)} onClick={() => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v])}>{l}</button>)}</div> }
/** A family photograph, wherever it is kept. */
export function Shot({ src, tiny, alt = '', ...p }: { src: string; tiny?: boolean; alt?: string } & Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'>) { const u = useShot(src, tiny), pic = usePic(); const [miss, setMiss] = useState(0); useEffect(() => setMiss(0), [u])
  /* A weak connection drops pictures. Try again twice, a little later each time, and never show a broken one. */
  useEffect(() => { if (miss !== 1 && miss !== 3) return; const k = setTimeout(() => setMiss(miss + 1), miss * 1200); return () => clearTimeout(k) }, [miss]); const at = u && pic(u)
  return at && miss % 2 === 0 ? <img src={miss && !at.startsWith('blob:') && !at.startsWith('data:') ? `${at}${at.includes('?') ? '&' : '?'}again=${miss}` : at} alt={alt} loading="lazy" {...p} onError={() => setMiss((m) => m + 1)} /> : <span className="shotwait" aria-hidden /> }

/* One modal for everything: centred on a computer, a bottom sheet you can flick away on a phone. */
export function Sheet({ open, onClose, onBack, keep = '', title, children, foot, width = 560 }: { open: boolean; onClose: () => void; /** What the arrow does, if it is not the same as closing. */ onBack?: () => void; /** Names what is inside, so coming back finds the same place. */ keep?: string; title: ReactNode; children: ReactNode; foot?: ReactNode; width?: number }) {
  const still = useStill(); const box = useRef<HTMLDivElement>(null), inner = useRef<HTMLDivElement>(null); useKeep(inner, open, keep); const drag = useDragControls(); const back = useRef<Element | null>(null); const id = useId(); const close = useRef(onClose); close.current = onClose
  const phone = typeof matchMedia !== 'undefined' && matchMedia('(max-width:720px)').matches
  useEffect(() => {
    if (!open) return
    back.current = document.activeElement; const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; const me = box.current
    requestAnimationFrame(() => { if (!me?.contains(document.activeElement)) me?.focus() })
    const key = (e: KeyboardEvent) => {
      const all = document.querySelectorAll('.sheet'); if (all[all.length - 1] !== box.current) return
      if (e.key === 'Escape') { e.stopPropagation(); close.current() }
      if (e.key === 'Tab') { const f = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent); if (!f.length) return; const a = document.activeElement; if (e.shiftKey && (a === f[0] || a === box.current)) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus() } }
    }
    document.addEventListener('keydown', key); return () => { document.removeEventListener('keydown', key); document.body.style.overflow = y; (back.current as HTMLElement | null)?.focus?.() }
  }, [open])
  return createPortal(<AnimatePresence>{open && <Card key="c" {...{ id, box, inner, drag, phone, still, width, title, foot, onClose, onBack }}>{children}</Card>}</AnimatePresence>, document.body)
}
/* The card itself. It is poured out of whatever was pressed and drawn back into it, whichever way it is closed. */
function Card({ id, box, inner, drag, phone, still, width, title, foot, onClose, onBack, children }: { id: string; box: React.RefObject<HTMLDivElement>; inner: React.RefObject<HTMLDivElement>; drag: ReturnType<typeof useDragControls>; phone: boolean; still: boolean; width: number; title: ReactNode; foot?: ReactNode; onClose: () => void; onBack?: () => void; children: ReactNode }) {
  const { t } = useT(); const [here, gone] = usePresence(); const src = useRef(still ? undefined : pressed()), scrim = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { const b = box.current!; if (still) return; scrim.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); if (src.current) pour(b, src.current.box, true); else b.animate([{ opacity: 0, transform: phone ? 'translateY(100%)' : 'translateY(18px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.32,.72,0,1)' }) }, [])
  useEffect(() => {
    if (here) return; const b = box.current; if (!b || still) { gone?.(); return } const to = placeNow(src.current); scrim.current!.style.pointerEvents = 'none'
    const a = to ? pour(b, to, false) : b.animate([{ opacity: 1, transform: getComputedStyle(b).transform }, { opacity: 0, transform: phone ? 'translateY(105%)' : 'translateY(14px) scale(.95)' }], { duration: 300, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }); scrim.current!.animate([{ backgroundColor: getComputedStyle(scrim.current!).backgroundColor }, { backgroundColor: 'transparent' }], { duration: 360, fill: 'forwards' })
    let end = false; const out = () => { if (end) return; end = true; if (to) { b.style.visibility = 'hidden'; swallow(src.current?.el) } gone?.() }; a.onfinish = out; const k = setTimeout(out, 620); return () => clearTimeout(k)
  }, [here])
  return <div ref={scrim} className="scrim" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
    <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal aria-labelledby={id} className="sheet glass" style={{ ['--w' as string]: width + 'px', outline: 'none' }}
      drag={phone ? 'y' : false} dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.04, bottom: 0.9 }} onDragEnd={(_, i) => { if (i.velocity.y > 500 || i.offset.y > 150) onClose() }}>
      <div className="grab" onPointerDown={(e) => drag.start(e)} />
      <header onPointerDown={(e) => { if (phone && !(e.target as Element).closest('button')) drag.start(e) }}><Btn icon size="small" className="goback" onClick={onBack ?? onClose} aria-label={t('Back', 'Koma baya')}><ArrowLeft /></Btn><h2 id={id}>{title}</h2><Btn icon size="small" onClick={onClose} aria-label={t('Close', 'Rufe')}><X /></Btn></header>
      <div className="body" ref={inner}>{children}</div>{foot && <footer>{foot}</footer>}
    </motion.div></div>
}
const useToasts = create<{ list: { id: number; m: string; bad?: boolean }[] }>(() => ({ list: [] })); let n = 0
export const toast = (m: string, bad = false) => { const id = ++n; useToasts.setState((s) => ({ list: [...s.list.slice(-2), { id, m, bad }] })); setTimeout(() => useToasts.setState((s) => ({ list: s.list.filter((x) => x.id !== id) })), 3400) }
export function Toasts() { const { list } = useToasts(); return <div className="toasts" role="status" aria-live="polite"><AnimatePresence>{list.map((x) => <motion.div key={x.id} layout className="toast glass" initial={{ opacity: 0, y: -26, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -18, scale: 0.94 }} transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}>{x.bad ? <TriangleAlert style={{ color: '#c0392b' }} /> : <Check />}{x.m}</motion.div>)}</AnimatePresence></div> }

/** Say what happened to something that was sent to the database. */
export async function say(p: Promise<boolean>, good: string) { const y = await p; const ha = useStore.getState().lang === 'ha'; toast(y ? good : ha ? 'Ba a adana ba. Duba intanet ka sake gwadawa.' : 'That was not saved. Check your connection and try again.', !y); return y }

export function LangSwitch() {
  const { lang } = useT(); const set = useStore((s) => s.set)
  const id = useId(); return <div className="langs" role="group" aria-label="Language / Harshe">{([['en', 'English', 'EN'], ['ha', 'Hausa', 'HA']] as const).map(([k, n, l]) => <button key={k} type="button" aria-pressed={lang === k} onClick={() => set({ lang: k })} aria-label={n}>{lang === k && <motion.i layoutId={id} className="ldrop" transition={{ type: 'spring', bounce: 0.34, duration: 0.6 }} />}<span>{l}</span></button>)}</div>
}
export function Mark({ size = 38, slot = 'header' }: { size?: number; slot?: 'header' | 'seal' | 'app' }) {
  const d = useDesign(); return <img src={logoSrc(d.logos[slot], d.uploads)} alt="" style={{ height: size, width: 'auto', maxWidth: size * 3, objectFit: 'contain' }} />
}
export const logoSrc = (id: string, up: { id: string; src: string }[], v = 'light') => id === 'yours' ? '/brand/emblem.png' : up.find((u) => u.id === id)?.src ?? `/logos/${id}-${v}.svg`

/* Doka Hill behind the walled town, drawn in the palette's own colours. */
export function Wallpaper() {
  const w = useDesign().wallpaper, pic = usePic()
  if (w.startsWith('http')) return <div className="wall photo"><img src={w} alt="" /></div>
  if (w === 'court' || w === 'gate') return <div className="wall photo"><img src={pic(w === 'court' ? '/gate/court.jpg' : '/gate/night.jpg')} alt="" /></div>
  if (w === 'plain') return <div className="wall" />
  const hill = (n: number) => `color-mix(in srgb, var(--indigo) ${n}%, var(--ground))`
  return <div className="wall" aria-hidden><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--accent) 24%, var(--ground))' }} /><stop offset=".55" style={{ stopColor: 'var(--ground)' }} /><stop offset=".8" style={{ stopColor: 'color-mix(in srgb, #f0a24a 40%, var(--ground))' }} /></linearGradient><radialGradient id="su"><stop stopColor="#ffd591" stopOpacity=".95" /><stop offset="1" stopColor="#ffb45e" stopOpacity="0" /></radialGradient></defs>
    <rect width="1600" height="1000" fill="url(#sk)" /><circle cx="1130" cy="640" r="330" fill="url(#su)" />
    <path style={{ fill: hill(20) }} d="M0 720c90-20 150-90 250-96 90-6 120 60 220 52 130-10 170-120 310-128 120-6 160 74 260 82 120 10 180-70 300-66 110 4 180 60 260 66v370H0Z" />
    <path style={{ fill: hill(36) }} d="M0 800c120-8 190-50 300-44 100 6 160 40 270 30 60-6 100-46 150-130 30-50 70-66 130-64 50 2 70 22 120 26 70 6 90 90 160 124 90 44 160 30 250 28 80-2 150 20 220 34v196H0Z" />
    <path style={{ fill: hill(54) }} d="M0 868h210l8-22 8 22h92l8-22 8 22h96l10-60h26l8-30 8 30h48l8-30 8 30h48l8-30 8 30h26l10 60h120l8-22 8 22h110l8-22 8 22h112l8-22 8 22h112l8-22 8 22h112l8-22 8 22h112l8-22 8 22H1600v132H0Z" /></svg></div>
}
export function Theme({ d, preview }: { preview?: boolean; d: { palette: string; mode: string; motion: string; shape: string; feel: string; glass: number; accent?: string; font?: string } }) {
  const mine = useStore((s) => s.themeOwn); const own = preview ? undefined : mine; const lang = useStore((s) => s.lang); const [sys, setSys] = useState(() => matchMedia('(prefers-color-scheme:dark)').matches)
  useEffect(() => { const m = matchMedia('(prefers-color-scheme:dark)'); const f = () => setSys(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  useLayoutEffect(() => {
    const r = document.documentElement, mode = own ?? (d.mode === 'auto' ? (sys ? 'dark' : 'light') : d.mode)
    Object.assign(r.dataset, { mode, font: d.font ?? 'system', pal: d.palette, motion: d.motion, shape: d.shape, feel: d.feel }); r.lang = lang
    /* A colour of the family's own. Text on it is dark or light, whichever reads better, and it is lightened for dark mode. */
    const own2 = d.accent && /^#[0-9a-f]{6}$/i.test(d.accent) ? d.accent : ''; const lum = (h: string) => { const [a, b, c] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }); return 0.2126 * a + 0.7152 * b + 0.0722 * c }
    const mix = (h: string, to: number, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join(''); let c = own2; if (c) { let g = 0; while (g++ < 12 && (mode === 'dark' ? lum(c) < 0.32 : lum(c) > 0.18)) c = mix(c, mode === 'dark' ? 255 : 0, 0.12) }
    for (const [k, v] of [['--accent', c], ['--on', c && (lum(c) > 0.25 ? '#12141f' : '#ffffff')], ['--accent-soft', c && c + '24'], ['--c1', c], ['--mark', c]]) if (v) r.style.setProperty(k, v); else r.style.removeProperty(k)
    r.style.setProperty('--gl', String(0.3 + (100 - d.glass) * 0.0068 + 0.05)); r.style.setProperty('--blur', `${14 + d.glass * 0.2}px`)
  }, [d, own, sys, lang])
  return null
}
export function useCount(to: number, go: boolean) {
  const still = useStill(); const [v, set] = useState(still ? to : 0)
  useEffect(() => { if (!go) return; if (still) { set(to); return } const t0 = performance.now(); let f = 0; const step = (t: number) => { const k = Math.min(1, (t - t0) / 1300); set(Math.round(to * (1 - Math.pow(1 - k, 4)))); if (k < 1) f = requestAnimationFrame(step) }; f = requestAnimationFrame(step); return () => cancelAnimationFrame(f) }, [to, go, still])
  return v
}

/** A number that climbs to where it belongs, once, when it comes into view. */
export function Count({ n }: { n: number }) { const still = useStill(), el = useRef<HTMLSpanElement>(null), was = useRef(0); useEffect(() => { const e = el.current!; if (still || was.current === n) { e.textContent = String(n); was.current = n; return } let f = 0, t0 = 0; const from = was.current, go = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / 900), v = Math.round(from + (n - from) * (1 - (1 - k) ** 4)); e.textContent = String(v); was.current = v; if (k < 1) f = requestAnimationFrame(go) }; const o = new IntersectionObserver((x) => { if (x[0].isIntersecting) { o.disconnect(); f = requestAnimationFrame(go) } }); o.observe(e); return () => { o.disconnect(); cancelAnimationFrame(f) } }, [n, still]); return <span ref={el} aria-label={String(n)}>{n}</span> }

/** A button for what cannot be undone. The first press only opens it and asks; the second does it. Left alone, it closes again. */
export function Sure({ onClick, children, icon, kind, ...p }: React.ComponentProps<typeof Btn> & { onClick: () => void }) {
  const { t } = useT(); const [ask, setAsk] = useState(false); useEffect(() => { if (!ask) return; const i = setTimeout(() => setAsk(false), 4200); return () => clearTimeout(i) }, [ask])
  return <Btn {...p} icon={ask ? false : icon} kind={ask ? 'red' : kind} className={`${p.className ?? ''} sure ${ask ? 'ask' : ''}`} aria-label={ask ? t('Yes, remove it', 'Eh, cire shi') : p['aria-label']} onBlur={() => setAsk(false)} onClick={(e) => { e.stopPropagation(); if (ask) { setAsk(false); onClick() } else setAsk(true) }}>{ask ? <><TriangleAlert />{t('Yes, remove it', 'Eh, cire shi')}</> : children}</Btn>
}
