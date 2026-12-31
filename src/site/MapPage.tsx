import { ExternalLink, MapPin } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useList, useStore, useT } from '../lib/store'
import type { Place } from '../content/lists'
import { Btn, Seg } from '../ui/kit'
import { Head } from '../ui/scroll'
import { RouteMap } from './Route'
/* Google's own map in a frame. It needs no key and no account. It is only loaded after the visitor picks a place, because Google then sees the visit. */
const spot = (p: { lat?: number; lng?: number; q?: string }) => (p.lat && p.lng ? `${p.lat},${p.lng}` : p.q ?? '')
export function GoogleMap({ at, zoom, title, className = '' }: { at: string; zoom: number; title: string; className?: string }) {
  const { t, lang } = useT(); const [sat, setSat] = useState(true); const ok = useStore((s) => s.maps), set = useStore((s) => s.set)
  return <div className={`gmap ${className}`}>{ok ? <iframe key={at + sat} title={title} src={`https://www.google.com/maps?q=${encodeURIComponent(at)}&z=${zoom}&t=${sat ? 'k' : 'm'}&hl=${lang}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /> : <div className="ask"><MapPin size={34} /><p>{t('This map comes from Google. When you open it, Google can see that you did.', 'Wannan taswira ta Google ce. Idan ka buɗe ta, Google zai san ka buɗe.')}</p><Btn kind="solid" onClick={() => set({ maps: true })}>{t('Open Google Maps', 'Buɗe Google Maps')}</Btn></div>}
    <div className="row wrap sp" style={{ padding: '14px 4px 0' }}>{ok ? <Seg label={t('Kind of map', 'Irin taswira')} value={sat ? 'k' : 'm'} onChange={(v) => setSat(v === 'k')} items={[['k', t('From above', 'Daga sama')], ['m', t('Roads', 'Hanyoyi')]]} /> : <span />}<a className="b fill" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(at)}`}><ExternalLink />{t('Open in Google Maps', 'Buɗe a Google Maps')}</a></div></div>
}
export default function Places() {
  const { t } = useT(); const all = useList('places'); const [sp, set] = useSearchParams(); const at = sp.get('at'); const p = all.find((x) => x.id === at) ?? all[0]; const [kind, setKind] = useState<'all' | 'family' | 'history'>('all'); const list = all.filter((x) => kind === 'all' || x.kind === kind); const box = useRef<HTMLDivElement>(null); const first = useRef(true)
  const go = (x: Place) => { const n = new URLSearchParams(sp); n.set('at', x.id); set(n, { replace: true }) }; useEffect(() => { if (first.current && !at) { first.current = false; return } first.current = false; box.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }) }, [at])
  if (!p) return null
  return <section className="sec"><Head>{t('The places', 'Wuraren')}</Head><p className="sub">{t('Every town, camp and minaret the story passes through. Choose one and look at it as it is today.', 'Kowane gari, sansani da hasumiya da tarihin ya bi ta kansa. Zaɓi ɗaya ka ga yadda yake a yau.')}</p><RouteMap pick={go} on={p.id} />
    <div className="placer" ref={box}><div><Seg label={t('Which places', 'Waɗanne wurare')} value={kind} onChange={setKind} items={[['all', t('All', 'Duka')], ['family', t('The family', 'Iyali')], ['history', t('History', 'Tarihi')]]} /><div className="panel list" style={{ marginTop: 14, overflow: 'hidden' }}>{list.map((x) => <button key={x.id} className="it" aria-current={x.id === p.id} style={{ background: x.id === p.id ? 'var(--accent-soft)' : undefined }} onClick={() => go(x)}><MapPin size={19} style={{ color: x.kind === 'family' ? 'var(--accent)' : undefined }} /><span className="grow" style={{ fontWeight: x.id === p.id ? 620 : 520 }}>{t(x.en, x.ha)}</span></button>)}</div></div>
      <div><h3 style={{ fontSize: 'clamp(28px,3.4vw,44px)', letterSpacing: '-.03em' }}>{t(p.en, p.ha)}</h3><p style={{ fontSize: 18, margin: '10px 0 18px', maxWidth: '38em' }}>{t(p.more_en, p.more_ha)} {p.chapter && <Link style={{ textDecoration: 'underline', textUnderlineOffset: 3 }} to={`/story/${p.chapter}`}>{t('Read the chapter', 'Karanta babin')}</Link>}</p><GoogleMap at={spot(p)} zoom={p.zoom} title={t(`Map of ${p.en}`, `Taswirar ${p.ha}`)} /></div></div></section>
}
