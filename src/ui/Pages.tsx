import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Router, UNSAFE_createBrowserHistory as makeHistory, type Location, type NavigationType } from 'react-router-dom'
import { turn } from './from'
/** The browser's own address and history, with one addition: moving from page to page is drawn. Opening a card on the same page is not a page turn. */
export function Pages({ children }: { children: ReactNode }) {
  const h = useRef<ReturnType<typeof makeHistory>>(); h.current ??= makeHistory({ window, v5Compat: true }); const H = h.current
  const [s, set] = useState<{ action: NavigationType; location: Location }>({ action: H.action, location: H.location }); const was = useRef(s.location)
  useLayoutEffect(() => H.listen((u) => {
    const next = { action: u.action, location: u.location }, from = was.current; was.current = u.location
    if (from.pathname === u.location.pathname || u.action === 'REPLACE' || /^\/film/.test(u.location.pathname) || (u.action === 'POP' && u.delta === null)) return set(next)
    const back = u.action === 'POP' && (u.delta ?? 0) < 0, app = from.pathname.startsWith('/home') && u.location.pathname.startsWith('/home'); turn(() => flushSync(() => set(next)), u.location.key, from.key, back, app)
  }), [H])
  return <Router location={s.location} navigationType={s.action} navigator={H}>{children}</Router>
}
