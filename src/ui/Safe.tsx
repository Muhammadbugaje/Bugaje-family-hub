import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { WifiOff } from 'lucide-react'
import { useT } from '../lib/store'
/* What happens when something goes wrong, and help for people who cannot see the screen or use a mouse. */
function Broken() {
  const { t } = useT()
  return <div style={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', justifyItems: 'center', textAlign: 'center', gap: 18, padding: 28 }} role="alert"><img src="/brand/app-192.png" width={84} height={84} alt="" style={{ borderRadius: 22 }} /><h1 style={{ fontSize: 30 }}>{t('This page stopped working', 'Wannan shafi ya tsaya')}</h1><p className="sub" style={{ maxWidth: '30em' }}>{t('Nothing you saved is lost. Open the page again, or go back to the front door.', 'Babu abin da ka adana da ya ɓace. Sake buɗe shafin, ko ka koma ƙofar gida.')}</p><div className="row wrap" style={{ justifyContent: 'center' }}><button type="button" className="b solid" onClick={() => location.reload()}>{t('Open it again', 'Sake buɗewa')}</button><a className="b" href="/">{t('Front door', 'Ƙofar gida')}</a></div></div>
}
/** Keeps one broken page from taking the whole site with it. A page that could not be fetched because a newer site is out is fetched again once. */
export class Safe extends Component<{ at: string; children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: Error) { console.error(e); if (/dynamically imported module|Importing a module|Failed to fetch/i.test(e.message)) try { const k = 'bugaje.again'; if (Date.now() - +(sessionStorage.getItem(k) ?? 0) > 20000) { sessionStorage.setItem(k, String(Date.now())); location.reload() } } catch { /* private window */ } }
  componentDidUpdate(was: { at: string }) { if (this.state.bad && was.at !== this.props.at) this.setState({ bad: false }) }
  render() { return this.state.bad ? <Broken /> : this.props.children }
}
/** The first stop of the Tab key, and a quiet voice that says which page has opened. */
export function Guide() {
  const { t } = useT(); const { pathname } = useLocation(); const [say, setSay] = useState(''); const first = useRef(true)
  useEffect(() => { if (first.current) { first.current = false; return } const k = setTimeout(() => setSay(document.title.replace(' | Bugaje', '')), 500); return () => clearTimeout(k) }, [pathname])
  return <><button type="button" className="skip" onClick={() => { const m = document.querySelector('main'); if (m) { m.tabIndex = -1; m.focus({ preventScroll: true }); m.scrollIntoView() } }}>{t('Skip to the page', 'Tsallaka zuwa shafin')}</button><div className="sr" aria-live="polite">{say}</div></>
}
/** Says so when the internet is gone, and when it is back. */
export function Wire() {
  const { t } = useT(); const [off, setOff] = useState(!navigator.onLine); useEffect(() => { const a = () => setOff(!navigator.onLine); addEventListener('online', a); addEventListener('offline', a); return () => { removeEventListener('online', a); removeEventListener('offline', a) } }, [])
  return <div role="status">{off && <div className="wire glass"><WifiOff size={18} /><span>{t('No internet. You can still read what has opened; changes will not be saved.', 'Babu intanet. Za ka iya karanta abin da ya buɗe; ba za a adana canji ba.')}</span></div>}</div>
}
