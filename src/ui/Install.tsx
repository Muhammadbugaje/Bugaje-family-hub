import { Download, RefreshCw, Share, SquarePlus, X } from 'lucide-react'
import { useState } from 'react'
import { create } from 'zustand'
import { PREVIEW, useT } from '../lib/store'
import { Btn, Mark, Sheet } from './kit'
interface Ask extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const useApp = create<{ ask?: Ask; fresh?: ServiceWorker; done: boolean }>(() => ({ done: false }))
/** The phone app opens a few pages of the site inside itself, and brings its own way around. */
export const inPhoneApp = (() => { try { return localStorage.getItem('bugaje.inapp') === '1' } catch { return false } })()
export const isApp = () => inPhoneApp || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
/** Runs once at the start: remembers the browser's own install question and looks for a newer version. */
export function startApp() {
  if (inPhoneApp) { document.documentElement.classList.add('inapp'); return }
  if (PREVIEW || self !== top) return; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); useApp.setState({ ask: e as Ask }) }); addEventListener('appinstalled', () => useApp.setState({ done: true, ask: undefined }))
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  const had = !!navigator.serviceWorker.controller; let went = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !went) { went = true; location.reload() } })
  addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').then((r) => { const see = (w?: ServiceWorker | null) => { if (!w) return; const f = () => { if (w.state === 'installed' && navigator.serviceWorker.controller) useApp.setState({ fresh: w }) }; f(); w.addEventListener('statechange', f) }; see(r.waiting); r.addEventListener('updatefound', () => see(r.installing)); document.addEventListener('visibilitychange', () => { if (!document.hidden) void r.update().catch(() => {}) }) }).catch(() => {}))
}
const APPLE = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export function useInstall() { const { ask, done } = useApp(); const [how, setHow] = useState(false); const go = async () => { if (ask) { await ask.prompt(); const c = await ask.userChoice.catch(() => undefined); useApp.setState({ ask: undefined, done: c?.outcome === 'accepted' }) } else setHow(true) }; return { able: !isApp() && !done, go, sheet: <How open={how} close={() => setHow(false)} /> } }
function How({ open, close }: { open: boolean; close: () => void }) {
  const { t } = useT(); const steps: [React.ReactNode, string][] = APPLE ? [[<Share key="a" />, t('Open this site in Safari and press the Share button.', 'Buɗe wannan shafi a Safari, ka danna maɓallin Share.')], [<SquarePlus key="b" />, t('Choose “Add to Home Screen”.', 'Zaɓi “Add to Home Screen”.')], [<Download key="c" />, t('Press Add. The family home stands beside your other apps.', 'Danna Add. Gidan iyali zai kasance tare da sauran manhajojinka.')]] : [[<Download key="a" />, t('Open the menu of your browser. In Chrome it is the three dots at the top.', 'Buɗe menu na burauzarka. A Chrome, ɗigo uku ne a sama.')], [<SquarePlus key="b" />, t('Choose “Install app” or “Add to Home screen”.', 'Zaɓi “Install app” ko “Add to Home screen”.')]]
  return <Sheet open={open} onClose={close} title={t('Put it on your phone', 'Saka ta a wayarka')} width={480}><ol className="stack" style={{ listStyle: 'none', padding: 0, margin: 0 }}>{steps.map(([i, x], n) => <li key={n} className="row" style={{ gap: 16, minHeight: 52 }}><span style={{ color: 'var(--accent)', flex: 'none' }}>{i}</span><span>{x}</span></li>)}</ol></Sheet>
}
/** A quiet card on the family's own first page. It goes away for good when closed. */
export function InstallCard() { const { t } = useT(); const x = useInstall(); const [off, setOff] = useState(() => !!localStorage.getItem('bugaje.noapp')); if (!x.able || off) return x.sheet; return <div className="panel row inst"><Mark size={52} /><span className="grow"><b>{t('Keep the family home on your phone', 'Ajiye gidan iyali a wayarka')}</b><br /><span className="mut">{t('It opens like any other app, with its own picture.', 'Zai buɗe kamar kowace manhaja, da hotonsa.')}</span></span><Btn kind="solid" onClick={() => void x.go()}><Download />{t('Install', 'Saka')}</Btn><Btn icon kind="none" onClick={() => { localStorage.setItem('bugaje.noapp', '1'); setOff(true) }} aria-label={t('Not now', 'Ba yanzu ba')}><X /></Btn>{x.sheet}</div> }
export function InstallRow() { const { t } = useT(); const x = useInstall(); return x.able ? <><button type="button" className="it" onClick={() => void x.go()}><Download size={22} /><span className="grow">{t('Install as an app', 'Saka a matsayin manhaja')}</span></button>{x.sheet}</> : null }
export function NewVersion() { const { t } = useT(); const fresh = useApp((s) => s.fresh); const [off, setOff] = useState(false); return fresh && !off ? <div className="newv glass" role="status"><span className="grow">{t('A newer version of the site is ready.', 'Akwai sabon sigar shafin.')}</span><Btn size="small" kind="solid" onClick={() => fresh.postMessage('now')}><RefreshCw />{t('Use it', 'Yi amfani')}</Btn><Btn size="small" icon kind="none" onClick={() => setOff(true)} aria-label={t('Later', 'Daga baya')}><X /></Btn></div> : null }
