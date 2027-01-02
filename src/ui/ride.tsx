import { AnimatePresence, motion } from 'motion/react'
import { ChevronsDown, Pause } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useDesign, useT } from '../lib/store'
import { useStill } from './kit'
/* A page that is meant to be scrolled says so. It leans down a little by itself, once, and a small glass button offers to do the scrolling.
   The page then moves at an even pace, slower through the scenes and a little slower still where there is something to read. Any touch, wheel or key takes it back at once. */
const ease = (x: number) => x * x * (3 - 2 * x)
let nudged = false
/** The button itself, the same wherever something can play by itself. */
export function RideButton({ on, full, done = 0, onClick }: { on: boolean; /** With words, or only the sign once the visitor has understood. */ full: boolean; done?: number; onClick: () => void }) {
  const { t } = useT()
  return <motion.button type="button" layout className={`ride glass clear ${on ? 'on' : ''} ${full ? 'full' : ''}`} onClick={onClick} initial={{ opacity: 0, y: 26, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.6 }} whileTap={{ scale: 0.92 }} transition={{ type: 'spring', stiffness: 330, damping: 27 }} aria-label={on ? t('Stop scrolling by itself', 'Tsayar da gungurawa') : t('Scroll by itself', 'Gungura da kansa')}>
    <motion.span layout className="ride-i" aria-hidden><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" /><circle className="k" cx="18" cy="18" r="16" pathLength={1} strokeDasharray={`${done} 1`} /></svg>{on ? <Pause size={15} fill="currentColor" /> : <ChevronsDown size={18} />}</motion.span>
    {(full || on) && <motion.span layout className="ride-t">{on ? t('Stop', 'Tsaya') : t('Auto-scroll', 'Gungura da kansa')}</motion.span>}</motion.button>
}
export function Ride() {
  const still = useStill(), pace = useRef(1); pace.current = useDesign().ride ?? 1; const [on, setOn] = useState(false), [show, setShow] = useState(false), [top, setTop] = useState(true), [done, setDone] = useState(0); const run = useRef(0), hands = useRef(0)
  const stop = useCallback(() => { cancelAnimationFrame(run.current); run.current = 0; setOn(false) }, [])
  const room = () => document.documentElement.scrollHeight - innerHeight
  const start = () => {
    if (run.current) return stop(); setOn(true); let y = scrollY, v = 0, last = performance.now(), tick = 0
    const go = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; const mid = innerHeight / 2, scene = document.elementsFromPoint(innerWidth / 2, mid).some((e) => e.closest('.pinned')); const left = room() - y; const want = innerHeight * (scene ? 0.3 : 0.15) * pace.current * Math.min(1, left / (innerHeight * 0.3) + 0.06); v += (want - v) * (1 - Math.exp(-dt * 1.4)); y += v * dt; if (Math.abs(scrollY - y) > innerHeight * 0.5) y = scrollY; scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }); if (n - tick > 120) { tick = n; setDone(y / room()) } if (left < 2) return stop(); run.current = requestAnimationFrame(go) }
    run.current = requestAnimationFrame(go)
  }
  useEffect(() => {
    let idle = 0, lean = 0; const rest = () => { clearTimeout(idle); idle = window.setTimeout(() => setShow(room() - scrollY > innerHeight * 0.8), scrollY < 8 ? 1100 : 2200) }
    const hand = (e: Event) => { hands.current++; cancelAnimationFrame(lean); if (e.type !== 'wheel' && (e.target as HTMLElement)?.closest?.('.ride')) return; if (run.current) stop() }
    const key = (e: KeyboardEvent) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Escape'].includes(e.key)) hand(e) }
    const move = () => { setTop(scrollY < innerHeight * 0.5); if (run.current) return; setDone(room() > 0 ? scrollY / room() : 0); if (scrollY > innerHeight * 0.5) setShow(false); rest() }
    rest(); for (const k of ['wheel', 'touchstart', 'pointerdown'] as const) addEventListener(k, hand, { passive: true }); addEventListener('keydown', key); addEventListener('scroll', move, { passive: true })
    /* The page shows that it moves: down a little, and most of the way back. */
    const t = window.setTimeout(() => { if (still || nudged || scrollY > 4 || hands.current || document.querySelector('.sheet')) return; nudged = true; const t0 = performance.now(), far = innerHeight * 0.34; const go = (n: number) => { const s = (n - t0) / 1000; const y = s < 1.3 ? ease(s / 1.3) : s < 1.7 ? 1 : 1 - ease(Math.min(1, (s - 1.7) / 1.5)) * 0.8; scrollTo({ top: y * far, behavior: 'instant' as ScrollBehavior }); if (s < 3.2) lean = requestAnimationFrame(go) }; lean = requestAnimationFrame(go) }, 2600)
    return () => { clearTimeout(t); clearTimeout(idle); cancelAnimationFrame(lean); cancelAnimationFrame(run.current); run.current = 0; for (const k of ['wheel', 'touchstart', 'pointerdown'] as const) removeEventListener(k, hand); removeEventListener('keydown', key); removeEventListener('scroll', move) }
  }, [still, stop])
  if (still) return null
  return <div className="ridebox"><AnimatePresence>{(show || on) && <RideButton key="r" on={on} full={top} done={done} onClick={start} />}</AnimatePresence></div>
}
