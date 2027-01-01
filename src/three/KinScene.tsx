import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Kin } from '../lib/family'
import { useT } from '../lib/store'
import { Full } from '../ui/Full'
import { Btn, Lens, useStill } from '../ui/kit'
import { openKin, stand } from './kin'
/** The forefathers on the steps of one hill. Touch a name, or walk from one to the next with the arrows. */
export default function KinScene({ k, className = '' }: { k: Kin; className?: string }) { return <Full className={`s3home ${className}`}>{() => <Hill k={k} />}</Full> }
function Hill({ k }: { k: Kin }) {
  const { t, pick, lang } = useT(); const still = useStill(); const box = useRef<HTMLDivElement>(null), api = useRef<ReturnType<typeof openKin>>(); const key = JSON.stringify(k); const all = useMemo(() => stand(k), [key]); const [on, set] = useState(-1); const [bad, setBad] = useState(false)
  useEffect(() => { if (!box.current) return; set(-1); try { api.current = openKin(box.current, all, { still, label: t('The generations before the Magaji, standing on the steps of a hill', 'Zuriyar da ta gabaci Magaji, a tsaye kan matakalan tudu'), onPick: set }) } catch (e) { console.warn(e); setBad(true) } return () => { api.current?.close(); api.current = undefined } }, [all, still, lang])
  useEffect(() => api.current?.to(on), [on]); const x = all[on], go = (d: number) => set((i) => (i + d + all.length) % all.length); const kids = x?.k.kids?.length ?? 0
  return <div ref={box} className="s3">{bad && <p className="s3bad">{t('This device cannot draw in three dimensions. The flat view has everything too.', 'Wannan na’urar ba ta iya nuna 3D. Duba siffar 2D, komai yana can.')}</p>}{!bad && <><Lens className="cap float s3zoom" radius={30}><Btn kind="none" icon onClick={() => api.current?.zoom(1 / 1.3)} aria-label={t('Smaller', 'Ƙarami')}><Minus /></Btn><Btn kind="none" icon onClick={() => api.current?.zoom(1.3)} aria-label={t('Larger', 'Babba')}><Plus /></Btn><Btn kind="none" icon onClick={() => { set(-1); api.current?.home() }} aria-label={t('Show all of it', 'Nuna duka')}><RotateCcw /></Btn></Lens>
    <div className="kincard glass"><Btn kind="none" icon onClick={() => go(on < 0 ? 0 : -1)} aria-label={t('Previous', 'Na baya')}><ChevronLeft /></Btn><div className="grow" aria-live="polite">{x ? <><b>{x.k.name}</b><small>{[x.k.role && pick(x.k.role), x.k.years].filter(Boolean).join(', ') || (x.up ? t(`Child of ${x.up.k.name}`, `Ɗan ko ’yar ${x.up.k.name}`) : '')}{kids > 0 && `. ${t(kids === 1 ? '1 child recorded' : `${kids} children recorded`, `’Ya’ya ${kids} a rubuce`)}`}</small></> : <><b>{t('From the founder to his time', 'Daga wanda ya kafa zuwa zamaninsa')}</b><small>{t('Touch a name, or use the arrows to walk down the line.', 'Taɓa suna, ko yi amfani da kibiyoyi ka bi layin.')}</small></>}</div><Btn kind="none" icon onClick={() => go(1)} aria-label={t('Next', 'Na gaba')}><ChevronRight /></Btn></div></>}</div>
}
