import { motion, motionValue, useInView, useScroll, useSpring, useTransform, type MotionValue } from 'motion/react'
import { useRef, type ReactNode, type RefObject } from 'react'
import { useAlive } from './Air'
import { useStill } from './kit'
/* Movement that belongs to the page's own scroll. The wheel moves in steps; the spring turns those steps into one motion. */
const DONE = motionValue(1)
export function useGlide(ref: RefObject<HTMLElement | null>, offset: [string, string] = ['start start', 'end end']): MotionValue<number> {
  const still = useStill(); const { scrollYProgress } = useScroll({ target: ref as RefObject<HTMLElement>, offset: offset as never }); const s = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.32, restDelta: 0.0001 }); return still ? DONE : s
}
/** A tall section whose content stays on screen while the page scrolls through it. */
export function Pin({ length, className = '', children, label, lean = 0 }: { length: number; className?: string; /** The second value is the same scroll with a life of its own, for the pictures. Words keep to the first. */ children: (p: MotionValue<number>, alive: MotionValue<number>) => ReactNode; label?: string; /** How far the scene leans forward by itself while nobody scrolls. */ lean?: number }) {
  const r = useRef<HTMLElement>(null); const still = useStill(); const p = useGlide(r); const q = useAlive(p, lean, r)
  return <section ref={r} className={`pinned ${className}`} style={{ height: still ? '100dvh' : `${length}vh` }} aria-label={label}><div className="pin">{children(p, q)}</div></section>
}
/** Shown between two points of the scroll, with a short way in and out. */
export function Beat({ p, from, to, children, className, y = 46, hold }: { p: MotionValue<number>; from: number; to: number; children: ReactNode; className?: string; y?: number; hold?: boolean }) {
  const f = Math.min(0.06, (to - from) / 3); const range = [from - 0.0001, from + f, to - f, to]; const first = from <= 0; const o = useTransform(p, range, [first ? 1 : 0, 1, 1, hold ? 1 : 0]), yy = useTransform(p, range, [first ? 0 : y, 0, 0, hold ? 0 : -y]), pe = useTransform(o, (v) => (v > 0.5 ? 'auto' : 'none')), vis = useTransform(o, (v) => (v < 0.01 ? 'hidden' : 'visible'))
  return <motion.div className={className} style={{ opacity: o, y: yy, pointerEvents: pe as never, visibility: vis as never }}>{children}</motion.div>
}
function Word({ p, a, b, children }: { p: MotionValue<number>; a: number; b: number; children: string }) { const o = useTransform(p, [a, b], [0.16, 1]); return <motion.span style={{ opacity: o }}>{children} </motion.span> }
/** A sentence that lights up word by word as it is reached. */
export function Words({ children, className, style }: { children: string; className?: string; style?: React.CSSProperties }) {
  const r = useRef<HTMLParagraphElement>(null); const p = useGlide(r, ['start 0.85', 'end 0.42']); const w = children.split(' ')
  return <p ref={r} className={className} style={style}>{w.map((x, i) => <Word key={i} p={p} a={(i / w.length) * 0.9} b={(i / w.length) * 0.9 + 0.12}>{x}</Word>)}</p>
}
/** A heading that comes up from behind its own baseline, once. */
export function Head({ children, style }: { children: ReactNode; style?: React.CSSProperties }) { const r = useRef<HTMLHeadingElement>(null); const on = useInView(r, { once: true, margin: '0px 0px -12% 0px' }); const still = useStill(); return <h2 ref={r} className="head" style={style}><motion.span initial={false} animate={still || on ? { y: '0%', rotate: 0 } : { y: '104%', rotate: 2.5 }} transition={{ duration: still ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.span></h2> }
/** Slides a picture inside its frame as the page passes. */
export function Drift({ src, alt = '', amount = 9, className, style }: { src: string; alt?: string; amount?: number; className?: string; style?: React.CSSProperties }) { const r = useRef<HTMLSpanElement>(null); const p = useGlide(r, ['start end', 'end start']); const y = useTransform(p, [0, 1], [`${-amount}%`, `${amount}%`]); return <span ref={r} className={`drift ${className ?? ''}`}><motion.img src={src} alt={alt} loading="lazy" style={{ y, scale: 1 + amount / 45, ...style }} /></span> }
