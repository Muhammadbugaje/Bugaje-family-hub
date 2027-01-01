import { Maximize2, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../lib/store'
import { Btn } from './kit'
/* Anything drawn in three dimensions can fill the whole screen. The picture is not started again: the very same piece of page is lifted out and put over everything, so it keeps its place and its angle. */
export function Full({ children, className = '', corner = 'tr', start, onClose, label }: { children: (full: boolean) => ReactNode; className?: string; /** Where the button sits. */ corner?: 'tr' | 'br' | 'tl'; /** Open already, as its own layer. */ start?: boolean; onClose?: () => void; label?: string }) {
  const { t } = useT(); const [full, set] = useState(!!start); const home = useRef<HTMLDivElement>(null); const [host] = useState(() => { const d = document.createElement('div'); d.className = 'fullhost'; return d }); const real = useRef(false); const btn = useRef<HTMLButtonElement>(null)
  const shut = () => { if (onClose) onClose(); else set(false) }; const close = useRef(shut); close.current = shut
  useLayoutEffect(() => { const h = home.current; if (full) { host.classList.add('on'); host.style.zIndex = h?.closest('.scrim') ? '95' : '70'; document.body.append(host) } else { host.classList.remove('on'); h?.append(host) } return () => { host.remove() } }, [full, host])
  useEffect(() => {
    if (!full) return; const y = document.body.style.overflow; document.body.style.overflow = 'hidden'; btn.current?.focus({ preventScroll: true })
    /* On a phone this also hides the browser's own bars. iPhones do not allow it, and there the layer alone does the work. */
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { real.current = true }, () => {})
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.sheet')) { e.stopImmediatePropagation(); close.current() } }; const out = () => { if (real.current && !document.fullscreenElement) { real.current = false; if (!document.querySelector('.sheet')) close.current() } }
    addEventListener('keydown', key, true); document.addEventListener('fullscreenchange', out)
    return () => { removeEventListener('keydown', key, true); document.removeEventListener('fullscreenchange', out); document.body.style.overflow = y; if (real.current && document.fullscreenElement) { real.current = false; void document.exitFullscreen().catch(() => {}) } }
  }, [full])
  return <div ref={home} className={`fullhome ${className}`}>{createPortal(<>{children(full)}{full ? <Btn ref={btn} icon className="fullx" onClick={shut} aria-label={t('Close', 'Rufe')}><X /></Btn> : <Btn icon className={`fullo ${corner}`} onClick={() => set(true)} aria-label={label ?? t('Fill the screen', 'Cika allo')} title={label ?? t('Fill the screen', 'Cika allo')}><Maximize2 /></Btn>}</>, host)}</div>
}
