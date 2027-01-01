import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
/* Going back returns to the very place that was left: how far down the page was, and how far down the card. Each step in the browser's history has its own key, so a page opened fresh still starts at the top. */
const at = new Map<string, number>()
if (typeof history !== 'undefined') history.scrollRestoration = 'manual'
const glide = (set: (y: number, smooth: boolean) => void, tall: () => number, y: number) => { let n = 0, stop = false; const go = () => { if (stop) return; if (tall() >= y || n++ > 50) set(y, y < 5000); else setTimeout(go, 40) }; go(); return () => { stop = true } }
/** For a whole page. */
export function useResume() {
  const loc = useLocation(), how = useNavigationType(); const key = useRef(loc.key); const path = useRef(loc.pathname)
  useEffect(() => { const f = () => { if (document.body.style.overflow !== 'hidden') at.set('page' + key.current, scrollY) }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  useLayoutEffect(() => {
    const same = path.current === loc.pathname, was = at.get('page' + loc.key); if (same && !at.has('page' + loc.key)) at.set('page' + loc.key, scrollY); key.current = loc.key; path.current = loc.pathname; if (same) return
    if (how === 'POP' && was) return glide((y, smooth) => { const near = Math.max(0, y - 700); scrollTo(0, near); requestAnimationFrame(() => scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' })) }, () => document.documentElement.scrollHeight - innerHeight, was)
    const e = loc.hash && document.getElementById(loc.hash.slice(1)); if (e) e.scrollIntoView(); else scrollTo(0, 0)
  }, [loc.key])
}
/** For the inside of a card. `what` names the card, for example the person it shows. */
export function useKeep(box: RefObject<HTMLElement | null>, open: boolean, what: string) {
  const loc = useLocation(); const key = what + loc.key
  useLayoutEffect(() => {
    const b = box.current; if (!open || !b || !what) return; const was = at.get(key) ?? 0; const end = was ? glide((y) => { b.scrollTop = Math.max(0, y - 320); requestAnimationFrame(() => b.scrollTo({ top: y, behavior: 'smooth' })) }, () => b.scrollHeight - b.clientHeight, was) : void (b.scrollTop = 0)
    const f = () => at.set(key, b.scrollTop); const i = setTimeout(() => b.addEventListener('scroll', f, { passive: true }), was ? 60 : 0); return () => { end?.(); clearTimeout(i); b.removeEventListener('scroll', f) }
  }, [open, key])
}
/** One step back, if there is a step inside this site to go back to. */
export function useBack(otherwise: () => void) { const nav = useNavigate(); return () => { if ((history.state as { idx?: number } | null)?.idx) nav(-1); else otherwise() } }
