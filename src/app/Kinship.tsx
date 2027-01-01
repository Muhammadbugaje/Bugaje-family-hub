import { lazy, Suspense } from 'react'
import { kinTree, type Kin } from '../lib/family'
import { useDesign, useList, useStore, useT } from '../lib/store'
import { Seg } from '../ui/kit'
const KinScene = lazy(() => import('../three/KinScene'))
export function Kinship({ k }: { k: Kin }) { const { lang } = useT(); return <div className="anc"><div className={`node ${k.main ? 'main' : ''}`}>{k.name}{k.role && <small>{k.role[lang === 'ha' ? 1 : 0]}</small>}{k.years && <small className="num">{k.years}</small>}</div>{k.kids && <div className={`kids ${k.kids.length > 4 ? 'many' : ''}`}>{k.kids.map((x) => <Kinship key={x.id} k={x} />)}</div>}</div> }
/** The same line as an indented list, which a phone can show without moving sideways. */
function Line({ k }: { k: Kin }) { const { pick } = useT(); return <li><span className={k.main ? 'main' : ''}><b>{k.name}</b>{(k.role || k.years) && <small>{[k.role && pick(k.role), k.years].filter(Boolean).join(', ')}</small>}</span>{k.kids && <ul>{k.kids.map((x) => <Line key={x.id} k={x} />)}</ul>}</li> }
/** Those before the Magaji, in three dimensions or flat. */
export function Before({ pick: own }: { pick?: boolean }) {
  const { t } = useT(); const kin = kinTree(useList('kin')); const d3 = useStore((s) => s.view3) ?? useDesign().tree === '3d'; const set = useStore((s) => s.set); if (!kin) return null
  return <div className="before">{own && <div className="row" style={{ justifyContent: 'center', margin: '24px 0 18px' }}><Seg label={t('Flat or 3D', '2D ko 3D')} value={d3 ? '3' : '2'} onChange={(x) => set({ view3: x === '3' })} items={[['2', '2D'], ['3', '3D']]} /></div>}{d3 ? <div className="kinbox"><Suspense fallback={<div className="spin" />}><KinScene k={kin} /></Suspense></div> : <div className="panel flatkin"><div className="wide"><Kinship k={kin} /></div><ul className="kinlist"><Line k={kin} /></ul></div>}<p className="sm" style={{ textAlign: 'center', marginTop: 16 }}>{t('From the family tree on page 13 and Appendix II of the book.', 'Daga bishiyar iyali a shafi na 13 da Rataye na II na littafin.')}</p></div>
}
